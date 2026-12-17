# The Dyer's Vat

A puzzle-idle dyeing game in the spirit of The Alembic Works. Pour dyes into the vat to
discover named shades, then hire dyers to turn your discoveries into a cloth business.

Open `index.html` (works from `file://`). Plain JS, no build step, no images: the vat is
drawn on a canvas. Phone first, with a bottom tab bar (Vat / Dye house / Pattern book);
on wide screens the three panes sit side by side. Saves to `localStorage`.

## How it plays

- **Discover.** Pour two to four parts into the vat and dye a bolt. The right mix teaches you
  a shade; a wrong one makes a muddy rag and the dye is gone. **Proportions matter**: madder +
  weld is Orange, madder + madder + weld is Scarlet. The vat shows the colour of your mix.
- **Pattern book.** A riddle for every shade whose dyes you already know, with its number of
  parts. Hints reveal one part for gold, never the last.
- **Dye house.** Fields grow the five dyestuffs (woad, madder, weld, oak gall, alum). Dyers
  mix a known shade from your shelf every few seconds, so chains work. Sell bolts by hand or
  tick Auto. The market's favourite colour sells for ×2 and changes every 3 minutes.
- **Goal.** The great vat (a fourth pour) opens the finest cloths and the King's Banner.
- 5 dyes, 28 shades. Up to 8 hours of offline progress.

The balance bot (knows every recipe) wins in about 43 minutes; a player reading riddles
should take an hour or more.

## Files

- `js/rules.js`: shades, riddles, economy, tick. No DOM.
- `js/ui.js`: the page and the canvas vat.
- `tests/rules.test.js`: `node dyersvat/tests/rules.test.js`.
- `tools/sim.js`: `node dyersvat/tools/sim.js` prints the bot's milestones.
