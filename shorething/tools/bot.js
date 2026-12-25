/* How rounds go for players of different skill: node shorething/tools/bot.js [rounds]
 * longest: the longest word the player finds; sees: the share of the everyday words that comes to mind. */
'use strict';
var R = require('../js/rules.js'), dict = R.dictionary(require('../js/words.js'));
function round(seed, longest, sees) { var g = R.newGame(seed, dict), r = R.rng(seed * 31 + 7); while (!g.over && g.n < 400) { var l = R.find(g, longest, sees, r); if (l) R.play(g, l); else R.dig(g); } return g; }
if (require.main === module) {
  var n = +process.argv[2] || 12;
  [[4, 0.01], [5, 0.03], [6, 0.08], [7, 0.3], [10, 1]].forEach(function (p) {
    var a = []; for (var i = 1; i <= n; i++) a.push(round(i, p[0], p[1]));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[0], l[n >> 1], l[n - 1]].join(' / '); }
    console.log('longest ' + p[0] + ' sees ' + p[1] + '  words ' + mid(function (g) { return g.n; }) + '  score ' + mid(function (g) { return g.score; }) + '  best word ' + a[0].best.word);
  });
}
module.exports = round;
