/* node crumbsafterdark/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(g, secs, stop) { for (var i = 0; i < secs / R.STEP && !g.over && !(stop && stop()); i++) R.step(g, R.STEP); }
// a room with only the single stands, the guards locked away unless asked for
function hall(guard) { var g = R.newGame(1), i; for (i = 0; i < g.wall.length; i++) { g.wall[i] = i % R.W % 2 === 1 && Math.floor(i / R.W) % 2 === 1; g.food[i] = 0; } g.guards = guard ? [guard] : []; g.cakes = 1; g.crumbs = 1; g.pause = 0; g.food[0] = 2; run(g, 0.05); return g; }
function dog(x, y, dir) { return { k: 0, x: x, y: y, nx: x, ny: y, p: 0, dir: dir, state: 'walk', goal: null, look: 0, wait: 99, faint: 0 }; }

test('every room can be walked through, has no dead ends and enough cake', function () {
  for (var s = 1; s < 25; s++) { var g = R.newGame(s); for (var n = 1; n < 14; n++) { assert.ok(R.fine(g.wall), 'seed ' + s + ' room ' + n); assert.strictEqual(g.food.filter(function (f) { return f === 2; }).length, g.cakes); assert.ok(g.cakes >= 4); assert.ok(!g.wall[R.at(4, 0)] && !g.wall[R.at(4, 10)]); g.food.forEach(function (f, i) { assert.ok(!f || !g.wall[i]); }); R.enter(g); } }
});
test('the mouse runs on until a wall, and turns as soon as it can', function () { var g = hall(); R.turn(g, 0); run(g, 0.3); R.turn(g, 1); run(g, 3); assert.strictEqual(g.mouse.x, 8); assert.ok(!g.mouse.go); assert.strictEqual(g.mouse.y % 2, 0); });
test('food counts double in the dark', function () { var g = hall(); g.food[R.at(4, 9)] = 1; g.food[R.at(4, 8)] = 1; g.crumbs = 9; R.turn(g, 0); run(g, 0.3); assert.strictEqual(g.score, 5); assert.ok(R.lights(g)); run(g, 0.3); assert.strictEqual(g.score, 15); });
test('the fuse runs out, and needs time before the lamps can go off again', function () { var g = hall(); R.lights(g); run(g, R.DARK - 0.3); assert.ok(g.dark); run(g, 0.5); assert.ok(!g.dark); assert.ok(!R.lights(g)); run(g, 5); assert.ok(R.lights(g)); });
test('guards see along a corridor in the light, only their torch in the dark, never through a stand', function () {
  var g = hall(dog(4, 4, 2)), o = g.guards[0]; assert.ok(R.sees(g, o)); g.dark = true; assert.ok(!R.sees(g, o)); o.y = o.ny = 7; assert.ok(R.sees(g, o)); o.dir = 0; assert.ok(!R.sees(g, o)); g.dark = false; g.mouse.x = g.mouse.nx = 1; g.mouse.y = g.mouse.ny = 2; o.x = o.nx = 1; o.y = o.ny = 0; o.dir = 2; assert.ok(!R.sees(g, o));
});
test('a guard costs a life, a ghost scares the guard', function () { var g = hall(dog(4, 9, 0)); R.turn(g, 0); run(g, 1, function () { return g.lives < 3; }); assert.strictEqual(g.lives, 2); g = hall(dog(4, 9, 0)); g.boo = 5; R.turn(g, 0); run(g, 0.4); assert.strictEqual(g.lives, 3); assert.ok(g.guards[0].faint > 0); assert.strictEqual(g.score, 50); });
test('the last slice opens the way out to the next room', function () { var g = hall(); g.food[0] = 0; g.food[R.at(4, 9)] = 2; R.turn(g, 0); run(g, 0.4); assert.ok(g.exit); run(g, 6, function () { return g.room === 2; }); assert.strictEqual(g.room, 2); assert.ok(!g.exit); assert.strictEqual(g.start.y, 0); });
test('the same seed brings the same night', function () { var a = round(3, round.WHO.good, 60), b = round(3, round.WHO.good, 60); assert.strictEqual(a.score, b.score); assert.strictEqual(a.room, b.room); });
test('every round ends, care gives more, and so does the dark', function () {
  function mid(who) { var a = []; for (var i = 1; i <= 11; i++) { var g = round(i, round.WHO[who], 1500); assert.ok(g.over, who + ' ' + i); a.push(g.score); } return a.sort(function (x, y) { return x - y; })[5]; }
  var low = mid('careless'), light = mid('good'), dark = mid('good, dark'); assert.ok(light > low * 1.5, low + ' ' + light); assert.ok(dark > light * 1.3, light + ' ' + dark);
});
console.log(passed + ' tests passed');
