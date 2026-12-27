"""Shared GIS helpers: the common 30 m grid, raster I/O, district masks."""
import json

import numpy as np
import rasterio
from rasterio.features import rasterize
from rasterio.transform import from_origin

import config as C

GRID_JSON = C.DATA / "grid.json"


def make_grid(bounds, res=C.RES, pad=600):
    """Snap the study-area bounds (EPSG:5255) to a multiple of res."""
    minx, miny, maxx, maxy = bounds
    minx = np.floor((minx - pad) / res) * res
    miny = np.floor((miny - pad) / res) * res
    maxx = np.ceil((maxx + pad) / res) * res
    maxy = np.ceil((maxy + pad) / res) * res
    grid = {"crs": C.CRS, "res": res, "minx": minx, "miny": miny,
            "maxx": maxx, "maxy": maxy,
            "width": int(round((maxx - minx) / res)),
            "height": int(round((maxy - miny) / res))}
    GRID_JSON.write_text(json.dumps(grid, indent=2))
    return grid


def load_grid():
    g = json.loads(GRID_JSON.read_text())
    g["transform"] = from_origin(g["minx"], g["maxy"], g["res"], g["res"])
    return g


def cell_centres(grid, mask=None):
    """x, y of cell centres (optionally only where mask is True)."""
    rows, cols = (np.nonzero(mask) if mask is not None
                  else np.indices((grid["height"], grid["width"])).reshape(2, -1))
    x = grid["minx"] + (cols + 0.5) * grid["res"]
    y = grid["maxy"] - (rows + 0.5) * grid["res"]
    return np.column_stack([x, y]), rows, cols


def write_tif(path, arr, grid, nodata=None):
    arr = np.asarray(arr)
    if arr.ndim == 2:
        arr = arr[None]
    with rasterio.open(path, "w", driver="GTiff", height=grid["height"],
                       width=grid["width"], count=arr.shape[0], dtype=arr.dtype,
                       crs=grid["crs"], transform=grid["transform"],
                       nodata=nodata, compress="deflate", tiled=True) as dst:
        dst.write(arr)


def read_tif(path):
    with rasterio.open(path) as src:
        a = src.read()
    return a[0] if a.shape[0] == 1 else a


def district_raster(districts, grid):
    """Raster of district_id (0 = outside study area)."""
    shapes = [(geom, int(i)) for geom, i in
              zip(districts.geometry, districts["district_id"])]
    return rasterize(shapes, out_shape=(grid["height"], grid["width"]),
                     transform=grid["transform"], fill=0, dtype="uint8")
