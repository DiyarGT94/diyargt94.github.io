---
title: Geodazi — GNSS and RTK software of my own
subtitle: From a receiver’s raw observations to a coordinate, a network and a line in a field. It runs in the browser, and its results are checked against CSRS-PPP, AUSPOS and RTKLIB.
date: 2026-12
category: Geodesy and GNSS
studio: true
status: In development
order: 1
team: Individual
cover: 01-geodazi.jpg
summary: Twenty-four hours at the ISTA reference station, solved by my own program, land 0.9 mm from CSRS-PPP horizontally and 4.3 mm in height.
facts:
  - Static point, 24 hours | 0.9 mm horizontally and 4.3 mm in height from CSRS-PPP; 3.6 mm and 11.6 mm from AUSPOS
  - Moving receiver | u-blox F9P on a car roof: 93 % of the epochs fixed, and a median horizontal difference of 1 mm to RTKLIB
  - Guided | Eight steps from a question to a report; each says what is missing and why a choice was made
  - Networks | GNSS baselines, directions and distances, traverses, levelling, local geoid, datum transformation
  - Reports | Every result as PDF, Excel or HTML, in Turkish and English
  - Your files | Read and computed on your own computer, never uploaded
  - Tested | 33 automatic tests at every change, against CSRS-PPP, AUSPOS, PROJ and the test cases of the IERS
captions:
  - 01-geodazi.jpg | The start page: the stars and GPS satellites are those above Istanbul on the evening of the example day
  - 02-static-point.jpg | The last of the eight steps: the coordinate of ISTA, its point code and the report in three formats
  - 03-convergence.jpg | How the solution settles, and the zenith delay beside the one from CSRS-PPP
  - 04-gnss-network.jpg | The campus network of Geomatics Project III, adjusted from its six baselines; error ellipses at 1 mm scale
  - 05-live-network.jpg | Rehearsal of the live network: two machines, two bases, one plan
  - 06-field-plan.jpg | Field plan with a no-go zone and the turning strips
  - 07-phone-screens.jpg | The screens of the phone app, played back in the browser from the recorded day
  - 08-goal.jpg | The first step: what do you want to find?
  - from-signal-to-coordinate.png | The two paths from a signal to a coordinate; the green parts belong to this project
links:
  - Open the app | apps/rtk/
  - Try the phone screens | apps/rtk/phone.html
  - Source code and tests on GitHub | https://github.com/DiyarGT94/gt94-rtk
  - Where it will be used: the RTK tractor | project.html?p=2026-12-gis-rtk-tractor
  - The same station with CSRS-PPP and AUSPOS | project.html?p=2026-12-gnss-ista-station
files:
  - Geodazi_ISTA-2025-358.pdf | Report written by the program for the example day (12 pages)
  - Geodazi_ISTA-2025-358.xlsx | The same result as an Excel workbook
code_note: Written together with Claude, Anthropic’s AI model.
cv_order: 3
cv_title: Geodazi — GNSS and RTK software, in development
cv_sub: Personal project, written with Claude — diyargt94.github.io/apps/rtk
cv:
  - Static points, RTK and networks in the browser; 24 hours at ISTA agree with CSRS-PPP to 1 mm horizontally and 4 mm in height.
---
A satellite receiver on its own knows its position to a few metres. The carrier wave under the signal could give millimetres, but only after the orbits, the clocks, the air, the tides of the solid Earth and the antenna have been dealt with. Services such as CSRS-PPP and AUSPOS do all of that behind a form: a file goes in, a report comes back. I wanted to see what happens in between, so I am building a program that does it on my own computer and shows every step.

[Open the app](apps/rtk/) and press “Try the example day”. It loads a public recording of the ISTA station on ITU’s Ayazağa campus and leads through all eight steps; the computation itself takes seconds.

## How close does it get?

The comparisons use the same observation files. Differences are in millimetres.

| Comparison | East | North | Up |
|---|---|---|---|
| Geodazi − CSRS-PPP, one receiver, 24 hours | 0.8 | 0.5 | −4.3 |
| Geodazi − AUSPOS, the same day | 1.0 | 3.4 | −11.6 |
| CSRS-PPP − AUSPOS: how far the two services are apart | 0.2 | 2.9 | −7.3 |
| Geodazi − RTKLIB, baseline of 3.3 km, one hour | 1.3 | −0.3 | −3.6 |
| Geodazi − RTKLIB, receiver on a moving car, root mean square | 7.3 | 9.6 | 14.1 |

The first two rows are repeated by an automatic test at every change of the code. The program’s own page “Formulas and validation” holds the full list, including what shorter sessions cost: one hour of GPS instead of twenty-four leaves a scatter of 4 cm in the east and 3 cm in height.

![How the solution settles over the day, and the zenith delay of the troposphere beside that of CSRS-PPP](03-convergence.jpg)

## It says why at every step

![The first step: what do you want to find?](08-goal.jpg) ![The last step: the coordinate, its point code and the report](02-static-point.jpg)

The program first asks what you want to find. It then matches the files, names the ones that are missing and where to get them, and explains each setting it chooses. At the end stands the coordinate with an answer to the question “Can the result be trusted?”, and a report of twelve pages.

The result also becomes a point code: 30 characters that carry the coordinate, its datum and epoch, its precision and the height of the antenna. Typed in at the base in the field, it sets the base up without copying numbers. A typing error is noticed; an automatic test tries all 930 ways to get one character wrong.

## From one point to a network

![The two paths from a signal to a coordinate](from-signal-to-coordinate.png)

The coordinate of one point is rarely the end. Geodazi carries it on to networks of GNSS baselines, directions and distances, to traverses and levelling, to a local geoid and to the Turkish datum. The observations of my [Geomatics Project III](project.html?p=2026-06-geomatics-project-20) come with it as an example, with the tests of the adjustment and the limits of the Turkish survey regulation.

Under a roof, where no satellite is visible, it carries coordinates in from two points outside with whatever is at hand, from a total station to a tape.

## For the tractor

In a field the same mathematics has to run every second. A base stands on a known point and sends its observations through a closed network, encrypted and signed; the machine solves its own position from them. The estimated error has to stay under 6 cm, and three more checks stand between that position and the steering:

- **A second solution**, started from nothing, has to find the same place.
- **The machine’s own carrier phase** has to confirm how far the position moved since the last second.
- **The base watches itself.** A push of 6 cm was noticed within two seconds in all 40 attempts with enough satellites, spread over the day. Every machine then loses its permission.

![Rehearsal of the live network on real satellites: two machines follow their lines, two bases check each other](05-live-network.jpg)

So far the tractor moves in the computer only. Its path is calculated and laid over the real observations of a whole day, so the true position is known in each of 78,181 seconds.

| The whole day with | Allowed to steer | Over 10 cm wrong | Largest error while allowed |
|---|---|---|---|
| Healthy data | 95.0 % | 0 | 3.9 cm |
| Hidden cycle slips | 95.0 % | 0 | 2.8 cm |
| A faulty Doppler | 38.3 % | 461 | 3.9 cm |

None of the 461 wrong positions got permission. An earlier version did allow one, 43 cm off, for a single second. The check with the carrier phase came out of that, and a test repeats this second at every change of the code.

The limits are known too. With three to five times the usual noise the base takes its own noise for a movement and stops the machines: safe, but no work gets done. Reflections and shade are not in the rehearsal at all.

## What is still missing

- The NTRIP client that will fetch corrections from public reference stations
- The phone app and the helper for the computer, which carry the live network; here they can only be rehearsed
- Whole-number ambiguities in the solution for a single receiver
- Tests in a real field, with a real machine

I set the goals and check the results; the code is written together with Claude, Anthropic’s AI model. The search for the whole numbers is adapted from RTKLIB, and the tides of the solid Earth from the software of the IERS. The [repository](https://github.com/DiyarGT94/gt94-rtk) lists every source.
