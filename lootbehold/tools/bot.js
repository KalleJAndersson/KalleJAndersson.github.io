/* Finds a pile (seed) and a toughness per level and prints js/levels.js. A level is kept when a careful player can keep
 * all three hearts (found by many tries), and about as many hearts are left as they should be for an ordinary player. */
'use strict';
var R = require('../js/rules.js');
function play(o, wild, rand) {
  var g = R.create(o), guard = 0;
  while (!g.over && guard++ < 700) {
    var free = R.free(g), n = {}, up = {}, f = g.foe, soon = f.froze ? 9 : f.wait, hit = f.moves[f.move % f.moves.length] === 'hit';
    if (!free.length) break;
    g.belt.forEach(function (q) { n[q.kind] = (n[q.kind] || 0) + 1; }); free.forEach(function (q) { up[q.kind] = (up[q.kind] || 0) + 1; });
    var best = null, score = -1e9;
    free.forEach(function (q) {
      var have = n[q.kind] || 0, k = q.kind, s = have === 2 ? 60 : have + up[k] >= 3 ? 34 + have * 12 : have * 13 + up[k] * 4, need = 3 - have;
      if (k === R.SHIELD) s += g.shield ? -10 : hit && need <= soon ? 26 : 6; else if (k === R.POTION) s += g.hearts < R.HEARTS ? 24 : -8; else if (k === f.weak) s += 14; else if (k === f.strong) s -= 8; if (k === R.HAMMER && f.plate) s += 10;
      if (have === 0 && g.belt.length >= 5) s -= 30;
      if (have === 2 && k === R.POTION && g.hearts === R.HEARTS && g.belt.length < 5) s -= 45;
      for (var i = 0; i < g.things.length; i++) { var r = g.things[i]; if (!r.gone && r.z < q.z && R.covers(g, q, r)) s += 1.5; }
      s += rand() * wild; if (s > score) { score = s; best = q; }
    });
    R.pick(g, best.id);
  }
  return g;
}
function rate(o, rounds) { var rand = R.rng(5), won = 0, hearts = 0, three = 0, picks = 0; for (var i = 0; i < rounds; i++) { var g = play(o, 22, rand); picks += g.picks; if (g.won) { won++; hearts += g.hearts; if (g.hearts === 3) three++; } } return { won: won / rounds, hearts: hearts / rounds, three: three / rounds, picks: picks / rounds }; }
module.exports = { play: play, rate: rate };
if (require.main === module) {
  var out = [];
  for (var n = 1; n <= 36; n++) {
    var x = n > 30 ? n - 30 : 0, aim = x ? 1 : n < 3 ? 3 : Math.max(1.45, 2.95 - n * 0.05), best = null;
    for (var s = 1; s <= (n < 3 ? 1 : 3); s++) [1, 1.25, 1.5, 1.8, 2.1].forEach(function (hard) {
      if (n < 3 && hard !== 1) return;
      var o = { n: n, extra: x, seed: n * 1000 + s, hard: hard }, r = rate(o, 16);
      if (!r.three) { var rand = R.rng(9); for (var i = 0; i < 120 && !r.three; i++) if (play(o, 5 + i % 40, rand).hearts === 3) r.three = 0.001; }
      var cost = Math.abs(r.hearts - aim) + Math.max(0, Math.min(55, 22 + n) - r.picks) * 0.03 + (r.three < 0.06 ? 0.5 : 0);
      if (r.three && (!best || cost < best.cost)) best = { o: o, r: r, cost: cost };
    });
    if (!best) { console.error('level', n, 'has no seed'); process.exitCode = 1; out.push([n * 1000 + 1, 0.7]); continue; }
    var p = R.plan(n, x);
    console.error(x ? 'X' + x : n, p.foes.join('+'), 'things', p.n, 'kinds', p.kinds, 'hard', best.o.hard, 'won', best.r.won.toFixed(2), 'hearts', best.r.hearts.toFixed(2), 'three', best.r.three.toFixed(2), 'picks', best.r.picks.toFixed(0));
    out.push([best.o.seed, best.o.hard]);
  }
  console.log('/* Written by tools/bot.js: [the pile (seed), how tough the monsters are] per level, then X1 to X6. */\n(function (root) {\n  var LEVELS = ' + JSON.stringify(out) + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS; else root.LEVELS = LEVELS;\n})(this);');
}
