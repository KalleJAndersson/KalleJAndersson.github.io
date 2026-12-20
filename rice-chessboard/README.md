# The Peasant's Bargain

An idle game about the old rice-and-chessboard legend. A clever rice farmer beats the king at chess and asks for one grain of rice on the first square, two on the second, four on the third, doubling every square. The king laughs and agrees. Sixty-four squares later he is out of rice.

Play it at `/rice-chessboard/` on the site, or open `index.html` locally (no build step, no network needed).

## How it plays

- **Bow** to the king to earn **favor**. Each square needs more favor before the king will pay it.
- **Claim** squares to receive rice. Square *n* holds 2^(n−1) grains.
- Spend rice on the **Court** (favor per second) and on your **Fields** (rice per second).
- Around square 23 the royal granary can no longer pay. The **Kingdom** tab opens: pay for canals, silos, markets, provinces, a mint, trade fleets and caravans so the realm grows rich enough to keep its word.
- At squares 10, 20, 28, 36, 44, 52 and 60 the **king makes an offer** (a sack of rice to go away, a lordship, a rice tax, the princess, a chess rematch, a province, the crown early). Each answer changes the rest of the run, and no more squares are paid until you answer. Taking the crown at square 60 ends the run early with its own ending.
- Under the claim button, the next square's rice is compared with things people know (a bowl, an elephant, the Great Pyramid, years of the world's harvest). The peasant's home grows from a mud hut to the royal palace as the board fills.
- Every minute or two a **visitor** appears on the board for 13 seconds: a royal messenger (favor), a runaway rice cart (rice), a harvest festival (favor ×7 for 30 s), a kind monsoon (harvest ×10 for 30 s) or the court jester (bows ×20 for 15 s). Click it before it leaves.
- From square 4 the **Patrons** tab opens: the Queen, the Merchant, the Astronomer, the General and the Jester send requests (three open at a time, a new one every 75 s). Each costs rice or favor; granting it raises your standing with that patron (up to 5) for a lasting bonus this dynasty: more favor, more rice, cheaper squares, a bigger royal harvest or stronger bows. Turn down the ones you don't want. Which patrons you back is your own build, so runs no longer play out in one straight line.
- 20 **achievements** (🏆 button). Each adds 2% favor, and they are kept in every dynasty.
- From square 16 the treasurer can pay squares automatically.
- After square 64 you can found a new dynasty: everything restarts, with all income doubled per dynasty. You also pick one **heirloom** that your family keeps forever (seeds, chess set, letter, map, robe, purse), and the **next king**, each with his own rules (the Miser, Vain, Scholar and Boy kings, or the classic Laughing King).
- The game saves to `localStorage` and catches up on up to 8 hours away.

A first run takes roughly 30 to 40 minutes of active play, depending on how you answer the king, based on a scripted test player. The longest wait between squares is about 3 minutes.

## Files

| File | What it holds |
| --- | --- |
| `js/game.js` | Rules, numbers and save format. No DOM, so it also runs in Node for balance tests. |
| `js/story.js` | The king's lines and the chronicle text. |
| `js/storage.js` | Save storage. Replace `window.RiceStorage` to save to a file in a desktop build. |
| `js/ui.js` | Page rendering and input. |
| `css/style.css` | Placeholder look (emoji portraits, CSS rice piles). |

## Wrapping for Steam later

Everything is plain HTML, CSS and JavaScript with relative paths and no CDN, so the folder can be dropped into Electron or NW.js as-is. To swap saving to disk, define `window.RiceStorage = { load, save, clear }` in a script that loads before `js/storage.js`.
