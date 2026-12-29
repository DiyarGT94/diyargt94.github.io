---
title: Can new neighbourhoods walk to transit? Urban growth and stop access in western Ankara, 2015–2025
subtitle: Landsat change detection, an OpenStreetMap walking network and a reproducible Python pipeline, documented to ISO 19115 and ISO 19157.
date: 2026-12
course: GEO 403E Geomatics Engineering Design
term: Fall 2026
category: Remote sensing
team: Course team assignment
role: Team member
featured: true
order: 2
cover: fig-01.jpg
summary: 23.2 km² of western Ankara was built up between 2015 and 2025. Only 49 % of it is within a 15-minute walk of a mapped stop, against 77 % of the older built-up land; 2.4 km² is a gap whatever is assumed about the stop data.
facts:
  - Study area | Sincan, Etimesgut and Yenimahalle — 1,388 km²
  - New built-up land, 2015–2025 | 23.2 km² (+21 %); 42 % of it in Sincan
  - Within a 15-minute walk of a mapped stop | 49 % of the new built-up land, against 77 % of the older built-up land
  - Upper bound, with a stop on every arterial road | 90 %
  - Gap under every assumption | 2.4 km² of new built-up land
  - Classification accuracy | 83.3 % overall, κ 0.76; built against non-built 92.4 %
repo: https://github.com/DiyarGT94/ankara-urban-growth-walk-access
links:
  - Source code on GitHub | https://github.com/DiyarGT94/ankara-urban-growth-walk-access
files:
  - GEO403E_Poster_A0.pdf | Final poster (A0)
  - GEO403E_Jury-2_Slides.pdf | Jury presentation (15 slides)
  - GEO403E_Data-Quality-Report_ISO-19157.pdf | Data-quality report (ISO 19157)
  - GEO403E_References.pdf | Full reference list for the poster
  - poster-video.mp4 | Poster video, 92 seconds
captions:
  - fig-01.jpg | The four result maps of the final poster, summed on a grid of about 1 km: growth, walking time, access of the new land, and how certain the answer is
  - map-a-urban-growth.png | (a) Urban growth 2015–2025 from Landsat 8/9, at the original 30 m
  - map-b-walking-time.png | (b) Walking time to the nearest stop at 1.2 m/s
  - map-c-spatial-mismatch.png | (c) New built-up land coloured by walking time
  - map-d-robustness.png | (d) How certain is the access result across the stop-data scenarios
  - results-charts.png | Results by district, by stop-data scenario and by walking speed
  - workflow.png | Workflow, with the quality check that sends the features back for revision
  - system-architecture.png | Three-tier architecture: data, functions and presentation
  - data-model.png | Physical data model of the GeoPackage and the 30 m raster outputs
cv_order: 2
cv_title: Urban growth and walking access to transit in western Ankara
cv_sub: Geomatics Engineering Design, group of six
cv:
  - Measured 23.2 km² of new built-up land (2015–2025) with Landsat 8/9 and a Random Forest classifier, and tested its walking access to bus, metro and rail stops on an OpenStreetMap network.
  - Delivered a tested Python pipeline with ISO 19115-1 metadata and an ISO 19157 quality report.
automation_text: One command rebuilds the whole study from open data, with nothing clicked or drawn by hand. Each stop is a topic; choose one to see what happens there.
automation_command: python run_all.py
automation:
  - Study area | Looks up the three district boundaries and lays one common 30 m grid over them, so that every later layer lines up. | s01_boundaries.py | 1,388 km²: in three districts, on one 30 m grid
  - Satellite images | Searches the archive for every usable Landsat 8/9 scene, masks cloud, shadow and snow, and takes the median of what is left. | s02_landsat.py | 256 scenes: become six clean images, one per season and epoch | automation-scenes.png
  - Land cover | Picks its own training cells where ESA WorldCover is uniform, trains a Random Forest on 25 features and tests it on blocks it has never seen. | s03_classify.py | 83.3 %: overall accuracy, κ 0.76 | automation-features.png
  - Urban growth | Compares how likely each cell was to be built up in 2015 and in 2025, drops patches under 0.45 ha and writes the growth table. | s04_change.py | 23.2 km²: of new built-up land | map-a-urban-growth.png
  - Streets and stops | Downloads the walking network, the stops and the bus routes tile by tile, changes server when one fails, and merges stops that were mapped twice. | s05_osm.py | 1,489 stops: 1,377 for buses and 112 for rail | automation-stops.png
  - Walking time | Finds the shortest walk to a stop from every street node in a single run, then spreads it over the 30 m grid. | s06_walk_access.py | 3 scenarios: of stop data, and three walking speeds | map-b-walking-time.png
  - Access and certainty | Lays the growth over the walking time: the share within reach in each district, the speed test, and the gaps that stay in every scenario. | s07_overlay_stats.py | 49 %: of the new land is within 15 minutes of a mapped stop | map-d-robustness.png
  - Maps | Draws the four poster maps and the scenario chart at print resolution. | s08_maps.py | 5 figures: ready for the poster and the slides | map-c-spatial-mismatch.png
code_note: Developed with the help of Claude, Anthropic’s AI model. On GitHub the tests and a small demo run at every change.
hide:
  - automation-scenes.png
  - automation-features.png
  - automation-stops.png
credit: The spreadsheets, computations and drawings on this page are my own work. Other students' names are removed from the published files.
---
Do the areas built up between 2015 and 2025 in western Ankara lie within a 5, 10 or 15-minute walk of today's bus, metro and rail stops? Answering it needed two kinds of geomatics: remote sensing to find where the city grew, and network analysis to measure how far that growth sits from public transport.

## Method

- **Land cover** — Landsat 8/9 Collection 2 Level-2 scenes from the Microsoft Planetary Computer, combined into median composites for three epochs and two seasons, classified with a Random Forest (300 trees, 25 features) trained on pure ESA WorldCover 2020 cells. New built-up land is a 30 m cell that is non-built in 2015 and built in 2025, filtered with a probability rule and a minimum mapping unit of 0.45 ha.
- **Access** — the OpenStreetMap walking network with 1,377 bus stops, 112 rail stops and the bus routes; stops snapped within 150 m, multi-source Dijkstra on the network, and a 30 m walking-time grid.
- **Robustness** — three stop-data scenarios and three walking speeds. A gap counts as robust only if it appears in every scenario.

![The workflow, with the quality check that sends the features back for revision](workflow.png)

## Results

Of the 23.2 km² of new built-up land, 49 % lies within a 15-minute walk of a mapped stop; for land that was already built up in 2015 the figure is 77 %. If every arterial road is assumed to have a stop, the new land reaches 90 %.

- **Yenimahalle** is well served under every assumption: 86–95 % of its new land is within 15 minutes.
- **Sincan** took 42 % of the growth and is limited by its data: 20 % with mapped stops, 84 % with the upper bound. OpenStreetMap holds 3.3 bus stops per built-up km² there, against 20.2 in Yenimahalle.
- **2.4 km²** is outside the catchment in every case — the places where a feeder line or a new stop would matter first.
- **Walking speed** changes the answer little: 1.0 to 1.4 m/s moves the share from 45.5 % to 52.5 %.

![Where the city grew between 2015 and 2025](map-a-urban-growth.png) ![New built-up land coloured by its walking time to a stop](map-c-spatial-mismatch.png)

![Results by district, by stop-data scenario and by walking speed](results-charts.png)

Classification accuracy is reported against WorldCover, which itself has about 74 % global overall accuracy; the main confusions are bare ground with built-up land and with steppe vegetation. Adding spring images and the seasonal NDVI difference raised overall accuracy from 78 % to 83 %.

## Reproducibility

The whole analysis runs from one command, in eight topics from the district boundaries to the poster maps. Thirteen automated tests check it, four of them on a made-up town that needs no internet, and a Colab notebook lets anyone repeat it. It is documented with ISO 19115-1 metadata and an ISO 19157 data-quality report.

On 27 December 2026 the study was repeated from nothing on GitHub’s servers, from the open data to the maps, in 1 hour and 49 minutes. It found 23.3 km² of new built-up land instead of 23.2, and the shares for every district came out the same. [See the run](https://github.com/DiyarGT94/ankara-urban-growth-walk-access/actions/runs/52119214464).
