# Loppislådan

A daily Swedish word puzzle for phones. Sixteen flea-market finds lie on the table; sort them into four crates of four, each with a secret theme. A wrong crate costs one of four coins, and the seller says "nästan!" when only one word is off. The hardest crate (🍒) is usually wordplay like **Jul___**.

- One puzzle a day for everyone, changing at the player's local midnight. Day 1 is 17 Dec 2026; Christmas Eve and New Year's Eve have themed puzzles. 31 puzzles, then they start over.
- Streak 🔥 = days solved in a row (a loss or a skipped day breaks it), plus played, solved %, best streak and mistakes per win. Saved in localStorage, no server.
- Share button gives a spoiler-free fruit grid (🍊 🍐 🫐 🍒, one row per try) via the phone's share sheet, or copies it.

Add puzzles at the end of `js/puzzles.js` ("Theme|WORD,WORD,WORD,WORD", easiest crate first). Rules are in `js/rules.js` (no DOM). Tests: `node loppis/tests/rules.test.js`.
