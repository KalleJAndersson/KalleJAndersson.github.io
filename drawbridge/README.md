# Drawbridge Rush

Phone-first game: you don't build the bridge, you run it. Ships sail down the
river, trains cross on the railway, and they take turns.

- **Tap a bridge** to open it for a ship, tap again to bring it down for a train.
- When it comes down, tap once more while the lock ring is green: **Perfect lock** (+50).
- Trains only cross a locked bridge; ships need it all the way up. Canoes and ducks slip under.
- Waiting too long makes people grumble; three grumbles ends the shift.
- **Golden express trains** 🚄 (from shift 3) whistle as they come: faster, only 5 s of patience,
  260 points if they never have to slow down.
- **Rush hour** ⏰: the last 20 seconds of every shift pay double (the edges glow).

Bridge types: **lift** (1.4 s, auto lock), **swing** (2.1 s, slower auto lock),
**fold** (0.9 s, never locks by itself). 12 shifts in 4 towns, daily shift the
same for everyone (shared `../shared/daily.js`, streak with grace day), 13 badges,
share text, friend leaderboard (`../shared/leaderboard.js`, key `drawbridge`).

Files: `js/rules.js` (all rules, no DOM), `js/game.js` (drawing, input, screens),
`js/audio.js` (Web Audio). Save: localStorage `drawbridgeRush.v1`, daily `daily.drawbridge`.

    node drawbridge/tests/rules.test.js   # rule tests
    node drawbridge/tools/sim.js          # balance bots (keen / slow / idle)
