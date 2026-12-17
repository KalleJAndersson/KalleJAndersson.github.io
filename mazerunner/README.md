# Mazejogger

Look at a maze from above, memorize the way out, plan your runner's moves from memory,
then watch the run in first person. One wrong move and something scary is waiting.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN,
no image or sound files: the art is drawn in code and the sounds are synthesized,
so the folder can be wrapped as-is with Electron or NW.js for Steam later.

## How it plays

1. **Look.** The maze is shown from a helicopter view. The runner starts at the bottom, facing up.
2. **Remember.** Hide the maze (Enter) as soon as you know the way. The memory bonus shrinks
   the longer you look, and the maze hides itself when the level's time runs out.
3. **Plan.** From memory, enter one move per **junction** and one per **obstacle**, in order.
   Left and right are from the runner's point of view. Corners with only one way on turn by themselves.
   "Peek again" shows the maze once more, but the clock keeps counting.
4. **Run.** The plan plays out in first person. A wrong turn, a wrong move at an obstacle, or a plan
   that ends too early, and the level's monster jumps out. You lose a life and may fix the plan.

Score per level = 100 × moves × level, plus a memory bonus of up to 3× that, plus 50% if flawless.
You have 3 lives for the whole run.

| Level | Theme | New |
|---|---|---|
| 1-2 | Hedge Garden (Scarecrow) | left / right only |
| 3 | Old Crypt (Skeleton) | straight on |
| 4 | Old Crypt | pit → **jump** |
| 5 | Sewer Tunnels (Sewer Rat) | low beam → **duck** |
| 6 | Ice Cavern (Yeti) | barricade → **climb** |
| 7 | Haunted Manor (Ghost) | swinging blade → **wait** |
| 8 | Volcano Core (Fire Demon) | everything, bigger |
| 9-10 | The Abyss (Many-Eyed) | everything, biggest |
| 11-12 | Desert Tomb (Mummy) | mostly pits, wider mazes |
| 13-14 | Overgrown Temple (Snapvine) | mostly low vines (duck) |
| 15-16 | Sunken Ship (Kraken) | mostly crates (climb) |
| 17-18 | Clockwork Tower (Tin Warden) | mostly pendulums (wait) |
| 19-20 | Midnight Carnival (Grinning Clown) | everything, the biggest named mazes |
| 21+ | endless, rotating themes | keeps growing |

From level 11 the mazes grow wider instead of taller (at most 10 cells high), so the map
stays readable on a phone held sideways. A theme's `favor` obstacle fills about 60% of the
extra obstacle slots.

Keys: ← → ↑ turns, Space jump, ↓ duck, C climb, W wait, Backspace undo, Enter go, P peek, M mute.

## Party relay

Co-op mode for 2 to 6 players on one device (title screen, "🎉 Party relay").
The team looks at the maze together, then the route's moves are split into legs, one per
runner (`MJ.relayLegs`), and each runner plans their own leg in turn ("Pass to ..."). The run
plays as a relay with a baton handoff after each runner's last move. The team shares the lives;
a failed run shows whose leg it was. The first leg rotates each maze. Team best is saved apart
from the solo best (which feeds the friend leaderboard).

## Files

- `js/rules.js`: maze generation, levels, themes, the run simulation and scoring. No DOM.
- `js/render.js`: top-down map, first-person raycaster, obstacles and monster faces (placeholder art).
- `js/game.js`: screens, phases, input, run animation and the jump scare.
- `js/audio.js`: WebAudio sound effects.
- `tests/rules.test.js`: `node mazerunner/tests/rules.test.js`
