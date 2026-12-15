/* Run: node newsdetective/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var ND = require('../js/rules.js');
var D = ND.D;
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('every case has exactly one fake and unique story ids', function () {
  D.CASES.forEach(function (c, i) {
    assert.strictEqual(c.stories.filter(function (s) { return s.fake; }).length, 1, 'case ' + i);
    var ids = c.stories.map(function (s) { return s.id; });
    assert.strictEqual(new Set(ids).size, ids.length, 'case ' + i);
  });
});

test('every story has all its clues, and outlets/writers exist', function () {
  D.CASES.forEach(function (c) {
    c.stories.forEach(function (s) {
      assert.ok(D.OUTLETS[s.outlet], s.id + ' outlet');
      assert.ok(D.AUTHORS[s.author], s.id + ' author');
      assert.ok(s.headline && s.lede && s.photo && s.photo.items.length, s.id + ' text/photo');
      ND.CHECK_IDS.forEach(function (k) {
        var cl = ND.clue(s, k);
        assert.ok(Array.isArray(cl) && typeof cl[0] === 'string' && cl[0].length > 10 && typeof cl[1] === 'boolean', s.id + ' ' + k);
      });
    });
  });
});

test('real stories never raise a red flag; fakes raise at least two checkable ones', function () {
  D.CASES.forEach(function (c) {
    c.stories.forEach(function (s) {
      var flags = ND.CHECK_IDS.filter(function (k) { return ND.clue(s, k)[1]; });
      if (s.fake) { assert.ok(flags.length >= 2, s.id + ' has ' + flags.length); assert.ok(s.lesson, s.id + ' lesson'); }
      else { assert.deepStrictEqual(flags, [], s.id); assert.ok(!s.tone, s.id + ' tone'); }
    });
  });
});

test('later editions are harder: fewer leads per story and fewer giveaways', function () {
  function leadsPerStory(e) { return D.EDITIONS[e].cases.reduce(function (a, i) { return a + D.CASES[i].leads / D.CASES[i].stories.length; }, 0) / D.EDITIONS[e].cases.length; }
  for (var e = 1; e < D.EDITIONS.length; e++) assert.ok(leadsPerStory(e) < leadsPerStory(e - 1), 'edition ' + e);
  // the final edition's fakes use calm wording, so you have to investigate
  D.EDITIONS[3].cases.forEach(function (i) { D.CASES[i].stories.forEach(function (s) { if (s.fake) assert.ok(!s.tone); }); });
});

test('leads run out, re-reading is free, unknown checks are refused', function () {
  var st = ND.newCase(0), id = D.CASES[0].stories[0].id, start = st.leads;
  assert.ok(ND.runCheck(st, id, 'source'));
  assert.ok(ND.runCheck(st, id, 'source'));
  assert.strictEqual(st.leads, start - 1);
  assert.strictEqual(ND.runCheck(st, id, 'tone'), null);
  assert.strictEqual(ND.runCheck(st, 'nope', 'source'), null);
  st.leads = 0;
  assert.strictEqual(ND.runCheck(st, id, 'photo'), null);
});

test('only checks you ran (plus wording) count as reasons', function () {
  var st = ND.newCase(0);
  var res = ND.accuse(st, 'chocolate', ['photo', 'coverage', 'tone']);
  assert.ok(res.correct);
  assert.deepStrictEqual(res.good, ['tone']);
  assert.strictEqual(res.stars, 2);
});

test('a wrong accusation scores nothing and reveals the fake', function () {
  var st = ND.newCase(1);
  var res = ND.accuse(st, 'beetle', ['tone']);
  assert.strictEqual(res.correct, false);
  assert.strictEqual(res.points, 0);
  assert.strictEqual(res.stars, 0);
  assert.strictEqual(res.fakeId, 'penguins');
});

test('citing a check that came back clean costs points and the third star', function () {
  var st = ND.newCase(4);
  ['source', 'coverage', 'photo'].forEach(function (k) { ND.runCheck(st, 'holidays', k); });
  var res = ND.accuse(st, 'holidays', ['source', 'coverage', 'photo']);
  assert.deepStrictEqual(res.bad, ['photo']);
  assert.strictEqual(res.stars, 2);
});

// a perfect detective: knows which story is fake, spends leads only on its red flags
function perfectBot(i) {
  var st = ND.newCase(i), fake = D.CASES[i].stories.filter(function (s) { return s.fake; })[0];
  var reasons = [];
  ND.CHECK_IDS.forEach(function (k) { if (ND.clue(fake, k)[1] && st.leads > 0) { ND.runCheck(st, fake.id, k); reasons.push(k); } });
  if (fake.tone) reasons.push('tone');
  return ND.accuse(st, fake.id, reasons);
}
// a careful player: checks one thing on every story until something looks off, then digs into that story
function carefulBot(i) {
  var c = D.CASES[i], st = ND.newCase(i), suspect = null;
  var order = ['coverage', 'source', 'quote', 'author', 'photo'];
  for (var o = 0; o < order.length && !suspect; o++) {
    for (var s = 0; s < c.stories.length && !suspect; s++) {
      var cl = ND.runCheck(st, c.stories[s].id, order[o]);
      if (cl && cl[1]) suspect = c.stories[s];
    }
  }
  if (!suspect) return ND.accuse(st, c.stories[0].id, []);
  order.forEach(function (k) { if (st.leads > 1) ND.runCheck(st, suspect.id, k); });
  var reasons = ND.availableReasons(st, suspect.id).filter(function (k) { return ND.clue(suspect, k)[1]; });
  return ND.accuse(st, suspect.id, reasons);
}
// a guesser: picks a random story, cites wording
function guessBot(i, rnd) {
  var c = D.CASES[i], st = ND.newCase(i);
  return ND.accuse(st, c.stories[Math.floor(rnd() * c.stories.length)].id, ['tone']);
}

test('a perfect detective gets three stars and the max score on every case', function () {
  D.CASES.forEach(function (c, i) {
    var res = perfectBot(i);
    assert.strictEqual(res.stars, 3, 'case ' + i);
    assert.strictEqual(res.points, ND.maxPoints(i), 'case ' + i);
  });
});

test('careful checking cracks every case with three stars', function () {
  D.CASES.forEach(function (c, i) {
    var res = carefulBot(i);
    assert.ok(res.correct, 'case ' + i);
    assert.strictEqual(res.stars, 3, 'case ' + i + ' good=' + res.good + ' bad=' + res.bad);
  });
});

test('guessing does badly', function () {
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var stars = 0, runs = 300;
  for (var r = 0; r < runs; r++) D.CASES.forEach(function (c, i) { stars += guessBot(i, rnd).stars; });
  var avg = stars / runs;
  console.log('   guesser averages ' + avg.toFixed(1) + ' / 30 stars');
  assert.ok(avg < 10, 'guessers get ' + avg);
});

test('progress: unlocking, best result kept, ranks', function () {
  var save = ND.emptySave();
  assert.ok(ND.isUnlocked(save, 0));
  assert.ok(!ND.isUnlocked(save, 1));
  ND.record(save, 0, { stars: 2, points: 150 });
  ND.record(save, 0, { stars: 1, points: 300 });
  assert.deepStrictEqual(save.best[0], { stars: 2, points: 150 });
  assert.ok(ND.isUnlocked(save, 1));
  assert.strictEqual(ND.rank(0), 'Newsroom Intern');
  assert.strictEqual(ND.rank(30), 'Legendary Truth Hound');
});

console.log(passed + ' tests passed');
