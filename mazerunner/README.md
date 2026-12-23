# Mind the Maze

(Called Mazejogger until Dec 2026. The folder stays `/mazerunner/` so links and saves keep working.)

Look at a maze from above, memorize the way out, plan your runner's moves from memory,
then watch the run in first person. One wrong move and something scary is waiting.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN,
no image or sound files: the art is drawn in code and the sounds are synthesized,
so the folder can be wrapped as-is with Electron or NW.js for Steam later.

## How it plays

1. **Look.** The maze is shown from a helicopter view. The runner starts at the bottom, facing up.
2. **Remember.** Hide the maze (Enter) as soon as you know the way. The memory bonus shrinks
   the longer you look, and the maze hides itself when the level's time runs out.
3. **Plan.** From memory, enter one move per **junction** (a spot with more than one way on) and one per **obstacle**, in order.
   Left and right are from the runner's point of view. Corners with only one way on turn by themselves.
   Level 1 teaches this with two pictures (`turnRule` in `js/game.js`) and a yellow "?" on every junction of the map.
   "Peek again" shows the maze once more, but the clock keeps counting.
4. **Run.** The plan plays out in first person. A wrong turn, a wrong move at an obstacle, or a plan
   that ends too early, and the level's monster jumps out. You lose a life and may fix the plan.

Score per level = 100 × moves × level, plus a memory bonus of up to 3× that, plus 50% if flawless.
You have 3 lives for the whole run.

40 levels in 10 themed worlds of 4 mazes each (`WORLDS` and `SIZES` in `js/rules.js`):

| Levels | World (monster) | New |
|---|---|---|
| 1-4 | Hedge Garden (Scarecrow) | left / right, straight on from level 3 |
| 5-8 | Old Crypt (Skeleton) | pit → **jump** |
| 9-12 | Overgrown Temple (Snapvine) | low vines → **duck** |
| 13-16 | Sunken Ship (Kraken) | crates → **climb** |
| 17-20 | Clockwork Tower (Tin Warden) | pendulum → **wait** |
| 21-24 | Ice Cavern (Yeti) | everything mixed |
| 25-28 | Haunted Manor (Ghost) | everything mixed |
| 29-32 | Desert Tomb (Mummy) | mostly pits |
| 33-36 | Volcano Core (Fire Demon) | everything, bigger |
| 37-40 | Midnight Carnival (Grinning Clown) | everything, the biggest named mazes |
| 41+ | endless, rotating themes (also Sewer Tunnels and The Abyss) | keeps growing |

The first five worlds each bring one new move and favour its obstacle (`favor`: about 60% of
the extra obstacle slots). Mazes grow wider instead of taller after 10 cells, so the map
stays readable on a phone held sideways.

## On a phone

Played upright, the game uses the whole screen (`html.phone.portrait` in `css/style.css`,
`fit()` in `js/game.js`): mazes are tall instead of wide (`MJ.tallConfig`, same route length),
the moves are big thumb buttons (left, straight, right on top), you can swipe ← ↑ → on the hidden
maze to plan turns, and Android phones buzz on moves and on the scare. Held sideways, the stage
grows wider so the map and the run fill the screen.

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
