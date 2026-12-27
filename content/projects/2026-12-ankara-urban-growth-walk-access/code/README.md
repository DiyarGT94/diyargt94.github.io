# Can new neighbourhoods walk to transit? Western Ankara, 2015–2025

[![Tests](https://github.com/DiyarGT94/ankara-urban-growth-walk-access/actions/workflows/tests.yml/badge.svg)](https://github.com/DiyarGT94/ankara-urban-growth-walk-access/actions/workflows/tests.yml)

**Project page:** https://diyargt94.github.io/p/2026-12-ankara-urban-growth-walk-access/ · part of [GT94](https://diyargt94.github.io), the portfolio of Diyar Öztürk

One command turns open satellite and street data into the finished study: where Sincan, Etimesgut and Yenimahalle grew between 2015 and 2025, how far that new land is from a bus, metro or rail stop on foot, and how sure the answer is. Nothing is clicked or drawn by hand, from the first Landsat scene to the four poster maps.

| Where the city grew | How far the new land is from a stop |
|---|---|
| ![Urban growth 2015–2025](../map-a-urban-growth.png) | ![New built-up land coloured by walking time](../map-c-spatial-mismatch.png) |

**The answer:** 23.2 km² was newly built up. 49 % of it is within a 15-minute walk of a mapped stop, against 77 % of the land that was already built up in 2015. If every main road had stops, the figure would be 90 %; 2.4 km² stays out of reach whatever is assumed.

## What is automated, by topic

| | Topic | What happens without a hand on it | File |
|---|---|---|---|
| 1 | **Study area** | Looks up the three district boundaries and lays one common 30 m grid over them | [`s01_boundaries.py`](s01_boundaries.py) |
| 2 | **Satellite images** | Finds every usable Landsat 8/9 scene (256 in the study), masks cloud and shadow, builds six seasonal median composites | [`s02_landsat.py`](s02_landsat.py) |
| 3 | **Land cover** | Takes its own training cells from ESA WorldCover, trains a Random Forest on 25 features, tests it on separate 1 km blocks, maps 2015, 2020 and 2025 | [`s03_classify.py`](s03_classify.py) |
| 4 | **Urban growth** | Applies the change rule, drops patches under 0.45 ha, writes the growth table by district | [`s04_change.py`](s04_change.py) |
| 5 | **Streets and stops** | Downloads the walking network, 1,377 bus stops, 112 rail stops and the bus routes in tiles; changes server when one fails | [`s05_osm.py`](s05_osm.py) |
| 6 | **Walking time** | Finds the shortest walk to a stop from every street node, for three stop scenarios and three walking speeds | [`s06_walk_access.py`](s06_walk_access.py) |
| 7 | **Access and certainty** | Overlays growth and walking time: coverage by district, the speed test, and the gaps that hold in every scenario | [`s07_overlay_stats.py`](s07_overlay_stats.py) |
| 8 | **Maps** | Draws the four poster maps and the scenario chart | [`s08_maps.py`](s08_maps.py) |

```mermaid
flowchart LR
  OSM[(OpenStreetMap)] --> T1[1 Study area]
  LS[(Landsat 8/9)] --> T2[2 Satellite images]
  WC[(ESA WorldCover)] --> T3[3 Land cover]
  T1 --> T2 --> T3 --> T4[4 Urban growth]
  OSM --> T5[5 Streets and stops] --> T6[6 Walking time]
  T4 --> T7[7 Access and certainty]
  T6 --> T7 --> T8[8 Maps]
```

`run_all.py` runs the topics in order. Every threshold, date, speed and server address is in one file, [`config.py`](config.py). The algorithms sit in [`core.py`](core.py), free of GIS libraries, so that they can be tested on their own.

**When something goes wrong:** the run stops at the topic that failed and prints the command that goes on from there. Everything printed is also in `outputs/run_log.txt`. The random parts have a fixed seed.

## Try it in a minute, without internet

```
pip install -r requirements.txt
python demo.py
```

The demo makes up a small town and hands it to the real code of topics 4, 6, 7 and 8. Its three new neighbourhoods are placed so that each gets a different answer: on foot to a mapped stop, dependent on stops nobody has mapped, and out of reach in every scenario. The same demo runs on GitHub at every change.

![Demo maps of a made-up town](docs/demo.jpg)

## Run the whole study

```
python run_all.py             # every topic, one to two hours
python run_all.py --list      # show the topics
python run_all.py --from 5    # go on from topic 5
python run_all.py --only 8    # redraw the maps
```

- **On GitHub's servers:** Actions › Full run › Run workflow. The maps and tables are attached to the run.
- **In Google Colab:** open [`run_in_colab.ipynb`](run_in_colab.ipynb).
- **With conda:** `conda env create -f environment.yml`

Internet access is needed, an account or API key is not.

## Results

| District | New built-up 2015–2025 | Within 15 min of a mapped stop | If every main road had stops | Out of reach in every scenario |
|---|---|---|---|---|
| Sincan | 9.7 km² | 20 % | 84 % | 1.5 km² |
| Etimesgut | 6.9 km² | 54 % | 91 % | 0.6 km² |
| Yenimahalle | 6.6 km² | 86 % | 95 % | 0.3 km² |
| **Total** | **23.2 km²** | **49 %** | **90 %** | **2.4 km²** |

![Results by district, by stop scenario and by walking speed](../results-charts.png)

Classification accuracy is 83.3 % overall (κ 0.76) and 92.4 % for built against non-built, measured against WorldCover, which has errors of its own. OpenStreetMap changes every day and its stop data is uneven (3.3 bus stops per built-up km² in Sincan, 20.2 in Yenimahalle), so a new run gives slightly different numbers. That is why the result is reported as a range. Metadata follow ISO 19115-1 and data quality is reported to ISO 19157.

## Data, licence and credits

Landsat 8/9 Collection 2 (USGS, public domain) through Microsoft Planetary Computer · ESA WorldCover 2020 (CC BY 4.0) · © OpenStreetMap contributors (ODbL). Maps made from these data must keep the attributions. The code is under the [MIT licence](LICENSE).

Written for GEO 403E Geomatics Engineering Design at Istanbul Technical University, a course team project; the other students' names are left out. Developed with the help of Claude, Anthropic's AI model.

Türkçe anlatım: [README.tr.md](README.tr.md)
