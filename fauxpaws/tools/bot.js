/* What a copy is worth for hands of different skill, and how rounds go: node fauxpaws/tools/bot.js [rounds]
 * wobble: how far off the line is, in hundredths of the canvas. smooth: 1 forgets every detail, 0 none. */
'use strict';
var R = require('../js/rules.js');
function hand(pts, wobble, smooth, r) {
  var n = pts.length, w = Math.round(smooth * n / 12), a = [], i, k, x, y, f = [], out; for (i = 0; i < 5; i++) f.push([r() * 6.3, r() * 6.3, (r() + 0.5) * wobble * 0.7, (r() + 0.5) * wobble * 0.7]);
  for (i = 0; i < n; i++) { x = y = 0; for (k = -w; k <= w; k++) { x += pts[(i + k + n) % n][0]; y += pts[(i + k + n) % n][1]; } a.push([x / (2 * w + 1), y / (2 * w + 1)]); }
  out = a.map(function (p, j) { var u = j / n * 6.283, dx = 0, dy = 0; f.forEach(function (q, m) { dx += Math.sin(u * (m + 1) + q[0]) * q[2]; dy += Math.sin(u * (m + 1) + q[1]) * q[3]; }); return [p[0] * 0.9 + 5 + dx, p[1] * 0.9 + 5 + dy]; });
  return out.slice(0, n - 2);
}
function run(seed, wobble, smooth, max) { var g = R.newGame(seed), r = R.rng(seed * 9 + 2); while (!g.over && g.t < max) { if (g.phase === 'draw' && g.left < g.job.draw - 4) R.finish(g, hand(R.wanted(g.job), wobble * (g.job.twist ? 1.25 : 1) * (0.7 + r() * 0.7), smooth, r)); R.step(g, 0.1); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 12, P = [[1, 0.1], [2, 0.3], [3.2, 0.5], [4.6, 0.8], [7, 1.2]], r = R.rng(3), oval = [], i; for (i = 0; i < 60; i++) oval.push([50 + Math.cos(i / 9.55) * 40, 50 + Math.sin(i / 9.55) * 40]);
  R.LIST.forEach(function (s) { console.log((s.id + '         ').slice(0, 10), s.tier, P.map(function (p) { var a = 0; for (var k = 0; k < 4; k++) a += R.compare(hand(s.pts, p[0], p[1], r), s.pts).pct; return Math.round(a / 4); }).join('  '), '  just an oval', R.compare(oval, s.pts).pct); });
  P.forEach(function (p) { var a = []; for (i = 1; i <= n; i++) a.push(run(i, p[0], p[1], 300)); function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); } console.log('hand ' + p + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  copies ' + mid(function (g) { return g.passed; }) + '  row ' + mid(function (g) { return g.best; })); });
}
module.exports = run; run.hand = hand;
