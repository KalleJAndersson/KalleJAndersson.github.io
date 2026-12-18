// node tools/variants.js : tries truss families (panel, height, above/below, props) on every lake, prints the cheapest that passes
var R = require('../js/rules.js'), P = require('./par.js');
function truss(lake, panel, h, diag, props, cables) {
  var L = lake.left, Rr = lake.right, list = [], xs = [];
  var n = Math.round((Rr.x - L.x) / panel);
  if (Math.abs(n * panel - (Rr.x - L.x)) > 0.1) return null;
  function yAt(x) { return R.snap(L.y + (Rr.y - L.y) * (x - L.x) / (Rr.x - L.x)); }
  for (var i = 0; i <= n; i++) xs.push(L.x + i * panel);
  for (i = 0; i < n; i++) list.push([xs[i], yAt(xs[i]), xs[i + 1], yAt(xs[i + 1]), 'plank']);
  if (h) {
    for (i = 1; i < n; i++) list.push([xs[i], yAt(xs[i]), xs[i], yAt(xs[i]) - h, 'pole']);
    for (i = 1; i < n - 1; i++) list.push([xs[i], yAt(xs[i]) - h, xs[i + 1], yAt(xs[i + 1]) - h, 'pole']);
    list.push([xs[0], yAt(xs[0]), xs[1], yAt(xs[1]) - h, 'pole']);
    list.push([xs[n], yAt(xs[n]), xs[n - 1], yAt(xs[n - 1]) - h, 'pole']);
    for (i = 1; i < n - 1; i++) {
      var toMid = (i + 0.5 < n / 2) === (diag === 'pratt');
      if (toMid) list.push([xs[i], yAt(xs[i]) - h, xs[i + 1], yAt(xs[i + 1]), 'pole']);
      else list.push([xs[i + 1], yAt(xs[i + 1]) - h, xs[i], yAt(xs[i]), 'pole']);
    }
  }
  R.pinsOf(lake).forEach(function (p) {
    if (p.kind === 'shore' && p.x > L.x && p.x < Rr.x && xs.indexOf(p.x) >= 0) list.push([p.x, yAt(p.x), p.x, p.y, 'pole']);
  });
  if (props) R.pinsOf(lake).forEach(function (p) {
    if (p.kind === 'ice' && xs.indexOf(p.x) >= 0 && (props === 'all' || p.thick)) list.push([p.x, yAt(p.x), p.x, p.y, 'pole']);
  });
  if (cables) R.pinsOf(lake).forEach(function (p) {
    if (p.kind !== 'shore' || p.y > 100) return;
    xs.forEach(function (x, i) {
      if (i === 0 || i === n) return;
      var top = h ? yAt(x) - h : yAt(x);
      if (Math.hypot(x - p.x, top - p.y) <= 288 && ((p.x < L.x && x < (L.x + Rr.x) / 2) || (p.x > Rr.x && x >= (L.x + Rr.x) / 2))) list.push([p.x, p.y, x, top, 'cable']);
    });
  });
  return list;
}
var out = {};
R.LAKES.forEach(function (lake, li) {
  if (lake.materials.indexOf('pole') < 0) return;
  var best = null;
  [32, 64, 96].forEach(function (panel) {
    [0, 32, 64, 96].forEach(function (h) {
      ['pratt', 'howe'].forEach(function (d) {
        [false, 'thick', 'all'].forEach(function (pr) {
          [false, true].forEach(function (cb) {
            if (cb && lake.materials.indexOf('cable') < 0) return;
            var list = truss(lake, panel, h, d, pr, cb);
            if (!list) return;
            var r = P.passes(lake, list);
            if (r.ok && (!best || r.cost < best.cost)) best = { cost: r.cost, list: r.list, tag: [panel, h, d, pr, cb].join('/') };
          });
        });
      });
    });
  });
  if (best) { var pr = P.prune(lake, best.list); if (pr && pr.cost < best.cost) { best.cost = pr.cost; best.list = pr.list; best.tag += '+pruned'; } }
  console.log(li, lake.name, best ? best.cost + ' ' + best.tag : 'none');
  if (best) out[lake.id] = best.list;
});
require('fs').writeFileSync('/tmp/variants.json', JSON.stringify(out));
