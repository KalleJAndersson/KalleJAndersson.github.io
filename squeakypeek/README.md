# Squeaky Peek

A cozy window-cleaning guessing game, made for phones first (portrait, touch).
Swipe a squeegee over a grimy window to peek at who lives inside, then pick
them from three neighbours who look almost the same.

Open `index.html` in a browser (works from `file://` too). Plain JS and canvas,
no build step, no CDN, no image or sound files: the art is drawn in code and the
sounds are synthesized.

## How it plays

- **Swipe** on the glass to wipe. You get a few swipes per window (the sponges under
  the glass), and each swipe runs dry after a while, so you can't just scrub the lot.
- Three cards show who could live here. The real resident differs from each decoy in
  one or two things: hat, hair, glasses, mouth, shirt, pet on the sill or the thing on
  the wall. Each of those sits in its own part of the window, so wipe where it matters.
- **Tap** a card to guess. Right = 100 points + 40 per spare swipe + 5 per second left,
  and coins. Wait too long and the resident waves hello for no points.
- Fog comes off in one swipe, brown mud needs two (or Lemon soap).
- 8 streets, each a little quicker and muddier (two are night shifts), then
  Endless Avenue. Stars per street: half right, all right, all right with 3 swipes
  or fewer on average.
- Between streets the bucket shop sells a wider blade, lemon soap, spare sponges,
  bigger buckets (longer swipes), sleepy mornings (more time) and a nosy neighbour
  (one hint per window).

## More fun (Dec 2026)

- **Stories behind the windows.** Every room has something going on in the corner (cake being
  sneaked, a cat on the piano, a book tower, tuba practice… 10 in all). After you pick the
  resident, guess what's going on: up to +150, more the less glass you wiped.
- **Satisfying cleaning.** Foam along the blade, a sparkle chime for each spot you uncover
  (rising notes), water streaks at the swipe edges that you can polish off, and a combo for
  long swipes over fresh grime (+25 per combo level).
- **Things that fight back.** Pigeons splat mud, preferably on a spot you already cleaned; rain
  lets fog creep back; Gus the window cleaner across the street peeks after a while (beat him
  for +60). Streets 2-8 and Endless Avenue mix these in.
- **Tower climbs.** Gull Tower (8 floors), Clockwork Heights (10), Moonrise Spire (12, at night).
  Ride the gondola up; a miss snaps one of 3 ropes. The top is the Penthouse: four look-alikes
  and every hazard. Each tower unlocks the next. Save: `sp.tower`.
- **Daily window.** One seeded window a day, one try, streak with a grace day (shared/daily.js,
  save `daily.squeakypeek`). Score = fewest swipes, then time left; the 🏆 Today tab shows it as
  swipes. Share text: `Squeaky Peek daily 25 Dec 🧽🧽 2 swipes…`.
- **Party** (`party.html`): one big screen hosts, phones join with a code or QR (PeerJS, same
  setup as Find Dermot 2, ids `sppeek-CODE`). Each round one player cleans on their phone and the
  swipes show on the big screen; everyone else guesses on their phone. Guessers: 500 + up to 500
  for speed. Cleaner: 150 per right guesser + 40 per swipe they had left at that guess.
  Local test: run a PeerJS server and open `party.html?peer=127.0.0.1:9000`.

## Files

- `js/rules.js` — all rules, no DOM (global `SP`, or `require` in Node)
- `js/draw.js` — draws a resident and their room on a canvas
- `js/audio.js` — Web Audio squeaks, splashes and dings
- `js/glass.js` — the window on screen: facade, grime, effects, swipe input (shared by game and party)
- `js/game.js` — screens, HUD and flow for streets, towers and the daily window
- `js/party-rules.js`, `js/net.js`, `js/party.js` — party mode; `vendor/` PeerJS + qrcode (MIT)
- `tests/party.test.js` — party scoring
- `tests/rules.test.js` — `node squeakypeek/tests/rules.test.js`; includes a bot that
  wipes only the telling spots and must solve every window on every street within the swipes
