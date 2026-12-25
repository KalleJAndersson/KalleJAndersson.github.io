// node tests/rules.test.js
var assert = require('assert');
var LB = require('../js/rules.js'), Bot = require('../js/bot.js');

function lvOf(map, who, days, sun) { return LB.parse({ name: 't', who: who || 'bug', days: days || 20, sun: sun || 1, map: map }); }

// growing straight across and rings with age
(function () {
  var lv = lvOf(['>...']), st = LB.start(lv);
  LB.grow(st); LB.grow(st); LB.grow(st);
  assert.ok(st.cells['3,0'].anchored, 'reaches far column and anchors');
  assert.strictEqual(LB.rings(st, st.cells['3,0']), 1);
  assert.strictEqual(LB.rings(st, st.cells['0,0']), 2, 'seed is 3 days old: 2 rings');
  var p = LB.bestPath(st, 1);
  assert.deepStrictEqual(p.path, ['0,0', '1,0', '2,0', '3,0']);
  assert.strictEqual(p.rings, 1);
})();

// rocks block, steering goes round
(function () {
  var lv = lvOf(['>#..', '....']), st = LB.start(lv);
  assert.strictEqual(LB.look(st, st.cells['0,0']).what, 'blocked');
  assert.ok(!LB.canSteer(st, st.cells['0,0'], 0), 'cannot point at a rock');
  assert.ok(LB.steer(st, '0,0', 1), 'south-east is free');
  LB.grow(st);
  assert.ok(st.cells['1,1']);
})();

// wild shoots sprout and eat the sun first
(function () {
  var lv = lvOf(['........', '>.......', '........']), st = LB.start(lv);
  LB.grow(st); LB.grow(st); LB.grow(st);   // cell depth 1 born day 1 is 2 days old on day 3
  var wild = LB.tips(st).filter(function (t) { return t.wild; });
  assert.strictEqual(wild.length, 1, 'one shoot');
  assert.strictEqual(LB.tips(st)[0].wild, true, 'shoot is served first');
  var mainX = Math.max.apply(null, Object.keys(st.cells).map(function (k) { return st.cells[k].wild ? 0 : st.cells[k].x; }));
  LB.grow(st);
  var mainX2 = Math.max.apply(null, Object.keys(st.cells).map(function (k) { return st.cells[k].wild ? 0 : st.cells[k].x; }));
  assert.strictEqual(mainX2, mainX, 'main stem starved by the shoot');
  var w = LB.tips(st).filter(function (t) { return t.wild; })[0];
  // snip the whole shoot from its first cell
  var root = w; while (st.cells[root.parent].wild) root = st.cells[root.parent];
  LB.snip(st, LB.k(root.x, root.y));
  assert.strictEqual(LB.tips(st).filter(function (t) { return t.wild; }).length, 0);
  LB.grow(st);
  assert.ok(st.cells[LB.k(mainX + 1, 1)], 'main stem grows again');
})();

// snipping a stem makes its parent a bud again; seeds can't be snipped
(function () {
  var lv = lvOf(['>.....']), st = LB.start(lv);
  LB.grow(st); LB.grow(st);
  assert.strictEqual(LB.snip(st, '0,0'), 0);
  assert.strictEqual(LB.snip(st, '1,0'), 2);
  assert.ok(st.cells['0,0'].tip);
})();

// dew gives every grown cell a ring
(function () {
  var lv = lvOf(['>.o...']), st = LB.start(lv);
  LB.grow(st);
  assert.strictEqual(LB.rings(st, st.cells['1,0']), 1);
  LB.grow(st);
  assert.ok(st.drunk['2,0']);
  assert.strictEqual(LB.rings(st, st.cells['1,0']), 2, 'old cell got a dew ring');
  assert.strictEqual(LB.rings(st, st.cells['2,0']), 1, 'the new cell did not');
})();

// two plants graft in the middle
(function () {
  var lv = lvOf(['>....<'], 'bug', 20, 2), st = LB.start(lv);
  LB.grow(st); LB.grow(st);
  assert.ok(!LB.bestPath(st, 1));
  LB.grow(st);
  var p = LB.bestPath(st, 1);
  assert.ok(p, 'grafted across');
  assert.strictEqual(p.path[0], '0,0');
  assert.strictEqual(p.path[p.path.length - 1], '5,0');
})();

// crossing: too thin fails, strong enough scores, stars
(function () {
  var lv = lvOf(['>..'], 'hog', 10), st = LB.start(lv);
  LB.grow(st); LB.grow(st);
  var r = LB.cross(LB.clone(st));
  assert.ok(!r.ok && r.snap, 'hedgehog needs 2 rings');
  LB.grow(st); LB.grow(st);
  r = LB.cross(st);
  assert.ok(r.ok);
  assert.strictEqual(r.stars, 2, 'crossed + early, not sturdy');
  assert.strictEqual(r.score, LB.score(r));
  assert.ok(st.over && LB.grow(st).length === 0, 'nothing grows after crossing');
})();

// every level can be crossed by the bot, with 3 stars possible
LB.LEVELS.forEach(function (def, i) {
  var r = Bot.best(LB.parse(def));
  assert.ok(r && r.ok, 'level ' + (i + 1) + ' crossable');
  assert.ok(def.map.every(function (row) { return row.length === def.map[0].length; }), 'level ' + (i + 1) + ' rows');
  assert.ok(LB.TRAVELLERS[def.who], 'level ' + (i + 1) + ' traveller');
  var sturdy = Bot.play(LB.parse(def), { sturdy: 1 });
  assert.strictEqual(sturdy.stars, 3, 'level ' + (i + 1) + ' three stars reachable');
});

// dailies are seeded and crossable
(function () {
  var solve = function (l) { return Bot.best(l, true); };
  var a = LB.dailyLevel(12345, solve), b = LB.dailyLevel(12345, solve);
  assert.deepStrictEqual(a.def.map, b.def.map, 'same seed, same ravine');
  for (var s = 1; s < 25; s++) {
    var lv = LB.dailyLevel(s * 104729, solve);
    assert.ok(Bot.best(lv), 'daily ' + s + ' crossable');
  }
})();

// badges and share text
(function () {
  var stats = { crossings: 1, threeStar: 0, snips: 0, dew: 0, bears: 0, bestEarly: 0, dailies: 0, bestStreak: 0, elder: 0, levelsDone: 1 };
  assert.deepStrictEqual(LB.newBadges(stats, {}).map(function (b) { return b.id; }), ['first']);
  assert.deepStrictEqual(LB.newBadges(stats, { first: 1 }), []);
  var t = LB.shareText('Daily 19 Dec', { ok: true, emoji: '🦊', day: 7, early: 2, rings: 3, stars: 3, score: 900 }, 4, 'x.io');
  assert.ok(/🦊 crossed on day 7/.test(t) && /🔥4/.test(t) && /🟫🟫🟫⬜/.test(t));
  assert.strictEqual(LB.elderPerks(7).length, 3);
})();

console.log('living bridge rules: all tests passed');
