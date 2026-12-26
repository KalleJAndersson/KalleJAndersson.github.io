/* How rounds go for players of different skill: node crumbsafterdark/tools/bot.js [rounds] [most seconds] */
'use strict';
var R = require('../js/rules.js');
function round(seed, o, max) { var g = R.newGame(seed), r = R.rng(seed * 31 + 7); while (!g.over && g.t < max) { R.bot(g, r, o.care, o.night, o.all); R.step(g, R.STEP); g.events.length = 0; } return g; }
var WHO = { careless: { care: 0.2 }, new: { care: 0.55 }, 'new, dark': { care: 0.55, night: true }, good: { care: 0.85 }, 'good, dark': { care: 0.85, night: true }, 'sharp, dark': { care: 1, night: true }, 'sharp, light, all': { care: 1, all: true }, 'sharp, dark, all': { care: 1, night: true, all: true } };
if (require.main === module) {
  var n = +process.argv[2] || 24, max = +process.argv[3] || 900;
  Object.keys(WHO).forEach(function (k) {
    var a = []; for (var i = 1; i <= n; i++) a.push(round(i, WHO[k], max));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    console.log(k + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  room ' + mid(function (g) { return g.room; }) + '  slices ' + mid(function (g) { return g.ate; }) + '  in the dark ' + mid(function (g) { return g.inDark; }) + '  boo ' + mid(function (g) { return g.booed; }) + '  seen ' + mid(function (g) { return g.spotted; }));
  });
}
module.exports = round; round.WHO = WHO;
