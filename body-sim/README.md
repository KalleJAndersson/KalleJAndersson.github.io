# BIOSTACK (pilot)

A management sim about tuning a made-up body. You set the daily protocol (macros, micronutrient
doses, sleep, caffeine and a weekly training plan) and watch simulated systems respond: energy,
glycogen, muscle, fat, hormones, recovery, inflammation and immunity. Credits earned from a good
BioScore buy automation modules that run parts of the protocol for you.

**This is a game, not health advice.** Every number in the simulation is invented and tuned for
gameplay. It does not model real physiology.

## Play

Open `index.html` in a browser, or visit `/body-sim/` on the GitHub Pages site. No build step,
no dependencies, no network calls. Progress autosaves to `localStorage`.

Keys: `Space` pause, `1` `2` `3` speed, `N` next day.

## Contracts

| Contract | Goal |
| --- | --- |
| Recomp Rookie | +1.5 kg lean mass in 45 days and finish below starting body fat % |
| Shred Contract | 14% body fat by day 60, losing no more than 0.5 kg lean mass |
| Flu Season | 40 days with 4 or fewer sick days and BioScore 70+ on the last day |
| Sandbox | Endless free play |

## Automation modules

Lab Panel (reveal exact readings), Sleep Guard, Deload Daemon, Micro Dispenser, Calorie Governor.

## Code layout

- `js/sim.js` the simulation. Pure logic with no DOM, so it runs in Node too.
- `js/render.js` canvas drawing: the animated flow view, body silhouette and history chart.
- `js/ui.js` controls, game loop, save/load.
- `tests/sim.test.js` headless balance checks: `node body-sim/tests/sim.test.js`.

## Steam later

The game is plain HTML/CSS/JS with relative paths and plain `<script>` tags (no ES modules), so it
also runs from `file://`. That makes it straightforward to wrap with Electron, NW.js or Tauri: point
the wrapper's window at `index.html`. Saves would move from `localStorage` to a file via the
wrapper's API when that time comes.
