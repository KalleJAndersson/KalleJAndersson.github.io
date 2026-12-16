/*
 * Balance bot. Plays Bread & Circuses: listens to Felix, bets half-Kelly on
 * whatever is best value, buys stable upgrades and city shops with part of
 * its purse and climbs the cursus honorum as soon as it can. Prints when each
 * title is reached and where the money came from.
 *
 *   node circus/tools/sim.js [seed] [maxHours] [dynasty] [style]
 *
 * style: "kelly" (default), "idle" (only the scribe bets), "reckless" (half the purse every race)
 */
'use strict';
var R = require('../js/rules.js');

function fmtTime(sec) {
  var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
  return (h ? h + 'h' : '') + (m < 10 && h ? '0' : '') + m + 'm';
}

// Choose a bet from what the player knows.
function chooseBet(s, style) {
  var o = R.odds(s), p = R.knownChances(s);
  if (style === 'reckless') return { f: s.patron, amount: Math.floor(s.coins / 2) };
  var best = -1, bestV = 1.02;
  for (var f = 0; f < 4; f++) {
    var v = p[f] * o[f];
    if (v > bestV) { bestV = v; best = f; }
  }
  if (best < 0) return null;
  var kelly = (p[best] * o[best] - 1) / (o[best] - 1);
  var frac = Math.min(0.3, kelly / 2);
  return { f: best, amount: Math.floor(s.coins * frac) };
}

function shop(s) {
  // Titles first, as soon as they are affordable.
  if (s.title + 1 < R.TITLES.length && s.coins >= R.titleCost(s, s.title + 1)) { R.buyTitle(s); return true; }
  // Keep saving when a title is close.
  if (s.title + 1 < R.TITLES.length && s.coins >= 0.5 * R.titleCost(s, s.title + 1)) return false;
  var budget = s.coins * 0.35;
  var extras = ['scribe', 'track', 'felix'];
  for (var i = 0; i < extras.length; i++) {
    var id = extras[i];
    if (!R.extraMaxed(s, id) && R.extraCost(s, id) <= budget) { R.buyExtra(s, id); return true; }
  }
  // Cheapest stable upgrade, per level.
  var bestS = null;
  R.STABLE.forEach(function (u) {
    var c = R.stableCost(s, u.id) / u.levels;
    if (!bestS || c < bestS.c) bestS = { id: u.id, c: c, cost: R.stableCost(s, u.id) };
  });
  // Best payback city shop.
  var bestC = null, base = R.incomePerSecond(s);
  R.CITY.forEach(function (c) {
    var cost = R.cityCost(s, c.id);
    s.city[c.id]++; var g = R.incomePerSecond(s) - base; s.city[c.id]--;
    var pb = cost / g;
    if (!bestC || pb < bestC.pb) bestC = { id: c.id, pb: pb, cost: cost };
  });
  var opts = [];
  if (bestS && bestS.cost <= budget) opts.push(['s', bestS]);
  if (bestC && bestC.cost <= budget) opts.push(['c', bestC]);
  if (!opts.length) return false;
  // Alternate: the stable when it is cheaper than the shop, else the shop.
  opts.sort(function (a, b) { return a[1].cost - b[1].cost; });
  if (opts[0][0] === 's') R.buyStable(s, opts[0][1].id); else R.buyCity(s, opts[0][1].id);
  return true;
}

function run(seed, maxHours, dynasty, style, quiet) {
  var s = R.newState(2, seed, 0);
  for (var d = 0; d < (dynasty || 0); d++) { s.won = true; s = R.newDynasty(s); }
  var log = [];
  var t = 0, limit = maxHours * 3600, lastTitle = 0, broke = 0;
  while (t < limit && !s.won) {
    if (s.phase === 'betting' && s.phaseLeft === R.BET_SECONDS) {
      while (shop(s)) { /* buy what we can */ }
      if (s.race.tip) R.hearTip(s);
      if (style !== 'idle') {
        var b = chooseBet(s, style);
        if (b && b.amount >= 1) R.placeBet(s, b.f, b.amount);
      }
    }
    var ev = R.tick(s, 1);
    ev.forEach(function (e) { if (e.dole) broke++; });
    t += 1;
    if (s.title !== lastTitle) {
      lastTitle = s.title;
      log.push(R.TITLES[s.title].name + ' at ' + fmtTime(t) + ' (race ' + s.raceNo + ', level ' + R.patronLevel(s) + ')');
    }
  }
  var res = {
    time: t, won: s.won, log: log, raceNo: s.raceNo, wins: s.wins, broke: broke,
    bets: s.fromBets, prizes: s.fromPrizes, city: s.fromCity, level: R.patronLevel(s), streak: s.bestStreak
  };
  if (!quiet) {
    log.forEach(function (l) { console.log('  ' + l); });
    console.log('  ' + (s.won ? 'Bought the Empire' : 'Stopped') + ' at ' + fmtTime(t) + ', race ' + s.raceNo +
      ', faction won ' + s.wins + ', level ' + res.level + ', doles ' + broke);
    var tot = Math.max(1, s.fromBets) + s.fromPrizes + s.fromCity;
    console.log('  money from bets ' + R.fmt(s.fromBets) + ' (' + Math.round(100 * Math.max(0, s.fromBets) / tot) + '%), prizes ' +
      R.fmt(s.fromPrizes) + ' (' + Math.round(100 * s.fromPrizes / tot) + '%), city ' + R.fmt(s.fromCity) +
      ' (' + Math.round(100 * s.fromCity / tot) + '%)');
  }
  return res;
}

if (require.main === module) {
  var seed = Number(process.argv[2] || 1);
  var hours = Number(process.argv[3] || 4);
  var dyn = Number(process.argv[4] || 0);
  var style = process.argv[5] || 'kelly';
  console.log('Seed ' + seed + ', dynasty ' + dyn + ', style ' + style + ':');
  run(seed, hours, dyn, style);
}

module.exports = { run: run, chooseBet: chooseBet, shop: shop };
