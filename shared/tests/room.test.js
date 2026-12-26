// Run with: node shared/tests/room.test.js
'use strict';
var assert = require('assert'), fs = require('fs'), path = require('path');
var R = require('../room.js'), T = require('../trophies.js'), K = require('../shelflink.js'), P = require('../progress.js'), V = require('../settings.js');
var passed = 0;
function test(name, f) { f(); passed++; console.log('ok - ' + name); }

test('every thing can be drawn, has its own name and says how it is won', function () {
  var keys = R.ITEMS.map(function (i) { return i.key; }), facts = T.facts(function () { return null; }, [], {});
  assert.strictEqual(new Set(keys).size, keys.length);
  R.ITEMS.forEach(function (i) {
    var s = R.sample(i, 12);
    assert.ok(/^<svg /.test(s) && !/undefined|NaN/.test(s), i.key);
    if (!i.need) { assert.strictEqual(R.how(i, {}), ''); return; }
    assert.ok(R.NEED[i.need[0]] && i.need[1] > 0, i.key);
    assert.ok(['points', 'badges', 'titles'].indexOf(i.need[0]) >= 0 || i.need[0] in facts, i.key + ' is counted by Trophies.facts');
  });
  R.SLOTS.forEach(function (s) { assert.ok(R.ITEMS.filter(function (i) { return i.slot === s && !i.need; }).length >= 2, s + ' has something to choose from the start'); });
  for (var h = 0; h < 24; h++) assert.ok(!/undefined|NaN/.test(R.picture(R.clean(null), h, [])));
});

test('a window costs what the look with the same name costs', function () {
  R.ITEMS.filter(function (i) { return i.slot === 'view' && i.need; }).forEach(function (i) { assert.strictEqual(i.need[1], V.lookOf(i.id).points, i.id); });
});

test('the save is made whole, and moves along to a new phone', function () {
  var c = R.clean({ wall: 'nope', floor: 'lava', spots: ['sofa', 'sofa', 'x', 'egg', '', 'plant', 'lamp'], games: ['quilt', '../x', 'quilt', 'hanoi'], have: ['thing.egg', 'thing.none'], seen: 5 });
  assert.deepStrictEqual([c.wall, c.floor, c.spots, c.games, c.have, c.seen, c.auto], ['stripes', 'lava', ['sofa', '', '', 'egg', ''], ['quilt', 'hanoi'], ['thing.egg'], [], []]);
  assert.strictEqual(R.clean(null).games, null);
  assert.deepStrictEqual(R.clean(c), c);
  assert.ok(P.ours('mb.room'));
});

test('things are won by playing, and stay when the points go down', function () {
  var room = R.clean(null), has = function (f, k) { return R.unlock(room, f).indexOf(k) >= 0; };
  assert.ok(has({}, 'thing.sofa') && !has({}, 'thing.egg') && !has({ points: 499 }, 'thing.egg') && has({ points: 500 }, 'thing.egg'));
  room.have = R.unlock(room, { points: 500 });
  assert.ok(has({ points: 3 }, 'thing.egg'));
  assert.strictEqual(R.how(R.item('thing', 'gumball'), { badges: 2 }), 'Win 5 badges · 2 / 5');
  assert.strictEqual(R.how(R.item('thing', 'throne'), {}), 'Be number one in the world in a game');
});

test('a thing stands in one place at a time', function () {
  assert.deepStrictEqual(R.place(['', 'plant', 'sofa', '', ''], 0, 'sofa'), ['sofa', 'plant', '', '', '']);
  assert.deepStrictEqual(R.place(['', 'plant', 'sofa', '', ''], 1, 'sofa'), ['', 'sofa', 'plant', '', '']);
  assert.deepStrictEqual(R.place(['', 'plant', 'sofa', '', ''], 2, ''), ['', 'plant', '', '', '']);
});

test('the machines: own arcade, hearts, played last, or what the player chose', function () {
  var room = R.clean(null), yes = function (f) { return f !== 'gone'; };
  assert.deepStrictEqual(R.machines(room, ['a', 'gone', undefined], ['b', 'a'], ['c', 'b'], yes), ['a', 'b', 'c']);
  room.games = ['z', 'gone'];
  assert.deepStrictEqual(R.machines(room, ['a'], ['b'], ['c'], yes), ['z']);
  room.games = [];
  assert.deepStrictEqual(R.machines(room, ['a'], ['b'], ['c'], yes), []);
});

test('a link to a room: everything comes back, and only what can be in a room', function () {
  var room = R.clean({ wall: 'jungle', floor: 'lava', lights: 'disco', rug: 'monster', view: 'sea', spots: ['egg', '', 'throne', '', 'claw'], games: ['quilt', 'hanoi'] });
  var list = [{ folder: 'quilt', place: 1 }, { folder: 'hanoi', place: 0 }];
  var shelf = K.pack({ name: 'Åsa', day: '2026-12-26', points: null, cups: [], titles: [], records: [], pets: ['2026-12-21'], cats: {}, badges: {} }, {});
  var got = R.unpack('#' + shelf + '&' + R.pack(room, list));
  assert.deepStrictEqual(got, { room: room, list: list });
  assert.strictEqual(K.unpack(shelf + '&' + R.pack(room, list), {}).name, 'Åsa', 'the shelf part is not disturbed');
  assert.strictEqual(R.unpack('#' + shelf), null);
  var empty = R.unpack(R.pack(R.clean({ spots: [], games: [] }), []));
  assert.deepStrictEqual([empty.room.spots, empty.list], [['', '', '', '', ''], []]);
  var bad = R.unpack('#rm=<b>.x&sp=__proto__.sofa&gm=../x.1~ok.99999999~constructor.2');
  assert.deepStrictEqual([bad.room.wall, bad.room.spots, bad.list], ['stripes', ['', 'sofa', '', '', ''], [{ folder: 'ok', place: 0 }, { folder: 'constructor', place: 2 }]]);
});

test('the page is saved for playing without internet', function () {
  assert.ok(/'room\.html'/.test(fs.readFileSync(path.join(__dirname, '../tools/offline.js'), 'utf8')));
});

console.log(passed + ' tests passed');
