/*
 * Balance bot. Plays Sixty-Four Golden Discs: taps, pets the cat, greets
 * pilgrims, builds temple grounds as soon as it can and buys the helper with
 * the best payback. Prints when each tenth disc first moves.
 *
 *   node hanoi/tools/sim.js [tapsPerSecond] [maxHours] [kalpa]
 */
'use strict';
var R = require('../js/rules.js');

var TPS = Number(process.argv[2] === undefined ? 3 : process.argv[2]);
var MAX_HOURS = Number(process.argv[3] || 6);
var KALPA = Number(process.argv[4] || 0);

function fmtTime(sec) {
  var m = Math.floor(sec / 60), ss = Math.floor(sec % 60);
  return m + 'm' + (ss < 10 ? '0' : '') + ss + 's';
}

// Best helper to buy: lowest cost / added moves per second.
function bestHelper(s) {
  var base = R.movesPerSecond(s), best = null;
  R.HELPERS.forEach(function (h, i) {
    if (!R.isRevealed(s, i)) return;
    var cost = R.helperCost(s, h.id);
    s.owned[h.id]++;
    var gain = R.movesPerSecond(s) - base;
    s.owned[h.id]--;
    var score = cost / Math.max(gain, 1e-12);
    if (!best || score < best.score) best = { id: h.id, cost: cost, score: score };
  });
  return best;
}

function run(tps, maxHours, kalpa, quiet) {
  var s = R.newState(kalpa, 12345);
  var marks = {};
  var limit = maxHours * 3600;
  while (!s.finished && s.time < limit) {
    for (var t = 0; t < tps; t++) R.tap(s);
    if (R.catReady(s)) R.petCat(s);
    if (R.pilgrimHere(s)) R.greetPilgrim(s);
    R.GROUNDS.forEach(function (g) { if (R.canBuild(s, g.id)) R.build(s, g.id); });
    for (var k = 0; k < 50; k++) {
      var b = bestHelper(s);
      if (!b || b.cost > s.merit) break;
      R.buyHelper(s, b.id, 1);
    }
    R.advance(s, 1);
    if (s.disc % 8 === 0 && s.disc && !marks[s.disc]) {
      marks[s.disc] = s.time;
      if (!quiet) console.log('disc ' + s.disc + ' moved at ' + fmtTime(s.time) + '  rate ' + R.movesPerSecond(s).toExponential(2) + '/s');
    }
  }
  return s;
}

if (require.main === module) {
  var s = run(TPS, MAX_HOURS, KALPA, false);
  console.log(s.finished ? 'Tower finished after ' + fmtTime(s.finishedAfter) : 'Not finished, reached disc ' + s.disc);
  console.log('built: ' + R.GROUNDS.filter(function (g) { return s.built[g.id]; }).map(function (g) { return g.id; }).join(', '));
  console.log('owned: ' + JSON.stringify(s.owned));
}

module.exports = { run: run };
