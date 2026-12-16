# The Mossbrook Snail Derby

A cozy betting incremental. Every few seconds five village snails race down mossy lanes and the frog bookie takes bets in garden seeds. **Pretend seeds only: no real money, nothing to buy.**

Play it at `/snailderby/` on the site, or open `index.html` locally (no build step, no network needed). Made for phones first; works with mouse and keys too (1-5 to bet, Space to ring the bell).

## How it plays

- **Bet** on a snail with a stake of 10%, 25%, 50% or all your seeds. The frog takes bets only up to a cap that grows with each meet.
- **The frog's odds** come from each snail's speed alone and pay about 15% less than fair, so betting blind slowly loses. Snails are about 30% stronger on their favourite track (☀️ dry, ⛅ damp, 🌧️ wet) and 25% stronger when perky. The **Form Book** shows preferences, the **Snail Whisperer** shows moods, the **Old Tortoise** stars the best value bet. That knowledge is your edge.
- **Your own snail** races too, and wins purses for first, second and third. Your stable also earns seeds a second from practice heats (and while you're away, up to 8 hours).
- **Breed** two snails into an egg that is usually a little faster, up to the bloodline limit of your best meet. Buy wild eggs, more hutches, the Tipster Toad (auto bets) and the Matchmaker Mole (auto breeding).
- **Eight meets**, from the Puddle Dash (bets up to 250) to the **Moonlight Derby** (bets up to 2 quadrillion). Win the Moonlight Derby with your own snail.
- **Festival of Shells** (prestige): start a new season with golden shells (+5% each to wins, purses and stable) and keep one snail.
- If you run out of seeds, the neighbours chip in, so you are never stuck.

An active test player wins the Moonlight Derby in about 50 to 65 minutes; a second season takes about 25.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Rules, numbers, race model and the save format. No DOM, so it runs in Node. |
| `js/scene.js` | The canvas track, weather and snails. |
| `js/audio.js` | All sound, synthesized with Web Audio. |
| `js/storage.js` | Save storage. Replace `window.SnailStorage` to save to a file in a desktop build. |
| `js/ui.js` | Page rendering and input. |
| `tests/rules.test.js` | `node snailderby/tests/rules.test.js`: race model, the frog's cut, the edge from knowledge, bets, breeding, saves and balance. |
| `tools/sim.js` | `node snailderby/tools/sim.js [paddockWait] [maxHours] [seed]` prints the balance bot's pace. |

## The race model

Each snail's strength is speed × track preference (1.3 / 1 / 0.75) × mood (0.8 / 1 / 1.25). The chance to win is strength³ over the sum for the field (Plackett-Luce), and the full finishing order is drawn the same way. The frog uses speed³ only, with an 18% overround.

## Wrapping for Steam later

Plain HTML, CSS and JavaScript with relative paths and no CDN, so the folder can be dropped into Electron or NW.js as-is.
