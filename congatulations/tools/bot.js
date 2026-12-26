/* How rounds go for players of different skill: node congatulations/tools/bot.js [rounds] [most seconds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, sharp, stop, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7); while (!g.over && g.t < max) { R.bot(g, sharp, r, stop); R.step(g, R.STEP); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 24, max = +process.argv[3] || 900;
  [0.6, 0.8, 0.92, 1].forEach(function (s) {
    [4, 9, 15, 24].forEach(function (stop) {
      var a = []; for (var i = 1; i <= n; i++) a.push(round(i, s, stop, max));
      function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
      console.log('looks up ' + s + ', taxi from ' + stop + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  taxis ' + mid(function (g) { return g.cabs; }) + '  longest ' + mid(function (g) { return g.longest; }));
    });
  });
}
module.exports = round;
