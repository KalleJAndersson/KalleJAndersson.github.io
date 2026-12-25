/* How rounds go for players of different skill: node paradice/tools/bot.js [rounds]
 * greedy: takes the most points at once and rolls all dice that do not match; else the thinking player with a slip now and then. */
'use strict';
var R = require('../js/rules.js');
function round(seed, sharp) {
  var g = R.newGame(seed), r = R.rng(seed * 31 + 7);
  while (!g.over) {
    R.roll(g);
    if (sharp === 'greedy') { while (g.throws < 3) { var n = {}, top = 0; R.values(g).forEach(function (v) { n[v] = (n[v] || 0) + 1; if (!top || n[v] > n[top]) top = v; }); g.dice.forEach(function (d) { d.keep = d.v === top; }); if (!R.roll(g)) break; } var b = -1, w = -1; R.me(g).plots.forEach(function (p, i) { if (p.built || p.goat) return; var x = R.worth(R.me(g), i, R.values(g)); if (x > w) { w = x; b = i; } }); R.build(g, b); continue; }
    for (;;) { var t = R.think(g, sharp, r); if (t.build !== undefined) { R.build(g, t.build); break; } if (t.wish !== undefined) { R.wish(g, t.wish); continue; } g.dice.forEach(function (d, i) { d.keep = t.keep[i]; }); R.roll(g); }
  }
  return g.players[0];
}
if (require.main === module) {
  var n = +process.argv[2] || 20;
  ['greedy', 0, 0.6, 1].forEach(function (s) { var a = []; for (var i = 1; i <= n; i++) a.push(round(i, s)); function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[0], l[n >> 1], l[n - 1]].join(' / '); } console.log(s, ' score', mid(function (p) { return p.score; }), ' goats', mid(function (p) { return p.goats; }), ' best plot', mid(function (p) { return p.most; })); });
}
module.exports = round;
