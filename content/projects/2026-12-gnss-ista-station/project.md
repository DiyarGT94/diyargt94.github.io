---
title: Static GNSS at the ISTA reference station — code solutions against precise services
subtitle: Least-squares code-pseudorange solutions for an IGS/EPN station in Istanbul, checked against CSRS-PPP and AUSPOS.
date: 2026-12
course: GEO 413E Navigation Systems and Methods; GEO 415E Geodetic Satellites
term: Fall 2026
category: Geodesy and GNSS
team: Individual
role: Individual coursework (two reports)
instructor: Mahmut Oğuz Selbesoğlu and Esra Günaydın Dağ (Navigation Systems and Methods); Prof. Dr. Serdar Erol (Geodetic Satellites)
featured: true
order: 5
facts:
  - Data | ISTA00TUR daily RINEX (30 s), IGS final SP3 orbits, broadcast navigation and meteorological files from NASA CDDIS
  - Precise services agree | CSRS-PPP and AUSPOS within 4.35 mm in 3D (day 020 of 2026)
  - Daily static solutions | 6.6 cm (CSRS-PPP) and 6.8 cm (AUSPOS) from ITRF2020 reference coordinates (day 358 of 2025)
  - Four-satellite code solution | 12.97 m in 3D, mostly vertical — the expected limit of single-epoch code positioning
files:
  - GEO413E_GNSS-Term-Project_ISTA.pdf | Navigation Systems and Methods — term project (English)
  - GEO415E_GNSS-Evaluation_ISTA_TR.pdf | Geodetic Satellites — assignments I and II (Turkish)
  - GEO413E_AUSPOS-Report_ISTA_2026-020.pdf | AUSPOS processing report for ISTA, day 020 of 2026 (Geoscience Australia)
  - GEO413E_CSRS-PPP-Report_ISTA_2026-020.pdf | CSRS-PPP processing report for ISTA, day 020 of 2026 (Natural Resources Canada)
  - GEO415E_AUSPOS-Report_ISTA_2025-358.pdf | AUSPOS processing report for ISTA, day 358 of 2025
  - GEO415E_CSRS-PPP-Report_ISTA_2025-358.pdf | CSRS-PPP processing report for ISTA, day 358 of 2025
cv_order: 4
cv_title: Static GNSS at the ISTA reference station
cv_sub: Navigation Systems and Methods; Geodetic Satellites — individual
cv:
  - Processed daily RINEX and IGS SP3 data for the ISTA reference station: code-pseudorange least-squares solutions compared with CSRS-PPP and AUSPOS (services agree within 4.35 mm in 3D).
---
Both reports work with the same permanent station, ISTA in Istanbul, and with raw data downloaded from NASA CDDIS: daily RINEX observations at 30 s, IGS final precise orbits (SP3), broadcast navigation messages and meteorological files.

**Navigation Systems and Methods (English).** For 20 January 2026 (day 020, GPS week 2402), four GPS epochs were solved separately from C1C and C2W code pseudoranges and then in joint four-epoch adjustments. The same day was processed with the Canadian CSRS-PPP service and with Geoscience Australia's AUSPOS. The two precise services agree to 4.35 mm in 3D, while the simplified code-only solutions differ from the reference by tens of metres — which is the point of the exercise: it shows why carrier-phase processing and precise products matter.

**Geodetic Satellites (Turkish).** For 24 December 2025, the first four GPS records at 12:00 GPST gave a position 12.97 m from the ITRF2020 reference, mostly in the vertical (−11.75 m). Daily static solutions from AUSPOS and CSRS-PPP came within 6.8 cm and 6.6 cm. The report discusses why a satellite near the horizon inflates tropospheric and multipath errors, and why a single-epoch solution cannot drop that satellite and still solve for position and receiver clock.
