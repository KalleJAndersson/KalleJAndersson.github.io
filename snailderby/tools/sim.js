/*
 * Balance bot for The Mossbrook Snail Derby. Plays a sensible human game:
 * waits a few seconds in each paddock, bets on the best value snail it can
 * see (a Kelly-sized stake), buys upgrades and licenses as soon as it can,
 * breeds its two fastest snails and keeps the fastest one racing.
 *
 *   node snailderby/tools/sim.js [paddockWait] [maxHours] [seed] [quiet]
 */
'use strict';
var R = require('../js/rules.js');

function fmtTime(sec) {
  var m = Math.floor(sec / 60), ss = Math.floor(sec % 60);
  return m + 'm' + (ss < 10 ? '0' : '') + ss + 's';
}

function decideBet(s) {
  var p = R.knownChances(s), pm = R.payoutMult(s) * R.streakMult(s), c = R.consolation(s);
  var best = null;
  s.race.runners.forEach(function (r, i) {
    var o = r.odds * pm;
    // Kelly stake; with the jar a loss only costs (1 - c) of the stake
    var f = Math.max(0, p[i] / (1 - c) - (1 - p[i]) / (o - 1));
    var ev = p[i] * o + (1 - p[i]) * c;
    if (ev > 1.02 && (!best || ev > best.ev)) best = { i: i, ev: ev, f: f };
  });
  if (!best) return;
  var frac = Math.min(0.5, best.f * 0.6);
  var stake = R.stakeFor(s, frac);
  if (stake >= 1) R.placeBet(s, best.i, stake);
}

function shop(s) {
  var bought = true;
  while (bought) {
    bought = false;
    // licenses first once the bankroll can bet the full cap at the next meet
    var nextT = R.TIERS[s.unlocked + 1];
    if (nextT && s.seeds >= nextT.license * 1.3) {
      R.license(s); R.setTier(s, s.unlocked); bought = true; continue;
    }
    for (var i = 0; i < R.UPGRADES.length; i++) {
      var u = R.UPGRADES[i];
      if (!s.owned[u.id] && s.seeds >= u.cost * 2.5) { R.buy(s, u.id); bought = true; break; }
    }
  }
  // stable: breed or buy eggs
  if (R.freeSlots(s) > 0) {
    var pair = R.fastestTwo(s);
    if (pair && s.owned.burrow && s.seeds > R.breedCost(s) * 4) R.breed(s, pair[0].id, pair[1].id);
    else if (s.seeds > R.marketCost(s) * 3 && R.marketGenes(s) > (pair ? pair[1].genes : 0)) R.buyEgg(s);
  } else if (s.stable.length >= 3 && s.eggs.length === 0 && s.owned.burrow && !s.owned.mole) {
    var slow = s.stable.slice().sort(function (x, y) { return x.genes - y.genes; })[0];
    if (slow.id !== s.champion) R.release(s, slow.id);
  }
  // race the fastest snail
  var fast = s.stable.slice().sort(function (x, y) { return y.genes - x.genes; })[0];
  if (fast) R.setChampion(s, fast.id);
}

function run(opts) {
  opts = opts || {};
  var wait = opts.wait === undefined ? 3 : opts.wait;
  var maxSec = (opts.maxHours || 4) * 3600;
  var s = opts.state || R.newState(opts.seed === undefined ? 7 : opts.seed);
  var dt = 0.25, marks = [], lastTier = s.unlocked;
  var log = opts.log || function () {};
  while (s.time < maxSec) {
    if (s.race.phase === 'paddock') {
      var waited = R.paddockSeconds(s) - s.race.t;
      if (waited >= Math.min(wait, R.paddockSeconds(s)) - 1e-9) {
        shop(s);
        if (!s.bet) decideBet(s);
        var ev = R.ringBell(s);
        if (ev.some(function (e) { return e.type === 'derby'; })) break;
        continue;
      }
    }
    var events = R.tick(s, dt);
    if (s.unlocked !== lastTier) {
      lastTier = s.unlocked;
      marks.push({ tier: s.unlocked, time: s.time });
      log(fmtTime(s.time) + '  licensed ' + R.TIERS[s.unlocked].name + '  seeds ' + s.seeds.toExponential(2) + '  champ speed ' + (R.championSnail(s) ? R.speedOf(s, R.championSnail(s)).toFixed(0) : '-') + ' / rival ' + R.TIERS[s.unlocked].rival.toFixed(0));
    }
    if (events.some(function (e) { return e.type === 'derby'; })) break;
  }
  return { state: s, marks: marks, won: s.won, time: s.time };
}

module.exports = { run: run };

if (require.main === module) {
  var wait = Number(process.argv[2] === undefined ? 3 : process.argv[2]);
  var hours = Number(process.argv[3] || 4);
  var seed = Number(process.argv[4] || 7);
  var res = run({ wait: wait, maxHours: hours, seed: seed, log: console.log });
  var s = res.state;
  console.log(res.won ? 'Moonlight Derby won at ' + fmtTime(res.time) : 'not won after ' + fmtTime(res.time));
  console.log('races ' + s.stats.races + ', bets ' + s.stats.bets + ', won ' + s.stats.wins + ', returned ' + (100 * s.stats.returned / Math.max(1, s.stats.staked)).toFixed(0) + '%, earned ' + s.earned.toExponential(2) + ', shells ' + R.shellsFor(s.earned));
  console.log('owned: ' + R.UPGRADES.filter(function (u) { return s.owned[u.id]; }).map(function (u) { return u.id; }).join(' '));
}
