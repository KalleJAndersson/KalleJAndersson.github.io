/* node shared/tests/fairplay.test.js */
'use strict';
var F = require('../fairplay.js'), assert = require('assert'), fs = require('fs'), path = require('path');
assert.equal(F.fade(3, 7), 1); assert.equal(F.fade(7, 7), 1); assert.equal(F.fade(9, 7), 0); assert.equal(F.fade(8, 7, 2), 0.5);
assert.equal(F.pace(1), 1); assert.equal(F.pace(0), 0.6); assert.ok(F.pace(0.3) < F.pace(0.6));
[1 / 144, 1 / 120, 1 / 60, 1 / 30, 1 / 20].forEach(function (dt) {
  var sum = 0, n = 0; F.even(dt, function (p) { sum += p; n++; assert.ok(p < 1 / 119); });
  assert.ok(Math.abs(sum - dt) < 1e-12); assert.equal(n, Math.max(1, Math.round(dt * 120)));
});

// The games with physics of their own must come to the same place on a 60 and a 144 Hz screen.
var base = path.join(__dirname, '../..');
function far(hz, make, step, secs) { var s = make(), i; for (i = 0; i < Math.round(secs * hz); i++) F.even(1 / hz, function (p) { step(s, p); }); return s; }
var C = require(path.join(base, 'catchjack/js/rules.js'));
var a = far(60, function () { return C.newRun(3); }, C.tick, 12).z, b = far(144, function () { return C.newRun(3); }, C.tick, 12).z;
assert.ok(Math.abs(a - b) / a < 0.01, 'catchjack ' + a + ' / ' + b);

// Every page that uses it also loads it, before its own code.
var n = 0;
fs.readdirSync(base).forEach(function (d) {
  var js = path.join(base, d, 'js'), page = path.join(base, d, 'index.html'); if (!fs.existsSync(js) || !fs.existsSync(page)) return;
  if (!fs.readdirSync(js).some(function (f) { return /\.js$/.test(f) && /FairPlay\./.test(fs.readFileSync(path.join(js, f), 'utf8')); })) return;
  var h = fs.readFileSync(page, 'utf8'), at = h.indexOf('shared/fairplay.js'); n++;
  assert.ok(at > 0 && at < h.indexOf('js/game.js') || at < h.indexOf('js/main.js') && at > 0, d + ' does not load fairplay.js');
});
console.log('fairplay: ok, ' + n + ' games');
