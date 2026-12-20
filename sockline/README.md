# Sock Line

A cosy, phone-first memory game on a washing line. Socks lie rolled up in the basket.
Unroll two: a matching pair jumps up and gets pegged on the line. Get every pair up
before the rain cloud reaches the sun. One sock each day never has a partner: clear
the day and it joins your **Lost Sock Collection** (24 to find, each with a silly name).

Open `index.html` in a browser (works from `file://` too). No build step, no CDN, no
image or audio files: socks are drawn as SVG from their look, sounds are Web Audio.

## How it plays

- Tap two rolled-up socks. Same sock? Pegged, and a streak multiplies the points (up to ×5).
- Not a pair? They roll back up after a moment (or tap another sock to go on at once).
- A **slip** is only counted when you had already seen the first sock's partner and
  picked something else. Discovering new socks is never punished.
- Socks differ in colour, heel/toe/cuff colour, pattern (plain, stripes, dots, zigzag,
  hearts, argyle) and length (ankle, crew, knee). From Tuesday on, many socks are
  near-twins that differ in just one thing, and the odd sock is a sneaky near-twin too.
- From Wednesday, **gusts** roll two socks into each other's places (you see them roll).
- Stars: every pair on the line, at most 1 slip, a third of the time left.
- Clothespins (1 per pair + 2 per star) buy powers between days: **Sun** (+12 s),
  **Peek** (all socks unroll for 1.5 s), **Sock dog** (pegs a pair you haven't found).
- A week is Monday (5 pairs) to Sunday (11 pairs). Then the next week starts, with
  rain a little sooner and sneakier near-twins. No game over: rain just ends the day.
- Progress, score and the collection are saved in localStorage. A day restarted after a
  reload gets a new basket.

## Files

- `js/rules.js`: all rules, no DOM (days, sock generation, flips, slips, gusts, powers, stars, run).
- `js/socks.js`: SVG sock drawing.
- `js/game.js`: screens, input, animations.
- `js/audio.js`: synthesized sounds (cloth flutter, clothespin snap, wind, rain).
- `tests/rules.test.js`: `node sockline/tests/rules.test.js`
- `tools/sim.js`: balance bot. `node sockline/tools/sim.js 200 1` plays every day of week 1
  with a perfect-memory bot and a forgetful one (forgets 25% each turn, 1 s per tap).
  Week 1: the perfect bot always gets 3 stars, the forgetful one clears 93-100% of days.

## Seasons and mischief (20 Dec)

Each week is a season. From week 2 a wrong pair sets off mischief while the two socks are face up:
- 🐈 Kitten week: the kitten swaps two rolled-up socks.
- 🐦 Magpie week: the row with the most rolled-up socks hops one place along.
- ⛈️ Storm week: thunder pulls the rain cloud 2 s closer (or the kitten comes).
- 🌀 Chaos week (5+): any of the three.
Week 1 stays calm, but from Thursday the kitten pounces on slips. Baskets get one extra pair from week 2
(the 5x5 basket holds 25 socks). Logic: `SL.SEASONS`, `SL.mischief` in js/rules.js; animation `playMischief` in js/game.js.
