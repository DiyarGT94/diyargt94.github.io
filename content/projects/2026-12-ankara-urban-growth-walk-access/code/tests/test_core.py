"""Unit tests for core.py with small synthetic data:  python -m pytest tests"""
import sys
from pathlib import Path

import numpy as np
from scipy.sparse.csgraph import dijkstra
from scipy import sparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import core  # noqa: E402


def test_ndvi_values():
    assert np.isclose(core.ndvi(np.array([0.5]), np.array([0.1]))[0], 0.4 / 0.6)
    assert np.isnan(core.ndvi(np.array([0.0]), np.array([0.0]))[0])


def test_texture_constant_image_has_zero_std():
    m, s = core.local_mean_std(np.full((10, 10), 0.3, "float32"))
    assert np.allclose(m, 0.3) and np.allclose(s, 0, atol=1e-6)


def test_build_features_gives_25():
    rng = np.random.default_rng(0)
    b = {k: rng.random((20, 20)).astype("float32") for k in ("B3", "B4", "B5", "B6", "B7")}
    stack, names = core.build_features(b, b)
    assert stack.shape == (25, 20, 20) and len(set(names)) == 25
    assert np.allclose(stack[names.index("dNDVI")], 0)   # same image both seasons


def test_pure_cells():
    lab = np.ones((6, 6), "uint8")
    lab[0, 0] = 2                    # first 30 m cell mixed
    out = core.pure_cells(lab, 3)
    assert out.tolist() == [[0, 1], [1, 1]]


def test_mmu_removes_small_patches():
    m = np.zeros((10, 10), bool)
    m[1:3, 1:3] = True               # 4 cells -> removed
    m[5:8, 5:7] = True               # 6 cells -> kept
    out = core.remove_small_patches(m, 5)
    assert out.sum() == 6 and not out[1, 1]


def test_change_rule_and_periods():
    p15 = np.zeros((10, 10)); p20 = np.zeros((10, 10)); p25 = np.zeros((10, 10))
    p15[0:2, :] = p20[0:2, :] = p25[0:2, :] = 0.9   # built before 2015, still built
    p20[4:6, 0:5] = 0.8; p25[4:6, 0:5] = 0.8  # new 2015-2020 (10 cells)
    p25[8:10, 0:5] = 0.7                     # new 2020-2025 (10 cells)
    p25[8, 9] = 0.9                          # 1 noisy pixel -> removed by MMU
    code, noise = core.change_map(p15, p20, p25)
    assert (code == 1).sum() == 20 and (code == 2).sum() == 10 and (code == 3).sum() == 10
    assert code[8, 9] == 0 and noise == 0


def test_multi_source_equals_brute_force():
    rng = np.random.default_rng(1)
    n = 60
    xy = rng.random((n, 2)) * 1000
    u = rng.integers(0, n, 200); v = rng.integers(0, n, 200)
    keep = u != v
    u, v = u[keep], v[keep]
    length = np.linalg.norm(xy[u] - xy[v], axis=1)
    rows, cols, w = core.build_graph(n, u, v, length)
    assert len(set(zip(rows, cols))) == len(rows)   # no duplicate entries
    src = np.array([3, 17, 42]); off = np.array([10.0, 0.0, 55.0])
    d = core.multi_source_distance(n, rows, cols, w, src, off)
    g = sparse.csr_matrix((w, (rows, cols)), shape=(n, n))
    each = dijkstra(g, directed=False, indices=src) + off[:, None]
    assert np.allclose(d, each.min(0), atol=0.01)


def test_walk_minutes_and_classes():
    node_xy = np.array([[0.0, 0.0], [1000.0, 0.0]])
    node_d = np.array([0.0, 1000.0])
    cells = np.array([[0.0, 100.0], [1000.0, 0.0], [5000.0, 0.0]])
    t = core.cell_walk_minutes(node_xy, node_d, cells, 1.2, 300)
    assert np.isclose(t[0], 100 / 1.2 / 60) and np.isclose(t[1], 1000 / 1.2 / 60)
    assert np.isinf(t[2])                    # 4 km from any node -> off-network
    assert core.time_class(t).tolist() == [1, 3, 4]


def test_coverage():
    new = np.array([True, True, True, True, False])
    t = np.array([3.0, 8.0, 20.0, np.inf, 1.0])
    assert core.coverage(new, t, 5) == 25 and core.coverage(new, t, 15) == 50
