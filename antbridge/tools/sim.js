/* Balance check: node antbridge/tools/sim.js  (runs every reference bridge, prints cost and peak stress) */
'use strict';
var TT = require('../js/rules.js'), SOL = require('./solutions.js');
function build(level, paths) {
  var b = TT.newBuild(level), errs = [];
  paths.forEach(function (p) {
    if (p[0].charAt(0) === '=') { // upgrade an existing beam to another material
      var ai = TT.findNode(b, p[1], p[2]), bi = TT.findNode(b, p[3], p[4]);
      var hit = b.beams.filter(function (x) { return (x.a === ai && x.b === bi) || (x.a === bi && x.b === ai); })[0];
      if (hit) hit.mat = p[0].slice(1); else errs.push('no beam to upgrade at ' + p.slice(1).join(','));
      return;
    }
    for (var i = 1; i + 3 < p.length; i += 2) {
      if (p[i] === p[i + 2] && p[i + 1] === p[i + 3]) continue;
      var r = TT.addBeam(b, level, p[i], p[i + 1], p[i + 2], p[i + 3], p[0]);
      if (!r.ok) errs.push(p[0] + ' ' + p.slice(i, i + 4).join(',') + ': ' + (r.reason || 'too short'));
    }
  });
  return { build: b, errs: errs };
}
module.exports = { build: build };
if (require.main === module) {
  TT.LEVELS.forEach(function (lv) {
    var r = build(lv, SOL[lv.id]);
    var res = TT.runHeadless(lv, r.build);
    console.log(lv.id.padEnd(10), 'cost', String(res.cost).padStart(4), '/ par', String(lv.par).padStart(4), '/ budget', String(lv.budget).padStart(4),
      ' home', res.home + '/' + res.total, 'peak', res.peak.toFixed(2), 'snaps', res.snaps, 'stars', res.stars, 't', res.time.toFixed(0),
      res.falls.length ? 'falls:' + res.falls.join(',') : '', r.errs.length ? 'ERR ' + r.errs.join(' | ') : '');
  });
}
