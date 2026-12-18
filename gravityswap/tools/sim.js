/* Balance check: runs every known-good bridge and prints cost, sheep home and peak stress.
   node gravityswap/tools/sim.js */
'use strict';
var GS = require('../js/rules.js'), SOL = require('./solutions.js');
GS.LEVELS.forEach(function (lv) {
  var paths = SOL[lv.id];
  if (!paths || !paths.length) { console.log(lv.id, 'no solution yet'); return; }
  try {
    var b = GS.buildPaths(lv, paths), r = GS.runHeadless(lv, b);
    console.log((lv.id + '          ').slice(0, 10), 'cost', r.cost, '/', lv.budget, 'par', lv.par, '| home', r.home + '/' + r.total,
      'pass', r.pass, 'stars', r.stars, '| peak', r.peak.toFixed(2), 'snaps', r.snaps, 'swaps', r.swapped, 't', r.time.toFixed(1), r.floats.join(','));
  } catch (e) { console.log(lv.id, 'ERROR', e.message); }
});
