---
title: TozDuman — a kart festival in the browser
subtitle: Fifteen racers, six tracks and a road without an end. Every tree, engine sound and rooster is made by code.
date: 2026-12
course: Personal game project
category: Software
team: Individual
studio: true
status: Playable
order: 4
cover: 01-title.jpg
summary: A 3D kart racing game that loads in one megabyte. There is not a single image or sound file in it — models, landscapes, music and effects are all generated while you play.
facts:
  - Racers | 15 characters with a power of their own; five are bosses to beat first
  - Tracks | Meadow Valley, Autumn Forest, Glacier Peak, Harbor Town, Red Canyon, Volcano Island
  - Modes | Story in 6 chapters, quick race, cup, time trial against your ghost, split screen
  - Endless road | 11 regions that flow into each other, with day and night
  - Built with | JavaScript and three.js, about 9,800 lines; keyboard, gamepad and touch
captions:
  - 01-title.jpg | The title screen with Horoz Haydar, the rooster
  - 02-red-canyon.jpg | Red Canyon, first lap
  - 03-glacier-peak.jpg | Glacier Peak: a drift charging its boost on the ice
  - 04-volcano-island.jpg | Volcano Island
  - 05-autumn-forest.jpg | Autumn Forest
  - 06-harbor-town.jpg | Harbor Town, three karts into the same corner
  - 07-endless-road.jpg | The endless road, in the mountain pass before the glacier
  - 08-split-screen.jpg | Two players on one screen
  - 09-racers.jpg | Choosing a racer
  - 10-garage.jpg | The garage: bodies, paint and upgrades that change the kart you see
  - 11-story-mode.jpg | The six chapters of the story
  - tozduman-gameplay.mp4 | Seventeen seconds on five tracks
links:
  - Play in the browser | apps/tozduman/?lang=en
credit: Directed, designed and tested by me; programmed together with Claude, Anthropic’s AI model.
---
*Toz duman* is what a dirt road looks like after the karts have gone by: dust and smoke. The game started as a question — how much of a racing game can be generated instead of drawn? — and ended with a festival.

![Red Canyon, first lap](02-red-canyon.jpg) ![Glacier Peak: a drift charging its boost on the ice](03-glacier-peak.jpg)

## Landscape from noise

The part closest to my own field is the ground. Each track starts from a centre line; the terrain around it is built from noise functions, flattened where the road passes and planted by rules, so that windmills stand in the meadow and cacti in the canyon. The endless road does this continuously: eleven regions follow one another, from the meadow over a mountain pass to the glacier, the harbour, the steppe and the volcano, and the next kilometre is generated while the last one is being forgotten.

## The race

Drifting charges a boost in three steps, eight items change the order, and every racer has a power of their own — the capybara brings a hot spring, the raccoon steals. Upgrades are visible: a stronger engine grows out of the kart, and its exhausts multiply. The music of each region and the engine sound are synthesised in the browser.

![Volcano Island](04-volcano-island.jpg) ![Two players on one screen](08-split-screen.jpg)

The version here runs on a computer or a phone, alone or on a split screen. Racing against others on the same Wi-Fi needs the small server of the desktop package.
