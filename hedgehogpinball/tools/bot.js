/* How rounds go for players of different skill: node hedgehogpinball/tools/bot.js [rounds] [timing 0-1] */
'use strict';
var R = require('../js/rules.js');
function round(seed, sharp, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7), i = 0; while (!g.over && g.t < max) { if (i++ % 5 === 0) R.bot(g, sharp, r); R.step(g, R.STEP); } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 24;
  (process.argv[3] ? [+process.argv[3]] : [0, 0.4, 0.7, 1]).forEach(function (s) {
    var a = []; for (var i = 1; i <= n; i++) a.push(round(i, s, 900));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    console.log('timing ' + s + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  night ' + mid(function (g) { return g.night; }) + '  best x ' + mid(function (g) { return g.best; }));
  });
}
module.exports = round;
