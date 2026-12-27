---
title: Flood exposure on Istanbul’s European side
subtitle: Where low ground meets water, what stands on it, and why the district at the top of the first ranking does not belong there. From a QGIS buffer to a PostGIS database.
date: 2026-04
course: GEO 312E Spatial Analysis and Algorithms in GIS
term: Spring 2026
category: GIS and spatial analysis
team: Individual
instructor: Ahmet Özgür Doğru and Gül Nur Karal Nesil
order: 8
cover: cover.jpg
summary: 57 km² of low ground within 250 m of water holds 397 points of interest. Leave out the water bodies no bigger than a fountain or a pool and 150 of them disappear — and with them the district that ranked first.
facts:
  - Flood-prone ground | 57.2 km² — within 250 m of a water body and below 25 m
  - Inside it | 397 points of interest; cafés, pharmacies and restaurants lead, four are schools
  - Water bodies | 615, of which 217 are smaller than 500 m²
  - Database | PostgreSQL and PostGIS, loaded and checked from QGIS
  - Coordinates | TUREF / TM30, EPSG:5254
files:
  - GEO312E_Exposure-by-District.csv | Exposure by district — flood-prone area and points, with and without the smallest water bodies
  - GEO312E_Lab-4_Spatial-Database.pdf | Lab 4 — PostGIS database, flood zone and SQL queries (25 pages)
  - GEO312E_Lab-1_Buffer-and-Clip.pdf | Lab 1 — clip, buffer and selection in QGIS (13 pages)
  - GEO312E_Lab-3_Topology-Check.pdf | Lab 3 — topology rules, real errors and false alarms (7 pages)
captions:
  - fig-flood-zones-and-points.jpg | The flood-prone zone on Istanbul’s European side and the points of interest inside it, counted by district
  - fig-ranking-without-pools.png | Points inside the zone by district, with every water body counted and with the ones under 500 m² left out
hide:
  - cover.jpg
code_note: The queries of labs 4 and 5 in one file. After the course the overlapping polygons were dissolved, so that no row can repeat; on GitHub the nine answers are tested on a small made-up town.
repo: https://github.com/DiyarGT94/geomatics-coursework/tree/main/312-spatial-analysis
---
The question is simple: if water rises around Istanbul’s lakes and streams, what is standing in the way? Over a run of lab assignments the same problem moved from a buffer drawn in QGIS to a spatial database that answers in SQL.

## Drawing the zone

Two conditions have to hold at once. The ground must lie within 250 m of a water body, and it must be lower than 25 m, taken from the elevation model with the raster calculator and turned into polygons. Their intersection is the flood-prone zone. It is a screening rule, not a hydraulic model — it says where to look first, not how deep the water would be.

![The flood-prone zone and the points of interest inside it, with the inner city enlarged below](fig-flood-zones-and-points.jpg)

Area and exposure are different things. Arnavutköy has the most flood-prone ground, 12.4 km² around its lakes, and a single point of interest on it. Zeytinburnu has 0.28 km² and 63.

## Asking the database

The layers went into PostGIS under one schema with spatial indexes, and each question became a query: which points lie within the zone, which roads cross it, which buildings are only partly covered, which settlements merely touch it. The same selections were made in QGIS and compared with the SQL results.

One result shows why a number needs a second look. The school query returned six rows for four schools, because two of them stand where two flood polygons overlap. A single word, `DISTINCT`, separates the two answers. The queries are in the Code section below.

## A ranking that does not hold

Counted by district, Beşiktaş comes first with 78 points. Going back to the data for this page showed why: 62 of those points surround a single water body of 55 m² — the size of a fountain basin, but stored in the map data like any lake.

![Points inside the zone by district, before and after leaving out water bodies under 500 m²](fig-ranking-without-pools.png)

Without water bodies under 500 m² the zone loses 4 % of its area and 38 % of its points. Beşiktaş falls from 78 to 4 and Fatih from 18 to 2, while Zeytinburnu stays at 63 — on a stream bank. A minimum size for the water bodies belongs in the method.

The points, roads and water bodies are © OpenStreetMap contributors.
