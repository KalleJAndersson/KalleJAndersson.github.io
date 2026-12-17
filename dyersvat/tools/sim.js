/*
 * Balance bot: knows every recipe, taps a little, buys the cheapest useful
 * thing and puts dyers on the best-paying shades. Run: node dyersvat/tools/sim.js
 */
'use strict';
var R = require('../js/rules.js');

function profit(s, id) {
  var r = R.ITEM[id];
  return r.price - r.from.reduce(function (a, f) { return a + R.ITEM[f].price; }, 0);
}

function run(opts) {
  opts = opts || {};
  var s = R.newState();
  var log = [];
  var maxT = opts.maxT || 4 * 3600;
  var lastBrew = 0;
  function note(what) { log.push({ t: s.time, what: what }); }
  while (s.time < maxT && !s.won) {
    var fieldsTotal = R.FIELDS.reduce(function (a, f) { return a + s.fields[f.id]; }, 0);
    if (fieldsTotal < 12) {
      var low = R.BASE.slice().sort(function (a, b) { return s.stock[a] - s.stock[b]; })[0];
      R.gather(s, low); R.gather(s, low);
    }
    // Discover something new every few seconds when the stock allows.
    if (s.time - lastBrew >= 4) {
      var todo = R.reachable(s);
      for (var i = 0; i < todo.length; i++) {
        var r = todo[i];
        R.emptyVat(s);
        var ok = r.from.every(function (f) { return R.pour(s, f).ok; });
        if (ok) { R.dye(s); lastBrew = s.time; note('found ' + r.id); break; }
        R.emptyVat(s);
      }
      // Nothing new to find: dye a known shade by hand to sell.
      if (s.time - lastBrew >= 4) {
        var hand = R.knownList(s).filter(function (id) {
          var f = R.ITEM[id].from;
          return f.every(function (x) { return R.BASE.indexOf(x) >= 0; });
        }).sort(function (a, b) { return R.ITEM[b].price - R.ITEM[a].price; });
        for (var j = 0; j < hand.length; j++) {
          R.emptyVat(s);
          if (R.ITEM[hand[j]].from.every(function (f) { return R.pour(s, f).ok; })) { R.dye(s); lastBrew = s.time - 1; break; }
          R.emptyVat(s);
        }
      }
    }
    // Buy the cheapest useful thing.
    var opts2 = [];
    var need = {};
    s.dyers.forEach(function (d) { if (d.recipe) R.ITEM[d.recipe].from.forEach(function (f) { need[f] = (need[f] || 0) + 1; }); });
    R.FIELDS.forEach(function (f) {
      var supply = s.fields[f.id] * R.fieldRate(s) * R.dyerTime(s);
      if (supply < (need[f.id] || 0) + 1) opts2.push({ c: R.fieldCost(s, f.id), go: function () { R.buyField(s, f.id); } });
    });
    if (s.dyers.length < 14) opts2.push({ c: R.dyerCost(s), go: function () { R.hireDyer(s); } });
    R.UPGRADES.forEach(function (u) {
      var c = R.upgradeCost(s, u.id);
      if (c !== null) opts2.push({ c: c * (u.id === 'bigvat' ? 1 : 1.5), real: c, go: function () { R.buyUpgrade(s, u.id); note('upgrade ' + u.id); } });
    });
    opts2.sort(function (a, b) { return a.c - b.c; });
    if (opts2.length && s.gold >= (opts2[0].real || opts2[0].c)) opts2[0].go();
    // Dyers: the goal chain first once the great vat is in, else best margin.
    var want = s.upgrades.bigvat ? ['scarlet', 'magenta', 'violet', 'saffron', 'navy', 'sky', 'tyrian', 'gold', 'heraldic'] : [];
    var known = R.knownList(s).filter(function (id) { return !R.ITEM[id].goal; });
    known.sort(function (a, b) { return profit(s, b) - profit(s, a); });
    s.dyers.forEach(function (d, i) {
      var pick = want[i] && s.known[want[i]] ? want[i] : null;
      if (!pick) {
        var base = known.filter(function (id) { return R.ITEM[id].from.every(function (f) { return R.BASE.indexOf(f) >= 0; }); });
        pick = base[i % Math.max(1, Math.min(4, base.length))] || null;
      }
      if (pick && d.recipe !== pick) R.assignDyer(s, i, pick);
    });
    // Sell everything except a small reserve for mixing.
    R.ITEMS.forEach(function (it) {
      if (R.BASE.indexOf(it.id) >= 0) return;
      var keep = s.upgrades.bigvat ? 4 : 2;
      if (s.stock[it.id] > keep) R.sell(s, it.id, Math.floor(s.stock[it.id] - keep));
    });
    R.tick(s, 1);
  }
  return { won: s.won, time: s.time, log: log, state: s };
}

if (require.main === module) {
  var out = run();
  out.log.forEach(function (l) { console.log((l.t / 60).toFixed(1) + ' min  ' + l.what); });
  console.log(out.won ? 'WON in ' + (out.time / 60).toFixed(1) + ' min' : 'did not win in ' + (out.time / 60).toFixed(0) + ' min');
  console.log('dyers', out.state.dyers.length, 'fields', JSON.stringify(out.state.fields), 'gold', Math.round(out.state.gold));
}
module.exports = { run: run };
