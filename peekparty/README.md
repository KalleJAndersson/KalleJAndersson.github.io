# Squeaky Peek Party 📸

A phone party game built on Squeaky Peek. 2 to 8 players, each on their own phone.

1. One phone taps **Start a party** (it hosts and plays). Friends join with the 4-letter code or the QR.
2. Everyone adds 1 to 3 photos from their own phone, each with a question (where, when, what was going on... or their own) and the answer. Adding 2 wrong answers turns that photo into tap-to-answer, nice for kids. An optional story line is shown at the reveal.
3. Turns go round: everyone except the photo's owner wipes a dirty window on their phone (6 swipes, 60 s) and types or taps an answer. Right = 500 + up to 500 for glass still dirty, close = half. The owner marks typed answers right / close / wrong (the game pre-fills obvious matches) and gets 200 per right and 100 per close friend.
4. Podium with Mind reader, Eagle eyes, Best storyteller and So close. Share the result as text. Play again with new photos.

## Privacy
- Photos are shrunk and re-saved as JPEG on the phone (that also drops GPS and other camera data), kept only in page memory, and sent phone to host phone to phones over an encrypted WebRTC data channel.
- The free PeerJS broker only introduces phones by room code. Only a STUN server is listed and no TURN relay, so photo bytes never pass through a server. Phones need to reach each other directly: the same Wi-Fi works best.
- Nothing is stored: no database, no localStorage for photos. Only your name is remembered (`pp.name`).

## Code
Reuses Squeaky Peek's window, grime, squeegee and sounds from `../squeakypeek/js/` (glass.js takes a `backdrop` option to draw a photo instead of a resident) and its vendored PeerJS/QR code.
- `js/rules.js` pure rules (scoring, auto judging, round order, input cleaning). Tests: `node peekparty/tests/rules.test.js`
- `js/net.js` PeerJS wrapper, cuts big messages (photos) into pieces
- `js/photo.js` photo loading/shrinking and the title picture
- `js/party.js` host state machine + phone screens. The host phone talks to itself through a local loopback.

Local test with your own broker: run a PeerServer on 127.0.0.1:9000 and open `?peer=127.0.0.1:9000`.
