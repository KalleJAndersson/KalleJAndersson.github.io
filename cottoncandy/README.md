# Cotton Candy Toss

Pluck a cotton candy cloud until it squeezes through the bin hole, then toss it.
Every throw gets a new hole shape, and every bit you pluck is points you lose.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN,
no external assets: the art is drawn on a canvas and the sounds are synthesized,
so the folder can be wrapped as-is with Electron or NW.js for Steam later.

## Candy Path (20 Dec)

Kalle asked for more levels the Candy Crush way, so the title now opens a **Candy Path**: a map of
60 fixed levels in six worlds (Sugar Meadow, Carousel Corner, Ferris Heights, Lantern Lane, Storm
Pier, Grand Finale). Each level has its own seed (a retry gets the same candy and holes), three
throws that are all played, and 1-3 stars for score. A star opens the next level. Every 5th level
is a boss, a level that brings a new hole shape opens with it, and from level 6 levels hand out
free powers. Progress is saved in `localStorage` (`cc.path`). The old run with the candy stall
is still there as **Fair run**.

- `js/path.js`: levels, stars, progress (no DOM). Star quotas come from `BOT`, what a careful bot
  scores on each level; after changing rules run `node cottoncandy/tools/path-calibrate.js` and paste.
- `tests/path.test.js`: the careful bot must get 3 stars on all 60 levels.

## How it plays

- **Click** fluff to pluck it (hold and drag to pluck along a line).
- **Drag the stick** in the middle to move the candy. **Scroll wheel** or **Q / E** turns it.
  Arrow keys nudge it. **Space** throws. **1-3** use powers. **M** mutes.
- Points = fluff that goes in × snug multiplier (how fully the candy fills the hole).
- Cotton candy is squishy: a puff can stick out a bit past the edge and still squeeze in.
  Stick out more than that and the whole throw **splats** for 0.
- The candy melts while you think, so waiting costs points.
- Reach the round quota within 3 throws. Spare throws and plucked sugar become coins.
- Between rounds, spend coins at the candy stall on **perks** (last the run, 5 slots)
  and **powers** (one use, 3 slots). Rerolls get pricier each time.
- Every 4th round is a **boss** round: spinning bin, humid night, sour batch or blackout.
- Clear round 12 to beat the Sugar Fair. Night falls and the **Night Fair** opens: 10 more named
  rounds (13-22), each opening with a brand new hole shape (crescent moon, arrow, dog bone,
  lightning bolt, gingerbread house, raindrop, fish, mushroom, bow tie, zigzag).
  Night Fair bosses: **Gusty Night** (round 16, wind pushes the candy), **Tightening Bin**
  (round 20, the hole shrinks while you pluck) and the **Grand Finale** (round 22, spins and shrinks).
- Clear round 22 to win the run, then keep going in endless mode.
- Round 1 shows red rings on bits that will not fit. After that you judge by eye
  (or buy Peek / Sugar Sense).

Puff types: pink and lavender are normal, **gold** is worth 4×, **green sour** puffs are worth −3 (pluck them!).

## Files

- `js/rules.js`: all game rules, no DOM. Shapes, fit check, scoring, shop, run state.
- `js/game.js`: canvas drawing, input, HUD and screens.
- `js/audio.js`: WebAudio sound effects.
- `tests/rules.test.js`: `node cottoncandy/tests/rules.test.js`
- `tools/sim.js`: balance bot. `node cottoncandy/tools/sim.js 20 22 wideBins,snugHug` prints the average points a
  perfect player (with the perks you list, if any) gets per throw in each round next to the quota.
