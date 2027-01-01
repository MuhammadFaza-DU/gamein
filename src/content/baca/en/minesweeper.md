---
title: "What a One Tells You in Minesweeper"
story: minesweeper
description: "A single number in the corner can pinpoint a mine. The same number next door can tell you where it’s safe to go."
contentType: artikel
lang: en
date: 2027-01-01
status: draf
relatedGames:
  - minesweeper
sources:
  - kind: wikipedia
    url: https://en.wikipedia.org/wiki/Minesweeper_(video_game)
    title: "Minesweeper (video game) - Wikipedia"
  - kind: wikidata
    url: https://www.wikidata.org/wiki/Q126194
    title: "Minesweeper - Wikidata"
---

Imagine opening the top left corner of a Minesweeper board and finding a 1. The squares immediately to the right and below are already open. Only the square diagonally down and to the right is still covered. Would you click it?

Flag it instead. A 1 means exactly one mine touches the numbered square, and corners count. With the other two neighbors already open, the diagonal square is the only place that mine could be.

## When Another One Means It’s Safe

Now suppose the square to the right of the first 1 also shows a 1. The mine you just found touches both numbers. That accounts for the second clue in full, so every other neighbor of the second 1 is safe to open.

The goal in Minesweeper is to uncover every safe square. For us, part of the pleasure is that little reversal: a clue that just told you to stop has given you the confidence to make several moves at once.
