/*
 * Balance sim: a bot that rotates/places the candy, plucks exactly what
 * sticks out (a perfect player with no time pressure) and throws.
 * Run: node cottoncandy/tools/sim.js [runs] [rounds] [perk,perk,...]
 * Prints average points per throw by round next to the round quota.
 * Pass perks (e.g. wideBins,snugHug,squishy) to see how a built-up run does.
 */
'use strict';
var CC = require('../js/rules.js');

/** Best placement from a few rotations and nudges, then pluck offenders. */
function botThrow(state, sloppiness) {
  var c = state.candy, best = null;
  // time passes while a human looks and plucks (melting, spinning bins)
  CC.tick(state, 15);
  for (var a = 0; a < 12; a++) {
    for (var k = 0; k < 5; k++) {
      var off = [[0, 0], [15, 0], [-15, 0], [0, 15], [0, -15]][k];
      var trial = { puffs: c.puffs.map(function (p) { return Object.assign({}, p); }), x: off[0], y: off[1], angle: a * Math.PI / 6, size: c.size };
      var ev = CC.evaluate(state, trial, null, { skipCoverage: true });
      ev.offenders.forEach(function (p) { p.alive = false; });
      var ev2 = CC.evaluate(state, trial);
      if (!best || ev2.score > best.score) best = { score: ev2.score, x: trial.x, y: trial.y, angle: trial.angle };
    }
  }
  c.x = best.x; c.y = best.y; c.angle = best.angle;
  CC.evaluate(state, null, null, { skipCoverage: true }).offenders.forEach(function (p) { p.alive = false; state.plucked++; });
  // a human also over-plucks a bit
  var alive = c.puffs.filter(function (p) { return p.alive; });
  for (var i = 0; i < alive.length * sloppiness; i++) alive[state.rng.int(alive.length)].alive = false;
  return CC.doThrow(state);
}

var runs = +process.argv[2] || 40;
var rounds = +process.argv[3] || 12;
var perks = (process.argv[4] || '').split(',').filter(Boolean);
var bossSum = {}, bossN = {}, sums = [], counts = [], splats = 0, throws = 0;
for (var run = 0; run < runs; run++) {
  for (var round = 1; round <= rounds; round++) {
    var st = CC.newRun(run * 977 + round);
    st.round = round - 1;
    st.perks = perks.slice();
    CC.startRound(st);
    st.throwsLeft = 99; st.quota = 1e12; // just measure
    for (var t = 0; t < 3; t++) {
      var res = botThrow(st, 0.04);
      sums[round] = (sums[round] || 0) + res.score;
      if (st.boss) { bossSum[st.boss] = (bossSum[st.boss] || 0) + res.score; bossN[st.boss] = (bossN[st.boss] || 0) + 1; }
      counts[round] = (counts[round] || 0) + 1;
      throws++; if (!res.fits) splats++;
    }
  }
}
var nThrows = CC.T.baseThrows + (perks.indexOf('extraArm') >= 0 ? 1 : 0);
console.log('round  avg/throw  ' + nThrows + ' throws  quota  quota/(' + nThrows + '*avg)');
for (var r = 1; r <= rounds; r++) {
  var avg = sums[r] / counts[r], q = CC.quota(r, CC.bossPreview(r));
  console.log(String(r).padStart(5), avg.toFixed(0).padStart(10), (avg * nThrows).toFixed(0).padStart(9), String(q).padStart(6), (q / (nThrows * avg)).toFixed(2).padStart(10));
}
console.log('bot splat rate', (splats / throws).toFixed(3));
Object.keys(bossSum).forEach(function (b) { console.log('boss', b, 'avg/throw', (bossSum[b] / bossN[b]).toFixed(0)); });
