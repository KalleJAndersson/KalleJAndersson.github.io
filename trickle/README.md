# Trickle & Bloom

Cozy, phone-first pipe puzzle with a garden to restore. Tap pipes to turn them so water from the well reaches every flower. Fewer taps earn more stars (three stars within par + 1), and stars mend Granny Wren's overgrown garden: 12 restorations from pulling weeds to the fountain.

- 36 levels, 3x3 up to 6x7, generated from fixed seeds (random spanning tree, scrambled rotations), so every board is solvable.
- Daily bed: one 5x6 board per day, same for everyone. Finishing it gives morning dew (stars) and grows a streak; every 3 days of streak adds +1 dew (max +3). Copy-result button for sharing.
- Saves in localStorage (`trickle.v1`). Plain JS, no libraries.
- Rules live in `js/rules.js` (no DOM). Tests: `node trickle/tests/rules.test.js`.
