# Many Tomorrows

**Totally made up.** A mobile-first game about choices: decide 7 things about superintelligence (SI) in 2027
and see how 300 possible worlds turn out by 2100. The narrative is human survival. Every number is invented
for play; it is not a forecast.

- **Start**: a big "totally made up" notice (shown on the first visit each day), then pick and dress your own
  empty shelter (bunker, dome, tree house, orbit pod; colour; emblem; a unique shelter code).
- **Decide**: 7 picture cards, 3 choices each (pace, who controls SI, jobs, planet, human upgrades, where we live, meaning).
- **Result**: odds of Thriving / Getting by / Collapse / Humans gone, 13 world parameters (population, median age,
  biohacking, purpose, work, poverty, religion, wildlife, weather, universities, power & water, borders, life in space),
  a postcard of the most likely 2100 and a short story from one of the worlds.
- **Lab**: up to three parallel timelines (A, B, C). Copy one, change a choice, compare side by side.
- **Daily world**: same start and goal for everyone each day, 🔥 streak with a 🧊 grace day once a week, share text.
- **Collect**: 14 future postcards and 9 badges, each unlocks a thing to furnish your shelter.

Saved on the device (`localStorage` key `manytomorrows-v1`).

Code: `js/rules.js` (no DOM, all numbers), `js/game.js` (screens, sound).
Tests: `node tomorrows/tests/rules.test.js`. Balance over all 2187 choice combos: `node tomorrows/tools/sim.js`.
