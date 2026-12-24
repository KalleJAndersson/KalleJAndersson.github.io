/* Makes js/levels.js: node gnomeadvantage/tools/make-levels.js > gnomeadvantage/js/levels.js
 * Every free kick is tried with a grid of kicks (end point, bend, moment) against a dog waiting left,
 * middle and right. The part that goes in says how hard it is. Run it again after a change in rules.js. */
'use strict';
var R = require('../js/rules.js');
// The curve has to fit on a phone held upright, since the player draws it there.
function fits(st, k) { for (var u = 0.1; u < 1; u += 0.1) { var p = R.at(st, k, u); if (Math.abs(p.x) > 0.136 * (p.z + 13.85) - 0.1) return false; } return true; }
function ease(st) {
  var worst = 1, straight = 0, sum = 0;
  [-1.5, 0, 1.5].forEach(function (home) {
    var hit = 0, all = 0, plain = 0;
    (st.m || st.p || st.g.some(function (g) { return g[0] === 'j'; }) ? [0, 1.3, 2.9] : [0]).forEach(function (t) {
      for (var x = -3.45; x <= 3.5; x += 0.46) for (var y = 0.25; y < 2.7; y += 0.4) for (var b = -3; b <= 3; b += 0.75) { var k = { x: x, y: y, bend: b }; all++; if (fits(st, k) && R.run(st, k, home, t).done === 'goal') { hit++; if (!b) plain++; } }
    });
    worst = Math.min(worst, hit / all); sum += hit / all / 3; straight += plain;
  });
  return { worst: worst, mean: sum, straight: straight };
}
// The bell can be hit when the dog waits in at least two of the three places.
function bell(st) {
  return [-1.5, 0, 1.5].filter(function (h) {
    for (var b = -3; b <= 3; b += 0.5) for (var t = 0; t < 4; t += 0.5) { var k = { x: st.c[0], y: st.c[1], bend: b }, s = R.run(st, k, h, t); if (fits(st, k) && s.done === 'goal' && s.bell) return true; }
    return false;
  }).length > 1;
}
function f(x) { return +x.toFixed(2); }
function wall(r, kinds, n, mid, z) { var out = [], gap = 0.86, half = gap * (n - 1) / 2, x = R.clamp(mid, -2.75 + half, 2.75 - half) - half; for (var i = 0; i < n; i++) { var k = kinds[Math.floor(r() * kinds.length)]; out.push([k, f(x + i * gap), f(z + (r() - 0.5) * 0.3), f(r() * 6)]); } return out; }
function make(n, k, r) {
  var x = n > 30 ? 1 : (n - 1) / 29, z = n > 30 ? 5 : Math.floor((n - 1) / 6), side = r() < 0.5 ? -1 : 1;
  var st = { b: f(n < 3 ? 0 : (r() - 0.5) * 2.5), v: f(1.3 + 2 * x + r() * 0.3), g: [] }, mid = st.b * 0.5 + (r() - 0.5) * 2.4;
  if (n === 1) st.g = k ? wall(r, ['s'], k + 1, side * 0.9, 9) : [];
  else if (z === 0) st.g = wall(r, ['s'], 2 + Math.floor(r() * 2), mid, 9);
  else if (z === 1) st.g = wall(r, ['t', 't', 's'], 3 + Math.floor(r() * 2), mid, 9);
  else if (z === 2) st.g = wall(r, ['j', 'j', 't'], 3 + Math.floor(r() * 2), mid, 9);
  else { st.g = wall(r, z === 3 ? ['s', 't', 's'] : ['s', 't', 'j'], 3 + Math.floor(r() * 2), z === 3 ? 0 : mid, 9); if (z === 3 || r() < 0.4) st.m = [f(1.1 + r() * 0.9), f(0.8 + r() * 0.6)]; }
  if (z >= 3 && r() < 0.35 || n > 30) { st.g.push(['w', f(R.clamp(-mid + (r() - 0.5), -2.6, 2.6)), 12.6, 0]); }
  if (z === 4 && k % 2 || n > 30 && k % 3) st.p = 1;
  st.c = [f(side * (2.75 + r() * 0.3)), r() < 0.55 ? 2 : 0.6];
  return st;
}
function level(n) {
  var r = R.rng(n * 7411 + 3), stages = [], count = n > 30 ? 6 : n === 1 ? 3 : n < 7 ? 4 : n < 19 ? 5 : 6, eases = [], x = n > 30 ? 1 : (n - 1) / 29, low = 0.21 - 0.14 * x, high = 0.6 - 0.48 * x, tries = 0;
  for (var k = 0; k < count; k++) for (;;) {
    if (++tries > 6000) throw Error('level ' + n);
    var st = make(n, k, r), e;
    if (!bell(st)) continue;
    e = ease(st);
    if (n > 1 && (e.worst < Math.max(0.01, low * 0.2) || e.mean < low || e.mean > high)) continue;
    stages.push(st); eases.push(e.mean); break;
  }
  if (process.env.SHOW) console.error((n > 30 ? 'X' + (n - 30) : n) + ': ' + eases.map(function (e) { return Math.round(e * 100); }).join(' ') + '  (' + tries + ' tried)');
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
      console.log('/* Made by tools/make-levels.js. Do not edit by hand. */\n(function (root) {\n  var L = [\n' + L.map(function (l) { return '    ' + JSON.stringify(l).replace(/"([a-z])":/g, '$1:').replace(/"/g, "'"); }).join(',\n') + '\n  ];\n  if (typeof module !== \'undefined\' && module.exports) module.exports = L; else root.LEVELS = L;\n})(typeof window !== \'undefined\' ? window : this);');
    });
  });
}
