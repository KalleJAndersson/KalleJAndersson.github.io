/* node caferegulars/tests/party.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js'), P = require('../js/party-rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function pid(i) { return 'pid' + i; }

// A café with n players and a clock that only moves when we say so.
function cafe(n, seed) {
  var c = { t: 1000 };
  c.g = P.create({ code: 'ABCD', host: pid(0), now: function () { return c.t; }, rand: R.rng(seed || 1) });
  for (var i = 0; i < n; i++) c.g.act(pid(i), { t: 'hello', name: 'P' + i });
  c.S = c.g.state();
  c.run = function (ms) { for (var e = c.t + ms; c.t < e;) { c.t += 100; c.g.tick(); } };
  c.until = function (ok, each) { for (var k = 0; k < 20000 && !ok(); k++) { c.t += 100; c.g.tick(); if (each) each(); } assert.ok(ok(), 'got there'); };
  c.waiting = function () { return c.g.today().guests.filter(function (g) { return g.st === 'wait'; }); };
  c.serve = function (g, dish) { return c.g.act(c.g.holder(dish), { t: 'serve', who: g.id, dish: dish }); };
  c.serveAll = function (g) { g.order.forEach(function (d) { if (g.got.indexOf(d) < 0) c.serve(g, d); }); };
  // A crew that never forgets and serves at once.
  c.day = function () { c.until(function () { return c.S.phase === 'done'; }, function () { c.waiting().forEach(c.serveAll); }); };
  c.next = function () { c.g.act(pid(0), { t: 'next' }); };
  c.see = function (p, g) { return c.g.view(p).guests.filter(function (x) { return x.id === g.id; })[0]; };
  c.wrong = function (g) { return c.g.today().menu.filter(function (d) { return g.order.indexOf(d) < 0; })[0]; };
  return c;
}
function opened(n, seed) {
  var c = cafe(n, seed);
  c.g.act(pid(0), { t: 'start' });
  c.until(function () { return c.S.phase === 'work'; });
  return c;
}
function firstWaiting(c) { c.until(function () { return c.waiting().length > 0; }); return c.waiting()[0]; }

test('it takes two, and only the host opens', function () {
  var c = cafe(1);
  assert.strictEqual(c.g.act(pid(0), { t: 'start' }), false);
  c.g.act(pid(1), { t: 'hello', name: 'B' });
  assert.strictEqual(c.g.act(pid(1), { t: 'start' }), false);
  assert.strictEqual(c.g.act(pid(0), { t: 'start' }), true);
});

test('a ninth player does not fit, and equal names get a number', function () {
  var c = cafe(8);
  assert.strictEqual(c.g.act('late1', { t: 'hello', name: 'L' }), false);
  c = cafe(0);
  c.g.act('aaaa', { t: 'hello', name: 'Bo' }); c.g.act('bbbb', { t: 'hello', name: 'Bo' });
  assert.deepStrictEqual(c.g.view('aaaa').players.map(function (p) { return p.name; }), ['Bo', 'Bo 2']);
});

test('every tray has its own dishes, at least two', function () {
  for (var n = 2; n <= 8; n++) {
    for (var d = 1; d <= 12; d++) {
      var cfg = P.config(d, n);
      assert.ok(cfg.per >= 2 && cfg.per * n <= P.DISHES.length && cfg.tables <= 6);
    }
    var c = opened(n, n), all = [];
    for (var i = 0; i < n; i++) all = all.concat(c.g.view(pid(i)).tray);
    assert.strictEqual(all.length, n * P.config(1, n).per);
    assert.strictEqual(new Set(all).size, all.length);
  }
});

test('only the ear hears the order, and somebody else has the dish', function () {
  for (var s = 1; s <= 40; s++) {
    var n = 2 + s % 7, c = opened(n, s), g = firstWaiting(c);
    assert.notStrictEqual(c.g.holder(g.order[0]), g.ear);
    for (var i = 0; i < n; i++) {
      var seen = c.see(pid(i), g);
      assert.strictEqual(!!seen.say, pid(i) === g.ear);
      assert.ok(!('order' in seen));
      if (seen.say) assert.deepStrictEqual(seen.say.dishes, g.order);
    }
  }
});

test('serving: wrong costs a heart, right makes happy, and only from your own tray', function () {
  var c = opened(3), g = firstWaiting(c), d = g.order[0];
  assert.strictEqual(c.g.act(g.ear, { t: 'serve', who: g.id, dish: d }), false);
  assert.strictEqual(c.S.hearts, P.HEARTS);
  c.serve(g, c.wrong(g));
  assert.strictEqual(c.S.hearts, P.HEARTS - 1);
  c.serve(g, d);
  assert.strictEqual(g.st, 'eat');
  assert.strictEqual(c.S.happy, 1);
  assert.strictEqual(c.serve(g, c.wrong(g)), false, 'no harm once served');
  assert.strictEqual(c.S.hearts, P.HEARTS - 1);
});

test('asking again repeats it to the ear and costs patience', function () {
  var c = opened(2), g = firstWaiting(c), other = pid(0) === g.ear ? pid(1) : pid(0);
  c.run(4000);
  assert.ok(!c.see(g.ear, g).say);
  var before = c.see(g.ear, g).left;
  assert.strictEqual(c.g.act(other, { t: 'ask', who: g.id }), false);
  assert.strictEqual(c.g.act(g.ear, { t: 'ask', who: g.id }), true);
  assert.ok(c.see(g.ear, g).say && c.see(g.ear, g).left < before);
});

test('nobody serves: five guests give up and the café closes', function () {
  var c = opened(2);
  c.until(function () { return c.S.phase === 'end'; });
  assert.deepStrictEqual([c.S.hearts, c.S.day, c.S.happy], [0, 1, 0]);
  assert.strictEqual(c.g.act(pid(0), { t: 'again' }), true);
  assert.strictEqual(c.S.phase, 'lobby');
});

test('a crew that never forgets gets through twelve days, and every twist turns up', function () {
  [2, 4, 8].forEach(function (n) {
    var c = opened(n, 7 * n), saw = {};
    function check() {
      var D = c.g.today(), at = {}, faces = {};
      D.guests.forEach(function (g) {
        assert.ok(!at[g.table] && g.table < D.cfg.tables, 'one guest per table'); at[g.table] = true;
        assert.ok(!faces[g.face], 'no twins'); faces[g.face] = true;
      });
      if (D.papers) saw.papers = true;
      c.waiting().forEach(function (g) {
        assert.ok(g.order.length && g.order.every(function (d) { return D.menu.indexOf(d) >= 0; }), 'on the menu');
        assert.strictEqual(new Set(g.order).size, g.order.length);
        if (g.reg && !g.ear) { saw.usual = true; assert.deepStrictEqual(g.order, [g.reg.dish]); }
        if (g.as) {
          saw.same = true;
          var o = c.waiting().filter(function (x) { return x.face === g.as && x.id < g.id; })[0];
          if (o) assert.deepStrictEqual(o.order, g.order);
        }
        if (g.changed) saw.change = true;
        if (g.order.length > 1) saw.pair = true;
        // Served late, so that there is time for chaos.
        if (c.see(pid(0), g).left < 0.45 * g.dur) c.serveAll(g);
      });
    }
    for (var d = 1; d <= 12; d++) {
      c.until(function () { return c.S.phase === 'done'; }, check);
      assert.deepStrictEqual([c.S.hearts, c.S.day], [P.HEARTS, d]);
      c.next();
    }
    assert.deepStrictEqual(Object.keys(saw).sort(), ['change', 'pair', 'papers', 'same', 'usual']);
  });
});

test('a perfect day heals one heart, up to five', function () {
  var c = opened(2), g = firstWaiting(c);
  c.serve(g, c.wrong(g));
  c.day(); assert.strictEqual(c.S.hearts, 4);
  c.next(); c.day(); assert.strictEqual(c.S.hearts, 5); assert.ok(c.g.today().healed);
  c.next(); c.day(); assert.strictEqual(c.S.hearts, 5); assert.ok(!c.g.today().healed);
});

test('whoever drops out leaves dishes and secrets to the others, and gets the dishes back', function () {
  var c = opened(3, 5), g = firstWaiting(c), gone = g.ear, had = c.g.view(gone).tray;
  c.g.leave(gone);
  assert.notStrictEqual(g.ear, gone);
  assert.deepStrictEqual(c.g.view(gone).tray, []);
  had.forEach(function (d) { assert.notStrictEqual(c.g.holder(d), gone); });
  c.g.act(gone, { t: 'hello', name: 'P' });
  assert.deepStrictEqual(c.g.view(gone).tray, had);
  // Everybody away: the café waits for them.
  [0, 1, 2].forEach(function (i) { c.g.leave(pid(i)); });
  c.run(120000);
  assert.strictEqual(c.S.hearts, P.HEARTS);
  c.g.act(pid(0), { t: 'hello', name: 'P0' });
  assert.ok(c.waiting().length && c.waiting().every(function (x) { return x.ear === pid(0); }));
});

test('a latecomer looks on today and works tomorrow', function () {
  var c = opened(2);
  c.g.act('late1', { t: 'hello', name: 'L' });
  assert.deepStrictEqual(c.g.view('late1').tray, []);
  c.day(); c.next();
  assert.ok(c.g.view('late1').tray.length >= 2);
});

test('a pause and a sleeping host stop the clock', function () {
  var c = opened(2), g = firstWaiting(c);
  assert.strictEqual(c.g.act(pid(1), { t: 'pause', on: true }), false);
  c.g.act(pid(0), { t: 'pause', on: true });
  var was = c.see(pid(0), g).left;
  c.run(60000);
  assert.strictEqual(c.see(pid(0), g).left, was);
  assert.strictEqual(c.serve(g, g.order[0]), false);
  c.g.act(pid(0), { t: 'pause', on: false });
  c.t += 600000; c.g.tick();
  assert.ok(was - c.see(pid(0), g).left <= 500);
});

test('a shared screen sees no secrets; when it hosts, the first phone runs the game', function () {
  var t = 0, g = P.create({ code: 'ABCD', host: 'screen', now: function () { return t; }, rand: R.rng(4) });
  g.act('screen', { t: 'hello', screen: true }); g.act('aaaa', { t: 'hello', name: 'A' });
  assert.strictEqual(g.act('aaaa', { t: 'start' }), false, 'a screen is not a player');
  g.act('bbbb', { t: 'hello', name: 'B' });
  assert.strictEqual(g.act('bbbb', { t: 'start' }), false);
  assert.strictEqual(g.act('aaaa', { t: 'start' }), true);
  for (var i = 0; i < 300; i++) { t += 100; g.tick(); assert.ok(g.view('screen').guests.every(function (x) { return !x.say; })); }
  assert.ok(g.today().guests.length);
  assert.deepStrictEqual(g.view('screen').tray, []);
});

console.log(passed + ' passed');
