"""Offline demo: the automation on a made-up town, without internet, in under a minute.

    python demo.py

It invents what topics 1, 2, 3 and 5 would download (three districts, three years of
built-up probability, a street network, stops and one bus route) and hands them to the
real code of topics 4, 6, 7 and 8. The result, with its maps, is in demo_output/.

The town has three new neighbourhoods on purpose:
  one next to the old centre       -> on foot to a mapped stop
  one along the main road          -> depends on whether that road has stops nobody mapped
  one far from everything          -> a gap in every scenario
"""
import os
from pathlib import Path

os.environ.setdefault("GEO403E_HOME", str(Path(__file__).resolve().parent / "demo_output"))

import geopandas as gpd                                    # noqa: E402
import numpy as np                                         # noqa: E402
from shapely.geometry import LineString, Point, box        # noqa: E402

import config as C                                         # noqa: E402
from gis_io import cell_centres, district_raster, load_grid, make_grid, write_tif  # noqa: E402

X0, Y0 = 460_000, 4_420_000          # a corner in EPSG:5255, metres
STEP = 120                           # street spacing (m)
MAIN_ROW, MAIN_COL = 50, 60          # the two main roads, in street steps
OLD = [(48, 38, 72, 62)]             # built before 2015: column, row, column, row
NEW = {2020: [(73, 40, 82, 60)],     # next to the centre
       2025: [(98, 42, 112, 58), (14, 10, 30, 22)]}   # on the main road; far away


def rect(c0, r0, c1, r1):
    return box(X0 + c0 * STEP, Y0 + r0 * STEP, X0 + c1 * STEP, Y0 + r1 * STEP)


def study_area():
    parts = {"West": box(X0, Y0, X0 + 5400, Y0 + 13200),
             "Centre": box(X0 + 5400, Y0, X0 + 10200, Y0 + 13200),
             "East": box(X0 + 10200, Y0, X0 + 15000, Y0 + 13200)}
    d = gpd.GeoDataFrame({"district_id": range(1, 4), "name": list(parts)},
                         geometry=list(parts.values()), crs=C.CRS)
    d["area_km2"] = d.area / 1e6
    d.to_file(C.GPKG, layer="district", driver="GPKG")
    make_grid(d.total_bounds)
    return d


def built_probability(districts):
    grid = load_grid(); rng = np.random.default_rng(C.RANDOM_STATE)
    area = district_raster(districts, grid) > 0
    xy, r, c = cell_centres(grid, area)
    built = np.zeros(len(xy), bool)
    for year in C.EPOCHS:
        for q in OLD if year == 2015 else NEW[year]:
            x0, y0, x1, y1 = rect(*q).bounds
            built |= (xy[:, 0] > x0) & (xy[:, 0] < x1) & (xy[:, 1] > y0) & (xy[:, 1] < y1)
        p = np.full((grid["height"], grid["width"]), np.nan, "float32")
        p[r, c] = np.clip(np.where(built, 0.85, 0.12) + rng.normal(0, 0.07, len(xy)), 0, 1)
        write_tif(C.DATA / f"p_builtup_{year}.tif", p, grid, nodata=np.nan)


def streets():
    cols, rows = np.meshgrid(np.arange(1, 125), np.arange(1, 110))
    keep = (rows == MAIN_ROW) | ((cols == MAIN_COL) & (rows < 66))
    for c0, r0, c1, r1 in OLD + NEW[2020] + NEW[2025]:
        keep |= (cols >= c0) & (cols <= c1) & (rows >= r0) & (rows <= r1)
    number = np.full(keep.shape, -1); number[keep] = np.arange(keep.sum())
    u, v, main = [], [], []
    for dr, dc in ((0, 1), (1, 0)):
        a, b = number[:keep.shape[0] - dr, :keep.shape[1] - dc], number[dr:, dc:]
        ok = (a >= 0) & (b >= 0)
        u.append(a[ok]); v.append(b[ok])
        on = (rows == MAIN_ROW) if dc else ((cols == MAIN_COL) & (rows < 66))
        main.append(on[:keep.shape[0] - dr, :keep.shape[1] - dc][ok])
    u, v, main = map(np.concatenate, (u, v, main))
    np.savez(C.DATA / "walk_graph.npz", x=X0 + cols[keep] * STEP, y=Y0 + rows[keep] * STEP,
             u=u, v=v, length=np.full(len(u), float(STEP)), arterial=main)


def stops(districts):
    at = [(c, MAIN_ROW, "bus") for c in range(48, 77, 4)] + \
         [(MAIN_COL, r, "bus") for r in range(38, 63, 4)] + [(54, MAIN_ROW + 4, "rail")]
    s = gpd.GeoDataFrame({"stop_id": range(1, len(at) + 1), "mode": [m for *_, m in at],
                          "n_osm_features": 1, "source": "made up"},
                         geometry=[Point(X0 + c * STEP + 12, Y0 + r * STEP + 9) for c, r, _ in at], crs=C.CRS)
    s = gpd.sjoin(s, districts[["district_id", "geometry"]], predicate="within", how="left").drop(columns="index_right")
    s.to_file(C.GPKG, layer="transit_stop", driver="GPKG")
    line = LineString([(X0 + 48 * STEP, Y0 + MAIN_ROW * STEP), (X0 + 90 * STEP, Y0 + MAIN_ROW * STEP)])
    gpd.GeoDataFrame({"route_way_id": [1]}, geometry=[line], crs=C.CRS).to_file(C.GPKG, layer="bus_route", driver="GPKG")


def main():
    import run_all
    import s08_maps
    s08_maps.CAPTION = dict.fromkeys(s08_maps.CAPTION, "Made-up town from demo.py, not a real place")
    d = study_area(); built_probability(d); streets(); stops(d)
    print("made-up town ready; topics 1, 2, 3 and 5 are skipped, they need the internet")
    run_all.run([4, 6, 7, 8])
    print(f"\nMaps: {C.OUT / 'maps'}")


if __name__ == "__main__":
    main()
