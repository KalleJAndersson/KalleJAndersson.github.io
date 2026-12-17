# Burrow – a prepper story

Phone-first bunker survival game about people, not war.

1. **Prep (12 weeks, 3 ⏱ a week):** dig your bunker on a 4×5 grid, build 18 kinds of rooms, shop, recruit, train, drill and scout. Rumours hint at what is coming.
2. **Disaster (6 days):** one of 8 natural disasters (ash winter, solar storm, flood, fast flu, deep freeze, heat dome, big quake, meteor dust). Five of six day-events are drawn each run, plus neighbours at the hatch.
3. **Living on (16 seasons):** give everyone a job, keep food, water, power and health up. Feelings decide everything: social moments every week, day and season. Unhappy people stop working and leave. When it is safe, forage and rebuild the valley (8 projects).

Choose your face, skill, trait, **family or strangers**, and one of 5 sites. Daily bunker (same disaster for everyone, `shared/daily.js`), visit streak with a grace day, 15 badges, share text. A run is about 140 choices (an hour or more) and autosaves to `localStorage` (`burrow-v1`).

- `js/data.js` all content, `js/rules.js` rules (no DOM), `js/game.js` screens.
- `node burrow/tests/rules.test.js` tests, `node burrow/tools/sim.js [runs]` balance bot (good vs careless play).
