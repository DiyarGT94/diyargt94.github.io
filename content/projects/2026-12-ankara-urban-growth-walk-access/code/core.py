"""Core algorithms (numpy / scipy / scikit-learn only).

Kept free of GIS libraries so they can be unit-tested (tests/test_core.py).
"""
import numpy as np
from scipy import ndimage, sparse
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree


# ------------------------------------------------------------------ indices
def nd_index(a, b):
    """(a - b) / (a + b) with NaN where the denominator is 0."""
    a = a.astype("float32"); b = b.astype("float32")
    den = a + b
    with np.errstate(divide="ignore", invalid="ignore"):
        out = (a - b) / den
    out[~np.isfinite(out)] = np.nan
    return out


def ndvi(b5, b4):
    return nd_index(b5, b4)          # (NIR - red) / (NIR + red)  Tucker 1979


def ndbi(b6, b5):
    return nd_index(b6, b5)          # (SWIR1 - NIR) / (SWIR1 + NIR)  Zha et al. 2003


def local_mean_std(img, size=5):
    """5x5 moving-window mean and standard deviation (texture), NaN-aware."""
    valid = np.isfinite(img)
    x = np.where(valid, img, 0.0).astype("float64")
    w = valid.astype("float64")
    n = ndimage.uniform_filter(w, size, mode="nearest")
    s1 = ndimage.uniform_filter(x, size, mode="nearest")
    s2 = ndimage.uniform_filter(x * x, size, mode="nearest")
    with np.errstate(divide="ignore", invalid="ignore"):
        mean = s1 / n
        var = np.maximum(s2 / n - mean * mean, 0)
    mean[n == 0] = np.nan
    std = np.sqrt(var); std[n == 0] = np.nan
    mean[~valid] = np.nan; std[~valid] = np.nan
    return mean.astype("float32"), std.astype("float32")


def build_features(spring, summer):
    """25 features per pixel.

    spring / summer: dict band-name -> 2-D array of surface reflectance,
    band names B3, B4, B5, B6, B7.
    Returns (stack [25, H, W], names).
    """
    feats, names = [], []
    nd = {}
    for season, bands in (("spring", spring), ("summer", summer)):
        for b in ("B3", "B4", "B5", "B6", "B7"):
            feats.append(bands[b]); names.append(f"{b}_{season}")
        nd[season] = ndvi(bands["B5"], bands["B4"])
        feats.append(nd[season]); names.append(f"NDVI_{season}")
        nbi = ndbi(bands["B6"], bands["B5"])
        feats.append(nbi); names.append(f"NDBI_{season}")
        if season == "summer":
            summer_ndbi = nbi
    feats.append(nd["spring"] - nd["summer"]); names.append("dNDVI")
    # texture on summer layers: 5 layers x (mean, std) = 10 features
    for name, layer in (("B4", summer["B4"]), ("B5", summer["B5"]),
                        ("B6", summer["B6"]), ("NDVI", nd["summer"]),
                        ("NDBI", summer_ndbi)):
        m, s = local_mean_std(layer, 5)
        feats += [m, s]; names += [f"tex_mean_{name}", f"tex_std_{name}"]
    return np.stack(feats).astype("float32"), names


# ------------------------------------------------------------------ labels
def pure_cells(label10, factor=3, ignore=0):
    """Aggregate a fine label grid (10 m) to the coarse grid (30 m).

    Returns the class where all factor x factor sub-cells agree, else 0.
    """
    h, w = label10.shape
    h, w = h // factor * factor, w // factor * factor
    blk = label10[:h, :w].reshape(h // factor, factor, w // factor, factor)
    blk = blk.transpose(0, 2, 1, 3).reshape(h // factor, w // factor, -1)
    first = blk[..., 0]
    pure = np.all(blk == first[..., None], axis=-1) & (first != ignore)
    return np.where(pure, first, 0).astype("uint8")


def block_ids(shape, block_cells):
    r = np.arange(shape[0]) // block_cells
    c = np.arange(shape[1]) // block_cells
    ncols = c.max() + 1
    return (r[:, None] * ncols + c[None, :]).astype("int64")


def kappa(cm):
    cm = np.asarray(cm, float); n = cm.sum()
    po = np.trace(cm) / n
    pe = (cm.sum(0) * cm.sum(1)).sum() / n ** 2
    return (po - pe) / (1 - pe)


# ------------------------------------------------------------------ change
def remove_small_patches(mask, min_cells, connectivity=8):
    """Minimum mapping unit: drop connected patches smaller than min_cells."""
    structure = np.ones((3, 3)) if connectivity == 8 else None
    lab, n = ndimage.label(mask, structure=structure)
    if n == 0:
        return mask.astype(bool)
    sizes = np.bincount(lab.ravel())
    keep = sizes >= min_cells; keep[0] = False
    return keep[lab]


def change_map(p15, p20, p25, p_new=0.6, p_old=0.4, mmu=5):
    """Codes: 0 other, 1 built before 2015, 2 new 2015-2020, 3 new 2020-2025.

    Also returns the 'noise ratio' = spurious loss area / gain area.
    """
    new = remove_small_patches((p25 >= p_new) & (p15 <= p_old), mmu)
    loss = remove_small_patches((p15 >= p_new) & (p25 <= p_old), mmu)
    built15 = p15 >= p_new
    code = np.zeros(p15.shape, "uint8")
    code[built15] = 1
    code[new & (p20 >= p_new)] = 2
    code[new & (p20 < p_new)] = 3
    noise = loss.sum() / max(new.sum(), 1)
    return code, float(noise)


# ------------------------------------------------------------------ walking
def build_graph(n_nodes, u, v, length_m):
    """Undirected street graph as a symmetric sparse matrix (+1 super-source row)."""
    rows = np.concatenate([u, v]); cols = np.concatenate([v, u])
    w = np.concatenate([length_m, length_m]).astype("float64")
    w = np.maximum(w, 1e-3)          # zero weights would vanish in a sparse matrix
    # parallel edges: keep the shortest (a sparse matrix would add them up)
    order = np.lexsort((w, cols, rows))
    rows, cols, w = rows[order], cols[order], w[order]
    first = np.ones(len(rows), bool)
    first[1:] = (rows[1:] != rows[:-1]) | (cols[1:] != cols[:-1])
    return rows[first], cols[first], w[first]


def multi_source_distance(n_nodes, rows, cols, w, src_nodes, src_offset_m):
    """Multi-source Dijkstra via a virtual super-source node.

    The super-source (index n_nodes) is linked to every snapped stop node with
    weight = the stop's snap distance, so d(n) = min over stops of
    (snap distance + network distance). Returns metres per node (inf = unreachable).
    """
    s = n_nodes
    r = np.concatenate([rows, np.full(len(src_nodes), s)])
    c = np.concatenate([cols, src_nodes])
    ww = np.concatenate([w, np.maximum(src_offset_m, 1e-3)])
    g = sparse.csr_matrix((ww, (r, c)), shape=(n_nodes + 1, n_nodes + 1))
    d = dijkstra(g, directed=True, indices=s)
    return d[:n_nodes]


def snap_points(node_xy, pts_xy, max_dist):
    tree = cKDTree(node_xy)
    dist, idx = tree.query(pts_xy)
    ok = dist <= max_dist
    return idx[ok], dist[ok], ok


def cell_walk_minutes(node_xy, node_dist_m, cell_xy, speed, off_network_m):
    """T(i) = [d(n) + |i - n|] / v in minutes; inf if off-network or unreachable."""
    tree = cKDTree(node_xy)
    gap, idx = tree.query(cell_xy)
    t = (node_dist_m[idx] + gap) / speed / 60.0
    t[gap > off_network_m] = np.inf
    return t.astype("float32")


def time_class(t_min, breaks=(5, 10, 15)):
    """1: <=5, 2: 5-10, 3: 10-15, 4: >15 or no link."""
    cls = np.full(t_min.shape, 4, "uint8")
    for i, b in reversed(list(enumerate(breaks, start=1))):
        cls[t_min <= b] = i
    return cls


def coverage(new_mask, t_min, k, cell_area=900.0):
    """C_k = 100 * A(new and T <= k) / A(new)."""
    a_new = new_mask.sum() * cell_area
    if a_new == 0:
        return np.nan
    return 100.0 * (new_mask & (t_min <= k)).sum() * cell_area / a_new
