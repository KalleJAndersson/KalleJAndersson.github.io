/* How rounds go for players of different skill: node milkywash/tools/bot.js [rounds] [most seconds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, sharp, tidy, max, w, h) { var g = R.newGame(seed, w, h), r = R.rng(seed * 31 + 7); while (!g.over && g.t < max) { R.bot(g, sharp, tidy, r); R.step(g, R.STEP); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 15, max = +process.argv[3] || 600;
  [['phone', 390, 664], ['computer', 1280, 720]].forEach(function (s) {
    [[0.1, false], [0.5, false], [0.5, true], [0.8, true], [1, true]].forEach(function (p) {
      var a = []; for (var i = 1; i <= n; i++) a.push(round(i, p[0], p[1], max, s[1], s[2]));
      function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
      console.log(s[0] + ', sharp ' + p[0] + (p[1] ? ', tidy' : '') + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  wave ' + mid(function (g) { return g.wave; }) + '  pairs ' + mid(function (g) { return g.pairs; }) + '  top x' + mid(function (g) { return g.top; }));
    });
  });
}
module.exports = round;
