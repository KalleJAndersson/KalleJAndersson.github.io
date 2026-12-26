/* How rounds go for players of different skill: node bearminimum/tools/bot.js [rounds] [most seconds] */
'use strict';
var R = require('../js/rules.js');
// pause: seconds between two moves
function round(seed, o, max) {
  var g = R.newGame(seed), r = R.rng(seed * 31 + 7), wait = 1; g.moves = 0;
  while (!g.over && g.t < max) { wait -= R.STEP; if (wait <= 0) { R.bot(g, r, o.slip, o.smart, o.keep); g.moves++; wait = o.pause * (0.6 + r() * 0.8); } R.step(g, R.STEP); g.events.length = 0; }
  return g;
}
var WHO = { child: { pause: 2.4, slip: 0.12, smart: false, keep: 100 }, new: { pause: 1.8, slip: 0.04, smart: false, keep: 300 }, good: { pause: 1.1, slip: 0.01, smart: true, keep: 1200 }, shy: { pause: 1.1, slip: 0.01, smart: true, keep: 60 }, expert: { pause: 0.65, slip: 0, smart: true, keep: 2500 }, machine: { pause: 0.35, slip: 0, smart: true, keep: 4000 } };
if (require.main === module) {
  var n = +process.argv[2] || 24, max = +process.argv[3] || 900;
  Object.keys(WHO).forEach(function (k) {
    var a = []; for (var i = 1; i <= n; i++) a.push(round(i, WHO[k], max));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    console.log(k + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  depth ' + mid(function (g) { return g.deep; }) + '  tucked ' + mid(function (g) { return g.tucked; }) + '  best sack ' + mid(function (g) { return g.best; }) + '  dark ' + a.filter(function (g) { return g.why === 'dark'; }).length + '/' + n);
  });
}
module.exports = round; round.WHO = WHO;
