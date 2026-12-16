/*
 * Balance bot. node dumplings/tools/sim.js [runs] [shop]
 * Plays whole runs with three kinds of hands and prints (add `shop` to let it buy perks),
 * per day, the average coins earned next to the quota and how many runs
 * are still alive.
 */
'use strict';
var DG = require('../js/rules.js');
var runs = +process.argv[2] || 200;

function gauss(r) { return Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(DG.TAU * r()); }

function play(s, hand, r) {
  var o = s.order;
  var ideal = DG.idealAngles(o.shape, o.pleats, r() * DG.TAU);
  var angles = ideal.map(function (a) { return a + gauss(r) * hand.deg * Math.PI / 180; });
  var fill = 1 + gauss(r) * hand.fill;
  var wrongFill = r() < hand.wrong;
  return { filling: wrongFill ? 'x' : o.filling, fill: fill, angles: angles };
}

var shopper = process.argv[3] === 'shop';
var WANT = ['chili', 'steamer', 'stretchy', 'cat', 'tipjar', 'steamer'];
function shop(s) {
  DG.rollOffers(s);
  WANT.forEach(function (k) { if (s.offers.indexOf(k) >= 0) DG.buy(s, k); });
}

var hands = [
  { name: 'neat  ', deg: 5, fill: 0.06, wrong: 0 },
  { name: 'casual', deg: 10, fill: 0.12, wrong: 0.02 },
  { name: 'sloppy', deg: 16, fill: 0.2, wrong: 0.05 }
];

hands.forEach(function (hand) {
  var days = 14, sum = [], alive = [], grades = {};
  for (var d = 0; d < days; d++) { sum.push(0); alive.push(0); }
  for (var k = 0; k < runs; k++) {
    var s = DG.newRun(1000 + k), r = DG.rng(77 + k);
    for (var day = 0; day < days; day++) {
      DG.startDay(s);
      while (!DG.basketFull(s)) DG.submit(s, play(s, hand, r));
      var res = DG.steam(s);
      res.basket.forEach(function (b) { grades[b.verdict.grade] = (grades[b.verdict.grade] || 0) + 1; });
      sum[day] += res.earned; alive[day]++;
      if (!res.passed) break;
      if (shopper) shop(s);
    }
  }
  console.log('\n' + hand.name + ' hands  grades:', JSON.stringify(grades));
  for (d = 0; d < days; d++) {
    if (!alive[d]) break;
    console.log('  day ' + (d + 1) + ': earn ' + (sum[d] / alive[d]).toFixed(1) + ' vs quota ' + DG.quota(d + 1) +
      '  alive ' + (100 * alive[d] / runs).toFixed(0) + '%');
  }
});
