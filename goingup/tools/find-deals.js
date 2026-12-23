/* node goingup/tools/find-deals.js > goingup/js/deals.js
 * Picks the deals each level uses: shuffles where a player who does not always look ahead wins about as often as we want.
 * Run it again after changing a layout, a deck or the rules. */
'use strict';
var R = require('../js/rules.js'), out = [];
R.LEVELS.forEach(function (L, i) {
  var want = 0.92 - 0.44 * i / (R.LEVELS.length - 1), found = [], RUNS = 24;
  for (var seed = 1; seed < 20000 && found.length < 6; seed++) {
    var won = 0;
    for (var k = 0; k < RUNS; k++) { if (!R.play(i + 1, seed, 0.6, R.rng(seed * 31 + k)).left) won++; if (won + RUNS - k - 1 < (want - 0.1) * RUNS) break; }
    if (k === RUNS && won <= (want + 0.12) * RUNS) found.push(seed);
  }
  if (found.length < 6) console.error('level', i + 1, L.name, 'only', found.length, 'deals');
  out.push(found);
});
console.log('/* Made by tools/find-deals.js: the shuffles each level uses, all of them winnable. */');
console.log("(function (root) { var D = " + JSON.stringify(out).replace(/\],\[/g, '],\n  [') + ";\n  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.Deals = D; })(this);");
