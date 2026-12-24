/* Makes js/levels.js: node nothingbutnest/tools/make-levels.js > nothingbutnest/js/levels.js
 * Every nest is tried with a grid of throws (angle, power, moment). The part that goes in says how hard
 * the nest is, and each level has its own range. Run it again after a change in rules.js. */
'use strict';
var R = require('../js/rules.js');
var ANGLES = [], POWERS = [];
for (var a = -160; a <= -20; a += 2) ANGLES.push(a * Math.PI / 180);
for (var p = 0.04; p <= 1; p += 0.04) POWERS.push(p);
// every: 1 for the whole grid, 7 for a quick look
function ease(st, every) {
  var moves = st.n[2] || st.o, times = moves ? [0, 0.9, 1.7, 2.8] : [0], hit = 0, clean = 0, all = 0, i = 0;
  times.forEach(function (t) { ANGLES.forEach(function (a) { POWERS.forEach(function (p) { if (i++ % every) return; all++; var b = R.run(st, a, p, t); if (b.done === 'in') { hit++; if (!b.touched) clean++; } }); }); });
  return { hit: hit / all, clean: clean / all };
}
function f(x) { return +x.toFixed(2); }
function pick(r, list) { return list[Math.floor(r() * list.length)]; }
// what a level may put in the way
function parts(n) {
  if (n > 30) return [['branch', 'owl'], ['shroom', 'wind'], ['swing', 'branch'], ['owl', 'wind'], ['swing', 'shroom'], ['swing', 'owl', 'wind']][n - 31];
  var z = Math.floor((n - 1) / 6);
  return [n < 3 ? [] : ['branch'], ['shroom'], ['wind'], ['swing'], ['owl']][z];
}
function make(n, k, r) {
  var z = Math.floor((n - 1) / 6), use = parts(n).slice(), st = { s: f(1.6 + r() * 5.8), n: [f(1.35 + r() * 6.3), f(3.6 + r() * 5.6), 0, 0] };
  if (n === 1) { st.s = 4.5; st.n[0] = [6.8, 2.2, 7][k]; st.n[1] = [8, 7, 5.6][k]; }
  if (n > 7 && n < 31 && z > 1 && k % 2) use.push(pick(r, ['branch', 'shroom']));        // something known beside the new thing
  use.forEach(function (u) {
    if (u === 'swing') { var room = Math.min(st.n[0] - 1.2, R.W - 1.2 - st.n[0]); if (room < 0.8) { st.n[0] = f(3 + r() * 3); room = Math.min(st.n[0] - 1.2, R.W - 1.2 - st.n[0]); } st.n[2] = f(Math.min(room, 0.9 + r() * 1.3)); st.n[3] = f(0.9 + r() * 0.6 + (n > 30 ? 0.3 : 0)); }
    if (u === 'wind') st.w = f((r() < 0.5 ? -1 : 1) * (2 + r() * (n > 30 ? 5 : 3.5)));
    if (u === 'branch') { var left = r() < 0.5, l = 2.2 + r() * 2.3, y = f(5 + r() * 5); st.b = [left ? [0, y, f(l), f(y - 0.5 + r() * 0.8)] : [R.W, y, f(R.W - l), f(y - 0.5 + r() * 0.8)]]; }
    if (u === 'shroom') { st.m = []; for (var i = 0; i < (n > 9 || n > 30 ? 2 : 1); i++) st.m.push([f(0.9 + r() * 7.2), f(4.5 + r() * 5.5)]); }
    if (u === 'owl') st.o = [[f(3.6 + r() * 1.8), f(5 + r() * 4), f(1.8 + r() * 0.9), f(0.8 + r() * 0.7)]];
  });
  return st;
}
function ok(st) {       // nothing on top of anything else
  var n = st.n, near = function (x, y, d) { return Math.hypot(x - st.s, y - R.START_Y) < 2.6 || (Math.abs(x - n[0]) < d + Math.abs(n[2]) && Math.abs(y - n[1]) < 1.9); };
  if (Math.hypot(n[0] - st.s, n[1] - R.START_Y) < 4) return false;
  if (st.m && (st.m.some(function (m) { return near(m[0], m[1], 2.1); }) || (st.m[1] && Math.hypot(st.m[0][0] - st.m[1][0], st.m[0][1] - st.m[1][1]) < 2))) return false;
  if (st.o && Math.abs(st.o[0][1] - n[1]) < 1.8) return false;
  if (st.o && n[2] && st.o[0][1] < n[1]) return false;
  return !(st.b || []).some(function (b) {
    for (var k = 0; k <= 1; k += 0.2) { var x = b[0] + (b[2] - b[0]) * k, y = b[1] + (b[3] - b[1]) * k; if (near(x, y, 1.6) || (st.m || []).some(function (m) { return Math.hypot(m[0] - x, m[1] - y) < 1.4; }) || (st.o && Math.abs(st.o[0][1] - y) < 1.5)) return true; }
    return false;
  });
}
function level(n) {
  var r = R.rng(n * 9176 + 5), stages = [], count = n > 30 ? 6 : n === 1 ? 3 : n < 7 ? 4 : n < 19 ? 5 : 6, eases = [], spent = 0, x = n > 30 ? 1 : (n - 1) / 29;
  var low = 0.034 - 0.017 * x, high = 0.085 - 0.045 * x;
  for (var k = 0; k < count; k++) {
    var best = null, tries = 0;
    for (;;) {
      var st = make(n, k, r), last = stages[k - 1]; tries++; spent++;
      if (tries > 4000) throw Error('no nest for level ' + n);
      if (n > 1 && (!ok(st) || (last && Math.hypot(last.n[0] - st.n[0], last.n[1] - st.n[1]) < 2.2 && tries < 3000))) continue;
      if (n > 1 && tries < 3500) { var q = ease(st, 7).hit; if (q < low * 0.7 || q > high * 1.3) continue; }
      var e = ease(st, 1);
      if (n === 1 || (e.hit >= low && e.hit <= high && e.clean > 0.0025)) { best = st; eases.push(e.hit); break; }
    }
    if (!best.n[2]) best.n = best.n.slice(0, 2);
    stages.push(best);
  }
  if (process.env.SHOW) console.error((n > 30 ? 'X' + (n - 30) : n) + ': ' + eases.map(function (e) { return (e * 100).toFixed(1); }).join(' ') + '  (' + spent + ' tried)');
  return stages;
}
// four processes share the levels (about a minute)
if (process.argv[2]) { var mine = {}; for (var n = +process.argv[2]; n <= 36; n += 4) mine[n] = level(n); console.log(JSON.stringify(mine)); }
else {
  var all = {}, open = 4;
  [1, 2, 3, 4].forEach(function (k) {
    require('child_process').execFile(process.execPath, [__filename, k], function (err, so, se) {
      if (err) throw err;
      process.stderr.write(se); Object.assign(all, JSON.parse(so));
      if (--open) return;
      var L = []; for (var n = 1; n <= 36; n++) L.push(all[n]);
      console.log('/* Made by tools/make-levels.js. Do not edit by hand. */\n(function (root) {\n  var L = [\n' + L.map(function (l) { return '    ' + JSON.stringify(l).replace(/"/g, ''); }).join(',\n') + '\n  ];\n  if (typeof module !== \'undefined\' && module.exports) module.exports = L; else root.LEVELS = L;\n})(typeof window !== \'undefined\' ? window : this);');
    });
  });
}
