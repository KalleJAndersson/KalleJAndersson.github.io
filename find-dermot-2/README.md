# Find Dermot 2: Hide & Seek Party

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
