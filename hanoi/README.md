# Sixty-Four Golden Discs

A cozy idle game about the Tower of Hanoi legend. In a great temple, monks move 64 golden discs between three diamond needles, one at a time, never a bigger disc on a smaller one. The shortest solution takes 2^64 − 1 = 18,446,744,073,709,551,615 moves. When the last disc settles, the old world ends and a new one begins.

Play it at `/hanoi/` on the site, or open `index.html` locally (no build step, no network needed).

## How it plays

- **Move a disc** by hand (button, a click on the scene, or Space). Every move earns one **merit**.
- Spend merit on **helpers**: novices, monks, elders, temple elephants, bell choirs, monasteries, and on up to the Hands of Brahma. Ten, 25, 50, 100… of one kind work twice as fast together.
- Disc *k* moves for the first time after 2^(k−1) moves. Each new disc rings its own bell (lower for bigger discs) and drops a **golden leaf**.
- Spend leaves on the **temple grounds**: tea house, lantern path, koi pond, rock garden, great bell, hot spring, prayer flags, library, plum orchard, pagoda and moon gate. Each one shows up in the scene.
- Every disc that has moved adds a little wonder (everything ×1.06 per disc, ×1.09 with prayer flags).
- **Pet the temple cat** when it wakes up: everyone works twice as fast for 30 s.
- **Greet pilgrims** when they arrive with a lantern: they leave a minute of moves, sometimes a golden leaf.
- After the last move, begin a new world with every helper twice as fast.
- The game saves to `localStorage` and catches up on up to 8 hours away.

The tower on screen is the real position of the shortest solution after your move count. Discs that would move faster than the eye can follow are shown at a calm pace instead, while the slow big discs stay exactly where the true count puts them.

A first tower takes about 75 minutes with a scripted test player (about 85 minutes fully idle); the second world about 40.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Rules, numbers, the closed-form disc positions and the save format. No DOM, so it runs in Node. |
| `js/story.js` | The legend, disc lines, monk chatter and ending. |
| `js/scene.js` | The canvas temple scene and tower. |
| `js/audio.js` | All sound, synthesized with Web Audio (no sound files). |
| `js/storage.js` | Save storage. Replace `window.HanoiStorage` to save to a file in a desktop build. |
| `js/ui.js` | Page rendering and input. |
| `tests/rules.test.js` | `node hanoi/tests/rules.test.js` checks the disc rule against a recursive solver and the balance. |
| `tools/sim.js` | `node hanoi/tools/sim.js [tapsPerSecond] [maxHours] [world]` prints the balance bot's pace. |

## Wrapping for Steam later

Plain HTML, CSS and JavaScript with relative paths and no CDN, so the folder can be dropped into Electron or NW.js as-is.
