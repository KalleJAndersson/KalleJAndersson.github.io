// Run with: node find-dermot-2/tests/rules.test.js
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');

var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok  ' + name); }

test('8 places to hide in', function () {
  assert.strictEqual(R.PLACES.length, 8);
  R.PLACES.forEach(function (p) { assert.ok(p.name && p.icon && p.count > 100); });
});

test('a look from a phone is cleaned: unknown values fall back to classic Dermot', function () {
  var l = R.cleanLook({ hat: 'crown<script>', hair: 'red', topStyle: 'tux', top: '#1a1a1a' });
  assert.strictEqual(l.hat, R.CLASSIC.hat);
  assert.strictEqual(l.hair, R.CLASSIC.hair);
  assert.strictEqual(l.topStyle, 'tux');
  assert.strictEqual(l.top, '#1a1a1a');
  assert.strictEqual(l.facialColor, l.hair);
});

test('same place + seed + look gives the same scene on every device', function () {
  var look = R.randomLook(R.makeRng(5));
  var a = R.generateScene('museum', 99, look, { x: 600, y: 700 });
  var b = R.generateScene('museum', 99, JSON.parse(JSON.stringify(look)), { x: 600, y: 700 });
  assert.deepStrictEqual(a.people, b.people);
  assert.deepStrictEqual(a.props, b.props);
});

test('nobody in the crowd looks like the hidden Dermot, however plain he is', function () {
  var plain = R.cleanLook({ hat: 'none', hairStyle: 'short', hair: '#2b1d14', facial: 'none', glasses: 'none', topStyle: 'plain',
    top: '#3b6fd6', extra: 'none', pants: '#2c3e66', item: 'none', skin: '#e0ac85' });
  var looks = [plain, R.cleanLook(R.CLASSIC)];
  for (var i = 0; i < 20; i++) looks.push(R.randomLook(R.makeRng(i + 1)));
  looks.forEach(function (look, i) {
    R.PLACES.forEach(function (pl) {
      var s = R.generateScene(pl.id, 1000 + i, look, null);
      s.people.forEach(function (p) {
        assert.ok(R.sameCount(p, look) <= Object.keys(R.ATTRS).length - R.MIN_DIFF, pl.id + ' has a double of look ' + i);
      });
    });
  });
});

test('nobody stands in front of Dermot\'s head', function () {
  var look = R.cleanLook(R.CLASSIC);
  R.PLACES.forEach(function (pl, i) {
    var base = R.generateScene(pl.id, 7 + i, look, null);
    var spot = R.nearestSpot(base, 640, 800);
    var s = R.generateScene(pl.id, 7 + i, look, spot);
    var d = s.dermot;
    s.people.forEach(function (p) {
      if (p === d) return;
      assert.ok(!(p.y > d.y && p.y - d.y < 34 && Math.abs(p.x - d.x) < 16), pl.id);
    });
  });
});

test('hiding spots: never inside a stall or off the scene', function () {
  var s = R.generateScene('shop', 3, R.CLASSIC, null);
  var aisle = s.props.filter(function (p) { return p.type === 'aisle'; })[0];
  assert.ok(!R.spotOk(s, aisle.x, aisle.y - 20));
  var n = R.nearestSpot(s, aisle.x, aisle.y - 20);
  assert.ok(n && R.spotOk(s, n.x, n.y));
  assert.ok(!R.spotOk(s, -10, 500));
  assert.ok(!R.spotOk(s, 500, 20), 'not up in the sky');
});

test('tapping Dermot hits, tapping next to him misses', function () {
  var base = R.generateScene('zoo', 11, R.CLASSIC, null);
  var spot = R.nearestSpot(base, 400, 600);
  var s = R.generateScene('zoo', 11, R.CLASSIC, spot);
  assert.ok(R.isHit(s, spot.x, spot.y - 25));
  assert.ok(!R.isHit(s, spot.x + 40, spot.y - 25));
});

test('finding: fast is worth more, never below 100, not found is 0', function () {
  assert.strictEqual(R.seekPoints(0), 1000);
  assert.strictEqual(R.seekPoints(12), 880);
  assert.strictEqual(R.seekPoints(89), 110);
  assert.strictEqual(R.seekPoints(R.LIMIT), 100);
  assert.strictEqual(R.seekPoints(null), 0);
  assert.strictEqual(R.seekPoints(R.LIMIT + 1), 0);
});

test('hiding: the longer they look, the more the hider gets', function () {
  assert.strictEqual(R.hidePoints([null, null]), 1000);
  assert.strictEqual(R.hidePoints([R.LIMIT / 2]), 250);
  assert.ok(R.hidePoints([5, 5]) < R.hidePoints([40, 40]));
  var r = R.scoreRound('h', ['a', 'b'], { a: 10 });
  assert.strictEqual(r.seek.a, 900);
  assert.strictEqual(r.seek.b, 0);
  assert.strictEqual(r.hide, Math.round(500 * 10 / R.LIMIT) + 500);
});

test('everyone hides the same number of times, never twice in a row', function () {
  var o = R.turnOrder(['a', 'b', 'c', 'd'], 2, 42);
  assert.strictEqual(o.length, 8);
  ['a', 'b', 'c', 'd'].forEach(function (p) { assert.strictEqual(o.filter(function (x) { return x === p; }).length, 2); });
  for (var i = 1; i < o.length; i++) assert.notStrictEqual(o[i], o[i - 1]);
});

test('standings: total decides, with best hider and best seeker awards', function () {
  var st = R.standings([{ pid: 'a', name: 'A', hide: 900, seek: 500 }, { pid: 'b', name: 'B', hide: 100, seek: 1800 }, { pid: 'c', name: 'C', hide: 0, seek: 0 }]);
  assert.deepStrictEqual(st.list.map(function (p) { return p.pid; }), ['b', 'a', 'c']);
  assert.strictEqual(st.bestHider, 'a');
  assert.strictEqual(st.bestSeeker, 'b');
});

test('room codes are 4 easy letters', function () {
  for (var i = 0; i < 50; i++) assert.ok(/^[A-HJ-NP-Z]{4}$/.test(R.roomCode()));
  assert.strictEqual(R.cleanCode(' ab-cd9e'), 'ABCD');
  assert.strictEqual(R.cleanName('  <Kalle>  '), 'Kalle');
  assert.ok(R.cleanName('A very long name indeed').length <= 12);
});

test('alone: all 8 places once, one Dermot each, and lookalikes that still differ', function () {
  for (var seed = 1; seed < 30; seed++) {
    var rounds = R.soloRounds(seed);
    assert.strictEqual(Object.keys(rounds.reduce(function (o, r) { o[r.place] = 1; return o; }, {})).length, 8);
    rounds.forEach(function (r) {
      var plain = R.generateScene(r.place, r.seed, r.look, r.pos), s = R.generateScene(r.place, r.seed, r.look, r.pos, r.doubles);
      assert.ok(R.spotOk(s, r.pos.x, r.pos.y));
      assert.ok(R.isHit(s, r.pos.x, r.pos.y - 24));
      assert.ok(s.people.length <= plain.people.length + r.doubles);
      s.people.forEach(function (p) { if (!p.dermot) assert.ok(R.sameCount(p, r.look) <= Object.keys(R.ATTRS).length - R.MIN_DIFF); });
      var near = s.people.filter(function (p) { return !p.dermot && R.sameCount(p, r.look) >= 5; }).length;
      assert.ok(near >= r.doubles - 2, near + ' lookalikes of ' + r.doubles);
    });
  }
  assert.deepStrictEqual(R.soloRounds(4), R.soloRounds(4));
});

console.log(passed + ' tests passed');
