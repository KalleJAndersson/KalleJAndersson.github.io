/* Run: node burrow/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var BW = require('../js/rules.js');
var sim = require('../tools/sim.js');
var D = BW.D;
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

var FX = ['food', 'water', 'fuel', 'meds', 'parts', 'seeds', 'money', 'health', 'mood', 'rel', 'trust', 'kind', 'comm', 'pet', 'roompiano',
  'hy', 'a', 'b', 'ab', 'ta', 'tb', 'ha', 'learnA', 'leaveA', 'decor', 'hurt', 'brk', 'fix', 'join', 'joinKind', 'roll', 'win', 'lose', 't'];
var NEED = ['room', 'power', 'skill', 'kid', 'pet', 'money', 'food', 'water', 'fuel', 'meds', 'parts', 'seeds'];
function allEvents() {
  var out = [];
  D.DISASTERS.forEach(function (d) { d.days.concat(d.after).forEach(function (e) { out.push(e); }); });
  return out.concat(D.SEASON_EVENTS, D.SOCIAL, D.NEIGHBOURS);
}
function checkFx(fx) {
  Object.keys(fx).forEach(function (k) { assert(FX.indexOf(k) >= 0, 'unknown fx ' + k); });
  if (fx.roll !== undefined) { checkFx(fx.win); checkFx(fx.lose); }
  if (fx.brk && fx.brk !== 'random') assert(D.ROOMS[fx.brk], fx.brk);
}

test('every card has a free choice, and only known rooms, skills and effects', function () {
  allEvents().forEach(function (e) {
    assert(e.opts.length >= 1 && e.icon && e.text, e.text);
    assert(e.opts.some(function (o) { return !Object.keys(o[2]).length; }), 'no free option: ' + e.text);
    e.opts.forEach(function (o) {
      Object.keys(o[2]).forEach(function (k) { assert(NEED.indexOf(k) >= 0, 'unknown need ' + k); });
      if (o[2].room) assert(D.ROOMS[o[2].room], o[2].room);
      if (o[2].skill) assert(D.SKILLS[o[2].skill], o[2].skill);
      checkFx(o[3]);
    });
  });
});

test('8 disasters with enough days, rumours and a weight at every site', function () {
  assert.strictEqual(D.DISASTERS.length, 8);
  D.DISASTERS.forEach(function (d) {
    assert(d.days.length >= BW.DAYS - 1, d.id);
    assert(d.rumours.length >= 3 && d.surface >= 2 && d.surface <= BW.SEASONS);
    D.SITES.forEach(function (s) { assert(s.weights[d.id] > 0, s.id + ' ' + d.id); });
  });
  assert(D.SOCIAL.length >= 25, 'plenty of social moments');
});

test('family starts with four people, strangers alone with more money', function () {
  var f = BW.newRun({ seed: 1, mode: 'family', site: 'forest' }), s = BW.newRun({ seed: 1, mode: 'strangers', site: 'forest' });
  assert.strictEqual(f.crew.length, 4);
  assert.strictEqual(s.crew.length, 1);
  assert(s.money > f.money);
  assert(BW.rel(f, f.crew[1].id, f.crew[2].id) > 15, 'family starts close');
});

test('digging, building and shopping follow the rules', function () {
  var st = BW.newRun({ seed: 2, mode: 'strangers', site: 'forest' });
  assert(!BW.act(st, 'dig', { cell: 19 }).ok, 'cannot dig far away');
  assert(BW.act(st, 'dig', { cell: 2 }).ok);
  assert(BW.act(st, 'build', { cell: 2, room: 'common' }).ok);
  assert(!BW.act(st, 'build', { cell: 1, room: 'common' }).ok, 'only one common room');
  assert.strictEqual(st.ap, BW.AP - 1);
  st.money = 10000;
  var guard = 0;
  while (BW.act(st, 'shop', { item: 'food' }).ok && guard++ < 50);
  assert(st.food <= BW.foodCap(st), 'food fits in the pantry');
  BW.act(st, 'build', { cell: 1, room: 'pantry' });
  assert(BW.act(st, 'shop', { item: 'food' }).ok, 'a pantry makes room');
});

test('the three phases follow each other and the run ends', function () {
  var r = sim.play(3);
  assert.strictEqual(r.st.phase, 'end');
  assert(r.end.score > 0);
  assert(r.st.log.some(function (l) { return l.p === 'day'; }) && r.st.log.some(function (l) { return l.p === 'after'; }));
});

test('same seed, same story', function () {
  var a = sim.play(7), b = sim.play(7);
  assert.strictEqual(a.end.score, b.end.score);
  assert.deepStrictEqual(a.st.log, b.st.log);
});

test('a daily run gives everyone the same disaster', function () {
  var a = BW.newRun({ seed: 99, daily: '2026-12-17', site: 'city' }), b = BW.newRun({ seed: 99, daily: '2026-12-17', site: 'farm' });
  assert.strictEqual(a.disaster, b.disaster);
});

test('a peacemaker makes talking things out more likely to work', function () {
  var st = BW.newRun({ seed: 4, mode: 'strangers', you: { skill: 'cook' } });
  var low = BW.talkChance(st);
  st.crew[0].skill = 'peacemaker'; st.crew[0].lvl = 2;
  assert(BW.talkChance(st) > low + 0.3);
});

test('social cards are about real crew members and can be answered', function () {
  for (var seed = 1; seed < 40; seed++) {
    var st = BW.newRun({ seed: seed, mode: 'family' });
    st.week = 2; BW.endWeek(st);
    var c = BW.current(st);
    if (!c) continue;
    if (c.kind === 'social') assert(c.a, 'social card names someone');
    var free = c.opts.findIndex(function (o) { return o.ok; });
    assert(BW.choose(st, free).ok);
  }
});

test('visit streak forgives one missed day a week', function () {
  var pr = BW.newProfile();
  BW.visit(pr, '2026-12-01'); BW.visit(pr, '2026-12-02');
  assert.strictEqual(BW.visit(pr, '2026-12-04'), 3, 'grace day');
  assert.strictEqual(BW.visit(pr, '2026-12-06'), 1, 'only once a week');
  assert(pr.badges.streak3);
});

test('good play beats careless play, and the prepper rarely gets too ill', function () {
  var good = sim.report(60), bad = sim.report(60, { crew: 6, scout: true, build: true, careless: true });
  assert(good.median > bad.median + 150, good.median + ' vs ' + bad.median);
  assert(good.sick <= 4, 'sick ' + good.sick);
  assert(good.decisions >= 120, 'a long run: ' + good.decisions + ' choices');
});

console.log(passed + ' tests passed');
