---
title: A delivery route for a flour supplier — network analysis in Ankara
subtitle: A travelling-salesman route over OpenStreetMap roads to the bakeries, cafés and restaurants of one map grid cell.
date: 2026-06
course: GEO 312E Spatial Analysis and Algorithms in GIS
term: Spring 2026
category: GIS and spatial analysis
team: Individual
instructor: Ahmet Özgür Doğru (assistant: Gül Nur Karal Nesil)
order: 9
facts:
  - Study extent | 35 km buffer around the centre of Ankara grid cell 253
  - Data | OpenStreetMap through QuickOSM — cafés, restaurants, bakeries and drivable roads
  - Method | Network dataset in ArcGIS Pro, road length as impedance, tour starting and ending at the grid centre
  - Honest result | All 18 stops were located on the network; the full tour failed on OSM connectivity gaps, so the final plan solves the reachable stops
files:
  - GEO312E_Final-Project_Distribution-Routing.pdf | Final project report
  - GEO312E_Route-Map.pdf | Route map
---
The task follows the travelling-salesman logic: a driver leaves the centre of the assigned grid cell, visits each selected customer once and returns. Customers and roads came from OpenStreetMap through QuickOSM, were clipped to a 35 km buffer and filtered in QGIS, and the routing was solved with ArcGIS Pro Network Analyst using road length as the impedance.

The interesting part was the failure. Every point of interest snapped to the network, yet the complete tour could not be solved because some OSM-derived road segments were not connected. Instead of hiding that, the report documents the connectivity problem and delivers a route for the reachable subset — the kind of data-quality issue that decides whether a network analysis can be trusted.
