# Memory Heist

A stealth game about memory. The lights stay on for a few seconds so you can see the vault:
guards and their patrol routes, laser beams blinking on and off, sweeping cameras, and which
pedestal holds the real loot. Then the lights go out and you sneak in from memory.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN, no image or
sound files: the art is drawn in code and the sounds are synthesized, so the folder can be
wrapped as-is with Electron or NW.js for Steam later.

## How it plays

- **Peek.** 3 to 5 seconds with the lights on. The world keeps moving, and the lights go out
  in the middle of it, so whatever you saw last is what happens next.
- **Sneak.** In the dark you see only the walls, the pedestals (all alike), the exit and the
  glint of gems. Guards are invisible, but you hear their footsteps (panned left/right) and
  see a faint ripple where they step when they are close.
- **Run** (hold Shift, or the Run toggle on touch) is faster, but guards within 6 tiles hear it,
  stop and turn toward you for 2.5 seconds.
- **Flashbulb** (F or Space): lights the vault for 1 second. 2 per vault, -200 points each.
- **Decoy pedestals** are pressure plates. Pick the wrong one and the alarm goes.
- Grab the loot and get back to the green exit.

Score = 1000 loot + 150 per gem + time bonus (20 per second under par) - 200 per flashbulb
- 250 each time you were spotted. 3 stars = no flashbulbs, never spotted, all gems.
Progress and best scores are saved in `localStorage`.

## How it differs from Mazejogger

Mazejogger is a static maze you memorize as a route and then plan move by move. Here the
layout is simple but the vault is *alive*: you memorize rhythms and timing (patrols, beam
cycles, camera sweeps) and play in real time, top-down, in the dark.

## Files

- `js/rules.js` all rules, no DOM (global `MH`). Includes a solver that finds the fastest silent route.
- `js/levels.js` the 8 vaults as ASCII maps plus guard, laser and camera definitions.
- `js/game.js` drawing, input and screens. `js/audio.js` synthesized sounds.
- `tests/rules.test.js` run with `node memoryheist/tests/rules.test.js`. Checks that every vault
  can be beaten silently, and that walking the plain shortest route straight away gets you caught.
- `tools/check.js` per-vault report (solver time, par, whether the naive route fails).
