// node tools/probe.js <lake index> : tries the plain truss, and truss + ice props, and prints what breaks
var R = require('../js/rules.js');
function report(lake, list, label) {
  var L = Object.assign({}, lake, { budget: 1e9 });
  var b = R.fromList(L, list), res = R.runAll(b, L);
  console.log(label, 'cost', res.cost, 'passed', res.passed);
  res.seasons.forEach(function (s) {
    var m = 0; s.frames.forEach(function (f) { f.use.forEach(function (u) { if (u > m) m = u; }); });
    var pm = 0; s.frames.forEach(function (f) { f.pinUse.forEach(function (u) { if (u > pm) pm = u; }); });
    console.log('  ', R.SEASONS[s.season].id, s.ok ? 'ok' : s.why, 'maxUse', m.toFixed(2), 'pinUse(winter cap)', pm.toFixed(2),
      s.events.filter(function (e) { return e.type !== 'melt'; }).map(function (e) {
        if (e.type === 'snap') { var bb = b.beams[e.beam], p = b.nodes[bb.a], q = b.nodes[bb.b]; return 'snap ' + bb.mat + ' ' + [p.x, p.y, q.x, q.y].join(',') + ' @' + e.t.toFixed(2); }
        return e.type + ' ' + b.nodes[e.node].x + ' @' + e.t.toFixed(2);
      }).join(' | '));
  });
  return res;
}
function props(lake) {
  var out = [], L = lake.left;
  R.pinsOf(lake).forEach(function (p) { if (p.kind === 'ice') out.push([p.x, L.y, p.x, p.y, 'pole']); });
  return out;
}
module.exports = { report: report, props: props };
if (require.main === module) {
  var lake = R.LAKES[+process.argv[2] || 0];
  console.log(lake.name);
  var t = R.referenceTruss(lake);
  report(lake, t, 'truss');
  report(lake, t.concat(props(lake)), 'truss+props');
}
