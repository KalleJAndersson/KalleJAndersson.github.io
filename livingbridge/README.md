# Living Bridge

Grow a bridge out of roots and vines, day by day. The older a vine is, the
thicker and stronger it gets, so the game is about **time**: reach the far
cliff early, snip the hungry wild shoots, steer buds round rocks and drink dew,
then ring the bell and let the traveller cross before (or when) they arrive.

- Tap 🌞 = one day passes. Every bud grows one cell, as long as the sun lasts.
- A cell gets one ring every 2 days of age (max 4). A traveller needs as many
  rings as it is heavy (🐞🐌 1, 🦔🦊 2, 🐐🐻 3) on every cell of the way.
- Wild shoots sprout from every third cell and eat the sun first. Tap twice ✂️.
- Tap a bud, then a neighbour square, to steer it.
- 💧 Dew: every cell the plant has grown so far gets one extra ring.
- ⭐ crossed · ⭐ an extra ring to spare · ⭐ bell rung before the deadline.
- 15 ravines, a 📅 daily ravine (seeded, same for everyone, streak with a grace
  day via ../shared/daily.js), 10 badges, share text, friend 🏆 board.
- 🌳 Elder Bridge: your own bridge back home grows one ring for every real day
  you cross any bridge, and unlocks blossoms, lanterns, fireflies and a nest on
  all your vines.

Files: `js/rules.js` (rules, no DOM), `js/bot.js` (gardener bot, used for 💡
hints and to make sure the daily is crossable), `js/game.js` (canvas + UI),
`js/guide.js` (picture guided start on ravines 1-2 with ../shared/guide.js).

    node tests/rules.test.js   # rules + every level and 24 dailies solvable
    node tools/sim.js          # balance table
