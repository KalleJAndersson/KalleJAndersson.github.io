/* Balance check: run every combination of choices and report the spread. Run: node tomorrows/tools/sim.js */
'use strict';
var TT = require('../js/rules.js');

function allCombos() {
  var out = [{}];
  TT.DECISIONS.forEach(function (d) {
    var next = [];
    out.forEach(function (c) { d.options.forEach(function (o) { var x = Object.assign({}, c); x[d.id] = o.id; next.push(x); }); });
    out = next;
  });
  return out;
}

function report() {
  var combos = allCombos(), rows = [], cards = {};
  combos.forEach(function (c) {
    var r = TT.simulate(c, { seed: 7, worlds: 200 });
    rows.push({ c: c, r: r });
    cards[r.postcard] = (cards[r.postcard] || 0) + 1;
  });
  rows.sort(function (a, b) { return b.r.odds.thrive - a.r.odds.thrive; });
  var pct = function (x) { return Math.round(x * 100) + '%'; };
  var line = function (x) { return 'thrive ' + pct(x.r.odds.thrive) + ' gone ' + pct(x.r.odds.gone) + ' ruin ' + pct(x.r.odds.ruin) + ' ' + x.r.postcard + ' ' + JSON.stringify(x.c); };
  return { combos: combos.length, best: line(rows[0]), worst: line(rows[rows.length - 1]),
    median: line(rows[rows.length >> 1]), middle: line({ c: {}, r: TT.simulate({}, { seed: 7 }) }), postcards: cards,
    maxGone: Math.max.apply(null, rows.map(function (x) { return x.r.odds.gone; })) };
}
if (require.main === module) console.log(JSON.stringify(report(), null, 1));
module.exports = { report: report, allCombos: allCombos };
