// Run with: node shared/tests/offline.test.js
var assert = require('assert'), fs = require('fs'), path = require('path');
var O = require('../offline.js'), build = require('../tools/offline.js').build;
var site = path.join(__dirname, '..', '..'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
var list = { shared: { v: 's1', kb: 5, files: ['shared/a.js'] }, games: { one: { v: 'a', kb: 10, files: ['one/'] }, two: { v: 'b', kb: 20, files: ['two/'] } } };
var ids = function (have, folders) { return O.missing(list, have, folders).map(function (j) { return j.id; }); };

test('only what is new or changed is fetched, the shared files first', function () {
  assert.deepStrictEqual(ids(null, ['one']), ['', 'one']);
  assert.deepStrictEqual(ids({ shared: 's1', games: { one: 'a' } }, ['one', 'two']), ['two']);
  assert.deepStrictEqual(ids({ shared: 's1', games: { one: 'old' } }, ['one']), ['one'], 'a changed game again');
  assert.deepStrictEqual(ids({ shared: 's1', games: {} }, ['gone']), [], 'a game that is not listed');
  assert.strictEqual(O.size(O.missing(list, null, ['one', 'two'])), 35);
});
var now = build();
test('every local file a game page asks for is in its list', function () {
  assert.ok(Object.keys(now.games).length > 60);
  Object.keys(now.games).forEach(function (g) {
    var have = now.games[g].files.concat(now.shared.files), html = fs.readFileSync(path.join(site, g, 'index.html'), 'utf8');
    assert.ok(have.indexOf(g + '/') >= 0, g + ' has no page');
    (html.match(/<(?:script|link)[^>]+(?:src|href)="[^"]+\.(?:js|css|woff2)[^"]*"/g) || []).forEach(function (tag) {
      var url = /(?:src|href)="([^"?#]+)/.exec(tag)[1];
      assert.ok(!/^(https?:)?\/\//.test(url), g + ' needs another site: ' + url);
      var file = url[0] === '/' ? url.slice(1) : path.posix.normalize(g + '/' + url);
      assert.ok(have.indexOf(file) >= 0, g + ' needs ' + file);
    });
  });
});
test('a changed file gives the game a new version, and games for several phones are left out', function () {
  assert.ok(!now.games['find-dermot-2'] && !now.games['udda-ut']);
  assert.ok(now.games.catchjack.unlisted && !now.games.quilt.unlisted, 'out of the arcade, still playable by link');
  assert.ok(/^[0-9a-f]{10}$/.test(now.shared.v));
});
test('the page and sw.js use the same cache', function () {
  var name = /CACHE = '([^']+)'/;
  assert.strictEqual(name.exec(fs.readFileSync(path.join(site, 'sw.js'), 'utf8'))[1], name.exec(fs.readFileSync(path.join(__dirname, '..', 'offline.js'), 'utf8'))[1]);
});
console.log(passed + ' passed');
