/* Run: node passwordvault/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var PV = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function lg(pw, profile) { return PV.analyze(pw, profile).log10; }

test('feedback marks hits, near misses and misses like a word puzzle', function () {
  assert.deepStrictEqual(PV.feedback('monkey', 'monkey'), ['hit', 'hit', 'hit', 'hit', 'hit', 'hit']);
  assert.deepStrictEqual(PV.feedback('dragon', 'monkey'), ['miss', 'miss', 'miss', 'miss', 'near', 'near']);
  // a repeated letter only counts as often as it appears
  assert.deepStrictEqual(PV.feedback('111111', '123456'), ['hit', 'miss', 'miss', 'miss', 'miss', 'miss']);
  assert.deepStrictEqual(PV.feedback('MONKEY', 'monkey')[0], 'hit');
});

test('every crack secret is weak according to the meter (that is the lesson)', function () {
  PV.LEVELS.filter(function (l) { return l.type === 'crack'; }).forEach(function (l) {
    assert.ok(lg(l.secret, ['muffin', 'tiger', 'lindqvist', 'sunshine']) < 8, l.id + ' ' + lg(l.secret));
  });
});

test('popular passwords, leet swaps and keyboard walks are caught', function () {
  assert.ok(lg('password') < 1);
  assert.ok(lg('P@ssw0rd') < 3);
  assert.ok(lg('5unsh1ne') < 3);
  assert.ok(lg('1qaz2wsx') < 3);
  assert.ok(lg('qwertyuiop') < 3);
  assert.ok(lg('aaaaaaaaaaaa') < 3);
});

test('personal facts are weak once the bot has read the profile', function () {
  var prof = PV.LEVEL_BY_ID.b6.profile;
  assert.ok(lg('Muffin1984!', prof) < 8);
  assert.ok(lg('Muffin1984!') > lg('Muffin1984!', prof));
});

test('length beats complexity', function () {
  assert.ok(lg('kx9#Lm2!') < lg('quietbananaxylophone'));
  assert.ok(lg('zpqmvkrtxw') > 11); // ten random lowercase letters beat Brute Betty
});

test('four random tile words beat the Supercluster, three do not', function () {
  var w = PV.TILE_WORDS;
  assert.ok(!PV.beats(PV.analyze([w[0], w[5], w[9]].join('-')), 'cluster'));
  assert.ok(PV.beats(PV.analyze([w[0], w[5], w[9], w[14]].join('-')), 'cluster'));
  assert.ok(PV.beats(PV.analyze([w[0], w[5], w[9], w[14]].join('')), 'cluster'));
  // trap tiles make it weak
  assert.ok(!PV.beats(PV.analyze('password-monkey-iloveyou-sunshine'), 'wordsmith'));
});

test('glued words are split into words, not one strange word', function () {
  var parts = PV.analyze('mangoorbitpebble').parts.map(function (p) { return p.text; });
  assert.deepStrictEqual(parts, ['mango', 'orbit', 'pebble']);
});

test('every build level can be solved within its rules', function () {
  var answers = {
    b4: 'quietzebrapianohill',
    b6: 'Vx7!kqRz-2mPw',
    b9: 'otter-banjo-quartz-fjord',
    b10: 'walrus-violin-igloo-pickle-comet'
  };
  var earlier = [];
  PV.LEVELS.filter(function (l) { return l.type === 'build'; }).forEach(function (l) {
    var c = PV.checkBuild(l, answers[l.id], earlier);
    assert.ok(c.ok, l.id + ': ' + c.problems.join(' ') + ' ' + c.result.log10);
    earlier.push(answers[l.id]);
  });
});

test('build rules reject what they should', function () {
  assert.ok(!PV.checkBuild(PV.LEVEL_BY_ID.b4, 'Quietzebrapianohill', []).ok, 'capital in lowercase lock');
  assert.ok(!PV.checkBuild(PV.LEVEL_BY_ID.b6, 'a-very-long-password-indeed', []).ok, 'too long');
  var reuse = PV.checkBuild(PV.LEVEL_BY_ID.b10, 'otter-banjo-quartz-fjord!', ['otter-banjo-quartz-fjord']);
  assert.ok(!reuse.ok && reuse.problems.some(function (p) { return /reuses/.test(p); }));
});

test('tile board has 12 words plus 4 traps and is deterministic', function () {
  var a = PV.tileBoard(42), b = PV.tileBoard(42);
  assert.deepStrictEqual(a, b);
  assert.strictEqual(a.length, 16);
  assert.ok(a.indexOf('password') >= 0);
});

test('crack time reads sensibly', function () {
  assert.strictEqual(PV.crackTime(3), 'instantly');
  assert.strictEqual(PV.crackTime(30), 'longer than the age of the universe');
  assert.ok(/hours|minutes/.test(PV.crackTime(14)));
});

test('stars reward few guesses', function () {
  assert.strictEqual(PV.crackStars(2, false), 3);
  assert.strictEqual(PV.crackStars(5, false), 2);
  assert.strictEqual(PV.crackStars(6, false), 1);
  assert.strictEqual(PV.crackStars(2, true), 1);
});

console.log(passed + ' tests passed');
