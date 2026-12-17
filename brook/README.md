# Morning Brook

A daily logic puzzle to race your friends on. One new brook every midnight, the same for everyone.
Turn the stones so the spring waters every tile with no stream running into a bank.
Fastest time wins, fewer taps breaks a tie. Streaks are kept in localStorage.

No server: the Share button makes a link that carries every result you know for the day
(`#d=YYYY-MM-DD&r=Name.seconds.taps~...`). Opening it, or pasting the message, adds those
results to your own friend leaderboard, so the group board grows as the link goes round a chat.

- `js/rules.js` puzzle generator (seeded by date), checks, share links, streaks. No DOM.
- `js/ui.js` board, timer, sharing.
- Tests: `node brook/tests/rules.test.js`
