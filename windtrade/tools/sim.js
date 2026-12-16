/*
 * Balance bot for The Wind Trade. Taps, buys the garden part with the best
 * payback, buys upgrades, sets its standing orders to the wager with the best
 * expected growth, and retires when the crash odds get too high. Buys Hortus
 * perks in order between seasons, and stops when the Black Tulip is grown.
 *
 *   node windtrade/tools/sim.js [tapsPerSecond] [maxHours] [retireAt] [seed]
 *
 * retireAt is the crash chance per bell at which the bot banks everything and
 * retires (default 0.06). Use 1 for a greedy bot that always rides the crash.
 */
'use strict';
var R = require('../js/rules.js');

function fmtTime(sec) {
  var m = Math.floor(sec / 60), ss = Math.floor(sec % 60);
  return m + 'm' + (ss < 10 ? '0' : '') + ss + 's';
}

function bestPart(s) {
  var base = R.gardenRate(s), best = null;
  R.GARDEN.forEach(function (g, i) {
    if (!R.isRevealed(s, i)) return;
    var cost = R.partCost(s, g.id, 1);
    s.garden[g.id]++;
    var gain = R.gardenRate(s) - base;
    s.garden[g.id]--;
    var score = cost / Math.max(gain, 1e-12);
    if (!best || score < best.score) best = { id: g.id, cost: cost, score: score };
  });
  return best;
}

// The wager with the best expected log-growth per bell at full stake.
function bestWager(s) {
  var best = { variety: 'gouda', dir: 'rise', lev: 1, g: -1 };
  R.VARIETIES.forEach(function (v) {
    var mu = R.driftOf(s, v) + v.vol * v.vol / 2;
    R.leverageChoices(s).forEach(function (lev) {
      var g = lev * mu - 0.5 * lev * lev * v.vol * v.vol;
      if (g > best.g) best = { variety: v.id, dir: 'rise', lev: lev, g: g };
    });
  });
  return best;
}

var PERK_ORDER = ['friends', 'purse', 'memory', 'pamphlets', 'cool', 'vane', 'seat4', 'quill', 'black'];

function playSeason(s, opts) {
  var start = s.time;
  while (!s.over && s.time - start < 3600) {
    for (var t = 0; t < opts.tps; t++) R.tap(s);
    var chance = R.crashChance(s);
    if (chance >= opts.retireAt && R.canRetire(s)) {
      if (s.upgrades.bank) R.deposit(s, 1);
      R.retire(s);
      break;
    }
    R.UPGRADES.forEach(function (u) { if (R.canBuyUpgrade(s, u.id) && u.cost <= s.purse * 0.6) R.buyUpgrade(s, u.id); });
    for (var k = 0; k < 40; k++) {
      var b = bestPart(s);
      if (!b || b.cost > s.purse * 0.5) break;
      R.buyPart(s, b.id, 1);
    }
    var w = bestWager(s);
    var n = R.seats(s);
    var stake = chance > opts.retireAt / 2 ? 0.25 : 0.7;
    for (var i = 0; i < 4; i++) R.setOrder(s, i, { variety: w.variety, dir: 'rise', lev: w.lev, stake: i < n ? stake / n : 0 });
    if (s.hint && n > 1) {
      var v = R.byId(R.VARIETIES, s.hint.variety);
      R.setOrder(s, n - 1, { variety: v.id, dir: s.hint.dir, lev: R.maxLeverage(s), stake: stake / n });
    }
    if (!s.upgrades.broker && s.open.length === 0) R.placeOrders(s);
    R.advance(s, 1);
  }
  return { length: s.time - start, how: s.over, heirlooms: s.overHeirlooms, peak: s.seasonPeak };
}

function run(opts) {
  opts = Object.assign({ tps: 2, maxHours: 4, retireAt: 0.06, seed: 7, quiet: false }, opts || {});
  var s = R.newState(opts.seed);
  var seasons = [];
  while (!s.won && s.time < opts.maxHours * 3600) {
    var r = playSeason(s, opts);
    seasons.push(r);
    if (!opts.quiet) {
      console.log('season ' + s.season + ': ' + r.how + ' after ' + fmtTime(r.length) +
        '  peak ƒ' + r.peak.toExponential(2) + '  +' + r.heirlooms + ' heirlooms (total ' + s.heirloomsTotal + ')  at ' + fmtTime(s.time));
    }
    PERK_ORDER.forEach(function (id) { if (R.canBuyPerk(s, id)) R.buyPerk(s, id); });
    if (s.won) break;
    R.nextSeason(s);
  }
  return { state: s, seasons: seasons };
}

if (require.main === module) {
  var a = process.argv;
  var out = run({
    tps: Number(a[2] === undefined ? 2 : a[2]),
    maxHours: Number(a[3] || 4),
    retireAt: Number(a[4] || 0.06),
    seed: Number(a[5] || 7)
  });
  var s = out.state;
  console.log(s.won ? 'Black Tulip grown after ' + fmtTime(s.time) : 'Not finished, heirlooms total ' + s.heirloomsTotal);
  console.log('perks: ' + Object.keys(s.perks).join(', '));
}

module.exports = { run: run, bestWager: bestWager };
