# Flapjack Weather

A small, mobile-first pancake stacking game. A pan swings above a plate; tap to flip a
pancake out of it. The wind pushes falling pancakes sideways, so you watch the windsock
and aim into the gust. Stack the customer's order before the batter runs out.

Open `index.html` in a browser (works from `file://` too). No build step, no CDN, no
external assets: everything is drawn on a canvas and the sounds are synthesized.

## How it plays

- **Tap** anywhere (or Space) to flip. **1 / 2** use pocket items, **M** mutes.
- A pancake whose middle misses the pancake below slides off (one batter gone).
- A dead-centre landing is a **Perfect**: it snaps straight, gets syrup (glued, so that
  joint can never topple) and scores more. Three perfects in a row give +1 batter.
- Everything above a pancake must balance over it. Lean too far and the top of the stack
  topples off; you can rebuild if you have batter left.
- Taller towers score more: every pancake above the 4th adds +5 per layer. A served order
  also earns style points: Clean tower (nothing spilled), All-syrup tower (all perfects),
  Daredevil lean (it stood while leaning near the tipping point) and long perfect streaks.
- Each breakfast has weather: sunny, breezy, gusty, drizzle (slippery), snowy (slow pan)
  and every 4th day a squall with a bigger order.
- Running out of batter before the order is done costs a heart. Three hearts per run.
- Between breakfasts, spend tips in the pantry on kitchen upgrades (4 slots) and one-use
  pocket items (2 slots). The forecast shows tomorrow's weather.
- Serve 10 breakfasts to win, then it keeps going with stronger wind.
- Days 1-2 show a dashed outline where the pancake will land. After that you judge by the
  windsock, unless you buy the Weathervane.

## Files

- `js/rules.js`: all rules, no DOM. Wind, falling, landing, balance, shop, run state.
- `js/game.js`: canvas drawing, input, HUD and screens.
- `js/audio.js`: WebAudio sound effects.
- `tests/rules.test.js`: `node flapjacks/tests/rules.test.js`
- `tools/sim.js`: balance bots. `node flapjacks/tools/sim.js 30` plays runs with a bot that
  sees the landing spot, a human-like bot that reads the wind, and one that ignores it.
