/* Pacing check: a player who solves each open level in `solveSec` seconds with 2 stars,
   buys upgrades greedily and waits for land. node rewilding/tools/sim.js [solveSec] */
'use strict';
var R = require('../js/rules.js'), I = require('../js/idle.js'), L = require('../js/levels.js');
var solveSec = +(process.argv[2] || 90);
var st = I.newState(0), t = 0, log = function (m) { console.log((t / 60).toFixed(1).padStart(6) + ' min  ' + m + '  (' + I.income(st).toFixed(2) + ' BP/s)'); };
var order = ['seedbank', 'rangers', 'corridors', 'expeditions', 'science'];
function shop() {
  var bought = true;
  while (bought) {
    bought = false;
    for (var k = 0; k < order.length; k++) {
      var c = I.upgradeCost(st, order[k]);
      if (c !== null && st.bp >= c * 1.0 && (order[k] !== 'rangers' || c < 0.5 * nextNeed())) {
        I.buy(st, order[k]); log('bought ' + order[k]); bought = true;
      }
    }
  }
}
function nextNeed() {
  for (var i = 0; i < L.length; i++) if (I.levelState(st, L, i) === 'buy') return I.landCost(L[i].id);
  return 1e9;
}
for (var i = 0; i < L.length; i++) {
  while (I.levelState(st, L, i) === 'buy') {
    if (!I.buyLand(st, L[i].id).ok) { I.tick(st, 1); t++; shop(); } else log('bought land ' + L[i].id);
  }
  I.tick(st, solveSec); t += solveSec;
  var r = I.restore(st, L[i].id, L[i].solution, 2);
  log('restored ' + L[i].id + ' +' + r.bonus + ' BP, reserve ' + r.rate.toFixed(2) + '/s');
  shop();
}
while (!st.upgrades.science && t < 36000) { I.tick(st, 1); t++; shop(); }
log('all upgrades bought, BP ' + Math.round(st.bp));
