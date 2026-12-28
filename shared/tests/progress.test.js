// Run with: node shared/tests/progress.test.js
var assert = require('assert'), fs = require('fs'), path = require('path');
var P = require('../progress.js'), site = path.join(__dirname, '..', '..');
var passed = 0;
function test(name, fn) { return Promise.resolve().then(fn).then(function () { passed++; console.log('ok -', name); }); }
function store(o) {
  var m = new Map(Object.entries(o));
  return { get length() { return m.size; }, key: function (i) { return Array.from(m.keys())[i]; }, getItem: function (k) { return m.has(k) ? m.get(k) : null; },
    setItem: function (k, v) { m.set(k, String(v)); }, removeItem: function (k) { m.delete(k); }, all: function () { return Object.fromEntries(m); } };
}
// Folders and pages that are not games: their saves stay on the phone.
var NOT_GAMES = ['_template', 'calendar2026', 'genarp', 'icons', 'images', 'jackattack', 'js', 'moose', 'planner', 'rfast', 'shared', 'static', 'tabata', 'toastmaster', 'node_modules'];
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).reduce(function (out, f) {
    if (f.isDirectory()) return /^(tests|tools|vendor|lib)$/.test(f.name) ? out : out.concat(files(path.join(dir, f.name)));
    return /\.(js|html)$/.test(f.name) && !/peerjs/.test(f.name) ? out.concat(path.join(dir, f.name)) : out;
  }, []);
}

(async function () {
  await test('every game folder is known, and every save key found in the games moves along', function () {
    var games = fs.readdirSync(site, { withFileTypes: true }).filter(function (d) { return d.isDirectory() && d.name[0] !== '.' && NOT_GAMES.indexOf(d.name) < 0; }).map(function (d) { return d.name; });
    var n = 0;
    games.forEach(function (g) {
      if (fs.existsSync(path.join(site, g, 'index.html'))) assert.ok(P.GAMES.indexOf(g) >= 0, g + ' is missing in GAMES in shared/progress.js');
      files(path.join(site, g)).forEach(function (f) {
        var text = fs.readFileSync(f, 'utf8'), m;
        var find = /(?:localStorage\.(?:get|set)Item\(\s*|\b(?:SAVE|BEST|STORE|(?:[A-Z]+_)*KEY)\s*=\s*|(?:Nook\.mount|GameGuide\.create)\(\{\s*key:\s*)'([^']+)'/g;
        while ((m = find.exec(text))) {
          if (g === 'peekparty' && /^(prepared|kv)$/.test(m[1])) continue; // names in its photo store
          assert.ok(P.ours(m[1]), m[1] + ' (' + path.relative(site, f) + ') is not known: add its start to OTHER in shared/progress.js');
          n++;
        }
      });
    });
    var board = fs.readFileSync(path.join(site, 'shared/leaderboard.js'), 'utf8'), m2, find2 = /\b(?:J|N|stars|own)\('([^']+)'[,)]/g;
    while ((m2 = find2.exec(board))) { assert.ok(P.ours(m2[1]), m2[1] + ' (leaderboard.js) is not known'); n++; }
    assert.ok(n > 100, 'found the keys');
  });

  await test('tokens and other pages never leave the phone, nor come in', async function () {
    var secret = { 'planner.token': 't', 'tm-github-v1': 't', 'genarp-github-v1': 't', 'p290settings': 'x', 'tabata-favs': 'x', 'planner.config': 'x', 'smart.token': 'x', 'jackattack-save-v1': 'x' };
    assert.deepStrictEqual(P.gather(store(Object.assign({ 'cc.best': '5' }, secret))), { 'cc.best': '5' });
    var s = store({});
    P.restore(s, Object.assign({ 'cc.best': '5' }, secret));
    assert.deepStrictEqual(s.all(), { 'cc.best': '5' });
    assert.deepStrictEqual(await P.unpack(await P.pack(Object.assign({ 'cc.best': '5' }, secret))), { 'cc.best': '5' });
  });

  await test('packing and unpacking gives the same back, also without gzip', async function () {
    var data = { 'lb.name': 'Åsa 🎉', 'burrow-v1': JSON.stringify({ a: 'x'.repeat(200000) }), 'mb.last.burrow': '5', 'mb.seen.burrow': '1', 'mb.last.hanoi': '6' };
    var p = await P.pack(data);
    assert.ok(p.z === 'gzip' && p.data.length < 5000 && /^[A-Za-z0-9+/]+=*$/.test(p.data));
    assert.deepStrictEqual(await P.unpack(p), data);
    assert.deepStrictEqual(await P.unpack({ z: '', data: Buffer.from(JSON.stringify(data)).toString('base64') }), data);
    assert.strictEqual(P.games(data), 2);
  });

  await test('another player does not get the games of the one before, who gets them back', function () {
    var a = { 'mb.cid': 'player000a', 'lb.name': 'Ann', 'cc.best': '5', 'burrow-v1': 'annas', 'lb.sent.burrow': 'x', 'planner.token': 't' };
    var s = store(a), b = { 'mb.cid': 'player000b', 'lb.name': 'Bo', 'cc.best': '9' };
    P.restore(s, b);
    assert.deepStrictEqual(P.gather(s), b, 'nothing of Ann is left in the games');
    assert.strictEqual(s.getItem('planner.token'), 't');
    s.setItem('jj.best', '3');
    P.restore(s, { 'mb.cid': 'player000a', 'lb.name': 'Ann', 'cc.best': '6' });
    assert.deepStrictEqual(P.gather(s), { 'mb.cid': 'player000a', 'lb.name': 'Ann', 'cc.best': '6', 'burrow-v1': 'annas', 'lb.sent.burrow': 'x' });
    assert.strictEqual(s.getItem('vb.aside.player000a'), null);
    assert.deepStrictEqual(JSON.parse(s.getItem('vb.aside.player000b')), { 'jj.best': '3' });
    ['The Sleepy Player', 'Bo'].forEach(function (name) {
      var same = store(Object.assign({}, a, { 'lb.name': name }));
      P.restore(same, b);
      assert.strictEqual(same.getItem('burrow-v1'), 'annas', 'the same person on a second device keeps what was played there');
    });
  });

  await test('a phone without room is left as it was', function () {
    var s = store({ 'cc.best': '1', 'planner.token': 't' }), set = s.setItem, n = 0;
    s.setItem = function (k, v) { if (++n === 3) throw new Error('full'); set(k, v); };
    assert.throws(function () { P.restore(s, { 'cc.best': '9', 'mj.save': 'a', 'mh.progress': 'b' }); }, /full/);
    assert.deepStrictEqual(s.all(), { 'cc.best': '1', 'planner.token': 't' });
  });
  console.log(passed + ' tests passed');
})().catch(function (e) { console.error(e); process.exit(1); });
