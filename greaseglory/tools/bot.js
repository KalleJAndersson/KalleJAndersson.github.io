/* Plays a job for the balance numbers: looks a few swipes ahead and likes room, alike neighbours and parts the car wants. */
'use strict';
var R = require('../js/rules.js'), N = R.N, D = ['left', 'down', 'right', 'up'];
function worth(cells, want) {
  var s = 0, i;
  for (i = 0; i < N * N; i++) {
    var q = cells[i]; if (!q) { s += 7; continue; } if (q.k !== 'part') { s += q.k === 'tape' ? 14 : 0; continue; }
    var near = 0; R.near(i).forEach(function (j) { var r = cells[j]; if (r && r.k === 'part' && r.c === q.c) { if (r.t === q.t) near += 3; else if (Math.abs(r.t - q.t) === 1) near += 1; } }); s += near;
    if (q.rust) s -= 5;
    want.forEach(function (w) { if (w.c === q.c && !q.rust) { if (w.t === q.t) s += 60; else if (q.t < w.t) s += Math.pow(2, q.t) * 1.6; else s -= 12; } });
  }
  return s;
}
function look(cells, want, depth) {
  var best = -1e9;
  D.forEach(function (d) { var r = R.slide(cells, d); if (!r) return; var v = r.merges.length * 3 + (depth > 1 ? look(r.cells, want, depth - 1) * 0.96 : worth(r.cells, want)); if (v > best) best = v; });
  return best > -1e8 ? best : worth(cells, want) - 60;
}
function play(o, depth) {
  var g = R.create(o), guard = 0;
  while (!g.over && guard++ < 1500) {
    if (R.stuck(g)) break;
    var want = R.shown(g), best = '', score = -1e9;
    D.forEach(function (d) { var r = R.slide(g.cells, d); if (!r) return; var v = r.merges.length * 3 + (depth > 1 ? look(r.cells, want, depth - 1) : worth(r.cells, want)); if (v > score) { score = v; best = d; } });
    if (best) { R.swipe(g, best); continue; }
    var low = -1; g.cells.forEach(function (q, i) { if (q && q.k !== 'vice' && (low < 0 || (q.t || 0) < (g.cells[low].t || 0))) low = i; }); R.lift(g, low);
  }
  return g;
}
module.exports = { play: play };
if (require.main === module) {
  // Prints js/levels.js: swipes in the tank, swipes left for two and for three stars.
  var out = [];
  for (var n = 1; n <= 36; n++) {
    var x = n > 30 ? n - 30 : 0, o = { n: n, extra: x, seed: n * 7919 + 13 }, a = play(o, 1), b = play(o, 3), c = play(o, 2), used = [a, b, c].filter(function (g) { return g.won; }).map(function (g) { return g.swipes - g.hensOff; }).sort(function (p, q) { return p - q; });
    if (!used.length) { console.error('job', n, 'was not finished by any bot', a.done, b.done, c.done); process.exitCode = 1; out.push([999, 0, 0]); continue; }
    var mid = used[Math.floor(used.length / 2)], fuel = Math.ceil(mid * 1.45 + 5), left = fuel - used[0];
    out.push([fuel, Math.round(left * 0.3), Math.round(left * 0.62)]);
    console.error(x ? 'X' + x : n, 'needs', a.need.map(function (q) { return R.KINDS[q.c][0] + q.t; }).join(' '), 'used', used.join('/'), 'tapes', b.tapes, 'best', b.best, out[out.length - 1].join(' '));
  }
  console.log('/* Written by tools/bot.js: [swipes in the tank, left for 2 stars, left for 3 stars] per job, then X1 to X6. */\n(function (root) {\n  var LEVELS = ' + JSON.stringify(out) + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS; else root.LEVELS = LEVELS;\n})(this);');
}
