# Game Planner

Live at https://peasant-s-bargain.github.io/vp-planner/ (main copy) and
https://kallejandersson.github.io/planner/ (this copy).

Rank, prioritise, rate, categorise and comment on Kalle's games together.
This folder is only the page. The data (`data/planner.json`) lives in the private
repo `Peasant-s-Bargain/vp`, and everyone saves with their own fine-grained GitHub
token limited to that repo, so only people with write access to `vp` can read or
change it. `data/seed.json` holds the public game list, used for guest mode and
until the data file exists.

The source is kept in `Peasant-s-Bargain/vp` (see `PLANNER.md` there); this is a copy.
Tests: `node tests/store.test.js`

## Game pictures

`thumbs/<folder>.jpg` is a screenshot of each game folder in this site. The
workflow `.github/workflows/planner-thumbnails.yml` adds one for every new game
folder after a push to main (run it by hand with "redo all" to retake them all).
Locally: `node planner/tools/thumbs.js` (needs Playwright). Non-game folders are
listed in `thumbs/skip.txt`.

## Guests

Visitors without a token see the games from `data/seed.json` in read-only guest
mode and can play them. Keep `data/seed.json` in sync with `vp/data/planner.json`
(without ratings and comments) when adding a game.

## Trends page (members only)

`trends.html` shows market trends (Steam and mobile, 2021–2026), player personas, which games fit which persona, and a gamification toolbox. Its content is `data/analytics.json` in the private `Peasant-s-Bargain/vp` repository, fetched with the signed-in member's token, so guests only see a sign-in prompt. Edit that file to update the page; `node tests/analytics.test.js` (in vp) checks that every game id in it exists. New games appear in the persona table automatically through their categories; add them to a persona's `picks` for a strong fit.
