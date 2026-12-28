// Run with: node shared/tests/trophies.test.js
var assert = require('assert'), fs = require('fs'), path = require('path');
var T = require('../trophies.js'), Cup = require('../cup.js'), L = require('../leaderboard.js'), P = require('../progress.js');
var Tool = require('../tools/badgebook.js'), Book = require('../badgebook.js'), site = path.join(__dirname, '..', '..');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function reader(o) { return function (k) { return k in o ? JSON.parse(JSON.stringify(o[k])) : null; }; }

test('badgebook.js holds every badge in every game', function () {
  assert.strictEqual(fs.readFileSync(path.join(site, 'shared/badgebook.js'), 'utf8'), Tool.write(), 'run: node shared/tools/badgebook.js');
  fs.readdirSync(site).forEach(function (g) {
    if (/^[_.]/.test(g) || ['genarp', 'shared', 'planner', 'js'].indexOf(g) >= 0 || !fs.existsSync(path.join(site, g, 'js')) || Book[g]) return;
    if (fs.existsSync(path.join(site, g, 'index.html')) && /<html[^>]* data-secret/.test(fs.readFileSync(path.join(site, g, 'index.html'), 'utf8'))) return; // its badges are on its own page only
    fs.readdirSync(path.join(site, g, 'js')).forEach(function (f) {
      if (!/\.js$/.test(f)) return;
      assert.ok(!/\b(BADGES|ACHIEVEMENTS)\s*=|\bbadges: \[\s*\{/.test(fs.readFileSync(path.join(site, g, 'js', f), 'utf8')), g + ' has badges: add it to OWN in shared/tools/badgebook.js');
    });
  });
  Object.keys(Book).forEach(function (g) {
    assert.ok(Book[g].badges.length && P.ours(Book[g].save), g);
    assert.strictEqual(new Set(Book[g].badges.map(function (b) { return b[0]; })).size, Book[g].badges.length, g);
  });
});

test('badges are read from each kind of save, won ones first', function () {
  var o = { 'cattower.v1': { badges: ['save1', 'k25', 'gone'] }, 'burrow-v1': { profile: { badges: { first: '2026-12-20' } } }, 'iceroad.v1': { badges: { first: true, all: false } },
    'peasantsBargain.save.v1': { achievements: { row1: true } }, 'daily.scoops': { best: 7 }, 'mb.last.a': 1, 'mb.seen.a': 1, 'mb.last.b': 1, 'mb.last.c': 1, 'mb.last.d': 1, 'mb.seen.e': 1 };
  var g = T.badges(Book, reader(o), Object.keys(o)), by = {};
  g.forEach(function (x) { by[x.folder] = x.won; });
  assert.strictEqual(g[0].folder, ''); assert.strictEqual(g[0].won, 3, g[0].badges.filter(function (b) { return b.won; }).map(function (b) { return b.id; }).join()); // 5 games, 3 and 7 days
  assert.strictEqual(g[1].folder, 'cattower');
  assert.deepStrictEqual([by.cattower, by.burrow, by.iceroad, by['rice-chessboard'], by.drawbridge], [2, 1, 1, 1, 0]);
  assert.doesNotThrow(function () { T.badges(Book, reader({ 'burrow-v1': 'x', 'cattower.v1': 5 }), []); });
});

test('the badges of a hidden game count, and show, only for a player who knows it', function () {
  var o = { 'twistandpurl.v1': { badges: ['first'] } }, see = function () { return T.badges(Book, reader(o), Object.keys(o)).some(function (g) { return g.folder === 'twistandpurl'; }); };
  assert.ok(!see() && !T.awards(Book, reader(o), Object.keys(o)).length);
  o['mb.granny'] = { met: '2026-12-28' };
  assert.ok(see()); assert.deepStrictEqual(T.awards(Book, reader(o), Object.keys(o)), ['twistandpurl:first']);
  // Sent to a friend as a link: their page does not name it.
  var K = require('../shelflink.js'), book = Object.assign({ vb: { badges: T.ARCADE.map(function (b) { return [b.id]; }) } }, Book);
  var s = K.unpack(K.pack(K.gather(T, reader(o), Object.keys(o), { name: 'Bo', day: '2026-12-28', book: Book, titles: [], count: 0 }), book), book), seen = K.store(s, book, String);
  assert.ok(!T.badges(Book, reader(seen), Object.keys(seen)).some(function (g) { return g.folder === 'twistandpurl'; }));
});

test('what is counted across the games: days, the best day of each kind, and only once per game', function () {
  var S = require('../arcadestats.js'), s = null, at = function (d, h) { return new Date(2026, 11, d, h || 12); };
  var add = function (e) { s = S.count(s, e); };
  add({ game: 'a', at: at(20), secs: 1500 }); add({ game: 'a', at: at(20), secs: 300, beat: true, daily: 2 }); add({ game: 'a', at: at(20), beat: true });
  add({ game: 'b', at: at(20), beat: true }); add({ game: 'c', at: at(20) });
  add({ game: 'a', at: at(21), secs: 60, last: +at(20) });
  assert.deepStrictEqual(s, { secs: 1860, days: 2, day: '2026-12-21', now: { secs: 60, games: ['a'], beat: [], daily: 0 }, top: { secs: 1800, games: 3, beat: 2, daily: 2 },
    fav: { a: 2, b: 1, c: 1 }, early: false, xmas: false, back: false });
  add({ game: 'b', at: at(28, 5), last: +at(20) });
  assert.deepStrictEqual([s.back, s.early, s.xmas, s.days], [true, true, false, 3]);
  add({ game: 'b', at: at(25) });
  assert.ok(s.xmas);
  assert.ok(P.ours('mb.stats') && P.ours('mb.arcade'));
});

test('arcade badges: progress is told, and a won one stays', function () {
  var see = function (o, more) { var by = {}; T.badges({}, reader(o), Object.keys(o), more)[0].badges.forEach(function (b) { by[b.id] = b; }); return by; };
  var o = { 'mb.stats': { secs: 1800, days: 2, top: { secs: 1740, games: 3, beat: 2, daily: 0 }, fav: { a: 2 } }, 'mb.first.a': { at: +new Date(2026, 11, 20, 9) }, 'mb.first.b': { at: +new Date(2026, 11, 20, 20) }, 'mb.first.c': { at: 0 }, 'mb.pets': ['x'] };
  var b = see(o, { cups: 1, tried: 2, kinds: 3 }), won = Object.keys(b).filter(function (k) { return b[k].won; });
  assert.deepStrictEqual(won, ['min30', 'day3', 'first1', 'firstday', 'cup1', 'pet1']);
  assert.deepStrictEqual([b.hours5.how, b.hourday.how, b.beat3.how, b.kinds.how, b.min30.how, b.xmas.how], ['0 / 5 hours', '29 / 60 minutes', '2 / 3', '2 / 3', '', '']);
  assert.ok(see(o, { tried: 3, kinds: 3 }).kinds.won && !see({}).kinds.won, 'not won while the arcade list is unknown');
  assert.ok(see({ 'mb.hall': 1 }).hall.won && !see({}).hall.won);
  assert.ok(see({ 'mb.arcade': ['kinds'] }, { tried: 3, kinds: 4 }).kinds.won);
  assert.strictEqual(new Set(T.ARCADE.map(function (x) { return x.id; })).size, T.ARCADE.length);
  assert.strictEqual(new Set(T.ARCADE.map(function (x) { return x.icon; })).size, T.ARCADE.length);
  var games = [{ f: 'a', categories: ['Puzzle', 'Party'] }, { f: 'b', categories: ['Cozy'] }, { f: '', categories: ['X'] }];
  assert.deepStrictEqual(T.tried(games, function (g) { return g.f; }, ['mb.last.a']), { tried: 1, kinds: 2 });
});

test('points for awards: everything won is listed, sent once, and older ones first', function () {
  var A = require('../awards.js'), o = { 'cattower.v1': { badges: ['save1', 'gone'] }, 'mb.arcade': ['cup1'], 'mb.cats': { 'Merge & match': 2 }, 'mb.pets': ['2026-12-21'] };
  var have = T.awards(Book, reader(o), Object.keys(o));
  assert.deepStrictEqual(have, ['vb:cup1', 'vb:pet1', 'cattower:save1', 'cat:Merge & match:1', 'cat:Merge & match:2', 'pet:2026-12-21']);
  var s = { sent: [], old: have.slice(0, 2) }, n = A.next(have, s);
  assert.deepStrictEqual(n, { ids: have.slice(0, 2), old: true });
  s = A.mark(s, n.ids); n = A.next(have, s);
  assert.deepStrictEqual(n, { ids: have.slice(2), old: false });
  s = A.mark(A.mark(s, n.ids), n.ids);
  assert.deepStrictEqual([s.sent.length, s.old.length, A.next(have, s)], [6, 0, null]);
  assert.strictEqual(A.next(Array.from({ length: 200 }, function (_, i) { return 'a:' + i; }), s).ids.length, 80);
  assert.ok(P.ours('mb.awarded'));
});

test('a first place is kept for good, with its first day and its highest score', function () {
  var b = function (you, scores) { return { best: scores.map(function (s) { return { name: 'x', score: s }; }), you: { best: you } }; };
  assert.deepStrictEqual(L.firstPlace(b(1, [50, 40]), null, 7), { at: 7, score: 50 });
  assert.deepStrictEqual(L.firstPlace(b(2, [50, 50]), null, 7), { at: 7, score: 50 }); // shared
  assert.strictEqual(L.firstPlace(b(2, [50, 40]), null, 7), null);
  assert.strictEqual(L.firstPlace(b(0, [50]), null, 7), null);
  assert.strictEqual(L.firstPlace(null, null, 7), null);
  assert.strictEqual(L.firstPlace(b(1, [50]), { at: 3, score: 50 }, 7), null);
  assert.deepStrictEqual(L.firstPlace(b(1, [60]), { at: 3, score: 50 }, 7), { at: 3, score: 60 });
});

test('records: still first ones lead, and beaten ones stay', function () {
  var o = { 'mb.first.scoops': { at: 5, score: 10, title: 'Two Scoops' }, 'mb.first.quilt': { at: 9, score: 3, title: 'Quilt' }, 'mb.firstly': 1 };
  var list = T.records(reader(o), Object.keys(o), ['scoops']);
  assert.deepStrictEqual(list.map(function (r) { return [r.folder, r.now]; }), [['scoops', true], ['quilt', false]]);
  assert.deepStrictEqual(T.records(reader(o), Object.keys(o), null).map(function (r) { return r.folder; }), ['quilt', 'scoops']);
});

test('first places from before the shelf are found, only for the right player', function () {
  var p = { name: 'Åsa', points: 9, games: 3, place: 2, won: ['x'] }, me = { points: 9, games: 3, place: 2 }, same = function (n) { return n; };
  assert.deepStrictEqual(T.wins({ me: me, players: [Object.assign({}, p, { points: 12, place: 1, won: ['y'] }), p] }, 'Åsa', same), ['x']);
  assert.strictEqual(T.wins({ me: me, players: [p, p] }, 'Åsa', same), null);
  assert.strictEqual(T.wins({ players: [p] }, 'Åsa', same), null);
  assert.deepStrictEqual(T.wins({ me: { points: 0, games: 0, place: 0 }, players: [p] }, 'Bo', same), []);
  var o = { 'mb.first.a': { at: 1 }, 'lb.sent.b': { best: 4 }, 'lb.sent.c': { best: 4 }, 'lb.sent.c.finish': { best: 8 } };
  assert.deepStrictEqual(T.missing(reader(o), [{ folder: 'a', title: 'A' }, { folder: 'b', title: 'B' }, { folder: 'c', title: 'C' }, { folder: '', title: 'D' }]),
    { 'mb.first.b': { at: 0, score: 4, title: 'B' }, 'mb.first.c': { at: 0, score: 8, title: 'C' } });
});

test('a won cup is claimed once, by the winner only', function () {
  var cup = { last: { week: '2026-12-21', title: 'Cat Tower', name: 'Bo', score: 77 } }, mine = { week: '2026-12-21', game: 'cattower', score: 77, sent: true };
  var wins = Cup.claim(cup, mine, null, true);
  assert.deepStrictEqual(wins, [{ week: '2026-12-21', game: 'cattower', title: 'Cat Tower', score: 77 }]);
  assert.strictEqual(Cup.claim(cup, mine, wins, true), null);
  assert.strictEqual(Cup.claim(cup, mine, null, false), null);
  assert.strictEqual(Cup.claim(cup, Object.assign({}, mine, { score: 70 }), null, true), null);
  assert.strictEqual(Cup.claim({ last: null }, mine, null, true), null);
  assert.deepStrictEqual(T.cups(reader({ 'mb.cupwins': wins }), 2).map(function (c) { return c.title; }), ['Cat Tower', '']);
  assert.strictEqual(T.cups(reader({}), 0).length, 0);
});

test('weeks as players read them', function () {
  assert.strictEqual(T.weekText('2026-12-21'), '21–27 Dec');
  assert.strictEqual(T.weekText('2026-12-28'), '28 Dec–3 Jan');
  assert.strictEqual(T.weekText(''), '');
});

test('what is on the shelf moves along to a new phone', function () {
  ['mb.first.cattower', 'mb.cupwins', 'mb.mycup'].forEach(function (k) { assert.ok(P.ours(k), k); });
});

test('the creature of the week moves in after five finished dailies, each counted once', function () {
  var C = require('../creatures.js'), o = {}, read = reader(o), write = function (k, v) { o[k] = v; };
  assert.strictEqual(C.weekOf('2026-12-27'), '2026-12-21'); assert.strictEqual(C.weekOf('2026-12-28'), '2026-12-28');
  var r = C.collect(read, write, { scoops: '2026-12-25,2026-12-24', quilt: '2026-12-20' }, '2026-12-25');
  assert.deepStrictEqual([r.n, r.won], [2, false]); // the 20th was last week
  r = C.collect(read, write, { scoops: '2026-12-26,2026-12-25', loppis: '2026-12-26' }, '2026-12-26');
  assert.strictEqual(r.n, 4); // the 24th is remembered
  r = C.collect(read, write, { scoops: '2026-12-26,2026-12-25', loppis: '2026-12-26', picnic: '2026-12-26' }, '2026-12-26');
  assert.deepStrictEqual([r.n, r.won, r.fresh, r.pets], [5, true, true, ['2026-12-21']]);
  assert.strictEqual(C.collect(read, write, {}, '2026-12-27').fresh, false);
  r = C.collect(read, write, { scoops: '2026-12-28,2026-12-26' }, '2026-12-28');
  assert.deepStrictEqual([r.n, r.won, r.pets], [1, false, ['2026-12-21']]);
  ['mb.week', 'mb.pets', 'mb.care'].forEach(function (k) { assert.ok(P.ours(k), k); });
});

test('every week of six years has a creature of its own', function () {
  var C = require('../creatures.js'), seen = {};
  for (var i = 0; i < 312; i++) {
    var w = new Date(Date.UTC(2026, 11, 21) + i * 6048e5).toISOString().slice(0, 10), svg = C.draw(w).replace(/cr\d+/g, '');
    assert.ok(!/undefined|NaN/.test(svg) && /^[A-Z][a-z]+$/.test(C.name(w)), w);
    assert.ok(!seen[svg], w); seen[svg] = 1;
  }
  assert.strictEqual(fs.readFileSync(path.join(site, 'planner/js/creatures.js'), 'utf8'), fs.readFileSync(path.join(site, 'shared/creatures.js'), 'utf8'), 'the arcade has the same file');
  assert.strictEqual(fs.readFileSync(path.join(site, 'planner/js/titles.js'), 'utf8'), fs.readFileSync(path.join(site, 'shared/titles.js'), 'utf8'), 'the arcade has the same titles');
});

test('category badges: bronze for playing, silver and gold for doing well, kept when games are added', function () {
  var g = function (n, cats, mobile) { return { f: 'g' + n, categories: cats, mobile: mobile || 'yes' }; }, games = [], o = {}, well = [], i;
  for (i = 0; i < 20; i++) games.push(g(i, i < 5 ? ['Puzzle', 'Idle', 'Best on desktop'] : ['Puzzle']));
  games.push(g(20, ['Idle'], 'no'), { f: '', categories: ['Idle'] }, g(21, ['Tiny']));
  o['mb.last.g0'] = o['mb.seen.g0'] = o['mb.last.g9'] = 1;
  var see = function () {
    return T.categories({ games: games, order: ['Idle', 'Puzzle'], folderOf: function (x) { return x.f; }, can: function (f) { return f !== 'g4'; }, well: well, read: reader(o), keys: Object.keys(o) })
      .map(function (c) { return [c.name, c.goals.join(), c.now.join(), c.level]; });
  };
  assert.deepStrictEqual(see(), [['Idle', '2,1,2', '1,0,0', 0], ['Puzzle', '4,4,8', '2,0,0', 0]]);
  o['mb.last.g20'] = 1; // a computer game counts, but nobody needs it
  assert.deepStrictEqual(see()[0], ['Idle', '2,1,2', '2,0,0', 1]);
  well = ['g0', 'g1'];
  assert.deepStrictEqual(see()[0], ['Idle', '2,1,2', '3,2,2', 3]);
  o['mb.cats'] = { Idle: 3 }; well = [];
  assert.strictEqual(see()[0][3], 3);
  ['mb.cats', 'mb.well'].forEach(function (k) { assert.ok(P.ours(k)); });
  assert.deepStrictEqual(T.categories({ games: null, well: [], read: reader({}), keys: [] }), []);
});

test('doing well: the better half, a first place or a badge, and it stays', function () {
  var b = function (place, of) { return { place: place, of: of }; };
  assert.deepStrictEqual(T.well(['old'], { a: b(1, 1), b: b(2, 2), c: b(2, 3), d: b(5, 10), e: b(6, 10) }, ['mb.first.f'], [{ folder: 'g', won: 1 }, { folder: 'h', won: 0 }, { folder: '', won: 3 }]),
    ['a', 'c', 'd', 'f', 'g', 'old']);
});

test('the games behind the points: what each one gave, and the ones not played', function () {
  var S = require('../../planner/js/store.js'), g = function (f) { return { title: f, url: '/' + f + '/', f: f }; }, e = function (c, s) { return { c: c, n: c, s: s, at: '2026-12-25' }; };
  var scores = { games: { a: { best: [e('me', 5), e('x', 9), e('y', 9), e('z', 1)] }, b: { best: [e('me', 5)] }, c: { best: [e('x', 1)] } } };
  var me = S.playerStanding(scores, ['a', 'b', 'c'], 'me');
  var list = T.games([g('c'), g('d'), g('b'), g('a'), { title: 'link', url: 'x', f: '' }], function (x) { return x.f; }, me.boards, ['mb.last.d']);
  assert.deepStrictEqual(list.map(function (x) { return [x.title, x.points, x.played]; }), [['a', 2, true], ['b', 1, true], ['c', 0, false], ['d', 0, true], ['link', 0, false]]);
  assert.strictEqual(list.reduce(function (n, x) { return n + x.points; }, 0), S.earned(scores, ['a', 'b', 'c'], 'me').games);
});

test('what a place gives: as many as there are players up to 20, then slowly more, and always 1 for the last', function () {
  // The same numbers as in the arcade's tests/store.test.js.
  assert.deepStrictEqual([[1, 1], [1, 2], [2, 2], [3, 14], [1, 20], [20, 20], [1, 21], [21, 21], [1, 100], [50, 100], [100, 100], [1, 1000], [1000, 1000], [1, 1e5], [5e4, 1e5], [1e5, 1e5]]
    .map(function (x) { return T.boardPoints(x[0], x[1]); }), [1, 2, 1, 12, 20, 1, 20, 1, 32, 16, 1, 48, 1, 81, 41, 1]);
});

test('a link to the shelf: everything comes back, and only what can be on a shelf', function () {
  var K = require('../shelflink.js'), B = require('../badgebook.js'), book = Object.assign({ vb: { badges: T.ARCADE.map(function (b) { return [b.id]; }) } }, B);
  var day = Date.parse('2026-12-20'), s = {
    name: 'Åsa Ek', day: '2026-12-25', points: { total: 193, place: 2, games: 116, challenges: 0, badges: 77, cups: 0, most: 210 },
    cups: [{ week: '2026-12-21', game: 'poppost', score: 12349999 }], titles: [{ category: 'Merge & match', points: 8 }],
    records: [{ folder: 'cattower', score: 640, at: day, now: true }, { folder: 'quilt', score: 108999999, at: 0, now: false }],
    pets: ['2026-12-21'], cats: { 'Idle / incremental': 2 }, badges: { vb: ['games5', T.ARCADE[T.ARCADE.length - 1].id], cattower: ['save1', 'k25'], burrow: ['first'] } };
  var link = 'https://x/trophies.html#' + K.pack(s, book);
  assert.ok(!/[\s"<>]/.test(link) && link.length < 500, link);
  assert.deepStrictEqual(K.unpack(link, book), s);
  // The shelf shows the same from it as from the saves
  var o = K.store(s, book, function (f) { return f.toUpperCase(); }), read = reader(o), keys = Object.keys(o);
  assert.deepStrictEqual(T.records(read, keys, ['cattower']).map(function (r) { return [r.title, r.score, r.now]; }), [['CATTOWER', 640, true], ['QUILT', 108999999, false]]);
  assert.strictEqual(T.cups(read, 0)[0].title, 'POPPOST');
  assert.deepStrictEqual(T.badges(B, read, keys, {}).filter(function (g) { return g.won; }).map(function (g) { return [g.folder, g.won]; }), [['', 4], ['cattower', 2], ['burrow', 1]], 'the arcade works out two more: a first place and a creature');
  // Every badge there is
  var all = {}; Object.keys(book).forEach(function (f) { all[f] = book[f].badges.map(function (b) { return b[0]; }); });
  s.badges = all; assert.deepStrictEqual(K.unpack(K.pack(s, book), book).badges, all);
  // Nonsense
  assert.strictEqual(K.unpack('#lb=quilt&s=x', book), null);
  assert.strictEqual(K.unpack('', book), null);
  var bad = K.unpack('#shelf=1&n=%E0%A4%A&d=2026-12-25&p=1.2&c=2026-12-22.a.1~x.<b>.1&r=../../x.5.0.1~a%2Fb.1.0.0&w=2026-12-22~javascript&k=__proto__.3~Cozy.99&b=nope.z~constructor.z~cattower.!!', book);
  assert.deepStrictEqual(bad, { name: '', day: '2026-12-25', points: null, cups: [], titles: [], records: [], pets: [], cats: { Cozy: 3 }, badges: { cattower: [] } });
});

console.log(passed + ' tests passed');
