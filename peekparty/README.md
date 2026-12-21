# Squeaky Peek Party 📸

A phone party game built on Squeaky Peek. 2 to 8 players, each on their own phone.

1. One phone taps **Start a party** (it hosts and plays). Friends join with the 4-letter code or the QR.
2. Everyone adds 1, 2 or 3 photos from their own phone (the host up to 10; empty "Photo 2 · optional" slots show the choice, and several photos can be picked at once, then edited one by one), each with a question (quick picks: where, when, who is this, what is it, or their own) and the answer. Switching on 👆 Tap answers and adding 1, 2 or 3 wrong answers turns that photo into tap-to-answer, nice for kids; the switch remembers its setting for the next photo.
   The host can tap **Prepare photos for a party** on the start screen ahead of time: up to 10 photos are kept in the host phone's IndexedDB (`js/store.js`) and come along into the room. They are cleared when a game with them ends, or when deleted.
3. Turns go round: everyone except the photo's owner wipes a dirty window on their phone (6 swipes, 60 s) and types or taps an answer. Right = 500 + up to 500 for glass still dirty, close = half. The owner marks typed answers right / close / wrong (the game pre-fills obvious matches) and gets 200 per right and 100 per close friend.
4. Podium with Mind reader, Eagle eyes, Best photographer and So close. Share the result as text. Play again with new photos.

Each phone picks English or Swedish (🇸🇪 button on the start and join screens, `js/i18n.js`, saved as `pp.lang`). Quick questions travel as a key, so each phone shows them in its own language.

## Privacy
- Photos are shrunk and re-saved as JPEG on the phone (that also drops GPS and other camera data), and sent phone to host phone to phones over an encrypted WebRTC data channel.
- The free PeerJS broker only introduces phones by room code. Only a STUN server is listed and no TURN relay, so photo bytes never pass through a server. Phones need to reach each other directly: the same Wi-Fi works best.
- No database, no uploads. Guests' photos live only in page memory. Only the host's own prepared photos are saved, on the host's phone (IndexedDB), until played or deleted. Name, language and the tap-answer switch are remembered (`pp.name`, `pp.lang`, `pp.tap`).

## Code
Reuses Squeaky Peek's window, grime, squeegee and sounds from `../squeakypeek/js/` (glass.js takes a `backdrop` option to draw a photo instead of a resident) and its vendored PeerJS/QR code.
- `js/rules.js` pure rules (scoring, auto judging, round order, input cleaning). Tests: `node peekparty/tests/rules.test.js`
- `js/net.js` PeerJS wrapper, cuts big messages (photos) into pieces
- `js/i18n.js` English + Swedish words
- `js/store.js` the host's prepared photos (IndexedDB)
- `js/photo.js` photo loading/shrinking and the title picture
- `js/party.js` host state machine + phone screens. The host phone talks to itself through a local loopback.

Local test with your own broker: run a PeerServer on 127.0.0.1:9000 and open `?peer=127.0.0.1:9000`.
