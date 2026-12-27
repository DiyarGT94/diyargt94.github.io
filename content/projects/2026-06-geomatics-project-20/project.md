---
title: A C3-order control network for Ayazağa campus
subtitle: One campus, from the first monument to the 3D model — monumentation, instrument checks, static GNSS, adjustment, geoid and datum transformation, then UAV photogrammetry and satellite remote sensing on the same ground.
date: 2026-06
course: GEO 382E Geomatics Project III (“Project 20”)
term: Spring 2026
category: Geodesy and GNSS
team: Course team assignment (Team 23)
role: Team lead; individual section on the 3D model and flight simulation
featured: false
order: 3
facts:
  - Network | C3-order control network to the national regulation, BÖHHBÜY (2018)
  - Field observations | Wild T2 theodolite directions, static GNSS sessions
  - Computation | Direction–distance adjustment, GNSS baseline adjustment, local GNSS-levelling geoid, Helmert transformation, cost analysis
  - Photogrammetry | UAV flight plans per team member, ground control across 12 work zones, Agisoft Metashape
  - Remote sensing | Sentinel-2 L2A and Pléiades over campus; 3D model and flight simulation in ArcGIS Pro
  - Accuracy | Photogrammetry: GCP RMSE 5.1 cm in 3D, reprojection error 0.686 px; elevated point F223ISIK ±4.87 cm
  - My classification results | k-means 93.8 % (κ 0.917), maximum likelihood 91.3 %, object-based 91.3 %
files:
  - GP20_Geodesy-Technical-Report_Team-23.pdf | Geodesy technical report
  - GP20_Photogrammetry-Report_Team-23.pdf | Photogrammetry report
  - GP20_Remote-Sensing-Report_Team-23.pdf | Remote sensing report
  - GP20_3D-Model-and-Flight-Simulation_D-Ozturk.pdf | My section — 3D model and flight simulation
  - flight-simulation-arcgis-pro.mp4 | My section: 3D model and flight simulation in ArcGIS Pro
  - GP20_Local-Geoid_GNSS-Levelling.xlsx | Local geoid from GNSS-levelling (my spreadsheet)
  - GP20_Helmert-Transformation.xlsx | ED50 → TUREF Helmert transformation (my spreadsheet)
  - GP20_Direction-Sets_Reduction.xlsx | Direction sets, reduction per station (my spreadsheet)
  - GP20_Direction-Distance-Network_Workbook.xlsx | Direction–distance network workbook (my spreadsheet)
  - GP20_Collimation-and-Index-Error-Tests.xlsx | Collimation and index error tests (my spreadsheet)
  - GP20_Forward-Intersection.xlsx | Forward intersection (my spreadsheet)
  - GP20_Control-Points-and-Reference-Data.xlsx | Control points, reference stations and test networks
  - GP20_Netcad-Map-Sheet.ncz | Netcad map sheet of the network
  - GP20_GNSS-Processing-Report.pdf | GNSS processing report (lead surveyor: me)
  - GP20_GNSS-Baseline-Processing-Report.pdf | GNSS baseline processing report
  - GP20_GNSS-Baselines-Summary.pdf | GNSS baselines summary
  - GP20_Network-Adjustment-Report-1.pdf | Network adjustment report 1
  - GP20_Network-Adjustment-Report-2.pdf | Network adjustment report 2
  - GP20_Network-Adjustment-Report-3.pdf | Network adjustment report 3
  - GP20_Point-Witness-Sketches.pdf | Triangulation point witness sketches
  - GP20_Measurement-Sketch-1.pdf | Measurement sketch, 1:1000
  - GP20_Measurement-Sketch-2.pdf | Measurement sketch (ölçü kanavası)
  - GP20_Network-Design-on-Orthophoto.pdf | Network design on the orthophoto
captions:
  - fig-network-on-orthophoto.jpg | The network on the campus orthophoto: static GNSS baselines from ISTA and PALA (green), direction observations to the elevated point (red), the points behind the local geoid and the photogrammetric control
  - gcp-distribution.png | Photogrammetry work zones and ground control points on campus
  - uav-flight-routes.png | UAV flight routes over the work zones
  - fig-geoid-surface.png | Local geoid from GNSS-levelling: a second-order surface fitted by least squares to nine points (m₀ = ±0.82 mm), checked on two independent points
  - fig-helmert-residuals.png | ED50 → TUREF Helmert transformation: the spreadsheet's 6 cm residuals came from uncentred normal equations; centred, m₀ = ±2.3 mm
  - fig-direction-intersection.png | Direction sets from the network stations and a new point solved by least squares
  - fig-pleiades-classification.png | Pléiades land cover in ESA SNAP: spectral bands alone against spectral bands plus GLCM texture
  - aerial-orthomosaic.jpg | Orthomosaic of ITU Ayazağa from our UAV images (Agisoft Metashape)
  - aerial-textured-mesh.jpg | Textured 3D mesh of the study area
  - aerial-dense-point-cloud.jpg | Dense point cloud: about 229 million points
  - aerial-dem.jpg | Digital elevation model of the study area
  - facade-textured-oblique.jpg | Barça Academy façade, terrestrial photogrammetry: textured model, oblique view
  - facade-textured-front.jpg | Barça Academy façade: textured model, front view
  - facade-point-cloud.jpg | Barça Academy façade: point cloud and first surface
  - my-uav-flight-plan.jpg | My UAV flight plan for my campus block (QGroundControl)
  - my-tin-model-and-route.jpg | My TIN model and route alignment
  - my-route-profile.jpg | My longitudinal profile along the route
cv_section: leadership
cv_order: 1
cv_title: Geomatics Project III (Project 20) — C3-order control network for Ayazağa campus
cv_sub: Team lead, capstone field course, ten students
cv:
  - Led the team from reconnaissance and monumentation through instrument tests, Wild T2 direction sets and static GNSS sessions to the network adjustment.
  - Computed the GNSS baselines, a local GNSS-levelling geoid and a Helmert transformation; carried UAV photogrammetry (GCP RMSE 5.1 cm) and satellite classification on the same ground.
highlight: 2
kicker: Geomatics Project III
credit: The spreadsheets, computations and drawings on this page are my own work. Other students' names are removed from the published files.
hide:
  - fig-02.jpg
  - fig-03.jpg
---

Geomatics Project III is ITU's capstone field course: a team establishes control on a real site, proves its accuracy and then uses it for mapping. We worked on our section of Ayazağa campus in spring 2026 and wrote three reports, on geodesy (58 pages), photogrammetry (81 pages) and remote sensing (44 pages). I led the team and wrote the individual section on the 3D model and flight simulation.

## Geodesy: a C3-order network to BÖHHBÜY

**Design and monumentation.** Candidate points were judged for intervisibility, access, ground stability and an open sky for GNSS, then monumented and documented with witness sketches.

![The network on the campus orthophoto: GNSS baselines in green, direction observations in red](fig-network-on-orthophoto.jpg)

**Instrument control.** The Wild T2 theodolite was checked before the field work, including the collimation and index-error tests in my spreadsheet below.

**Observations.** Horizontal directions were observed with the T2 in four full sets, and the points were occupied with static GNSS in 30-minute sessions (receivers rated 2.5 mm + 0.1 ppm horizontally).

**Computation.**
- Six baselines from the reference stations ISTA and PALA, all with fixed ambiguities, were adjusted by least squares in TUREF. The C3 points came out with formal standard deviations of 0.2 to 0.3 mm (BÖHHBÜY Article 22).
- The elevated point F223ISIK was fixed by a direction adjustment in ED50 from the network points F2232301 to F2232303: m₀ = ±25.95 cc and a point position error of 4.87 cm.
- A local geoid from GNSS-levelling gave the orthometric heights of the new points, H = h − N.
- ED50 coordinates were moved to TUREF with a four-parameter Helmert transformation on four common points.
- The cost of the triangulation and field phase came to 370,331.10 TL before VAT, on the May 2026 İller Bankası unit prices.

## Photogrammetry

**Aerial.** The UAV images of the campus were processed in Agisoft Metashape. Alignment produced about 530,000 tie points; the ground control points (TUREF/TM30) were marked and the bundle adjustment re-run; the dense cloud reached about 229 million points; the DEM was built at 5 cm and the orthomosaic at about 2.5 cm per pixel. The mean reprojection error was 0.686 pixels, and the RMSE on the control points was 1.5 cm in X, 1.8 cm in Y and 4.5 cm in height, 5.1 cm in 3D.

![Orthomosaic from our UAV images](aerial-orthomosaic.jpg) ![Digital elevation model](aerial-dem.jpg)

**Terrestrial.** The Barça Academy façade was modelled from close-range photographs, from the point cloud to the textured model.

![Barça Academy façade, textured model](facade-textured-oblique.jpg) ![Barça Academy façade, point cloud](facade-point-cloud.jpg)

**My flight and route.** Each of us planned a UAV flight over a work zone. Mine was planned in QGroundControl; the TIN model, route alignment and longitudinal profile were then drawn from the surface.

![My UAV flight plan](my-uav-flight-plan.jpg) ![My TIN model and route alignment](my-tin-model-and-route.jpg)

## Remote sensing

The team compared Sentinel-2 L1C and L2A band values over campus, checked a Pléiades image against our UAV orthophoto at five common points, studied the spectral signatures of campus plants and classified land cover. Each member ran four classifiers on the same classes. My results: 93.8 % overall accuracy (κ = 0.917) with k-means in ESA SNAP, 91.3 % (κ = 0.883) with maximum likelihood, 91.3 % (κ = 0.883) with object-based classification of RGB + NIR in ArcGIS Pro, and 88.8 % (κ = 0.850) when GLCM texture was added.

![Pléiades land cover: spectral bands alone against spectral bands plus texture](fig-pleiades-classification.png)

My individual section built a 3D model and flight simulation in ArcGIS Pro: a 5×5 median-filtered Sentinel-2 B4 image draped over the ASTER elevation model. The video is in the files.

## The computations

The adjustment work is in our spreadsheets, and the figures here are drawn straight from them.

A **local geoid** was fitted to nine GNSS-levelling points as a second-order polynomial surface by least squares (m₀ = ±0.82 mm with three degrees of freedom) and checked on two independent test points (+0.10 and −0.10 mm).

![Local geoid from GNSS-levelling, fitted to nine points and checked on two](fig-geoid-surface.png)

**Direction sets** observed with the Wild T2 were reduced and checked after measuring the collimation and index errors, and a new point was intersected from three stations with the orientation unknowns solved in the same adjustment.

![Direction sets and the point solved from them](fig-direction-intersection.png)

The **datum transformation** from ED50 to TUREF used a four-parameter Helmert model on four common points: scale +4.4 ppm and rotation 4.1″. The report gives m₀ = ±7.07 cm; recomputing it while preparing this page showed that those residuals were numerical (the normal equations were built from uncentred coordinates) and that the centred solution fits to ±2.3 mm.

![Helmert transformation: residuals before and after centring the coordinates](fig-helmert-residuals.png)
