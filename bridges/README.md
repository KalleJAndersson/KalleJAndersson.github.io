# The Lamplighter of Königsberg

A cozy logic puzzle for phones about Euler's real riddle of the Seven Bridges of Königsberg (1736). You are the town's lamplighter. Each evening you walk across the bridges, and every bridge you cross lights its lantern. Light every bridge exactly once.

Play it at `/bridges/` on the site, or open `index.html` locally (no build step, no network needed). Made for portrait phones and one thumb; it works with a mouse too.

## How it plays

- **Tap a piece of land** to begin, then **tap a bridge** (or the land across it) to walk over and light it. Undo and restart are always free.
- **26 hand-made towns in 5 districts**, each adding one idea:
  - *Altstadt*: plain walks, and why where you start matters.
  - *Kneiphof*: walks that must end back at the inn. Then the real Königsberg, which can't be done: the right answer is to **write to Euler** that it's impossible. His reply teaches the rule (count the bridges on each land: zero or two odd counts, or no walk), and you get **Euler's count** as a tool.
  - *Builders' Quarter*: choose where new bridges go, or which ones close for repairs, so that a walk exists.
  - *The Canals*: ferries (optional, once each) and one-way bridges over the locks, plus a town where only the arrows make it impossible.
  - *Winter Market*: big towns that mix everything.
- **Three lanterns per town**: finish it, no hints, and a clean walk with no undo, restart or wrong letter.
- **The town you come home to**: Königsberg's seven bridges light up as you progress. Strollers enjoy the lit bridges and leave thaler, even while you are away (up to 12 hours). Spend them on 15 things for the town: pretzel bakery, chestnut cart, skating on the Pregel, market stalls, carol singers, a great fir tree, fireworks, a bridge cat to pet, and more.
- **Tonight's walk**: a new town every day, the same for everyone, with a streak bonus.
- **Evening strolls**: endless small random towns.
- **Guided start** (20 Dec): a new player goes from the welcome letter straight into the first town, where a picture guide (`js/guide.js`, on the shared `../shared/guide.js`) points a hand at a land, then at a glowing bridge, then at the Graph button.
- **Euler's view** (📐 Graph): the town turns into a graph on grid paper. Lands become lettered vertices (A, B, C... as Euler named them) coloured by odd or even degree, bridges become edges (lit ones gold, the ones you can take next blue, ferries dashed, one-way bridges with arrows), with V, E, the odd-vertex count and what it means. Under the board your walk is written in Euler's own notation (like ABDC), and the finish card names it a circuit or an open trail.
- **Letters from Mr Euler** arrive as you go and explain the maths in plain words.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Walk rules, the solver, hints, random towns, stars, the town economy and saving. No DOM, so it runs in Node. |
| `js/levels.js` | The 36 towns, the districts, Euler's letters and the town decorations. |
| `js/render.js` | Canvas drawing of a town: water, banks, islands, bridges, lanterns, the lamplighter, snow. |
| `js/town.js` | The home screen town with its decorations and strollers. |
| `js/audio.js` | All sound, synthesized with Web Audio (no sound files). |
| `js/storage.js` | Save storage. Replace `window.BridgesStorage` to save to a file in a desktop build. |
| `js/ui.js` | Screens and input. |
| `tests/rules.test.js` | `node bridges/tests/rules.test.js` |

The tests check that every town is possible or impossible exactly as designed (with the solver and with a separate brute force), that every solution replays as a real walk, that following hints always finishes, that build and close towns have wrong plans as well as right ones, that 400 days of daily towns and 300 strolls are all walkable, and the streak, rewards and saving.

## Wrapping for Steam later

Plain HTML, CSS and JavaScript with relative paths and no CDN, so the folder can be dropped into Electron or NW.js as-is.
