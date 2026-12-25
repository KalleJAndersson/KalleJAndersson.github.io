# One Plank Short

A phone-first bridge puzzle. Each bridge comes with a fixed bag of planks, crates and boxes,
and **every piece has to be used**: leftovers cost stars (empty bag = ⭐⭐⭐, one left = ⭐⭐,
more = ⭐). Pip walks across when you press **Walk!**; pieces that don't balance tip over first.

- **Balance rule:** a piece stands if what it rests on (rock, or pieces that stand) is on both
  sides of its middle. A plank on a post under one end tips; a post under its middle holds it.
- **Build zone:** only the canyon below the walkway, so spare pieces can't just be dumped on the road.
- **36 bridges** in 4 chapters: The Brook (planks), Crate Canyon (crates and big boxes), Storm Cliffs (wider and deeper, last),
  Shelf Gorge (shelves balanced on posts). Bridges 1-3 have a dotted plan and a moving hand.
- **Daily bridge:** the same for everyone, made from the date. Easy on Monday, big at the weekend.
  Score = 1000 - 250 per leftover - 100 per hint + time bonus. Streak with one grace day a week.
- 14 badges, share result, 🏆 friend leaderboard (shared/leaderboard.js), quickstart.js.

Files: `js/rules.js` (rules, level generator, daily, streaks, badges; no DOM),
`js/levels.js` (made by `node oneplank/tools/make-levels.js`), `js/draw.js`, `js/game.js`, `js/audio.js`.

Tests: `node oneplank/tests/rules.test.js`
