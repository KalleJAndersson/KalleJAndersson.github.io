# Squeaky Peek

A cozy window-cleaning guessing game, made for phones first (portrait, touch).
Swipe a squeegee over a grimy window to peek at who lives inside, then pick
them from three neighbours who look almost the same.

Open `index.html` in a browser (works from `file://` too). Plain JS and canvas,
no build step, no CDN, no image or sound files: the art is drawn in code and the
sounds are synthesized.

## How it plays

- **Swipe** on the glass to wipe. You get a few swipes per window (the sponges under
  the glass), and each swipe runs dry after a while, so you can't just scrub the lot.
- Three cards show who could live here. The real resident differs from each decoy in
  one or two things: hat, hair, glasses, mouth, shirt, pet on the sill or the thing on
  the wall. Each of those sits in its own part of the window, so wipe where it matters.
- **Tap** a card to guess. Right = 100 points + 40 per spare swipe + 5 per second left,
  and coins. Wait too long and the resident waves hello for no points.
- Fog comes off in one swipe, brown mud needs two (or Lemon soap).
- 8 streets, each a little quicker and muddier (two are night shifts), then
  Endless Avenue. Stars per street: half right, all right, all right with 3 swipes
  or fewer on average.
- Between streets the bucket shop sells a wider blade, lemon soap, spare sponges,
  bigger buckets (longer swipes), sleepy mornings (more time) and a nosy neighbour
  (one hint per window).

## Files

- `js/rules.js` — all rules, no DOM (global `SP`, or `require` in Node)
- `js/draw.js` — draws a resident and their room on a canvas
- `js/audio.js` — Web Audio squeaks, splashes and dings
- `js/game.js` — screens, touch input and rendering
- `tests/rules.test.js` — `node squeakypeek/tests/rules.test.js`; includes a bot that
  wipes only the telling spots and must solve every window on every street within the swipes
