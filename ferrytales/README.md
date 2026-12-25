# Ferry Tales

A cozy river-crossing puzzle for phones. Ferry a wolf, a goat and a cabbage across the river, and then foxes and hens, Grandpa and the twins, a lonely puppy and five families of very shy chicks. Every crossing can be rowed back, so you can never get stuck, only take the long way round.

Play it at `/ferrytales/` on the site, or open `index.html` locally (no build step, no network needed). Made for portrait phones and one thumb; it also works with a mouse (Space rows, Z undoes, 1-9 taps passengers).

## How it plays

- Tap passengers on the boat's bank to put them in the boat, tap them again to let them off, then tap **Row**.
- The boat has a number of seats, sometimes a weight limit, and someone aboard must be able to row (the 🛶 badge).
- When the boat lands, both banks are checked. If a crossing would leave trouble behind or bring it along, the boat stays put, the passengers show what would happen, and the rule chip flashes. No fail state.
- The people in the boat count as standing on the bank they land on, as in the old riddles.
- **Stars:** 1 for getting everyone across, 2 for doing it within par + a little, 3 for par without a hint. **Hint** shows the next good crossing from wherever you are (it runs the solver).

### Rules

| Rule | Meaning | Where |
| --- | --- | --- |
| eats | a and b may not be left together unless a keeper is there (the farmer, Grandpa, Rufus) | Spring, Summer |
| weight | the boat carries at most N weights; grown-ups and wolves weigh 2 | Summer, Winter |
| lonely | the puppy may not be left alone on a bank | Summer, Winter |
| outnumber | a bank with hens may never have more foxes than hens (the "missionaries and cannibals" puzzle) | Autumn |
| shy | a chick may not be with another mother unless its own mother is there (the "jealous husbands" riddle) | Winter |

## Why come back

- **36 puzzles in six chapters** (6 each): four seasons, The Night Ferry and The Great Flood. Chapters open with stars (12, 26, 40, 52, 66), so some three-star runs are needed.
- **Today's crossing:** a new puzzle every day, the same for everyone (seeded by the date, always checked solvable, 5-13 crossings). A streak of days in a row pays more gifts.
- **The riverside village:** passengers pay in gifts (3 per new star, 6-16 for the daily). Build 12 things along the banks: lantern, willow, flower boxes, fisher's hut, ducks, bakery, sail, water mill, tea house, market, bell tower and finally a stone bridge. Four of them leave gifts while you are away (collect in the Village tab).
- **Journal:** every passenger you meet gets a card.
- The scene follows your real clock (dawn, day, dusk, night with lanterns and fireflies) and the season of the chapter (the daily puzzle uses the real month).

## Files

| File | What it holds |
| --- | --- |
| `js/engine.js` | Passengers, the crossing rules, breadth-first solver, stars. No DOM. |
| `js/levels.js` | The 36 puzzles and six chapters. |
| `js/rules.js` | Save, gifts, village, chapter gates, daily puzzle generator and streaks. No DOM. |
| `js/story.js` | Welcome story, rule sentences, refusal lines, journal lines, chatter. |
| `js/scene.js` | Canvas riverside: seasons, time of day, buildings, particles. |
| `js/audio.js` | All sound with Web Audio: lapping water, birds and crickets, wooden knocks, oars, jetty bell, music box. |
| `js/ui.js` | Pages, touch, the boat and passenger animation. |
| `js/storage.js` | Save slot (localStorage; swap for a file in a desktop build). |

## Tests

```
node ferrytales/tests/rules.test.js
```

The tests check that every level is solvable in exactly its par (the solver finds nothing shorter), that you can never get stuck, each rule type, stars, chapter gates, village timers, a full year of daily puzzles and streaks.
