/* How rounds go for players of different skill: node bankholiday/tools/bot.js [rounds] [most seconds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, sharp, hands, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7); while (!g.over && g.t < max) { R.bot(g, sharp, hands, r); R.step(g, R.STEP); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 9, max = +process.argv[3] || 900;
  [[0.1, 1.5], [0.5, 2.5], [0.8, 4], [0.95, 6], [1, 9]].forEach(function (s) {
    var a = []; for (var i = 1; i <= n; i++) a.push(round(i, s[0], s[1], max));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    console.log('sharp ' + s[0] + ', ' + s[1] + ' moves a second  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  flights ' + mid(function (g) { return g.flight; }) + '  best bank ' + mid(function (g) { return g.bestBank; }) + '  chain ' + mid(function (g) { return g.bestChain; }));
  });
}
module.exports = round;
