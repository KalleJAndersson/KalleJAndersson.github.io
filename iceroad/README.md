# Ice Road

A bridge builder where the season is the test. Build once; the same bridge must survive

1. ❄️ **Deep winter**: a heavy timber truck. All ice pins hold.
2. 🌤️ **Thaw**: thin (blue) ice is gone, thick (white) ice holds less. A dog sled.
3. 🌊 **Break-up**: no ice at all. A walker (or a moose, or a cyclist).

Damage carries over between seasons. Ice props are a cheap way to carry the winter truck, but the bridge must
stand on its own by spring. Tap a season in the strip above the lake to peek at its ice while you build.

Play: https://kallejandersson.github.io/iceroad/

- 10 lakes, 1-3 stars for coins spent (par / good in `js/rules.js`).
- Daily lake: seeded, the same for everyone (`shared/daily.js`), streak with a grace day, points =
  1000 per season + 10 per coin left. Board via `shared/leaderboard.js` (stars, plus a daily points tab).
- 12 badges, share result, friend leaderboard.
- Phone first: upright or sideways; drag from a pin, or tap a pin then tap where the beam should end
  (tapping keeps chaining). Magnifier under the finger. Ghost bridge + hand on the first two lakes.

## Code

- `js/rules.js`: lakes, materials, seasons, and a linear truss solver (stiffness method, no DOM). Each step of the
  drive, beams over their strength snap and overloaded ice pins crack, then it solves again. A wobbly structure
  (mechanism) shows as a huge sag and collapses.
- `js/game.js`: screens, drawing, input, season animation, collapse animation (Verlet, only for looks).
- `tests/rules.test.js`: `node iceroad/tests/rules.test.js`
- `tools/solutions.js`: a known bridge per lake at or under par (the tests check them).
- `tools/variants.js`, `tools/par.js`: search for cheap bridges, used to set par / good / budget.
  `tools/probe.js <lake>` shows what breaks in the plain truss.
