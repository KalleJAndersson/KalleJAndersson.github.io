# Gridkeeper

A power grid balancing puzzle. Each level is a small town with a weather forecast and a demand curve. Place solar farms,
wind turbines and batteries so that every hour of the day has enough power (no blackouts) but never so much that the
power line to the next town trips (no overloads). Spend less to earn more stars.

Open `index.html` in a browser (works from `file://` too). Plain JS, no build step, no CDN, no external files:
the art is drawn on canvas and the sounds are synthesized with Web Audio, so the folder can be wrapped with Electron or
NW.js for Steam later.

## Rules

- **Solar farm** (cost 2): 1 MW at full sun. Fields ×1, hills ×0.8, coast ×0.9, city rooftops ×0.6.
- **Wind turbine** (cost 3): 1.5 MW at full wind. Fields ×0.8, hills ×1.3, coast ×1.5, sea ×1.8 (+2 build cost).
  Each turbine touching another (up, down, left, right) loses 25% of its wind (wake loss). In storm hours turbines shut down.
- **Battery** (cost 3): stores 4 MWh, charges or discharges up to 2 MW per hour. Fields, hills and city only.
- Every hour: surplus charges the batteries, shortfall drains them. Shortfall left over = **blackout**.
  Surplus left over beyond the level's line limit = **overload**.
- 1 star for a stable day, 2 and 3 stars for staying under the cost targets.

The forecast chart updates live while you build; hover an hour to see the numbers.

## Levels

10 levels: Sunny Tuesday, Grey and Breezy, The Coastline, After Sunset, Too Much Sun, Dark Doldrums, Heatwave,
Storm Front, Midwinter and The Long Forecast (48 hours).

## Code

- `js/rules.js`: terrain, pieces, levels and the hour-by-hour simulation. No DOM, so Node can run it.
- `js/game.js`: screens, canvas drawing, input. `js/audio.js`: Web Audio sounds.
- `tests/rules.test.js`: `node gridbalancer/tests/rules.test.js`. Checks the rules and that every level has a stored
  three-star solution (`tests/solutions.json`).
- `tools/solve.js`: `node gridbalancer/tools/solve.js [level|all] [restarts]` finds the cheapest stable grid per level
  (simulated annealing). Use it to set the star targets after changing a level.

Progress and your last build per level are saved in `localStorage`. Keys: 1 2 3 pick a build, 4 or right-click removes,
Space runs the day, R clears, M toggles sound, Esc goes to the level list.
