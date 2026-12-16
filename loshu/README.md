# The River Turtle

A cozy logic puzzle for phones, built on the oldest magic square there is. In the Chinese legend of the Lo Shu, a turtle climbed out of the flooding river Luo with a pattern of dots on its shell: the numbers one to nine in a three-by-three square where every row, column and diagonal adds up to fifteen. When the numbers were in balance, the river calmed.

Play it at `/loshu/` on the site, or open `index.html` locally (no build step, no network needed).

## How it plays

- **Set the stones**: put every stone from the tray on the turtle's shell so every row, column and both diagonals make the same sum. Tap a stone then a cell, or drag. Tap a placed stone to pick it up, drop it on another to swap.
- Live sums around the shell turn green when a line is right.
- **40 shells in 5 chapters**, each with exactly one answer (checked by the tests):
  1. *The Flooded Bank*: the classic 3×3, fewer stones given each time.
  2. *The Rice Terraces*: ripples (a ripple points at the smaller stone), other stone sets, and hidden sums.
  3. *The Tea Garden*: 4×4 shells of 16 stones (sum 34).
  4. *The Lantern Town*: yin and yang dots (white odd, black even), like the turtle's own shell.
  5. *The Turtle's Temple*: every clue at once, some with hidden sums.
- **Stars**: one for solving, one for no hints, one for staying within the move par.
- **The valley**: every star grows a lotus. Lotuses open 15 places (ferry dock, rice terraces, water wheel, tea garden, stone bridge, koi pond, pagoda, dragon boats, night market…). Tea pays for them, and every place sends more pickers to the hills, who fill the tea basket while you are away (up to 12 hours). The flood sinks and the rain stops as you solve. The sky follows your real clock, with lanterns and fireflies at night.
- **Daily shell**: one new shell every day, the same for everybody. Keep a streak for bigger lotus blooms.
- **The turtle**: tap it in the river for old sayings, and a free hint every four hours (up to three held).
- **Wandering shells**: endless new shells for tea, once the first chapter is done.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Solver, puzzle maker, level recipes, board moves, stars, village economy, daily shell and streak. No DOM, so it runs in Node. |
| `js/levels.js` | The 40 shipped shells, made by `tools/build-levels.js`. Do not edit by hand. |
| `js/story.js` | The legend, chapter openings, tips and turtle sayings. |
| `js/scene.js` | The valley on a canvas. |
| `js/audio.js` | All sound, synthesized with Web Audio (plucked strings, river, rain, bells). |
| `js/storage.js` | Save storage. Replace `window.LoShuStorage` to save to a file in a desktop build. |
| `js/ui.js` | Pages, the puzzle screen, tap and drag input. |
| `tests/rules.test.js` | `node loshu/tests/rules.test.js` checks every shell has one answer, the daily shells, streaks and the economy. |
| `tools/build-levels.js` | `node loshu/tools/build-levels.js` rebuilds `js/levels.js` from the recipes. |

For screenshots and testing, `?hour=21` fixes the time of day and `?play=tea-3` opens a shell directly.

## Wrapping for Steam later

Plain HTML, CSS and JavaScript with relative paths and no CDN, so the folder can be dropped into Electron or NW.js as-is.
