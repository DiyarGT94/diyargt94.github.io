---
title: Landsat image processing — correction, enhancement and classification
subtitle: From raw digital numbers to a land-cover map of Istanbul, in QGIS and ESA SNAP.
date: 2025-01
course: GEO 313E Digital Image Processing
term: Fall 2024
category: Remote sensing
team: Individual
instructor: Ayşe Filiz Sunar
order: 16
summary: Three assignments that follow an image through the whole chain — geometric and radiometric correction, enhancement and filtering, and unsupervised against supervised classification.
facts:
  - Images | Landsat TM of Avcılar, 1993 (five bands) and Landsat 8 of 1 April 2016, 30 m
  - Geometry | Georeferenced to UTM zone 35N with ground control points; nearest neighbour, bilinear and cubic resampling compared
  - Radiometry | Offsets of 55, 18, 14, 9 and 0 counts removed from bands 1 to 5
  - Classification | k-means with 15 clusters against minimum distance with five CORINE level-1 classes
files:
  - GEO313E_HW1_Geometric-and-Radiometric-Correction.pdf | Assignment 1 — geometric and radiometric correction (18 pages)
  - GEO313E_HW2_Report.pdf | Assignment 2 — enhancement and filtering (18 pages)
  - GEO313E_HW3_Image-Classification.pdf | Assignment 3 — unsupervised and supervised classification (19 pages)
  - GEO313E_Avcilar-1993_Landsat-TM_5-Bands.tif | Avcılar 1993 — the five bands as delivered
  - GEO313E_Avcilar-1993_Georeferenced_UTM35N.tif | Avcılar 1993 — georeferenced, UTM 35N
  - GEO313E_Landsat-8_Natural-Colour_2016.tif | Northern Bosphorus — Landsat 8, 1 April 2016
  - GEO313E_K-Means_15-Clusters_2016.tif | Northern Bosphorus — k-means, 15 clusters
captions:
  - fig-avcilar-1993-correction.jpg | Avcılar and Küçükçekmece Lake in 1993: as delivered, georeferenced to UTM 35N, and the band histograms that show the offsets
  - fig-landsat8-2016-kmeans.jpg | The northern Bosphorus on 1 April 2016, with the motorway to the third bridge under construction: natural colour, a near-infrared composite and 15 k-means clusters
  - fig-kmeans-landsat8-2016.png | The k-means result at full resolution, as exported from ESA SNAP
hide:
  - fig-01.jpg
  - fig-02.jpg
---
Three assignments follow satellite images through the processing chain, from the file as delivered to a map with classes. The rasters are in the Files panel and open in the page with their map coordinates.

## Correction

A five-band Landsat image of Avcılar from 1993 arrived without coordinates. It was tied to UTM zone 35N with ground control points in QGIS, keeping the residual below half a pixel, and resampled with nearest neighbour, bilinear and cubic convolution to compare what each does to the values.

The histograms then gave the radiometric correction. No surface in the scene is perfectly black, yet band 1 starts at 55 counts: that is light scattered by the air, strongest in the blue. Subtracting each band's minimum — 55, 18, 14, 9 and 0 — brings dark water back to zero.

![Avcılar in 1993: as delivered, georeferenced, and the band histograms with their offsets](fig-avcilar-1993-correction.jpg)

## Enhancement

A Landsat 8 subset of 1000 × 1000 pixels was used for point and neighbourhood operations: brightness, thresholding, negation, linear and non-linear contrast stretching, mean and median filters against noise, and sharpening, Laplacian and directional filters for edges, each with statistics and profiles before and after.

## Classification

The same subset was classified without and with training data. k-means grouped the pixels into 15 spectral clusters that were then merged by hand into the five CORINE level-1 classes; minimum distance used training areas from the start.

![The northern Bosphorus on 1 April 2016: natural colour, near-infrared composite and k-means clusters](fig-landsat8-2016-kmeans.jpg)

The cluster map explains why the supervised result was better on land. Seven of the fifteen clusters went to the sea, which fills 60 % of the subset: haze and glint over open water vary more, to the algorithm, than a village differs from a field.
