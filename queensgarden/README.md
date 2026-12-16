# The Queen's Garden

A cozy logic puzzle for phones, built on the Eight Queens puzzle (Max Bezzel, 1848: place eight queens on a chessboard so no two can take each other; there are 92 answers, 12 if turns and mirror images count as one). Here the queens are fountains, and no fountain may stand in another one's spray.

Play it at `/queensgarden/` on the site, or open `index.html` locally (no build step, no network needed). Made for portrait phones and one thumb; it also works on a desktop.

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
| `js/levels.js` | The 32 levels, written by `tools/make-levels.js`. |
| `js/story.js` | The legend and Agnes's lines. |
| `js/garden.js` | The garden scene on the home screen. |
| `js/board.js` | The puzzle board and touch input. |
| `js/audio.js` | All sound, synthesized with Web Audio (no sound files). |
| `js/storage.js` | Save storage (`localStorage`). |
| `js/ui.js` | Screens and the game loop. |
| `tests/rules.test.js` | `node queensgarden/tests/rules.test.js`: the solver against brute force and the known answer counts, every level solvable with one answer, hints finish every level, a year of daily beds, rewards and saves. |
| `tools/make-levels.js` | `node queensgarden/tools/make-levels.js` regenerates `js/levels.js`. |
