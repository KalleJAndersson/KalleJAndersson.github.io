// Run with: node shared/tests/showme.test.js
var assert = require('assert'), fs = require('fs'), path = require('path'), S = require('../showme.js'), P = require('../progress.js');
var site = path.join(__dirname, '..', '..'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(film, dt) { var p = S.player(film), t = 0; while (!p.over() && t < 60) { p.tick(dt); t += dt; } return t; }

test('a film waits for numbers and for functions, at any frame rate', function () {
  [1 / 120, 1 / 60, 1 / 30, 0.05].forEach(function (dt) {
    var log = [], n = 0;
    var t = run((function* () { log.push('a'); yield 0.5; log.push('b'); yield function (d) { n += d; return n >= 0.3; }; log.push('c'); yield 0.2; })(), dt);
    assert.deepStrictEqual(log, ['a', 'b', 'c']); assert.ok(Math.abs(t - 1) < 0.16, 'took ' + t);
  });
});
test('a film without any waiting ends', function () { assert.ok(run((function* () { /* nothing */ })(), 0.02) < 0.1); });
test('every game with a film loads showme.js first, and its key moves with the player to a new phone', function () {
  var n = 0;
  fs.readdirSync(site).forEach(function (g) {
    var js = path.join(site, g, 'js', 'game.js'), m; if (!fs.existsSync(js)) return;
    m = /ShowMe\.first\(\{\s*key: '([^']+)'/.exec(fs.readFileSync(js, 'utf8')); if (!m) return; n++;
    var html = fs.readFileSync(path.join(site, g, 'index.html'), 'utf8'), a = html.indexOf('shared/showme.js'), b = html.indexOf('"js/game.js"');
    assert.ok(a > 0 && a < b, g + ' loads showme.js before game.js');
    var store = { length: 1, key: function () { return m[1]; }, getItem: function () { return '1'; } };
    assert.deepStrictEqual(Object.keys(P.gather(store)), [m[1]], g + ': ' + m[1]);
  });
  assert.ok(n >= 6, n + ' games');
});
console.log(passed + ' passed');
