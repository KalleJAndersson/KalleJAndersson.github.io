# Thimble Croft

Cozy pocket life sim for phones, made for five-minute sessions. Picture title (▶ Play / ▶ Day N) and a
picture guided start (`js/guide.js`, shared `../shared/guide.js`, key `croft.guide.v1`). A croft day is about a minute:
dig, plant, water and pick with single taps, then sleep and watch it grow.

- **Garden**: one tap does the right thing (grass → dig, soil → plant the chosen seed, thirsty → water, ripe → pick).
  Only watered crops grow overnight; rain waters everything. Strawberries keep fruiting (the plant stays, ♻ on the seed packet).
  The copper can waters every thirsty plant with one tap.
- **Requests**: four neighbours post requests that pay far more than the stall and give hearts.
- **Decorate**: coins buy decorations that appear around the cottage. Cozy points give more energy each morning.
  Tools and land: boots, copper can, 5×5 and 6×6 garden.
- **Daily letter**: the same letter for everyone each day. Send the basket it asks for to keep your 🔥 streak
  (bonus grows to day 7). Share text included.

Saved on the device (`localStorage` key `thimblecroft-v1`).

Code: `js/rules.js` (no DOM), `js/game.js` (screen, panels, sound).
Tests: `node croft/tests/rules.test.js`. Balance bot: `node croft/tools/sim.js`.
