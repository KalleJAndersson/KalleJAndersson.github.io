/* How rounds go for players of different skill: node doorsandsnores/tools/bot.js [rounds]
 * slow: how long they look and think, 1 is quick. wrong: how often a tap is a mistake. */
'use strict';
var R = require('../js/rules.js'), THINK = { key: 1.6, match: 0.9, order: 1.2, count: 2.6, dark: 1.2, shadow: 1.1 };
function run(seed, slow, wrong, max) {
  var g = R.newGame(seed), r = R.rng(seed * 5 + 3), k = null, wait = 0, id, l;
  while (!g.over && g.t < max) {
    if (!g.room.open) { if (R.lock(g) !== k) { k = R.lock(g); wait = (THINK[k.type] * slow + (k.type === 'order' ? k.len * 0.25 * slow : k.type === 'count' ? k.what.length * 0.7 * slow : 0)) * (0.7 + r() * 0.8) + 0.3; } wait -= 0.05; if (wait <= 0) { id = R.answer(g); if (r() < wrong / (k.type === 'count' && id !== 'ok' ? 99 : 1)) { l = R.targets(g); id = l[Math.floor(r() * l.length)].id; } R.tap(g, id); wait = 0.22 + 0.16 * slow * (0.6 + r()); if (k.type === 'dark' && id === 'lamp') wait += 0.7 * slow; } }
    R.step(g, 0.05); g.events.length = 0;
  }
  return g;
}
if (require.main === module) {
  var n = +process.argv[2] || 20;
  [[0.7, 0], [1, 0.03], [1.5, 0.06], [2.2, 0.1], [3.2, 0.15]].forEach(function (s) {
    var a = []; for (var i = 1; i <= n; i++) a.push(run(i, s[0], s[1], 900));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    console.log('player ' + s + '  secs ' + mid(function (g) { return g.t; }) + '  score ' + mid(function (g) { return g.score; }) + '  doors ' + mid(function (g) { return g.doors; }) + '  clean ' + mid(function (g) { return g.most; }));
  });
}
module.exports = run;
