---
title: A tabletop Budapest in 1.7 million points — close-range photogrammetry of a souvenir miniature
subtitle: Calibration, orientation, dense matching and metric validation of a Chain Bridge and Buda Castle miniature in Agisoft Metashape.
date: 2026-12
course: GEO 429E Close-Range Photogrammetry
term: Fall 2026
category: Photogrammetry and 3D
team: Team project, four students
draft: false
cover: fig-02.jpg
hide:
  - cover.jpg
  - fig-01.jpg
  - fig-03.jpg
summary: All 105 images oriented and a 1,561,117-face textured mesh, scaled with three ruler-measured distances: the scale bars are reproduced with an RMSE of 0.780 mm and the marker residuals stay below the 1.5 px course threshold.
facts:
  - Camera | iPhone 15 wide camera, calibrated from 15 chessboard images
  - Images | 105 of 105 oriented; 0.0496 mm per pixel at 19.4 cm
  - Model | 1,696,417-point dense cloud, 1,561,117-face mesh, 8192 × 8192 px texture
  - Scale | three distances (91, 79 and 31 mm) between four markers; scale-bar RMSE 0.780 mm
  - Marker residuals | 0.498 px overall, 1.120 px at most (course threshold 1.5 px)
  - Main limitation | 3.74 px tie-point reprojection error
captions:
  - fig-02.jpg | Camera stations above the dense point cloud in Agisoft Metashape
  - fig-04.jpg | The object: a painted tabletop souvenir of Budapest
  - fig-05-textured-model.jpg | The textured mesh in Agisoft Metashape: Buda Castle, the Chain Bridge and the painted Danube
  - fig-06-cameras-and-tie-points.jpg | Camera stations above the object and the sparse cloud of tie points after alignment
  - fig-07-calibration-chessboard.jpg | Camera calibration: corners detected on one of the 15 chessboard images
  - fig-08-markers-and-scale-bars.jpg | Four markers on the model and their residuals in the reference pane
  - fig-09-scale-distance-ruler.jpg | Measuring a scale distance between markers on the object with a ruler
files:
  - GEO429_Team7_Close-Range-Photogrammetry-Report.pdf | Term project report
  - GEO429_Team7_Term-Presentation.pdf | Term presentation (8 slides)
  - GEO429_Metashape-Processing-Report.pdf | Agisoft Metashape processing report (15 December 2026): cameras, tie points, markers, scale bars, dense cloud and mesh
---
The object is a painted tabletop souvenir of Budapest: Buda Castle on its hill above the Danube, with the Chain Bridge in front. We followed the standard close-range workflow — calibration, orientation, dense reconstruction, texturing and metric validation — in Agisoft Metashape Professional 2.3.2.

The camera's interior orientation came from 15 chessboard images and was fixed for the 92 object images taken at the same resolution; 13 further images at a lower resolution were processed as a separate, self-calibrated sensor group. The report also shows why the metre-level check-point discrepancies in the processing report come from an obsolete smartphone-GNSS georeference rather than from the reconstruction.

Team project of four students. The slides were prepared for the term presentation of 29 December 2026.
