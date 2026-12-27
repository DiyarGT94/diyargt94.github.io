---
title: Error theory and a least-squares GNSS network adjustment
subtitle: A hundred repeated distances checked against the normal distribution, error propagation for a set-out point, and five GNSS baselines adjusted with their full covariance matrices.
date: 2025-05
course: GEO 204E Theory of Errors and Adjustment Computation
term: Spring 2025
category: Geodesy and GNSS
team: Individual
role: Individual coursework (two homework sets)
instructor: Mustafa Tevfik Özlüdemir
order: 15
facts:
  - Repeated distance | 100 measurements of a 100 m line, rms error ±4.70 mm; mean absolute and probable errors (3.87 mm, 3.0 mm) close to the normal-distribution values
  - Error propagation | a point set out 100 m away with ±10 cc directions: ±3.6 mm in x, ±3.7 mm in y, ±5.2 mm in position
  - Repetitions | a ±10 cc instrument needs (10 / 2)² = 25 sets to reach ±2 cc
  - GNSS network | 5 baselines, 15 observations, 9 unknowns, 6 degrees of freedom; m₀ = ±16.5 mm
captions:
  - fig-error-distribution.png | The 100 true errors in 2.5 mm classes centred on zero, with the normal density for the same rms error. Re-drawn from the measurements in the assignment.
  - fig-gnss-network-adjustment.png | Station 3 held fixed; stations 5, 7 and 9 from five baselines, each weighted with its own 3 × 3 covariance matrix. Gold ellipses show 1σ horizontal precision, drawn 10 000 times larger.
files:
  - GEO204E_Homeworks-1-and-2.pdf | Homeworks 1 and 2, readable copy of the Word file
---
**One distance, measured a hundred times.** A 100 m line was measured 100 times. Sorted into classes centred on zero, the true errors roughly follow a normal curve. The rms error is ±4.70 mm, and the mean absolute error (3.87 mm) and the probable error (3.0 mm) are close to the 0.80 m and 0.67 m that a normal distribution predicts. That is the classical check that the errors are random rather than systematic.

**Error propagation.** A point is set out from a known station by an angle and a 100 m distance. The ±4.70 mm distance error and a ±14.1 cc angle (two directions of ±10 cc each) propagate to ±3.6 mm in x, ±3.7 mm in y and ±5.2 mm in position. To reach the ±2 cc of a Wild TC2000 with a ±10 cc instrument, a direction has to be measured (10 / 2)² = 25 times.

**A GNSS baseline network.** Five baselines connect four stations, and each comes with its own 3 × 3 covariance matrix. With station 3 held fixed, the Earth-centred X, Y, Z coordinates of stations 5, 7 and 9 were estimated by weighted least squares: 15 observations, 9 unknowns, 6 degrees of freedom. Both triangles fail to close by 30–34 mm, mostly in the Y component, and the adjustment puts the largest correction (27.7 mm) on the 5–9 baseline, the one with the weakest a-priori precision. The a-posteriori standard deviation of unit weight is ±16.5 mm.

Re-running the adjustment in Python from the numbers in the report gives the same corrections, residuals and coordinate precisions to a hundredth of a millimetre.
