/* Run: node circus/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function near(a, b, eps, msg) { assert.ok(Math.abs(a - b) <= (eps || 1e-9), (msg || '') + ' ' + a + ' vs ' + b); }
function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

// Run the clock to the start of the next betting window.
function toNextRace(s) {
  var all = [];
  var guard = 0;
  do { all = all.concat(R.tick(s, 0.5)); } while (!(s.phase === 'betting' && all.some(function (e) { return e.type === 'finish'; })) && ++guard < 1000);
  return all;
}

test('a new game: four factions, you back the Greens, the rivals start ahead', function () {
  var s = R.newState(2, 1);
  assert.strictEqual(R.FACTIONS.length, 4);
  assert.strictEqual(s.patron, 2);
  assert.strictEqual(R.patronLevel(s), 0);
  R.rivalsOf(2).forEach(function (f) { assert.ok(s.rivals[f] >= 0); });
  assert.ok(Math.max.apply(null, s.rivals) > 0);
  assert.strictEqual(s.phase, 'betting');
  assert.strictEqual(s.title, 0);
});

test('chances add up to one, and the stronger faction is more likely to win', function () {
  var p = R.chancesFor([0, 1, 2, 3]);
  near(sum(p), 1);
  assert.ok(p[3] > p[2] && p[2] > p[1] && p[1] > p[0]);
  near(p[1] / p[0], R.STR_BASE);
});

test('with no secret edge every bet loses money on average (the house margin)', function () {
  var s = R.newState(1, 3);
  s.race.tip = null;
  for (var f = 0; f < 4; f++) {
    assert.ok(R.valueOf(s, f) <= 1 - R.margin(s) + 1e-9, 'faction ' + f + ' value ' + R.valueOf(s, f));
  }
});

test('a stable upgrade opens a window of good odds that closes as the bookmakers learn', function () {
  var s = R.newState(2, 5);
  s.coins = 1e6;
  s.race.tip = null;
  var before = R.valueOf(s, 2);
  assert.ok(R.buyStable(s, 'horses'));
  assert.ok(R.buyStable(s, 'horses'));
  var after = R.valueOf(s, 2);
  assert.ok(after > 1.2, 'value right after upgrade ' + after);
  assert.ok(after > before);
  var L = R.patronLevel(s);
  for (var i = 0; i < 80; i++) toNextRace(s);
  assert.ok(Math.abs(s.form - L) < 0.05, 'form ' + s.form + ' level ' + L);
});

test('the practice track slows the bookmakers down', function () {
  var s = R.newState(2, 5);
  var base = R.learnRate(s);
  s.coins = 1e9;
  assert.ok(R.buyExtra(s, 'track'));
  near(R.learnRate(s), base * 0.75);
  while (R.buyExtra(s, 'track')) { /* to the max */ }
  assert.strictEqual(s.extras.track, 4);
  assert.ok(R.extraMaxed(s, 'track'));
});

test('rivals train toward your level, but never get worse', function () {
  var s = R.newState(0, 9);
  s.coins = 1e9;
  for (var i = 0; i < 10; i++) R.buyStable(s, 'driver');
  var r0 = s.rivals.slice();
  for (i = 0; i < 20; i++) toNextRace(s);
  R.rivalsOf(0).forEach(function (f) { assert.ok(s.rivals[f] > r0[f], 'rival ' + f); });
  // A rival far above you stays put.
  var t = R.newState(0, 9);
  t.rivals[1] = 50;
  toNextRace(t);
  assert.strictEqual(t.rivals[1], 50);
});

test('betting: stake leaves your purse, can be changed or taken back, not during the race', function () {
  var s = R.newState(2, 11);
  assert.ok(!R.placeBet(s, 2, 0));
  assert.ok(!R.placeBet(s, 2, 51));
  assert.ok(R.placeBet(s, 2, 30));
  assert.strictEqual(s.coins, 20);
  assert.ok(R.placeBet(s, 0, 50));          // replaces the first bet
  assert.strictEqual(s.coins, 0);
  assert.deepStrictEqual([s.bet.faction, s.bet.amount], [0, 50]);
  assert.ok(R.cancelBet(s));
  assert.strictEqual(s.coins, 50);
  R.placeBet(s, 2, 10);
  R.tick(s, R.BET_SECONDS);
  assert.strictEqual(s.phase, 'racing');
  assert.ok(!R.placeBet(s, 1, 5));
  assert.ok(!R.cancelBet(s));
});

test('a winning bet pays stake × odds (odds fixed when the race starts), a losing one is gone', function () {
  var wins = 0, losses = 0;
  for (var seed = 1; seed < 60 && (wins < 3 || losses < 3); seed++) {
    var s = R.newState(2, seed);
    s.ride = false;
    R.placeBet(s, 2, 40);
    var ev = R.tick(s, R.BET_SECONDS);
    var start = ev.filter(function (e) { return e.type === 'start'; })[0];
    var o = s.race.odds[2];
    var before = s.coins;
    var fin = R.tick(s, R.RACE_SECONDS).filter(function (e) { return e.type === 'finish'; })[0];
    assert.strictEqual(fin.winner, start.winner);
    var prize = start.winner === 2 ? fin.prize : 0;
    if (start.winner === 2) {
      wins++;
      assert.strictEqual(fin.payout, Math.floor(40 * o));
      near(s.coins - before, fin.payout + prize, 1e-6);
    } else {
      losses++;
      assert.strictEqual(fin.payout, 0);
      near(s.coins - before, 0, 1e-6);
    }
  }
  assert.ok(wins >= 3 && losses >= 3);
});

test('let it ride: winnings stay on the slip, the streak grows, banking pays out', function () {
  for (var seed = 1; seed < 200; seed++) {
    var s = R.newState(2, seed);
    s.ride = true;
    s.rivals = [-20, -20, 0, -20]; // the Greens nearly always win
    s.form = 0;
    R.placeBet(s, 2, 50);
    var ev = toNextRace(s);
    var fin = ev.filter(function (e) { return e.type === 'finish'; })[0];
    if (fin.winner !== 2) continue;
    assert.ok(s.bet, 'the payout rides on');
    assert.strictEqual(s.bet.streak, 1);
    assert.strictEqual(s.bet.amount, fin.payout);
    var coins = s.coins;
    assert.ok(R.placeBet(s, 3));            // move the riding stake to another faction
    assert.strictEqual(s.bet.faction, 3);
    assert.strictEqual(s.coins, coins);
    assert.ok(R.cancelBet(s));              // bank it
    near(s.coins, coins + fin.payout);
    return;
  }
  assert.fail('no winning race found');
});

test('Felix the tout: gossip is true before you hear it, but only counts for you once heard', function () {
  var s = null;
  for (var seed = 1; seed < 200; seed++) {
    s = R.newState(2, seed);
    if (s.race.tip && s.race.tip.kind === 'lame') break;
  }
  var tip = s.race.tip;
  assert.ok(tip);
  assert.notStrictEqual(tip.faction, 2);
  var known = R.knownChances(s), truth = R.trueChances(s), pub = R.publicChances(s);
  assert.ok(truth[tip.faction] < known[tip.faction]);
  near(known[tip.faction], pub[tip.faction]);
  assert.ok(R.hearTip(s));
  assert.ok(!R.hearTip(s));
  near(R.knownChances(s)[tip.faction], truth[tip.faction]);
  // The bookmakers never hear it.
  near(R.publicChances(s)[tip.faction], pub[tip.faction]);
});

test('the betting scribe bets on your faction only when the odds are good', function () {
  var s = R.newState(2, 13);
  s.coins = 1e6;
  R.buyExtra(s, 'scribe');
  s.race.tip = null;
  assert.ok(!R.autoBet(s), 'no edge yet');
  R.buyStable(s, 'horses'); R.buyStable(s, 'horses');
  assert.ok(R.autoBet(s));
  assert.strictEqual(s.bet.faction, 2);
  near(s.bet.amount, Math.floor((s.coins + s.bet.amount) * s.auto.frac), 1);
});

test('a broke player gets the grain dole', function () {
  var s = R.newState(2, 21);
  s.rivals = [30, 30, 0, 30];
  R.placeBet(s, 2, 50);
  var fin = toNextRace(s).filter(function (e) { return e.type === 'finish'; })[0];
  if (fin.winner !== 2) {
    assert.ok(fin.dole);
    assert.strictEqual(s.coins, R.DOLE);
  }
});

test('city shops earn every second; 25 of a kind pays double', function () {
  var s = R.newState(2, 1);
  s.coins = 1e9;
  for (var i = 0; i < 24; i++) R.buyCity(s, 'bread');
  var r24 = R.incomePerSecond(s);
  R.buyCity(s, 'bread');
  near(R.incomePerSecond(s) / r24, 25 / 24 * 2, 1e-9);
  var c = s.coins;
  R.tick(s, 2);
  near(s.coins - c, 2 * R.incomePerSecond(s), 1e-6);
});

test('the cursus honorum uses the real census: 400,000 and one million sesterces', function () {
  assert.strictEqual(R.TITLES[1].name, 'Equestrian');
  assert.strictEqual(R.TITLES[1].cost, 400000);
  assert.strictEqual(R.TITLES[2].name, 'Senator');
  assert.strictEqual(R.TITLES[2].cost, 1000000);
  var s = R.newState(2, 1);
  assert.ok(!R.buyTitle(s));
  s.coins = 4e5;
  assert.ok(R.buyTitle(s));
  assert.strictEqual(s.coins, 0);
  assert.ok(R.margin(s) < R.TITLES[0].margin);
});

test('buying the Empire wins; a new dynasty costs and pays 100× more and keeps the scribe', function () {
  var s = R.newState(2, 1);
  s.coins = 1e12;
  R.buyExtra(s, 'scribe');
  while (R.buyTitle(s)) { /* climb */ }
  assert.strictEqual(R.TITLES[s.title].id, 'emperor');
  assert.ok(s.won);
  var n = R.newDynasty(s);
  assert.strictEqual(n.dynasty, 1);
  assert.strictEqual(n.title, 0);
  assert.strictEqual(n.extras.scribe, 1);
  assert.strictEqual(R.titleCost(n, 4), 2.5e10);
  assert.strictEqual(R.stableCost(n, 'hay'), 1200);
  assert.ok(R.cityRateOf(n, 'bread') === 0);
  assert.strictEqual(R.newDynasty(R.newState(2, 1)), null);
});

test('time away: shops keep selling and the scribe keeps betting, up to 8 hours', function () {
  var s = R.newState(2, 3);
  s.coins = 1e5;
  R.buyExtra(s, 'scribe');
  R.buyCity(s, 'bread');
  R.buyStable(s, 'driver');
  var r = R.catchUp(s, 24 * 3600);
  assert.strictEqual(r.seconds, R.OFFLINE_CAP_SECONDS);
  var cycle = R.BET_SECONDS + R.RACE_SECONDS;
  assert.ok(Math.abs(r.races - R.OFFLINE_CAP_SECONDS / cycle) <= 2, 'races ' + r.races);
  assert.ok(r.betsWon > 0);
});

test('saves round-trip, and bad saves are refused', function () {
  var s = R.newState(3, 77);
  s.coins = 1234; s.stable.hay = 3; s.city.tavern = 2; R.placeBet(s, 3, 100);
  var t = R.deserialize(R.serialize(s));
  assert.deepStrictEqual(t, s);
  assert.strictEqual(R.deserialize('nope'), null);
  assert.strictEqual(R.deserialize('{"version":1,"coins":"x"}'), null);
  var u = R.deserialize('{"version":1,"coins":5,"patron":0,"stable":{"hay":-3}}');
  assert.strictEqual(u.stable.hay, 0);
});

test('numbers read as words; race numbers in Roman numerals', function () {
  assert.strictEqual(R.fmt(950), '950');
  assert.strictEqual(R.fmt(12345), '12,345');
  assert.strictEqual(R.fmt(2.5e8), '250 million');
  assert.strictEqual(R.fmt(1.17e15), '1.17 quadrillion');
  assert.strictEqual(R.roman(7), 'VII');
  assert.strictEqual(R.roman(1994), 'MCMXCIV');
});

test('balance: the betting bot buys the Empire in 30 to 120 minutes, mostly from bets', function () {
  [1, 2, 3].forEach(function (seed) {
    var r = sim.run(seed, 3, 0, 'kelly', true);
    assert.ok(r.won, 'seed ' + seed + ' did not finish');
    assert.ok(r.time > 30 * 60 && r.time < 120 * 60, 'seed ' + seed + ' took ' + r.time + ' s');
    assert.ok(r.bets > 0.8 * (r.bets + r.prizes + r.city), 'bets should be the engine');
  });
});

test('balance: idle play (scribe only) also gets there, just slower', function () {
  var r = sim.run(1, 4, 0, 'idle', true);
  assert.ok(r.won);
  var k = sim.run(1, 4, 0, 'kelly', true);
  assert.ok(r.time > k.time);
});

test('balance: later dynasties go faster', function () {
  var t0 = sim.run(4, 3, 0, 'kelly', true).time;
  var t1 = sim.run(4, 3, 1, 'kelly', true).time;
  assert.ok(t1 < t0, t1 + ' vs ' + t0);
});

console.log(passed + ' tests passed');
