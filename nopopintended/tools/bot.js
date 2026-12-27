/* How rounds go for players of different skill: node nopopintended/tools/bot.js [rounds] [skill 0-1] */
'use strict';
var R = require('../js/rules.js');
function round(seed, skill, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7), mind = {}; while (!g.over && g.t < (max || 1500)) { R.bot(g, skill, r, mind); R.step(g, R.STEP); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 16;
  (process.argv[3] ? [+process.argv[3]] : [-1, 0, 0.3, 0.6, 0.85, 1]).forEach(function (s) {
    var a = []; for (var i = 1; i <= n; i++) { var g = s < 0 ? R.newGame(i) : null; if (g) { while (!g.over) { if (g.choice) R.choose(g, g.choice[0]); R.step(g, R.STEP); } } a.push(g || round(i, s)); }
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 3], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    console.log((s < 0 ? 'nobody   ' : 'skill ' + s).padEnd(10) + ' secs ' + mid(function (g) { return g.t; }) + '  place ' + mid(function (g) { return g.place; }) + '  score ' + mid(function (g) { return g.score; }) + '  slips% ' + mid(function (g) { return 100 * g.slips / (g.slips + g.torn || 1); }) + '  soap% ' + mid(function (g) { return 100 * R.whole(g); }) + '  drop% ' + mid(function (g) { return 100 * g.drop; }));
  });
}
module.exports = round;
