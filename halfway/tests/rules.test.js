/* node halfway/tests/rules.test.js */
var HW = require('../js/rules.js'), TT = HW.TT, assert = require('assert');
var n = 0;
function test(name, fn) { fn(); n++; console.log('ok - ' + name); }

test('each builder can only build on their own side of the fog', function () {
  var lv = HW.canyon('creek'), L = HW.newHalf(lv, 'L');
  assert.ok(HW.addHalf(L, lv, 400, 340, 480, 340, 'twig').ok, 'reaching the fog line is fine');
  var r = HW.addHalf(L, lv, 480, 340, 540, 340, 'twig');
  assert.ok(!r.ok && r.fog, 'crossing the fog is refused');
  var R = HW.newHalf(lv, 'R');
  assert.ok(!R.nodes.some(function (nd) { return nd.x < HW.MID; }), 'right half has no left pins');
});

test('same height on the fog line shakes hands, one step apart tugs, more misses', function () {
  var lv = HW.canyon('steps');
  var L = HW.botHalf(lv, 'L', 340);
  assert.strictEqual(HW.join(lv, L, HW.botHalf(lv, 'R', 340)).meet, 'handshake');
  assert.strictEqual(HW.join(lv, L, HW.botHalf(lv, 'R', 360)).meet, 'tug');
  assert.strictEqual(HW.join(lv, L, HW.botHalf(lv, 'R', 400)).meet, 'miss');
});

test('a missed bridge gets nobody across', function () {
  var lv = HW.canyon('creek');
  var L = HW.newHalf(lv, 'L'), R = HW.newHalf(lv, 'R');
  HW.addHalf(L, lv, 400, 340, 480, 300, 'twig'); HW.addHalf(L, lv, 400, 420, 480, 300, 'needle');
  HW.addHalf(R, lv, 560, 340, 480, 380, 'twig'); HW.addHalf(R, lv, 560, 420, 480, 380, 'needle');
  var res = HW.test(lv, L, R);
  assert.strictEqual(res.meet, 'miss'); assert.strictEqual(res.home, 0); assert.strictEqual(res.stars, 0);
});

test('every canyon can be solved by two of Bo the beaver’s halves', function () {
  HW.CANYONS.forEach(function (lv) {
    var rows = HW.botRows(lv);
    assert.ok(rows.length >= 2, lv.id + ' has rows for Bo');
    rows.forEach(function (y) {
      var L = HW.botHalf(lv, 'L', y), R = HW.botHalf(lv, 'R', y);
      assert.ok(HW.cost(L) <= lv.budget && HW.cost(R) <= lv.budget, lv.id + ' bot within budget');
      var res = HW.test(lv, L, R);
      assert.ok(res.pass && res.meet === 'handshake', lv.id + ' at ' + y + ' passes');
    });
  });
});

test('a half survives the trip through a link', function () {
  var lv = HW.canyon('gorge'), L = HW.botHalf(lv, 'L', 320);
  var hp = HW.parseHalf(HW.halfHash(lv, L, 'mid'));
  assert.strictEqual(hp.level.id, 'gorge'); assert.strictEqual(hp.side, 'L'); assert.strictEqual(hp.shout, 'mid');
  assert.strictEqual(hp.half.beams.length, L.beams.length);
  assert.strictEqual(HW.cost(hp.half), HW.cost(L));
  var R = HW.botHalf(lv, 'R', 320), rp = HW.parseResult(HW.resultHash(lv, L, R, 'mid', ''));
  assert.strictEqual(HW.test(lv, rp.L, rp.R).meet, 'handshake');
  assert.strictEqual(rp.shoutL, 'mid');
  assert.strictEqual(HW.parseHalf('#h=nope.L.x.AAAA'), null);
  assert.strictEqual(HW.parseHalf('#h=creek.L.loud.').shout, '', 'unknown shouts are dropped');
});

test('a link cannot sneak beams across the fog or over budget', function () {
  var lv = HW.canyon('creek');
  // a plank from the left edge (400,340) right across to (560,340): grid 20,17 -> 28,17
  var hp = HW.parseHalf('#h=creek.L.x.tUROcR');
  assert.ok(hp.half.beams.every(function (b) { return hp.half.nodes[b.a].x <= HW.MID && hp.half.nodes[b.b].x <= HW.MID; }));
  assert.ok(HW.cost(hp.half) <= lv.budget);
});

test('the daily canyon is the same for everyone and always solvable', function () {
  for (var s = 1; s < 40; s++) {
    var a = HW.daily(s * 2654435761 >>> 0), b = HW.daily(s * 2654435761 >>> 0);
    assert.strictEqual(a.level.id, b.level.id); assert.strictEqual(a.y, b.y); assert.notStrictEqual(a.botSide, a.you);
    assert.notStrictEqual(a.level.id, 'creek');
    var mine = HW.botHalf(a.level, a.you, a.y);
    var res = a.botSide === 'L' ? HW.test(a.level, a.bot, mine) : HW.test(a.level, mine, a.bot);
    assert.ok(res.pass, 'daily ' + s + ' solvable');
    assert.strictEqual(a.shout, HW.bandOf(a.y));
  }
});

test('grades: a perfect meet under par is three stars', function () {
  var lv = HW.canyon('creek');
  var res = HW.test(lv, HW.botHalf(lv, 'L', 340), HW.botHalf(lv, 'R', 340));
  assert.strictEqual(res.stars, 3);
  var g = HW.grade(lv, { pass: true, home: 4 }, 'tug', 10);
  assert.strictEqual(g.stars, 2);
  assert.strictEqual(HW.grade(lv, { pass: false, home: 1 }, 'miss', 10).stars, 0);
});

test('badges', function () {
  var lv = HW.canyon('goat'), res = HW.test(lv, HW.botHalf(lv, 'L', 340), HW.botHalf(lv, 'R', 340));
  var got = HW.earned(lv, res, { mode: 'link', shouts: 0, streak: 3 });
  ['firstMeet', 'silent', 'goat', 'faraway', 'streak3'].forEach(function (id) { assert.ok(got.indexOf(id) >= 0, id); });
  assert.ok(HW.earned(lv, res, { mode: 'same', shouts: 1, streak: 0 }).indexOf('silent') < 0);
  HW.BADGES.forEach(function (b) { assert.ok(b.icon && b.name && b.text); });
});

test('share text shows stars, the meet and who got across', function () {
  var lv = HW.canyon('creek'), res = HW.test(lv, HW.botHalf(lv, 'L', 340), HW.botHalf(lv, 'R', 360));
  var t = HW.shareText(lv, res, 'https://example.org/halfway/');
  assert.ok(/Little Creek/.test(t) && /🪢/.test(t) && /🧒/.test(t));
});

console.log(n + ' tests passed');
