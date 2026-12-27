"""Topic 3, Land cover: WorldCover 2020 labels, Random Forest, accuracy, land-cover maps.

Training data: pure 30 m cells of ESA WorldCover 2020 (all 3 x 3 10 m
sub-cells have the same class), matched with the 2020 epoch features.
Train / test cells come from different 1 km blocks (no spatial leakage).
The trained model is applied to the 2015, 2020 and 2025 epochs.
"""
import json

import geopandas as gpd
import numpy as np
import odc.stac
import pandas as pd
import planetary_computer
import pystac_client
from odc.geo.geobox import GeoBox
from pyproj import Transformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support

import config as C
import core
from gis_io import district_raster, load_grid, read_tif, write_tif

TABLES = C.OUT / "tables"


def worldcover_labels(grid):
    gbox10 = GeoBox.from_bbox((grid["minx"], grid["miny"], grid["maxx"], grid["maxy"]),
                              crs=C.CRS, resolution=C.RES / 3)
    tr = Transformer.from_crs(C.CRS, "EPSG:4326", always_xy=True)
    lon0, lat0 = tr.transform(grid["minx"], grid["miny"])
    lon1, lat1 = tr.transform(grid["maxx"], grid["maxy"])
    cat = pystac_client.Client.open(C.STAC_URL, modifier=planetary_computer.sign_inplace)
    items = list(cat.search(collections=[C.WORLDCOVER_COLLECTION],
                            bbox=[lon0, lat0, lon1, lat1],
                            datetime=f"{C.WORLDCOVER_YEAR}").items())
    ds = odc.stac.load(items, bands=["map"], geobox=gbox10, resampling="nearest",
                       groupby="solar_day", chunks={"x": 4096, "y": 4096})
    wc = ds["map"].isel(time=0).values
    lut = np.zeros(256, "uint8")
    for code, cls in C.WORLDCOVER_TO_CLASS.items():
        lut[code] = cls
    labels = core.pure_cells(lut[wc], factor=3)
    write_tif(C.DATA / "worldcover2020_pure30.tif", labels, grid, nodata=0)
    return labels


def epoch_features(epoch):
    names = ["B3", "B4", "B5", "B6", "B7"]
    sp = read_tif(C.DATA / f"landsat_{epoch}_spring.tif")
    su = read_tif(C.DATA / f"landsat_{epoch}_summer.tif")
    return core.build_features(dict(zip(names, sp)), dict(zip(names, su)))


def sample(labels, feats, area_mask, rng):
    ok = (labels > 0) & area_mask & np.all(np.isfinite(feats), axis=0)
    blocks = core.block_ids(labels.shape, int(round(C.BLOCK_M / C.RES)))
    idx = []
    for cls in C.CLASS_NAMES:
        cand = np.flatnonzero(ok & (labels == cls))
        if len(cand) > C.MAX_SAMPLES_PER_CLASS:
            cand = rng.choice(cand, C.MAX_SAMPLES_PER_CLASS, replace=False)
        idx.append(cand)
    idx = np.concatenate(idx)
    ub = np.unique(blocks.ravel()[idx])
    test_blocks = rng.choice(ub, int(len(ub) * C.TEST_SHARE), replace=False)
    is_test = np.isin(blocks.ravel()[idx], test_blocks)
    X = feats.reshape(feats.shape[0], -1)[:, idx].T
    y = labels.ravel()[idx]
    return X[~is_test], y[~is_test], X[is_test], y[is_test]


def fit_rf(X, y):
    rf = RandomForestClassifier(n_estimators=C.RF_TREES, max_features=C.RF_MAX_FEATURES,
                                n_jobs=-1, random_state=C.RANDOM_STATE)
    return rf.fit(X, y)


def metrics(y_true, y_pred):
    classes = sorted(C.CLASS_NAMES)
    cm = confusion_matrix(y_true, y_pred, labels=classes)
    p, r, f, _ = precision_recall_fscore_support(y_true, y_pred, labels=classes,
                                                 zero_division=0)
    bt, bp = y_true == 1, y_pred == 1
    return {
        "overall_accuracy": float(np.trace(cm) / cm.sum()),
        "kappa": float(core.kappa(cm)),
        "built_vs_nonbuilt_accuracy": float((bt == bp).mean()),
        "per_class": {C.CLASS_NAMES[c]: {"precision": float(p[i]), "recall": float(r[i]),
                                         "f1": float(f[i])} for i, c in enumerate(classes)},
        "confusion_matrix": cm.tolist(),
    }


def main():
    grid = load_grid()
    districts = gpd.read_file(C.GPKG, layer="district")
    area = district_raster(districts, grid) > 0
    rng = np.random.default_rng(C.RANDOM_STATE)

    labels = worldcover_labels(grid)
    feats20, names = epoch_features(2020)
    Xtr, ytr, Xte, yte = sample(labels, feats20, area, rng)
    print(f"training cells {len(ytr)} | test cells {len(yte)}")

    # method iterations: 5 bands -> + texture -> all 25 features
    sets = {
        "5 summer bands": [n for n in names if n.endswith("_summer") and n[0] == "B"],
        "+ texture": [n for n in names if (n.endswith("_summer") and n[0] == "B")
                      or n.startswith("tex_")],
        "all 25 (+ seasons, dNDVI)": names,
    }
    iters = {}
    for label, cols in sets.items():
        ci = [names.index(c) for c in cols]
        m = fit_rf(Xtr[:, ci], ytr)
        iters[label] = float((m.predict(Xte[:, ci]) == yte).mean())
        print(f"  OA with {label:28s}: {iters[label]:.3f}")

    rf = fit_rf(Xtr, ytr)
    acc = metrics(yte, rf.predict(Xte))
    acc.update({"n_train": int(len(ytr)), "n_test": int(len(yte)), "iterations": iters})
    (TABLES / "accuracy.json").write_text(json.dumps(acc, indent=2))
    pd.Series(rf.feature_importances_, index=names).sort_values(ascending=False) \
        .to_csv(TABLES / "feature_importance.csv", header=["importance"])
    print(f"OA {acc['overall_accuracy']:.3f}  kappa {acc['kappa']:.2f}  "
          f"built/non-built {acc['built_vs_nonbuilt_accuracy']:.3f}")

    built_col = list(rf.classes_).index(1)
    for epoch in C.EPOCHS:
        feats = feats20 if epoch == 2020 else epoch_features(epoch)[0]
        ok = area & np.all(np.isfinite(feats), axis=0)
        X = feats.reshape(feats.shape[0], -1)[:, ok.ravel()].T
        prob = np.full(ok.size, np.nan, "float32")
        cls = np.zeros(ok.size, "uint8")
        pos = np.flatnonzero(ok.ravel())
        for s in range(0, len(X), 300_000):
            pr = rf.predict_proba(X[s:s + 300_000])
            prob[pos[s:s + 300_000]] = pr[:, built_col]
            cls[pos[s:s + 300_000]] = rf.classes_[pr.argmax(1)]
        write_tif(C.DATA / f"p_builtup_{epoch}.tif", prob.reshape(ok.shape), grid, nodata=np.nan)
        write_tif(C.DATA / f"landcover_{epoch}.tif", cls.reshape(ok.shape), grid, nodata=0)
        print(f"  classified {epoch}")


if __name__ == "__main__":
    main()
