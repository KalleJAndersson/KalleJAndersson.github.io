# Flea Market Crates

A word puzzle for phones (called Loppislådan, and in Swedish, until 24 Dec 2026). Sixteen flea market finds lie on the table; sort them into four crates of four, each with a secret theme. A wrong crate costs a coin, and the seller says "Almost!" when only one word is off. The hardest crate (🍒) is usually wordplay like **Snow___**.

- **Levels:** 30, played as often as you like, plus expert levels X1 to X6 with two coins instead of four, open from 63 stars. No mistakes gives 3 stars, one mistake 2, more 1. The leaderboard goes by stars, then the lowest total of best times. A lost level does not show the answers.
- **Today's crates:** one puzzle a day for everyone, changing at the player's local midnight. Day 1 is 17 Dec 2026; Christmas Eve and New Year's Eve have themed puzzles. 31 puzzles, then they start over. Own board for the fastest today.
- Streak 🔥 = days solved in a row (one missed day a week is forgiven), plus played, solved %, best streak and mistakes per win. The share button gives a spoiler-free fruit grid.
- Everything is saved in localStorage `loppis.v1`.

Puzzles are in `js/puzzles.js`: read the comment on top before adding any. Rules are in `js/rules.js` (no DOM), the level grid in `js/shell.js`. Tests: `node loppis/tests/rules.test.js`.
