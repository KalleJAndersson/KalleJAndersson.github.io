# Pleat & Steam

A calm little dumpling stall, made for phones (portrait, touch). Fill a wrapper,
pinch it into the shape on the order ticket, and steam a basket at the end of
each day. No timers except one gentle spinning shape.

Open `index.html` in a browser (works from `file://` too). Plain JS, no build step,
no CDN, no asset files: everything is drawn on a canvas and the sounds are synthesized.

## How it plays

- **Hold** the bowl the ticket asks for. The filling grows while you hold; let go in the
  green band. Too little looks flat, too much may burst.
- **Tap the edge** of the wrapper to pinch it. Shapes:
  - **Three-corner** and **Four-corner**: pinch the corners, evenly apart.
  - **Half-moon** (day 3): swipe up to fold, then tap 3 to 6 pleats along the curved edge.
  - **Little purse** (day 5): the wrapper turns; tap 6 to 10 times in a steady rhythm.
- The shape you get is drawn from your real pinches, so lopsided folds look lopsided.
- When the basket is full it **steams**. Neat, well-filled dumplings come out Perfect.
  Steam pressure = filling x biggest gap, so an overfilled or gappy dumpling bursts.
- Reach the day's coin goal, then buy one-off kitchen upgrades at the morning market.
  Beat day 10 to be the best stall in town; it then keeps going with a steeper goal.
- Day 1-2 (and the first time you meet a shape) show red guide dots; after that buy Chalk marks.

## Files

- `js/rules.js`: all rules, no DOM (shapes, gaps, judging, pay, quota, market).
- `js/game.js`: canvas drawing, touch input and screens.
- `js/title.js`: the title picture (evening market stall) and its three small moving pictures.
- `js/guide.js`: picture guide for a new player's first dumpling, on the shared `../shared/guide.js`.
- `js/audio.js`: WebAudio sounds.
- `tests/rules.test.js`: `node dumplings/tests/rules.test.js`
- `tools/sim.js`: balance bot. `node dumplings/tools/sim.js 300 shop` plays runs with neat,
  casual and sloppy hands and prints earnings vs goal per day. Casual hands that shop
  win about 97% of runs; sloppy hands about 15%.
