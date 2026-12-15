/*
 * Balance bot. Plays Fleece to Fortune with a greedy "best payback" strategy
 * and prints when it reaches each title.
 *
 *   node sheepfarmer/tools/sim.js [hours] [clicksPerSecond]
 */
'use strict';
var R = require('../js/rules.js');

var HOURS = Number(process.argv[2] || 4);
var CPS = Number(process.argv[3] || 3);
var DECIDE_EVERY = 5;

function clone(s) {
  var c = Object.assign({}, s);
  ['goods', 'land', 'workers', 'upgrades', 'autosell'].forEach(function (k) { c[k] = Object.assign({}, s[k]); });
  if (s.trend) c.trend = Object.assign({}, s.trend);
  return c;
}

// Sell by hand, keeping ~10s of input for the next step of the chain.
function sellSurplus(s) {
  R.GOODS.forEach(function (g, i) {
    var next = R.GOODS[i + 1];
    var keep = next && R.stageUnlocked(s, next.id) ? R.stageRate(s, next.id) * next.input * 10 : 0;
    if (s.goods[g.id] > keep) { s.goods[g.id] -= keep; R.sell(s, g.id); s.goods[g.id] = keep; }
  });
}

// What the player does each second besides buying: click and sell.
function play(s, seconds) {
  for (var t = 0; t < seconds; t++) {
    for (var c = 0; c < CPS; c++) {
      if (R.shear(s) === 0) {
        // Nothing to shear: click the furthest crafting step that has input.
        for (var i = R.GOODS.length - 1; i > 0; i--) if (R.craft(s, R.GOODS[i].id)) break;
      }
    }
    R.tick(s, 1);
    if (!s.upgrades.stall) sellSurplus(s);
  }
}

function candidates(s) {
  var list = [];
  if (s.sheep < R.pastureCap(s)) {
    list.push({ label: 'sheep', cost: R.sheepCost(s.sheep), apply: function (x) { return R.buySheep(x, 1); } });
  } else {
    list.push({ label: 'meadow+sheep', cost: R.landCost(s, 'meadow') + R.sheepCost(s.sheep), apply: function (x) {
      return R.buyLand(x, 'meadow') && R.buySheep(x, 1);
    } });
  }
  // Land is bought together with the sheep to fill it.
  R.LAND.forEach(function (l) {
    var fill = R.pastureCap(s) - s.sheep + l.room;
    list.push({ label: l.id + '+' + fill + 'sheep', cost: R.landCost(s, l.id) + R.sheepCostFor(s, fill), apply: function (x) {
      return R.buyLand(x, l.id) && R.buySheep(x, fill) === fill;
    } });
  });
  R.WORKERS.forEach(function (w) {
    if (R.workerAvailable(s, w.id)) {
      list.push({ label: w.id, cost: R.workerCost(s, w.id), apply: function (x) { return R.hire(x, w.id); } });
    } else {
      // Unlock and hire one in a single step so the bot sees the value.
      var u = R.byId(R.UPGRADES, w.needs);
      list.push({ label: w.needs + '+' + w.id, cost: u.cost + R.workerCost(s, w.id), apply: function (x) {
        return R.buyUpgrade(x, w.needs) && R.hire(x, w.id);
      } });
    }
  });
  R.UPGRADES.forEach(function (u) {
    if (!s.upgrades[u.id]) list.push({ label: u.id, cost: u.cost, apply: function (x) {
      var ok = R.buyUpgrade(x, u.id);
      if (ok && u.id === 'stall') R.GOODS.forEach(function (g) { R.setAutosell(x, g.id, true); });
      return ok;
    } });
  });
  return list;
}

// Income per second including the player's own clicking (counted as extra
// farmhands), so early purchases are judged fairly.
function rate(s) {
  var x = clone(s);
  x.workers.farmhand += CPS * R.clickShear(x) / 2;
  return R.incomeRate(x);
}

// Income gained per dollar spent.
function score(s, c) {
  var a = clone(s);
  a.money = c.cost;
  if (!c.apply(a)) return -1;
  return (rate(a) - rate(s)) / c.cost;
}

var s = R.newState(0);
var reached = {};
var log = [];
var end = HOURS * 3600;
while (s.time < end) {
  // Score single purchases and pairs (sheep need shearers, shearers need
  // sheep), and buy the first step of the best one when it is affordable.
  var list = candidates(s).sort(function (a, b) { return a.cost - b.cost; }).slice(0, 22);
  var base = rate(s);
  var best = null, bestScore = 0;
  list.forEach(function (c, i) {
    var a = clone(s); a.money = c.cost;
    if (!c.apply(a)) return;
    var sc = (rate(a) - base) / c.cost;
    if (sc > bestScore) { bestScore = sc; best = c; }
    list.forEach(function (d, j) {
      if (j === i) return;
      var b = clone(a); b.money = d.cost * 1.2;
      if (!d.apply(b)) return;
      var sc2 = (rate(b) - base) / (c.cost + d.cost);
      if (sc2 > bestScore) { bestScore = sc2; best = c; }
    });
  });
  if (best && best.cost <= s.money) {
    best.apply(s);
    log.push(Math.round(s.time) + 's ' + best.label);
    continue;
  }
  play(s, DECIDE_EVERY);
  R.TITLES.forEach(function (t) {
    if (s.earned >= t.at && !reached[t.name]) {
      reached[t.name] = true;
      console.log(('' + (s.time / 60).toFixed(1)).padStart(7) + ' min  ' + t.name + '  (sheep ' + s.sheep + ')');
    }
  });
}
console.log('\nAfter ' + HOURS + 'h: earned ' + s.earned.toExponential(2) + ', income/s ' + R.incomeRate(s).toExponential(2) + ', sheep ' + s.sheep);
console.log('Workers:', JSON.stringify(s.workers));
console.log('Upgrades:', Object.keys(s.upgrades).join(', '));
if (process.env.LOG) console.log(log.join('\n'));
