var assert = require('assert');
var L = require('../leaderboard.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('own score is kept as the best ever, daily score per day', function () {
  var st = L.fresh();
  assert.strictEqual(L.record(st, 'Kalle', 100, 0, '2026-12-17'), false, 'first score is no "new best" toast');
  assert.strictEqual(L.record(st, 'kalle', 80, 40, '2026-12-17'), false);
  assert.strictEqual(L.record(st, 'Kalle', 150, 30, '2026-12-17'), true);
  assert.deepStrictEqual(st.entries, [{ name: 'Kalle', best: 150, day: '2026-12-17', today: 40 }]);
  L.record(st, 'Kalle', 150, 10, '2026-12-18');
  assert.strictEqual(st.entries[0].today, 10, 'a new day starts a new daily score');
});

test('a link round-trips and merges friends without duplicates', function () {
  var a = L.fresh();
  L.record(a, 'Anna', 1234, 500, '2026-12-17');
  L.record(a, 'Bo.Ek~x', 99, 0, '2026-12-16');
  var link = 'https://kallejandersson.github.io/scoops/#' + L.encode('scoops', a, '2026-12-17');
  var got = L.decode('Look at this! ' + link + ' haha');
  assert.strictEqual(got.game, 'scoops');
  assert.deepStrictEqual(got.entries.map(function (e) { return [e.name, e.best, e.today]; }),
    [['Anna', 1234, 500], ['BoEkx', 99, 0]]);
  var b = L.fresh();
  L.record(b, 'Kalle', 2000, 0, '2026-12-17');
  b.entries = L.merge(b.entries, got.entries);
  b.entries = L.merge(b.entries, got.entries);
  assert.strictEqual(b.entries.length, 3);
  assert.deepStrictEqual(L.board(b, 'best', '2026-12-17').map(function (e) { return e.name; }), ['Kalle', 'Anna', 'BoEkx']);
  assert.deepStrictEqual(L.board(b, 'today', '2026-12-17'), [{ name: 'Anna', score: 500 }]);
  assert.deepStrictEqual(L.board(b, 'today', '2026-12-18'), [], 'yesterday\'s daily scores drop off');
});

test('bad input is ignored', function () {
  assert.strictEqual(L.decode('no link here'), null);
  var got = L.decode('#lb=scoops&d=2026-12-17&s=%E0.1.1~.5.0~Ok.zz.0~Neg.-5.0');
  assert.deepStrictEqual(got.entries.map(function (e) { return e.name; }), ['Ok']);
  assert.strictEqual(L.cleanName('<b>Hej då!</b>'), 'bHej dåb');
});

test('renaming moves the player\'s scores', function () {
  var st = L.fresh();
  L.record(st, 'Kale', 10, 0, '2026-12-17');
  L.record(st, 'Kalle', 5, 0, '2026-12-17');
  L.rename(st, 'Kale', 'Kalle');
  assert.deepStrictEqual(st.entries.map(function (e) { return [e.name, e.best]; }), [['Kalle', 10]]);
});

test('the board shows whole numbers, so close scores can be told apart', function () {
  assert.strictEqual(L.whole(13980), '13,980');
  assert.strictEqual(L.whole(13970), '13,970');
  assert.strictEqual(L.whole(13980, true).replace(/\s/g, ' '), '13 980');
  assert.strictEqual(L.whole(4.2e9), '4.2B');
});

test('the board shows the top 10, and your own line when you are further down', function () {
  var list = [];
  for (var i = 1; i <= 50; i++) list.push({ name: 'P' + i, score: 1000 - i });
  var s = L.shown(list, 3, null);
  assert.strictEqual(s.top.length, 10);
  assert.strictEqual(s.me, 2);
  assert.strictEqual(s.below, null);
  assert.strictEqual(L.shown(list, 10, null).me, 9);
  s = L.shown(list, 11, null);
  assert.strictEqual(s.me, -1);
  assert.deepStrictEqual([s.below.place, s.below.name, s.below.score], [11, 'P11', 989]);
  // Further down than the mailbox sends names for.
  s = L.shown(list, 212, { name: 'Me', score: 40, place: 0 });
  assert.deepStrictEqual([s.below.place, s.below.name, s.below.score], [212, 'Me', 40]);
  // Not on the board (yet): with a score, a line; without one, none.
  assert.strictEqual(L.shown(list, 0, { name: 'Me', score: 40, place: 51 }).below.place, 51);
  assert.strictEqual(L.shown(list, 0, null).below, null);
  assert.deepStrictEqual(L.shown([], 0, null), { top: [], me: -1, below: null });
});

test('big numbers are short', function () {
  assert.strictEqual(L.short(950), '950');
  assert.strictEqual(L.short(12345), '12.3k');
  assert.strictEqual(L.short(4.2e9), '4.2B');
  assert.strictEqual(L.short(18446744073709551615), '18.4Qi');
});

test('every reader has a unit and a score source', function () {
  Object.keys(L.READERS).forEach(function (g) {
    var r = L.READERS[g];
    assert.ok(r.unit && r.unit.length === 2, g);
    assert.ok(r.best, g + ' needs best() or a submit() hook');
  });
});

test('Squeaky Peek daily board shows swipes and stays off the points board', function () {
  var R = L.READERS.squeakypeek;
  assert(R.todayOwn && R.today && R.fmtToday);
  assert.strictEqual(R.fmtToday(8073), '🧽 2 · 7.3 s');
});

test('race boards: total on-screen play time to finish, only runs seen from the start', function () {
  var st = L.raceStep(null, 0, false, 10, 0, true);
  st = L.raceStep(st, 50, false, 10, 5000, true);      // +5 s
  st = L.raceStep(st, 60, false, 10, 9000, false);     // hidden: no time
  st = L.raceStep(st, 70, false, 10, 60000, true);     // a long gap counts at most 10 s
  assert.strictEqual(st.t, 15);
  st = L.raceStep(st, 90, true, 10, 64000, true);      // finished at 19 s
  assert.strictEqual(st.best, 19);
  st = L.raceStep(st, 95, true, 10, 70000, true);
  assert.strictEqual(st.best, 19, 'the clock stops at the finish');
  st = L.raceStep(st, 0, false, 10, 71000, true);      // progress dropped: new run
  st = L.raceStep(st, 80, true, 10, 74000, true);
  assert.strictEqual(st.best, 4, 'a faster run wins (the new run counts from the last check)');
  var mid = L.raceStep(null, 5000, false, 10, 0, true); // a save already under way
  mid = L.raceStep(mid, 6000, true, 10, 5000, true);
  assert.ok(!mid.best, 'a run not seen from its start gets no time');
  assert.strictEqual(L.clock(754), '00:12:34');
  assert.strictEqual(L.clock(3725), '01:02:05');
  assert.strictEqual(L.raceSeconds(L.RACE_BASE - 90), 90);
  ['rice-chessboard', 'sheepfarmer', 'hanoi', 'alembictwo'].forEach(function (g) {
    assert.ok(L.READERS[g].race && L.READERS[g].fmtBest(L.RACE_BASE - 75) === '⏱ 00:01:15', g);
  });
});

test('Grandma\'s Quilt: stars first, then the lowest total time, 258 stars at most', function () {
  var fill = function (n, v) { return Array(n).fill(v); }, score = function (s) { return L.levelScore(s, 80, 6); };
  var full = { stars: fill(80, 3), times: fill(80, 20), extra: fill(6, 3), extraTimes: fill(6, 40) };
  assert.deepStrictEqual(L.splitStars(score(full)), { stars: 258, secs: 1840 });
  assert.strictEqual(L.READERS.quilt.fmtBest(score(full)), '258 ⭐ · ⏱ 30:40');
  var faster = Object.assign({}, full, { extraTimes: [39.9, 40, 40, 40, 40, 40] });
  assert.ok(score(faster) > score(full), 'a tenth of a second is enough');
  var slowButMore = { stars: fill(80, 3), times: [], extra: [3] }, quickButFewer = { stars: fill(80, 3), times: fill(80, 1) };
  assert.ok(score(slowButMore) > score(quickButFewer), 'stars come before time');
  assert.strictEqual(score(Object.assign({ expert: fill(36, 3) }, full)), score(full), 'old expert stars do not count');
  assert.strictEqual(L.splitStars(score({ stars: fill(99, 9), extra: fill(99, 9) })).stars, 258, 'never more than 258');
  assert.deepStrictEqual(L.splitStars(score({ stars: [3, 0, 2], times: [12.3] })), { stars: 5, secs: 612.3 }, 'no time counts as ten minutes');
  assert.ok(score({ stars: [1] }) > 234, 'passes every score from before, which were plain stars');
  assert.strictEqual(L.READERS.quilt.fmtBest(108), '108 ⭐');
  assert.strictEqual(score({ stars: [] }), 0);
});

test('the other level games: old expert stars do not count, and the level counts match the games', function () {
  var store = {};
  global.localStorage = { getItem: function (k) { return k in store ? store[k] : null; } };
  var games = { nightbus: 24, caferegulars: 24, oddmachine: 30, marketscales: 30, steppingstones: 30 };
  Object.keys(games).forEach(function (g) {
    var R = require('../../' + g + '/js/rules.js'), file = R.LEVELS ? null : require('../../' + g + '/js/levels.js');
    var levels = file || R.LEVELS, extra = file ? file.EXTRA : R.EXTRA, n = levels.length || levels, r = L.READERS[g];
    assert.strictEqual(n, games[g], g); assert.strictEqual(extra.length, 6, g);
    // the array saves and the ones keyed by level, both with more than there is
    [Array(99).fill(3), Object.assign({}, Array(99).fill(3))].forEach(function (all) {
      store[g + '.v1'] = JSON.stringify({ stars: all, extra: all, expert: all });
      assert.strictEqual(L.splitStars(r.best()).stars, 3 * (n + 6), g + ' has no more stars than its levels give');
      store[g + '.v1'] = JSON.stringify({ stars: [3, 2], expert: all });
      assert.strictEqual(r.fmtBest(r.best()), '5 ⭐ · ⏱ 20:00', g);
      var slow = r.best();
      store[g + '.v1'] = JSON.stringify({ stars: [3, 2], times: [9.5, 20] });
      assert.ok(r.best() > slow, g + ': same stars, the faster wins');
    });
  });
  delete global.localStorage;
});

test('this month: rounds, stars and points per level, and scores that only grow, from zero every month', function () {
  var a = L.seasonRound(null, '2026-12', { score: 500 });
  a = L.seasonRound(a, '2026-12', { score: 300 });
  assert.strictEqual(L.seasonScore(a, '2026-12'), 500);
  assert.strictEqual(L.seasonScore(a, '2027-01'), 0);
  assert.strictEqual(L.seasonScore(L.seasonRound(a, '2027-01', { score: 40 }), '2027-01'), 40);
  var b = null;
  [[1, 2, 9], [1, 3, 20], [1, 3, 12], [1, 3, 15], [1, 2, 1], [2, 1, 0]].forEach(function (r) { b = L.seasonRound(b, '2026-12', { level: r[0], stars: r[1], secs: r[2] }); });
  assert.deepStrictEqual(b.stars, { 1: [3, 12], 2: [1, 0] });
  assert.strictEqual(L.splitStars(L.seasonScore(b, '2026-12')).stars, 4);
  var c = null;
  [[1, 100], [2, 50], [1, 70]].forEach(function (r) { c = L.seasonRound(c, '2026-12', { level: r[0], points: r[1] }); });
  assert.strictEqual(L.seasonScore(c, '2026-12'), 150);
  var d = L.seasonGrow(null, '2026-12', 1000);
  assert.strictEqual(L.seasonScore(d, '2026-12'), 0, 'what was there before does not count');
  d = L.seasonGrow(d, '2026-12', 1200);
  assert.strictEqual(L.seasonScore(d, '2026-12'), 200);
  d = L.seasonGrow(d, '2027-01', 1250);
  assert.strictEqual(L.seasonScore(d, '2027-01'), 50);
  assert.strictEqual(L.seasonScore(L.seasonGrow(d, '2027-01', 30), '2027-01'), 80, 'the save was started again');
});
test('the last round of a month that could not be sent goes with the next opening, until the 2nd', function () {
  var jan = L.seasonRound(null, '2027-01', { score: 500 }), feb = L.seasonRound(JSON.parse(JSON.stringify(jan)), '2027-02', { score: 40 });
  var at = Date.parse('2027-02-01T18:00:00Z'), late = { m: '2027-01', score: 500, day: '2027-01-31' };
  assert.deepStrictEqual(L.lateSeason(jan, {}, '2027-02', at), late, 'nothing played in the new month yet');
  assert.deepStrictEqual(L.lateSeason(feb, {}, '2027-02', at), late, 'a round in the new month does not hide it');
  assert.deepStrictEqual(L.lateSeason(feb, { month: '2027-01', season: 300 }, '2027-02', at), late, 'only a lower score had been sent');
  assert.strictEqual(L.lateSeason(feb, { month: '2027-01', season: 500 }, '2027-02', at), null, 'it was sent');
  assert.strictEqual(L.lateSeason(feb, { month: '2027-02', season: 40, settled: '2027-01' }, '2027-02', at), null, 'it was sent late');
  assert.strictEqual(L.lateSeason(feb, {}, '2027-02', Date.parse('2027-02-02T06:00:00Z')), null, 'the month is written down');
  assert.strictEqual(L.lateSeason(jan, {}, '2027-01', at), null, 'the month is still on');
  assert.strictEqual(L.lateSeason(null, {}, '2027-02', at), null);
  assert.strictEqual(L.lateSeason(L.seasonGrow(L.seasonGrow(null, '2027-01', 9), '2027-02', 9), {}, '2027-02', at), null, 'nothing was won that month');
  assert.strictEqual(L.lateSeason(L.seasonRound(null, '2026-12', { score: 5 }), {}, '2027-01', Date.parse('2027-01-01T10:00:00Z')).day, '2026-12-31');
});

test('every game with a board tells how each round went, for the friends\' leagues', function () {
  var fs = require('fs'), root = __dirname + '/../../', silent = Object.keys(L.READERS).filter(function (g) {
    if (L.READERS[g].race || L.READERS[g].grow) return false;
    var pages = fs.readdirSync(root + g).filter(function (f) { return /\.html$/.test(f); }).map(function (f) { return fs.readFileSync(root + g + '/' + f, 'utf8'); }).join('\n');
    var code = [pages];
    (pages.match(/src="[^"?]+\.js/g) || []).forEach(function (s) {
      var f = root + g + '/' + s.slice(5);
      if (!/shared\/leaderboard\.js$/.test(f) && fs.existsSync(f)) code.push(fs.readFileSync(f, 'utf8'));
    });
    return !/Leaderboard\.season\(/.test(code.join('\n'));
  });
  assert.deepStrictEqual(silent, []);
});

test('games on shared/levelkit.js: the board counts the levels the game has', function () {
  var store = {}, fs = require('fs');
  global.localStorage = { getItem: function (k) { return k in store ? store[k] : null; } };
  ['boobreakfast', 'handsfull', 'gravytrain', 'greaseglory', 'lootbehold', 'outtolaunch', 'nothingbutnest', 'gnomeadvantage', 'airmoose'].forEach(function (g) {
    var m = /levels: (\d+), extra: (\d+)/.exec(fs.readFileSync(__dirname + '/../../' + g + '/js/game.js', 'utf8')), all = Array(99).fill(3);
    store[g + '.v1'] = JSON.stringify({ stars: all, extra: all });
    assert.strictEqual(L.splitStars(L.READERS[g].best()).stars, 3 * (+m[1] + +m[2]), g);
    store['daily.' + g] = JSON.stringify({ scores: { 20261224: 50 }, times: { 20261224: 61 } });
    assert.ok(L.READERS[g].today && L.READERS[g].todayUnit, g + ' has a board for today');
  });
  delete global.localStorage;
});

test('rude names: the same rule as the planner, and new players never get one', function () {
  var S = require('../../planner/js/store.js');
  assert.deepStrictEqual(['F u c k', 'sh1t', 'Jävel', 'Ring0701234567', 'x.com'].map(L.isRude), [true, true, true, true, true]);
  assert.deepStrictEqual(['Ann', 'Gustav 2016', 'Cassie', 'Dickens', 'The Sleepy Player', ''].map(L.isRude), Array(6).fill(false));
  // The planner's copy gets it from vp after this is merged.
  if (S.isRude) assert.strictEqual(String(L.isRude).replace(/\s+/g, ' '), String(S.isRude).replace(/\s+/g, ' '));
});

test('names given to new players survive the 14 character limit', function () {
  var words = {}, store = {};
  global.localStorage = { getItem: function (k) { return k in store ? store[k] : null; }, setItem: function (k, v) { store[k] = String(v); } };
  var page = { addEventListener: function () {}, document: { addEventListener: function () {} }, location: { pathname: '/scoops/', protocol: 'http:', hostname: 'localhost' } };
  require('vm').runInNewContext(require('fs').readFileSync(__dirname + '/../mailbox.js', 'utf8').replace('})(this);', '})(page);'),
    { page: page, localStorage: global.localStorage });
  var M = page.Mailbox;
  assert.ok(M.WORDS.length > 100);
  assert.strictEqual(M.WORDS.join(' '), require('../../planner/js/player.js').WORDS.join(' '), 'same words as in the planner');
  M.WORDS.forEach(function (w) {
    var name = 'The ' + w + ' Player';
    assert.ok(!words[w], w + ' is there twice'); words[w] = true;
    assert.strictEqual(L.cleanName(name), name);
    assert.strictEqual(L.cleanName(name.slice(0, 14)), name, 'mended after the mailbox cut it');
  });
  var mine = M.nameMe();
  assert.ok(M.isGiven(mine), mine);
  assert.strictEqual(M.nameMe(), mine, 'the name is kept');
  store['lb.name'] = 'Kalle';
  M.finished();
  assert.strictEqual(store['lb.name'], 'Kalle', 'a chosen name is never replaced');
  assert.ok(!M.isGiven('Kalle'));
  delete global.localStorage;
});

// "Can you beat me?" links: the friends link with the sender in vs
(function () {
  var e = { name: 'Bo Ek', best: 640, today: 0, day: '' };
  var link = 'https://kallejandersson.github.io/cattower/#' + L.encode('cattower', { entries: [e] }, '2026-12-25') + '&vs=' + encodeURIComponent(e.name);
  var got = L.decode('I got 640 points in Cat Tower. Can you beat me?\n' + link);
  assert.strictEqual(got.game, 'cattower');
  assert.strictEqual(got.entries.length, 1);
  assert.strictEqual(got.entries[0].name, 'Bo Ek');
  assert.strictEqual(got.entries[0].best, 640);
})();

// "Stars left" and the scores in the arcade
test('stars there are to win, and scores as the arcade writes them', function () {
  var S = require('../../planner/js/store.js'), req = function (g, f) { return require('../../' + g + '/js/' + f + '.js'); };
  var levels = { antbridge: req('antbridge', 'rules').LEVELS.length, fossiljakt: req('fossiljakt', 'rules').FOSSILS.length, recyclingsorter: req('recyclingsorter', 'rules').LEVELS.length,
    queensgarden: req('queensgarden', 'levels').reduce(function (n, c) { return n + c.levels.length; }, 0), loshu: 2 * req('loshu', 'levels').length - 16, // its expert shells start at the 17th
    bridges: req('bridges', 'levels').LEVELS.length, labyrinth: req('labyrinth', 'levels').LEVELS.length, ferrytales: req('ferrytales', 'levels').LEVELS.length, trickle: req('trickle', 'rules').LEVEL_COUNT,
    drawbridge: req('drawbridge', 'rules').LEVELS.length, oneplank: req('oneplank', 'levels').LEVELS.length, iceroad: req('iceroad', 'rules').LAKES.length, whoflops: req('whoflops', 'rules').LEVELS, yeetteeth: req('yeetteeth', 'rules').LEVELS.length };
  Object.keys(levels).forEach(function (g) { assert.strictEqual(L.MAX_STARS[g] || L.READERS[g].max, 3 * levels[g], g + ' has another number of stars'); });
  Object.keys(L.READERS).forEach(function (g) {
    var r = L.READERS[g];
    if (r.unit[0] === 'stars') assert.ok(L.MAX_STARS[g], g + ' counts stars: add how many there are to MAX_STARS');
    (r.race ? [9999000, 9990001] : r.starTime ? [45, 72e6 + 999999 - 1234, 3e6 + 999999 - 40000] : [7, 1234, 45678, 2.5e6, 3e40]).forEach(function (s) {
      assert.strictEqual(S.scoreText(L.kindOf(g), s), r.fmtBest ? r.fmtBest(s) : L.short(s) + ' ' + r.unit[0], g + ' ' + s);
    });
  });
  var store = { 'quilt.v1': '{"stars":[3,2],"times":[5,5]}', 'trickle.v1': '{"best":{"1":3},"dew":9}', 'antbridge.v1': '{"stars":{"a":2,"b":3,"c":3}}',
    // b has a time with the same stars, c only one from when it had two
    'antbridge.times': '{"b":{"s":3,"t":41.5},"c":{"s":2,"t":9}}', 'daedalus.save.v1': '{"best":{"c1r1":{"stars":3,"moves":1}}}', 'labyrinth.times': '{"c1r1":{"s":3,"t":2}}' };
  global.localStorage = { getItem: function (k) { return store[k] || null; }, setItem: function () {} };
  assert.deepStrictEqual([L.starsOf('quilt'), L.starsOf('trickle'), L.starsOf('antbridge'), L.starsOf('cattower'), L.starsOf('nope')], [[5, 258], [3, 108], [8, 72], null, null]);
  assert.strictEqual(L.READERS.antbridge.best(), 8e6 + 999999 - 415 - 6000 - 6000);
  assert.strictEqual(L.READERS.antbridge.fmtBest(L.READERS.antbridge.best()), '8 ⭐ · ⏱ 20:42');
  assert.strictEqual(L.READERS.labyrinth.best(), 3e6 + 999999 - 20);
  delete global.localStorage;
});

console.log(passed + ' tests passed');
