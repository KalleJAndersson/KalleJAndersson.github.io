/* node saycheese/tests/rules.test.js */
'use strict';
const assert = require('assert'), R = require('../js/rules.js');
const test = (name, f) => { f(); console.log('ok  ' + name); };
const plain = s => s.normalize('NFD').replace(/[^a-z ]/gi, '').toLowerCase();

test('every country has four cheeses with two clues that never give the name away', () => {
  const ids = {};
  assert.strictEqual(R.WORLD.length, 12);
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
  for (let i = 0; i < 30; i++) { const o = a.order; R.pick(a, o.pick); R.cut(a, R.where(o.cut, o.want / o.whole)); R.next(a); R.go(a); }
  b.n = 30; assert.deepStrictEqual(a.order, R.order(42, 30));
  assert.notDeepStrictEqual(R.order(42, 5).want + R.order(42, 5).cheese.id, R.order(43, 5).want + R.order(43, 5).cheese.id);
});
test('a lap visits all countries once and never one twice in a row', () => {
  for (let s = 1; s < 60; s++) { const l = [...Array(36)].map((_, i) => R.route(s, i).id); assert.strictEqual(new Set(l.slice(0, 12)).size, 12); l.forEach((x, i) => assert(x !== l[i - 1])); }
});
test('weights: a straight block, a wheel, and holes that weigh nothing', () => {
  const block = { shape: 'block', slope: 0, gone: [] }; block.sum = R.weigh(block); assert(Math.abs(R.share(block, 0.3) - 0.3) < 1e-6);
  const wheel = { shape: 'wheel', slope: 0, gone: [] }; wheel.sum = R.weigh(wheel); assert(Math.abs(R.share(wheel, 0.25) - 0.25) < 1e-6);
  const hole = { shape: 'block', slope: 0, gone: [{ x: 0.25, y: 0.25, r: 0.15 }] }; hole.sum = R.weigh(hole); assert(R.share(hole, 0.5) < 0.47);
  const ski = { shape: 'block', slope: 0.6, gone: [] }; ski.sum = R.weigh(ski); assert(R.share(ski, 0.5) > 0.53);
});
test('every order of 40 trips can be cut perfectly, and the piece is neither a crumb nor everything', () => {
  for (let s = 1; s <= 40; s++) for (let n = 0; n < 80; n++) {
    const o = R.order(s, n), part = o.want / o.whole, at = R.where(o.cut, part);
    assert(part > 0.1 && part < 0.86, s + '/' + n + ' ' + part + o.text); assert(Math.abs(R.share(o.cut, at) - part) < 0.003);
    assert(at > 0.05 && at < 0.95, s + '/' + n + ' at ' + at); assert.strictEqual(o.shelf[o.pick], o.cheese);
    assert(!n || o.i || R.order(s, n).stop !== R.order(s, n - 1).stop);
  }
});
test('the same cheese is never asked for twice in a row in a country', () => {
  for (let s = 1; s < 50; s++) for (let n = 1; n < 48; n++) if (n % R.PER) assert(R.order(s, n).cheese.id !== R.order(s, n - 1).cheese.id);
});
test('smile grows with good cuts, drops with a wrong cheese, and a miss costs a life', () => {
  const g = R.newGame(5), cut = off => { const o = g.order; R.pick(g, o.pick); return R.cut(g, Math.max(0, Math.min(1, R.where(o.cut, Math.max(0, o.want / o.whole + off))))); };
  assert.strictEqual(cut(0).kind, 'perfect'); assert.strictEqual(g.smile, 2); R.next(g);
  R.pick(g, (g.order.pick + 1) % 4); assert.strictEqual(g.smile, 1); assert.strictEqual(g.phase, 'pick'); assert.strictEqual(g.lives, 3);
  assert.strictEqual(cut(0).kind, 'perfect'); R.next(g);
  const p = g.score; assert.strictEqual(cut(-0.14).kind, 'miss'); assert.strictEqual(g.lives, 2); assert.strictEqual(g.smile, 1); assert.strictEqual(g.score, p);
});
test('patience runs out, and three lost customers end the round once', () => {
  const g = R.newGame(9); let over = 0;
  for (let i = 0; i < 60 * 120; i++) { R.step(g, 1 / 60); if (g.phase === 'result') R.next(g); g.events.splice(0).forEach(e => { if (e.type === 'over') over++; }); }
  assert.strictEqual(g.phase, 'over'); assert.strictEqual(over, 1); assert.strictEqual(g.score, 0);
});
test('a country without mistakes gives a golden stamp, and four great cuts a life back', () => {
  const g = R.newGame(12); g.lives = 1;
  for (let i = 0; i < 4; i++) { R.pick(g, g.order.pick); R.cut(g, R.where(g.order.cut, g.order.want / g.order.whole)); R.next(g); }
  assert.strictEqual(g.phase, 'travel'); assert(g.stamp.gold && g.stamp.life); assert.strictEqual(g.lives, 2); assert.strictEqual(g.smile, 5); R.go(g); assert.strictEqual(g.phase, 'pick');
});
