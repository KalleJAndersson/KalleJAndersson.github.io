/* node axequestions/tools/bot.js [rounds] [player]   how far computer players of different skill get, and how much is luck */
'use strict';
var R = require('../js/rules.js');
var PLAYERS = {
  'first time': { greed: 5, dodge: 0.1, dull: false, pick: 'first' },
  'takes nothing': { greed: 0, dodge: 0.8 },
  'careful': { greed: 7, dodge: 0.8 },
  'good': { greed: 13, dodge: 0.8 },
  'very good': { greed: 17, dodge: 1 },
  'greedy, clumsy': { greed: 30, dodge: 0.2 }
};
function round(seed, o) {
  var g = R.newGame(seed);
  while (!g.over && g.t < 2400) { var m = R.bot(g, o); R.step(g, 1 / 30, m[0], m[1]); g.events.length = 0; }
  return g;
}
module.exports = { round: round, PLAYERS: PLAYERS };
if (require.main === module) {
  var n = +process.argv[2] || 60;
  Object.keys(PLAYERS).filter(function (k) { return !process.argv[3] || k === process.argv[3]; }).forEach(function (name) {
    var all = []; for (var s = 1; s <= n; s++) all.push(round(s * 7919, PLAYERS[name]));
    var pts = all.map(function (g) { return g.score; }).sort(function (a, b) { return a - b; }), mean = function (f) { return all.reduce(function (a, g) { return a + f(g); }, 0) / n; };
    console.log(name.padEnd(16), 'points: low', pts[n * 0.1 | 0], 'middle', pts[n / 2 | 0], 'high', pts[n * 0.9 | 0], '| day', mean(function (g) { return g.day; }).toFixed(1), '| minutes', (mean(function (g) { return g.t; }) / 60).toFixed(1), '| axe', mean(function (g) { return g.axe; }).toFixed(1), '| gifts', mean(function (g) { return g.offers; }).toFixed(1), '| last days', all.map(function (g) { return g.day; }).sort(function (a, b) { return a - b; }).join(' '));
  });
}
