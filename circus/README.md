# Bread & Circuses

An incremental betting game at the Circus Maximus in Rome. Four racing factions (Reds, Whites, Greens, Blues) run seven laps around the spina. You back one faction and run its stable, and betting on what you know is the engine of the game. **Play money only** (sesterces, written HS). No real money anywhere.

Play it at `/circus/` on the site, or open `index.html` locally (no build step, no network needed). Made for phones first (portrait, one thumb); on a wide screen the shop sits beside the track.

## How it plays

- A race every 17 seconds: 8 seconds of betting, then seven laps. Pick a stake (10%, 25%, 50% or All of your purse) and tap a faction.
- **Your edge:** you know your own stable's true level. The bookmakers only learn it race by race (15% of the gap per race). Right after a stable upgrade they still offer the old, long odds, so a bet on your faction is worth more than it costs. The card says *good odds ×1.32* when it is.
- Without an edge every bet loses on average: the bookmaker keeps a margin (15% for a plebeian, down to 9% for a consul). Rival stables copy your methods over time, so keep upgrading.
- **Felix the tout** sometimes waves with gossip: a lame horse (−4 levels) or a secret new one (+3). It is true whether or not you listen, and the bookmakers never hear it.
- **Let it ride** keeps a win on the slip for the next race, so a streak multiplies. *Bank it* takes it home.
- **Stable** upgrades raise your level. The **Betting Scribe** bets for you (only on good odds), also while you are away. The **Secret Practice Track** slows the bookmakers down.
- **City** shops (bread stalls, taverns, garum shops, insulae, baths, grain ships, marble quarries) earn every second; 25/50/100/200 of a kind pay double. They are the safety net, not the engine.
- **Honours**: Equestrian (400,000 HS, the real census for a knight), Senator (1 million, the real senatorial census), Consul, and finally **Emperor**: the Praetorian Guard auctions the Empire, as it did to Didius Julianus in AD 193 for 25,000 sesterces a guardsman.
- After the Empire, found a new dynasty: everything costs and pays 100× more and the helpers come along, so the numbers grow into the trillions and beyond.
- Broke? The grain dole hands you 10 HS. The game saves to `localStorage` and catches up on up to 8 hours away.

## Balance

`node circus/tools/sim.js [seed] [hours] [dynasty] [style]` plays the game. With half-Kelly bets on good odds, the bot buys the Empire in about 50 to 55 minutes, and over 95% of its money comes from bets. With only the scribe betting (idle) it takes about 1h25 to 1h45. A reckless bot that bets half its purse every race also gets there, more slowly and with wild swings. Dynasty II takes about 20 minutes, dynasty III about 15.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Rules, numbers, odds, the race draw and the save format. No DOM, so it runs in Node. |
| `js/story.js` | Felix's gossip, race lines and the help text. |
| `js/scene.js` | The canvas Circus Maximus: stands, spina, obelisk, lap-counting dolphins, chariots. |
| `js/audio.js` | All sound, synthesized with Web Audio (no sound files). |
| `js/ui.js` | The page: bets, shop lists, saving, the race loop. |
| `tests/rules.test.js` | `node circus/tests/rules.test.js` (no dependencies). |
| `tools/sim.js` | The balance bot. |
