# Gossip on Pebble Lane

A daily cozy whodunit for phones. Something goes missing on the lane; chat with four neighbours, each with their own voice, and catch the one who lies. Everyone tells the truth except the culprit, who lies about everything.

- No AI service: neighbours speak from scripted templates that react to your name, the time of day, your streak, repeat questions, wrong accusations and yesterday's case.
- Cases are generated, not hand-written (`js/rules.js`): a brute-force solver keeps only cases with exactly one possible culprit that can't be solved from alibis alone. The daily case is seeded by date (same for everyone, #1 = 17 Dec 2026); "Another case" makes endless random ones.
- Two hunches per case, streaks and stats in localStorage (`pebblelane.v1`), share text.
- Voices live in `js/talk.js`. Tests: `node pebblelane/tests/rules.test.js`.
