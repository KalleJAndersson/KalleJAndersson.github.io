# The Sand Reckoner

A cozy idle game about a real piece of history. Late in his life Archimedes wrote a short book to King Gelon of Syracuse. People said the grains of sand could never be counted. Archimedes worked out that even a universe packed with sand holds fewer than 10^63 grains, and he invented names for numbers that large (the "orders") to prove it.

Play it at `/sandreckoner/` on the site, or open `index.html` locally (no build step, no network needed).

## How it plays

- **Scoop** sand on the beach to count it, and **ponder** to gain insight.
- Fill Archimedes' own ladder of spheres: a poppy seed, a finger-breadth, a ball as tall as a man, a stadion, Syracuse, Sicily, the Earth, the Moon's road, the cosmos, and finally the sphere of the fixed stars (10^63 grains). Each one is a hundred times wider than the last.
- Filling a sphere teaches your helpers to count in a bigger unit, which multiplies all counting, and brings a letter to King Gelon.
- Counting stops at the largest number you can name. Spend insight to name the next **order** (10^8, 10^16, ... 10^64).
- Spend grains on **helpers** (grains per second) and **thinkers** (insight per second). Spend insight on **discoveries** (Eureka, the lever, pi, the screw, sphere and cylinder...).
- **Rhythm**: scoop in a steady beat (faster than every 0.8 s) and each scoop is worth up to ×3.
- **Beach finds** wash up every minute or so; tap one within 12 seconds: 🐚 a glinting shell (a minute of counting), 📜 a scroll from Alexandria (insight), 🦀 a crab with an amphora (helpers ×5 for 20 s) or ⚡ Eureka (everything ×3 for 15 s).
- **Archimedes asks**: after every sphere, and every four minutes, a riddle with three answers (sphere volumes, powers of ten, π, Aristarchus...). Right answers pay insight and build a streak; each answer explains why.
- The **ladder** under the progress bar shows all eleven spheres growing in size, with the one you are filling as a pie.
- A day turns into a lamp-lit night every five minutes. The sea plays soft waves (Web Audio, no files).
- After the last sphere you can write a new edition: everything restarts with all income ×3 per edition.
- The game saves to `localStorage` and catches up on up to 8 hours away.
- Numbers can be shown as modern names (10^63 is a vigintillion), in Archimedes' own style ("3.5 myriad units of the fourth order"), or as powers of ten.

A first run takes about 40 minutes for a busy clicker and about 70 minutes at one click a second, based on the balance bot.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Rules, numbers and save format. No DOM, so it also runs in Node. |
| `js/story.js` | Letters to Gelon and small beach moments. |
| `js/scene.js` | The animated beach on a canvas. |
| `js/audio.js` | Waves, scoops and lyre plucks made with Web Audio. |
| `js/storage.js` | Save storage (`window.SandStorage` can be replaced for a desktop build). |
| `js/ui.js` | Page rendering and input. |
| `tests/rules.test.js` | Rule and balance tests: `node sandreckoner/tests/rules.test.js` |
| `tools/sim.js` | Balance bot: `node sandreckoner/tools/sim.js [clicksPerSecond]` |
