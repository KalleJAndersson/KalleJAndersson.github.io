# Morning Brook

A daily logic puzzle to race your friends on. One new brook every midnight, the same for everyone.
Open every water lily: a tap flips a lily and its four neighbours between bud and bloom.
Par is the true fewest taps (the solver tries every top-row choice and chases the rest down).
Fastest time wins, fewer taps breaks a tie. Streaks are kept in localStorage.

No server: the Share button makes a link that carries every result you know for the day
(`#d=YYYY-MM-DD&r=Name.seconds.taps~...`). Opening it, or pasting the message, adds those
results to your own friend leaderboard, so the group board grows as the link goes round a chat.

- `js/rules.js` puzzle generator (seeded by date), checks, share links, streaks. No DOM.
- `js/ui.js` board, timer, sharing.
- Tests: `node brook/tests/rules.test.js`
