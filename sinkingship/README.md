# Meridian: Abandon Ship

A rescue-management game. The liner **SS Meridian** (a fictional ship with fictional passengers) has struck
something in the night and is flooding. You are the officer on the bridge: wake the passengers, hold back the
water and fill the lifeboats, and try to keep her afloat until the rescue ship arrives.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN and no external files: the
ship is drawn on a canvas and every sound is made with Web Audio, so the folder can be wrapped as it is with
Electron or NW.js for Steam later. Art is placeholder.

## How to play

- **Stewards** (🔔, key S): click a compartment and a steward knocks on every cabin in it. Sleeping passengers
  (dim, lying down) only get up on their own slowly, or when water reaches them.
- **Watertight doors**: click a door on a bulkhead to close it (2 seconds) or open it again. Closed doors keep
  the water in its compartment, but people behind them must find another stairway, and only some compartments
  have stairs. Bulkheads only go two decks up: once a compartment is fuller than that, water spills over the
  top into the next one, the ship sinks deeper, and the next one spills too.
- **Pumps** (⛽, keys 1-3): pick a pump, then click a compartment. Moving a pump takes 5 seconds. Pumps need
  power, and power fails if the engine room floods.
- **Lifeboats**: people board the nearest boat with room. Click a boat to lower it (7 seconds). Lower it
  too early and seats are wasted; too late and the sea reaches the boat deck first. When the ship goes down,
  boats with empty seats row back and pull some people from the water.
- **Rescue ship**: if the Meridian is still afloat when it arrives, everyone still aboard is saved.

Five nights, from a calm first lesson to *The Long Night* with seats for only 160 of 200 people.
Stars: 60%, 80% and 95% saved. Best stars are kept in `localStorage`.
Space pauses, F changes speed (1×, 2×, 3×), M mutes, Esc goes back to the menu.

## Files

- `js/rules.js` – flooding, sinkage and trim, people and pathfinding, stewards, pumps, boats, scoring.
  No DOM, so Node can run it.
- `js/game.js` – drawing, screens and input.
- `js/audio.js` – all sounds (bell, knocks, doors, pumps, hull creaks, sea, rescue horn).
- `tests/rules.test.js` – `node sinkingship/tests/rules.test.js` (no dependencies).
- `tools/sim.js` – `node sinkingship/tools/sim.js` plays every night with three bots (does nothing, only launches
  full boats, plays well) to check the balance.

Current balance (`tools/sim.js`):

| Night | Seats | Idle | Only launches full boats | Plays well |
|---|---|---|---|---|
| A Calm Night | 96/90 | 0%, sinks 3:54 | 79% | 100% |
| Ice Along the Bow | 126/140 | 0%, sinks 1:57 | 62% | 100%, rescued |
| Engine Room | 126/150 | 0%, sinks 3:19 | 69% | 100%, rescued |
| Stern First | 140/160 | 0%, sinks 1:36 | 59% | 88% |
| The Long Night | 160/200 | 0%, sinks 1:34 | 56% | 80% |
