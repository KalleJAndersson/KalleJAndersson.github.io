/* Run: node peekparty/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
var IMG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

test('a right answer is worth more the dirtier the glass still was; close is half', function () {
  assert.strictEqual(R.guessPoints('right', 1), 1000);
  assert.strictEqual(R.guessPoints('right', 0), R.RIGHT_BASE);
  assert(R.guessPoints('right', 0.7) > R.guessPoints('right', 0.3));
  assert.strictEqual(R.guessPoints('close', 0.6), Math.round(R.guessPoints('right', 0.6) / 2));
  assert.strictEqual(R.guessPoints('wrong', 1), 0);
  assert.strictEqual(R.guessPoints('right', 5), 1000);
});

test('scoring a round: guessers by verdict, owner per friend who got it', function () {
  var r = R.scoreRound({ guessers: ['a', 'b', 'c', 'd'],
    answers: { a: { text: 'Paris', dirt: 0.5 }, b: { text: 'Lyon', dirt: 0.8 }, c: { text: 'Rome', dirt: 0.9 } },
    verdicts: { a: 'right', b: 'close', c: 'bogus' } });
  assert.deepStrictEqual(r.right, ['a']); assert.deepStrictEqual(r.close, ['b']);
  assert.deepStrictEqual(r.wrong, ['c']); assert.deepStrictEqual(r.missed, ['d']);
  assert.strictEqual(r.pts.a, 750); assert.strictEqual(r.pts.b, 450); assert.strictEqual(r.pts.c, 0); assert.strictEqual(r.pts.d, 0);
  assert.strictEqual(r.owner, R.OWNER_RIGHT + R.OWNER_CLOSE);
});

test('auto judge: same words or one inside the other counts, the rest waits for the owner', function () {
  assert.strictEqual(R.autoJudge('Paris', 'paris!'), 'right');
  assert.strictEqual(R.autoJudge('Grandma\'s kitchen', 'grandmas kitchen'), 'right');
  assert.strictEqual(R.autoJudge('Paris', 'in Paris, France'), 'right');
  assert.strictEqual(R.autoJudge('Göteborg', 'goteborg'), 'right');
  assert.strictEqual(R.autoJudge('Summer 2019', 'summer 2019'), 'right');
  assert.strictEqual(R.autoJudge('Paris', 'Rome'), 'wrong');
  assert.strictEqual(R.autoJudge('Paris', 'parisian cafe'), 'wrong');
  assert.strictEqual(R.autoJudge('Paris', ''), 'wrong');
  assert.strictEqual(R.autoJudge('at a', 'a'), 'wrong');
});

test('round order: everyone\'s first photo before anyone\'s second, never the same owner twice in a row', function () {
  for (var seed = 1; seed < 300; seed++) {
    var o = R.roundOrder({ a: ['a1', 'a2', 'a3'], b: ['b1'], c: ['c1', 'c2'], d: [] }, seed);
    assert.strictEqual(o.length, 6);
    var firsts = o.slice(0, 3).map(function (x) { return x.id; }).sort();
    assert.deepStrictEqual(firsts, ['a1', 'b1', 'c1']);
    for (var i = 1; i < o.length; i++) if (o[i].owner === o[i - 1].owner) assert(o.slice(i).every(function (x) { return x.owner === o[i].owner; }), 'repeat only when nobody else is left');
    assert.deepStrictEqual(o.filter(function (x) { return x.owner === 'a'; }).map(function (x) { return x.id; }), ['a1', 'a2', 'a3']);
  }
  assert.deepStrictEqual(R.roundOrder({ a: [], b: [] }, 3), []);
});

test('photo cards are cleaned: bad images and missing answers are refused, 1 to 3 wrong answers kept', function () {
  var ok = R.cleanPhoto({ id: 'p1-1', q: ' Where?\n', qk: 'where', a: 'Home', wrong: ['Work', 'School'], story: 'x'.repeat(200), img: IMG });
  assert.strictEqual(ok.q, 'Where?'); assert.deepStrictEqual(ok.wrong, ['Work', 'School']); assert.strictEqual(ok.story, undefined);
  assert.strictEqual(ok.qk, 'where');
  assert.strictEqual(R.cleanPhoto({ q: 'Q', qk: 'evil', a: 'A', img: IMG }).qk, '');
  assert.strictEqual(R.cleanPhoto({ q: 'Q', a: 'A', img: 'data:image/png;base64,AAAA' }), null);
  assert.strictEqual(R.cleanPhoto({ q: 'Q', a: 'A', img: 'javascript:alert(1)' }), null);
  assert.strictEqual(R.cleanPhoto({ q: 'Q', a: '', img: IMG }), null);
  assert.deepStrictEqual(R.cleanPhoto({ q: 'Q', a: 'A', wrong: ['only one'], img: IMG }).wrong, ['only one']);
  assert.deepStrictEqual(R.cleanPhoto({ q: 'Q', a: 'A', wrong: ['b', 'c', 'd', 'e'], img: IMG }).wrong, ['b', 'c', 'd']);
  assert.deepStrictEqual(R.cleanPhoto({ q: 'Q', a: 'Paris', wrong: ['paris', 'Rome', 'rome'], img: IMG }).wrong, ['Rome']);
  assert.strictEqual(R.cleanText('<b>hi</b>'), 'b hi /b');
});

test('quick questions: where, when, who and what', function () {
  assert.deepStrictEqual(R.QUESTIONS.map(function (q) { return q.key; }), ['where', 'when', 'who', 'what']);
  assert.ok(R.HOST_PHOTOS === 10 && R.MAX_PHOTOS === 3);
});

test('auto judge skips little Swedish words too', function () {
  assert.strictEqual(R.autoJudge('Mormors kök', 'i mormors kök'), 'right');
  assert.strictEqual(R.autoJudge('Göteborg', 'på göteborg'), 'right');
});

test('tap answers hold the right one and the wrong ones; none without wrong answers', function () {
  assert.strictEqual(R.choicesFor({ a: 'Home', wrong: ['Work'] }, 1).length, 2);
  var c = R.choicesFor({ a: 'Home', wrong: ['Work', 'School'] }, 42);
  assert.deepStrictEqual(c.slice().sort(), ['Home', 'School', 'Work']);
  assert.strictEqual(R.choicesFor({ a: 'Home', wrong: [] }, 42), null);
});

test('standings and awards', function () {
  var s = R.standings([
    { pid: 'a', name: 'A', guess: 1500, owner: 200, rights: 2, closes: 0, dirtSum: 1.2 },
    { pid: 'b', name: 'B', guess: 900, owner: 600, rights: 1, closes: 1, dirtSum: 0.9 },
    { pid: 'c', name: 'C', guess: 0, owner: 0, rights: 0, closes: 0, dirtSum: 0 }
  ]);
  assert.deepStrictEqual(s.list.map(function (p) { return p.pid; }), ['a', 'b', 'c']);
  assert.strictEqual(s.mindReader, 'a'); assert.strictEqual(s.eagleEyes, 'b');
  assert.strictEqual(s.storyteller, 'b'); assert.strictEqual(s.soClose, 'b');
  var none = R.standings([{ pid: 'x', guess: 0, owner: 0 }]);
  assert.strictEqual(none.mindReader, null);
});

test('dirt left and room codes', function () {
  assert.strictEqual(R.dirtLeft([0, 1, 2, 0]), 0.5);
  assert.strictEqual(R.cleanCode('ab-c d9'), 'ABCD');
  assert(/^[A-Z]{4}$/.test(R.roomCode()));
  assert.strictEqual(R.cleanName('  Kalle<script> '), 'Kallescript');
});

test('the network glues a big photo back together from pieces, in any order', function () {
  global.self = global; global.location = { search: '' };
  require('../js/net.js');
  var Net = global.Net, sent = [];
  var conn = { open: true, send: function (s) { sent.push(s); } };
  var big = { t: 'img', id: 'p1-1', img: 'data:image/jpeg;base64,' + 'A'.repeat(50000) };
  // borrow the module's send through a fake host
  var got = [];
  var read = Net.reader(function (m) { got.push(m); });
  // emulate net.send by splitting the same way
  var s = JSON.stringify(big), n = Math.ceil(s.length / Net.PIECE);
  for (var i = n - 1; i >= 0; i--) read(JSON.stringify({ t: '_p', id: 'c1', i: i, n: n, d: s.slice(i * Net.PIECE, (i + 1) * Net.PIECE) }));
  read(JSON.stringify({ t: 'hi' }));
  assert.strictEqual(got.length, 2);
  assert.deepStrictEqual(got[0], big);
  assert.strictEqual(got[1].t, 'hi');
  read('not json'); read(JSON.stringify({ t: '_p', id: 'x', i: 9, n: 2, d: 'z' }));
  assert.strictEqual(got.length, 2);
  assert.strictEqual(sent.length, 0);
  void conn;
});

console.log(passed + ' tests passed');
