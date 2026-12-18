# Echo Crossing

Pip crosses the same rope bridge again and again, there and back. Every step
wears the plank Pip lands on, so the wear piles up on the same planks (the
"echo"). Between crossings you **tap** a plank to fix it (costs coins) and
**drag** planks to swap them, so worn ones end up where Pip will not step.
Each crossing pays a coin toll.

- USP: you never build the bridge, you *maintain* it against a walking
  pattern you can see coming (footprints, blinking dots and a see-through
  "echo" Pip that hops the next route).
- Gaits: 🚶 walk (every plank), 🐇 hop (every 2nd), 💃 skip (two on, one off),
  🦘 leap (every 3rd), 🎒 heavy bag wears 2. Planks: wood (3), ⚓ stone (5,
  costs 2 to fix, cannot be moved), vine (2, grows back 1 after each crossing).
- 24 levels (1-3 teach tap and drag with a hand), 📅 daily crossing via
  `shared/daily.js` (streak with grace day), 10 badges, share text, 🏆 board.
- Stars: ⭐ finished, ⭐⭐ no splash, ⭐⭐⭐ no splash and at least par coins.
  A splash rewinds to before that crossing.

Rules are in `js/rules.js` (no DOM). Levels 4-24 and the daily are generated
from a seed and checked by a helper bot that also sets each level's coins and
par. Tests: `node echocrossing/tests/rules.test.js`.
