---
title: RTK and GNSS software of my own
subtitle: An RTK engine, the NTRIP client that feeds it, and a service that processes recorded files, in the manner of AUSPOS and CSRS-PPP.
date: 2026-12
category: Geodesy and GNSS
studio: true
status: In development
order: 2
team: Individual
facts:
  - NTRIP client | Fetches the corrections of a reference station over the internet
  - RTK engine | Joins them with the observations of a moving receiver and fixes the ambiguities
  - Processing service | Takes a recorded observation file and returns coordinates with a report, in the manner of AUSPOS and CSRS-PPP
captions:
  - from-signal-to-coordinate.png | The two paths from a signal to a coordinate; the green parts belong to this project
links:
  - Open the app | apps/rtk/
  - Source code on GitHub | https://github.com/DiyarGT94/gt94-rtk
  - Where it will be used: the RTK tractor | project.html?p=2026-12-gis-rtk-tractor
  - Related: static GNSS at the ISTA station | project.html?p=2026-12-gnss-ista-station
---
A satellite receiver on its own knows its position to a few metres. The carrier wave under the signal could give millimetres, but the receiver cannot tell how many whole waves lie between it and the satellite. RTK solves this with a second receiver on a known point: the errors that both share cancel, the unknown counts turn out to be whole numbers, and the position holds to a centimetre or two.

The same mathematics also works afterwards. A recorded file, together with the precise orbits and clocks that become available later, gives better coordinates than a field solution. Services such as AUSPOS and CSRS-PPP do this for everyone; writing one shows what happens between the file and the report.

The software is being written in these three parts. The first tested version will be published here with its source code, its test data and the differences from known coordinates.
