/* Picks the hill of every level: node airmoose/tools/seeds.js   (about 40 s; then paste the list into SEEDS in js/rules.js)
 * Wanted: a good pilot gets nearly all birds, a usual one some, and somebody who never presses too few. */
'use strict';
var ski = require('./bot.js'), R = require('../js/rules.js'), out = [];
for (var n = 1; n <= 36; n++) {
  var best = 0, bestCost = 1e9;
  for (var k = 0; k < 40; k++) {
    var seed = n * 7919 + 13 + 1000003 * k, run = R.create(n, seed), idle = ski.idle(n, seed), cost = 0, good = 0, usual = 0, i, x = n > 30 ? 1 : (n - 1) / 29;
    if (n > 3) cost += Math.max(0, idle.birds - run.need[0] + 1) * 5;
    if (n > 6) cost += Math.max(0, (n > 18 ? 3 : 2) - run.snowmen.length) * 5;
    if (cost > bestCost) continue;
    for (i = 1; i <= 4; i++) { good += ski(n, seed, 0.2, 0.04, 0, i).s.birds / run.total / 4; usual += ski(n, seed, 0.26, 0.1, 0.08, i).s.birds / run.total / 4; }
    cost += Math.max(0, 0.95 - good) * 100 + Math.abs(usual - (0.8 - 0.15 * x)) * 60;
    if (cost < bestCost) { bestCost = cost; best = k; }
  }
  out.push(best); console.error(n, best, bestCost.toFixed(1));
}
console.log(JSON.stringify(out).replace(/,/g, ', '));
