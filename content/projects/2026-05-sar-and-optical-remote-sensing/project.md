---
title: Land cover from optical and radar imagery
subtitle: Istanbul classified three ways from Landsat 8, then Lake İznik mapped twice — once from Sentinel-2, once from Sentinel-1 radar — to see what each sensor can and cannot tell apart.
date: 2026-05
course: GEO 310E Remote Sensing II
term: Spring 2026
category: Remote sensing
team: Individual
instructor: Ayşe Filiz Sunar and Gül Nur Karal Nesil
order: 7
summary: Adding a vegetation index lifted the Istanbul map from 80 % to 87 % accuracy. At İznik, radar and optics agreed on 99.6 % of the lake — and on only 2 % of the built-up land.
facts:
  - Istanbul | Landsat 8, 23 July 2022, 30 m; maximum likelihood, four CORINE level-1 classes
  - Best scenario | RGB + NDVI + greenness — overall accuracy 86.7 %, κ 0.82 on 60 independent pins
  - İznik | Sentinel-2 of 19 May 2020 against calibrated Sentinel-1 (VV, VH), minimum distance
  - Agreement of the two İznik maps | 49.6 % of 650 km²; water 99.6 %, artificial surfaces 2.0 %
  - Backscatter, water to city | −20.1 dB to −4.7 dB in VV
files:
  - GEO310E_HW1_Report.pdf | Assignment 1 — multi-scenario land-cover classification (64 pages)
  - GEO310E_HW2_SAR-Report.pdf | Assignment 2 — SAR backscatter, calibration, speckle and classification (44 pages)
  - GEO310E_Map.pdf | Final land-cover map of Istanbul, QGIS layout
  - GEO310E_Istanbul_Land-Cover_2022.tif | Istanbul — land cover 2022, scenario A
  - GEO310E_Istanbul_Landsat-8_Natural-Colour_2022.tif | Istanbul — Landsat 8, natural colour
  - GEO310E_Istanbul_QGIS-Map-Layout.tif | Istanbul — the map layout as GeoTIFF
  - GEO310E_Iznik_Land-Cover_Sentinel-2_2020.tif | İznik — land cover from Sentinel-2
  - GEO310E_Iznik_Land-Cover_Sentinel-1_2020.tif | İznik — land cover from Sentinel-1
  - GEO310E_Iznik_Sentinel-1_VV-Backscatter_20m.tif | İznik — VV backscatter, tenths of a decibel
captions:
  - fig-istanbul-landsat8-land-cover.jpg | Istanbul on 23 July 2022: natural colour, NDVI, and land cover from maximum likelihood on RGB, NDVI and greenness (scenario A)
  - fig-iznik-optical-radar.jpg | Lake İznik from two sensors: Sentinel-2 in natural colour, Sentinel-1 backscatter, and the land-cover map made from each
  - fig-optical-radar-agreement.png | Where the radar map puts each optical class, by area on the ground that both images cover
hide:
  - fig-01.jpg
  - fig-02.jpg
  - fig-03.jpg
cv_order: 6
cv_sub: Remote Sensing II, individual
cv:
  - Classified Istanbul from Landsat 8 in three scenarios (best 86.7 %, κ 0.82) and compared Sentinel-2 with calibrated, speckle-filtered Sentinel-1 at Lake İznik, class by class.
---
Two assignments, one question: what does a sensor actually let you separate? The first keeps the sensor and changes the input bands; the second keeps the place and changes the sensor. Everything was done in ESA SNAP and finished in QGIS, and the resulting rasters are in the Files panel — they open in the page with coordinates and class names under the pointer.

## Istanbul: three scenarios

A 1000 × 1000 pixel subset around the Bosphorus was resampled and reprojected, explored with scatter plots, and extended with new bands: NDVI, Tasseled Cap greenness and the first two principal components. Between 10 and 15 training polygons per class went into a maximum likelihood classifier, and 60 separate pins — 15 per class, checked on high-resolution imagery — into the validation.

| Scenario | Input bands | Overall accuracy | κ |
| --- | --- | --- | --- |
| A | RGB + NDVI + greenness | 86.7 % | 0.82 |
| B | RGB only | 80.0 % | 0.73 |
| C | RGB + PC1 + PC2 | 83.3 % | 0.78 |

![Istanbul on 23 July 2022: natural colour, NDVI, and the land-cover map of scenario A](fig-istanbul-landsat8-land-cover.jpg)

The vegetation bands help most where RGB alone confuses forest, fields and built-up land; what stays difficult is bare soil against concrete. Four pins of sixty separate the best scenario from the worst, so the ranking is an indication, not a proof. Wetlands were dropped as a class: at 30 m the small patches dissolve into mixed pixels.

## İznik: the same ground in light and in radar

The second assignment calibrates a Sentinel-1 image to σ⁰, converts it to decibels, compares Lee and Frost speckle filters at 3 × 3 and 5 × 5, and sets it against a Sentinel-2 image of the same spring. Reading both at the same five points shows why they disagree:

| Point | VV | VH | Near-infrared reflectance |
| --- | --- | --- | --- |
| Water | −20.1 dB | −28.4 dB | 0.03 |
| Forest | −17.3 dB | −19.5 dB | 0.19 |
| Agricultural | −8.4 dB | −16.1 dB | 0.25 |
| Wetland | −6.3 dB | −15.7 dB | 0.33 |
| Artificial surface | −4.7 dB | −13.9 dB | 0.28 |

![Lake İznik from Sentinel-2 and Sentinel-1, and the two land-cover maps](fig-iznik-optical-radar.jpg)

Both images were then classified with the same method, minimum distance. The lake comes out almost identically. On land the radar map breaks up: slopes facing the sensor are bright and slopes facing away are dark, so relief is mistaken for land cover, and two intensity bands are not enough to find a town.

![Where the radar map puts each optical class](fig-optical-radar-agreement.png)

These areas were recounted for this page from the saved rasters, with the class codes stored in the SNAP products and the true size of each pixel. They replace the area table in section 6 of the report, which had read those codes in the wrong order. The conclusion holds and gets sharper: radar intensity alone maps water well and settlements poorly, and the two sensors are better combined than ranked.
