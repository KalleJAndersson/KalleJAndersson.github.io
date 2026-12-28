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

## Easy start

The title card shows the game in three little pictures (drag a twig, press Go!, ants get the sugar). A new
player's **Play** goes straight to job 1, where a hand drags along a dotted twig from pin to pin, and Go! pulses
when the bridge is done. Jobs 1-3 show a dotted **blueprint** (`TT.BLUEPRINTS` in `rules.js`) until you have
passed them once: the next beam to build glows, the hand shows the drag, and starting a drag on it picks the right
material for you. Every job's intro card has a picture row (travellers, materials, crumbs for the third star).

## Challenge a friend

After any passed job, **📨 Challenge a friend** shares a short result (stars, crumbs, 🐜 home / 🪂 parachuted)
with a link like `antbridge/#c=gutter.62`. Opening it goes straight to that job (even if it is still locked) with
a "🏆 Beat 62 crumbs" tag; passing it for fewer crumbs wins, and the job board counts challenges won. No server:
everything is in the link (`TT.parseChallenge`, `TT.challengeVerdict`, `TT.shareText`).

## Jobs

1. The Crack 2. Puddle Jump 3. The Gutter 4. Pebble Stop 5. Silk Road 6. Crumb Delivery (ants carrying crumbs weigh
2.2x) 7. Uphill Picnic 8. The Beetle (weighs 5 ants) 9. Downspout Drop 10. The Patio Canyon.
11. The Beetle Parade 12. One Hook 13. Up the Watering Can 14. No Silk Today 15. Two Pebbles 16. The Garden Gorge
17. Down the Garden Path 18. Over the Stone 19. Mind Your Head 20. The Swing
21. Lonely Pebble 22. Beetle Rush Hour 23. The Long Way Up 24. Royal Wedding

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

Play upright or sideways; the phone can be turned in the middle of a job.

- **Upright** (`html.upright`, any window taller than it is wide): the stage fills the screen and the picture zooms
  in on the job's gap (`fitView` in `js/game.js`), with more sky above and more ground below. The nest and the sugar
  move in to the edge of the picture (`ends`). The look is in `css/upright.css`.
- **Sideways**: the whole 960x600 world, with bigger bars, buttons and cards (`.phone.landscape`).

Two fingers zoom in and move the picture while building. With a finger the grab radius for pins and joints is
bigger, a tap on a beam in Erase mode has more slack, and while you drag a beam a round magnifier in the top
corner (away from your finger) shows exactly where its end will land. `js/phone.js` marks touch phones.
