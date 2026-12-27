"""Topic 2, Satellite images: Landsat 8/9 C2 L2 seasonal median composites from Planetary Computer.

For each epoch (2015, 2020, 2025 = 3-year windows) and season (spring, summer):
search the STAC catalogue, mask clouds with QA_PIXEL, scale to surface
reflectance, take the per-pixel median, write a 5-band GeoTIFF (B3-B7).
The list of scenes used is saved to outputs/tables/landsat_scenes.csv.
"""
import numpy as np
import odc.stac
import pandas as pd
import planetary_computer
import pystac_client
from odc.geo.geobox import GeoBox
from pyproj import Transformer

import config as C
from gis_io import load_grid, write_tif

QA_MASK_BITS = 0b111111   # fill, dilated cloud, cirrus, cloud, shadow, snow


def search(catalog, bbox_wgs84, start, end):
    s = catalog.search(
        collections=[C.LANDSAT_COLLECTION], bbox=bbox_wgs84,
        datetime=f"{start}/{end}",
        query={"platform": {"in": C.LANDSAT_PLATFORMS},
               "eo:cloud_cover": {"lt": C.MAX_SCENE_CLOUD}})
    return list(s.items())


def composite(items, gbox):
    bands = list(C.LANDSAT_BANDS) + ["qa_pixel"]
    ds = odc.stac.load(items, bands=bands, geobox=gbox, groupby="solar_day",
                       chunks={"x": 2048, "y": 2048},
                       resampling={"qa_pixel": "nearest", "*": "bilinear"})
    clear = (ds["qa_pixel"] & QA_MASK_BITS) == 0
    out = []
    for asset in C.LANDSAT_BANDS:
        sr = ds[asset].where(clear & (ds[asset] > 0)) * C.SR_SCALE + C.SR_OFFSET
        out.append(sr.median("time", skipna=True))
    arr = np.stack([o.compute().values for o in out]).astype("float32")
    return np.clip(arr, -0.05, 1.2)


def main():
    grid = load_grid()
    gbox = GeoBox.from_bbox((grid["minx"], grid["miny"], grid["maxx"], grid["maxy"]),
                            crs=C.CRS, resolution=C.RES)
    assert gbox.shape == (grid["height"], grid["width"]), "grid mismatch"
    tr = Transformer.from_crs(C.CRS, "EPSG:4326", always_xy=True)
    lon0, lat0 = tr.transform(grid["minx"], grid["miny"])
    lon1, lat1 = tr.transform(grid["maxx"], grid["maxy"])
    bbox = [lon0, lat0, lon1, lat1]

    catalog = pystac_client.Client.open(C.STAC_URL,
                                        modifier=planetary_computer.sign_inplace)
    log = []
    for epoch, (y0, y1) in C.EPOCHS.items():
        for season, (md0, md1) in C.SEASONS.items():
            items = []
            for y in range(y0, y1 + 1):
                items += search(catalog, bbox, f"{y}-{md0}", f"{y}-{md1}")
            print(f"{epoch} {season}: {len(items)} scenes")
            log += [{"epoch": epoch, "season": season, "scene_id": it.id,
                     "date": it.datetime.date(), "platform": it.properties["platform"],
                     "cloud_cover": it.properties.get("eo:cloud_cover")} for it in items]
            arr = composite(items, gbox)
            write_tif(C.DATA / f"landsat_{epoch}_{season}.tif", arr, grid, nodata=np.nan)
    pd.DataFrame(log).to_csv(C.OUT / "tables" / "landsat_scenes.csv", index=False)


if __name__ == "__main__":
    main()
