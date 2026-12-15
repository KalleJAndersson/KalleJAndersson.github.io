/* Finds candidate levels: node rewilding/tools/generate.js W H pool tries [rock] [seed0]
   pool is a comma list of species; repeat a name to make it more common.
   Prints the candidates with the fewest givens per free tile first. */
'use strict';
var R = require('../js/rules.js');
var a = process.argv;
var W = +a[2], H = +a[3], pool = a[4].split(','), tries = +a[5] || 20, rock = a[6] !== undefined ? +a[6] : 0.15, s0 = +(a[7] || 1);
var out = [];
for (var t = 0; t < tries; t++) {
  var lv = R.generate({ W: W, H: H, pool: pool, rock: rock, seed: s0 + t });
  if (!lv) continue;
  var free = 0; for (var k in lv.tray) free += lv.tray[k];
  out.push({ seed: s0 + t, score: lv.givens.length / (free + 1), level: lv });
}
out.sort(function (x, y) { return x.score - y.score; });
out.slice(0, 5).forEach(function (o) {
  delete o.level.solution;
  console.log(o.seed, o.score.toFixed(2), JSON.stringify(o.level));
});
