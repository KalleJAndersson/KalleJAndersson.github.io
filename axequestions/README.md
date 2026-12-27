# Axe Questions Later

A small survival game for one player. By day a beaver chops trees, mines rocks and picks berries on an island and
makes better tools. Everything that was taken comes back as a ghost at night, right where it stood: seven trees are
seven tree ghosts. So the player decides how hard the night gets.

- **Controls**: touch anywhere and pull to walk, let go to chop what is near. The axe hits ghosts by itself, also
  while walking. Computer: arrow keys or WASD, or hold the mouse button; 1 to 4 make things and pick gifts, Esc pauses.
- **Make**: a better axe, wood on the fire (ghosts are slow in its light), a pie (two hearts), a squirrel that throws cones.
- **Gifts**: one of three every morning and in every chest. Chests cost coins, which ghosts drop.
- **Old Oak**: every fourth night. The red circle shows where it stomps.

## Points

What the leaderboard counts is made to reward skill, not luck or patience:

1. Only two things give points: ghosts put to rest (tree 10, rock 15, berry 3, crystal 25, wisp 5, Old Oak 150) and
   nights lived through (50, and 25 more without a scratch). Both are multiplied by the number of the night.
   Loot, coins, chests and tools give none.
2. Taking more gives more points, but only to those who beat what they woke up. Ghosts that are left at dawn give nothing.
3. Every island has the same number of trees, rocks, bushes, crystals and chests at the same distances from the fire.
   Only the directions differ.
4. Gifts are always a choice of three, dealt from a pack in which every gift comes up equally often. Chests cost the same for all.
5. Days and nights have a fixed length and the ghosts grow faster than any axe, so waiting or grinding does not pay.

`node axequestions/tools/bot.js` plays rounds with computer players of different skill and prints their points. Change a
number in `js/rules.js` and run it again: players should stay in the same order, with little spread within one player.
A test keeps the order.

Code: `js/rules.js` (no DOM), `js/art.js` (pictures drawn in code), `js/game.js` (screens, steering, drawing, sound).
Prototype: no daily run, badges or guide yet.
