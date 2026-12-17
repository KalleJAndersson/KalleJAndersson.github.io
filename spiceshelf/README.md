# Spice Shelf

A cozy sort puzzle for phones. Pour spices between jars until every jar holds one spice.

- **Daily jar**: one shelf per day (8 spices), the same for everyone. Solving it keeps your 🔥 streak; share an emoji result.
- **Pantry**: endless shelves, 3 spices at first, one more every two shelves up to 10.
- Undo, Restart, and Hint (a depth-first solver finds the next pour).

Rules are in `js/rules.js` (no DOM). Tests: `node spiceshelf/tests/rules.test.js`. Progress and streak live in localStorage (`spiceshelf.v1`).
