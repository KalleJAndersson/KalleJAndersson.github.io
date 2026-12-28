# Game starter template

A ready-made folder for a new phone-first game on this site, with the shared
parts already wired. It holds a tiny demo game ("tap the glowing tile") so you
can see every part working; replace the demo with the real game.

The folder starts with `_`, so GitHub Pages does not publish it and the planner
thumbnails skip it. To try it, serve the site root locally
(`npx serve .` or `python3 -m http.server`) and open `/_template/`.

## Start a new game

```sh
cp -r _template mygame          # folder name = game id: lowercase a-z, 0-9, -
```

The folder name is the game's id. The save (`mygame.v1`), the daily run
(`daily.mygame`) and the guide (`mygame.guide.v1`) all take their names from
it, so a copy needs no renaming inside the code.

Then:

1. `index.html`: set the `<title>` (`Name · short tagline`), the title pictures,
   `lang` and `data-phone`.
2. `js/rules.js`: write the rules here, with no DOM. `tests/rules.test.js`:
   test them (`node mygame/tests/rules.test.js`).
   Then run `node shared/tools/screens.js mygame`: it opens the game on a small, a normal and a
   large phone, a foldable and a tablet, lists what is cut off, covered or too small to tap, and
   saves a picture per game in /tmp/screens. Look at the picture too: it can't see inside a canvas.
   Run it once more with `--desktop` for the computer version (Steam).
3. `js/game.js`: screens, input, drawing. `css/style.css`: the look.
4. `game.json`: the game's info file, **the only place where a game is listed** (fields below). Then
   `node shared/tools/games.js` fills every list in this repo and says what is wrong in words, and
   `node shared/tests/games.test.js` checks them. Commit the changed files. Never write a game into those lists by hand.
5. After the merge, put it in the arcade (planner, shelves, limits for odd scores, Trends):
   `gh api -X POST repos/Peasant-s-Bargain/vp/actions/workflows/sync-public-planner.yml/dispatches -f ref=main`.
   No pull request in vp is needed. A mistake shows as an error in that run.

### game.json

| Field | What |
|---|---|
| `id` | Name in the planner, a-z, 0-9 and `-`: `"milky-wash"` for the folder `milkywash` |
| `title`, `description`, `categories`, `status`, `mobile` | For the arcade. They count when the game is new; later changes are made in the planner. Categories: Idle / incremental, Puzzle, Party, Simulation, Skill / action, Cozy, Strategy, Stupid, Sports, Racing, Words, Maths, Memory, Cards & dice, Merge & match, Cooking, Building, Search & find, Endless (no highest score), Best on desktop. Status: Prototype or Playable |
| `released` | Day it came out, only if that is not the day it is put in the arcade |
| `shelves` | `daily`: a `DailyRun` a new player can start at once. `cup`: a phone game with a daily and no low ceiling, can be the weekly cup. `battle`: squad battles, and King of the Hill if it has `hill`. `sudden`: a quick battle game that can settle a tie. `quick`: a round takes two minutes. `party`, `brain`, `kids`, `swedish` |
| `solo` | `true` for a game on `party` that can be played alone |
| `board` | `points`: the best round, `best` in `<folder>.v1`. `stars`: a level game on levelkit, with `levels` (ordinary) and `extra` (expert): most stars, then fastest. `own`: read in another way, with a line of its own in `READERS` in `shared/leaderboard.js`. `none`: no 🏆 |
| `hill` | For a `battle` game with a score: `secs` in a round, `typical` = what an easy, a medium and a hard computer player usually has by then, `start` = the start button if it is not `#playBtn` or `#startBtn`. The game needs `RoundNow()` (endless.js has it) |
| `duel` | `true` for a game with `hill` that can be a duel between friends (`duel.html`): both must get the same board, on every screen. Its start button uses `window.BOARD_SEED` as the seed when there is one (endless.js does), everything that matters in the round comes from that seed, and `RoundNow()` is `null` as soon as the round is over |
| `battleLevels` | For a `battle` game with levels: `[first, last]` of the harder levels to draw from, `[18, 30]` for 30 levels |
| `most`, `good` | The most points the game can give at all, if there is such a number. Without `hill` and `most`: `good`, what a really good round gives |

A prototype has `"status": "Prototype"`, `"board": "none"`, `"shelves": ["quick"]` and no `hill`. More levels later: change `levels`
and run the tool, then start the vp workflow. A secret page has no `game.json`. This file is public: nothing private in it.

The home screen icon and link preview need nothing from you: after the game is
merged, the planner-thumbnails workflow takes its screenshot and then
`planner/tools/icons.js` draws a VB Arcade icon and link card from it and puts
the tags between the `VB icons` comments in `index.html`. Until then the page
shows the VB Arcade logo.

## What is wired

| Part | File | Off for a prototype? |
|---|---|---|
| Phone helper (`html.phone/.portrait`, turn-your-phone card) | `js/phone.js` (own copy) | keep |
| Folded start text ("How to play" toggle, glowing ▶) | `../js/quickstart.js` | keep |
| ⚙️ Settings from the arcade: sound, vibration, calm mode. First in `<head>`. Shaking or flashing drawn on a canvas: skip it when `VBSettings.calm()`. A sound button is called `#muteBtn` (or has `data-sound`) | `../shared/settings.js` | keep |
| 🖥 Big computer screens: the page is laid out as on a laptop and drawn larger. Use `innerWidth`, `clientX` and `getBoundingClientRect` as usual; right after settings.js | `../shared/bigscreen.js` | keep |
| ⚖️ Fair play on every device: `FairPlay.fade` (a wide screen must not see what is coming earlier than a phone does) and `FairPlay.even` (the same physics on 60 and 144 Hz screens) | `../shared/fairplay.js` | keep |
| 🎮 Keyboard in menus (Enter, arrows, Esc) and game controllers. Steered with the arrow keys? Put `data-pad="keys"` on `<html>` | `../shared/controls.js` | keep |
| Slim scrollbar on computers (loaded by quickstart). If a screen scrolls by itself, keep it full width and make the column with padding, so the bar sits at the window edge | `../shared/scrollbar.css` | keep |
| Daily run, streak with grace day, Share | `../shared/daily.js` | delete script line |
| Picture guided start (spotlight + hand) | `../shared/guide.js` + `js/guide.js` | delete both script lines |
| 🏆 Leaderboard: 🌍 world board + 👥 friends links | `../shared/leaderboard.js` | delete script line |
| How you rank after a round, "only 4% solved this", best possible result, expert mode (rules below), bets, facts | `../shared/smart.js` | delete script line |
| Best time per level, so that equal stars go to the fastest player on 🏆 (levels with stars by id; read with `starTimes` in `../shared/leaderboard.js`) | `../shared/leveltime.js` | add the script line and call `LevelTime.start` / `.finish` |
| Time and ranking for a daily puzzle with one answer | `../shared/dayclock.js` (not wired, see its first lines) | leave out |
| Play counts ("played" / "finished" for the planner's Trends) | `../shared/mailbox.js` | keep |
| 🎮 More games tab after a round (two similar games + all games in the arcade) | `../shared/moregames.js`, loaded by `mailbox.js` | keep (off: `<html data-moregames="off">`) |
| 📣 Share your win: picture with the score and a "Can you beat me?" link, from the tab after a round, the 🏆 board and the daily run. Needs a `board` in `game.json` | `../shared/winshare.js`, loaded by `mailbox.js` | keep |
| ✈️ Works without internet once opened. The files are listed by a workflow (`shared/tools/offline.js`), so keep everything the game needs in its own folder or in `shared/`, and nothing from other sites | `../shared/offline.js` + `/sw.js`, loaded by `mailbox.js` | keep |
| Moving pictures before the first round: the real game plays a few seconds with a hand that shows the moves, a tap skips it, once per player | `../shared/showme.js`, before `game.js` (not wired, see `film` in `squeakypeek/js/game.js`) | leave out |
| Home screen icon + link preview (VB Arcade look) | `VB icons` tags in `index.html` | keep |
| Level games: title, level map, stars + times, expert levels, twist cards, result card, badges, daily run, leaderboard-ready save, all in one frame | `../shared/levelkit.js` + `levelkit.css` (not wired, see `handsfull/` or `gravytrain/`) | optional |
| Endless highscore games: title, top row, result card, best round, badges, daily run, leaderboard-ready save, puffs, floating points and drawn keyboard keys for the first film (`EndlessKit.keys`) | `../shared/endless.js` + `endless.css`, after `playkit.js` (not wired, see `hedgehogpinball/` or `cattower/`; `paradice/` for two players and rounds that do not count) | optional |
| Swipes and arrow keys for games on a grid: several turns in one stroke, one call per turn | `../shared/steer.js`, before `game.js` (not wired, see `congatulations/`) | optional |
| Pictures drawn in code: SVG paths, gradients, stickers with a rim, big rimmed words, ready-made pictures that copy fast | `../shared/artkit.js`, after `playkit.js` (not wired, see `lootbehold/js/draw.js`) | optional |
| 17 animal heads with outlines and moods (dog, cat, pig, owl, mole ...), drawn in code: `Critters.head(c, kind, mood)` | `../shared/critters.js`, before the game's `js/draw.js` (not wired, see `molesindisguise/js/draw.js`) | optional |
| Action games drawn on a canvas: ready-made pictures, steady loop, sharpness that adapts so it does not lag, thumb steering, puffs, sounds, title/end look | `../shared/actionkit.js` + `actionkit.css` (not wired, see `dustbunny/` or `chillhill/`) | optional |
| Bomb maze games for one player or up to six phones: board, walking, computer players, title, thumb stick, party lobby with QR code, crowns, leaderboard-ready save. A new game is a `rules.js`, a `draw.js` and a short `game.js` | `../shared/mazekit/` (not wired, see `kernelpanic/` or `todyefor/`) | optional |
| Badges | `BADGES` in `js/rules.js`. They also show on the trophy shelf (`/trophies.html`): run `node shared/tools/games.js` after adding or changing any (levelkit and endless games are found by themselves, others need a line in `OWN` in `shared/tools/badgebook.js`) | leave the list empty |

`game.js` checks for each shared part before using it, so deleting a
`<!-- POLISH -->` script line in `index.html` turns that part off with no other
change. A "prototype" keeps only the core game, phone.js, quickstart.js and mailbox.js.

**Play counts:** `mailbox.js` sends "played" on the first tap and "finished"
when `game.js` calls `Mailbox.finished()` at the end of a round (DailyRun.finish
and Leaderboard.submit also count). The same call shows the 🎮 More games tab, so every game
must make it when a round is won **and** when it is lost. Members see them in the planner under
📈 Trends → 🎮 Plays. Nothing is sent from localhost.

## When polishing (turning a prototype into a full game)

- **Friends' leagues:** they start from zero every month, so tell `Leaderboard.season(...)` about every
  round, also one that is no new best (see the top of `shared/leaderboard.js`; the shared kits do it).
- **Leaderboard:** set `board` in `game.json` and run `node shared/tools/games.js`. Without it the 🏆 button
  does not show. The board then has 🌍 Everyone (scores of all players, saved
  through the guest mailbox) and 👥 Friends (share links).
- **Expert mode** in a level game (rule from 24 Dec 2026, after it went wrong in six games):
  - The ordinary levels, their stars and their numbers never change, and are never swapped for harder copies.
  - Expert mode only **adds** levels at the end (X1 to X6), saved in lists of their own (`extra`, `extraTimes`).
  - It opens for **everyone** at about 70% of the ordinary stars, never only for the top 10%:
    `Smart.expert(button, { min: 63, score: totalStars, extra: 6, label: '🎓 Expert levels', ... })`.
  - No level gives stars twice. With equal stars the fastest total time wins: write
    `"board": "stars", "levels": 30, "extra": 6` in `game.json`.
  - Copy `js/shell.js` from `oddmachine/` (stars) or `quilt/` (hearts and twist cards): both do all of this.
- **Guide:** rewrite the steps in `js/guide.js`. Each step waits for a real
  action that `game.js` reports with `emit('...')`.
- **Weekly cup:** the shelf `cup` in `game.json`. Nothing else is needed; the round comes as a daily run with a key ending in `-cup` (`shared/cup.js`).
- **Progress for a new phone** (`progress.html`): save under keys that start with the folder name and they move along by themselves.
- **Today's challenges in the arcade:** the shelf `daily` in `game.json`.
  `DailyRun.mount` marks its button by itself; put `data-daily` on a daily button of your own, and call `Mailbox.dailyDone()`
  when the daily ends if the game has no `today` score in `shared/leaderboard.js`.
- **Daily:** `DailyRun.mount` gives the day's seed; use only `Rules.rng(seed)`
  for randomness so everyone gets the same run.
- **Wide fixed-stage game:** set `data-phone="landscape"` and size the stage
  with `PHONE.wideWidth(w, h)` (see `sandcastle/` or `antbridge/`).
