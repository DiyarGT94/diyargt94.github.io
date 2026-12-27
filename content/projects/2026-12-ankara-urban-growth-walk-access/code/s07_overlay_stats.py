"""Topic 7, Access and certainty: overlay of new built-up land and walking time; all result tables."""
import geopandas as gpd
import numpy as np
import pandas as pd
import pyogrio

import config as C
import core
from gis_io import district_raster, load_grid, read_tif, write_tif

KM2 = C.RES * C.RES / 1e6
T = C.OUT / "tables"


def t_of(tag):
    return np.nan_to_num(read_tif(C.DATA / f"walk_time_{tag}.tif"), nan=np.inf)


def main():
    grid = load_grid()
    districts = gpd.read_file(C.GPKG, layer="district")
    dist = district_raster(districts, grid)
    code = read_tif(C.DATA / "urban_change_2015_2025.tif")
    new = (code == 2) | (code == 3)
    old = code == 1
    base = t_of(f"mapped_v{C.BASE_SPEED:.1f}")
    upper = t_of(f"upper_v{C.BASE_SPEED:.1f}")
    routes = t_of(f"routes_v{C.BASE_SPEED:.1f}")

    # map (c): 1-4 new built-up by walk class, 5 built before 2015, 6 other
    mm = np.zeros(code.shape, "uint8")
    mm[dist > 0] = 6
    mm[old] = 5
    mm[new] = core.time_class(base[new])
    write_tif(C.DATA / f"mismatch_v{C.BASE_SPEED:.1f}.tif", mm, grid, nodata=0)

    # map (d): 1 robust access, 2 only via arterials, 3 robust gap, 4 old built, 5 other
    rb = np.zeros(code.shape, "uint8")
    rb[dist > 0] = 5
    rb[old] = 4
    rb[new & (upper > 15)] = 3
    rb[new & (upper <= 15) & (base > 15)] = 2
    rb[new & (base <= 15)] = 1
    write_tif(C.DATA / "robustness.tif", rb, grid, nodata=0)

    stops = gpd.read_file(C.GPKG, layer="transit_stop")
    rows = []
    for did, name in list(zip(districts.district_id, districts["name"])) + [(None, "Total")]:
        m = dist > 0 if did is None else dist == did
        st = stops[stops.district_id.notna()] if did is None \
            else stops[stops.district_id == did]
        nb, nr = int((st["mode"] == "bus").sum()), int((st["mode"] == "rail").sum())
        built = (m & old).sum() * KM2
        rows.append({
            "district": name, "bus_stops": nb, "rail_stops": nr,
            "bus_stops_per_built_km2": nb / built if built else np.nan,
            "old_built_le15_pct": core.coverage(m & old, base, 15),
            **{f"new_le{k}_pct": core.coverage(m & new, base, k) for k in C.TIME_CLASSES_MIN},
            "new_le15_routes_pct": core.coverage(m & new, routes, 15),
            "new_le15_upper_pct": core.coverage(m & new, upper, 15),
            "new_gt15_km2": (m & new & (base > 15)).sum() * KM2,
            "robust_access_km2": (m & (rb == 1)).sum() * KM2,
            "depends_on_stop_data_km2": (m & (rb == 2)).sum() * KM2,
            "robust_gap_km2": (m & (rb == 3)).sum() * KM2,
        })
    acc = pd.DataFrame(rows)
    acc.round(1).to_csv(T / "walk_access.csv", index=False)
    print(acc.round(1).to_string(index=False))

    sens = []
    for v in C.WALK_SPEEDS:
        tv = t_of(f"mapped_v{v:.1f}")
        for did, name in list(zip(districts.district_id, districts["name"])) + [(None, "Total")]:
            m = (dist > 0 if did is None else dist == did) & new
            for k in C.TIME_CLASSES_MIN:
                sens.append({"district_id": did if did else 0, "district": name,
                             "speed_ms": v, "threshold_min": k,
                             "coverage_pct": core.coverage(m, tv, k)})
    sens = pd.DataFrame(sens)
    sens.round(1).to_csv(T / "speed_sensitivity.csv", index=False)
    print(sens[sens.district == "Total"].pivot(index="threshold_min", columns="speed_ms",
                                               values="coverage_pct").round(1))
    pyogrio.write_dataframe(sens.assign(stat_id=range(1, len(sens) + 1)), C.GPKG,
                            layer="coverage_stat", driver="GPKG")


if __name__ == "__main__":
    main()
