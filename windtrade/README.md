# The Wind Trade

A betting incremental set in the Dutch tulip mania. Haarlem, the winter of 1636: in tavern back rooms ("colleges") people trade promises of tulip bulbs that are still in the ground, the *windhandel* or wind trade. Prices climb every week until, in February 1637, nobody turns up to buy.

All money is pretend guilders. There is no real money anywhere in the game.

Play it at `/windtrade/` on the site, or open `index.html` locally (no build step, no network needed).

## How it plays

- **Grow a garden** (window box, kitchen garden, walled garden … Fields of Lisse, bulb company). It earns guilders every second, sold at the Gouda price, so the fever lifts it too. Sell blooms by hand (button, tap the scene, or Space) to start.
- **Wager at the college.** Every 8 seconds the auction bell rings and five real 1630s varieties (Gouda, Switsers, Admiral van der Eijck, Viceroy, Semper Augustus) get new prices. A standing order wagers a share of your purse on one bulb: **Rise** wins when it climbs, **Fall** ("selling the wind") wins when it drops. Leverage (2×, 3×, 5×, 10×, 25×) multiplies the move; a wager can lose its stake but never more. The college keeps 1% wine money (*wijnkoopsgeld*, a real custom).
- **The fever** rises every bell. It pushes prices up harder (riskier bulbs harder still), so wagers pay more and more. Past "Feverish" each bell carries a growing chance that **the market breaks**: prices fall 86–95%, rise wagers are wiped, fall wagers pay big, and buyers default so your purse keeps only a third.
- **The Wisselbank** keeps deposited coin safe from the crash (2% fee). **Tavern whispers** show the exact crash odds.
- **Retire** any time to end the season with full **heirloom bulbs** (more for every extra digit you leave with). Caught in a crash, half of them rot.
- **The Hortus**: heirlooms buy lasting perks (a broker from the start, more seats, the weathervane that whispers one bulb's next move, the golden quill for 25×). Every heirloom ever earned also makes the garden 10% richer.
- **Grow the Black Tulip** (250 heirlooms) to end the story. You can keep playing after.
- Saves to `localStorage`. While you are away the tavern is shut (no bells, no fever), but the garden keeps growing for up to 8 hours.

The balance bot finishes in about 1.5 hours when it retires at around 6% crash odds a bell. A greedy bot that always rides the crash takes about twice as long, so the tension between greed and getting out is the heart of the game.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Rules, numbers, the seeded market and the save format. No DOM, so it runs in Node. |
| `js/story.js` | Intro, tavern chatter by fever level, crash, retirement and ending text. |
| `js/scene.js` | The canvas scene (Haarlem, windmill, tavern, tulip fields) and the price chart. |
| `js/audio.js` | All sound, synthesized with Web Audio (no sound files). |
| `js/storage.js` | Save storage. Replace `window.WindStorage` to save to a file in a desktop build. |
| `js/ui.js` | Page rendering and input. |
| `tests/rules.test.js` | `node windtrade/tests/rules.test.js` checks payouts, crashes, the bank, perks, saves and the balance. |
| `tools/sim.js` | `node windtrade/tools/sim.js [tapsPerSecond] [maxHours] [retireAt] [seed]` prints each season of the balance bot. |
