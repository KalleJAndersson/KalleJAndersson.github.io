// Run with: node shared/tests/settings.test.js
var assert = require('assert'), fs = require('fs'), path = require('path');
var V = require('../settings.js'), site = path.join(__dirname, '..', '..');
function test(name, fn) { fn(); console.log('ok -', name); }

test('whatever was saved comes back whole', function () {
  assert.deepStrictEqual(V.clean(null), { sound: true, buzz: true, calm: false, text: false, look: undefined, evening: undefined, at: 0 });
  assert.strictEqual(V.clean({ look: 'nope', at: -3 }).look, undefined);
  assert.deepStrictEqual(V.cleanFavs({ ids: ['a', 'a', '<b>', 'c'], at: 5 }), { ids: ['a', 'c'], at: 5 });
});
test('the settings survive the trip in a link', function () {
  var s = V.clean({ sound: false, calm: true, look: 'winter', evening: false, at: 1798286400866 }), t = V.untail('#vp.vabc12345.0.4b616c6c65' + V.tail(s));
  assert.strictEqual(t.hash, '#vp.vabc12345.0.4b616c6c65');
  assert.deepStrictEqual(t.settings, s);
  assert.deepStrictEqual(V.untail('#vp.vabc12345.0.4b' + V.tail(V.clean({ at: 9 }))).settings, V.clean({ at: 9 }));
  var big = V.clean({ text: true, look: 'dark', at: 1798286400866 });
  assert.deepStrictEqual(V.untail('#vp.vabc12345.0.4b' + V.tail(big)), { hash: '#vp.vabc12345.0.4b', settings: big });
  assert.strictEqual(V.tail(V.clean({})), '');
  assert.strictEqual(V.untail('#vp.vabc12345.0.4b616c6c65'), null);
  assert.strictEqual(V.untail('#lb=quilt'), null);
});
test('dark is the look until another one is chosen', function () {
  assert.strictEqual(V.lookNow(V.clean({}), 12), 'dark');
  assert.strictEqual(V.lookNow(V.clean({ sound: false, at: 5 }), 12), 'dark');
  assert.strictEqual(V.lookNow(V.clean({ look: 'light' }), 12), 'light');
  assert.strictEqual(V.lookNow(V.clean({ look: 'light' }), 21), 'light');
  assert.strictEqual(V.lookNow(V.clean({ look: 'sea', evening: true }), 21), 'sea');
  assert.strictEqual(V.lookNow(V.clean({ evening: false }), 21), 'light'); // said no to dark before it was the default
});
test('light turns dark in the evening only when asked to', function () {
  var s = V.clean({ evening: true });
  assert.strictEqual(V.lookNow(V.clean(V.pick(V.clean({}), 'light', 12)), 21), 'light');
  assert.strictEqual(V.lookNow(V.clean(V.pick(s, 'light', 21)), 21), 'light'); // picked now, so shown now
  assert.strictEqual(V.lookNow(V.clean(V.pick(s, 'light', 12)), 21), 'dark');
  assert.strictEqual(V.lookNow(V.clean(V.pick(s, 'light', 12)), 6), 'dark');
  // An earned look that is locked again goes back to dark.
  assert.strictEqual(V.lookNow(V.clean(Object.assign(V.pick(V.clean({}), 'sea', 12), { look: undefined })), 12), 'dark');
});
test('bigger text: small sizes grow, headings hardly', function () {
  assert.strictEqual(V.bigger('14px'), 'max(14px,min(14px*1.25,14px*.75 + 8px))');
  assert.strictEqual(V.bigger('clamp(1rem, 4vw, 2rem)'), 'max(clamp(1rem, 4vw, 2rem),min(clamp(1rem, 4vw, 2rem)*1.25,clamp(1rem, 4vw, 2rem)*.75 + 8px))');
  assert.strictEqual(V.bigger('calc(1rem + 2px)'), 'max((1rem + 2px),min((1rem + 2px)*1.25,(1rem + 2px)*.75 + 8px))');
  ['.9em', '100%', 'inherit', 'large', '0', 'calc(1em + 2px)'].forEach(function (s) { assert.strictEqual(V.bigger(s), '', s); }); // follow their parent
  assert.ok(/^max/.test(V.bigger('2em')));
});
test('the arcade has the same file', function () {
  assert.strictEqual(fs.readFileSync(path.join(site, 'planner/js/settings.js'), 'utf8'), fs.readFileSync(path.join(site, 'shared/settings.js'), 'utf8'));
});
test('every game loads it before its other scripts', function () {
  var n = 0;
  fs.readdirSync(site, { withFileTypes: true }).forEach(function (d) {
    if (!d.isDirectory() || d.name[0] === '.') return;
    ['index.html', 'party.html'].forEach(function (f) {
      var p = path.join(site, d.name, f);
      if (!fs.existsSync(p)) return;
      var html = fs.readFileSync(p, 'utf8');
      if (!/shared\/mailbox\.js/.test(html) && f === 'index.html') return;
      var first = (/<script[^>]*src="([^"]+)"/.exec(html) || [])[1];
      assert.strictEqual(first, '../shared/settings.js', d.name + '/' + f + ' must load ../shared/settings.js first in <head>');
      n++;
    });
  });
  assert.ok(n > 80);
});
