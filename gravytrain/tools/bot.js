/* Plays The Gravy Train for the balance numbers. pace: seconds between two taps (0.4 is a quick player, 0.9 a calm one). */
'use strict';
var R = require('../js/rules.js');
function act(g) {
  var i, s;
  for (i = 0; i < 4; i++) if (g.plates[i] && g.seats.some(function (q) { return R.matches(g.plates[i], q); })) return R.serve(g, i, -1);
  if (g.cups && R.tea(g, -1) >= 0) return 1;
  if (g.gravy >= R.SWEETS && g.seats.some(function (q) { return R.here(q) && q.wait < q.max * 0.35; })) return R.pour(g);
  for (i = 0; i < g.pans.length; i++) if (g.pans[i] && R.heat(g.pans[i]) === 'burnt') return R.lift(g, i);
  var open = g.seats.filter(function (q) { return R.here(q) && q.plate; }).sort(function (a, b) { return a.wait - b.wait; });
  function need(k) { return open.filter(function (q) { return q.main === k; }).length - g.plates.filter(function (p) { return p && p.main === k; }).length; }
  for (i = 0; i < g.pans.length; i++) { var q = g.pans[i]; if (q && R.heat(q) === 'done' && need(q.k) > 0) { var r = R.lift(g, i); if (r) return r; } }
  for (i = 0; i < open.length; i++) { s = open[i]; if (need(s.main) - g.pans.filter(function (p) { return p && p.k === s.main && R.heat(p) !== 'burnt'; }).length > 0) { if (R.cook(g, s.main) >= 0) return 1; } }
  for (i = 0; i < 4; i++) { var p = g.plates[i]; if (!p) continue; s = open.filter(function (q) { return R.fits(p, q) && p.sides.length < q.sides.length; })[0]; if (s) { var x = s.sides.filter(function (y) { return p.sides.indexOf(y) < 0; })[0]; if (R.side(g, x) >= 0) return 1; } }
  for (i = 0; i < 4; i++) if (g.plates[i] && !g.seats.some(function (q) { return R.fits(g.plates[i], q); }) && g.plates.every(Boolean)) return R.serve(g, i, -1);
  return 0;
}
function play(o, pace) { var g = R.create(o), wait = 1, dt = 0.05, guard = 0; while (!g.over && guard++ < 20000) { R.tick(g, dt); g.ev.length = 0; wait -= dt; if (wait <= 0 && !g.over) wait = act(g) ? pace : 0.1; } return g; }
module.exports = { play: play };
if (require.main === module) for (var n = 1; n <= 36; n++) {
  var x = n > 30 ? n - 30 : 0, line = '';
  [0.4, 0.65, 0.9, 1.2].forEach(function (pace) { var g = play({ n: n, extra: x, seed: n * 7919 + 13 }, pace); line += '  ' + pace + ': ' + (g.won ? g.hearts + '♥' : 'lost') + ' ' + g.clock.toFixed(0) + 's ' + g.points + (pace === 0.65 ? ' broken ' + g.broken + ' pours ' + g.pours : ''); });
  var c = R.create({ n: n, extra: x, seed: n * 7919 + 13 }); console.log((x ? 'X' + x : n) + ' guests ' + c.total + ' [' + c.line.map(function (e) { return e.k[0] + e.k[1]; }).join(' ') + ']' + line);
}
