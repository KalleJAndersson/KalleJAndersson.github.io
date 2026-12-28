/* ⚔️ Duels (Kalle, 28 Dec 2026): play a round and send it to a friend, who gets exactly the same board. You take turns, so nobody has to be
 * there at the same time. The page is duel.html (shared/duelpage.js), the rules of a whole duel are in the mailbox (vp worker/duels.js).
 *
 * This file: which games, and when a round is over (no DOM, so Node can test it).
 *
 * The game runs in a frame, as in King of the Hill: <game>/?hill=<round>, with an empty save where a run is kept between visits
 * (battlemode.js). The page puts the seed of the board in the frame's window.BOARD_SEED and presses the game's own start button.
 *
 * NEW GAME: "duel": true in its game.json (shared/tools/games.js writes GAMES from it), see _template/README.md.
 *   [folder, title, the button that starts it when that is not #playBtn or #startBtn]
 * Not possible: games where the board depends on the size of the screen (Milky Wash), on what the player has saved (Moo Meets Quack), or
 * where a round isn't made from a seed (Dust Bunny, Fish in a Fish).
 * Save: "mb.duel" = { code, n, score, at, done }: the round being played, so that leaving it is not a way to get another try. */
(function (root) {
  'use strict';
  var SECS = 180; // the longest a round can take
  var QUIET = 1.5, GRACE = 3; // seconds without a round before it is over; how old a reported result may be then
  var GAMES = [
    ['slothinahurry', 'Sloth in a Hurry'],
    ['allinonebasket', 'All in One Basket'],
    ['bankholiday', 'Bank Holiday'],
    ['bearminimum', 'Bear Minimum'],
    ['bubblesqueak', 'Bubble & Squeak'],
    ['cattower', 'Cat Tower'],
    ['congatulations', 'Conga-tulations'],
    ['cottoncandy', 'Cotton Candy Toss'],
    ['crumbsafterdark', 'Crumbs After Dark'],
    ['dayforknight', 'Day for Knight'],
    ['doorsandsnores', 'Doors & Snores'],
    ['dumplings', 'Pleat & Steam'],
    ['fauxpaws', 'Faux Paws'],
    ['flapjacks', 'Flapjack Weather'],
    ['hedgehogpinball', 'Hedgehog Pinball'],
    ['icetomeetyou', 'Ice to Meet You'],
    ['jamjar', 'Jam Jar Jumble'],
    ['littlebigbang', 'Little Big Bang'],
    ['paradice', 'Paradice'],
    ['picnic', 'Picnic Pack', '#classicBtn'],
    ['royalflush', 'Royal Flush'],
    ['shorething', 'Shore Thing'],
    ['squeakypeek', 'Squeaky Peek'],
    ['saycheese', 'Say Cheese, Eric!'],
    ['highdrama', 'High Drama'],
    ['brassdismissed', 'Brass Dismissed'],
    ['molesindisguise', 'Moles in Disguise'],
    ['pizzalanded', 'The Pizza Has Landed']
  ];
  function game(folder) { return GAMES.filter(function (g) { return g[0] === folder; })[0] || null; }
  function button(folder) { return (game(folder) || [])[2] || '#playBtn,#startBtn'; }

  // Follows one round. tick(dt, now): seconds since the last time, and the game's RoundNow() (null: no round is going on).
  // round(score): the game says a round or a part of it is over. result: null until it is all over, then the score.
  function watch(secs) {
    var w = { left: secs || SECS, begun: false, score: 0, result: null }, quiet = 0, told = null, age = 0;
    w.round = function (s) { if (w.begun && w.result === null && isFinite(s) && s >= 0) { told = Math.floor(s); age = 0; } };
    w.tick = function (dt, now) {
      if (w.result !== null) return;
      age += dt;
      if (now !== null && now !== undefined && isFinite(now)) { w.begun = true; quiet = 0; w.score = Math.max(0, Math.floor(now)); } else if (w.begun) quiet += dt;
      if (!w.begun) return;
      w.left = Math.max(0, w.left - dt);
      // What the game said last counts more than what was seen on the way: something can be lost, or added, at the very end.
      if (quiet && told !== null && age <= GRACE) w.score = told;
      if (quiet >= QUIET || !w.left) w.result = w.score;
    };
    return w;
  }
  // In full as far as there is room: 1,234,567 against 1,234,566 must not look equal.
  function points(n) { return n >= 1e8 ? (n / 1e6).toFixed(1) + 'M' : Math.round(n).toLocaleString('en'); }

  var api = { SECS: SECS, GAMES: GAMES, game: game, button: button, watch: watch, points: points };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Duel = api;
})(typeof self !== 'undefined' ? self : this);
