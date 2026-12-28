/* How rounds go for players of different skill: node pizzalanded/tools/bot.js [rounds] [most seconds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, sharp, max, why) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7); while (!g.over && g.t < max) { R.bot(g, sharp, r); R.step(g, R.STEP); if (why) g.events.forEach(function (e) { if (e.type === 'oops' || e.type === 'drop' || e.type === 'steal') why[e.why || e.type] = (why[e.why || e.type] || 0) + 1; }); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 15, max = +process.argv[3] || 900;
  [0, 0.3, 0.5, 0.7, 0.85, 1].forEach(function (p) {
    var a = [], why = {}; for (var i = 1; i <= n; i++) a.push(round(i, p, max, why));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    var h = []; for (i = 1; i <= n; i++) h.push(round(i, p, 75).score); h.sort(function (x, y) { return x - y; });
    console.log('sharp ' + p + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  pizzas ' + mid(function (g) { return g.done; }) + '  feather% ' + mid(function (g) { return 100 * g.feather / Math.max(1, g.done); }) + '  full% ' + mid(function (g) { return 100 * g.full / Math.max(1, g.done); }) + '  top x' + mid(function (g) { return g.top; }) + '  after 75 s: ' + h[n >> 1] + ' ' + JSON.stringify(why));
  });
}
module.exports = round;
