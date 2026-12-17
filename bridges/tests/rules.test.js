/* Run: node bridges/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var D = require('../js/levels.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// An independent brute force: try every order of crossings (no memo), used
// to double-check the solver on the small towns.
function brute(level, choice) {
  var g = R.makeGraph(level, choice);
  var req = 0;
  g.edges.forEach(function (e, i) { if (e.required) req |= 1 << i; });
  var starts = level.start ? [level.start] : level.nodes.map(function (n) { return n.id; });
  function go(start, at, used) {
    if ((used & req) === req) {
      if (level.end === 'start' ? at === start : level.end ? at === level.end : true) return true;
    }
    for (var i = 0; i < g.edges.length; i++) {
      if (used & (1 << i)) continue;
      var e = g.edges[i];
      if (e.a === at) { if (go(start, e.b, used | (1 << i))) return true; }
      else if (e.b === at && e.kind !== 'oneway') { if (go(start, e.a, used | (1 << i))) return true; }
    }
    return false;
  }
  return starts.some(function (s) { return go(s, s, 0); });
}

// Replays a solver path with the same moves a player makes.
function replay(level, choice, sol) {
  var w = R.newWalk(level, choice);
  assert.ok(R.startAt(w, sol.start), level.id + ': start');
  sol.edges.forEach(function (i) { assert.ok(R.cross(w, i), level.id + ': cross ' + i); });
  return w;
}

test('every level is well formed', function () {
  var ids = {};
  D.LEVELS.forEach(function (l) {
    assert.ok(!ids[l.id], 'duplicate id ' + l.id); ids[l.id] = true;
    assert.ok(D.DISTRICTS.some(function (d) { return d.id === l.district; }), l.id + ' district');
    var nodes = {};
    l.nodes.forEach(function (n) { nodes[n.id] = n; if (n.kind !== 'bank') assert.ok(n.x >= 8 && n.x <= 92 && n.y >= 26 && n.y <= 116, l.id + ' ' + n.id + ' on the map'); });
    l.edges.concat(l.build ? l.build.sites : []).forEach(function (e) {
      assert.ok(nodes[e[0]] && nodes[e[1]] && e[0] !== e[1], l.id + ' edge ' + e);
    });
    if (l.start) assert.ok(nodes[l.start]);
    if (l.end && l.end !== 'start') assert.ok(nodes[l.end]);
    assert.ok(l.edges.length + (l.build ? l.build.count : 0) <= R.MAX_EDGES);
    assert.ok(l.expect === 'possible' || l.expect === 'impossible', l.id + ' says what to expect');
  });
});

test('each level is possible or impossible exactly as designed', function () {
  D.LEVELS.forEach(function (l) {
    assert.strictEqual(R.isPossible(l), l.expect === 'possible', l.id);
  });
});

test('solver agrees with a plain brute force on every plan of the smaller towns', function () {
  D.LEVELS.forEach(function (l) {
    if (l.edges.length > 13) return;
    var plans = [{}];
    if (l.build) plans = combos(l.build.sites.length, l.build.count).map(function (c) { return { built: c }; });
    if (l.close) plans = combos(l.edges.length, l.close.count).map(function (c) { return { closed: c }; });
    plans.forEach(function (p) {
      assert.strictEqual(!!R.solve(R.makeGraph(l, p)), brute(l, p), l.id + ' ' + JSON.stringify(p));
    });
  });
  function combos(n, k) {
    var res = [];
    (function rec(from, pick) {
      if (pick.length === k) { res.push(pick.slice()); return; }
      for (var i = from; i < n; i++) { pick.push(i); rec(i + 1, pick); pick.pop(); }
    })(0, []);
    return res;
  }
});

test('every solution replays as a finished walk that lights every bridge once', function () {
  D.LEVELS.forEach(function (l) {
    R.workingChoices(l).forEach(function (c) {
      var sol = R.solve(R.makeGraph(l, c));
      var w = replay(l, c, sol);
      assert.ok(w.done, l.id + ' done');
      assert.strictEqual(R.lit(w), R.requiredCount(w), l.id + ' all lit');
    });
  });
});

test('impossible towns obey Euler: too many odd lands or unbalanced arrows', function () {
  D.LEVELS.filter(function (l) { return l.expect === 'impossible'; }).forEach(function (l) {
    var g = R.makeGraph(l);
    var odd = R.oddLands(g).length;
    var oneway = l.edges.some(function (e) { return e[2] === 'oneway'; });
    assert.ok(odd > 2 || oneway, l.id);
  });
  // the real Königsberg: Kneiphof 5, the others 3
  var kb = R.makeGraph(R.levelById(D, 'seven-bridges'));
  assert.deepStrictEqual(R.degrees(kb), { n: 3, k: 5, l: 3, s: 3 });
});

test('build and close levels need the right plan: some plans fail', function () {
  D.LEVELS.filter(R.needsSetup).forEach(function (l) {
    var total = l.build ? R.workingChoices(l).length : R.workingChoices(l).length;
    var all = l.build ? choose(l.build.sites.length, l.build.count) : choose(l.edges.length, l.close.count);
    // mend-the-town is the gentle first build: any of its sites works
    assert.ok(total >= 1 && (total < all || l.id === 'mend-the-town'), l.id + ': ' + total + ' of ' + all + ' plans work');
  });
  function choose(n, k) { var r = 1; for (var i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; }
});

test('ferries and arrows matter where the level says so', function () {
  var ferry = R.levelById(D, 'the-ferryman');
  var noFerry = { id: 'x', nodes: ferry.nodes, edges: ferry.edges.filter(function (e) { return e[2] !== 'ferry'; }) };
  assert.ok(R.isPossible(ferry) && !R.isPossible(noFerry), 'the ferry saves Königsberg');
  var two = R.levelById(D, 'two-ferries');
  var sol = R.solve(R.makeGraph(two));
  var g = R.makeGraph(two);
  var ferriesUsed = sol.edges.filter(function (i) { return g.edges[i].kind === 'ferry'; }).length;
  assert.strictEqual(ferriesUsed, 2, 'two-ferries needs both boats');
  var weir = R.levelById(D, 'frozen-weir');
  var flat = { id: 'y', nodes: weir.nodes, edges: weir.edges.map(function (e) { return [e[0], e[1]]; }) };
  assert.ok(!R.isPossible(weir) && R.isPossible(flat), 'the arrows are what break the frozen weir');
});

test('walk rules: once per bridge, one-way, undo, stuck', function () {
  var l = R.levelById(D, 'twin-bridges'); // n=a twice, a-s once
  var w = R.newWalk(l);
  assert.ok(R.startAt(w, 'n'));
  assert.ok(!R.startAt(w, 'a'), 'cannot start twice');
  assert.ok(R.cross(w, 0));
  assert.ok(!R.cross(w, 0), 'not the same bridge twice');
  assert.ok(R.cross(w, 2)); // a -> s
  assert.ok(R.stuck(w), 'stuck on the south bank with one dark bridge');
  var h = R.hint(w);
  // starting on the north bank (two bridges, even) can never work
  assert.strictEqual(h.undo, 3, 'hint says to start somewhere else: ' + JSON.stringify(h));
  R.undo(w); R.undo(w);
  assert.strictEqual(w.at, 'n');
  R.undo(w);
  assert.strictEqual(w.start, null);
  assert.strictEqual(R.hint(w).start, 'a');
  R.startAt(w, 'a');
  R.cross(w, 0); R.cross(w, 1);
  assert.ok(!w.done);
  R.cross(w, 2);
  assert.ok(w.done && !R.stuck(w));

  var cur = R.levelById(D, 'against-current');
  var cw = R.newWalk(cur);
  R.startAt(cw, 'a');
  // edge 0 is n -> a: not allowed from a
  assert.ok(!R.cross(cw, 0), 'one-way bridge refuses the wrong way');
  assert.ok(R.moves(cw).indexOf(4) >= 0, 'a -> s is allowed');

  var home = R.levelById(D, 'home-for-supper');
  var hw = R.newWalk(home);
  assert.ok(!R.startAt(hw, 'n'), 'must start at the inn');
  assert.ok(R.startAt(hw, 'h'));
});

test('hints always lead to a finished walk', function () {
  D.LEVELS.filter(function (l) { return l.expect === 'possible'; }).forEach(function (l) {
    var c = R.workingChoices(l)[0];
    var w = R.newWalk(l, c);
    var h = R.hint(w);
    R.startAt(w, h.start);
    var guard = 0;
    while (!w.done && guard++ < 50) {
      h = R.hint(w);
      assert.ok(h && h.cross !== undefined, l.id + ' hint while walking');
      R.cross(w, h.cross);
    }
    assert.ok(w.done, l.id);
  });
});

test('random towns (daily walk and strolls) are always walkable for a year and more', function () {
  var d0 = new Date(2026, 11, 1);
  var kinds = { circuit: 0, oneway: 0, fixed: 0 };
  for (var k = 0; k < 400; k++) {
    var d = new Date(d0.getTime() + k * 86400000);
    var l = R.dailyLevel(R.dateKey(d));
    assert.ok(R.isPossible(l), l.id);
    assert.ok(l.edges.length >= 7 && l.edges.length <= 15, l.id + ' size ' + l.edges.length);
    if (l.end === 'start') kinds.circuit++;
    if (l.start) kinds.fixed++;
    if (l.edges.some(function (e) { return e[2] === 'oneway'; })) kinds.oneway++;
  }
  assert.ok(kinds.circuit > 20 && kinds.oneway > 40 && kinds.fixed > 40, JSON.stringify(kinds));
  assert.deepStrictEqual(R.dailyLevel('2026-12-24'), R.dailyLevel('2026-12-24'), 'same town for everyone on a date');
  for (var n = 1; n <= 300; n++) assert.ok(R.isPossible(R.strollLevel(n)), 'stroll ' + n);
});

test('stars: finishing, no hints, no going back', function () {
  assert.strictEqual(R.starsFor({ hints: 0, undos: 0, restarts: 0, wrongClaims: 0 }), 3);
  assert.strictEqual(R.starsFor({ hints: 1, undos: 0, restarts: 0, wrongClaims: 0 }), 2);
  assert.strictEqual(R.starsFor({ hints: 0, undos: 2, restarts: 0, wrongClaims: 0 }), 2);
  assert.strictEqual(R.starsFor({ hints: 0, undos: 0, restarts: 0, wrongClaims: 1 }), 2);
  assert.strictEqual(R.starsFor({ hints: 2, undos: 1, restarts: 1, wrongClaims: 0 }), 1);
});

test('progress: districts open in order and with enough lanterns', function () {
  var s = R.newState(0);
  assert.ok(R.levelUnlocked(s, D, D.LEVELS[0]));
  assert.ok(!R.levelUnlocked(s, D, D.LEVELS[1]));
  assert.ok(!R.districtUnlocked(s, D, 1));
  assert.ok(!R.claimUnlocked(s, D) && !R.dailyUnlocked(s, D));
  R.districtLevels(D, 'altstadt').forEach(function (l) { R.finishLevel(s, D, l, 1); });
  assert.ok(R.dailyUnlocked(s, D));
  assert.ok(!R.districtUnlocked(s, D, 1), 'five lanterns are not enough for Kneiphof');
  R.districtLevels(D, 'altstadt').forEach(function (l) { R.finishLevel(s, D, l, 2); });
  assert.ok(R.districtUnlocked(s, D, 1));
  // all the way with two stars each: every district opens
  D.LEVELS.forEach(function (l) { R.finishLevel(s, D, l, 2); });
  D.DISTRICTS.forEach(function (d, i) { assert.ok(R.districtUnlocked(s, D, i), d.id); });
  assert.ok(R.claimUnlocked(s, D));
  assert.strictEqual(R.lettersAvailable(s, D).length, D.LETTERS.length);
});

test('rewards: replays only pay for better stars', function () {
  var s = R.newState(0);
  var l = D.LEVELS[0];
  var a = R.finishLevel(s, D, l, 1);
  var b = R.finishLevel(s, D, l, 1);
  var c = R.finishLevel(s, D, l, 3);
  assert.ok(a.reward > 0 && b.reward === 0 && c.reward === 20);
  assert.strictEqual(s.stars[l.id], 3);
});

test('daily streak counts days in a row and resets after a gap', function () {
  var s = R.newState(0);
  assert.strictEqual(R.finishDaily(s, '2026-12-16').streak, 1);
  assert.ok(R.finishDaily(s, '2026-12-16').already);
  assert.strictEqual(R.finishDaily(s, '2026-12-17').streak, 2);
  assert.strictEqual(R.finishDaily(s, '2026-12-18').streak, 3);
  assert.ok(R.streakAlive(s, '2026-12-19') && R.streakAlive(s, '2026-12-20') && !R.streakAlive(s, '2026-12-21'));
  assert.strictEqual(R.finishDaily(s, '2026-12-21').streak, 1);
  assert.strictEqual(s.daily.best, 3);
  assert.strictEqual(R.daysBetween('2026-12-31', '2027-01-01'), 1);
});

test('town: strollers pay while away, capped at 12 hours', function () {
  var s = R.newState(0);
  D.LEVELS.slice(0, 5).forEach(function (l) { R.finishLevel(s, D, l, 3); });
  var rate = R.ratePerMinute(s, D);
  assert.strictEqual(rate, 15 * 0.5);
  s.thaler = 0;
  var r = R.catchUp(s, D, 60 * 1000);
  assert.ok(Math.abs(r.thaler - rate) < 1e-9);
  r = R.catchUp(s, D, 60 * 1000 + 48 * 3600 * 1000);
  assert.strictEqual(r.seconds, 12 * 3600);
  s.thaler = 1e6;
  assert.ok(R.buy(s, D, 'pretzels'));
  assert.ok(!R.buy(s, D, 'pretzels'), 'only once');
  assert.ok(!R.buy(s, D, 'walk'), 'locked behind lanterns');
  assert.strictEqual(R.ratePerMinute(s, D), rate + 1);
});

test('every town decoration can be earned in a full playthrough', function () {
  // two stars on everything, a month of daily walks, 40 strolls and two hours of strollers
  var s = R.newState(0);
  D.LEVELS.forEach(function (l) { R.finishLevel(s, D, l, 3); });
  for (var k = 0; k < 30; k++) R.finishDaily(s, R.dateKey(new Date(2027, 0, 1 + k)));
  for (var n = 0; n < 40; n++) R.finishStroll(s);
  var bought = 0, minutes = 0;
  D.DECOR.forEach(function (d) {
    while (!R.canBuy(s, D, d.id) && minutes < 60 * 24) { R.advance(s, D, 60); minutes++; }
    if (R.buy(s, D, d.id)) bought++;
  });
  assert.strictEqual(bought, D.DECOR.length);
  console.log('   (everything bought after about ' + Math.round(minutes / 60 * 10) / 10 + ' h of strollers on top of the walks)');
  assert.ok(minutes < 60 * 8, 'not a grind: ' + minutes + ' min');
});

test('save round trip', function () {
  var s = R.newState(5);
  R.finishLevel(s, D, D.LEVELS[0], 3);
  s.decor.pretzels = true;
  var t = R.deserialize(R.serialize(s));
  assert.deepStrictEqual(t, s);
  assert.deepStrictEqual(Object.keys(R.deserialize('nonsense', 7)), Object.keys(R.newState(7)));
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(R.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!R.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!R.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(R.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

console.log('\n' + passed + ' tests passed');
