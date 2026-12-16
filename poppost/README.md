# Pop Post

A casual bubble wrap rhythm game, made for phones (portrait, touch).

Parcels bump along a conveyor belt to a beat. When a bubble on the parcel's
bubble wrap glows, tap it just as its ring closes: popping right on the bump
soaks up the jolt and keeps the fragile thing inside safe. Three misses and
it breaks.

- A day is 5 parcels, about a minute. Get 3 there in one piece to clear it.
  A missed day is simply played again; there is no game over.
- Stars per parcel: 1 for arriving whole, 2 with no misses, 3 with no misses
  and at least 80% perfect pops. Stars become stamps.
- Spend stamps between days on perks (Soft Hands, Double Wrap, Slow Belt,
  Golden Bubbles, Combo Tape, Lucky Sticker), or pop a free sheet in the
  break room.
- 7 days get slowly busier (80 to 114 bpm, half beats, two-bubble bumps),
  then endless mode.

No build step, no CDN, no assets: drawn on a canvas, sounds synthesized with
Web Audio. The audio clock is the game clock, so beat and rings line up.

Rules are in `js/rules.js` (no DOM). Tests: `node poppost/tests/rules.test.js`.
