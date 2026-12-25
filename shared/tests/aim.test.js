/* node shared/tests/aim.test.js */
'use strict';
var assert = require('assert'), Aim = require('../aim.js');
var Golf = require('../../puttitthere/js/rules.js'), Nest = require('../../nothingbutnest/js/rules.js');
var SCREENS = [[320, 460], [375, 553], [390, 664], [390, 844], [430, 932], [844, 390]], passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// Pulls from f in 72 directions until the finger is 5 px from the edge.
function reach(f, w, h, full, slack, only) {
  for (var a = 0; a < 72; a++) {
    var ux = Math.cos(a * Math.PI / 36), uy = Math.sin(a * Math.PI / 36), last = 0;
    if (only && !only(ux, uy)) continue;
    for (var d = 0; d < 1000; d++) {
      var t = { x: f.x + ux * d, y: f.y + uy * d };
      if (t.x < 5 || t.y < 5 || t.x > w - 5 || t.y > h - 5) break;
      var p = Aim.pull(f, t, w, h, full, slack);
      assert.ok(p >= last && p <= 1); last = p;
    }
    assert.ok(last > 0.999, [w, h, Math.round(f.x), Math.round(f.y), a * 5, last].join(' '));
  }
}
test('Putt It There: full power is within reach wherever the ball lies', function () {
  SCREENS.forEach(function (z) {
    var w = z[0], h = z[1], s = Math.min((w - 10) / Golf.W, (h - 80) / Golf.H), x0 = (w - s * Golf.W) / 2, y0 = 62 + (h - 80 - s * Golf.H) / 2;
    [1.2, 4.5, 7.8].forEach(function (x) { [1.2, 6.5, 11.8].forEach(function (y) { reach({ x: x0 + x * s, y: y0 + y * s }, w, h, Math.min(w, h, 460) * 0.42, 6); }); });
  });
});
test('Nothing But Nest: full power is within reach from the chick', function () {
  SCREENS.forEach(function (z) {
    var w = z[0], h = z[1], s = Math.min((w - 16) / Nest.W, (h - 62) / Nest.H), x0 = (w - s * Nest.W) / 2, y0 = h - (Nest.FLOOR + (h > 700 ? 0.75 : 0.5)) * s;
    [1.2, 4.5, 7.8].forEach(function (x) { reach({ x: x0 + x * s, y: y0 + Nest.START_Y * s }, w, h, Math.min(w, h, 460) * 0.46, 8); });
  });
});
test('with room to spare a pull is as strong as it always was', function () {
  for (var d = 12; d < 200; d += 4) assert.ok(Math.abs(Aim.pull({ x: 195, y: 400 }, { x: 195, y: 400 + d }, 390, 844, 164, 6) - Math.min(1, (d - 6) / 164)) < 1e-9);
  assert.strictEqual(Aim.pull({ x: 195, y: 400 }, { x: 195, y: 411 }, 390, 844, 164, 6), 0);
});
console.log(passed + ' passed');
