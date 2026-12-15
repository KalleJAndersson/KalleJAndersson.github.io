# Lamplight Point

A cozy but tense lighthouse keeper game. English by default, Swedish with the button on the title screen.

Open `index.html` in a browser (it works from `file://` too). There is no build step, no CDN and no external
files: everything is drawn on a canvas and every sound is made with Web Audio, so the folder can be wrapped as it
is with Electron or NW.js for Steam later.

## How to play

Ships cross a stormy sound full of rocks on their way to the harbour. You turn the lighthouse lens.

- **Aim the beam** with the mouse (or A/D, arrow keys, or touch). The lens is heavy and turns at a limited speed.
- A ship **in the light** gets its bearings back (the ring around it) and its lookout spots the rocks nearby.
  It will steer around rocks it has seen.
- A ship **in the dark** slowly loses its bearings. When the ring runs out it is adrift, and the onshore wind pushes it
  towards the reef and the shore.
- A red **!** means a ship is heading for a rock it has not seen. Light it up in time.
- **Focus** (hold the mouse button or Space): a narrower, longer beam that burns lamp oil fast. When the oil runs out the
  lamp only glows dimly.
- **Foghorn** (right-click or F): every ship nearby steadies, even inside a fog bank. Then it needs time to recharge.
- **Survivors**: when a ship is wrecked its crew fires a flare. Hold the light on them before the flare dies so the
  lifeboat can find them (half a ship's worth of score).
- **Lightning** lights the whole sound for a moment, so every ship sees the rocks around it.

Eight nights get stormier: more ships, more rocks, fog banks, two harbours (W/E markers) and stronger wind. Bring home
at least half the ships to pass a night (three stars for all of them). At dawn, spend the harbour's coins in the keeper's
workshop: a bigger oil tank, oiled gears, a polished lens, a brass foghorn and a double wick. After night 8 the winter
storms go on forever.

Progress, language and sound are saved in `localStorage`. **P** pauses, **M** toggles sound.

## Code

- `js/rules.js`: all the rules with no DOM (beam, ships, steering, weather, scoring, upgrades), so Node can run it.
- `js/game.js`: drawing, input, screens and saving.
- `js/audio.js`: rain, sea and wind beds, foghorn, harbour bell, thunder, wreck and rescue sounds, a music-box dawn tune.
- `tests/rules.test.js`: `node lighthouse/tests/rules.test.js`
- `tools/sim.js`: balance bot, `node lighthouse/tools/sim.js`. It plays every night as an idle keeper, a mechanical
  sweeper, a casual keeper and a good keeper, then runs a full campaign with upgrades.

Placeholder art: everything is drawn with simple canvas shapes.
