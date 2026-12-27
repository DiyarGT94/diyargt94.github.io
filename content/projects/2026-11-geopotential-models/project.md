---
title: Satellite-only or combined? GOCO06s and EIGEN-6C4 geoid heights over Türkiye
subtitle: Two global geopotential models compared on 11,651 grid points, with the caveats that decide what such a comparison can claim.
date: 2026-11
course: GEO 401E Physical Geodesy
term: Fall 2026
category: Geodesy and GNSS
team: Individual
instructor: Prof. Dr. Bihter Erol (teaching assistant: Bilal Mutlu)
order: 6
facts:
  - Grid | 11,651 points at 0.1° (WGS84), Türkiye and surroundings, from ICGEM
  - Maximum degree | 300 (GOCO06s) and 2190 (EIGEN-6C4)
  - Weighted mean difference | 0.006 m (EIGEN-6C4 minus GOCO06s)
  - Weighted RMS difference | 0.384 m; correlation 0.9984
  - Range of differences | −2.214 m to +1.898 m; central 90 % within ±0.63 m
files:
  - GEO401E_Geopotential-Models_GOCO06s-vs-EIGEN-6C4.pdf | Report
cv_order: 5
cv_title: GOCO06s and EIGEN-6C4 geoid heights over Türkiye
cv_sub: Physical Geodesy, individual
cv:
  - Compared the satellite-only GOCO06s and combined EIGEN-6C4 models on 11,651 ICGEM grid points over Türkiye (weighted RMS difference 0.384 m) and stated the limits of the comparison.
---
A global geopotential model describes the Earth's gravity field with spherical-harmonic coefficients; the higher the degree, the shorter the wavelengths it can represent. GOCO06s is built from satellite data only and stops at degree 300. EIGEN-6C4 combines satellite data with surface gravity and reaches degree 2190.

Geoid heights from both models were computed with the ICGEM calculation service on the same 0.1° grid over Türkiye. The maps share almost identical regional patterns (correlation 0.9984), but the differences between them are spatially variable and reach metre scale. The weighted mean difference of 6 mm hides an RMS of about 38 cm: positive and negative deviations cancel in the regional average.

The report is careful about interpretation. The two grids differ not only in maximum degree but also in tide system (tide-free versus zero-tide), observations and estimation procedures, so the comparison describes agreement between the supplied model outputs — not the isolated effect of surface gravity data, and not absolute geoid accuracy.
