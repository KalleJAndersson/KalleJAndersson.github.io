/*
 * Balance bot: plays a first run of The Sand Reckoner with a fixed, sensible
 * strategy and prints when each sphere fills.
 * Run: node sandreckoner/tools/sim.js [clicksPerSecond]
 */
'use strict';
var R = require('../js/rules.js');

function play(opts) {
  opts = opts || {};
  var cps = opts.cps === undefined ? 4 : opts.cps;
  var edition = opts.edition || 0;
  var dt = 0.5;
  var s = R.newState(edition);
  var marks = [];
  var orderMarks = [];
  var clickDebt = 0;
  var flip = false;
  var limit = opts.limit || 4 * 3600;

  function wantInsight() {
    if (R.atCap(s) || s.counted > R.cap(s) / 1e4) return true;
    return R.DISCOVERIES.some(function (d) { return !s.found[d.id] && s.spheres >= d.need; });
  }

  function shop() {
    // Name orders and make discoveries as soon as possible.
    while (R.nameOrder(s)) orderMarks.push({ order: s.orders, t: s.playSeconds });
    if (!(s.counted > R.cap(s) / 1e3 && s.orders < R.MAX_ORDER)) {
      R.DISCOVERIES.forEach(function (d) { R.discover(s, d.id); });
    }
    for (var guard = 0; guard < 400; guard++) {
      var best = null, bestScore = Infinity;
      var gps = Math.max(1, R.grainsPerSecond(s));
      var ips = R.insightPerSecond(s);
      R.HELPERS.forEach(function (h) {
        if (!R.isUnlocked(s, h)) return;
        var cost = R.itemCost(h, s.owned[h.id]);
        s.owned[h.id]++; var gain = R.grainsPerSecond(s) - gps; s.owned[h.id]--;
        var score = cost / Math.max(gain, 1e-9);
        if (score < bestScore) { bestScore = score; best = h; }
      });
      // Thinkers: weigh insight at what we need versus what we make.
      R.THINKERS.forEach(function (t) {
        if (!R.isUnlocked(s, t)) return;
        var cost = R.itemCost(t, s.owned[t.id]);
        s.owned[t.id]++; var gain = R.insightPerSecond(s) - ips; s.owned[t.id]--;
        var need = R.nextOrderCost(s);
        if (!isFinite(need)) need = 1e12;
        var timeToOrder = need / Math.max(ips, 0.1);
        // A thinker is worth buying when insight is the bottleneck.
        var weight = timeToOrder > 40 ? 3 : 0.3;
        var score = cost / Math.max(gain * weight * gps / Math.max(ips, 0.1), 1e-9);
        if (score < bestScore) { bestScore = score; best = t; }
      });
      if (!best || !R.buy(s, best.id, 1)) break;
    }
  }

  var capped = 0;
  while (!s.finished && s.playSeconds < limit) {
    if (R.atCap(s)) capped += dt;
    clickDebt += cps * dt;
    while (clickDebt >= 1) {
      clickDebt -= 1;
      flip = !flip;
      if (wantInsight() && (R.atCap(s) || flip)) R.ponder(s); else R.scoop(s);
    }
    R.advance(s, dt);
    s.events.forEach(function (e) {
      if (e.type === 'sphere') marks.push({ sphere: R.SPHERES[e.index].name, t: s.playSeconds });
    });
    s.events.length = 0;
    shop();
  }
  return { state: s, marks: marks, orders: orderMarks, capped: capped };
}

if (require.main === module) {
  var cps = Number(process.argv[2] || 4);
  var res = play({ cps: cps, edition: Number(process.argv[3] || 0) });
  function m(t) { return (t / 60).toFixed(1) + ' min'; }
  res.marks.forEach(function (x) { console.log(m(x.t).padStart(10), ' sphere:', x.sphere); });
  res.orders.forEach(function (x) { console.log(m(x.t).padStart(10), ' order', x.order); });
  console.log("finished:", res.state.finished, "in", m(res.state.playSeconds), "capped", m(res.capped));
  console.log('owned', JSON.stringify(res.state.owned));
}

module.exports = { play: play };
