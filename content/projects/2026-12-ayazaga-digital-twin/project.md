---
title: A photogrammetric digital twin of ITU Ayazağa campus
subtitle: How far can UAV and close-range photogrammetry serve as the geometric core of a campus digital twin — and what has to be added before the model can be measured, queried and maintained?
date: 2026-12
course: GEO 4901E Design Project I (graduation thesis)
links:
  - Open the web version of the campus app | apps/ayazaga/
files:
  - Thesis_Report-1_2026-12.pdf | Graduation project, report 1: first semester (December 2026)
  - flight-simulator-demo.mp4 | Fixed-wing flight mode over the campus twin — screen recording of our CesiumJS prototype, December 2026
  - Thesis_Literature-Matrix_35-Sources.xlsx | Literature matrix — 35 sources read for the thesis
term: Fall 2026 — continues in spring 2027
category: Photogrammetry and 3D
team: Two-student team
role: Co-author; CesiumJS prototype, measurement tools and control-point layer
supervisor: Prof. Dr. Dursun Zafer Şeker
thesis: true
featured: true
order: 1
terrain: terrain/terrain.json
widget: sun-shadow
summary: The first semester combined a review of fifteen core sources with the development and audit of a CesiumJS prototype that streams the June 2026 campus mesh, point cloud and orthophoto as 3D Tiles. The campus is the test field; the method is meant for cultural heritage, first at the ancient city of Aspendos.
facts:
  - Facade measured in the browser | 36.076 m × 14.176 m, 503.761 m² (Civil Engineering Faculty)
  - Control-point layer | 61 points restored after TUREF/TM30 values read as UTM 35N had moved them 252 km west
  - Coordinate read-out | Earth-centred coordinates confirmed to better than 1 mm
  - Planned images | 2.2 cm ground sampling distance from 80 m; 0.8 cm from 30 m for facades, with about 1.4 cm depth precision per stereo pair
  - Target for the exterior model | 10 cm in 3D at independent GNSS-RTK check points
  - Longer-term aim | Documenting the ancient city of Aspendos with the tested method
  - Report 1, first semester | 63 pages, 26 figures, 14 tables, 22 equations, 22 references
captions:
  - 01-campus-overview.jpg | The prototype: campus mesh streamed as 3D Tiles in CesiumJS
  - 02-walk-mode.jpg | Walk mode at street level
  - 03-facade-area-measurement.jpg | Facade area measurement on the Civil Engineering Faculty
  - 04-distance-measurement.jpg | Three-dimensional distance measurement
  - 05-coordinate-readout.jpg | Coordinate read-out against the control points
  - 06-first-person-view.jpg | First-person view
  - 07-end-to-end-workflow.png | Workflow from photogrammetric acquisition to the web twin, with a computation tier on the original data
  - 08-platform-architecture.png | Two-tier platform: indicative browser measurement and computation on the original data
  - 10-control-points.png | The 61 campus control points: plan view coloured by height, and the distribution of heights
  - 11-datum-shift.png | Control point N1001 read in TUREF/TM30 and in UTM zone 35N: the same numbers, 252 km apart (outlines: Natural Earth)
  - 12-solar-geometry.png | Sun elevation at the pilot building: daily course on three dates, and at solar noon over the year with the 30° limit for photo flights
  - 13-reported-accuracies.png | Accuracies reported in five of the core sources. Definitions and test conditions differ, so they show orders of magnitude, not a ranking
  - 14-work-plan.png | Eight work packages over the fourteen weeks of the second semester
  - 15-location-map.jpg | Study area: the campus orthophoto with the 61 control points and the pilot building, the Civil Engineering Faculty (coastline in the inset: GSHHG)
  - 16-point-cloud.jpg | Point-cloud layer over the stadium and the faculties
  - 17-building-search.jpg | Building search: the Civil Engineering Faculty with its attributes
  - 18-control-point-overlay.jpg | All 61 control points on the campus model after the correction
  - 19-facade-length.jpg | Length of the facade: 36.076 m
  - 20-facade-height.jpg | Height of the facade: 14.176 m
  - 21-facade-area-result.jpg | True 3D area of the facade: 503.761 m²
  - 22-facade-angle.jpg | Angle at the foot of the facade edge: 89.4004°
  - 23-multirotor-mode.jpg | First-person multirotor mode with a head-up display
  - 24-fixed-wing-mode.jpg | Simplified fixed-wing mode
  - 25-orthophoto-qgis.jpg | The campus orthophoto over OpenStreetMap in QGIS
  - 26-camera-arrangements.png | Camera arrangements in close-range photogrammetry: the normal case with parallel axes and the convergent case
hide: [ayazaga-campus-mesh-200k.stl]
cv_section: thesis
cv_order: 1
cv_title: Investigation of the Potential Use of Photogrammetrically Generated Data for Digital Twin Creation: The Case of ITU Ayazağa Campus
cv_sub: Two-student team; advisor Prof. Dr. Dursun Zafer Şeker
cv:
  - Built a CesiumJS prototype that streams the campus mesh, point cloud and orthophoto as 3D Tiles, with building search, coordinate read-out and 3D measurement.
  - Audited its georeferencing and traced a 252 km control-point shift to a mix-up of TUREF/TM30 and UTM 35N.
  - Planned the flights (2.2 cm GSD at 80 m, 0.8 cm at 30 m for facades) with check-point accuracy targets; once tested, the method is meant for the ancient city of Aspendos.
highlight: 1
kicker: Graduation thesis
---
Once a building or an excavation has changed, nobody can go back and measure what it was. A digital twin keeps that record: dated, tied to a geodetic reference, and open to measurement in a browser from anywhere. The thesis asks how far photogrammetric products from UAV and close-range images can serve as its geometric core, how exterior and interior spaces can share one coordinate frame, and how the result can be delivered on the web. Istanbul Technical University's Ayazağa campus is the test field. The longer-term aim is the ancient city of Aspendos.

![The study area: campus orthophoto, control points and pilot building](15-location-map.jpg)

## What the prototype does

The CesiumJS prototype streams the June 2026 campus products — textured mesh, point cloud and orthophoto — as 3D Tiles and adds the tools a reviewer needs to test them: building search, coordinate read-out, three-dimensional distance, area and angle measurement, and walking, multirotor and fixed-wing modes for moving through the scene.

![All 61 campus control points placed on the photogrammetric model after the correction](18-control-point-overlay.jpg)

## An audit that moved 61 points by 252 km

Auditing the prototype mattered as much as building it. The control-point layer had placed all 61 campus control points about 252 km to the west, because TUREF/TM30 coordinates had been read as UTM zone 35N. The coordinates themselves were right; only the zone they were read in was wrong. The read-out tool passed its own test: the Earth-centred coordinates it shows for a test pin were computed again independently, and the two agree to better than 1 mm.

![The same coordinates read in two projections: 252 km apart](11-datum-shift.png)

One question is still open. The control file does not say whether its heights are orthometric or ellipsoidal, and in Istanbul the two differ by about 37 m. The report sets out what each possible result of a comparison with the model would mean, and new GNSS heights will settle it in the second semester.

## Measuring a facade in the browser

Length, height, angle and area of one facade of the Civil Engineering Faculty were measured one after the other, each with newly picked points, and then checked against each other.

| Quantity | Result | Check |
| --- | --- | --- |
| Length and height | 36.076 m and 14.176 m | Polylines along the base and the edge |
| True 3D area | 503.761 m² | Four-vertex polygon, triangle fan |
| Rectangle from the two lengths | 511.413 m² | Polygon 1.50 % smaller |
| Uncertainty of the rectangle | 1.94 m² | 5 cm per picked length |
| Edge angle | 89.4004° | 0.60° from a right angle, 0.15 m over the height |
| Mean storey height | 3.54 m | Four storeys below the parapet |

The polygon is 7.652 m² smaller than the rectangle. An uncertainty of 5 cm per side explains about a quarter of that. The rest comes from picking the corners separately: corners placed 8 cm inside the outline would account for all of it, so the two values agree closely. A twin should make this kind of statement by itself, next to every number it shows.

The storey height shows why the view matters too. The building card gives five storeys, and only the archived view showed that the measured line spans four. The next version will therefore store the picked points and the view with every result.

![Length: 36.076 m](19-facade-length.jpg) ![Height: 14.176 m](20-facade-height.jpg)

![True 3D area: 503.761 m²](21-facade-area-result.jpg) ![Edge angle: 89.4004°](22-facade-angle.jpg)

## Planning the acquisitions

Photogrammetric theory was used to plan captures for a pilot building before anyone flies. Flight strips and facade strips follow the normal case, with parallel camera axes. The oblique images and those at building corners are convergent: their rays meet at a larger angle, they tie roofs to facades, and they strengthen the calibration of the camera.

![Camera arrangements: normal and convergent case](26-camera-arrangements.png)

| Block | Distance | Ground sampling distance | Depth precision, one pair |
| --- | --- | --- | --- |
| Nadir UAV | 80 m | 2.2 cm | 5.5 cm |
| Oblique UAV, 45° | 113 m slant | 4.4 cm | — |
| Facade, close range | 30 m | 0.82 cm | 1.4 cm |
| Interior, terrestrial | 4 m | 0.11 cm | 0.18 cm |

The targets for the finished model follow from the accuracies reported in the literature: 5 cm in plan, 8 cm in height and 10 cm in 3D outside, 5 cm inside, all at independent check points.

![Accuracies reported in the core sources; definitions and test conditions differ](13-reported-accuracies.png)

## Sun, shadow and roof planes

A twin that knows its latitude can also answer questions about light. At 41.10° N the sun culminates at 72.3° on 21 June, at about 49° at the equinoxes and at 25.5° on 21 December, so the 14.18 m facade measured above casts noon shadows of 4.5 m, 12.4 m and 29.8 m. The same computation schedules the UAV flights: the national regulation asks for a sun more than 30° high, which at noon holds from late January to mid-November. The small model under this text lets you try any day and hour.

## From the campus to Aspendos

The campus is where the method is tested, not where it ends. It is meant for cultural heritage, in the first place at the ancient city of Aspendos near Antalya, where excavation and conservation are under way. A failed survey on the campus costs a day. At an excavation, a layer that has been removed cannot be surveyed again.

| On the campus | At a heritage site |
| --- | --- |
| Facades and roofs from UAV and close-range images | Walls, vaults and the stage building of a theatre |
| Rooms and corridors tied to the exterior | Vaulted passages, chambers and cisterns |
| A courtyard surveyed at two dates | A trench or a wall before and after excavation, earthquake or repair |
| Accuracy stated with every result | Survey drawings for conservation projects |
| Search and measurement on the web | A virtual visit, and expert examination from a distance |

The report also lists what has to change there: portable targets, because nothing is glued or drilled into historic masonry; the consent of the excavation directorate; and a data model of monument, section and stone block instead of building, floor and room. One item repeats the 252 km lesson. The control points of Aspendos are given in TUREF/TM33 although the site lies closer to the central meridian of TM30. Read in the wrong zone they would move by about 267 km, so every coordinate file has to carry its EPSG code.

## The plan for the second semester

This part is a plan, not a finished product. A computation tier behind the browser will keep indicative measurement on screen separate from computation on the original data. Six services are planned on top of it: a heritage record with dated models, a solar cadastre of roofs, shading by planned buildings and trees, daylight for property valuation, a 3D cadastre of floors and flats, and flight and survey planning. They support a first assessment; they replace neither a survey nor an official record.

![Workflow from acquisition to the web twin](07-end-to-end-workflow.png)

Eight work packages cover fourteen weeks, with the Civil Engineering Faculty as the proposed pilot: at least five independent GNSS-RTK check points, exterior and interior capture, registration to 3 cm, a building–floor–room data model and an indicative solar cadastre of the pilot.

![Work plan for spring 2027](14-work-plan.png)

The interactive model below is a lightweight version of the same survey: the photogrammetric surface model resampled to about 4 m with the orthophoto draped on it, at true vertical scale.

> Report 1 in the Files panel covers the first semester. Report 2, the finished thesis, follows in spring 2027, after the fieldwork has tested the three hypotheses on the pilot building.
