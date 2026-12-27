---
title: A photogrammetric flight plan over 37 km²
subtitle: From the scale of the map to every exposure position, worked out by hand and drawn to scale in AutoCAD.
date: 2025-12
course: GEO 309E Photogrammetry I
term: Fall 2025
category: Photogrammetry and 3D
team: Individual
instructor: Dursun Zafer Şeker
order: 12
summary: A 1:5,000 map asks for images at 1:10,000. Everything else follows from that — flying height, base, strip spacing and the number of exposures.
facts:
  - Map and image scale | 1:5,000 map from 1:10,000 photography
  - Flying height | 1,561.5 m above ground with a 156.15 mm lens
  - Overlap | 60 % along the strip, 40 % between strips
  - Base and strip spacing | 920 m and 1,380 m; each 23 cm image covers 2.3 × 2.3 km
  - Block | 3 strips; 31 images drawn, against 39 from the formula
files:
  - GEO309E_Flight-Planning.pdf | Flight planning — hand calculation and drawing steps
  - GEO309E_Flight-Plan.dxf | Flight plan — block outline, image footprints and strips, in metres
captions:
  - fig-flight-plan-and-profile.png | The block in plan and in profile, redrawn from the AutoCAD file: image footprints, strip axes and exposure points
cover: cover.jpg
hide:
  - cover.jpg
---
An aerial survey is decided before the aircraft leaves the ground. This assignment starts from the product, a 1:5,000 map of an area eight kilometres long and five wide with two corners cut out, and works backwards to where each photograph has to be taken.

![The block in plan and along one strip, redrawn from the AutoCAD file](fig-flight-plan-and-profile.png)

## From map scale to exposure points

| Quantity | How it follows | Value |
| --- | --- | --- |
| Image scale | 150 √5000 ≈ 10,607, rounded | 1:10,000 |
| Flying height above ground | 156.15 mm × 10,000 | 1,561.5 m |
| Side of one image on the ground | 23 cm × 10,000 | 2,300 m |
| Base between exposures | 2,300 m × (1 − 0.60) | 920 m |
| Distance between strips | 2,300 m × (1 − 0.40) | 1,380 m |
| Ground covered by one image | 2,300 m × 2,300 m | 5.29 km² |
| Ground covered by one stereo model | 1,380 m × 2,300 m | 3.17 km² |
| New stereo ground per exposure | 920 m × 1,380 m | 1.27 km² |

## What the drawing adds

The formula treats the block as a full rectangle and asks for 13 images in each of three strips, 39 in all. Drawn to scale, the outline needs fewer: the northern strip is shorter because both upper corners are missing, so the plan ends with 9, 11 and 11 exposures.

Checked against the drawing’s own coordinates, these 31 images see 99.8 % of the area in stereo. What is missing is a sliver 15 m wide along the northern edge; moving the top strip slightly north would close it.
