# Game Planner

Live at https://kallejandersson.github.io/planner/

Rank, prioritise, rate, categorise and comment on Kalle's games together.
This folder is only the page. The data (`data/planner.json`) lives in the private
repo `KalleJAndersson/vp`, and everyone saves with their own GitHub token, so only
collaborators on `vp` can read or change it. `data/seed.json` holds the nine
starting games, used until the data file exists.

The source is kept in `KalleJAndersson/vp` (see `PLANNER.md` there); this is a copy.
Tests: `node tests/store.test.js`
