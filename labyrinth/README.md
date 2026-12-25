# The Labyrinth of Daedalus

A cozy sliding-stone puzzle for phones. Old Daedalus comes home to Crete. The labyrinth he built has crumbled, and at its heart lives Asterion, the gentle, lonely bull-headed boy. Slide the old stones so Ariadne's red thread can reach him, and every room you open brings olives that bring the island back to life.

Play it at `/labyrinth/` on the site, or open `index.html` locally (no build step, no network needed). Made for portrait phones and one thumb; it also works with a mouse and arrow keys.

## How it plays

- **Tap a stone** in line with an empty space and it slides in, pushing the stones between along with it. Swiping works too.
- Join the corridors from **Ariadne** (at the door) to **Asterion** (at the heart gate). Lamplight flows along every corridor joined to the door, and the red thread shows how far you have come.
- ⭐ reach Asterion, ⭐ light every lamp, ⭐ do it within par. A **golden thread** 🧵 if you match Daedalus' own count (the true fewest moves).
- **Bronze-bolted stones** never move (from The Bronze Halls). **Two empty spaces** from The Moon Wing. In The Heart the thread must also pass the **honey cake** stone.
- **Hints:** a 🧶 thread spool shows the next move. Start with 3, one grows back every 4 hours (2 with Ariadne's loom), or trade 40 olives.
- 42 story rooms in 7 wings, a **room of the day** (same for everyone, streak bonus, 14 keepsakes for Daedalus' notebook) and endless **night rooms** after the third wing.

## Crete

- Olives come from new stars, the room of the day and night rooms.
- Spend them on **olive trees** (up to 12) and 12 buildings: well, Daedalus' workshop, goat pen, Ariadne's loom, olive press, beehives, harbour, vineyard, feather loft, lamp tower, theatre and, after the last room, Asterion's garden. Each one appears on the island.
- The grove fills a basket while you are away (up to 12 hours). The harbour boat brings a crate every 3 hours. The owl of Athena drops by every few minutes with a small gift.
- The sky follows your own clock: crickets and fireflies at night.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Puzzle rules, generator, breadth-first solver, stars, island economy and save format. No DOM, so it runs in Node. |
| `js/levels.js` | The 42 story rooms with their optimal solutions. Generated, do not edit by hand. |
| `tools/build-levels.js` | `node labyrinth/tools/build-levels.js` adds the rooms that `levels.js` does not have yet, `--all` builds every room again (about 10 minutes). It tries seeds until each room's fewest moves hits the wanted difficulty. |
| `js/board.js` | Draws a room on a canvas and turns taps and swipes into moves. |
| `js/island.js` | Draws Crete. |
| `js/story.js` | The legend, notebook pages, keepsakes and Asterion's lines. |
| `js/audio.js` | All sound with Web Audio: a Karplus-Strong lyre, stone scraping, crickets and the sea. |
| `js/storage.js` | Save storage. Replace `window.LabyrinthStorage` to save to a file in a desktop build. |
| `tests/rules.test.js` | `node labyrinth/tests/rules.test.js`: every room starts unsolved, its saved solution lights every lamp in exactly the optimal number of moves (re-checked by search for the first 18), a year of daily rooms and 12 night rooms are solvable, plus stars, streaks, grove and saves. |

## Wrapping for Steam later

Plain HTML, CSS and JavaScript with relative paths and no CDN, so the folder can be dropped into Electron or NW.js as-is.
