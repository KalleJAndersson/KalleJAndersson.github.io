# Hedgelight

Bite-size survivor roguelite for phones, played with one thumb. A hedgehog carries a lantern
through a three-minute night of gloom moths. The lantern fights by itself; you only walk.

- **Controls**: touch anywhere and slide (a floating thumb stick). Arrow keys / WASD on desktop.
- **Runs**: 3:00 until dawn. Moths drop dew; dew levels you up and you pick 1 of 3 upgrades
  (4 weapons, 5 passives, 5 levels each). Wisp swarms from 0:35, beetles from 1:05,
  the Great Gloom Moth at 2:00, the darkest hour from 2:40.
- **Tonight's night**: the same seeded night for everyone each day. Reach dawn to keep your 🔥
  streak; free retries; emoji share text. **Endless night**: random seed that never stops, best score kept. Every 3:00 is
  a dawn: the gloom burns away, one heart heals, the dawn bonus is paid, and a harder night follows (more bosses,
  health grows by 1.6 per night). When the upgrades run out, three small ones repeat for ever. A won daily night can
  go on as an endless run with "Keep going"; its daily score is already counted.
- An endless run left halfway is kept in `hedgelight.run` and shown as "Continue".
- Saved in localStorage (`hedgelight-v1`).

Code: `js/rules.js` (no DOM, fixed 60 Hz step so a seed replays exactly), `js/game.js` (canvas, input, sound).
Tests: `node hedgelight/tests/rules.test.js`. Balance bots: `node hedgelight/tools/sim.js 20`
(careful bot reaches dawn ~70%, random upgrade picks ~10%, standing still never;
the careful bot lasts about 14-22 minutes in an endless run once past the first dawn).
`?debug` exposes `HLdebug()` for screenshots.
