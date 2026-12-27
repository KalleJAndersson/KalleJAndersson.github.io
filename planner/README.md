# VB Arcade

Live at https://peasant-s-bargain.github.io/arcade/ (main copy) and
https://kallejandersson.github.io/planner/ (this copy).

Rank, prioritise, rate, categorise and comment on Kalle's games together.
This folder is only the page. The data (`data/planner.json`) lives in the private
repo `Peasant-s-Bargain/vp`, and everyone saves with their own fine-grained GitHub
token limited to that repo, so only people with write access to `vp` can read or
change it. The public game list for guest mode is generated in vp and served by the arcade.

The source is kept in `Peasant-s-Bargain/vp` (see `PLANNER.md` there); this is a copy. Don't change the page here:
the **Copy the arcade** workflow fetches it after every push here and a few times a day, with `settings.js`, `posters.js`, `creatures.js` and
`titles.js` for `shared/` (`planner/tools/copy-arcade.sh`), and overwrites changes made here.
Tests: `node tests/store.test.js`

## Game pictures

`thumbs/<folder>.jpg` is a screenshot of each game folder in this site. The
workflow `.github/workflows/planner-thumbnails.yml` adds one for every new game
folder after a push to main (run it by hand with "redo all" to retake them all).
Locally: `node planner/tools/thumbs.js` (needs Playwright). Non-game folders are
listed in `thumbs/skip.txt`.

## Guests

Visitors without a token see the games in read-only guest mode and can play them.
The list comes from https://peasant-s-bargain.github.io/arcade/data/seed.json, which
is generated from `vp/data/planner.json`, so this folder holds no game data: to add a
game, edit only `data/planner.json` in `Peasant-s-Bargain/vp`.

## Trends page (members only)

`trends.html` shows market trends (Steam and mobile, 2021–2026), player personas, which games fit which persona, and a gamification toolbox. Its content is `data/analytics.json` in the private `Peasant-s-Bargain/vp` repository, fetched with the signed-in member's token, so guests only see a sign-in prompt. Edit that file to update the page; `node tests/analytics.test.js` (in vp) checks that every game id in it exists. New games appear in the persona table automatically through their categories; add them to a persona's `picks` for a strong fit.
