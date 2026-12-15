/* Run: node supplychain/tests/rules.test.js  (no dependencies, ~15 s for the solver checks) */
'use strict';
var assert = require('assert');
var CK = require('../js/rules.js');
var LEVELS = require('../js/levels.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function byId(id) { return CK.build(LEVELS.filter(function (d) { return d.id === id; })[0]); }
function naive(L) { return L.ships.map(function (s) { return CK.shortestRoute(L, s.from, s.to); }); }

test('every level builds and its quickest routes are valid', function () {
  var ids = {};
  LEVELS.forEach(function (d) {
    assert(!ids[d.id], 'duplicate id ' + d.id); ids[d.id] = true;
    var L = CK.build(d);
    naive(L).forEach(function (r, i) { assert.strictEqual(CK.checkRoute(L, L.ships[i], r), null, d.id + ' ship ' + i); });
    L.nodeList.forEach(function (n) { assert(n.x >= 30 && n.x <= 930 && n.y >= 30 && n.y <= 580, d.id + ' node off map ' + n.id); });
  });
});

test('one ship a day through a canal: the queue goes oldest first', function () {
  var L = byId('kessel'), r = CK.simulate(L, naive(L));
  assert.deepStrictEqual(r.ships.map(function (s) { return s.eta; }), [7, 8, 9, 10]);
  assert.deepStrictEqual(r.ships.map(function (s) { return s.waited; }), [0, 1, 2, 3]);
  assert(r.onTime);
});

test('a blocked lane holds ships at its mouth until it reopens', function () {
  var L = byId('wedged'), r = CK.simulate(L, naive(L));
  assert.deepStrictEqual(r.ships.map(function (s) { return s.eta; }), [15, 16, 17]);
  assert(!r.onTime);
});

test('a ship inside a canal when it closes is held there', function () {
  var L = byId('news'), st = CK.newState(L, naive(L));
  // put ship 0 alone so it enters the canal on day 3, then close the canal from day 4
  st.ships = [st.ships[0]];
  L.ships = [L.ships[0]];
  var events = [{ edge: CK.edgeOf(L, 'kw', 'ke'), type: 'block', from: 4, to: 6, reveal: 0 }];
  var r = CK.score(L, CK.runToEnd(L, st, events));
  assert.strictEqual(st.ships[0].held, 3);
  assert.strictEqual(r.ships[0].eta, 3 + 2 + 3 + 3);
});

test('capacity is shared by both directions', function () {
  var L = byId('lowwater');
  var routes = [['pac', 'lw', 'le', 'qua'], ['sou', 'lw', 'le', 'mar'], ['qua', 'le', 'lw', 'pac'], ['mar', 'le', 'lw', 'sou'],
    ['pac', 'lw', 'le', 'mar'], ['qua', 'le', 'lw', 'sou']];
  var st = CK.newState(L, routes);
  CK.step(L, st, L.events); CK.step(L, st, L.events); CK.step(L, st, L.events);   // days 0-2: all six reach the locks on day 2
  var inLocks = st.ships.filter(function (s) { return s.mode === 'sail' && L.edges[s.edge].kind === 'canal'; });
  assert.strictEqual(inLocks.length, 1, 'drought: one ship a day, either way');
});

test('a ship can only be rerouted from the stop it is at or heading to', function () {
  var L = byId('news'), st = CK.newState(L, naive(L));
  CK.step(L, st, L.events);                                    // day 0: all leave Westhaven for Fork Rock
  assert.strictEqual(CK.anchorIndex(st.ships[0]), 1);
  assert(!CK.reroute(st, 0, ['wes', 'fork', 'cape', 'horn', 'eas']), 'cannot turn mid-lane');
  assert(CK.reroute(st, 0, ['fork', 'cape', 'horn', 'eas']));
  assert.deepStrictEqual(st.ships[0].route, ['wes', 'fork', 'cape', 'horn', 'eas']);
});

test('ships with a later start day stay in port until then', function () {
  var L = CK.build({ id: 't', name: 't', nodes: [['a', 'A', 100, 100, 'port'], ['b', 'B', 300, 100, 'port']], edges: [['a', 'b', 2]],
    ships: [['X', 'a', 'b', 9, 4]] });
  var r = CK.simulate(L, [['a', 'b']]);
  assert.strictEqual(r.ships[0].eta, 6);
  assert.strictEqual(r.ships[0].waited, 0);
});

test('late ships cost money and lose the level; stars follow par', function () {
  var L = byId('wedged'), bad = CK.simulate(L, naive(L));
  assert.strictEqual(CK.stars(L, bad), 0);
  var par = CK.parRun(L).result;
  assert.strictEqual(CK.stars(L, par), 3);
  assert.strictEqual(CK.stars(L, { onTime: true, cost: L.par + 1 }), 2);
  assert.strictEqual(CK.stars(L, { onTime: true, cost: L.par * 2 }), 1);
});

var MUST_REPLAN = ['storm', 'wedged', 'twocuts', 'lowwater', 'news', 'railbridge', 'crossing', 'perfect'];
LEVELS.forEach(function (d) {
  test(d.id + ': the benchmark player delivers on time at the stored par', function () {
    var L = CK.build(d), par = CK.parRun(L).result;
    assert(par.onTime, d.id + ' has no on-time solution');
    assert.strictEqual(par.cost, d.par, d.id + ' par is ' + par.cost);
    if (MUST_REPLAN.indexOf(d.id) >= 0) assert(!CK.simulate(L, naive(L)).onTime, d.id + ': the default routes should not work');
    if (CK.revealDays(L).length) {
      var plan = CK.solve(L, CK.visibleEvents(L, 0)).routes;
      assert(!CK.simulate(L, plan).onTime, d.id + ': the news should force a reroute');
    }
  });
});

console.log('\n' + passed + ' tests passed');
