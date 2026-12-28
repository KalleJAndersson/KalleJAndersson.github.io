/* How rounds go for players of different skill: node brassdismissed/tools/bot.js [rounds] [most seconds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, sharp, clever, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7); while (!g.over && g.t < max) { R.bot(g, sharp, clever, r); R.step(g, R.STEP); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 15, max = +process.argv[3] || 900;
  [[0, false], [0.3, false], [0.5, false], [0.7, true], [0.85, true], [1, true]].forEach(function (p) {
    var a = []; for (var i = 1; i <= n; i++) a.push(round(i, p[0], p[1], max));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    var h = []; for (i = 1; i <= n; i++) h.push(round(i, p[0], p[1], 75)); h = h.map(function (g) { return g.score; }).sort(function (x, y) { return x - y; });
    console.log('sharp ' + p[0] + (p[1] ? ', clever' : '') + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  wave ' + mid(function (g) { return g.wave; }) + '  perfect% ' + mid(function (g) { return 100 * g.perfect / g.thrown; }) + '  top x' + mid(function (g) { return g.top; }) + '  after 75 s: ' + h[n >> 1]);
  });
}
module.exports = round;
