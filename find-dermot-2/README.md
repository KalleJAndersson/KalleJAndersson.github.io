# Find Dermot 2: Star Spotting

Sequel to [Find Dermot](../find-dermot/). Every level hides a different (made-up) celebrity
in a busy scene where they are up to something silly. Spot them, snap the photo and make the
front page of *The Daily Kettle*.

- 8 stars, each with 4 tell-tale features and one giveaway item (the evidence).
  Superfans copy 2-3 of the features, but never the item. The crowd shares at most one.
- Mischief around each star (escaped penguins, floating music notes, bitten cakes, poodle paw
  prints, rolling tins, floating ice creams, sledge tracks, rabbits) points the way.
- Level 9, The Glitter Awards: all 8 stars at once.
- Dermot from the first game hides in every scene for a +150 bonus.
- Daily star (shared `../shared/daily.js`): same star and scene seed for everyone, streak with a grace day.
- 11 badges, share button, friend leaderboard (`../shared/leaderboard.js`, reads `findDermot2.v1`).
- Phones get a tall scene (1000x1500), wide screens a wide one (1600x1000), same area.

All stars are invented: original names, original looks, harmless mischief.

Files: `js/rules.js` (no DOM: stars, levels, scene generation, scoring, badges),
`js/draw.js` (everything drawn in code), `js/main.js` (screens, camera, input).

Tests: `node find-dermot-2/tests/rules.test.js`
