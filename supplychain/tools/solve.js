/* Prints, per level: the naive plan (quickest route per ship, ignoring forecasts and news),
 * the benchmark player's par, and whether a stored par matches.
 * Run: node supplychain/tools/solve.js [levelId] [--routes] */
'use strict';
var CK = require('../js/rules.js');
var LEVELS = require('../js/levels.js');
var want = process.argv.slice(2).filter(function (a) { return a[0] !== '-'; })[0];
var showRoutes = process.argv.indexOf('--routes') >= 0;

LEVELS.forEach(function (def, n) {
  if (want && def.id !== want) return;
  var L = CK.build(def), t0 = Date.now();
  var naive = CK.simulate(L, L.ships.map(function (s) { return CK.shortestRoute(L, s.from, s.to); }));
  var visibleBest = CK.solve(L, CK.visibleEvents(L, 0));
  var noReplan = CK.simulate(L, visibleBest.routes);
  var par = CK.parRun(L);
  var hind = CK.solve(L, L.events);
  console.log((n + 1) + '. ' + def.name + ' [' + def.id + ']  ' + (Date.now() - t0) + 'ms');
  console.log('   naive      onTime=' + naive.onTime + ' late=' + naive.lateShips + ' cost=' + naive.cost + ' etas=' + naive.ships.map(function (s) { return s.eta; }));
  if (CK.revealDays(L).length) console.log('   no-replan  onTime=' + noReplan.onTime + ' late=' + noReplan.lateShips + ' cost=' + noReplan.cost);
  console.log('   par        onTime=' + par.result.onTime + ' cost=' + par.result.cost + ' etas=' + par.result.ships.map(function (s) { return s.eta; }) +
    '  deadlines=' + L.ships.map(function (s) { return s.deadline; }) + (def.par === par.result.cost ? '  (stored ok)' : '  STORED ' + def.par));
  console.log('   hindsight  cost=' + hind.result.cost + ' onTime=' + hind.result.onTime);
  if (showRoutes) hind.routes.forEach(function (r, i) { console.log('     ' + L.ships[i].cargo + ': ' + r.join(' > ')); });
});
