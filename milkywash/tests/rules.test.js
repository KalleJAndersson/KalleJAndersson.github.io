/* node milkywash/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function sky() { var g = R.newGame(1, 400, 700); g.wave = 1; g.next = null; g.ship.safe = 0; g.gun = 1e9; R.bundle(g, true, 5, 5, 0, [0, 0, 1, 1]).vx = g.bundles[0].vy = 0; g.ship.x = g.w / 2; g.ship.y = g.h / 2; return g; }
function run(g, secs, stop) { for (var i = 0; i < secs / R.STEP && !g.over && !(stop && stop()); i++) R.step(g, R.STEP); }
function give(g, k) { R.take(g, { kind: k, x: 0, y: 0 }); }

test('two of a kind make a pair and raise the multiplier', function () { var g = sky(); give(g, 2); assert.deepStrictEqual(g.line, [2]); assert.strictEqual(g.score, 0); give(g, 2); assert.strictEqual(g.score, 50); assert.strictEqual(g.mult, 2); assert.strictEqual(g.line.length, 0); give(g, 4); give(g, 4); assert.strictEqual(g.score, 150); });
test('a fourth odd sock snaps the line, halves the multiplier, and all four fly away', function () { var g = sky(); g.mult = 9; [0, 1, 2, 3].forEach(function (k) { give(g, k); }); assert.strictEqual(g.line.length, 0); assert.strictEqual(g.mult, 4); assert.strictEqual(g.socks.length, 4); });
test('a pair still fits when the line is full', function () { var g = sky(); [0, 1, 2, 1].forEach(function (k) { give(g, k); }); assert.deepStrictEqual(g.line, [0, 2]); assert.strictEqual(g.pairs, 1); });
test('a big bundle becomes two small ones, a small one two socks', function () { var g = sky(), b = g.bundles[0]; b.x = g.ship.x; b.y = g.ship.y - 120; g.ship.a = 0; g.gun = 0; run(g, 4, function () { return g.bundles.indexOf(b) < 0; }); assert.strictEqual(g.bundles.length, 2); assert.strictEqual(g.bundles[0].socks.length, 2); assert.strictEqual(g.score, 20); });
test('every sock in a load has a friend', function () { for (var s = 1; s < 30; s++) { var g = R.newGame(s); for (var n = 0; n < 9; n++) { g.bundles = []; g.next = 0; R.step(g, R.STEP); if (g.next !== null) R.step(g, R.STEP); var c = {}; g.bundles.forEach(function (b) { assert.strictEqual(b.socks.length, 4); b.socks.forEach(function (k) { c[k] = (c[k] || 0) + 1; }); }); Object.keys(c).forEach(function (k) { assert.strictEqual(c[k] % 2, 0); }); } } });
test('a bump costs a heart, and then nothing hurts for a moment', function () { var g = sky(), b = g.bundles[0]; b.x = g.ship.x; b.y = g.ship.y; run(g, 1.5); assert.strictEqual(g.hearts, 2); assert.ok(g.ship.safe > 0); });
test('a load never starts on top of the ship', function () { for (var s = 1; s < 60; s++) { var g = R.newGame(s, s % 2 ? 390 : 1280, 700); run(g, 3, function () { return g.wave; }); g.bundles.forEach(function (b) { assert.ok(R.gap(g, b, g.ship).d > 75, 'too near'); }); } });
test('a sock that floats away takes one off the multiplier', function () { var g = sky(); g.mult = 5; R.sock(g, 1, 20, g.h / 2, 0, 0); run(g, R.LIFE + 1, function () { return !g.socks.length; }); assert.strictEqual(g.mult, 4); });
test('the world is as big on a phone as on a computer', function () { var a = R.newGame(1, 390, 664), b = R.newGame(1, 1920, 1080); assert.ok(Math.abs(a.w * a.h - b.w * b.h) < 1); });
test('the same seed brings the same laundry', function () { var a = round(4, 0.7, true, 60), b = round(4, 0.7, true, 60); assert.strictEqual(a.score, b.score); });
test('rounds end, and sorting the socks pays', function () { function mid(sharp, tidy) { return [1, 2, 3, 4, 5, 6, 7].map(function (s) { return round(s, sharp, tidy, 1500); }).map(function (g) { assert.ok(g.over); return g.score; }).sort(function (a, b) { return a - b; })[3]; } var low = mid(0.1, false), high = mid(0.8, true); assert.ok(high > low * 2, low + ' ' + high); });
console.log(passed + ' tests passed');
