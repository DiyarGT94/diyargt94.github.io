---
title: Hamle — an explainable chess-coaching app
subtitle: Stockfish runs in the browser, every move gets a reason in plain language, and the king may be Hagia Sophia or a sultan.
date: 2026-12
course: Personal software project
category: Software
team: Individual
studio: true
status: Working prototype
order: 3
cover: 07-opera-game-landmarks.jpg
widget: chess-pieces
summary: Paste a game and Hamle says why each move was good or bad, in Turkish or English. Its other half is on the board — landmarks, soldiers and animals, all modelled in code.
facts:
  - Engine | Stockfish 19 as WebAssembly, on the player’s own device
  - Speed | A 40-ply game is reviewed in about 16 seconds
  - Judgement | 11 move classes from an expected-points model, each with an explanation
  - Pieces | Five sets modelled in code, no 3D files — landmarks, soldiers, animals, royal, classic
  - Runs on | Web, macOS and Android, without an account
  - Tested | 23 automatic tests at every change, with the real engine
captions:
  - 01-game-review.jpg | Review of a blunder: the reason, the better move and the engine’s lines
  - 02-home.jpg | The start page
  - 03-opponent-profile.jpg | A style profile built from the opponent’s decisions
  - 04-play-against-a-clone.jpg | Playing on against a clone of the opponent
  - 05-mobile.jpg | The same app on a phone
  - 06-3d-studio.jpg | The 3D studio, where boards, frames and pieces are chosen
  - 07-opera-game-landmarks.jpg | The Opera Game, Morphy 1858, with the landmarks set: the Eiffel Tower is sacrificed on b8 and mate follows
  - 08-soldiers.jpg | The soldiers set
  - 09-landmarks.jpg | The landmarks set
  - cover.jpg | Title page of the technical report
hide:
  - fig-01.jpg
  - fig-02.jpg
links:
  - Open the app | apps/hamle/
  - See the pieces | apps/hamle/pieces.html
  - Source code on GitHub | https://github.com/DiyarGT94/hamle
files:
  - Hamle_Technical-Report.pdf | Technical report
cv_order: 7
cv_sub: Personal project — diyargt94.github.io/apps/hamle
cv:
  - Cross-platform chess-coaching app (web, Android): Stockfish 19 in WebAssembly, an expected-points move classifier, rule-based explanations in Turkish and English, and five 3D piece sets modelled in code.
---
Hamle helps a player understand their own games. Paste one from chess.com or lichess, and Stockfish evaluates every position inside the browser. The evaluations become winning chances, the drop in winning chances is the price of a move, and a rule-based generator turns that into sentences: why the move was good or bad, what to play instead, and what the opponent would have answered.

## Who stands for whom

In Turkish the bishop is called *fil*, an elephant. The knight is *at*, a horse; the rook is *kale*, a fortress; the king is *şah*, a ruler. The figure sets take those names at their word.

**Landmarks.** Hagia Sophia is the king and the Eiffel Tower the queen. Galata Tower, Big Ben and the Tower of Pisa hold the back rank, behind eight pyramids of Giza.

**Soldiers.** A sultan and his general, siege towers on wheels, archers, cavalry and a line of spearmen.

![The landmarks set, in white marble](09-landmarks.jpg)

![The soldiers set](08-soldiers.jpg)

There is an animal set too, where the elephant really is an elephant, and two sets in the Staunton pattern: boxwood against ebony, and gold against obsidian. No 3D file is loaded for any of them. A small modelling kit builds each piece from lathes, cylinders and extruded outlines, and finishes the figures as white marble with gold leaf or as dark bronze. The border of the board is drawn after the tiles of Kütahya.

![The Opera Game, Morphy 1858: the queen, here the Eiffel Tower, is sacrificed on b8 and the coach explains the mate](07-opera-game-landmarks.jpg)

## Beyond the single move

Hamle also builds a style profile of the opponent and plays on in that style, so a critical moment can be replayed three ways: as the engine would, as this opponent probably would, and as it really happened. The player’s own mistakes become puzzles.

The technical report documents the architecture, the evaluation method and the tests. The software and the report were written with the help of AI assistants, as the report declares. None of it is surveying — but it is where I learnt how a complete piece of software is designed, tested and shipped.
