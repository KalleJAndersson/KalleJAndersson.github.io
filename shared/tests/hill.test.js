// Run with: node shared/tests/hill.test.js
'use strict';
var assert = require('assert'), fs = require('fs'), path = require('path'), H = require('../hill.js'), B = require('../battlemode.js');
var passed = 0, SITE = path.join(__dirname, '..', '..');
function test(name, f) { f(); passed++; console.log('ok - ' + name); }
function who(people, bots) { var out = [], i; for (i = 0; i < people; i++) out.push({ id: 'p' + i, name: 'P' + i, look: '🐻' }); for (i = 0; i < bots; i++) out.push({ id: 'b' + i, name: 'B' + i, bot: 1 + i % 3 }); return out; }
function play(m, scores) { m.phase = 'play'; m.seats.forEach(function (s) { if (!s.bot && !s.place && scores[s.id] != null) { s.score = scores[s.id]; s.at = 10; } }); H.bots(m, m.secs); return H.settle(m); }

test('every game with an unlimited score is in, and its start button exists', function () {
  var shelf = JSON.parse(fs.readFileSync(path.join(__dirname, 'battle-games.json'), 'utf8')).filter(function (f) { return !B.LEVELS[f]; });
  assert.deepStrictEqual(H.GAMES.map(function (g) { return g[0]; }).sort(), shelf.sort());
  H.GAMES.forEach(function (g) {
    var js = path.join(SITE, g[0], 'js'), all = fs.readFileSync(path.join(SITE, g[0], 'index.html'), 'utf8') + fs.readdirSync(js).map(function (f) { return fs.readFileSync(path.join(js, f), 'utf8'); }).join('') + fs.readFileSync(path.join(SITE, 'shared/mazekit/shell.js'), 'utf8');
    assert.ok(H.button(g[0]).split(',').some(function (b) { return all.indexOf('id="' + b.slice(1) + '"') >= 0; }), g[0] + ' has ' + H.button(g[0]));
    assert.ok(g[2] >= 45 && g[2] <= 120 && g[3][0] < g[3][1] && g[3][1] < g[3][2], g[0]);
  });
});
test('one goes out each round until one is left, for 4 to 10 players', function () {
  for (var n = 4; n <= 10; n++) {
    var m = H.start('x', 's' + n, '', who(n, 0)), rounds = 0;
    while (m.phase !== 'over') { if (m.phase === 'out') H.next(m); var sc = {}; m.seats.forEach(function (s, i) { sc[s.id] = 100 - i; }); assert.strictEqual(play(m, sc).length, 1); rounds++; }
    assert.strictEqual(rounds, n - 1);
    assert.deepStrictEqual(m.seats.map(function (s) { return s.place; }), m.seats.map(function (s, i) { return i + 1; }));
    assert.strictEqual(m.seats[0].tops, n - 1);
  }
});
test('same score: whoever got there first stays, and whoever left goes before the lowest score', function () {
  var m = H.start('x', 's', '', who(4, 0)); m.seats.forEach(function (s, i) { s.score = 5; s.at = [9, 3, 12, 4][i]; });
  assert.deepStrictEqual(H.settle(m).map(function (s) { return s.id; }), ['p2']);
  H.next(m); m.seats[0].score = 1; m.seats[1].score = 50; m.seats[1].left = true; m.seats[3].score = 7;
  assert.deepStrictEqual(H.settle(m).map(function (s) { return s.id; }), ['p1']);
  H.next(m); m.seats[0].left = m.seats[3].left = true;
  H.settle(m); assert.strictEqual(m.phase, 'over'); assert.strictEqual(m.seats.filter(function (s) { return s.place === 1; }).length, 1);
});
test('a new game every round, or the chosen one', function () {
  var seen = {}; for (var n = 1; n <= H.GAMES.length; n++) seen[H.draw('abc', n)] = 1;
  assert.strictEqual(Object.keys(seen).length, H.GAMES.length);
  assert.strictEqual(H.next(H.start('x', 's', 'paradice', who(4, 0))).game, 'paradice');
});
test('computer players climb, never fall, are the same on every phone, and harder ones are better', function () {
  var won = [0, 0, 0], sum = [0, 0, 0];
  for (var r = 0; r < 400; r++) {
    var m = H.start('x', 'seed' + r, '', who(1, 3)), last = -1;
    for (var t = 0; t <= m.secs; t += 5) { var b = H.bot(m, m.seats[1], t); assert.ok(b.score >= last && b.at <= m.secs); last = b.score; }
    assert.deepStrictEqual(H.bot(m, m.seats[2], 40), H.bot(JSON.parse(JSON.stringify(m)), m.seats[2], 40));
    H.bots(m, m.secs); m.seats.forEach(function (s) { if (s.bot) sum[s.bot - 1] += s.score / H.game(m.game)[3][1]; });
    won[H.order(m)[0].bot - 1]++;
  }
  assert.ok(sum[0] < sum[1] * 0.7 && sum[1] < sum[2] * 0.7, sum.join());
  assert.ok(won[0] < won[1] && won[1] < won[2] && won[0] + won[1] > 20, 'not always the hard one: ' + won);
  console.log('   rounds won by easy, medium, hard: ' + won.join(', '));
});
test('nobody waits for the computer players when no person is left', function () {
  var m = H.start('x', 's', '', who(1, 9)); play(m, { p0: 0 }); H.rush(m);
  assert.strictEqual(m.phase, 'over'); assert.strictEqual(m.seats[0].place, 10);
  assert.deepStrictEqual(H.results(m).map(function (s) { return s.place; }), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});
test('what counts for the badges, once per match', function () {
  var m = H.start('m1', 's', '', who(1, 9)); while (m.phase !== 'over') { if (m.phase === 'out') H.next(m); play(m, { p0: 1e9 }); }
  var st = H.note(null, m, 'p0');
  assert.deepStrictEqual([st.games, st.first, st.ten, st.hard, st.real], [1, 1, 1, 1, 0]);
  assert.deepStrictEqual(H.note(st, m, 'p0'), st);
  var T = require('../trophies.js'), f = T.facts(function (k) { return k === 'mb.hill' ? st : null; }, [], {}), have = T.ARCADE.filter(function (b) { return /^hill/.test(b.id) && b.n(f) >= b.goal; }).map(function (b) { return b.id; });
  assert.deepStrictEqual(have, ['hillplay', 'hillpod', 'hillwin', 'hillten', 'hillhard']);
});
console.log(passed + ' tests passed');
