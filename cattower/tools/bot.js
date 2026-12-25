/* How rounds go for players of different skill, and how high it pays to build: node cattower/tools/bot.js [rounds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, sharp, stop, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7), i = 0; while (!g.over && g.t < max) { if (i++ % 4 === 0) R.bot(g, sharp, r, stop); R.step(g, R.STEP); } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 24, one = process.argv[3];
  (one ? [+one] : [0, 0.4, 0.7, 0.9]).forEach(function (s) {
    [0, 10, 16, 24, 99].forEach(function (stop) {
      var a = []; for (var i = 1; i <= n; i++) a.push(round(i, s, stop, 900));
      function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
      console.log('aim ' + s + ' saves at ' + stop + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  tower ' + mid(function (g) { return g.tower; }) + '  highest ' + mid(function (g) { return g.high; }) + '  purrs ' + mid(function (g) { return g.most; }));
    });
  });
}
module.exports = round;
