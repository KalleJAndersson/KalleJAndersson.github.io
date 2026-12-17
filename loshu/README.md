# The River Turtle

A cozy logic puzzle for phones, built on the oldest magic square there is. In the Chinese legend of the Lo Shu, a turtle climbed out of the flooding river Luo with a pattern of dots on its shell: the numbers one to nine in a three-by-three square where every row, column and diagonal adds up to fifteen. When the numbers were in balance, the river calmed.

Play it at `/loshu/` on the site, or open `index.html` locally (no build step, no network needed).

## How it plays

- **Set the stones**: put every stone from the tray on the turtle's shell so every row, column and both diagonals make the same sum. Tap a stone then a cell, or drag. Tap a placed stone to pick it up, drop it on another to swap.
- Live sums around the shell turn green when a line is right.
- **80 shells in 10 chapters**, each with exactly one answer (checked by the tests):
  1. *The Flooded Bank*: the classic 3×3, fewer stones given each time.
  2. *The Rice Terraces*: ripples (a ripple points at the smaller stone), other stone sets, and hidden sums.
  3. *The Tea Garden*: 4×4 shells of 16 stones (sum 34).
  4. *The Lantern Town*: yin and yang dots (white odd, black even), like the turtle's own shell.
  5. *The Turtle's Temple*: every clue at once, some with hidden sums.
  Part two, *the Upper River*, on 5×5 shells of 25 stones (sum 65):
  6. *The Bamboo Grove*: givens only, fewer each time.
  7. *The Crane Marsh*: ripples.
  8. *The Mountain Pass*: yin and yang dots.
  9. *The Cloud Library*: other stone sets, mostly hidden sums.
  10. *The River's Source*: every clue at once, hidden sums.
- **Story challenges**: every chapter ends with a villager's challenge (time limit, move par or no hints) that opens the next chapter.
- **Stars**: one for solving, one for no hints, one for staying within the move par.
- **The valley**: every star grows a lotus. Lotuses open 20 places (ferry dock, rice terraces, water wheel, tea garden, stone bridge, koi pond, pagoda, dragon boats, night market, bamboo grove, kite hill, mountain monastery…). Tea pays for them, and every place sends more pickers to the hills, who fill the tea basket while you are away (up to 12 hours). The flood sinks and the rain stops as you solve. The sky follows your real clock, with lanterns and fireflies at night.
- **Story challenges**: every chapter ends with a challenge from someone in the valley, each with its own twist: beat the rising water (2 minutes), carry no stone twice (moves at most the par), finish before the tea cools (5 minutes), light the lanterns alone (no hints, par moves), and the turtle's own shell (hidden sum, no hints, 10 minutes). Beating a challenge opens the next chapter.
- **Daily race**: five shells every day, the same for everybody, from small to big. The clock runs only while a race shell is open; hints are free but add 30 seconds each. Finishing keeps your streak and puts your name on that day's leaderboard for ever ("immortal"). A calendar keeps every day's board, with a 👑 on the days you are on.
- **The turtle**: tap it in the river for old sayings, and a free hint every four hours (up to three held).
- **Wandering shells**: endless new shells for tea, once the first chapter is done.

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | Solver, puzzle maker, level recipes, board moves, stars, village economy, daily shell and streak. No DOM, so it runs in Node. |
| `js/levels.js` | The 80 shipped shells, made by `tools/build-levels.js`. Do not edit by hand. |
| `js/story.js` | The legend, chapter openings, tips and turtle sayings. |
| `js/scene.js` | The valley on a canvas. |
| `js/audio.js` | All sound, synthesized with Web Audio (plucked strings, river, rain, bells). |
| `js/board.js` | Race leaderboards: online through Supabase, or on this device plus friends' share links. |
| `js/board-config.js` | Supabase URL and public key for the online board. Empty = offline board. |
| `js/storage.js` | Save storage. Replace `window.LoShuStorage` to save to a file in a desktop build. |
| `js/ui.js` | Pages, the puzzle screen, tap and drag input. |
| `tests/rules.test.js` | `node loshu/tests/rules.test.js` checks every shell has one answer, the daily shells, streaks and the economy. |
| `tools/build-levels.js` | `node loshu/tools/build-levels.js` rebuilds `js/levels.js` from the recipes. |

For screenshots and testing, `?hour=21` fixes the time of day and `?play=tea-3` opens a shell directly.

## Wrapping for Steam later

Plain HTML, CSS and JavaScript with relative paths and no CDN, so the folder can be dropped into Electron or NW.js as-is.

## Turning on the online leaderboard

Without settings the race board lives on each phone, and friends merge boards by sending each other the link from the Race tab. For one board shared by every player:

1. Make a free project at supabase.com.
2. In its SQL editor, run:

```sql
create table turtle_race (
  id bigint generated always as identity primary key,
  day date not null,
  name text not null check (char_length(name) between 1 and 16),
  ms integer not null check (ms > 0),
  hints integer not null default 0 check (hints >= 0),
  total integer not null,
  created_at timestamptz not null default now()
);
create index turtle_race_day on turtle_race (day, total);
alter table turtle_race enable row level security;
create policy "anyone can read" on turtle_race for select using (true);
create policy "anyone can add a run for today" on turtle_race for insert
  with check (day between current_date - 1 and current_date + 1);
-- no update or delete policy: once on the board, a run stays for ever
```

3. Put the project URL and the public anon key in `js/board-config.js`.

Times are sent by the game itself, so a determined cheater could post a fake time. Fine for friends; a real launch would check runs on a server.
