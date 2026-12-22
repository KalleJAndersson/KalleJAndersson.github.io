/* node nightbus/tests/party.test.js */
'use strict';
var assert = require('assert');
var P = require('../js/party-rules.js');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function each(mode, fn) {
  P.NIGHTS.forEach(function (T) { for (var i = 0; i < T; i++) for (var s = 1; s <= 60; s++) fn(P.ride(mode, i, T, s * 37), i, T); });
}
function game(names, mode, nights) {
  var clock = { t: 1000 }, seed = R.rng(5);
  var g = P.create({ code: 'TEST', host: 'pid0', now: function () { return clock.t; }, rand: seed, rideMs: function () { return 5000; } });
  names.forEach(function (n, i) { g.act('pid' + i, { t: 'hello', name: n }); });
  if (mode) g.act('pid0', { t: 'mode', mode: mode });
  g.act('pid0', { t: 'nights', nights: nights || 5 });
  g.skip = function (ms) { clock.t += ms; return g.tick(); };
  g.toAsk = function () { while (g.phase() !== 'ask') assert.ok(g.skip(20000)); };
  g.solve = function (pid) {
    g.ride().answerSlots.forEach(function (id, i) { if (id) g.act(pid, { t: 'put', id: id, slot: i }); });
  };
  return g;
}

test('everyone builds the same ride from the same seed', function () {
  assert.deepStrictEqual(P.ride('pairs', 3, 8, 99), P.ride('pairs', 3, 8, 99));
});

test('pairs: every rider has a free window, and the windows at the end are the answer', function () {
  each('pairs', function (r) {
    var at = {};
    r.stops.forEach(function (s) {
      s.off.forEach(function (x) { assert.ok(s.door[x] === 0 || s.door[x] === 1); Object.keys(at).forEach(function (k) { if (at[k] === x) delete at[k]; }); });
      s.on.forEach(function (x) { assert.ok(!at[s.seat[x]]); at[s.seat[x]] = x; });
    });
    r.answerSlots.forEach(function (x, i) { assert.strictEqual(x || undefined, at[i]); });
    assert.deepStrictEqual(r.answerSlots.filter(Boolean).sort(), r.answer.slice().sort());
  });
});

test('nights get harder, and the stowaway is never an ordinary rider', function () {
  ['all', 'pairs'].forEach(function (m) {
    each(m, function (r, i) {
      if (i === 0) assert.ok(!r.sneak);
      if (i === 2) assert.ok(r.sneak);
      if (r.sneak) { assert.ok(r.stops[r.sneak.stop].on.length); assert.ok(!r.riders[r.sneak.who]); }
    });
    var a = P.ride(m, 0, 8, 5), b = P.ride(m, 7, 8, 5);
    assert.ok(b.stops.length > a.stops.length && b.cfg.hop < a.cfg.hop);
  });
});

test('points: right beats fast, wrong places are worth less, the last stop is double', function () {
  var r = P.ride('pairs', 2, 5, 11), good = r.answerSlots, none = good.map(function () { return null; });
  var all = P.score(r, good, 0, null, false);
  assert.strictEqual(all.total, 100 * r.count + 100);
  assert.strictEqual(P.score(r, good, 1, null, false).total, 150 * r.count + 100);
  assert.strictEqual(P.score(r, good, 0, null, true).total, 2 * all.total);
  assert.strictEqual(P.score(r, none, 1, null, false).total, 0);
  var turned = good.slice(1).concat(good[0]);
  assert.ok(P.score(r, turned, 1, null, false).total < all.total);
  var strangers = none.slice(); r.tray.filter(function (x) { return r.answer.indexOf(x) < 0; }).slice(0, 2).forEach(function (x, i) { strangers[i] = x; });
  assert.strictEqual(P.score(r, strangers, 1, null, false).total, 0);
  assert.strictEqual(P.score(r, good, 0, r.sneak.who, false).total, all.total + 150);
  assert.strictEqual(P.score(r, good, 0, P.SNEAKS.filter(function (x) { return x !== r.sneak.who; })[0], false).total, all.total - 50);
});

test('everyone against everyone: a whole game, and the faster of two right answers wins', function () {
  var g = game(['Ann', 'Bo'], 'all', 5);
  assert.ok(!g.act('pid1', { t: 'start' }), 'only the host starts');
  assert.ok(g.act('pid0', { t: 'start' }));
  for (var n = 0; n < 5; n++) {
    g.toAsk();
    g.solve('pid0'); g.act('pid0', { t: 'ready', on: true });
    g.skip(4000);
    g.solve('pid1');
    assert.strictEqual(g.phase(), 'ask');
    g.act('pid1', { t: 'ready', on: true });
    assert.strictEqual(g.phase(), 'reveal');
    var v = g.view('pid0');
    assert.ok(v.sides[0].last.perfect && v.sides[1].last.perfect);
    assert.ok(v.sides[0].last.total > v.sides[1].last.total);
    g.act('pid0', { t: 'next' });
  }
  assert.strictEqual(g.phase(), 'end');
  g.act('pid0', { t: 'again' });
  assert.strictEqual(g.phase(), 'lobby');
});

test('time out: what is on the board counts, without speed points', function () {
  var g = game(['Ann', 'Bo']);
  g.act('pid0', { t: 'start' }); g.toAsk(); g.solve('pid0');
  g.skip(1e6);
  var l = g.view('pid0').sides;
  assert.strictEqual(g.phase(), 'reveal');
  assert.ok(l[0].last.base > 0 && l[0].last.speed === 0 && l[1].last.total === 0);
});

test('pairs against one player: shared board, both must hand in, one door each from night two', function () {
  var g = game(['Ann', 'Bo', 'Cy'], 'pairs');
  assert.ok(!g.act('pid0', { t: 'start' }), 'needs a pair');
  g.act('pid0', { t: 'pair', with: 'pid1' });
  assert.ok(!g.act('pid2', { t: 'pair', with: 'pid1' }), 'Bo is taken');
  assert.ok(g.act('pid0', { t: 'start' }));
  assert.strictEqual(g.sides().length, 2);
  assert.strictEqual(g.view('pid0').my.door, null);
  g.toAsk();
  var slots = g.ride().answerSlots, ids = slots.filter(Boolean);
  g.act('pid0', { t: 'put', id: ids[0], slot: slots.indexOf(ids[0]) });
  assert.strictEqual(g.view('pid1').my.board[slots.indexOf(ids[0])], ids[0]);
  assert.strictEqual(g.view('pid2').my.board.filter(Boolean).length, 0);
  g.solve('pid1');
  g.act('pid0', { t: 'ready', on: true });
  assert.ok(!g.view('pid0').my.done);
  g.act('pid1', { t: 'take', id: ids[0] });
  assert.strictEqual(g.view('pid0').my.ready.length, 0, 'a change takes the hand-in back');
  g.solve('pid1');
  g.act('pid0', { t: 'ready', on: true }); g.act('pid1', { t: 'ready', on: true });
  assert.ok(g.view('pid0').my.done);
  g.leave('pid2');
  assert.strictEqual(g.phase(), 'reveal', 'nobody waits for a phone that is gone');
  g.act('pid2', { t: 'hello', name: 'Cy' });
  g.act('pid0', { t: 'next' });
  assert.deepStrictEqual([g.view('pid0').my.door, g.view('pid1').my.door].sort(), [0, 1]);
  assert.strictEqual(g.view('pid2').my.door, null);
});

test('lifelines: once each, one per night, and they do what they say', function () {
  for (var round = 0; round < 40; round++) {
    var g = game(['Ann', 'Bo', 'Cy'], round % 2 ? 'pairs' : 'all');
    g.act('pid0', { t: 'pair', with: 'pid2' });
    g.act('pid0', { t: 'start' });
    for (var k = 0; k < round % 5; k++) { g.toAsk(); g.skip(1e6); g.act('pid0', { t: 'next' }); }
    g.toAsk();
    assert.ok(!g.act('pid0', { t: 'life', kind: 'bump' }), 'nobody to bump yet');
    g.solve('pid1');
    g.act('pid1', { t: 'ready', on: false });
    var before = g.view('pid1').my.board.slice();
    assert.ok(g.act('pid0', { t: 'life', kind: 'bump' }));
    var after = g.view('pid1').my.board;
    assert.ok(after.filter(Boolean).length < before.filter(Boolean).length);
    after.forEach(function (x, i) { if (x) assert.notStrictEqual(before[i], x); });
    assert.strictEqual(g.view('pid1').my.news.kind, 'bump');
    assert.ok(!g.act('pid0', { t: 'life', kind: 'fog' }), 'one per night');
    assert.ok(g.act('pid1', { t: 'life', kind: 'ticket' }));
    var v = g.view('pid1').my, r = g.ride(), at = v.board.indexOf(v.locked[0]);
    assert.ok(r.answer.indexOf(v.locked[0]) >= 0);
    if (r.cfg.ask === 'order' || r.cfg.ask === 'seats') assert.strictEqual(r.answerSlots[at], v.locked[0]);
    assert.ok(!g.act('pid1', { t: 'take', id: v.locked[0] }), 'checked tickets stay');
    assert.strictEqual(v.lives.length, 3);
  }
});

test('ticket check on a full, wrong bus never overfills it', function () {
  for (var s = 0; s < 60; s++) {
    var g = game(['Ann', 'Bo'], 'all');
    g.act('pid0', { t: 'start' });
    for (var k = 0; k < s % 5; k++) { g.toAsk(); g.skip(1e6); g.act('pid0', { t: 'next' }); }
    g.toAsk();
    var r = g.ride();
    r.tray.filter(function (x) { return r.answer.indexOf(x) < 0; }).concat(r.answer.slice().reverse()).forEach(function (id) { g.act('pid0', { t: 'put', id: id }); });
    assert.ok(g.act('pid0', { t: 'life', kind: 'ticket' }));
    var b = g.view('pid0').my.board.filter(Boolean);
    assert.ok(b.length <= r.count && new Set(b).size === b.length);
  }
});

test('a shared screen can host without playing, and never shows what a door hides', function () {
  var g = P.create({ code: 'TV', host: 'tvtv', rideMs: function () { return 1; }, now: function () { return 1; } });
  g.act('tvtv', { t: 'hello', screen: true });
  g.act('pid1', { t: 'hello', name: 'Ann' }); g.act('pid2', { t: 'hello', name: 'Ann' }); g.act('pid3', { t: 'hello', name: 'Cy' });
  assert.deepStrictEqual(g.view('tvtv').players.map(function (p) { return p.name; }), ['Ann', 'Ann 2', 'Cy']);
  assert.ok(g.view('pid1').run && !g.view('pid2').run, 'the first phone can start');
  assert.ok(g.act('pid1', { t: 'start' }));
  assert.strictEqual(g.sides().length, 3);
  assert.ok(!g.view('tvtv').my);
});

test('a player who comes late hops on the next night', function () {
  var g = game(['Ann', 'Bo']);
  g.act('pid0', { t: 'start' }); g.toAsk();
  g.act('pid7', { t: 'hello', name: 'Di' });
  assert.ok(!g.view('pid7').my);
  g.skip(1e6); g.act('pid0', { t: 'next' });
  assert.ok(g.view('pid7').my);
});

console.log(passed + ' passed');
