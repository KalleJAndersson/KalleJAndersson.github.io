/* How rounds go for players of different skill: node slothinahurry/tools/bot.js [rounds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, sharp, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7), i = 0; while (!g.over && g.t < max) { if (i++ % 4 === 0) R.bot(g, sharp, r); R.step(g, R.STEP); } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 60;
  [0, 0.4, 0.7, 0.9, 1].forEach(function (s) {
    var a = [], why = {}; for (var i = 1; i <= n; i++) { var g = round(i, s, 600); a.push(g); why[g.why] = (why[g.why] || 0) + 1; }
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    console.log('timing ' + s + '  secs ' + mid(function (g) { return g.t; }) + '  metres ' + mid(function (g) { return g.dist; }) + '  score ' + mid(function (g) { return g.score; }) + '  best x ' + mid(function (g) { return g.best; }) + '  ' + JSON.stringify(why));
  });
}
module.exports = round;
