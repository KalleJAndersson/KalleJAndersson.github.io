# Meet Me Halfway

Two builders, two cliffs, one bridge. Each player builds half a bridge from their own cliff while
the other half hides in the fog. When both are done the fog lifts: if the plank roads end at the
same height on the fog line they shake hands 🤝, one grid step apart they get tugged together 🪢,
further apart they miss 🌫️. Then the kids (and the goat) try to cross.

**What makes it different:** you never see your partner's half. The only help is one optional
shout (high / middle / low) from whoever builds first. Meeting exactly with no shout earns the
"Mind readers" badge.

## Ways to play (all serverless)

- **Two on one phone**: red builds, passes the phone, blue builds, then the reveal.
- **Play with a friend far away**: build your half, send the link (`#h=canyon.side.shout.beams`).
  Your friend builds the other half and can send the result back (`#r=...`) so you can watch it.
- **Daily canyon with Bo 🦫**: Bo the beaver builds one half (seeded, same for everyone) and
  shouts; you build the other. Streak with grace day via `../shared/daily.js`.

8 canyons, 3 stars each (passed, met exactly, under par), 9 badges, friend leaderboard (stars,
plus today's daily points).

## Files

- `js/rules.js`: canyons, halves, joining, grading, Bo's builder, links, badges. No DOM.
- `js/game.js`: screens, drawing, touch input.
- Beam physics comes from Tiny Truss Co. (`../antbridge/js/rules.js`), loaded first.
- Tests: `node halfway/tests/rules.test.js` (checks every canyon is solvable by Bo's halves).
