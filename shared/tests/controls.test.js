/* node shared/tests/controls.test.js */
'use strict';
var C = require('../controls.js'), assert = require('assert'), fs = require('fs'), path = require('path');
var a = { x: 100, y: 100 }, r = { x: 200, y: 100 }, d = { x: 100, y: 200 }, far = { x: 400, y: 100 };
assert.equal(C.next(a, [a, r, d, far], 1, 0), r); assert.equal(C.next(a, [a, r, d, far], 0, 1), d); assert.equal(C.next(a, [a, r, d], -1, 0), null);
assert.deepEqual(C.stick(0.1, 0.1), { x: 0, y: 0 }); assert.ok(C.stick(1, 0).x > 0.99); assert.ok(C.stick(0.4, 0).x < 0.2);
['▶ Play', 'Play again', 'Next level', 'Starta'].forEach(function (t) { assert.ok(C.GO.test(t), t); });
['Playlist? no', 'Share', 'Hint'].slice(1).forEach(function (t) { assert.ok(!C.GO.test(t), t); });
assert.ok(C.BACK.test('Pause')); assert.ok(!C.BACK.test('Backpack'));
var base = path.join(__dirname, '../..'), n = 0;
fs.readdirSync(base).forEach(function (g) {
  var f = path.join(base, g, 'index.html'); if (g === 'planner' || !fs.existsSync(f)) return;
  var h = fs.readFileSync(f, 'utf8'), at = h.indexOf('shared/bigscreen.js'); if (at < 0) return;
  assert.ok(h.indexOf('shared/controls.js') > at, g + ' loads controls.js after bigscreen.js'); n++;
});
console.log('controls: ok, ' + n + ' pages');
