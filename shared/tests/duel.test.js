// Run with: node shared/tests/duel.test.js
'use strict';
var assert = require('assert'), fs = require('fs'), path = require('path'), D = require('../duel.js'), H = require('../hill.js');
var passed = 0, SITE = path.join(__dirname, '..', '..');
function test(name, f) { f(); passed++; console.log('ok - ' + name); }
function run(w, secs, score) { for (var i = 0; i < Math.round(secs * 5); i++) w.tick(0.2, score); }

test('every duel game takes its board from BOARD_SEED, and starts with the same button as in King of the Hill', function () {
  assert.ok(D.GAMES.length >= 20);
  D.GAMES.forEach(function (g) {
    var html = fs.readFileSync(path.join(SITE, g[0], 'index.html'), 'utf8'), js = fs.readFileSync(path.join(SITE, g[0], 'js/game.js'), 'utf8');
    assert.ok(/shared\/endless\.js/.test(html) || /window\.BOARD_SEED \|\|/.test(js), g[0]);
    assert.strictEqual(D.button(g[0]), H.button(g[0]));
  });
  assert.ok(/root\.BOARD_SEED \|\|/.test(fs.readFileSync(path.join(SITE, 'shared/endless.js'), 'utf8')));
});
test('a round is over when the game says so, and the last word counts', function () {
  var w = D.watch(); run(w, 5, null); assert.strictEqual(w.result, null); assert.strictEqual(w.left, D.SECS, 'the clock waits for the game');
  run(w, 10, 500); w.round(420); run(w, 1, null); assert.strictEqual(w.result, null); run(w, 1, null);
  assert.strictEqual(w.result, 420);
  run(w, 10, 900); assert.strictEqual(w.result, 420, 'another round does not count');
});
test('a part of a run that is reported on the way does not end it, and leaving to the title keeps what was seen', function () {
  var w = D.watch(); run(w, 5, 100); w.round(100); run(w, 20, 250); assert.strictEqual(w.result, null);
  run(w, 2, null); assert.strictEqual(w.result, 250);
});
test('after three minutes the score right now counts', function () {
  var w = D.watch(); run(w, D.SECS + 1, 77.9); assert.strictEqual(w.result, 77);
  var z = D.watch(); run(z, 3, 0); run(z, 2, null); assert.strictEqual(z.result, 0, 'no points is a result too');
});
console.log(passed + ' tests passed');
