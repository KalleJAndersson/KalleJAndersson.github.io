/* Germ Rocket (folder sneezerocket): rules and physics with no DOM (node sneezerocket/tests/rules.test.js).
 *
 * Hold to build a sneeze. The longer you hold, the harder it blows, but your
 * head also tips further back (ah... ah... AH...), so the angle climbs too.
 * Let go at the right moment and you blast across a room where you really
 * should not sneeze: a library, a wedding, a cinema, a royal dinner, an exam.
 * Hold too long and it goes off by itself, straight up. In the air, tap for a
 * mini-sneeze boost (tissues); grab floating chili peppers for more tissues.
 * Every run earns coins for upgrades: more tissues, bigger lungs, hotter sauce.
 * Reach a room's unlock distance (metres) to open the next one.
 */
(function (root) {
  'use strict';

  var GROUND = 560, START = { x: 70, y: 500 }, BODY = 18;
  var G = 820, DT = 1 / 120, FILL = 0.62;   // pressure per second while holding
  var PX_PER_M = 40, TISSUES = 3, PEPPER_R = 22;

  // What bumping into things does. Each room dresses these up with its own icons.
  var EFFECTS = {
    spring: function (r) { r.vy = -Math.max(560, Math.abs(r.vy) * 1.05); r.vx += 80; },
    shush: function (r) { r.vy = -320; r.vx *= 0.85; },
    sticky: function (r) { r.vx *= 0.45; r.vy = -180; },
    roll: function (r) { r.vx += 260; r.vy = Math.min(r.vy, -120); },
    thud: function (r) { r.vx *= 0.6; r.vy = -300; }
  };
  // h: height on the floor, r: how wide it is to bump, bonus: points for hitting it.
  var VENUES = [
    { id: 'library', name: 'The Library', icon: '📚', unlock: 80, order: ['spring', 'shush', 'thud', 'sticky', 'roll', 'spring', 'shush', 'thud'], kinds: {
      spring: { icon: '🛒', h: 44, r: 30, say: 'BOING!' }, shush: { icon: '👩‍🦳', h: 70, r: 26, say: 'SHHH!', bonus: 25 },
      sticky: { icon: '🐈', h: 34, r: 24, say: 'MROW', bonus: 5 }, roll: { icon: '🌍', h: 40, r: 22, say: 'WHEE!' }, thud: { icon: '📚', h: 50, r: 26, say: 'THUD' } } },
    { id: 'wedding', name: 'The Wedding', icon: '💒', unlock: 90, order: ['spring', 'spring', 'shush', 'sticky', 'sticky', 'thud', 'roll'], kinds: {
      spring: { icon: '🎂', h: 54, r: 30, say: 'SPLOINK!' }, shush: { icon: '👰', h: 72, r: 26, say: 'NOT TODAY!', bonus: 30 },
      sticky: { icon: '💐', h: 40, r: 24, say: 'ACHOO²', bonus: 5 }, roll: { icon: '🍾', h: 44, r: 20, say: 'POP!' }, thud: { icon: '🎁', h: 44, r: 26, say: 'OOF' } } },
    { id: 'cinema', name: 'The Cinema', icon: '🎬', unlock: 100, order: ['thud', 'thud', 'shush', 'shush', 'spring', 'sticky', 'roll'], kinds: {
      spring: { icon: '🍿', h: 46, r: 28, say: 'POPCORN!' }, shush: { icon: '🧔', h: 70, r: 26, say: 'SHHH!', bonus: 25 },
      sticky: { icon: '🥤', h: 40, r: 22, say: 'SLURP', bonus: 5 }, roll: { icon: '🎞️', h: 40, r: 22, say: 'ROLL!' }, thud: { icon: '💺', h: 52, r: 26, say: 'CREAK' } } },
    { id: 'royal', name: 'The Royal Dinner', icon: '👑', unlock: 110, order: ['sticky', 'sticky', 'spring', 'shush', 'roll', 'thud', 'roll'], kinds: {
      spring: { icon: '🤵', h: 72, r: 28, say: 'MORE SOUP?' }, shush: { icon: '🤴', h: 72, r: 26, say: 'HOW DARE!', bonus: 40 },
      sticky: { icon: '🍲', h: 38, r: 24, say: 'SPLASH', bonus: 10 }, roll: { icon: '🧀', h: 36, r: 22, say: 'CHEESE!' }, thud: { icon: '🕯️', h: 56, r: 22, say: 'TSSS' } } },
    { id: 'exam', name: 'The Exam', icon: '📝', unlock: 0, order: ['shush', 'thud', 'sticky', 'spring', 'thud', 'shush', 'roll'], kinds: {
      spring: { icon: '🎒', h: 44, r: 28, say: 'BOING!' }, shush: { icon: '👩‍🏫', h: 72, r: 26, say: 'EYES DOWN!', bonus: 35 },
      sticky: { icon: '🧑‍🎓', h: 60, r: 24, say: 'GROSS', bonus: 10 }, roll: { icon: '🖊️', h: 30, r: 20, say: 'CLICK' }, thud: { icon: '🪑', h: 50, r: 26, say: 'CLONK' } } }
  ];

  // Upgrades bought with coins. cost[i] = price of level i+1.
  var UPGRADES = [
    { id: 'tissues', icon: '🧻', name: 'Extra tissue', cost: [40, 100, 220, 450] },
    { id: 'lungs', icon: '🫁', name: 'Big lungs', cost: [60, 150, 320, 600] },
    { id: 'sauce', icon: '🌶️', name: 'Hot sauce', cost: [80, 200, 450] }
  ];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function venue(id) { for (var i = 0; i < VENUES.length; i++) if (VENUES[i].id === id) return VENUES[i]; return VENUES[0]; }
  function kindOf(r, effect) { return venue(r.venue).kinds[effect]; }

  function newRun(seed, venueId, ups) {
    ups = ups || {};
    var r = { rand: rng(seed), venue: venue(venueId).id, phase: 'hold', p: 0, x: START.x, y: START.y, vx: 0, vy: 0, spin: 0, t: 0,
      tissues: TISSUES + (ups.tissues || 0), lungs: 1 + 0.06 * (ups.lungs || 0), sauce: 1 + 0.15 * (ups.sauce || 0),
      objs: [], placed: 500, peppers: [], pepperAt: 700, bonus: 0, hits: [], got: 0, auto: false, acc: 0, rolling: false };
    place(r, 3000);
    return r;
  }
  // Put things in the room (and peppers in the air) up to x = upTo.
  function place(r, upTo) {
    while (r.placed < upTo) {
      var order = venue(r.venue).order;
      r.objs.push({ effect: order[Math.floor(r.rand() * order.length)], x: r.placed, used: false });
      r.placed += 260 + r.rand() * 380;
    }
    while (r.pepperAt < upTo) {
      r.peppers.push({ x: r.pepperAt, y: GROUND - 130 - r.rand() * 260, taken: false });
      r.pepperAt += 420 + r.rand() * 700;
    }
  }

  // Pressure -> angle (degrees) and speed (px/s) at release.
  function angleOf(p) { return 12 + 70 * p; }
  function speedOf(p) { return 300 + 820 * p; }

  function hold(r, dt) {
    if (r.phase !== 'hold') return r;
    r.p = Math.min(1, r.p + FILL * dt);
    if (r.p >= 1) { r.auto = true; release(r); }
    return r;
  }

  function release(r) {
    if (r.phase !== 'hold') return r;
    var p = r.auto ? 1 : r.p;
    var a = (r.auto ? 86 : angleOf(p)) * Math.PI / 180, v = speedOf(p) * (r.auto ? 0.8 : r.lungs);
    r.vx = Math.cos(a) * v; r.vy = -Math.sin(a) * v;
    r.phase = 'fly';
    return r;
  }

  // Mid-air mini-sneeze. Returns true if a tissue was used.
  function boost(r) {
    if (r.phase !== 'fly' || r.tissues <= 0) return false;
    r.tissues--;
    r.vx += 170 * r.sauce; r.vy = Math.min(r.vy, 0) - 280 * r.sauce;
    r.rolling = false;
    return true;
  }

  function step(r) {
    r.t += DT;
    r.vy += G * DT;
    r.x += r.vx * DT; r.y += r.vy * DT;
    r.spin += r.vx * DT * 0.03;
    if (r.y > GROUND - BODY) {
      r.y = GROUND - BODY;
      if (r.vy > 60) { r.vy = -r.vy * 0.42; r.vx *= 0.82; }
      else { r.vy = 0; r.rolling = true; }
    }
    if (r.rolling) r.vx -= Math.min(r.vx, 260 * DT + r.vx * 1.2 * DT);
    for (var i = 0; i < r.objs.length; i++) {
      var o = r.objs[i];
      if (o.used || Math.abs(o.x - r.x) > 60) continue;
      var k = kindOf(r, o.effect), oy = GROUND - k.h / 2;
      var dx = r.x - o.x, dy = r.y - oy;
      if (dx * dx + dy * dy > (k.r + BODY) * (k.r + BODY)) continue;
      o.used = true; r.rolling = false;
      EFFECTS[o.effect](r);
      r.bonus += k.bonus || 0;
      r.hits.push({ effect: o.effect, x: o.x, t: r.t });
    }
    for (var j = 0; j < r.peppers.length; j++) {
      var pp = r.peppers[j];
      if (pp.taken || Math.abs(pp.x - r.x) > PEPPER_R + BODY) continue;
      if (Math.abs(pp.y - r.y) < PEPPER_R + BODY) { pp.taken = true; r.tissues++; r.got++; }
    }
    if (r.x > r.placed - 2000) place(r, r.placed + 3000);
    if (r.rolling && r.vx < 12) { r.vx = 0; r.phase = 'done'; }
    if (r.t > 60) r.phase = 'done';
  }

  function tick(r, dt) {
    if (r.phase !== 'fly') return r;
    r.acc += dt;
    while (r.acc >= DT && r.phase === 'fly') { step(r); r.acc -= DT; }
    return r;
  }

  function metres(r) { return Math.max(0, Math.round((r.x - START.x) / PX_PER_M)); }
  function score(r) { return metres(r) + r.bonus; }

  // Play a whole sneeze: release at pressure p, use tissues at the given flight times.
  function simulate(seed, p, boostAt, venueId, ups) {
    var r = newRun(seed, venueId, ups);
    while (r.phase === 'hold' && r.p < p) hold(r, DT);
    release(r);
    var b = (boostAt || []).slice();
    while (r.phase === 'fly') { if (b.length && r.t >= b[0]) { b.shift(); boost(r); } tick(r, DT); }
    return r;
  }

  // ---------- save: bests per room, coins, upgrades ----------
  function freshSave() { return { best: 0, bestM: 0, plays: 0, coins: 0, ups: {}, rooms: {}, unlocked: 1 }; }
  function upgradeSave(s) { // saves from the first prototype had no rooms or coins
    s.coins = s.coins || 0; s.ups = s.ups || {}; s.rooms = s.rooms || {}; s.unlocked = s.unlocked || 1;
    if (s.bestM && !s.rooms.library) s.rooms.library = { best: s.best, bestM: s.bestM };
    if ((s.rooms.library && s.rooms.library.bestM >= VENUES[0].unlock) && s.unlocked < 2) s.unlocked = 2;
    return s;
  }
  function finishRun(save, r) {
    upgradeSave(save);
    save.plays++;
    var s = score(r), m = metres(r), isBest = s > save.best;
    save.best = Math.max(save.best, s); save.bestM = Math.max(save.bestM, m);
    var room = save.rooms[r.venue] || (save.rooms[r.venue] = { best: 0, bestM: 0 });
    room.best = Math.max(room.best, s); room.bestM = Math.max(room.bestM, m);
    var idx = VENUES.indexOf(venue(r.venue));
    var opened = false;
    if (idx + 1 < VENUES.length && m >= VENUES[idx].unlock && save.unlocked === idx + 1) { save.unlocked++; opened = true; }
    save.coins += s;
    return { best: isBest, coins: s, opened: opened };
  }
  function nextCost(save, id) {
    var u = UPGRADES.filter(function (x) { return x.id === id; })[0], lvl = (save.ups || {})[id] || 0;
    return u && lvl < u.cost.length ? u.cost[lvl] : 0;
  }
  function buy(save, id) {
    upgradeSave(save);
    var c = nextCost(save, id);
    if (!c || save.coins < c) return false;
    save.coins -= c; save.ups[id] = (save.ups[id] || 0) + 1;
    return true;
  }

  var api = { GROUND: GROUND, START: START, BODY: BODY, DT: DT, TISSUES: TISSUES, PX_PER_M: PX_PER_M,
    VENUES: VENUES, UPGRADES: UPGRADES, venue: venue, kindOf: kindOf,
    rng: rng, newRun: newRun, angleOf: angleOf, speedOf: speedOf, hold: hold, release: release, boost: boost,
    tick: tick, metres: metres, score: score, simulate: simulate,
    freshSave: freshSave, upgradeSave: upgradeSave, finishRun: finishRun, nextCost: nextCost, buy: buy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
