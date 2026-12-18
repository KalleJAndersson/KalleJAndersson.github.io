// node tools/par.js [lake index]: finds a cheap bridge for each lake by starting from a dense
// "ground structure" and greedily removing beams while it still passes all three seasons.
// Prints the cost, so par / good / budget in rules.js can be set from it.
var R = require('../js/rules.js');
var G = R.GRID;
function dense(lake) {
  var L = Object.assign({}, lake, { budget: 1e9 });
  var b = R.newBuild(L), y = lake.left.y;
  var xs = []; for (var x = lake.left.x; x <= lake.right.x; x += G) xs.push(x);
  var pts = [];
  xs.forEach(function (x) {
    var yy = R.snap(lake.left.y + (lake.right.y - lake.left.y) * (x - lake.left.x) / (lake.right.x - lake.left.x));
    [0, -G, -2 * G, G].forEach(function (dy) { pts.push([x, yy + dy]); });
  });
  R.pinsOf(lake).forEach(function (p) { pts.push([p.x, p.y]); });
  var cands = [];
  for (var i = 0; i < pts.length; i++) for (var j = 0; j < pts.length; j++) {
    if (i === j) continue;
    var a = pts[i], c = pts[j];
    if (a[0] > c[0] || (a[0] === c[0] && a[1] >= c[1])) continue;
    var dx = Math.abs(c[0] - a[0]) / G, dy = Math.abs(c[1] - a[1]) / G;
    lake.materials.forEach(function (m) {
      var M = R.MATERIALS[m], len = Math.hypot(dx, dy) * G;
      if (len > M.maxLen) return;
      if (m === 'plank' && dy > dx * 0.6) return;
      if (m !== 'cable' && dx > 2 && dy > 0) return;
      if (m === 'cable' && Math.min(a[1], c[1]) > 64) return;
      cands.push([a[0], a[1], c[0], c[1], m]);
    });
  }
  return cands;
}
function tryBuild(lake, list) {
  var L = Object.assign({}, lake, { budget: 1e9 }), b = R.newBuild(L), kept = [];
  // grow from pins: keep adding beams that start at an existing node
  var left = list.slice(), progress = true;
  while (progress) {
    progress = false;
    for (var i = 0; i < left.length; i++) {
      var s = left[i];
      var r = R.findNode(b, s[0], s[1]) >= 0 ? R.addBeam(b, L, s[0], s[1], s[2], s[3], s[4]) :
        R.findNode(b, s[2], s[3]) >= 0 ? R.addBeam(b, L, s[2], s[3], s[0], s[1], s[4]) : null;
      if (r && (r.ok || r.reason)) { if (r.ok) kept.push(s); left.splice(i, 1); i--; progress = true; }
    }
  }
  return { b: b, list: kept, L: L };
}
function passes(lake, list) { var t = tryBuild(lake, list); return { ok: R.runAll(t.b, t.L).ok, cost: R.cost(t.b), list: t.list }; }
function prune(lake, start, rnd) {
  var cur = passes(lake, start);
  if (!cur.ok) return null;
  var list = cur.list, improved = true;
  while (improved) {
    improved = false;
    var order = list.map(function (s, i) { return i; }).sort(function (a, b) {
      function c(s) { return Math.hypot(s[2] - s[0], s[3] - s[1]) * R.MATERIALS[s[4]].price * (rnd ? 0.3 + rnd() : 1); }
      return c(list[b]) - c(list[a]);
    });
    for (var k = 0; k < order.length; k++) {
      var trial = list.filter(function (s, i) { return i !== order[k]; });
      var r = passes(lake, trial);
      if (r.ok && r.cost < cur.cost) { cur = r; list = r.list; improved = true; break; }
    }
  }
  return cur;
}
module.exports = { dense: dense, prune: prune, passes: passes };
if (require.main === module) {
  var which = process.argv[2] ? [+process.argv[2]] : R.LAKES.map(function (l, i) { return i; });
  which.forEach(function (i) {
    var lake = R.LAKES[i], t0 = Date.now();
    var best = prune(lake, dense(lake)), tries = +process.argv[4] || 0, rnd = R.rng(7 + i);
    for (var k = 0; k < tries; k++) {
      var r = prune(lake, best ? best.list.concat(dense(lake).filter(function () { return rnd() < 0.15; })) : dense(lake), rnd);
      if (r && (!best || r.cost < best.cost)) best = r;
    }
    console.log(i, lake.name, best ? 'cost ' + best.cost + ' beams ' + best.list.length : 'dense fails', 'budget', lake.budget, 'good', lake.good, 'par', lake.par, ((Date.now() - t0) / 1000).toFixed(1) + 's');
    if (best && process.argv[3]) console.log(JSON.stringify(best.list));
  });
}
