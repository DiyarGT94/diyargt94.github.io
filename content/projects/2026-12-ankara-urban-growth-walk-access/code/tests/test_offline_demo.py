"""Runs topics 4, 6, 7 and 8 end to end on the made-up town of demo.py (no internet)."""
import os
import subprocess
import sys
from pathlib import Path

import pytest

pd = pytest.importorskip("pandas")
pytest.importorskip("geopandas"); pytest.importorskip("rasterio"); pytest.importorskip("matplotlib")
ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="module")
def home(tmp_path_factory):
    h = tmp_path_factory.mktemp("demo")
    r = subprocess.run([sys.executable, "demo.py"], cwd=ROOT, env={**os.environ, "GEO403E_HOME": str(h)},
                       capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
    return h


def test_every_output_is_there(home):
    maps = {p.name for p in (home / "outputs/maps").glob("*.png")}
    assert maps == {"a_urban_growth.png", "b_walking_time.png", "c_spatial_mismatch.png",
                    "d_robustness.png", "e_stop_scenarios.png"}
    assert (home / "outputs/geo403e_g6.gpkg").exists()


def test_growth_is_what_was_built(home):
    t = pd.read_csv(home / "outputs/tables/urban_growth.csv").set_index("district")
    # 9 x 20, 14 x 16 and 16 x 12 street blocks of 120 m x 120 m
    assert abs(t.loc["Total", "new_total_km2"] - (9 * 20 + 14 * 16 + 16 * 12) * 0.0144) < 0.15


def test_three_neighbourhoods_three_answers(home):
    t = pd.read_csv(home / "outputs/tables/walk_access.csv").set_index("district")
    centre, east, west = t.loc["Centre"], t.loc["East"], t.loc["West"]
    assert centre.robust_access_km2 > 1                                  # next to mapped stops
    assert east.new_le15_pct < 1 and east.new_le15_upper_pct > 95        # depends on the stop data
    assert west.robust_gap_km2 == west.new_gt15_km2 > 2.5                # a gap in every scenario


def test_more_stops_never_reduce_access(home):
    t = pd.read_csv(home / "outputs/tables/walk_access.csv").dropna(subset=["new_le15_pct"])
    assert (t.new_le15_pct <= t.new_le15_routes_pct).all() and (t.new_le15_routes_pct <= t.new_le15_upper_pct).all()
    s = pd.read_csv(home / "outputs/tables/speed_sensitivity.csv").query("district == 'Total'")
    assert s.pivot(index="threshold_min", columns="speed_ms", values="coverage_pct").diff(axis=1).iloc[:, 1:].ge(0).all().all()
