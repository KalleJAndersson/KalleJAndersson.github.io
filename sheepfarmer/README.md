# Fleece to Fortune

An incremental game: start as a poor shepherd with one sheep and work your way up to a
global clothing empire.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN and no
image files: the farm and the farmhouse are drawn in code and the icons are emoji, so the folder can be
wrapped as-is with Electron or NW.js for Steam later. Saves go to `localStorage`; a desktop
build can define `window.SheepStorage` (see `js/storage.js`) to save to a file instead.

## How it plays

- **Shear** your sheep (click the pasture, the button or press **Space**) and sell the wool.
- Wool grows back on the sheep over time. Buy more **sheep**, and **land** to keep them on.
- Buy the spinning wheel, loom and sewing machine to turn **wool → yarn → fabric → clothes**.
  Each step is worth more per wool than selling it raw.
- **Hire workers** for each step (farmhands, spinners, weavers, tailors, then mills and
  factories). They work while the game is open and up to 8 hours while it is closed.
- The **market stall** unlocks auto-sell. Workers always take what they need first, and
  only the leftovers are sold.
- **Fashion trends**: every few minutes one good sells for double for 45 seconds.
- Your title rises with earnings: Poor shepherd → Smallholder → Wool trader → Master weaver
  → Mill owner → Fashion house founder → Clothing tycoon → Global fashion empire ($100B).
- From $100M earned you can **go public**: start over with one sheep but keep shares,
  each worth +5% on every sale price.

A greedy bot reaches the $100B goal in about 4.5 hours of play (see `tools/sim.js`).

## Files

- `js/rules.js`: all game rules and numbers, no DOM. Runs in Node too.
- `js/ui.js`: builds the page, input, saving, offline catch-up.
- `js/pasture.js`: the farm picture on a canvas: farmhouse, wandering sheep, your buildings on the hills.
- `js/farmhouse.js`: the room inside the farmhouse (inline SVG). Furniture unlocks with lifetime
  earnings and the player places it. Same save as the shared `nook.js` room it replaced.
  Tests: `node sheepfarmer/tests/farmhouse.test.js`
- `js/storage.js`: save storage (swap for Steam builds).
- `tests/rules.test.js`: `node sheepfarmer/tests/rules.test.js`
- `tools/sim.js`: balance bot. `node sheepfarmer/tools/sim.js 6 3` plays 6 hours at
  3 clicks a second and prints when it reaches each title.
