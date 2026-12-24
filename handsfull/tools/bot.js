/* Finds a seed per level and prints js/levels.js. A level is kept when a careful player can keep all three hearts
 * (found by many tries), and it is about as hard as it should be for a player who only looks at what is on top. */
'use strict';
var R = require('../js/rules.js');
function play(o, wild, rand) {
  var g = R.create(o), guard = 0;
  while (!g.over && guard++ < 400) {
    var free = R.free(g), n = {}, up = {};
    if (!free.length) break;
    g.tray.forEach(function (q) { n[q.kind] = (n[q.kind] || 0) + 1; }); free.forEach(function (q) { up[q.kind] = (up[q.kind] || 0) + 1; });
    var best = null, score = -1e9;
    free.forEach(function (q) {
      var have = n[q.kind] || 0, s = have === 2 ? 100 : have + up[q.kind] >= 3 ? 50 + have * 10 : have * 12 + up[q.kind] * 4;
      if (q.tie >= 0 && !g.things[q.tie].gone) { var k = g.things[q.tie].kind; s += (n[k] ? n[k] * 10 : -14); }
      s += g.things.filter(function (r) { return !r.gone && r.z < q.z && R.covers(g, q, r); }).length * 1.5;
      s += rand() * wild; if (s > score) { score = s; best = q; }
    });
    R.pick(g, best.id);
  }
  return g;
}
// What an ordinary round looks like: share won, hearts left on average.
function rate(o, rounds) { var rand = R.rng(5), won = 0, hearts = 0, three = 0; for (var i = 0; i < rounds; i++) { var g = play(o, 14, rand); if (g.won) { won++; hearts += g.hearts; if (g.hearts === 3) three++; } } return { won: won / rounds, hearts: hearts / rounds, three: three / rounds }; }
module.exports = { play: play, rate: rate };
if (require.main === module) {
  var out = [];
  for (var n = 1; n <= 36; n++) {
    var x = n > 30 ? n - 30 : 0, aim = x ? 0.9 : n < 4 ? 3 : Math.max(1.3, 2.9 - n * 0.05), best = null;
    for (var s = 1; s <= (n < 4 ? 1 : 14); s++) {
      var o = { n: n, extra: x, seed: n * 1000 + s }, r = rate(o, 24);
      if (!r.three) { var rand = R.rng(9); for (var i = 0; i < 250 && !r.three; i++) if (play(o, 10 + i % 50, rand).hearts === 3) r.three = 0.001; }
      if (r.three && (!best || Math.abs(r.hearts - aim) < Math.abs(best.r.hearts - aim))) best = { s: o.seed, r: r };
    }
    if (!best) { console.error('level', n, 'has no seed'); process.exit(1); }
    var p = R.plan(n, x);
    console.error(x ? 'X' + x : n, 'things', p.n, 'kinds', p.k, 'seed', best.s, 'won', best.r.won.toFixed(2), 'hearts', best.r.hearts.toFixed(2), 'three', best.r.three.toFixed(2));
    out.push(best.s);
  }
  console.log('/* Written by tools/bot.js: the pile (seed) of each level, then X1 to X6. */\n(function (root) {\n  var LEVELS = ' + JSON.stringify(out) + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS; else root.LEVELS = LEVELS;\n})(this);');
}
