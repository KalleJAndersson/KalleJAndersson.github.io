# Tiny Truss Co.

*Bridges for ants. Built to ant code.*

The colony has found sugar on the other side of a gap. Build a bridge from twigs, pine needles and spider silk,
press **Go!**, and watch the ants march across, or parachute into the puddle on little leaves when it snaps.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN and no image or sound files:
the scenes are drawn on a canvas and every sound is made with Web Audio, so the folder can be wrapped as it is with
Electron or NW.js for Steam later. Art is placeholder.

## How to play

- **Drag** from a red pin or a joint to place a beam. Points snap to a 20 px grid.
- **Twig** (1): the only thing ants can walk on. Strong both ways, max 100 px.
- **Pine needle** (2): light, cheap bracing. Ants can't walk on it. Max 120 px.
- **Spider silk** (3): very strong when pulled and does nothing when pushed. Max 220 px, from level 5.
- **Erase** (E, or right-click a beam), **Undo** (Ctrl+Z or U), **Clear**.
- **Go!** (Space) runs the colony. Beams turn orange and red as they get close to breaking.
  **Faster** (F) speeds it up, **Edit** goes back to building. **M** mutes.

Beams are pin-jointed, so a bridge only stands if it is made of triangles (or hangs from silk). Ants slip on
slopes steeper than 55 degrees and walk off the end of a road that goes nowhere.

Each job has a crumb budget and a number of travellers who must arrive (plus the beetle, when there is one).
Stars: 1 for passing, 1 for getting everyone home, 1 for spending par or less. Your stars and the bridge you built
for each job are saved in `localStorage`.

## Jobs

1. The Crack 2. Puddle Jump 3. The Gutter 4. Pebble Stop 5. Silk Road 6. Crumb Delivery (ants carrying crumbs weigh
2.2x) 7. Uphill Picnic 8. The Beetle (weighs 5 ants) 9. Downspout Drop 10. The Patio Canyon.

## Files

- `js/rules.js`: materials, levels, building rules and the physics (XPBD with 24 substeps per frame, which gives
  each beam a real force to compare with its strength). No DOM, so Node runs it.
- `js/game.js`: drawing, screens and input. `js/audio.js`: all sounds.
- `tools/solutions.js`: a reference bridge for every job. `node antbridge/tools/sim.js` runs them all and prints
  cost and how close each comes to breaking (peak stress), which is how the budgets and pars were set.
- `tests/rules.test.js`: `node antbridge/tests/rules.test.js` (no dependencies). Checks that every job is
  solvable within par, that naive bridges collapse, the placement rules, saving, and that the simulation is
  deterministic.

## On a phone

Hold the phone sideways (a card asks you to turn it, with a fullscreen button on Android).
`js/phone.js` marks touch phones, and the phone CSS makes the bars, buttons and cards
bigger. With a finger the grab radius for pins and joints is twice as big, a tap on a beam
in Erase mode has more slack, and while you drag a beam a round magnifier in the top
corner (away from your finger) shows exactly where its end will land.
