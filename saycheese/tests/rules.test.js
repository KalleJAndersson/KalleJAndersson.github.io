/* node saycheese/tests/rules.test.js */
'use strict';
const assert = require('assert'), R = require('../js/rules.js');
const test = (name, f) => { f(); console.log('ok  ' + name); };
const plain = s => s.normalize('NFD').replace(/[^a-z ]/gi, '').toLowerCase();

test('every country has four cheeses with two clues that never give the name away', () => {
  const ids = {};
  assert.strictEqual(R.WORLD.length, 20);
  R.WORLD.forEach(l => {
    assert.strictEqual(l.cheeses.length, 4); assert(l.say && l.culture && l.rule && l.twist);
    const asks = [];
    l.cheeses.forEach(c => {
      assert(!ids[c.id], c.id); ids[c.id] = 1; assert(R.TALL[c.shape], c.id); assert.strictEqual(c.ask.length, 2);
      c.ask.forEach(a => { assert(a.length <= 52, a + ' is too long'); assert(!asks.includes(a)); asks.push(a); plain(c.name).split(' ').filter(w => w.length > 3).forEach(w => assert(!plain(a).includes(w), a + ' says ' + w)); });
      assert(c.tag.length <= 30, c.tag); assert(c.fact.length <= 105, c.fact);
    });
  });
  // the only blue one (or the only one with holes, seeds...) in its country, or the clue would fit two
  R.WORLD.forEach(l => ['blue', 'seeds', 'smoke'].forEach(d => assert(l.cheeses.filter(c => c.look.d.includes(d)).length <= 1, l.id + ' ' + d)));
});
test('the same seed gives the same customers, however the round goes', () => {
  const a = R.newGame(42), b = R.newGame(42);
  for (let i = 0; i < 30; i++) { const o = a.order; R.pick(a, o.pick); R.cut(a, R.best(o)); R.deliver(a); R.next(a); R.go(a); }
  b.n = 30; assert.deepStrictEqual(a.order, R.order(42, 30));
  assert.notDeepStrictEqual(R.order(42, 5).want + R.order(42, 5).cheese.id, R.order(43, 5).want + R.order(43, 5).cheese.id);
});
test('a lap visits all countries once and never one twice in a row', () => {
  for (let s = 1; s < 60; s++) { const l = [...Array(60)].map((_, i) => R.route(s, i).id); assert.strictEqual(new Set(l.slice(0, 20)).size, 20); l.forEach((x, i) => assert(x !== l[i - 1])); }
});
test('weights: a straight block, a wheel, and holes that weigh nothing', () => {
  const block = { shape: 'block', slope: 0, gone: [] }; block.sum = R.weigh(block); assert(Math.abs(R.share(block, 0.3) - 0.3) < 1e-6);
  const wheel = { shape: 'wheel', slope: 0, gone: [] }; wheel.sum = R.weigh(wheel); assert(Math.abs(R.share(wheel, 0.25) - 0.25) < 1e-6);
  const hole = { shape: 'block', slope: 0, gone: [{ x: 0.25, y: 0.25, r: 0.15 }] }; hole.sum = R.weigh(hole); assert(R.share(hole, 0.5) < 0.47);
  const ski = { shape: 'block', slope: 0.6, gone: [] }; ski.sum = R.weigh(ski); assert(R.share(ski, 0.5) > 0.53);
});
test('every order of 40 trips can be cut perfectly, and the piece is neither a crumb nor everything', () => {
  for (let s = 1; s <= 40; s++) for (let n = 0; n < 110; n++) {
    const o = R.order(s, n), part = o.want / o.whole, at = R.best(o), side = o.right ? 1 - part : part;
    assert(part > 0.1 && part < 0.86, s + '/' + n + ' ' + part + o.text); assert(Math.abs(R.share(o.cut, at) - side) < 0.003);
    assert(at > 0.05 && at < 0.95, s + '/' + n + ' at ' + at); assert.strictEqual(o.shelf[o.pick], o.cheese); assert.strictEqual(new Set(o.twists).size, o.twists.length); assert(!o.twists.includes(undefined));
    if (o.then) { const q = o.then.want / o.whole; assert(q > 0.1 && q < 0.86 && Math.abs(q - part) > 0.05, s + '/' + n); }
    assert(!n || o.i || R.order(s, n).stop !== R.order(s, n - 1).stop);
  }
});
test('the same cheese is never asked for twice in a row in a country', () => {
  for (let s = 1; s < 50; s++) for (let n = 1; n < 48; n++) if (n % R.PER) assert(R.order(s, n).cheese.id !== R.order(s, n - 1).cheese.id);
});
const off = (g, d) => { const o = g.order; R.pick(g, o.pick); return R.cut(g, R.where(o.cut, (o.right ? 1 - o.want / o.whole : o.want / o.whole) + d)); };
test('the score is precision and time, half each, and nothing else', () => {
  const g = R.newGame(5);
  assert.strictEqual(off(g, 0).kind, 'perfect'); assert.strictEqual(g.phase, 'hand'); assert.strictEqual(g.score, 0); R.step(g, 2); assert.strictEqual(R.deliver(g).points, 1000); R.next(g);      // 2 seconds are free
  R.step(g, 3); off(g, 0); R.step(g, 1.5); assert.strictEqual(R.deliver(g).speed, 400); R.next(g);              // 4.5 s: two seconds too many
  const a = off(g, 0.03); assert(Math.abs(a.precision - 400) <= 15, a.precision); R.deliver(g); assert.strictEqual(a.speed, 500); assert.strictEqual(g.score, 1000 + 900 + a.points);
});
test('the clock runs while the piece waits to be handed over', () => {
  const g = R.newGame(5); off(g, 0); for (let i = 0; i < 2000 && g.phase === 'hand'; i++) R.step(g, 0.05); assert.strictEqual(g.lives, 2); assert.strictEqual(g.score, 0); assert.strictEqual(R.deliver(g), null);
});
test('a wrong cheese costs two seconds, and a miss costs a life', () => {
  const g = R.newGame(5); off(g, 0); R.deliver(g); assert.strictEqual(g.smile, 2); R.next(g);
  R.pick(g, (g.order.pick + 1) % 4); assert.strictEqual(g.smile, 1); assert.strictEqual(g.used, 2); assert.strictEqual(g.phase, 'pick'); assert.strictEqual(g.lives, 3);
  off(g, 0); assert.strictEqual(R.deliver(g).speed, 500); R.next(g);
  const p = g.score; assert.strictEqual(off(g, -0.12).kind, 'miss'); assert.strictEqual(g.phase, 'result'); assert.strictEqual(g.lives, 2); assert.strictEqual(g.score, p);
});
test('somebody at the bazaar changes their mind once', () => {
  let s = 1, n; for (; ; s++) { n = [...Array(20)].findIndex((_, i) => R.route(s, i).id === 'tr') * 4; if (n > 0) break; }
  const g = R.newGame(s); g.n = n; g.order = R.order(s, n); g.left = g.order.limit; const o = g.order, was = o.want, then = o.then.want;
  R.pick(g, o.pick); R.step(g, 0.3); assert.strictEqual(o.want, was); R.step(g, 0.4); assert.strictEqual(o.want, then); assert.strictEqual(o.then, null); assert.strictEqual(R.cut(g, R.best(o)).kind, 'perfect');
});
test('patience runs out, and three lost customers end the round once', () => {
  const g = R.newGame(9); let over = 0;
  for (let i = 0; i < 60 * 120; i++) { R.step(g, 1 / 60); if (g.phase === 'result') R.next(g); g.events.splice(0).forEach(e => { if (e.type === 'over') over++; }); }
  assert.strictEqual(g.phase, 'over'); assert.strictEqual(over, 1); assert.strictEqual(g.score, 0);
});
test('a country without mistakes gives a golden stamp, and four great cuts a life back', () => {
  const g = R.newGame(12); g.lives = 1;
  for (let i = 0; i < 4; i++) { R.pick(g, g.order.pick); R.cut(g, R.best(g.order)); R.deliver(g); R.next(g); }
  assert.strictEqual(g.phase, 'travel'); assert(g.stamp.gold && g.stamp.life); assert.strictEqual(g.lives, 2); assert.strictEqual(g.smile, 5); R.go(g); assert.strictEqual(g.phase, 'pick');
});
