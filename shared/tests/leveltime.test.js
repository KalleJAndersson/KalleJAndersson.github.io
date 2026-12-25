// Run with: node shared/tests/leveltime.test.js
var assert = require('assert'), T = require('../leveltime.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function setup(data) {
  var o = { data: data || {}, ms: 0 };
  var store = { getItem: function (k) { return k in o.data ? o.data[k] : null; }, setItem: function (k, v) { o.data[k] = v; } };
  o.open = function () { return T.create('g', store, function () { return o.ms; }); };
  o.t = o.open();
  o.wait = function (s) { o.ms += s * 1000; };
  o.times = function () { return JSON.parse(o.data['g.times'] || '{}'); };
  return o;
}

test('the best time with the most stars is kept', function () {
  var g = setup();
  g.t.start(1); g.wait(20); assert.strictEqual(g.t.finish(2, 0), '⏱ 0:20');
  g.t.start(1); g.wait(50); g.t.finish(3, 2);
  assert.deepStrictEqual(g.times(), { 1: { s: 3, t: 50 } }, 'more stars win over a faster time');
  g.t.start(1); g.wait(5); assert.strictEqual(g.t.finish(2, 3), '⏱ 5.0 s');
  g.t.start(1); g.wait(60); assert.strictEqual(g.t.finish(3, 3), '⏱ 1:00 · best 0:50');
  assert.deepStrictEqual(g.times(), { 1: { s: 3, t: 50 } });
  g.t.start(1); g.wait(42); assert.strictEqual(g.t.finish(3, 3), '⏱ 0:42 · new best!');
  assert.deepStrictEqual(g.times(), { 1: { s: 3, t: 42 } });
});

test('stars won before there were times are not replaced by a worse win', function () {
  var g = setup();
  g.t.start('a'); g.wait(8); g.t.finish(1, 3);
  assert.deepStrictEqual(g.times(), {});
  g.t.start('a'); g.wait(8); g.t.finish(3, 3);
  assert.deepStrictEqual(g.times(), { a: { s: 3, t: 8 } });
});

test('time off the screen and in a pause does not count', function () {
  var g = setup();
  g.t.start(1); g.wait(10); g.t.shown(false); g.wait(500); g.t.shown(true); g.wait(1);
  g.t.pause(); g.wait(100); g.t.shown(false); g.wait(10); g.t.shown(true); g.wait(10); g.t.go(); g.wait(1);
  g.t.finish(3, 0);
  assert.strictEqual(g.times()[1].t, 12);
});

test('a saved board goes on with its time, also after the page was closed', function () {
  var g = setup();
  g.t.start('x'); g.wait(90); g.t.shown(false); g.wait(1000);
  g.t = g.open(); g.t.start('x', true); g.wait(10); g.t.pause();
  g.t.start('y'); g.wait(3);
  g.t.start('x', true); g.wait(5); g.t.finish(3, 0);
  assert.strictEqual(g.times().x.t, 105);
});

test('a board saved before there was a clock gets no time', function () {
  var g = setup();
  g.t.start('old', true); g.wait(2);
  assert.strictEqual(g.t.finish(3, 3), '');
  assert.deepStrictEqual(g.times(), {});
});

console.log(passed + ' tests passed');
