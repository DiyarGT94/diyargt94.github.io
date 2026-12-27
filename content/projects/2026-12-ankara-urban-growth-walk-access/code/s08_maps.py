"""Topic 8, Maps: the four poster maps (a)-(d) and the scenario chart (e) as PNG files."""
import geopandas as gpd
import matplotlib
import numpy as np
import pandas as pd

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.colors import ListedColormap
from matplotlib.lines import Line2D
from matplotlib.patches import Patch

import config as C
from gis_io import load_grid, read_tif

MAPS = C.OUT / "maps"
OTHER, OLD = "#f2efe9", "#9aa3ad"
NAVY = "#0b2a4a"
CAPTION = {
    "a": "Random Forest (25 features) on Landsat 8/9 30 m, 3-year spring+summer epoch medians\n"
         "· P(built) rule, MMU 0.45 ha · EPSG:5255",
    "b": "Multi-source Dijkstra on OSM walk network · stops: OSM bus stops/platforms and rail\nstations",
    "c": "New built-up 2015–2025 coloured by walking time to the nearest stop at 1.2 m/s",
    "d": "New built-up 2015–2025, 1.2 m/s. Lower bound: OSM-mapped stops. Upper bound: a stop\n"
         "anywhere on a trunk/primary/secondary/tertiary road.",
}
_have = {f.name for f in font_manager.fontManager.ttflist}
plt.rcParams["font.family"] = [f for f in ("Carlito", "Calibri") if f in _have] + ["DejaVu Sans"]


def base_axes(ax, grid, districts, title, key):
    ax.set_title(title, loc="left", fontsize=15, fontweight="bold", color=NAVY)
    districts.boundary.plot(ax=ax, color=NAVY, linewidth=1.0)
    for _, d in districts.iterrows():
        p = d.geometry.representative_point()
        ax.annotate(d["name"], (p.x, p.y), ha="center", fontsize=12, fontweight="bold",
                    color=NAVY, bbox=dict(fc="white", ec="none", alpha=0.6, pad=1))
    x0, y0, x1, y1 = districts.total_bounds
    ax.set_xlim(x0 - 1500, x1 + 1500); ax.set_ylim(y0 - 1500, y1 + 1500)
    ax.set_xticks([]); ax.set_yticks([]); ax.set_xlabel(""); ax.set_ylabel("")
    for sp in ax.spines.values():
        sp.set_color("#c8c8c8")
    # scale bar, top left (EPSG:5255 is in metres)
    sx, sy = x0 + 500, y1 - 2500
    for i, col in enumerate([NAVY, "white"]):
        ax.add_patch(plt.Rectangle((sx + i * 5000, sy), 5000, 450, fc=col, ec=NAVY, lw=0.8))
    for km in (0, 5, 10):
        ax.text(sx + km * 1000, sy + 900, f"{km}" if km < 10 else "10 km", ha="center",
                fontsize=10, color=NAVY)
    # north arrow
    ax.annotate("N", xy=(0.93, 0.89), xytext=(0.93, 0.97), xycoords="axes fraction",
                ha="center", va="center", fontsize=14, fontweight="bold", color=NAVY,
                arrowprops=dict(arrowstyle="<|-", color=NAVY, lw=2))
    ax.text(0, -0.012, CAPTION[key], transform=ax.transAxes, va="top", fontsize=9,
            color="#5b6b7d")


def show(ax, arr, grid, colors, nodata=0):
    cmap = ListedColormap(colors)
    a = np.ma.masked_equal(arr, nodata)
    ext = [grid["minx"], grid["maxx"], grid["miny"], grid["maxy"]]
    ax.imshow(a, cmap=cmap, vmin=0.5, vmax=len(colors) + 0.5, extent=ext,
              interpolation="nearest")


def legend(ax, items, **kw):
    items = items + [Line2D([], [], color=NAVY, lw=1.2, label="District boundary")]
    ax.legend(handles=items, loc="lower right", fontsize=10, frameon=True, **kw)


def save(fig, name):
    fig.savefig(MAPS / name, dpi=250, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print(f"  {name}")


def main():
    grid = load_grid()
    d = gpd.read_file(C.GPKG, layer="district")
    v = f"v{C.BASE_SPEED:.1f}"
    area = read_tif(C.DATA / f"mismatch_{v}.tif") > 0

    # (a) urban growth: 1 built 2015, 2 new 15-20, 3 new 20-25, 4 other
    code = read_tif(C.DATA / "urban_change_2015_2025.tif")
    a = np.where(area, np.where(code == 0, 4, code), 0).astype("uint8")
    cols = [OLD, "#f4a259", "#d7301f", OTHER]
    fig, ax = plt.subplots(figsize=(6.4, 7.6))
    show(ax, a, grid, cols)
    base_axes(ax, grid, d, "(a) Urban growth 2015–2025", "a")
    legend(ax, [Patch(fc=c, label=l) for c, l in zip(cols, [
        "Built-up in 2015", "New built-up 2015–2020", "New built-up 2020–2025", "Other land"])])
    save(fig, "a_urban_growth.png")

    # (b) walking time to nearest stop + stops
    wc = read_tif(C.DATA / f"walk_class_mapped_{v}.tif")
    cols = ["#1a9850", "#a6d96a", "#fdae61", OTHER]
    stops = gpd.read_file(C.GPKG, layer="transit_stop")
    fig, ax = plt.subplots(figsize=(6.4, 7.6))
    show(ax, wc, grid, cols)
    bus, rail = stops[stops["mode"] == "bus"], stops[stops["mode"] == "rail"]
    ax.scatter(bus.geometry.x, bus.geometry.y, s=2, c=NAVY, lw=0)
    ax.scatter(rail.geometry.x, rail.geometry.y, s=16, marker="s", fc="w", ec=NAVY, lw=0.8)
    base_axes(ax, grid, d, f"(b) Walking time to nearest stop ({C.BASE_SPEED} m/s)", "b")
    legend(ax, [Patch(fc=c, label=l) for c, l in zip(cols, [
        "≤ 5 min", "5–10 min", "10–15 min", "> 15 min / no walk link"])] + [
        Line2D([], [], ls="", marker="o", ms=3, c=NAVY, label="Bus stop (OSM)"),
        Line2D([], [], ls="", marker="s", ms=5, mfc="w", mec=NAVY, label="Rail station (OSM)")])
    save(fig, "b_walking_time.png")

    # (c) spatial mismatch
    mm = read_tif(C.DATA / f"mismatch_{v}.tif")
    cols = ["#1a9850", "#a6d96a", "#fdae61", "#d73027", OLD, OTHER]
    fig, ax = plt.subplots(figsize=(6.4, 7.6))
    show(ax, mm, grid, cols)
    base_axes(ax, grid, d, "(c) Spatial mismatch: new built-up land", "c")
    legend(ax, [Patch(fc=c, label=l) for c, l in zip(cols, [
        "≤ 5 min (new)", "5–10 min (new)", "10–15 min (new)",
        "> 15 min / no walk link (new)", "Built-up before 2015", "Other land"])])
    save(fig, "c_spatial_mismatch.png")

    # (d) robustness
    rb = read_tif(C.DATA / "robustness.tif")
    cols = ["#1a9850", "#fdae61", "#d73027", OLD, OTHER]
    fig, ax = plt.subplots(figsize=(6.4, 7.6))
    show(ax, rb, grid, cols)
    base_axes(ax, grid, d, "(d) How certain is the access result?", "d")
    legend(ax, [Patch(fc=c, label=l) for c, l in zip(cols, [
        "≤ 15 min, mapped stop (robust)", "≤ 15 min only via arterials",
        "> 15 min in both (robust gap)", "Built-up before 2015", "Other land"])])
    save(fig, "d_robustness.png")

    # (e) chart: share of new built-up <= 15 min under three stop-data assumptions
    t = pd.read_csv(C.OUT / "tables" / "walk_access.csv")
    cols = ["new_le15_pct", "new_le15_routes_pct", "new_le15_upper_pct"]
    labs = ["Mapped OSM stops (lower bound)", "+ OSM bus-route lines", "Stop on any arterial road (upper bound)"]
    colors = ["#168f91", "#7fb8c8", "#c9d3dc"]
    x = np.arange(len(t)); w = 0.27
    fig, ax = plt.subplots(figsize=(8, 4.2))
    for i, (c, l, col) in enumerate(zip(cols, labs, colors)):
        b = ax.bar(x + (i - 1) * w, t[c], w, label=l, color=col)
        ax.bar_label(b, fmt="%.0f", fontsize=8, padding=2)
    ax.set_xticks(x, t["district"]); ax.set_ylim(0, 105)
    ax.set_ylabel("% of new built-up ≤ 15 min")
    ax.set_title("Access range under three stop-data assumptions", loc="left", fontweight="bold")
    ax.spines[["top", "right"]].set_visible(False)
    ax.legend(fontsize=8, frameon=False, loc="upper left", bbox_to_anchor=(1, 1))
    fig.savefig(MAPS / "e_stop_scenarios.png", dpi=300, bbox_inches="tight"); plt.close(fig)
    print("  e_stop_scenarios.png")


if __name__ == "__main__":
    main()
