/* node pizzalanded/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function sky() { var g = R.newGame(3), p = g.pads[0]; g.state = 'fly'; g.ship.on = null; g.next = 99; g.balloons = []; g.gulls = []; g.gifts = []; p.bob = p.drift = 0; p.vx = p.vy = 0; g.ship.x = p.x; g.ship.y = p.y - 90; return g; }
function run(g, secs, stop) { for (var i = 0; i < secs / R.STEP && !g.over && !(stop && stop()); i++) R.step(g, R.STEP); }
function landing(g, speed) { var s = g.ship, p = g.pads[0], e; for (var i = 0; i < 900 && !e; i++) { s.vy = speed; s.vx = 0; s.a = 0; R.step(g, R.STEP); g.events.forEach(function (q) { if (q.type === 'landed' || q.type === 'oops') e = q; }); g.events = []; } return e; }

test('a soft landing with every topping raises the multiplier', function () { var g = sky(), e = landing(g, 20); assert.strictEqual(e.type, 'landed'); assert(e.soft); assert.strictEqual(e.tops, R.TOPS); assert.strictEqual(g.mult, 2); assert(g.score > 0); });
test('a harder landing loses toppings and pays less', function () { var a = landing(sky(), 20), b = landing(sky(), 150); assert.strictEqual(b.type, 'landed'); assert(!b.soft); assert(b.tops < R.TOPS); assert(b.points < a.points); });
test('much too hard costs a pizza', function () { var g = sky(), h = g.hearts, e = landing(g, 400); assert.strictEqual(e.type, 'oops'); assert.strictEqual(g.hearts, h - 1); });
test('tilting for long lets toppings slide off, a short tilt does not', function () { var g = sky(); g.ship.y -= 200; g.right = true; run(g, 0.35); g.right = false; run(g, 0.4); assert.strictEqual(g.tops.length, R.TOPS); g = sky(); g.ship.y = -900; g.pads[0].x += 3000; g.right = true; for (var i = 0; i < 260; i++) { g.ship.vx = 0; g.ship.vy = 0; R.step(g, R.STEP); } assert(g.tops.length < R.TOPS); });
test('the pizza stays hot until the first lift, then it cools', function () { var g = R.newGame(3); run(g, 5); assert.strictEqual(g.heat, 1); g.left = g.right = true; run(g, 1); assert(g.heat < 1 && g.heat > 0.8); });
test('a cold pizza costs a heart and a new one comes', function () { var g = sky(); g.ship.y = -900; g.heat = 0.001; run(g, 0.2); assert.strictEqual(g.hearts, 2); assert(g.heat > 0.9); });
test('the same seed gives the same town', function () { assert.strictEqual(round(7, 0.7, 120).score, round(7, 0.7, 120).score); });
test('60 and 144 pictures a second fly the same way', function () { function fly(hz) { var g = R.newGame(5), acc = 0, t = 0; for (var f = 0; f < 4 * hz; f++) { acc += 1 / hz; while (acc >= R.STEP - 1e-9) { t = g.t; g.left = t < 1.4; g.right = t < 1.6; R.step(g, R.STEP); acc -= R.STEP; } } return g.ship; } assert(Math.abs(fly(60).x - fly(144).x) < 1); assert(Math.abs(fly(60).y - fly(144).y) < 4); });
test('steady flying pays, and every round ends', function () { function mid(p) { return [1, 2, 3, 4, 5, 6, 7].map(function (s) { var g = round(s, p, 2500); assert(g.over, 'seed ' + s); return g.score; }).sort(function (a, b) { return a - b; })[3]; } assert(mid(0.85) > mid(0) * 1.2); });
console.log(passed + ' tests passed');
