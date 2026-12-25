/* How runs go for players of different skill: node dayforknight/tools/bot.js [rounds]
 * miss: how far off a tap is on average, in seconds. forget: how often the second jump is forgotten or made by mistake. */
'use strict';
var R = require('../js/rules.js'), P = require('../js/plan.js');
function run(seed, miss, forget, max) {
  var g = R.newGame(seed), r = R.rng(seed * 77 + 5), todo = null, second = 0, on = null, foes = 0, lost = 0;
  function off() { return (r() + r() + r() - 1.5) * 1.6 * miss; }
  while (!g.over && g.t < max) {
    if (g.on && (g.on !== on || !todo && g.time !== foes)) { on = g.on; foes = g.time; todo = P.plan(g); second = 0; if (todo) { if (todo.lost) { lost++; if (miss === 0) run.lost.push(seed + '@' + Math.round(g.x)); } todo.x += off() * R.speed(g.x); if (r() < forget) todo.after = todo.after ? 0 : 0.3; } }
    if (todo && g.on && g.x >= todo.x) { if (R.jump(g)) { second = todo.after ? g.t + Math.max(0.05, todo.after + off()) : 0; todo = null; on = null; } }
    if (second && g.t >= second) { R.jump(g); second = 0; }
    R.step(g, R.STEP); if (g.ride) { todo = null; on = null; second = 0; }
  }
  g.lost = lost; return g;
}
run.lost = [];
if (require.main === module) {
  var n = +process.argv[2] || 20;
  [[0, 0], [0.04, 0.01], [0.07, 0.04], [0.1, 0.1], [0.14, 0.2]].forEach(function (s) {
    var a = []; for (var i = 1; i <= n; i++) a.push(run(i, s[0], s[1], 600));
    function mid(f) { var l = a.map(f).sort(function (x, y) { return x - y; }); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); }
    console.log('miss ' + s + '  secs ' + mid(function (g) { return g.t; }) + '  metres ' + mid(function (g) { return g.x; }) + '  score ' + mid(function (g) { return g.score; }) + '  mult ' + mid(function (g) { return g.most; }) + '  asleep ' + mid(function (g) { return g.asleep; }));
  });
  console.log('impossible places: ' + (run.lost.join(' ') || 'none'));
}
module.exports = run;
