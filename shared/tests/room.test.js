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
    assert.ok(R.isPicture(i) || /^gift_/.test(i.need[0]) || ['points', 'badges', 'titles', 'invited', 'welcomed'].indexOf(i.need[0]) >= 0 || i.need[0] in facts, i.key + ' is counted by Trophies.facts');
  });
  R.SLOTS.forEach(function (s) { assert.ok(R.ITEMS.filter(function (i) { return i.slot === s && !i.need; }).length >= (s === 'poster' ? 1 : 2), s + ' has something to choose from the start'); });
  for (var h = 0; h < 24; h++) assert.ok(!/undefined|NaN/.test(R.picture(R.clean(null), h, [])));
});

test('posters: every picture everyone uncovers together can hang in a room, and only for those who helped', function () {
  var Q = require('../posters.js'), room = R.clean(null), old = R.unpack('#rm=stripes.wood.bulbs.round.town&sp=....&gm=');
  assert.deepStrictEqual(R.ITEMS.filter(function (i) { return i.slot === 'poster' && i.need; }).map(function (i) { return i.id; }), Q.IDS);
  assert.strictEqual(fs.readFileSync(path.join(__dirname, '../posters.js'), 'utf8'), fs.readFileSync(path.join(__dirname, '../../planner/js/posters.js'), 'utf8'), 'the arcade has the same file');
  Q.IDS.forEach(function (id) {
    assert.ok(Q.NAMES[id] && /^[a-z0-9]{1,20}$/.test(id) && !/undefined|NaN/.test(Q.draw(id) + R.poster(id)), id);
    var ids = Q.draw(id).match(/ id="[^"]+"/g) || [];
    assert.strictEqual(new Set(ids).size, ids.length, id + ' uses an id twice');
    assert.ok(!/undefined|NaN/.test(R.picture(R.clean({ poster: id }), 12, [])));
  });
  assert.ok(R.unlock(room, {}).indexOf('poster.train') < 0 && R.unlock(room, { p_train: 1 }).indexOf('poster.train') >= 0);
  assert.strictEqual(old.room.poster, 'none', 'a link from before the posters');
  assert.strictEqual(R.unpack(R.pack(R.clean({ poster: 'train' }), [])).room.poster, 'train');
});

test('the cover: one square per piece, the same for everyone, and never one that comes back', function () {
  var Q = require('../posters.js');
  [100, 480, 600, 660, 1240].forEach(function (goal) {
    var s = Q.grid(goal), all = Q.covered(goal, 0, '2026-12-28');
    assert.ok(s.cols * s.rows >= goal && s.cols * (s.rows - 1) < goal);
    assert.strictEqual(new Set(all).size, goal);
    assert.ok(Math.max.apply(null, all) < goal);
    assert.deepStrictEqual(Q.covered(goal, 40, '2026-12-28'), all.slice(40));
    assert.deepStrictEqual(Q.covered(goal, goal + 5, '2026-12-28'), []);
    assert.notDeepStrictEqual(all, Q.covered(goal, 0, '2027-01-04'));
  });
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

test('what the league sees: sent again only when something has changed', function () {
  var S = require('../roomsend.js'), B = require('../badgebook.js'), save = { 'mb.room': R.clean({ auto: ['quilt'], spots: ['', '', 'sofa'] }), 'mb.pets': ['2026-12-21'] };
  var text = function (day, name) { return S.text({ T: T, K: K, R: R, book: B, read: function (k) { return save[k] || null; }, keys: Object.keys(save), name: name || 'Åsa', day: day }); };
  var a = text('2026-12-26'), sent = { cid: 'me', text: a };
  assert.ok(/^shelf=1&[A-Za-z0-9&=.~%_-]+$/.test(a), 'the mailbox only takes these characters: ' + a);
  assert.deepStrictEqual(R.unpack(a).list, [{ folder: 'quilt', place: 0 }]);
  assert.deepStrictEqual(K.unpack(a, B).pets, ['2026-12-21']);
  assert.ok(S.news(a, null, 'me') && !S.news(a, sent, 'me') && S.news(a, sent, 'other'));
  assert.ok(!S.news(text('2026-12-27'), sent, 'me'), 'a new day is no news');
  save['mb.room'].spots[2] = 'plant';
  assert.ok(S.news(text('2026-12-26'), sent, 'me'));
  // Everything won in every game still fits in what the mailbox takes (LIMITS.roomSize in vp)
  Object.keys(B).forEach(function (f) { var o = save[B[f].save] = save[B[f].save] || {}, p = B[f].at.split('.'); p.slice(0, -1).forEach(function (k) { o = o[k] = o[k] || {}; }); o[p[p.length - 1]] = B[f].badges.map(function (b) { return b[0]; }); save['mb.first.' + f] = { at: 1766000000000, score: 123456789, title: f }; });
  for (var i = 0; i < 100; i++) save['mb.pets'].push(new Date(Date.UTC(2026, 11, 28) + i * 7 * 864e5).toISOString().slice(0, 10));
  console.log('   most: ' + text('2026-12-26').length + ' characters');
  assert.ok(text('2026-12-26').length < 6000);
});

test('27 Dec: light, weather, curtains, windowsill, table, creatures and sound', function () {
  var S = require('../cozysound.js'), of = function (s) { return R.ITEMS.filter(function (i) { return i.slot === s; }).map(function (i) { return i.id; }); }, room = R.clean(null);
  assert.deepStrictEqual(of('sound').filter(function (id) { return id !== 'none'; }), S.IDS, 'every sound can be played');
  R.SLOTS.slice(6).forEach(function (s) {
    of(s).forEach(function (id) { var o = {}; o[s] = id; assert.ok(!/undefined|NaN/.test(R.picture(R.clean(o), 12, []) + R.light(R.clean(o), 2000, 900, 600, 1000, 'x')), s + '.' + id); });
    assert.ok(R.ITEMS.some(function (i) { return i.slot === s && i.need && i.need[0] === 'points'; }), s + ' has something for points');
    assert.ok(!R.item(s, room[s]).need, 'a room starts with something free');
  });
  // A link from before is a room with the first ones, and a new link brings them all.
  var old = R.unpack('#rm=neon.wood.bulbs.round.town.none&sp=....&gm=').room, now = R.clean({ mood: 'aurora', weather: 'snow', curtains: 'velvet', sill: 'cat', table: 'none', pets: 'nap', sound: 'fire', games: [] });
  assert.deepStrictEqual([old.wall, old.mood, old.table, old.sound], ['neon', 'auto', 'tea', 'none']);
  assert.deepStrictEqual(R.unpack(R.pack(now, [])).room, now);
  assert.deepStrictEqual([R.hourOf(now, 12), R.hourOf(old, 12)], [23, 12], 'the northern lights are out at night');
});

test('the secret door: a look at 1000 points, open at 5000, and it never locks again', function () {
  var D = require('../secretdoor.js');
  assert.deepStrictEqual([0, 999, 1000, 4999, 5000].map(function (n) { return D.stage(n, 0); }), [0, 0, 1, 1, 2]);
  assert.deepStrictEqual([D.stage(0, 1), D.stage(0, 3), D.stage(9000, 3), D.stage(null, 0)], [1, 3, 3, 0]);
  assert.strictEqual(D.says(0, 467), '🔒 Locked. Look through the keyhole at 1,000 points · 467\u00a0/\u00a01,000');
  assert.strictEqual(D.says(1, 1234), 'The door opens at 5,000 points · 1,234\u00a0/\u00a05,000');
  assert.ok(!/arcade|machine|game|gold/i.test(D.says(0, null) + D.says(1, null)), 'it does not tell what is inside');
  assert.deepStrictEqual([R.clean({ door: 3 }).door, R.clean({ door: 9 }).door, R.clean(null).door], [3, 0, 0]);
  assert.strictEqual(R.unpack(R.pack(R.clean({ door: 3, games: [] }), [])).room.door, 0, 'a visitor does not see how far it is');
  ['frame', 'spill', 'hall', 'keyhole', 'eye'].forEach(function (k) { assert.ok(!/undefined|NaN/.test(D[k]()), k); });
  [0, 1, 2, 3].forEach(function (i) { assert.ok(!/undefined|NaN/.test(D.leaf(i))); });
  assert.ok(!/undefined|NaN/.test(D.machine(false, 0) + D.machine(true, 1234)) && /1,234/.test(D.machine(true, 1234)));
  assert.strictEqual(D.allowed(), false);
  assert.ok(!D.GAME || fs.existsSync(path.join(__dirname, '../..', D.GAME, 'index.html')), 'the game is there');
});

test('the hours played: one scratch for each whole hour, always inside its piece of wall', function () {
  var Y = require('../tally.js'), marks = function (n) { return (Y.draw(n).split('<path')[1].match(/M/g) || []).length; };
  assert.deepStrictEqual([undefined, 0, 3599, 3600, 7199, 36000].map(Y.hours), [0, 0, 0, 1, 1, 10]);
  [1, 4, 5, 6, 70, 71, 333, 5000].forEach(function (n) {
    var q = Y.plan(n);
    assert.strictEqual(marks(n), n);
    assert.ok(q.w <= Y.W && q.h <= Y.H && !/undefined|NaN/.test(Y.draw(n)), n + ' hours');
  });
  assert.strictEqual(Y.says(3600), 'You have played for 1 hour. One scratch for every whole hour.');
  assert.strictEqual(Y.says(6 * 3600 + 61, true), 'You have played for 6 hours and 1 minute since 25 December. One scratch for every whole hour.');
});

test('the garden: opens at five creatures, travels in the link, and an old link has none', function () {
  var G = require('../garden.js'), first = R.clean(null);
  assert.strictEqual(G.OPEN, 5);
  G.SLOTS.concat('g_thing').forEach(function (s) {
    assert.ok(R.ITEMS.filter(function (i) { return i.slot === s && !i.need; }).length >= 2, s + ' has something free to choose between');
    if (s !== 'g_thing') assert.ok(R.item(s, first[s]) && !R.item(s, first[s]).need, s + ' starts with something free');
  });
  G.ITEMS.filter(function (i) { return i[0] === 'g_sound' && i[1] !== 'none'; }).forEach(function (i) { assert.ok(require('../cozysound.js').IDS.indexOf(i[1]) >= 0, i[1]); });
  var mine = R.clean({ gate: 1, g_sky: 'wishes', g_tree: 'castle', g_pets: 'swim', g_spots: ['dragon', 'dragon', 'nope', '', 'tent'], games: [] });
  assert.deepStrictEqual(mine.g_spots, ['dragon', '', '', '', 'tent']);
  assert.deepStrictEqual(R.unpack(R.pack(mine, [])).room, mine);
  assert.ok(/^[A-Za-z0-9&=.~%_-]+$/.test(R.pack(mine, [])), 'the Worker accepts the link');
  var shut = R.clean({ g_tree: 'castle', games: [] });
  assert.ok(!/gd=/.test(R.pack(shut, [])) && R.unpack(R.pack(shut, [])).room.gate === 0, 'a closed garden is not sent');
  G.ITEMS.forEach(function (i) {
    if (/pets|sound/.test(i[0])) return;
    var room = R.clean(null); if (i[0] === 'g_thing') room.g_spots[3] = i[1]; else room[i[0]] = i[1];
    assert.ok(!/undefined|NaN/.test(G.still(room, 1500, 900, 600, 640)), i[1]);
  });
  for (var n = 0; n <= 12; n++) assert.ok(!/undefined|NaN/.test(G.gate(n)));
  assert.ok(!/undefined|NaN/.test(G.house() + G.hedge() + G.ring(3)));
  assert.deepStrictEqual([G.wet(0, 130), G.wet(400, 130), G.wet(0, 30)], [true, false, false]);
});

test('upstairs: places of its own, sent in the link, and older rooms and links are as they were', function () {
  var U = require('../loft.js'), first = R.clean(null), old = R.unpack('#rm=neon.wood.bulbs.round.town&sp=egg....&gm=').room;
  U.SLOTS.forEach(function (k) { var i = R.item(U.OF[k], first[k]); assert.ok(i && !i.need, k + ' starts with something free'); assert.strictEqual(old[k], first[k]); });
  first.l_spots.concat(first.l_hangs).filter(Boolean).forEach(function (id) { assert.ok(!(R.item('thing', id) || R.item('hang', id)).need, id); });
  assert.deepStrictEqual([old.wall, old.spots], ['neon', ['egg', '', '', '', '']]);
  var mine = R.clean({ l_wall: 'cabin', l_view: 'sea', l_spots: ['sofa', 'sofa', 'nope', '', '', '', '', '', 'egg', 'claw'], l_hangs: ['neon', 'train', 'neon', '__proto__', 'clock'], spots: ['sofa', '', '', '', ''], games: [] });
  assert.deepStrictEqual(mine.l_spots, ['sofa', '', '', '', '', '', '', '', 'egg']);
  assert.deepStrictEqual(mine.l_hangs, ['neon', 'train', '', '']);
  assert.strictEqual(mine.spots[0], 'sofa', 'the same thing may stand on both floors');
  assert.deepStrictEqual(R.unpack(R.pack(mine, [])).room, mine);
  assert.ok(/^[A-Za-z0-9&=.~%_-]+$/.test(R.pack(mine, [])), 'the Worker accepts the link');
  R.ITEMS.filter(function (i) { return i.slot === 'hang'; }).forEach(function (i) { assert.ok(!/undefined|NaN/.test(R.hang(i.id).svg + R.sample(i, 12)), i.id); });
  assert.ok(!/undefined|NaN/.test(R.porthole(mine, 12) + U.stairs(true) + U.stairs(false) + U.beams(900, 500, [200]) + U.month(1) + U.month(3) + U.sign(true)));
  // A picture, a record and a badge hang on one floor only.
  assert.deepStrictEqual(R.clean({ poster: 'train', l_hangs: ['clock', 'train', '', ''] }).l_hangs, ['clock', '', '', '']);
  assert.strictEqual(U.OPEN, 25);
  // However much is won, nothing stands on something else and everything fits.
  [[0, 0, 0, 0], [40, 50, 60, 700]].forEach(function (n) {
    var b = U.plan({ cups: n[0], records: n[1], pets: n[2], badges: n[3] }, 700);
    assert.strictEqual(b.spots.length, U.PLACES); assert.strictEqual(b.hooks.length, U.HOOKS);
    b.spots.forEach(function (x, i) { assert.ok(!i || x - b.spots[i - 1] >= 220, 'place ' + i); });
    assert.ok(b.cupCols * U.ROWS >= n[0] && b.recCols * 2 >= n[1] && b.petCols * 2 >= n[2] && b.boards * U.PINS >= n[3] && b.r1 <= b.w);
  });
});

test('trophies: each hangs in one place, the one the player chose', function () {
  var W = require('../trophywall.js'), all = ['a.1', 'a.2', 'b.1', 'b.2', 'b.3'], h = W.clean(null);
  var now = function (n, open) { return W.arrange('badges', all, h, n, open !== false); };
  assert.deepStrictEqual(now(3), { down: ['a.1', 'a.2', 'b.1'], up: ['b.2', 'b.3'] });
  assert.deepStrictEqual(now(3, false), { down: ['a.1', 'a.2', 'b.1'], up: [] });
  assert.deepStrictEqual(now(7), { down: all.concat('', ''), up: [] });
  h = W.put(h, 'badges', now(3), 'down', 1, '', true);
  assert.deepStrictEqual([now(3), h.off], [{ down: ['a.1', '', 'b.1'], up: ['b.2', 'b.3'] }, ['a.2']], 'taken down, and nothing takes its place');
  h = W.put(h, 'badges', now(3), 'up', 5, 'a.2', true);
  assert.deepStrictEqual([now(3), h.off], [{ down: ['a.1', '', 'b.1'], up: ['b.2', 'b.3', '', '', '', 'a.2'] }, []], 'and hung up upstairs');
  h = W.put(h, 'badges', now(3), 'down', 0, 'b.1', true);
  assert.deepStrictEqual(now(3).down, ['b.1', '', 'a.1'], 'two on one floor change places');
  var B = { a: ['1', '2'], b: ['1', '2', '3'] }, link = '#x=1' + W.pack(h, B);
  assert.ok(/^#[A-Za-z0-9&=.~%_-]+$/.test(link), link);
  assert.deepStrictEqual(W.unpack(link, B), h);
  var shut = W.put(h, 'badges', now(3, false), 'down', 1, '', false);
  assert.ok(shut.badges[1].indexOf('a.2') < 0 || shut.badges[0].indexOf('a.2') < 0, 'never in two places');
  all.unshift('c.1'); assert.deepStrictEqual(now(3).down, ['b.1', 'c.1', 'a.1'], 'a new one takes the first free place');
  h = W.reset(h, 'badges', all); assert.deepStrictEqual(h, W.clean(null));
  var r = W.clean({ records: [['quilt', '', 'hanoi', 'quilt'], ['<b>']], cups: [['2026-12-21', 'm.2026-12'], ['l.2026-12.1']], off: ['scoops', '2026-12-14', 7] });
  assert.deepStrictEqual(r.records, [['quilt', '', 'hanoi'], []]);
  assert.deepStrictEqual(W.unpack(W.pack(r, {}), {}), W.clean({ records: r.records, cups: [['2026-12-21'], []], off: ['2026-12-14', 'scoops'] }), 'only weekly cups are in a link');
  assert.deepStrictEqual(R.clean({ hung: r }).hung, r);
  // A link with everything there is, all of it moved about, is one the Worker takes (6000 characters).
  var book = require('../badgebook.js'), won = { vb: T.ARCADE.map(function (b) { return b.id; }) }; Object.keys(book).forEach(function (f) { won[f] = book[f].badges.map(function (b) { return b[0]; }); });
  var ids = W.badgeIds(won), full = W.clean({ badges: [ids.slice(0, 48), ids.slice(48)] }), t = W.pack(full, won);
  assert.ok(ids.length < 1290 && t.length < 2700, ids.length + ' badges take ' + t.length); assert.deepStrictEqual(W.unpack(t, won), full);
});

test('titles and portraits: the player places them too', function () {
  var W = require('../trophywall.js'), N = require('../titles.js'), h = W.clean(null), pets = ['2027-01-04', '2026-12-28', '2026-12-21'].map(W.petId), all = Object.keys(N.NAMES).map(W.titleId);
  assert.strictEqual(new Set(all).size, all.length); all.concat(pets).forEach(function (id) { assert.deepStrictEqual(W.clean({ off: [id] }).off, [id]); });
  assert.strictEqual(W.titleId('Cards & dice'), 't.cards-dice');
  var now = function (open) { return W.arrange('pets', pets, h, 0, open); };
  assert.deepStrictEqual([now(true), now(false)], [{ down: [], up: pets }, { down: [], up: [] }], 'upstairs, and nowhere while the stairs are closed');
  h = W.put(h, 'pets', now(false), 'down', 1, pets[2], false);
  assert.deepStrictEqual([now(false).down, now(true)], [['', pets[2]], { down: ['', pets[2]], up: [pets[0], pets[1]] }]);
  h = W.put(h, 'pets', now(true), 'up', 0, '', true); assert.deepStrictEqual([now(true).up, h.off], [['', pets[1]], [pets[0]]]);
  var five = all.slice(0, 5), t = W.arrange('titles', five, h, 4, true); assert.deepStrictEqual(t, { down: five.slice(0, 4), up: [five[4]] });
  h = W.put(h, 'titles', t, 'down', 0, '', true); h = W.put(h, 'cups', { down: ['2026-12-21'], up: [] }, 'down', 0, '', true);
  var link = W.pack(h, {}); assert.ok(/^[A-Za-z0-9&=.~_-]+$/.test(link), link);
  var back = W.unpack(link, {}); assert.deepStrictEqual([back.titles, back.pets, back.off.slice().sort()], [h.titles, h.pets, h.off.slice().sort()], 'a cup and a portrait of the same week are two things');
  assert.deepStrictEqual(W.arrange('titles', five.slice(1), h, 4, true), { down: ['', five[1], five[2], five[3]], up: [five[4]] }, 'a lost title leaves its place');
  assert.deepStrictEqual(W.reset(h, 'pets', pets).off.sort(), ['2026-12-21', five[0]].sort());
  var U = require('../loft.js'), n = { cups: 0, records: 0, pets: 3, badges: 0 }, without = U.plan(n, 700), b = U.plan(Object.assign({ titles: 5 }, n), 700);
  assert.ok(!without.titles && b.titles === without.r1 && b.w > without.w && b.mid === without.mid, 'the wall for titles moves nothing');
});

test('the guest book: ready-made greetings and stamps, and nothing the page does not know', function () {
  var B = require('../guestbook.js'), draw = function (w) { return w === '2026-12-21' ? '<svg viewBox="0 0 128 126"><path/></svg>' : ''; };
  assert.strictEqual(new Set(B.SAYS.map(function (s) { return s[0]; })).size, B.SAYS.length);
  B.SAYS.concat(B.STAMPS.map(function (id) { return [id, 'x']; })).forEach(function (s) { assert.ok(/^[a-z]{2,12}$/.test(s[0]) && s[1], s[0] + ': the mailbox keeps such an id'); });
  B.STAMPS.concat('2026-12-21').forEach(function (id) { assert.ok(/^<svg /.test(B.stamp(id, draw)) && !/undefined|NaN/.test(B.stamp(id, draw)), id); });
  assert.ok(B.says(1).length > B.says(0).length, 'the garden is only praised when it is open');
  var good = { say: 'cozy', stamp: 'heart' }, bad = [null, { say: 'nope', stamp: 'heart' }, { say: 'cozy', stamp: 'constructor' }, { say: '<b>', stamp: 'heart' }, { say: 'cozy', stamp: '2020-01-01' }, {}];
  assert.deepStrictEqual(B.clean([good].concat(bad), draw), [good]);
  assert.deepStrictEqual(B.clean(undefined, draw), []);
  [0, 1, 9].forEach(function (n) { assert.ok(!/undefined|NaN/.test(B.stand(n))); });
});

test('presents: twelve things only a friend can give, and nothing the page does not know', function () {
  var Q = require('../presents.js'), ids = Object.keys(Q.NAMES), all = ids.concat(Q.PAPERS.map(function (a) { return a.id; }), Q.SAYS.map(function (a) { return a[0]; }));
  all.forEach(function (id) { assert.ok(/^[a-z]{2,12}$/.test(id), id + ': the mailbox keeps such an id'); });
  assert.deepStrictEqual(Object.keys(Q.THINGS), ids);
  [Q.PAPERS.map(function (a) { return a.id; }), Q.SAYS.map(function (a) { return a[0]; })].forEach(function (l) { assert.strictEqual(new Set(l).size, l.length); });
  Q.PAPERS.concat({ id: 'nope' }).forEach(function (a) { assert.ok(!/undefined|NaN/.test(Q.parcel(a.id))); });
  ids.forEach(function (id) { assert.ok(!/undefined|NaN/.test(Q.draw(id) + R.thing(id).svg), id); });
  var got = [{ id: 'a', paper: 'stars', open: false }, { id: 'b', paper: 'dots', open: true, thing: 'teddy', say: 'foryou' }, { id: 'c', open: true, thing: 'constructor' }, null];
  var c = Q.clean({ left: 1, need: 3, today: 2, got: got, friends: [{ name: 'Bea', code: 'X', who: 'y', has: [] }, {}] });
  assert.deepStrictEqual([c.got.length, c.friends.length, Q.facts(c.got)], [2, 1, { gift_teddy: 1 }]);
  assert.strictEqual(Q.clean({ error: 'no' }), null, 'an older mailbox');
  var have = R.unlock(R.clean(null), Q.facts(c.got));
  assert.ok(have.indexOf('thing.teddy') >= 0 && have.indexOf('thing.duck') < 0);
  assert.strictEqual(R.unpack(R.pack(R.clean({ spots: ['teddy'] }), [])).room.spots[0], 'teddy', 'friends see it in the cabin');
});

test('inviting friends: what it gives, and nothing the page does not know', function () {
  var I = require('../invites.js'), none = R.clean(null);
  I.ITEMS.forEach(function (i) { assert.ok(!/undefined|NaN/.test(I.draw(i[1]) + R.thing(i[1]).svg) && I.THINGS[i[1]], i[1]); });
  assert.ok(I.THINGS[I.GIFT.id] && I.PRIZES.length === 3);
  var j = { code: 'K7MPQ2WX', need: 3, most: 5, friends: [{ name: 'Bea', days: 3 }, { name: 'Cia', days: 1 }, { name: 'Dan', days: 9 }, null, {}] }, c = I.clean(j);
  assert.deepStrictEqual([c.done, c.friends.length, c.from, I.facts(c)], [2, 3, null, { invited: 2, welcomed: 0 }]);
  assert.strictEqual(I.link(c), 'https://peasant-s-bargain.github.io/arcade/#friend=K7MPQ2WX');
  var won = function (n, from) { return R.unlock(none, I.facts(I.clean({ code: 'K7MPQ2WX', friends: Array(n).fill({ name: 'X', days: 3 }), from: from }))).filter(function (k) { return I.ITEMS.some(function (i) { return k === 'thing.' + i[1]; }); }); };
  assert.deepStrictEqual([0, 1, 2, 3, 5, 9].map(function (n) { return won(n).length; }), [0, 1, 1, 2, 3, 3]);
  assert.deepStrictEqual([won(0, { name: 'Ann', days: 2 }), won(0, { name: 'Ann', days: 3 })], [[], ['thing.welcomebasket']]);
  assert.strictEqual(I.clean({ error: 'no' }), null, 'an older mailbox');
  assert.strictEqual(R.unpack(R.pack(R.clean({ spots: ['friendtree'] }), [])).room.spots[0], 'friendtree', 'friends see it in the cabin');
});

test('the strategy book has a page for every way to get points', function () {
  var S = require('../strategybook.js'), ids = S.PAGES.map(function (p) { return p.id; });
  // Kalle, 27 Dec 2026: a new way to get points always gets a page. The kinds are those the arcade adds up.
  var store = fs.readFileSync(path.join(__dirname, '../../planner/js/store.js'), 'utf8');
  var kinds = /return \{ today: 0, ([^}]+) \}/.exec(store)[1].split(', ').map(function (k) { return k.split(':')[0]; });
  assert.ok(kinds.length >= 6);
  kinds.forEach(function (k) { assert.ok(S.PAGES.some(function (p) { return p.earns === k; }), 'write a page about points from "' + k + '" in shared/strategybook.js'); });
  var cup = /CUP_POINTS = \[([^\]]+)\]/.exec(store)[1].split(', ').map(Number);
  assert.deepStrictEqual(S.PAGES[ids.indexOf('cup')].prizes.map(function (p) { return p[1]; }), cup);
  // Kalle, 27 Dec 2026: the book says clearly what gives nothing.
  ['own', 'party'].forEach(function (id) { assert.strictEqual(S.PAGES[ids.indexOf(id)].prizes[0][1], 0); });
  // Kalle, 28 Dec 2026: 3 points for 10 pieces, and nothing when the picture is not finished.
  assert.deepStrictEqual(S.PAGES[ids.indexOf('veil')].prizes.map(function (p) { return p[1]; }), [3, 0]);
  assert.strictEqual(new Set(ids).size, ids.length);
  S.PAGES.forEach(function (p) { assert.ok(p.title && p.verse && p.lines.length && S.ART[p.id] && !/undefined|NaN/.test(S.art(p.id)), p.id); });
  assert.deepStrictEqual(S.table(S.PAGES[0]), [[5, 5], [20, 20], [100, 32], [1000, 48]]);
  assert.deepStrictEqual([1, 4, 9, 14].map(S.roman), ['I', 'IV', 'IX', 'XIV']);
  assert.ok(!/golden machine|after ?hours|secret arcade/i.test(JSON.stringify(S.PAGES)), 'never tells what is behind the door');
  assert.deepStrictEqual([3, 0, 'x', 1e9].map(function (n) { return R.clean({ tome: n }).tome; }), [3, 0, 0, 0]);
});

test('the page is saved for playing without internet', function () {
  assert.ok(/'room\.html'/.test(fs.readFileSync(path.join(__dirname, '../tools/offline.js'), 'utf8')));
});

console.log(passed + ' tests passed');
