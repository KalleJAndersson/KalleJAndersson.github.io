/* How rounds go for players of different skill: node bubblesqueak/tools/bot.js [rounds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, sees, sharp, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7); while (!g.over && g.shots < (max || 600)) { if (g.phase === 'ready') { if (g.cheese && R.depth(g) >= 11) R.cheese(g); R.shoot(g, R.aim(g, r, sees, sharp)); } else R.step(g, 0.5); g.events.length = 0; } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 10;
  [[1, 0], [4, 0.2], [8, 0.6], [20, 1], [60, 1]].forEach(function (p) {
    var a = []; for (var i = 1; i <= n; i++) a.push(round(i, p[0], p[1]));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[0], l[n >> 1], l[n - 1]].join(' / '); }
    console.log('sees ' + p[0] + ' sharp ' + p[1] + '  shots ' + mid(function (g) { return g.shots; }) + '  score ' + mid(function (g) { return g.score; }) + '  chain ' + mid(function (g) { return g.best; }) + '  mice ' + mid(function (g) { return g.mice; }) + '  cleared ' + mid(function (g) { return g.clears; }));
  });
}
module.exports = round;
