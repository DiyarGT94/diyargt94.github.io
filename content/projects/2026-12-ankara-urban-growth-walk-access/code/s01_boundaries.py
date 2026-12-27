"""Topic 1, Study area: district boundaries (OSM via Nominatim) and the common 30 m grid."""
import geopandas as gpd
import osmnx as ox
import pandas as pd

import config as C
from gis_io import make_grid


def main():
    parts = []
    for i, (name, query) in enumerate(C.DISTRICTS.items(), start=1):
        g = ox.geocode_to_gdf(query)[["geometry"]]
        g["district_id"] = i
        g["name"] = name
        parts.append(g)
    d = gpd.GeoDataFrame(pd.concat(parts, ignore_index=True), crs=parts[0].crs)
    d = d.to_crs(C.CRS)
    d["area_km2"] = d.area / 1e6
    d.to_file(C.GPKG, layer="district", driver="GPKG")
    grid = make_grid(d.total_bounds)
    print(d[["district_id", "name", "area_km2"]].round(1).to_string(index=False))
    print(f"Total {d.area_km2.sum():.0f} km2 | grid {grid['width']} x {grid['height']} cells")


if __name__ == "__main__":
    main()
