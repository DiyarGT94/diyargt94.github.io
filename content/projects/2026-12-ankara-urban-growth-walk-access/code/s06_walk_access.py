"""Topic 6, Walking time: to the nearest stop, by multi-source Dijkstra (SciPy).

Edge cost = length / v. Walking speed is constant, so one Dijkstra run in
metres gives the result for every speed: T = distance / v.
Scenarios: 'mapped' = OSM stops snapped <= 150 m to the network;
'routes' = mapped stops + a stop at every node on an OSM bus route;
'upper' = mapped stops + a stop at every node on an arterial road.
"""
import geopandas as gpd
import numpy as np
import shapely
from scipy.spatial import cKDTree
from rasterio.features import shapes
from shapely.geometry import shape
from shapely.ops import unary_union

import config as C
import core
from gis_io import cell_centres, district_raster, load_grid, write_tif


def main():
    grid = load_grid()
    districts = gpd.read_file(C.GPKG, layer="district")
    area = district_raster(districts, grid) > 0
    g = np.load(C.DATA / "walk_graph.npz")
    node_xy = np.column_stack([g["x"], g["y"]])
    n = len(node_xy)
    rows, cols, w = core.build_graph(n, g["u"], g["v"], g["length"])

    stops = gpd.read_file(C.GPKG, layer="transit_stop")
    sxy = np.column_stack([stops.geometry.x, stops.geometry.y])
    src, off, ok = core.snap_points(node_xy, sxy, C.SNAP_MAX_M)
    print(f"stops snapped <= {C.SNAP_MAX_M} m: {ok.sum():,} of {len(stops):,}")

    art_nodes = np.unique(np.concatenate([g["u"][g["arterial"]], g["v"][g["arterial"]]]))
    routes = gpd.read_file(C.GPKG, layer="bus_route")
    pts = shapely.get_coordinates(shapely.segmentize(routes.geometry.values, C.ROUTE_SAMPLE_M))
    hits = cKDTree(node_xy).query_ball_point(pts, C.ROUTE_NODE_M)
    hits = [np.asarray(h, int) for h in hits if len(h)]
    route_nodes = np.unique(np.concatenate(hits)) if hits else np.array([], int)
    print(f"network nodes on OSM bus routes: {len(route_nodes):,} | arterial nodes: {len(art_nodes):,}")
    scen = {
        "mapped": (src, off),
        "routes": (np.concatenate([src, route_nodes]),
                   np.concatenate([off, np.zeros(len(route_nodes))])),
        "upper": (np.concatenate([src, art_nodes]),
                  np.concatenate([off, np.zeros(len(art_nodes))])),
    }
    cxy, r, c = cell_centres(grid, area)
    catch = []
    for name, (s_nodes, s_off) in scen.items():
        d = core.multi_source_distance(n, rows, cols, w, s_nodes, s_off)
        speeds = C.WALK_SPEEDS if name == "mapped" else [C.BASE_SPEED]
        for v in speeds:
            t = core.cell_walk_minutes(node_xy, d, cxy, v, C.OFF_NETWORK_M)
            tgrid = np.full((grid["height"], grid["width"]), np.nan, "float32")
            tgrid[r, c] = t
            tag = f"{name}_v{v:.1f}"
            write_tif(C.DATA / f"walk_time_{tag}.tif", tgrid, grid, nodata=np.nan)
            cls = np.zeros(tgrid.shape, "uint8")
            cls[r, c] = core.time_class(t, C.TIME_CLASSES_MIN)
            write_tif(C.DATA / f"walk_class_{tag}.tif", cls, grid, nodata=0)
            if name == "mapped":
                for k in C.TIME_CLASSES_MIN:
                    m = (np.nan_to_num(tgrid, nan=np.inf) <= k).astype("uint8")
                    polys = [shape(p) for p, val in
                             shapes(m, mask=m == 1, transform=grid["transform"])]
                    catch.append({"speed_ms": v, "threshold_min": k,
                                  "geometry": unary_union(polys)})
            print(f"  {tag}: done")
    gpd.GeoDataFrame(catch, crs=C.CRS).assign(catchment_id=lambda x: range(1, len(x) + 1)) \
        .to_file(C.GPKG, layer="catchment", driver="GPKG")


if __name__ == "__main__":
    main()
