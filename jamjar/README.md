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
- Fill each jar to its goal line (75% at first, 90% by jar 10). ★★ halfway to 95%,
  ★★★ at 95%. A jar that falls short costs a heart; lose all three and the fair is over.
- Ten jars win the County Fair, then endless jars with a slowly rising goal.
- Some jars have vanilla pods at the bottom, making a bumpy floor.
- Between jars, spend coins at the farm stall: perks that keep (Sugar Syrup fills bubbles,
  Lazy Lid, Blueberry Bush, Grandma's Recipe, Bigger Basket) and tools (Masher squashes a
  fruit into a single lump, Spoon lifts the last fruit out, Fresh Basket swaps the fruit).

## Melting (the twist)

Two fruits of the same kind that touch melt into jam. Jam is a liquid: it runs down and
sideways into every bubble it can reach. Whatever stood on the melted fruit sinks after it,
which can bring the next pair together for a chain. Fruit that would melt blinks while you
hold a fruit above it. Each melted cell gives 2 sweetness times the link of the chain, and
the Spoon makes melted fruit whole again. The rules are in `settle()` in `js/rules.js`.

## Fruit path (level map)

The main mode is a Candy-Crush-style path of 30 single jars, each with its own goal and
1 to 3 stars, saved on the phone. New side puzzles arrive one at a time:

- **Grandma's order** (from level 5): a number of one fruit must go in the jar, or it does
  not count. The ordered fruit turns up more often until the order is filled.
- **Bees** (from level 7): a bee lands on the jar's mouth and blocks two columns. Drop the
  fruit it asks for anywhere and it buzzes off, giving 5 seconds back on the lid.
- **Snails** (from level 10): a snail naps at the bottom. Fill the rest of its row and it
  crawls away, leaving a cell to fill. Cover it first and that cell becomes a bubble.

The old ten-jar run with the farm stall is still there as **County Fair (endless)**.
`node jamjar/tools/map-sim.js 100` plays every map level with a bot that minds the side
puzzles and prints the pass rate per level.

## Files

- `js/rules.js` all rules, no DOM (global `JJ`, or `require` in Node)
- `js/game.js` drawing, touch input, screens
- `js/audio.js` Web Audio sound effects
- `tests/rules.test.js` run with `node jamjar/tests/rules.test.js`
- `tools/sim.js` balance bot: `node jamjar/tools/sim.js 200` prints fill and pass rates
  per jar for a careful and a sloppy packer
