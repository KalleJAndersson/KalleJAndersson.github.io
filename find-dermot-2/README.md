# Find Dermot: Hide & Seek Party

A party sequel to [Find Dermot](../find-dermot/), played Kahoot-style: one big screen hosts,
everyone joins on their phone with a 4-letter room code (or the QR code).

Each round one player is the **hider**. On their phone they dress Dermot up (hat, hair, face,
glasses, top, neck, trousers, something in his hands, skin), pick one of 8 places and tap where
he hides. Everyone else gets a 3-second look at him and then hunts for him **on their own phone**
(pinch, drag, tap). The big screen shows the wanted poster, the clock and who has found him, then
reveals where he was.

- Finding: 1000 points minus 10 a second (wrong taps add 5 s), at least 100, 0 if not found in 90 s.
- Hiding: up to 500 per player, more the longer they took, 500 for each one who never found him.
- Everyone hides once (or twice). Podium at the end with 🙈 Sneakiest hider and 🔍 Sharpest eyes, plus Share.
- The crowd always differs from the hidden Dermot in at least 2 ways, so there is exactly one right answer.

## Playing alone
**Play alone** hides Dermot in all 8 places, one after the other in a new order each time, with more
and more lookalikes (0 to 12). The points of the 8 rounds add up (at most 8000), the best run is saved
in `find-dermot-2.v1` and goes to the leaderboard. `js/solo.js` uses the same hunt as the phones do.
The folder and the planner id are still `find-dermot-2`, so links and scores keep working.

## How phones connect
WebRTC, device to device. PeerJS's free public broker (0.peerjs.com) only introduces the phones
to the host (room code → peer id); game messages then go directly between devices. No database,
no accounts, nothing stored. Works best when everyone is on the same Wi-Fi. `vendor/` holds
PeerJS and qrcode-generator (both MIT).

Local testing: run a PeerJS server (`npx peerjs --port 9000`) and open `?peer=127.0.0.1:9000`
on the host and the phones.

Files: `js/rules.js` (no DOM: looks, scenes, scoring), `js/draw.js` (all art in code),
`js/view.js` (pan/zoom scene), `js/net.js` (connection), `js/host.js`, `js/phone.js`, `js/ui.js`.

Tests: `node find-dermot-2/tests/rules.test.js`

## Playtest with several phones (20 Dec)
`tools/playtest.js` plays a whole party in headless Chromium: one host and four phones over a
local PeerJS server (setup steps at the top of the file). It joins by room link, hides, seeks
(with a wrong tap first), lets one seeker run out so the host ends the round, reloads a phone
between rounds and closes the hider's phone while they are dressing.

What the first run found and what changed:
- A phone that is closed or switched off often never closes its connection, so the host kept
  waiting for a hider who was gone and the game hung. Phones now send a heartbeat every 2 s and
  the host counts a phone as gone after 8 s of silence, then skips that hider's turn.
- The host's side panel now also has **Skip this hider** while someone is dressing up, for a
  player who wanders off with their phone still on.
- A reloaded phone comes back as the same player (it keeps its id for the tab), checked.
