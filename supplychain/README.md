# Cargo Knots

A supply chain routing puzzle. Draw a route for every container ship, then sail day by day
through open sea, narrow straits, one-ship-a-day canals and inland rail links. Storms, droughts
and a freighter wedged sideways in a canal close lanes or slow them down. Some of it is in the
forecast; some arrives as breaking news mid-voyage, and you reroute ships from wherever they are.
Every ship must arrive by its due day. Stars come from keeping the cost (fuel, tolls, waiting) at par.

Plain JS, no build step, no CDN. Open `index.html`; add `?all` to unlock every level.

- `js/rules.js`: graph, day-by-day simulation, scoring, route solver (no DOM)
- `js/levels.js`: the 10 levels (all places and ships are invented)
- `js/game.js`: map drawing and input; `js/audio.js`: Web Audio blips
- `tools/solve.js`: prints the default-route result, par and hindsight best per level
- `tests/rules.test.js`: `node supplychain/tests/rules.test.js`. Checks the sim rules, that each level
  is solvable on time at its stored par, that the default routes fail where they should, and that
  the breaking-news levels really force a reroute.

Par is the cost of a benchmark player that plans the best it can on the forecast and replans the
best it can each time news breaks (brute force over the cheapest few routes per ship).

Controls: click a ship (or Tab / 1-9), click stops to extend its route, click a stop already on
the route to cut back to it, Backspace or right-click undoes a stop. Space sails or pauses. M mutes.
