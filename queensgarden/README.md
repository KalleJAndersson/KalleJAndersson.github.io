# The Queen's Garden

A cozy logic puzzle for phones, built on the Eight Queens puzzle (Max Bezzel, 1848: place eight queens on a chessboard so no two can take each other; there are 92 answers, 12 if turns and mirror images count as one). Here the queens are fountains, and no fountain may stand in another one's spray.

Play it at `/queensgarden/` on the site, or open `index.html` locally (no build step, no network needed). Made for portrait phones and one thumb; it also works on a desktop.

## Start, legend and guide

- **Start screen**: crown, a little 5×5 lawn that plays itself (fountains, one splash, then the bloom), four picture tiles (Tap › Spray › No splash › Bloom!) and a glowing ▶. Garden, Legend, Daily and Book sit under it. 👑 in the header comes back here.
- **The legend** (📜 tab, `js/legend.js`): a six-page picture book on a timeline: 1848 Bezzel's question, how far a queen reaches, 1850 Nauck's 92 answers (Gauss wrote letters about it), the 12 truly different ones, 1972 Dijkstra and backtracking (a 6×6 film), and today: the queens become fountains. Swipe or use ‹ ›.
- **Guide** (`js/guide.js`, shared `../shared/guide.js`): on the first bed a hand points at a square, explains the spray, then follows the glow until the bed blooms. "Show me again" in the garden footer.
- **Building the garden**: tap a shop row to see where it goes; buying it leans the view in, dust puffs, it grows out of the ground and sparkles burst. New flowers sprout one by one when you come back from a solved bed.

## How it plays

- **Tap** a square to place a fountain, tap again to take it away. **Drag** to lay pebbles on squares you have ruled out (start on a pebble to clear them). **Long-press** lays one pebble. The tool button switches taps to pebbles.
- **The Fountain Court** (10 beds): the real puzzle on 4×4 to 8×8 lawns. Some have mossy old fountains that pin down a single answer.
- **The Rose Beds** (12 beds): one fountain per row, column and coloured bed, and no two may touch, even at a corner. Every bed has exactly one answer.
- **The Yew Hedges** (10 beds): hedges stop the spray, so more fountains fit than rows. Fill the garden as full as it can be (one answer each).
- **Hints** from Agnes the head gardener point out a fountain that has to go, or place one, preferring a row with only one dry square left. No hints = 3 stars.
- **Seeds**: 2 for each new bloom plus 1 per star. Spend them in the garden shop: bench, sleepy cat, rose arch, lanterns, birdbath, beehives, hedgehog, swans, peacock topiary, gazebo, sundial, orangery, hedge maze and the Grand Fountain. Each one shows up in the garden, and every solved bed adds flowers.

## Reasons to come back

- **Daily bed**: a new rose bed every day (bigger at weekends), the same for everyone. Streaks pay more seeds (5, rising to 10).
- **Book of 92**: draw every answer to the Queen's own 8×8 lawn. Answers are grouped on 12 pages by symmetry; a full page pays a bonus.
- **Morning dew** gives seeds on the first visit each day, the **beehives** make honey (seeds) while you're away, and the **robin** drops by with a seed when you tap it.
- The sky follows your own clock: sunrise, lanterns at dusk, fireflies and a hedgehog at night.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Rules, the solver, puzzle generators, the daily bed, the Book of 92, rewards and the save format. No DOM, so it runs in Node. |
| `js/levels.js` | The 48 levels (add new ones only at the end of a chapter), written by `tools/make-levels.js`. |
| `js/story.js` | The legend and Agnes's lines. |
| `js/garden.js` | The garden scene on the home screen, with the build moment and sprouting flowers. |
| `js/legend.js` | The legend picture book. |
| `js/guide.js` | The picture guide on the first bed. |
| `js/board.js` | The puzzle board and touch input. |
| `js/audio.js` | All sound, synthesized with Web Audio (no sound files). |
| `js/storage.js` | Save storage (`localStorage`). |
| `js/ui.js` | Screens and the game loop. |
| `tests/rules.test.js` | `node queensgarden/tests/rules.test.js`: the solver against brute force and the known answer counts, every level solvable with one answer, hints finish every level, a year of daily beds, rewards and saves. |
| `tools/make-levels.js` | `node queensgarden/tools/make-levels.js` regenerates `js/levels.js`. |
