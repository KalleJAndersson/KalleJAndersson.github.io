/* How rounds go for players of different skill: node icetomeetyou/tools/bot.js [rounds]
 * slow: how fast the finger follows, 0 to 1. off: how many blocks it misses by. */
'use strict';
var R = require('../js/rules.js');
// Where the boat should be: under the ball that lands first, or under an animal if there is time.
function bot(g, r, m, off) {
  var b = null, t = 9, i, o, x, k; g.balls.forEach(function (q) { if (q.held || q.vy <= 0) return; k = (R.BOAT - q.y) / q.vy; if (k > 0 && k < t) { t = k; b = q; } });
  if (b) { x = b.x + b.vx * t; while (x < 0 || x > R.W) x = x < 0 ? -x : 2 * R.W - x; if (b !== m.b) { m.b = b; m.e = (r() + r() - 1) * off * 2; } x += m.e; } else x = R.W / 2;
  for (i = 0; i < g.falls.length; i++) { o = g.falls[i]; k = (R.BOAT - o.y) / 3.2; if (k < t - 0.35) x = o.x; }
  return x;
}
function run(seed, quick, off, max) { var g = R.newGame(seed), r = R.rng(seed * 13 + 1), m = {}, n = 0; while (!g.over && g.t < max) { if (n++ % 8 === 0) g.want += (bot(g, r, m, off) - g.want) * quick; R.step(g, R.STEP); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 16;
  [[0.5, 0.2], [0.2, 0.6], [0.13, 0.9], [0.09, 1.1], [0.05, 1.4]].forEach(function (s) {
    var a = []; for (var i = 1; i <= n; i++) a.push(run(i, s[0], s[1], 500));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    console.log('player ' + s + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  rows ' + mid(function (g) { return g.rows; }) + '  freed ' + mid(function (g) { return g.freed; }) + '  crew ' + mid(function (g) { return g.most; }) + '  chain ' + mid(function (g) { return g.best; }));
  });
}
module.exports = run; run.bot = bot;
