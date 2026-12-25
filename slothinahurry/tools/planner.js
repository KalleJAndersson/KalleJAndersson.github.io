/* Is every stretch of jungle possible? A player that thinks two vines ahead: node slothinahurry/tools/planner.js [rounds] [seconds] */
'use strict';
var R = require('../js/rules.js'), DT = 1 / 120;
function copy(g) {
  var c = Object.assign({}, g); c.end = 1e9; c.events = []; c.things = g.things.filter(function (o) { return o.x < g.x + 22; }).map(function (o) { return Object.assign({}, o); });
  c.vines = g.vines.filter(function (v) { return v.x < g.x + 26; }).map(function (v) { return Object.assign({}, v); }); if (g.on) c.on = c.vines.filter(function (v) { return v.id === g.on.id; })[0]; return c;
}
function value(g) { return g.over ? -1e6 : g.score + g.x * 4 - g.sleep * 160 + Math.hypot(g.vx, g.vy) * 3 + (g.on ? 60 : 0) + g.combo * 30; }
// From hanging: every moment to let go, and how long to wait before holding again.
function plan(g, deep, wide) {
  var best = { v: -1e9 }, c = copy(g), i, t = 0, ways = [];
  while (t < 3 && !c.over && c.on) {
    if (Math.round(t / DT) % wide === 0 && c.vx > 0 && R.angle(c) > 0.1) [0.12, 0.4, 0.75].forEach(function (wait) {
      var h = copy(c), w = wait; R.release(h);
      for (i = 0; i < 260 && !h.over && !h.on; i++) { w -= DT; if (w <= 0) R.press(h); R.step(h, DT); }
      ways.push({ v: value(h), t: t, wait: wait, g: h });
    });
    R.step(c, DT); t += DT;
  }
  ways.sort(function (a, b) { return b.v - a.v; });
  ways.slice(0, deep ? 6 : 1).forEach(function (w) { var v = deep && w.g.on ? w.v * 0.3 + plan(w.g, deep - 1, 12).v : w.v; if (v > best.v) best = { v: v, t: w.t, wait: w.wait }; });
  return best;
}
function round(seed, max) {
  var g = R.newGame(seed), p = null, t = 0; R.begin(g);
  while (!g.over && g.t < max) {
    if (g.on && !p) { p = plan(g, 1, 8); t = 0; }
    if (g.on && p && t >= p.t - 1e-6) { var w = p.wait; R.release(g); p = null; for (var i = 0; i < 260 && !g.over && !g.on; i++) { w -= DT; if (w <= 0) R.press(g); R.step(g, DT); } continue; }
    R.step(g, DT); t += DT; if (!g.on && p) p = null;
  }
  return g;
}
if (require.main === module) for (var s = 1; s <= (+process.argv[2] || 8); s++) { var g = round(s, +process.argv[3] || 150); console.log(s, g.why || 'still going', Math.round(g.t) + ' s', g.dist + ' m', g.score, 'x' + g.best); }
module.exports = round;
