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
  var SIDE_K = 0.62, STEER_K = 0.016, LONG_K = 0.031, WIND_K = 0.004;
  var SPILL = 1.15;
  var NEED = 0.5, FULL = 0.75;             // soup left: enough to be paid, enough for the third star

  // Routes. Road pieces: s(length) straight, b(length, how sharp -3..3, hill) bend.
  // Things: [distance, x, kind]; kinds are in THINGS (a bike comes towards you from there). par = seconds for the
  // second and third star. ice: [from, to] where brakes, gas and steering hardly bite. wind: [from, to, how hard], - is
  // from the right. soup thick: how fast it calms down, 1 is normal, less is runny.
  var BEND = [0, 0.0035, 0.0065, 0.0105];
  function s(n, hill) { return { n: n, c: 0, h: hill || 0 }; }
  function b(n, k, hill) { return { n: n, c: (k < 0 ? -1 : 1) * BEND[Math.abs(k)], h: hill || 0 }; }
  var THINGS = {
    bump: { wide: true }, hole: { r: 0.36 },
    barrel: { r: 0.42 }, piano: { r: 0.45 }, goose: { r: 0.36, walk: 0.5 },
    cart: { r: 0.5, v: 4.5 }, bike: { r: 0.36, v: -4 }, ducks: { r: 0.4, walk: 0.8, pace: 0.8 }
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
    { who: 'The King', soup: 'Golden soup', color: '#ffcf3a', par: 35, road: [s(40, 2), b(30, 2, 2), b(30, -3), s(50, -3), b(40, 1), s(30), b(28, 3, 3), b(28, -3, -3), s(70)], things: [[60, 0, 'hole'], [130, 0, 'bump'], [150, 0.3, 'cart'], [205, -0.3, 'goose'], [290, 0, 'piano'], [320, 0.3, 'goose']] },

    // Spring, with ducks out for a walk and cyclists who come towards you
    { who: 'The gardener', soup: 'Nettle soup', color: '#5f9f3f', par: 23.5, tip: 'Watch out for bikes!', road: [s(60), b(34, 2), s(60), b(30, -3), s(60)], things: [[130, 0.4, 'bike'], [190, -0.4, 'bike'], [165, -0.3, 'barrel'], [235, 0.35, 'bike']] },
    { who: 'The duck pond', soup: 'Asparagus soup', color: '#b7cf6a', par: 27.5, tip: 'Ducks crossing!', road: [s(50), b(34, 3), s(50), b(30, -2), s(50), b(30, 2), s(40)], things: [[60, 0, 'ducks'], [125, 0, 'ducks'], [200, 0.1, 'ducks'], [150, 0, 'bump'], [262, 0, 'ducks']] },
    { who: 'Grandpa Rolf', soup: 'Porridge', color: '#ead9b8', par: 27.5, tip: 'Porridge is thick and calm', thick: 3, road: [s(30), b(28, 3), s(20), b(28, -3), s(30), b(28, 3), b(28, -3), s(50)], things: [[95, 0, 'bump'], [120, 0.3, 'hole'], [150, -0.3, 'barrel'], [215, 0, 'bump']] },
    { who: 'The wedding', soup: 'Champagne soup', color: '#f6e08a', par: 29, tip: 'Thin and runny!', thick: 0.5, road: [s(50, 2), b(40, 1), s(50, -2), b(36, -2), s(50), b(36, 2), s(60)], things: [[70, 0.35, 'hole'], [150, -0.4, 'bike'], [165, 0, 'bump'], [230, 0, 'ducks'], [290, 0.3, 'barrel']] },
    // Autumn, with gusts of wind from the side
    { who: 'The kite club', soup: 'Apple soup', color: '#d9b93f', par: 27.5, tip: 'Lean against the wind', wind: [[45, 85, 15], [120, 160, -15], [215, 265, 17]], road: [s(96), b(34, 3), s(70), b(30, -2), s(60)], things: [[100, 0.3, 'barrel'], [185, -0.3, 'barrel'], [235, 0, 'bump']] },
    { who: 'The windmill', soup: 'Barley soup', color: '#c9a56b', par: 31, wind: [[60, 105, 17], [170, 215, -18], [270, 310, 18]], road: [s(40, 3), b(34, 2, 3), s(40, 2), b(34, -2, -3), s(50, -3), b(34, 3, -2), s(80)], things: [[80, -0.35, 'hole'], [128, 0, 'ducks'], [195, 0.35, 'bike'], [225, 0, 'bump'], [285, 0.3, 'piano']] },
    { who: 'The witch', soup: 'Swamp soup', color: '#5f7a2f', par: 32, tip: 'A bubbly one, thin and runny!', thick: 0.55, wind: [[55, 90, -14], [225, 265, 15]], road: [s(50), b(30, 2), b(30, -2), s(40), b(30, 3), s(50), b(30, -2), s(60)], things: [[45, 0.3, 'hole'], [130, 0.3, 'goose'], [205, 0, 'bump'], [240, -0.3, 'barrel'], [285, 0.2, 'goose']] },
    { who: 'The harvest fair', soup: 'Stone soup', color: '#8d8a99', par: 38, wind: [[40, 80, 18], [150, 190, -18], [260, 300, 20], [320, 350, -18]], road: [s(60), b(30, 3), b(30, -3), s(60), b(36, 2), s(50), b(30, -3), s(70)], things: [[50, -0.4, 'cart'], [130, 0, 'ducks'], [170, 0.35, 'bike'], [210, 0, 'bump'], [245, 0, 'ducks'], [290, 0.3, 'bike'], [335, -0.2, 'piano']] },
    // Deep winter under the northern lights, with ice on the street
    { who: 'The skating club', soup: 'Lentil soup', color: '#d9743a', par: 27.5, tip: 'Ice! Brake before it', ice: [[72, 95], [170, 200], [255, 275]], road: [s(100), b(30, 3), s(76), b(34, -2), s(60)], things: [[82, 0.35, 'barrel'], [185, -0.35, 'barrel'], [225, 0, 'bump'], [262, 0.3, 'hole']] },
    { who: 'The lighthouse', soup: 'Crab soup', color: '#ef6a4a', par: 33.5, ice: [[40, 65], [130, 165], [235, 265]], wind: [[90, 125, 17], [195, 230, -18]], road: [s(60, 3), b(36, 2, 3), s(60, -3), b(36, -1, 2), s(50, 3), b(30, 3, -3), s(70, -3)], things: [[55, -0.3, 'hole'], [115, 0.35, 'barrel'], [150, 0, 'ducks'], [215, 0.4, 'bike'], [310, 0, 'bump']] },
    { who: 'The night train', soup: 'Hot chocolate', color: '#7a4a30', par: 34.5, tip: 'So thin it is a drink!', thick: 0.45, ice: [[75, 100], [220, 250]], road: [s(60), b(30, 2), s(50), b(30, -3), s(60), b(30, 1), b(30, -2), s(70)], things: [[50, 0.4, 'cart'], [120, 0, 'bump'], [160, 0.3, 'goose'], [235, 0.35, 'bike'], [275, 0, 'ducks'], [330, -0.2, 'barrel']] },
    { who: 'The North Pole', soup: 'Northern lights soup', color: '#58d6b0', par: 46, tip: 'The longest road of all', ice: [[50, 75], [185, 215], [330, 360]], wind: [[95, 135, 18], [240, 280, -20], [380, 415, 18]], road: [s(50, 3), b(30, 2, 3), b(30, -3, 2), s(60, -4), b(36, 1, -4), s(40), b(30, 3, 4), s(50, 2), b(30, -3, -3), b(30, 2, -3), s(60)], things: [[62, 0.3, 'hole'], [110, -0.35, 'barrel'], [150, 0, 'bump'], [200, 0, 'ducks'], [230, 0.4, 'bike'], [265, 0, 'goose'], [310, 0, 'bump'], [345, -0.3, 'piano'], [395, 0.2, 'ducks'], [430, 0.3, 'goose']] }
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

  function iceAt(lv, s) { return (lv.ice || []).some(function (z) { return s >= z[0] && s < z[1]; }); }
  function windAt(lv, s) {                   // a gust swells and dies down again
    var out = 0; (lv.wind || []).forEach(function (z) { if (s > z[0] && s < z[1]) out = z[2] * Math.min(1, 1.6 * Math.sin(Math.PI * (s - z[0]) / (z[1] - z[0]))); });
    return out;
  }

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
    var icy = iceAt(r.lv, r.s), wind = windAt(r.lv, r.s) * r.v / VMAX;
    if (icy) goal *= goal > 0 ? 0.5 : 0.3;
    r.icy = icy; r.wind = wind;
    r.a += (goal - r.a) * Math.min(1, dt * 7);
    r.braking = !hold;
    var ov = r.v, os = r.s;
    r.v = Math.max(0, Math.min(VMAX, r.v + r.a * dt));
    if (r.v === 0 && r.a < 0) r.a = 0;
    r.s += r.v * dt;
    // sideways: a soft spring towards the thumb; hardly any steering when standing still
    var grip = Math.min(1, r.v / 4), bite = icy ? 0.2 : 1, ax = ((want - r.x) * 150 * grip - r.vx * 21 * (icy ? 1.6 : 1)) * bite;
    r.vx += (ax + wind) * dt; r.x = Math.max(-0.85, Math.min(0.85, r.x + r.vx * dt));

    var side = SIDE_K * r.v * r.v * curveAt(r.lv, r.s) + STEER_K * ax - wind * WIND_K;
    var damp = DAMP * (r.lv.thick || 1);
    var front = -LONG_K * (r.v - ov) / dt;
    r.vside += (-W2 * (r.side + side) - damp * r.vside) * dt; r.side += r.vside * dt;
    r.vfront += (-W2 * (r.front - front) - damp * r.vfront) * dt; r.front += r.vfront * dt;

    r.things.forEach(function (o) {
      var was = o.s;
      if (o.k.v) o.s += o.k.v * dt;
      if (o.k.walk) o.x = o.x0 + Math.sin(r.t * (o.k.pace || 1.4) + o.phase) * o.k.walk;
      if (o.done || os > was || r.s < o.s) return;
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

  var api = { cats: cats, CATS: CATS, points: points, speedPoints: speedPoints, VMAX: VMAX, NEED: NEED, FULL: FULL, LEVELS: LEVELS, newRun: newRun, step: step, brim: brim, stars: stars, percent: percent, curveAt: curveAt, hillAt: hillAt, iceAt: iceAt, windAt: windAt, SIDE_K: SIDE_K };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
