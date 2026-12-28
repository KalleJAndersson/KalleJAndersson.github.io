/* Picks the hill of every level: node airmoose/tools/seeds.js   (about a minute; or a part: seeds.js 1 12; then paste the list into SEEDS in js/rules.js)
 * Wanted: a good pilot gets nearly all birds, a usual one some, somebody new enough for a star, and somebody who never presses too few. */
'use strict';
var ski = require('./bot.js'), R = require('../js/rules.js'), out = [];
for (var n = +process.argv[2] || 1, last = +process.argv[3] || 36; n <= last; n++) {
  var best = 0, bestCost = 1e9;
  for (var k = 0; k < 40; k++) {
    var seed = n * 7919 + 13 + 1000003 * k, run = R.create(n, seed), idle = ski.idle(n, seed), cost = 0, good = 0, usual = 0, fresh = 0, i, x = n > 30 ? 1 : (n - 1) / 29;
    cost += Math.max(0, idle.birds - (n > 3 ? run.need[0] : run.need[1]) + 1) * 5;     // never pressing: one star at most, and none from level 4
    if (n > 6) cost += Math.max(0, (n > 18 ? 3 : 2) - run.snowmen.length) * 5 + Math.max(0, run.snowmen.length - 7) * 3;
    if (cost > bestCost) continue;
    for (i = 1; i <= 4; i++) { good += ski(n, seed, 0.2, 0.04, 0, i).s.birds / run.total / 4; usual += ski(n, seed, 0.26, 0.1, 0.08, i).s.birds / run.total / 4; fresh += ski(n, seed, 0.3, 0.16, 0.25, i).s.birds / run.total / 4; }
    cost += Math.max(0, 0.95 - good) * 100 + Math.abs(usual - (0.85 - 0.1 * x)) * 60 + Math.max(0, 0.6 - 0.12 * x - fresh) * 80;
    if (cost < bestCost) { bestCost = cost; best = k; }
  }
  out.push(best); console.error(n, best, bestCost.toFixed(1));
}
console.log(JSON.stringify(out).replace(/,/g, ', '));
