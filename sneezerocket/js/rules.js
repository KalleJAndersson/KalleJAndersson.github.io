/* Sneeze Rocket: rules and physics with no DOM (node sneezerocket/tests/rules.test.js).
 *
 * Hold to build a sneeze. The longer you hold, the harder it blows, but your
 * head also tips further back (ah... ah... AH...), so the angle climbs too.
 * Let go at the right moment and you blast across the library. Hold too long
 * and it goes off by itself, straight up. In the air, tap for a mini-sneeze
 * boost (3 tissues). Book carts bounce you on, librarians shush you (bonus),
 * cats slow you down, globes roll you further. Score = metres + bonuses.
 */
(function (root) {
  'use strict';

  var GROUND = 560, START = { x: 70, y: 500 }, BODY = 18;
  var G = 820, DT = 1 / 120, FILL = 0.62;   // pressure per second while holding
  var PX_PER_M = 40, TISSUES = 3;
  var KINDS = {
    cart: { icon: '🛒', h: 44, r: 30, say: 'BOING!' },
    librarian: { icon: '👩‍🦳', h: 70, r: 26, say: 'SHHH!', bonus: 25 },
    cat: { icon: '🐈', h: 34, r: 24, say: 'MROW', bonus: 5 },
    globe: { icon: '🌍', h: 40, r: 22, say: 'WHEE!' },
    books: { icon: '📚', h: 50, r: 26, say: 'THUD' }
  };
  var ORDER = ['cart', 'librarian', 'books', 'cat', 'globe', 'cart', 'librarian', 'books'];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function newRun(seed) {
    var r = { rand: rng(seed), phase: 'hold', p: 0, x: START.x, y: START.y, vx: 0, vy: 0, spin: 0, t: 0,
      tissues: TISSUES, objs: [], placed: 500, bonus: 0, hits: [], auto: false, acc: 0, rolling: false };
    place(r, 3000);
    return r;
  }
  // Put things in the library up to x = upTo.
  function place(r, upTo) {
    while (r.placed < upTo) {
      var kind = ORDER[Math.floor(r.rand() * ORDER.length)];
      r.objs.push({ kind: kind, x: r.placed, used: false });
      r.placed += 260 + r.rand() * 380;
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
    var a = (r.auto ? 86 : angleOf(p)) * Math.PI / 180, v = speedOf(p) * (r.auto ? 0.8 : 1);
    r.vx = Math.cos(a) * v; r.vy = -Math.sin(a) * v;
    r.phase = 'fly';
    return r;
  }

  // Mid-air mini-sneeze. Returns true if a tissue was used.
  function boost(r) {
    if (r.phase !== 'fly' || r.tissues <= 0) return false;
    r.tissues--;
    r.vx += 170; r.vy = Math.min(r.vy, 0) - 280;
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
      var k = KINDS[o.kind], oy = GROUND - k.h / 2;
      var dx = r.x - o.x, dy = r.y - oy;
      if (dx * dx + dy * dy > (k.r + BODY) * (k.r + BODY)) continue;
      o.used = true; r.rolling = false;
      if (o.kind === 'cart') { r.vy = -Math.max(560, Math.abs(r.vy) * 1.05); r.vx += 80; }
      else if (o.kind === 'librarian') { r.vy = -320; r.vx *= 0.85; }
      else if (o.kind === 'cat') { r.vx *= 0.45; r.vy = -180; }
      else if (o.kind === 'globe') { r.vx += 260; r.vy = Math.min(r.vy, -120); }
      else if (o.kind === 'books') { r.vx *= 0.6; r.vy = -300; }
      r.bonus += k.bonus || 0;
      r.hits.push({ kind: o.kind, x: o.x, t: r.t });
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
  function simulate(seed, p, boostAt) {
    var r = newRun(seed);
    while (r.phase === 'hold' && r.p < p) hold(r, DT);
    release(r);
    var b = (boostAt || []).slice();
    while (r.phase === 'fly') { if (b.length && r.t >= b[0]) { b.shift(); boost(r); } tick(r, DT); }
    return r;
  }

  function freshSave() { return { best: 0, bestM: 0, plays: 0 }; }
  function finishRun(save, r) {
    save.plays++;
    var s = score(r), isBest = s > save.best;
    save.best = Math.max(save.best, s); save.bestM = Math.max(save.bestM, metres(r));
    return isBest;
  }

  var api = { GROUND: GROUND, START: START, BODY: BODY, DT: DT, TISSUES: TISSUES, KINDS: KINDS, PX_PER_M: PX_PER_M,
    rng: rng, newRun: newRun, angleOf: angleOf, speedOf: speedOf, hold: hold, release: release, boost: boost,
    tick: tick, metres: metres, score: score, simulate: simulate, freshSave: freshSave, finishRun: finishRun };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
