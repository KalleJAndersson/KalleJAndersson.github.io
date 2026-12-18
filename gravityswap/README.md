# Gravity Swap

*Bridges that must hold whichever way is down.*

Sky sheep walk from one floating island to the next over your bridge. Halfway through the herd, gravity
**swaps**: it flips upside down or swings sideways. The sheep have sticky hooves and keep walking, but every beam
that was being pushed is now pulled and the other way round. A bridge hung from ropes above falls *up* after the
flip unless it is also tied down.

Open `index.html` in a browser (works from `file://`). Plain JS, no build step, no image or sound files.

## Play

- **Drag** from a red pin or a joint to place a beam (20 px grid; a magnifier shows the end under your finger).
- **Plank**: the only thing sheep walk on. Pushes and pulls. Max 100.
- **Rod**: light bracing, pushes and pulls. Max 120.
- **Rope**: cheap and long (240), but only pulls.
- **Go!** runs the test. The top bar shows the gravity plan (⬇ › ⬆ …), the dial in the corner shows gravity now.
- Stars: pass, whole herd home, coins at par or less.

## Around the game

- Picture-strip title, new players go straight to island 1; islands 1-3 show a dotted blueprint with a hand.
- **Daily Island** (`GS.dailyLevel`, `shared/daily.js`): one seeded gap a day for everyone, streak with grace day,
  points = sheep home × 100 + coins saved × 10. Par is what the plain truss costs; tests check every daily is crossable.
- **Badges** (`GS.BADGES`), **friend challenge** links (`#c=<island>.<coins>`), friend **leaderboard**
  (`shared/leaderboard.js`, stars + today's daily points).

## Code

- `js/rules.js`: levels, XPBD truss physics with a gravity vector that changes over time, sheep, daily, badges. No DOM.
- `js/game.js`: drawing, screens, input. `js/audio.js`: Web Audio sounds.
- `tools/solutions.js`: a known-good bridge per island. `node gravityswap/tools/sim.js` prints cost and peak stress.
- `node gravityswap/tests/rules.test.js`
