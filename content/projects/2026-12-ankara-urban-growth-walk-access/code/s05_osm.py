"""Topic 5, Streets and stops: OpenStreetMap walk network and transit stops (Overpass API).

Large requests time out on public Overpass servers, so the
polygon is split into small tiles (OSMnx max_query_area_size) and the
download is retried on other Overpass mirrors.
"""
import geopandas as gpd
import time

import requests
from shapely.geometry import LineString
import numpy as np
import osmnx as ox
import pandas as pd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import config as C

RAIL_VALUES = {"station", "halt", "stop", "subway_entrance"}


def with_mirrors(fn, *args, **kw):
    last = None
    for url in C.OVERPASS_MIRRORS:
        ox.settings.overpass_url = url          # OSMnx >= 2.0
        ox.settings.overpass_endpoint = url     # OSMnx 1.x
        try:
            print(f"  Overpass: {url}")
            return fn(*args, **kw)
        except Exception as e:                  # time-out, 429, 504 ...
            print(f"  failed ({type(e).__name__}), next mirror")
            last = e
    raise last


def to_undirected(G):
    try:
        return ox.convert.to_undirected(G)       # OSMnx >= 2.0
    except AttributeError:
        return ox.utils_graph.get_undirected(G)  # OSMnx 1.x


def stop_mode(row):
    rw = str(row.get("railway", ""))
    st = str(row.get("station", ""))
    if rw in RAIL_VALUES or st in ("subway", "train", "light_rail") \
            or str(row.get("train", "")) == "yes" or str(row.get("subway", "")) == "yes":
        return "rail"
    return "bus"


def dedupe(points_xy, modes, tol):
    """Merge same-mode stop features closer than tol metres (platform + pole + ...)."""
    keep_xy, keep_mode, n_raw = [], [], []
    for m in np.unique(modes):
        xy = points_xy[modes == m]
        pairs = cKDTree(xy).query_pairs(tol, output_type="ndarray")
        n = len(xy)
        g = coo_matrix((np.ones(len(pairs)), (pairs[:, 0], pairs[:, 1])), shape=(n, n)) \
            if len(pairs) else coo_matrix((n, n))
        _, lab = connected_components(g, directed=False)
        for k in np.unique(lab):
            keep_xy.append(xy[lab == k].mean(0)); keep_mode.append(m)
            n_raw.append(int((lab == k).sum()))
    return np.array(keep_xy), np.array(keep_mode), np.array(n_raw)


def bus_routes(poly_wgs84, districts):
    """Ways of OSM bus-route relations (route=bus) inside the study-area bounding box."""
    w, s, e, n = poly_wgs84.bounds
    bb = f"{s},{w},{n},{e}"
    q = f'[out:json][timeout:300];relation["route"="bus"]({bb})->.r;way(r.r)({bb});out geom;'
    els = None
    for attempt in range(2):
        for url in C.OVERPASS_MIRRORS:
            try:
                print(f"  Overpass (bus routes): {url}")
                r = requests.post(url + "/interpreter", data={"data": q}, timeout=400)
                r.raise_for_status()
                js = r.json()
                if "elements" not in js:
                    raise ValueError(js.get("remark", "no elements in response"))
                els = js["elements"]
                break
            except Exception as ex:
                print(f"  failed ({type(ex).__name__}: {str(ex)[:120]}), next mirror")
        if els is not None:
            break
        time.sleep(60)
    if els is None:
        print("  WARNING: bus routes could not be downloaded; scenario 'routes' will equal 'mapped'")
        els = []
    lines = [LineString([(p["lon"], p["lat"]) for p in el["geometry"]])
             for el in els if el["type"] == "way" and len(el.get("geometry", [])) > 1]
    g = gpd.GeoDataFrame(geometry=lines, crs=4326).to_crs(C.CRS)
    if len(g):
        g = gpd.clip(g, districts.buffer(500).union_all() if hasattr(districts, "union_all")
                     else districts.buffer(500).unary_union)
        g = g[~g.is_empty].reset_index(drop=True)
    g["route_way_id"] = range(1, len(g) + 1)
    g.to_file(C.GPKG, layer="bus_route", driver="GPKG")
    print(f"bus-route ways (OSM route=bus): {len(g):,} | {g.length.sum()/1000:,.0f} km")


def main():
    ox.settings.requests_timeout = 600
    ox.settings.max_query_area_size = 250 * 1000 * 1000    # 250 km2 tiles
    ox.settings.overpass_rate_limit = False   # shared cloud IPs: the slot check itself can hang
    ox.settings.use_cache = True
    ox.settings.log_console = True
    districts = gpd.read_file(C.GPKG, layer="district")
    poly = districts.to_crs(4326).union_all() if hasattr(districts, "union_all") \
        else districts.to_crs(4326).unary_union

    # --- walk network
    G = with_mirrors(ox.graph_from_polygon, poly, network_type="walk",
                     simplify=True, retain_all=True)
    G = ox.project_graph(G, to_crs=C.CRS)
    nodes, edges = ox.graph_to_gdfs(to_undirected(G))
    nodes = nodes.reset_index()
    edges = edges.reset_index()
    osm_ways = set()
    for o in edges["osmid"]:
        osm_ways.update(o if isinstance(o, list) else [o])
    node_index = pd.Series(np.arange(len(nodes)), index=nodes["osmid"])
    hw = edges["highway"].apply(lambda h: h if isinstance(h, list) else [h])
    arterial = hw.apply(lambda h: any(x in C.ARTERIALS for x in h)).values
    np.savez(C.DATA / "walk_graph.npz",
             x=nodes.geometry.x.values, y=nodes.geometry.y.values,
             u=node_index[edges["u"]].values, v=node_index[edges["v"]].values,
             length=edges["length"].values.astype("float64"), arterial=arterial)
    we = gpd.GeoDataFrame({
        "edge_id": np.arange(1, len(edges) + 1),
        "u_node": edges["u"].values, "v_node": edges["v"].values,
        "length_m": edges["length"].values,
        "walk_time_s": edges["length"].values / C.BASE_SPEED,
        "highway": hw.apply(lambda h: ",".join(map(str, h))).values,
    }, geometry=edges.geometry.values, crs=C.CRS)
    we.to_file(C.GPKG, layer="walk_edge", driver="GPKG")
    print(f"walk network: {len(osm_ways):,} OSM ways | {edges['length'].sum()/1000:,.0f} km | "
          f"{len(nodes):,} nodes | {len(edges):,} edges")

    # --- stops
    feats = with_mirrors(ox.features_from_polygon, poly, tags=C.STOP_TAGS)
    feats = feats.to_crs(C.CRS).reset_index()
    feats["geometry"] = feats.geometry.centroid
    feats["mode"] = feats.apply(stop_mode, axis=1)
    raw_counts = feats["mode"].value_counts().to_dict()
    xy, modes, n_raw = dedupe(np.column_stack([feats.geometry.x, feats.geometry.y]),
                              feats["mode"].values, C.STOP_DEDUP_M)
    stops = gpd.GeoDataFrame({"stop_id": np.arange(1, len(xy) + 1), "mode": modes,
                              "n_osm_features": n_raw, "source": "OSM"},
                             geometry=gpd.points_from_xy(xy[:, 0], xy[:, 1]), crs=C.CRS)
    stops = gpd.sjoin(stops, districts[["district_id", "geometry"]],
                      predicate="within", how="left").drop(columns="index_right")
    stops.to_file(C.GPKG, layer="transit_stop", driver="GPKG")
    print(f"stop features (raw OSM): {len(feats):,} {raw_counts}")
    print(f"stops after merging features < {C.STOP_DEDUP_M} m: {len(stops):,} "
          f"{stops['mode'].value_counts().to_dict()}")

    # --- bus-route lines (scenario 'routes')
    bus_routes(poly, districts)


if __name__ == "__main__":
    main()
