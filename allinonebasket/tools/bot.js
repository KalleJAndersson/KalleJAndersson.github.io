/* How rounds go for players of different skill: node allinonebasket/tools/bot.js [rounds] [most seconds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, eggs, react, sharp, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7); while (!g.over && g.t < max) { R.bot(g, eggs, react, sharp, r); R.step(g, R.STEP); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 24, max = +process.argv[3] || 900;
  [[0.45, 0.4], [0.3, 0.7], [0.2, 0.9], [0.12, 1]].forEach(function (s) {
    [2, 5, 9].forEach(function (eggs) {
      var a = []; for (var i = 1; i <= n; i++) a.push(round(i, eggs, s[0], s[1], max));
      function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
      console.log('reacts in ' + s[0] + ', sharp ' + s[1] + ', wants ' + eggs + ' eggs  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  stretch ' + mid(function (g) { return g.rows[g.at].s; }) + '  fox ' + a.filter(function (g) { return g.why === 'fox'; }).length);
    });
  });
}
module.exports = round;
