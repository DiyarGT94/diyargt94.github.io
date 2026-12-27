"""Topic 4, Urban growth: change 2015-2025 (probability rule + minimum mapping unit)."""
import json

import geopandas as gpd
import numpy as np
import pandas as pd
from rasterio.features import shapes
from shapely.geometry import shape

import config as C
import core
from gis_io import district_raster, load_grid, read_tif, write_tif

CELL_KM2 = C.RES * C.RES / 1e6


def main():
    grid = load_grid()
    districts = gpd.read_file(C.GPKG, layer="district")
    dist = district_raster(districts, grid)
    p = {e: read_tif(C.DATA / f"p_builtup_{e}.tif") for e in C.EPOCHS}
    p = {e: np.nan_to_num(a, nan=0.0) for e, a in p.items()}
    code, noise = core.change_map(p[2015], p[2020], p[2025],
                                  C.P_NEW, C.P_OLD, C.MMU_CELLS)
    code[dist == 0] = 0
    write_tif(C.DATA / "urban_change_2015_2025.tif", code, grid, nodata=255)

    # new built-up patches as polygons
    recs = []
    for geom, val in shapes(code, mask=code >= 2, transform=grid["transform"]):
        recs.append({"period": "2015-2020" if val == 2 else "2020-2025",
                     "geometry": shape(geom)})
    patches = gpd.GeoDataFrame(recs, crs=C.CRS)
    patches["area_m2"] = patches.area
    patches = gpd.sjoin(patches, districts[["district_id", "geometry"]],
                        predicate="intersects", how="left").drop(columns="index_right")
    patches = patches[~patches.index.duplicated()].reset_index(drop=True)
    patches.insert(0, "patch_id", np.arange(1, len(patches) + 1))
    patches.to_file(C.GPKG, layer="new_builtup_patch", driver="GPKG")

    rows = []
    for _, d in districts.iterrows():
        m = dist == d.district_id
        b15 = (m & (code == 1)).sum() * CELL_KM2
        n1 = (m & (code == 2)).sum() * CELL_KM2
        n2 = (m & (code == 3)).sum() * CELL_KM2
        rows.append({"district": d["name"], "area_km2": d.area_km2, "built_2015_km2": b15,
                     "new_2015_2020_km2": n1, "new_2020_2025_km2": n2,
                     "new_total_km2": n1 + n2,
                     "growth_pct": 100 * (n1 + n2) / b15 if b15 else np.nan})
    t = pd.DataFrame(rows)
    tot = t.sum(numeric_only=True)
    tot["growth_pct"] = 100 * tot.new_total_km2 / tot.built_2015_km2
    t = pd.concat([t, pd.DataFrame([{"district": "Total", **tot}])], ignore_index=True)
    t.round(1).to_csv(C.OUT / "tables" / "urban_growth.csv", index=False)
    (C.OUT / "tables" / "change_noise.json").write_text(
        json.dumps({"noise_ratio_loss_over_gain": noise}, indent=2))
    print(t.round(1).to_string(index=False))
    print(f"noise ratio (spurious loss / gain): {noise:.2f} | patches: {len(patches)}")


if __name__ == "__main__":
    main()
