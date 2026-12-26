/* Soup Delivery GP: the rules, no DOM (node soupdelivery/tests/rules.test.js).
 *
 * Hold = gas, let go = brake, x = where on the road (-1..1). The soup is a damped pendulum with two
 * tilts: side (bends, steering, potholes) and front (gas, brake, bumps). When it tilts past the brim
 * it spills, faster the further over it goes. A fuller pot has a lower brim, so the first
 * spoonfuls are the easiest to lose. */
(function (root) {
  'use strict';
  var VMAX = 14, GAS = 8.5, BRAKE = 11;
  var W2 = 26, DAMP = 1.7;                 // how the soup swings: stiffness and damping
  var SIDE_K = 0.62, STEER_K = 0.016, LONG_K = 0.031;
  var SPILL = 1.15;
  var NEED = 0.5, FULL = 0.75;             // soup left: enough to be paid, enough for the third star

  // Routes. Road pieces: s(length) straight, b(length, how sharp -3..3, hill) bend.
  // Things: [distance, x, kind]; kinds are in THINGS. par = seconds for the second and third star.
  var BEND = [0, 0.0035, 0.0065, 0.0105];
  function s(n, hill) { return { n: n, c: 0, h: hill || 0 }; }
  function b(n, k, hill) { return { n: n, c: (k < 0 ? -1 : 1) * BEND[Math.abs(k)], h: hill || 0 }; }
  var THINGS = {
    bump: { wide: true }, hole: { r: 0.36 },
    barrel: { r: 0.42 }, piano: { r: 0.45 }, goose: { r: 0.36, walk: 0.5 },
    cart: { r: 0.5, v: 4.5 }
  };
  var LEVELS = [
    { who: 'Mr. Bun', soup: 'Tomato soup', color: '#e2492f', par: 18, road: [s(60), b(40, 1), s(30), b(40, -1), s(35)], things: [] },
    { who: 'The twins', soup: 'Pea soup', color: '#8fae3c', par: 19.5, road: [s(45), b(35, 2), s(40), b(35, -2), s(50)], things: [] },
    { who: 'Farmer Fig', soup: 'Corn soup', color: '#f2c230', par: 20, road: [s(50), b(40, 1), s(60), b(40, -1), s(40)], things: [[60, 0.4, 'barrel'], [110, -0.4, 'barrel'], [150, 0.4, 'barrel'], [185, -0.3, 'barrel']] },
    { who: 'Aunt Olga', soup: 'Beetroot soup', color: '#a3215b', par: 20.5, road: [s(40), b(28, 3), s(50), b(28, -3), s(60)], things: [[110, 0, 'barrel']] },
    { who: 'The school', soup: 'Pumpkin soup', color: '#f08a24', par: 22, road: [s(60), b(30, 1), s(40), b(35, 2), s(60)], things: [[50, 0, 'bump'], [115, 0, 'bump'], [190, 0, 'bump']] },
    { who: 'Captain Cod', soup: 'Fish soup', color: '#f0d9b0', par: 22, road: [s(30, 3), b(40, 1, -3), s(40, 3), b(40, -2, -3), s(40, 2), b(30, 1, -2), s(30)], things: [[70, 0.3, 'hole'], [90, -0.3, 'hole'], [165, 0.35, 'hole'], [205, -0.1, 'hole']] },
    { who: 'The vicar', soup: 'Onion soup', color: '#c98b3c', par: 22.5, road: [s(50), b(40, 2), s(60), b(40, -1), s(60)], things: [[75, 0.4, 'cart'], [150, -0.4, 'cart'], [195, 0, 'barrel']] },
    { who: 'The night nurse', soup: 'Spinach soup', color: '#3f8f4a', par: 25, road: [s(35), b(26, 3), b(26, -3), s(40), b(26, 2), b(26, -2), s(60)], things: [[145, 0, 'bump'], [205, 0.3, 'barrel']] },
    { who: 'The bakers', soup: 'Mushroom soup', color: '#a98467', par: 25, road: [s(60), b(40, -1), s(50), b(30, 3), s(80)], things: [[45, 0, 'goose'], [85, 0.3, 'goose'], [125, -0.2, 'goose'], [205, 0, 'goose'], [230, 0.4, 'hole']] },
    { who: 'The hilltop inn', soup: 'Carrot soup', color: '#f5842b', par: 27, road: [s(30, 4), b(40, 2, 4), s(30, 3), b(30, -3, 3), s(50, -5), b(40, 2, -5), s(50, -3)], things: [[60, -0.3, 'hole'], [150, 0, 'bump'], [185, 0.3, 'barrel'], [240, -0.2, 'piano']] },
    { who: 'The opera', soup: 'Blueberry soup', color: '#5b4fb0', par: 29, road: [s(40), b(30, 3), s(30), b(30, -3), s(60), b(30, 3), s(60)], things: [[85, 0.4, 'cart'], [170, 0, 'bump'], [185, -0.3, 'goose'], [260, 0.2, 'piano']] },
    { who: 'The King', soup: 'Golden soup', color: '#ffcf3a', par: 35, road: [s(40, 2), b(30, 2, 2), b(30, -3), s(50, -3), b(40, 1), s(30), b(28, 3, 3), b(28, -3, -3), s(70)], things: [[60, 0, 'hole'], [130, 0, 'bump'], [150, 0.3, 'cart'], [205, -0.3, 'goose'], [290, 0, 'piano'], [320, 0.3, 'goose']] }
  ];
  LEVELS.forEach(function (lv) {
    lv.curve = []; lv.hill = [0];
    lv.road.forEach(function (p) {
      for (var i = 0; i < p.n; i++) {
        var t = (i + 0.5) / p.n, ease = Math.min(1, t * 4, (1 - t) * 4);   // bends start and end softly
        lv.curve.push(p.c * ease);
        lv.hill.push(lv.hill[lv.hill.length - 1] + p.h / p.n * (1 - Math.cos(t * Math.PI * 2)));
      }
    });
    lv.length = lv.curve.length;
  });
  function curveAt(lv, i) { return lv.curve[Math.floor(i)] || 0; }
  function hillAt(lv, i) { return lv.hill[Math.max(0, Math.min(lv.length, Math.floor(i)))]; }

  function newRun(n) {
    var lv = LEVELS[n - 1];
    return { n: n, lv: lv, t: 0, s: 0, v: 0, a: 0, x: 0, vx: 0, soup: 1, side: 0, vside: 0, front: 0, vfront: 0,
      spilling: 0, safe: 0, braking: false, over: false, events: [],
      things: lv.things.map(function (o, i) { return { s: o[0], x: o[1], x0: o[1], kind: o[2], k: THINGS[o[2]], phase: i * 1.7, done: false }; }) };
  }
  function brim(soup) { return 0.4 + (1 - soup) * 1.1; }

  function step(r, dt, hold, want) {
    if (r.over) return;
    r.t += dt; r.safe = Math.max(0, r.safe - dt);
    // speed: the pedal moves softly, not on and off
    var goal = hold ? GAS * Math.min(1, (VMAX - r.v) / 1.5) : r.v > 0 ? -BRAKE : 0;
    r.a += (goal - r.a) * Math.min(1, dt * 7);
    r.braking = !hold;
    var ov = r.v, os = r.s;
    r.v = Math.max(0, Math.min(VMAX, r.v + r.a * dt));
    if (r.v === 0 && r.a < 0) r.a = 0;
    r.s += r.v * dt;
    // sideways: a soft spring towards the thumb; hardly any steering when standing still
    var grip = Math.min(1, r.v / 4), ax = (want - r.x) * 150 * grip - r.vx * 21;
    r.vx += ax * dt; r.x = Math.max(-0.85, Math.min(0.85, r.x + r.vx * dt));

    var side = SIDE_K * r.v * r.v * curveAt(r.lv, r.s) + STEER_K * ax;
    var front = -LONG_K * (r.v - ov) / dt;
    r.vside += (-W2 * (r.side + side) - DAMP * r.vside) * dt; r.side += r.vside * dt;
    r.vfront += (-W2 * (r.front - front) - DAMP * r.vfront) * dt; r.front += r.vfront * dt;

    r.things.forEach(function (o) {
      if (o.k.v) o.s += o.k.v * dt;
      if (o.k.walk) o.x = o.x0 + Math.sin(r.t * 1.4 + o.phase) * o.k.walk;
      if (o.done || os > o.s || r.s < o.s) return;
      if (o.k.wide) {
        o.done = true; r.vfront += r.v * r.v * 0.026; r.events.push({ type: 'bump', hard: r.v > 9 });
      } else if (Math.abs(o.x - r.x) < o.k.r) {
        o.done = true;
        if (o.kind === 'hole') { r.vside += (r.x < o.x ? 1 : -1) * r.v * 0.26; r.vfront += r.v * 0.12; r.events.push({ type: 'hole' }); }
        else if (r.safe <= 0) {
          r.vfront += 1.2 + r.v * 0.25; r.vside += 1.5; r.v *= 0.25; r.a = 0; r.safe = 1; r.events.push({ type: 'crash', thing: o });
        }
      } else if (o.kind !== 'hole') o.done = true;
    });

    var tilt = Math.sqrt(r.side * r.side + r.front * r.front), over = tilt - brim(r.soup);
    r.spilling = over > 0 ? over : 0;
    if (over > 0) r.soup = Math.max(0, r.soup - over * SPILL * dt);
    if (r.s >= r.lv.length) { r.over = true; r.stars = stars(r); r.events.push({ type: 'over' }); }
  }
  // The gauge shows whole per cent, so the stars use the same number.
  function percent(r) { return Math.round(r.soup * 100); }
  function stars(r) {
    if (percent(r) < NEED * 100) return 0;
    return r.t > r.lv.par ? 1 : percent(r) >= FULL * 100 ? 3 : 2;
  }

  // The first spill brings a street cat running, and every tenth of the pot after that one more.
  // They are only there for the fun of it: no points, no stars.
  var CATS = 6;
  function cats(r) { var lost = 100 - percent(r); return lost < 2 ? 0 : Math.min(CATS, 1 + Math.floor(lost / 10)); }

  // Points for the leaderboard: 10 for every per cent of soup, 100 for every second under par.
  function speedPoints(lv, t) { return Math.max(0, Math.round((lv.par - t) * 100)); }
  function points(r) { return percent(r) * 10 + speedPoints(r.lv, r.t); }

  var api = { cats: cats, CATS: CATS, points: points, speedPoints: speedPoints, VMAX: VMAX, NEED: NEED, FULL: FULL, LEVELS: LEVELS, newRun: newRun, step: step, brim: brim, stars: stars, percent: percent, curveAt: curveAt, hillAt: hillAt, SIDE_K: SIDE_K };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
