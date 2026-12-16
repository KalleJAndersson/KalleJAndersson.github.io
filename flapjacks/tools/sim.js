/*
 * Balance bots. Run: node flapjacks/tools/sim.js [runs]
 *
 *  - "shadow": sees the exact landing spot (like the Weathervane) and waits
 *    until it is close to the middle of the top pancake.
 *  - "human": only sees the wind arrow. Guesses the drift from the wind right
 *    now, aims for the top pancake, and taps a little late or early.
 *  - "masher": taps whenever the pan is near the middle and ignores the wind.
 * Each bot buys the cheapest useful perk it can afford between breakfasts.
 */
'use strict';
var FJ = require('../js/rules.js');

function shop(s) {
  for (var k = 0; k < 3; k++) {
    var best = -1;
    s.offers.forEach(function (o, i) {
      if (FJ.canBuy(s, i) && o.kind === 'perk' && (best < 0 || o.cost < s.offers[best].cost)) best = i;
    });
    if (best < 0) break;
    FJ.buy(s, best);
  }
}

var BOTS = {
  shadow: function (s, r, mem) {
    var sup = FJ.support(s.round);
    return Math.abs(FJ.predict(s) - sup.x) < s.round.perfectW * 0.6;
  },
  human: function (s, r, mem) {
    var rd = s.round, sup = FJ.support(rd);
    if (mem.wait != null) { mem.wait -= FJ.TICK * 4; if (mem.wait <= 0) { mem.wait = null; return true; } return false; }
    var guess = FJ.panX(rd) + 0.5 * FJ.windAt(rd, rd.t) * 1.0;
    if (Math.abs(guess - sup.x) < 2) mem.wait = r.range(0, 0.12);
    return false;
  },
  masher: function (s, r, mem) {
    return Math.abs(FJ.panX(s.round) - FJ.support(s.round).x) < 2;
  }
};

function play(bot, seed) {
  var s = FJ.newRun(seed), r = FJ.rng(seed * 7 + 1), mem = {};
  while (s.phase !== 'over' && s.day < 20) {
    FJ.startRound(s);
    var guard = 0;
    while (!s.round.ended && guard++ < 120 * 60 * 10) {
      if (FJ.canDrop(s) && BOTS[bot](s, r, mem)) FJ.drop(s);
      FJ.step(s, FJ.TICK * 4);
    }
    if (s.phase === 'shop') shop(s);
  }
  return s;
}

if (require.main === module) {
  var runs = +process.argv[2] || 20;
  Object.keys(BOTS).forEach(function (bot) {
    var days = [], wins = 0, perf = 0, drops = 0;
    for (var i = 1; i <= runs; i++) {
      var s = play(bot, i * 101);
      var cleared = s.history.filter(function (h) { return h.served; }).length;
      days.push(s.history.length);
      if (s.won) wins++;
      s.history.forEach(function (h) { perf += h.perfects; });
    }
    var avg = days.reduce(function (a, b) { return a + b; }, 0) / runs;
    console.log(bot.padEnd(7), 'avg breakfasts', avg.toFixed(1), ' beat day 10:', wins + '/' + runs, ' min', Math.min.apply(null, days), ' max', Math.max.apply(null, days));
  });
}

module.exports = { play: play, BOTS: BOTS };
