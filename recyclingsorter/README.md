# Sorted! Recycling sorter

A quick sorting puzzle where the rules keep changing. Trash rolls along a conveyor belt and you sort it into the right
bin before it falls into landfill. Every shift the city brings in a new, stricter rule, so what was right yesterday can be
wrong today: the greasy pizza box that went in Paper on shift 3 is Residual on shift 4, the soda bottle moves from Plastic
to Deposit, the jam jar has to be taken apart into glass and lid.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN and no external files: the art is
inline SVG and the sounds are made with Web Audio, so the folder can be wrapped with Electron or NW.js for Steam later.
English by default, Swedish via the button on the title screen.

## How to play

- **Drag** an item onto a bin, or **click** an item to select it and then click a bin. Keys **1–0** sort the highlighted
  item (the one closest to landfill), **←/→** change which item is highlighted.
- **R** rinses dirty packaging, **X** takes apart things made of several materials (once those rules are in force).
- Wrong bins and items that fall into landfill add **contamination**. Fill the meter and the shift fails.
- Sort everything right for three stars. Five in a row raises the combo multiplier.
- **Esc** pauses, **M** mutes. Progress is saved in `localStorage`. Add `?all` to the URL to unlock every shift.

## The shifts

| # | New city rule | What changes |
|---|---|---|
| 1 | Recycling starts | Paper, Plastic, Residual |
| 2 | Glass and metal bins | Jars, bottles and cans get their own bins; a drinking glass is not packaging |
| 3 | Food waste is mandatory | Apple cores, peels and tea bags leave Residual |
| 4 | No greasy paper | Pizza boxes and fries bags move from Paper to Residual |
| 5 | Rinse first | Yogurt cups, milk cartons, tin cans and ketchup bottles need a rinse |
| 6 | Deposit return | Soda bottles and cans move to Deposit and pay a coin |
| 7 | Hazardous waste | Batteries, phones and bulbs |
| 8 | Take it apart | Jam jar → glass + lid, juice carton → carton + cap, toy → toy + battery |
| 9 | Textile collection | Old T-shirts move from Residual to Textiles |
| 10 | Clear or coloured | Glass splits into Clear glass and Coloured glass |
| 11 | Zero tolerance | Every mistake counts double |
| 12-20 | Busy days | All rules, a lot of one kind of item (`DAYS` in `js/rules.js`), longer and faster |
| ∞ | Endless shift | All rules, and the belt keeps speeding up |

## Code

- `js/rules.js`: items, bins, city rules, levels and the shift state (belt, spawning, judging). No DOM, so Node can test it.
- `js/game.js`: screens, belt rendering, drag and drop, keys.
- `js/art.js`: placeholder SVG art. `js/audio.js`: synthesised sounds.
- Tests: `node recyclingsorter/tests/rules.test.js`. They check that every item's bin exists on its level, that each new
  rule changes the answer for at least one item, that a perfect bot clears every shift with three stars, and that a bot
  that ignores new rules fails the later shifts.

## 20 Dec: calmer pace and more visual appeal

Kalle: "already level 5 gets challenging fast, needs more visual appeal".
- Pace: shifts 5-11 are slower with more contamination slack (5 and 8, which add rinse and take apart, the most),
  and every shift warms up from 75% speed to full speed by half its quota (`warm()` in js/rules.js).
- Look: bins with faces whose lids open when you aim at them and gulp on a right sort (frown on a wrong one),
  confetti and "+points" over the bin, a moving belt that scrolls at the belt's speed, wobbling items, a fly over landfill,
  a sorting-hall backdrop, a glowing HUD on a 5+ combo, a picture title (bins catching hopping items) and item icons on the shift cards.
