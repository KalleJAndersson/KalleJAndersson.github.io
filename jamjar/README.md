# Jam Jar Jumble

A cosy, phone-first packing game. Drag lumpy fruit from the basket into a glass jar,
where it drops straight down like gentle Tetris. Gaps trapped under fruit become air
bubbles, and the fuller the jar is when the lid comes down, the sweeter the jam.

Open `index.html` in a browser (works from `file://` too). Plain JS, no build step,
no CDN, no image or sound files: everything is drawn on a canvas and the sounds are
synthesized.

## How it plays

- **Drag** a fruit from the basket up over the jar. It hangs above the rim and a ghost
  shows where it will land. Let go to drop it.
- **Tap** a fruit in the basket to turn it (right click or R while dragging on desktop).
- A gingham lid hovers over the jar and slowly comes down. Seal early with **Seal lid**,
  or it seals itself when time runs out, the jar is full, or nothing fits any more.
- Fill each jar to its goal line (70% at first, 84% by jar 10). ★★ halfway to 95%,
  ★★★ at 95%. A jar that falls short costs a heart; lose all three and the fair is over.
- Ten jars win the County Fair, then endless jars with a slowly rising goal.
- Some jars have vanilla pods at the bottom, making a bumpy floor.
- Between jars, spend coins at the farm stall: perks that keep (Sugar Syrup fills bubbles,
  Lazy Lid, Blueberry Bush, Grandma's Recipe, Bigger Basket) and tools (Masher squashes a
  fruit into a single lump, Spoon lifts the last fruit out, Fresh Basket swaps the fruit).

## Files

- `js/rules.js` all rules, no DOM (global `JJ`, or `require` in Node)
- `js/game.js` drawing, touch input, screens
- `js/audio.js` Web Audio sound effects
- `tests/rules.test.js` run with `node jamjar/tests/rules.test.js`
- `tools/sim.js` balance bot: `node jamjar/tools/sim.js 200` prints fill and pass rates
  per jar for a careful and a sloppy packer
