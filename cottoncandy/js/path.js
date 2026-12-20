/*
 * Cotton Candy Toss: the Candy Path. 60 fixed levels on a map, Candy Crush style.
 *
 * Every level has its own seed, so a retry gets the same candy and the same holes
 * (learn it, then beat it). Three throws, all of them played; one star for the
 * quota, two and three stars for more. Six worlds of ten; every 5th level is a
 * boss; a level that unlocks a new hole shape opens with it. From level 6 each
 * level hands out free one-use powers instead of the run's shop.
 *
 * Quotas come from a curve fitted to tools/sim.js (a careful bot that plucks just
 * what sticks out); tests/path.test.js checks that bot earns 3 stars on every
 * level and a sloppy bot still clears the early ones.
 * No DOM: Node loads it with require('./path.js').
 */
(function (root) {
  'use strict';
  var CC = root.CC || (typeof require === 'function' ? require('./rules.js') : null);

  var COUNT = 60;
  var WORLDS = [
    { name: 'Sugar Meadow',   icon: '🍬', color: '#ff9ccf' },
    { name: 'Carousel Corner', icon: '🎠', color: '#ffc46b' },
    { name: 'Ferris Heights', icon: '🎡', color: '#8fd3ff' },
    { name: 'Lantern Lane',   icon: '🏮', color: '#c79bff' },
    { name: 'Storm Pier',     icon: '⛈️', color: '#7fb0c9' },
    { name: 'Grand Finale',   icon: '🎆', color: '#ffd84a' }
  ];
  var BOSS_ORDER = ['humid', 'spin', 'sour', 'blind', 'humid', 'spin', 'wind', 'sour', 'shrink', 'blind', 'wind', 'finale'];
  var GIFTS = ['peek', 'freezer', 'comb', 'shoehorn', 'newBin', 'pump', 'midas', 'doubleDip'];
  // how much a careful bot keeps of its usual score when a boss is on
  var BOSS_KEEP = { spin: 0.85, humid: 0.75, sour: 0.8, blind: 0.9, wind: 0.6, shrink: 0.5, finale: 0.48 };

  function roundFor(n) { return 1 + Math.round((n - 1) * 21 / (COUNT - 1)); }
  /** What a careful bot scores over three throws at this difficulty (fit to tools/sim.js). */
  function botThree(round, boss) { return 2250 * Math.pow(0.955, round - 1) * (boss ? BOSS_KEEP[boss] : 1); }

  // What the careful bot scores on each level (node cottoncandy/tools/path-calibrate.js). Empty: use the curve.
  var BOT = [2231, 2208, 2348, 2105, 1517, 1838, 1897, 1755, 1899, 1962, 1635, 1708, 1669, 1544, 1516, 1571, 1839, 1510, 1573, 1538, 1317, 1540, 1306, 1492, 1090, 1517, 1541, 1469, 1291, 1208, 1419, 1234, 1085, 1207, 1234, 1213, 1157, 1127, 904, 951, 1124, 780, 941, 960, 726, 1081, 915, 948, 983, 950, 1006, 936, 901, 941, 1086, 904, 963, 824, 952, 590];

  var LEVELS = [], featured = {};
  (function build() {
    var order = Object.keys(CC.SHAPE_UNLOCK);
    for (var n = 1; n <= COUNT; n++) {
      var round = roundFor(n);
      var boss = n % 5 === 0 ? BOSS_ORDER[n / 5 - 1] : null;
      var fresh = order.filter(function (k) { return CC.SHAPE_UNLOCK[k] <= round && !featured[k]; })[0];
      if (fresh && n > 1) featured[fresh] = n; else fresh = null;
      if (n === 1) { featured.circle = 1; fresh = 'circle'; }
      var f = 0.4 + 0.2 * (n - 1) / (COUNT - 1);         // 1 star: 40% of the bot's score at the start, 60% at the end
      var bot = BOT[n - 1] ? Math.min(BOT[n - 1], botThree(round, boss) * 1.15) : botThree(round, boss);
      var q1 = Math.round(bot * f / 10) * 10;
      var q2 = Math.round(bot * f * 1.3 / 10) * 10;
      var q3 = Math.round(Math.min(bot * f * 1.65, bot * 0.9) / 10) * 10;
      var gifts = [];
      if (n >= 6) gifts.push(GIFTS[(n - 6) % GIFTS.length]);
      if (boss && n >= 10) gifts.push(GIFTS[(n + 3) % GIFTS.length]);
      LEVELS.push({
        n: n, world: Math.floor((n - 1) / 10), round: round, boss: boss, shape: fresh,
        stars: [q1, q2, q3], gifts: gifts, seed: (n * 2654435761) >>> 0
      });
    }
  })();

  function level(n) { return LEVELS[n - 1]; }

  /** A ready-to-play state for level n (same shape as a run's round, plus state.path). */
  function start(n) {
    var d = level(n);
    var s = CC.newRun(d.seed);
    s.path = d;
    s.round = d.round;
    s.roundScore = 0;
    s.throwsPerRound = s.throwsLeft = CC.T.baseThrows;
    s.plucked = 0; s.swishes = 0;
    s.boss = d.boss;
    s.level = d.shape ? { name: 'Level ' + n, shape: d.shape } : null;
    s.quota = d.stars[0];
    s.powers = d.gifts.slice();
    s.coins = 0;
    s.nextHole = null;
    s.phase = 'aim';
    CC.newThrow(s);
    return s;
  }

  function starsFor(n, score) {
    var q = level(n).stars, k = 0;
    while (k < 3 && score >= q[k]) k++;
    return k;
  }

  // ---- progress: { stars: { n: 0..3 }, best: { n: score } }
  function unlocked(prog, n) { return n === 1 || (prog.stars[n - 1] || 0) > 0; }
  function record(prog, n, score) {
    var s = starsFor(n, score), was = prog.stars[n] || 0;
    if (s > was) prog.stars[n] = s;
    if (score > (prog.best[n] || 0)) prog.best[n] = score;
    return { stars: s, newStars: Math.max(0, s - was), best: prog.best[n] };
  }
  function totalStars(prog) { var t = 0; for (var k in prog.stars) t += prog.stars[k]; return t; }
  function nextLevel(prog) { for (var n = 1; n <= COUNT; n++) if (!prog.stars[n]) return n; return COUNT; }

  var api = { BOT: BOT, COUNT: COUNT, WORLDS: WORLDS, LEVELS: LEVELS, level: level, start: start, starsFor: starsFor,
    unlocked: unlocked, record: record, totalStars: totalStars, nextLevel: nextLevel, botThree: botThree };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CCPath = api;
})(this);
