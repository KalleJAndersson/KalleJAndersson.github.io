# The Alembic Works 2

A copy of `/alchemist/` with a tab-based layout on phones and narrow screens: a bottom tab bar
(Shelf, Cauldron, Lab books) shows one section at a time instead of one long scroll. The Shelf
tab has a small pot bar with its own Brew button. Desktop is unchanged. Saves separately
(`alembicWorks2.save.v1`).

A puzzle-idle alchemy game. Discover recipes by combining elements in a cauldron, then
hire apprentices to brew the recipes you know into an idle potion factory.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN and no
image files: the cauldron is drawn on a canvas and the icons are emoji (placeholder art),
so the folder can be wrapped as-is with Electron or NW.js for Steam later. Saves go to
`localStorage`; a desktop build can define `window.AlchemyStorage` (see `js/storage.js`)
to save to a file instead.

## Guided start

New players get a picture strip (gather, mix, new recipe, helpers, the Stone) and then a hands-on
tour in `js/guide.js`: a spotlight and a bouncing hand point at the next thing to tap (gather fire,
fire and water into the pot, brew, riddles, sell, a brazier, hire and place a helper). Each step
waits for the real action; on phones it first points at the right bottom tab. Gold goals show as a
small progress chip. Progress is saved (`alembicWorks2.guide.v1`); "How to play" can replay it.

## How it plays

- **Discover (the puzzle).** Drop two ingredients in the cauldron and brew. A right guess
  teaches you the recipe; a wrong one turns the ingredients into sludge. The **grimoire**
  shows a riddle for every recipe whose ingredients you already know, so you can reason
  your way there instead of guessing. Hints reveal one ingredient for gold, never all.
- **Gather.** Click Fire, Water, Earth and Air (or keys 1-4). Buy braziers, springs,
  quarries and bellows to gather them over time.
- **Automate (the idle part).** Hire apprentices in the **workshop** and put them on known
  recipes. Each brews one batch every few seconds from what's on your shelf, so chains
  work: some make Glass, others turn Glass into Vials, others bottle Herbs into Healing
  Draughts. Tick **Auto** in the market to sell finished goods as they're made.
- **Upgrades.** Bigger buckets, better tools, quicker stirring, merchant's charm, a
  scholar's lens (warns before repeating a failed mix, halves hint prices) and the
  **triple alembic**, a third cauldron slot needed for the last recipes.
- **Goal.** Brew the Philosopher's Stone. The lab keeps running afterwards.
- 35 items, 31 recipes (3 need three ingredients). Up to 8 hours of offline progress.

A bot that already knows every recipe wins in about 37 minutes (see `tools/sim.js`);
a real player reading riddles should take around an hour.

## Files

- `js/rules.js`: items, recipes, riddles, economy and the tick. No DOM, runs in Node.
- `js/ui.js`: the page. `js/cauldron.js`: canvas cauldron. `js/storage.js`: saving.
- `tests/rules.test.js`: `node alchemist/tests/rules.test.js` (recipe graph, brewing,
  apprentices, saves, and a balance check that the bot wins in 25-75 minutes).
- `tools/sim.js`: `node alchemist/tools/sim.js` prints the bot's milestones.

## Pixel-art look (20 Dec)

Kalle asked for pixel art. `css/pixel.css` + `js/pixel.js` reskin the game:
- Fonts: Pixelify Sans (body) and Press Start 2P (titles), vendored in `fonts/` (SIL OFL, licences beside them).
- Every emoji is redrawn as a 16x16 sprite and scaled up with `image-rendering: pixelated` (MutationObserver, cached data URLs).
- The cauldron is drawn full size off screen, shrunk 3x and snapped to a 16-colour palette (`PixelPot`).
- Hard pixel frames and bevelled buttons, 16-colour palette, dithered floor. `?pixel=0` shows the old look.
