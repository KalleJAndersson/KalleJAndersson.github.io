/* Short links (shared/mailbox.js): node shared/tests/shortlinks.test.js */
var assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
var SRC = fs.readFileSync(path.join(__dirname, '../mailbox.js'), 'utf8'), SITE = 'https://kallejandersson.github.io', passed = 0;

// The page, as far as the mailbox needs it. answer(url, options): what the mailbox server says, or a throw for no internet.
function page(answer) {
  var asked = [], none = function () {}, node = function () { return { style: {}, setAttribute: none, appendChild: none, addEventListener: none, remove: none }; }, saves = {};
  var loc = { protocol: 'https:', hostname: 'kallejandersson.github.io', origin: SITE, pathname: '/quilt/', search: '', hash: '', href: SITE + '/quilt/' };
  var w = { location: loc, navigator: {}, addEventListener: none, setTimeout: setTimeout, clearTimeout: clearTimeout, setInterval: none, history: { replaceState: none }, matchMedia: function () { return { matches: false }; },
    localStorage: { getItem: function (k) { return k in saves ? saves[k] : null; }, setItem: function (k, v) { saves[k] = String(v); }, removeItem: none, key: none, length: 0 }, sessionStorage: { getItem: function () { return null; }, setItem: none },
    document: { addEventListener: none, removeEventListener: none, createElement: node, getElementById: function () { return null; }, querySelector: function () { return null; }, querySelectorAll: function () { return []; }, head: node(), body: node(), documentElement: node(), readyState: 'complete' },
    fetch: function (url, o) { asked.push([url, o]); return new Promise(function (ok) { ok(answer(url, o || {})); }).then(function (r) { return { ok: !r.error, status: r.error || 200, json: function () { return Promise.resolve(r); } }; }); } };
  w.window = w.self = w;
  vm.runInNewContext(SRC, w);
  return { M: w.Mailbox, asked: asked };
}
function shorten(p, link) { return new Promise(function (ok) { p.M.shorten(link, ok); }); }
var LONG = SITE + '/quilt/#lb=1~quilt~The%20Sleepy%20Player.1234.0&vs=The%20Sleepy%20Player';

async function test(name, fn) { await fn(); passed++; console.log('ok -', name); }
(async function () {
  await test('a long link gets a code, and is only asked for once', async function () {
    var p = page(function () { return { code: 'K7MPQ2WX' }; });
    var got = await Promise.all([shorten(p, LONG), shorten(p, LONG)]);
    assert.deepStrictEqual(got, [SITE + '/quilt/#s=K7MPQ2WX', SITE + '/quilt/#s=K7MPQ2WX']);
    var links = p.asked.filter(function (a) { return /\/link$/.test(a[0]); });
    assert.strictEqual(links.length, 1);
    assert.strictEqual(JSON.parse(links[0][1].body).link, LONG.slice(SITE.length + 1));
    var now = ''; p.M.shorten(LONG, function (l) { now = l; });
    assert.strictEqual(now, got[0], 'known: right away, so a tap can open the share sheet');
  });
  await test('without internet or with an older mailbox the long link is sent', async function () {
    assert.strictEqual(await shorten(page(function () { throw new Error('offline'); }), LONG), LONG);
    assert.strictEqual(await shorten(page(function () { return { error: 404 }; }), LONG), LONG);
    assert.strictEqual(await shorten(page(function () { return { code: '"><b>' }; }), LONG), LONG);
  });
  await test('links that are short, private or not ours stay as they are', async function () {
    var p = page(function () { return { code: 'K7MPQ2WX' }; });
    for (var l of [SITE + '/quilt/', SITE + '/hill.html#hill=ABCDE', SITE + '/quilt/#vp.abcdefghijkl.0.4b616c6c65206b616c6c65', SITE + '/progress.html#code=ABCDEFGHABCDEFGHABCDEFGH', 'https://example.com/#' + 'x'.repeat(90)]) assert.strictEqual(await shorten(p, l), l);
    assert.ok(!p.asked.some(function (a) { return /\/link/.test(a[0]); }));
  });
  await test('a pasted message with a short link leads to the long one', async function () {
    var p = page(function (url) { return /code=K7MPQ2WX$/.test(url) ? { link: 'quilt/#lb=1' } : { error: 404 }; });
    assert.strictEqual(await p.M.longLink('Beat me: ' + SITE + '/quilt/#s=K7MPQ2WX haha'), 'quilt/#lb=1');
    assert.strictEqual(p.M.longLink(LONG), null);
  });
  await test('everything that makes a long link shortens it', function () {
    var read = function (f) { return fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'); };
    ['shared/winshare.js', 'shared/playkit.js', 'shared/leaderboard.js', 'loshu/js/ui.js'].forEach(function (f) { assert.ok(/\.shorten\(/.test(read(f)), f); });
    ['cabin.html', 'trophies.html'].forEach(function (f) { assert.ok(/\.opening\) return;/.test(read(f)), f + ' waits for the long link'); });
  });
  console.log(passed + ' tests passed');
  process.exit(0);
})().catch(function (e) { console.error(e); process.exit(1); });
