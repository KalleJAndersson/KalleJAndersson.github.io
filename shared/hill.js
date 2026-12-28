/* 👑 King of the Hill (herre på täppan; Kalle, 26 Dec 2026): 4 to 10 players, one goes out each round until one is left. The page is hill.html.
 *
 * Everyone plays the same game at the same time, in a frame inside the page. The best score in the round counts, also one that is still
 * going on when the time is up (the game's RoundNow(), as in squad battles). The lowest score goes out. Same score: whoever got there first stays.
 * Whoever has left is out as well, and then nobody else has to go that round.
 *
 * This file has the rules (no DOM, so Node can test them). A match is one plain object that the host sends to everyone, so another
 * phone can take over as the host when the first one leaves: what the computer players do follows from the match and the clock alone.
 *   { id, seed, one: '' for a new game every round or a folder, n: the round, phase: 'ready' | 'play' | 'count' | 'out' | 'over', game, secs, seats, last }
 *   seat = { id, name, look, bot: 0 for a person, 1 easy, 2 medium, 3 hard, score, at: seconds into the round when it got there,
 *            sum: places so far added up, tops: rounds as number one, close: rounds as the last one to stay, out: the round they went out, place, left }
 *
 * NEW GAME with an unlimited score: "hill" in its game.json (shared/tools/games.js writes GAMES from it) and RoundNow() in the game.
 *   [folder, title, seconds, [easy, medium, hard], the button that starts it when that is not #playBtn or #startBtn, the most the game can give]
 *   easy, medium, hard: what a computer player usually has when the time is up. They are worked out from the
 *   real players' scores (vp data/scores.json), the games' own bots (<game>/tools) and what tapping about gives; vp data/scores.json
 *   hill.typical collects what real players get in a round, to set them better.
 * Save: "mb.hill" = { games, first, second, third, ten, hard, close, real, last } (note() below), "mb.hill.wait" = [results the mailbox has not heard about]. */
(function (root) {
  'use strict';
  var LEAST = 4, MOST = 10, REAL = 4; // REAL: people it takes for points
  var TIMES = { ready: 9, count: 4, out: 7 }; // seconds; count: the most the last scores may take
  var LEVELS = ['', 'Easy', 'Medium', 'Hard'];
  var BOTS = ['Rusty', 'Bolt', 'Gizmo', 'Cog', 'Zip', 'Beep', 'Nut', 'Tinny', 'Zapp', 'Clank', 'Dot', 'Pixel'];
  var LOOKS = ['🐻', '🦊', '🐸', '🐰', '🐷', '🐼', '🐯', '🐔', '🐮', '🐵', '🐨', '🦁', '🐶', '🐱', '🐭', '🦉', '🦔', '🐺', '🐐', '🐤'];
  var GAMES = [
    ['hedgehogpinball', 'Hedgehog Pinball', 75, [12000, 30000, 60000]],
    ['slothinahurry', 'Sloth in a Hurry', 60, [500, 2200, 7000]],
    ['cattower', 'Cat Tower', 90, [500, 1800, 4500]],
    ['shorething', 'Shore Thing', 75, [800, 2800, 7000]],
    ['bubblesqueak', 'Bubble & Squeak', 60, [8000, 20000, 36000]],
    ['paradice', 'Paradice', 90, [60, 140, 260]],
    ['dayforknight', 'Day for Knight', 60, [120, 600, 2200]],
    ['icetomeetyou', 'Ice to Meet You', 60, [350, 1500, 5000]],
    ['fauxpaws', 'Faux Paws', 75, [300, 900, 1800]],
    ['doorsandsnores', 'Doors & Snores', 75, [500, 1700, 4500]],
    ['congatulations', 'Conga-tulations', 75, [700, 2800, 7500]],
    ['bearminimum', 'Bear Minimum', 75, [1500, 5000, 14000]],
    ['crumbsafterdark', 'Crumbs After Dark', 75, [1200, 2800, 5200]],
    ['bankholiday', 'Bank Holiday', 75, [1200, 2400, 4000]],
    ['allinonebasket', 'All in One Basket', 75, [150, 800, 2600]],
    ['milkywash', 'Milky Wash', 75, [4000, 12000, 30000]],
    ['dustbunny', 'Dust Bunny', 60, [450, 1100, 2200]],
    ['fishinafish', 'Fish in a Fish', 75, [150, 450, 950]],
    ['backseatgrandma', 'Backseat Grandma', 90, [1.4, 2.4, 4.2]],
    ['littlebigbang', 'Little Big Bang', 75, [1500, 4500, 10000]],
    ['moomeetsquack', 'Moo Meets Quack', 90, [120, 350, 750]],
    ['royalflush', 'Royal Flush', 75, [350, 900, 2200]],
    ['todyefor', 'To Dye For', 90, [250, 550, 1000]],
    ['udda-ut', 'Odd Duck Out', 60, [5000, 9000, 12500], '#go-alone', 14500],
    ['cottoncandy', 'Cotton Candy Toss', 75, [500, 1500, 3000]],
    ['mazerunner', 'Mind the Maze', 90, [900, 2200, 4000]],
    ['find-dermot-2', 'Find Dermo: Hide & Seek Party', 90, [1200, 3200, 5500], '#btn-solo', 7800],
    ['poppost', 'Pop Post', 75, [350, 900, 1700]],
    ['flapjacks', 'Flapjack Weather', 75, [150, 450, 1100]],
    ['jamjar', 'Jam Jar Jumble', 75, [70, 160, 280]],
    ['sockline', 'Sock Line', 75, [130, 330, 650]],
    ['squeakypeek', 'Squeaky Peek', 75, [700, 1800, 3500]],
    ['dumplings', 'Pleat & Steam', 90, [12, 28, 50]],
    ['picnic', 'Picnic Pack', 75, [70, 200, 450], '#classicBtn'],
    ['hedgelight', 'Hedgelight', 75, [750, 1200, 1700], '#freeBtn'],
    ['sneezerocket', 'Germ Rocket', 60, [90, 170, 290]],
    ['chillhill', 'Chill Hill', 75, [250, 600, 1100]],
    ['kernelpanic', 'Kernel Panic', 90, [120, 400, 850]],
    ['saycheese', 'Say Cheese, Eric!', 75, [2500, 5800, 9100]],
    ['highdrama', 'High Drama', 75, [1500, 3200, 4200]],
    ['brassdismissed', 'Brass Dismissed', 75, [3500, 6000, 7400]],
    ['molesindisguise', 'Moles in Disguise', 75, [1500, 2000, 2900]],
    ['pizzalanded', 'The Pizza Has Landed', 75, [350, 700, 900]]
  ];

  function hash(text) { var h = 2166136261; for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0; }
  function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) >>> 0; var t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function button(folder) { return game(folder)[4] || '#playBtn,#startBtn'; }
  function game(folder) { return GAMES.filter(function (g) { return g[0] === folder; })[0] || GAMES[0]; }

  // The game of round n when every round has a new one: all of them once before one comes back.
  function draw(seed, n) { return GAMES.map(function (g) { return g[0]; }).sort(function (a, b) { return hash(seed + a) - hash(seed + b); })[(n - 1) % GAMES.length]; }

  // people and bots: [{ id, name, look, bot }]. Returns a match in its first round.
  function start(id, seed, one, who) {
    var m = { id: id, seed: seed, one: one || '', n: 0, phase: 'ready', game: '', secs: 0, last: [], of: who.length, seats: who.slice(0, MOST).map(function (p) {
      return { id: p.id, name: p.name, look: p.look, bot: p.bot || 0, score: 0, at: 0, sum: 0, tops: 0, close: 0, out: 0, place: 0, left: false };
    }) };
    return next(m);
  }
  function next(m) {
    m.n++; m.phase = 'ready'; m.last = [];
    m.game = m.one || draw(m.seed, m.n); m.secs = game(m.game)[2];
    m.seats.forEach(function (s) { s.score = 0; s.at = 0; });
    return m;
  }
  function alive(m) { return m.seats.filter(function (s) { return !s.place; }); }

  // What a computer player has t seconds into the round: { score, at }. It climbs in steps, like someone who plays.
  function bot(m, s, t) {
    var g = game(m.game), r = rng(hash(m.seed + ' ' + s.id + ' ' + m.n)), T = g[2];
    var luck = Math.exp((r() + r() + r() - 1.5) * 0.75), end = Math.min(g[5] || Infinity, g[3][s.bot - 1] * luck), from = 3 + r() * 4, step = 1.6 + r() * 2.6, up = 0.9 + r() * 0.7;
    var worth = function (k) { var x = end * Math.pow(Math.min(1, k * step / (T - from)), up); return end >= 3000 ? Math.floor(x / 10) * 10 : end >= 400 ? Math.floor(x / 5) * 5 : Math.floor(x); };
    var k = Math.max(0, Math.floor((Math.min(t, T) - from) / step)), score = worth(k);
    while (k > 0 && worth(k - 1) === score) k--;
    return { score: score, at: score ? Math.round((from + k * step) * 10) / 10 : 0 };
  }
  function bots(m, t) { alive(m).forEach(function (s) { if (s.bot) { var b = bot(m, s, t); s.score = b.score; s.at = b.at; } }); }

  // Best first. Whoever left is last, then the score, then who got there first, then the places before, and then the seed decides.
  function order(m) {
    return alive(m).sort(function (a, b) {
      return a.left - b.left || b.score - a.score || (a.score ? a.at - b.at : 0) || a.sum - b.sum || hash(m.seed + a.id) - hash(m.seed + b.id);
    });
  }
  // The round is over: who goes out. Returns them. The match goes on to 'out', or 'over' when one is left.
  function settle(m) {
    var list = order(m), gone = list.filter(function (s) { return s.left; });
    if (gone.length === list.length) gone = gone.slice(1);
    if (!gone.length) gone = list.slice(-1);
    var stay = list.length - gone.length;
    list.forEach(function (s, i) { s.sum += i; });
    list[0].tops++;
    if (stay > 1) list[stay - 1].close++; // the last one to stay
    gone.forEach(function (s) { s.place = list.indexOf(s) + 1; s.out = m.n; });
    m.last = list.map(function (s) { return [s.id, s.score]; });
    if (stay === 1) { list[0].place = 1; m.phase = 'over'; } else m.phase = 'out';
    return gone;
  }
  // Only computer players left: nobody has to wait for them.
  function rush(m) {
    while (m.phase !== 'over' && alive(m).every(function (s) { return s.bot; })) { next(m); bots(m, m.secs); settle(m); }
    return m;
  }
  function real(m) { return m.seats.filter(function (s) { return !s.bot; }).length; }
  function results(m) { return m.seats.slice().sort(function (a, b) { return a.place - b.place; }); }

  // Counts a finished match for the badges (shared/trophies.js). st: "mb.hill" or null, id: the player's seat. Returns the new one.
  function note(st, m, id) {
    var s = m.seats.filter(function (x) { return x.id === id; })[0], o = Object.assign({ games: 0, first: 0, second: 0, third: 0, ten: 0, hard: 0, close: 0, real: 0, last: '' }, st);
    if (!s || !s.place || o.last === m.id) return o;
    o.last = m.id; o.games++; o.close += s.close;
    if (s.place <= 3) { o[['first', 'second', 'third'][s.place - 1]]++; if (real(m) >= REAL) o.real++; }
    if (s.place === 1 && m.seats.length === MOST) o.ten++;
    if (s.place === 1 && m.seats.filter(function (x) { return x.bot === 3; }).length >= 3) o.hard++;
    return o;
  }

  var api = { LEAST: LEAST, MOST: MOST, REAL: REAL, TIMES: TIMES, LEVELS: LEVELS, BOTS: BOTS, LOOKS: LOOKS, GAMES: GAMES, POINTS: [3, 2, 1], game: game, button: button, draw: draw, start: start, next: next, alive: alive, bot: bot, bots: bots,
    order: order, settle: settle, rush: rush, real: real, results: results, note: note, hash: hash, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Hill = api;
})(typeof self !== 'undefined' ? self : this);
