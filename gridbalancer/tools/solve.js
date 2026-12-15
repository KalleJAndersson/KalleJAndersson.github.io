/* Finds the cheapest stable grid for each level by simulated annealing, to check every
   level is solvable and to set the star targets (par).
   Run: node gridbalancer/tools/solve.js [levelIndex] [restarts] */
'use strict';
var GK = require('../js/rules.js');

function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function score(level, pl) {
  var r = GK.simulate(level, pl);
  var pen = r.unmet * 20 + r.excess * 20 + (r.blackouts + r.overloads) * 5;
  var over = Math.max(0, r.cost - level.budget) * 50;
  return { s: r.cost + pen + over, r: r };
}

function solve(level, restarts, seed) {
  var rand = rng(seed || 1), best = null;
  var cells = [];
  for (var y = 0; y < level.map.length; y++) for (var x = 0; x < level.map[0].length; x++) cells.push([x, y]);
  var types = level.allowed;
  for (var rs = 0; rs < restarts; rs++) {
    var pl = GK.newPlacement(level), cur = score(level, pl);
    var T = 8;
    for (var it = 0; it < 6000; it++) {
      var c = cells[Math.floor(rand() * cells.length)], k = GK.key(c[0], c[1]);
      if (GK.isFixed(level, k)) continue;
      var old = pl[k], next;
      var choice = rand() < 0.3 ? null : types[Math.floor(rand() * types.length)];
      if (choice && !GK.canPlace(level, c[0], c[1], choice)) continue;
      if (choice === old || (!choice && !old)) continue;
      if (choice) pl[k] = choice; else delete pl[k];
      next = score(level, pl);
      if (next.s <= cur.s || rand() < Math.exp((cur.s - next.s) / T)) cur = next;
      else { if (old) pl[k] = old; else delete pl[k]; }
      if (cur.r.stable && cur.r.cost <= level.budget && (!best || cur.r.cost < best.cost)) best = { cost: cur.r.cost, pl: JSON.parse(JSON.stringify(pl)) };
      T = Math.max(0.3, T * 0.999);
    }
  }
  return best;
}

if (require.main === module) {
  var only = process.argv[2] !== undefined && process.argv[2] !== 'all' ? [+process.argv[2]] : null;
  var restarts = +(process.argv[3] || 8);
  GK.LEVELS.forEach(function (lv, i) {
    if (only && only.indexOf(i) < 0) return;
    var b = solve(lv, restarts, 7 + i);
    var mix = {};
    if (b) for (var k in b.pl) mix[b.pl[k]] = (mix[b.pl[k]] || 0) + 1;
    console.log(i, lv.name.padEnd(20), 'budget', lv.budget, 'par', lv.par.join('/'), ' best', b ? b.cost : 'UNSOLVED', JSON.stringify(mix));
  });
}
module.exports = { solve: solve };
