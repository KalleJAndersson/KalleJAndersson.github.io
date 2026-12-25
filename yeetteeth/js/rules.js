/* Yeet the Teeth: rules and physics with no DOM (node yeetteeth/tests/rules.test.js).
 *
 * Two taps: the first stops the swinging arrow (angle), the second stops the
 * pumping meter (power) and the thing flies. It lands in its home (teeth in
 * the glass, cat in its basket...) if it drops in over the rim from above.
 * Walls and the floor bounce it, trampolines kick it up, fans push it sideways,
 * and some homes slide back and forth.
 *
 * The same fixed step runs in the game and in the tests, so a throw that the
 * tests call a hit is a hit on screen too.
 */
(function (root) {
  'use strict';

  var W = 360, H = 640, FLOOR = 600;
  var LAUNCH = { x: 48, y: 548 };
  var G = 900, R = 11, DT = 1 / 120, MAX_T = 7;
  var MIN_A = 12, MAX_A = 80;          // degrees
  var MIN_V = 330, MAX_V = 1010;       // px/s

  // t: thing, into: its home, icon: drawn in the home, tgt: x (middle), y (rim), w (inside), h (depth),
  // amp/period: slides left-right. walls: solid boxes. pads: trampolines (x, y, w). wind: px/s² (+ right).
  var LEVELS = [
    { t: '🦷', into: 'the glass', icon: '🥛', tgt: { x: 250, y: 522, w: 54, h: 46 }, walls: [{ x: 210, y: 568, w: 80, h: 32 }] },
    { t: '🍕', into: 'the box', icon: '📦', tgt: { x: 300, y: 560, w: 64, h: 40 } },
    { t: '🐈', into: 'its basket', icon: '🧺', tgt: { x: 282, y: 330, w: 64, h: 40 }, walls: [{ x: 236, y: 370, w: 96, h: 14 }] },
    { t: '🧦', into: 'the laundry', icon: '🧺', tgt: { x: 296, y: 556, w: 60, h: 44 }, walls: [{ x: 182, y: 420, w: 16, h: 180 }] },
    { t: '🍌', into: 'the bin', icon: '🗑️', tgt: { x: 300, y: 536, w: 52, h: 64 }, wind: -200 },
    { t: '🥚', into: 'the pan', icon: '🍳', tgt: { x: 262, y: 574, w: 66, h: 26, amp: 50, period: 3.2 } },
    { t: '🐟', into: "the penguin's bucket", icon: '🐧', tgt: { x: 300, y: 554, w: 54, h: 46 },
      walls: [{ x: 170, y: 0, w: 16, h: 330 }, { x: 170, y: 430, w: 16, h: 170 }] },
    { t: '🧻', into: 'the toilet', icon: '🚽', tgt: { x: 312, y: 548, w: 62, h: 52 }, walls: [{ x: 200, y: 340, w: 16, h: 260 }],
      pads: [{ x: 110, y: 590, w: 70 }] },
    { t: '🦆', into: 'the bath', icon: '🛁', tgt: { x: 300, y: 300, w: 90, h: 36 }, walls: [{ x: 252, y: 336, w: 100, h: 14 }], wind: 160 },
    { t: '🍩', into: 'the mug', icon: '☕', tgt: { x: 270, y: 560, w: 42, h: 40, amp: 60, period: 2.2 } },
    { t: '🎾', into: "the dog's bowl", icon: '🐕', tgt: { x: 310, y: 572, w: 58, h: 28 }, walls: [{ x: 214, y: 420, w: 146, h: 16 }] },
    { t: '👟', into: 'the shoebox', icon: '📦', tgt: { x: 326, y: 560, w: 56, h: 40 }, walls: [{ x: 220, y: 380, w: 16, h: 220 }],
      pads: [{ x: 150, y: 590, w: 60 }], wind: 80 },
    { t: '🍪', into: 'the jar', icon: '🫙', tgt: { x: 300, y: 250, w: 50, h: 46 }, walls: [{ x: 262, y: 296, w: 80, h: 14 }], wind: -90 },
    { t: '🪥', into: 'the cup', icon: '🥤', tgt: { x: 300, y: 552, w: 42, h: 48, amp: 34, period: 2.6 }, walls: [{ x: 200, y: 470, w: 16, h: 130 }] },
    { t: '🐸', into: 'the pond', icon: '🪷', tgt: { x: 320, y: 574, w: 70, h: 26 }, wind: -300 },
    { t: '🥔', into: 'the pot', icon: '🍲', tgt: { x: 306, y: 556, w: 50, h: 44 },
      walls: [{ x: 150, y: 400, w: 16, h: 200 }, { x: 236, y: 0, w: 16, h: 300 }] },
    { t: '💍', into: 'the teacup', icon: '🍵', tgt: { x: 280, y: 520, w: 34, h: 30 }, walls: [{ x: 250, y: 550, w: 60, h: 50 }] },
    { t: '🧸', into: 'the cot', icon: '🛏️', tgt: { x: 280, y: 380, w: 62, h: 40, amp: 40, period: 3.4 }, walls: [{ x: 150, y: 420, w: 210, h: 14 }] },
    { t: '🐔', into: 'the coop', icon: '🏠', tgt: { x: 290, y: 540, w: 76, h: 60 }, walls: [{ x: 170, y: 360, w: 16, h: 240 }],
      pads: [{ x: 100, y: 590, w: 60 }], wind: 90 },
    { t: '👑', into: 'the cushion', icon: '🟥', tgt: { x: 290, y: 270, w: 44, h: 30, amp: 30, period: 2.8 },
      walls: [{ x: 250, y: 300, w: 80, h: 14 }], wind: -100 },

    // 21-32 (25 Dec 2026): smaller homes, and two or three kinds of trouble at once
    { t: '🧀', into: 'the lunch bag', icon: '🎒', tgt: { x: 300, y: 540, w: 44, h: 60 }, walls: [{ x: 160, y: 380, w: 16, h: 220 }], wind: -140 },
    { t: '🎁', into: 'the cart', icon: '🛒', tgt: { x: 270, y: 556, w: 46, h: 44, amp: 56, period: 2.4 }, walls: [{ x: 150, y: 440, w: 16, h: 160 }] },
    { t: '🌶️', into: 'the pot', icon: '🍲', tgt: { x: 296, y: 400, w: 40, h: 40 }, walls: [{ x: 250, y: 440, w: 92, h: 14 }, { x: 190, y: 0, w: 16, h: 260 }] },
    { t: '🐸', into: 'the bath', icon: '🛁', tgt: { x: 306, y: 556, w: 66, h: 44 }, walls: [{ x: 206, y: 380, w: 16, h: 220 }], pads: [{ x: 110, y: 590, w: 76 }], wind: 40 },
    { t: '🧻', into: 'the basket', icon: '🧺', tgt: { x: 280, y: 270, w: 58, h: 40, amp: 30, period: 2.6 }, walls: [{ x: 230, y: 310, w: 100, h: 14 }], wind: 90 },
    { t: '🥚', into: "the penguin's bucket", icon: '🐧', tgt: { x: 306, y: 552, w: 42, h: 48 }, walls: [{ x: 160, y: 0, w: 16, h: 300 }, { x: 160, y: 400, w: 16, h: 200 }], wind: -80 },
    { t: '🎾', into: 'the shoebox', icon: '📦', tgt: { x: 316, y: 566, w: 48, h: 34 }, walls: [{ x: 230, y: 440, w: 130, h: 14 }, { x: 150, y: 500, w: 14, h: 100 }] },
    { t: '🦷', into: 'the teacup', icon: '🍵', tgt: { x: 290, y: 420, w: 32, h: 30 }, walls: [{ x: 262, y: 450, w: 56, h: 150 }], wind: -160 },
    { t: '🍪', into: 'the jar', icon: '🫙', tgt: { x: 280, y: 552, w: 38, h: 48, amp: 46, period: 2.0 }, walls: [{ x: 180, y: 0, w: 16, h: 360 }] },
    { t: '🐟', into: 'the pond', icon: '🪷', tgt: { x: 318, y: 574, w: 50, h: 26 }, walls: [{ x: 240, y: 360, w: 16, h: 240 }], pads: [{ x: 150, y: 590, w: 70 }], wind: -30 },
    { t: '💍', into: 'the glass', icon: '🥛', tgt: { x: 300, y: 320, w: 40, h: 40 }, walls: [{ x: 262, y: 360, w: 76, h: 14 }, { x: 150, y: 420, w: 16, h: 180 }], wind: 70 },
    { t: '👑', into: 'the cushion', icon: '🟥', tgt: { x: 286, y: 200, w: 38, h: 28, amp: 40, period: 2.4 }, walls: [{ x: 230, y: 228, w: 112, h: 14 }, { x: 150, y: 380, w: 16, h: 220 }], wind: -120 }
  ];

  function targetX(lv, t) {
    var g = lv.tgt;
    return g.amp ? g.x + g.amp * Math.sin(2 * Math.PI * t / g.period) : g.x;
  }
  // The home's sides and bottom are solid, so a throw can clatter off the rim.
  function solids(lv, t) {
    var g = lv.tgt, x = targetX(lv, t);
    var out = (lv.walls || []).slice();
    out.push({ x: x - g.w / 2 - 6, y: g.y, w: 6, h: g.h, rim: true });
    out.push({ x: x + g.w / 2, y: g.y, w: 6, h: g.h, rim: true });
    out.push({ x: x - g.w / 2 - 6, y: g.y + g.h, w: g.w + 12, h: 6, rim: true });
    return out;
  }

  // Swing of the aiming arrow and the power meter while waiting for a tap.
  function aimAngle(tau) { return MIN_A + (MAX_A - MIN_A) * (0.5 - 0.5 * Math.cos(2 * Math.PI * tau / 1.9)); }
  function aimPower(tau) { return 0.5 - 0.5 * Math.cos(2 * Math.PI * tau / 1.3); }

  // angle in degrees, power 0..1, t0 = level clock at release (moves sliding homes).
  function makeShot(lv, angle, power, t0) {
    var a = angle * Math.PI / 180, v = MIN_V + (MAX_V - MIN_V) * power;
    return { x: LAUNCH.x, y: LAUNCH.y, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, t: 0, t0: t0 || 0,
      spin: 0, result: null, bounces: 0, path: [] };
  }

  function step(lv, s) {
    if (s.result) return s;
    var px = s.x, py = s.y;
    s.vx += (lv.wind || 0) * DT; s.vy += G * DT;
    s.x += s.vx * DT; s.y += s.vy * DT; s.t += DT; s.spin += s.vx * DT * 0.05;
    var g = lv.tgt, tx = targetX(lv, s.t0 + s.t);
    // In! It crossed the rim line from above, between the sides.
    if (py <= g.y && s.y > g.y && s.vy > 0 && Math.abs(s.x - tx) < g.w / 2 - 2) { s.result = 'hit'; return s; }
    (lv.pads || []).forEach(function (p) {
      if (py <= p.y - R && s.y > p.y - R && s.x > p.x && s.x < p.x + p.w && s.vy > 0) {
        s.y = p.y - R; s.vy = -Math.max(520, Math.abs(s.vy) * 1.05); s.bounces++; s.boing = s.t;
      }
    });
    solids(lv, s.t0 + s.t).forEach(function (b) {
      var cx = Math.max(b.x, Math.min(s.x, b.x + b.w)), cy = Math.max(b.y, Math.min(s.y, b.y + b.h));
      var dx = s.x - cx, dy = s.y - cy, d2 = dx * dx + dy * dy;
      if (d2 >= R * R) return;
      var d = Math.sqrt(d2) || 0.001, nx = dx / d, ny = dy / d;
      if (d2 === 0) { // centre inside the box: push out the short way
        var l = s.x - b.x, r = b.x + b.w - s.x, u = s.y - b.y, w = b.y + b.h - s.y, m = Math.min(l, r, u, w);
        nx = m === l ? -1 : m === r ? 1 : 0; ny = m === u ? -1 : m === w ? 1 : 0; d = 0;
      }
      s.x += nx * (R - d); s.y += ny * (R - d);
      var vn = s.vx * nx + s.vy * ny;
      if (vn < 0) { s.vx -= 1.5 * vn * nx; s.vy -= 1.5 * vn * ny; s.vx *= 0.9; s.bounces++; }
    });
    if (s.y > FLOOR - R) {
      s.y = FLOOR - R;
      if (s.vy > 0) { s.vy = -s.vy * 0.35; s.vx *= 0.75; s.bounces++; }
      if (Math.abs(s.vy) < 40) s.vy = 0;
      if (Math.abs(s.vx) < 25 && s.vy === 0) s.result = 'miss';
    }
    if (s.x < -60 || s.x > W + 60 || s.y > H + 40 || s.t > MAX_T) s.result = 'miss';
    return s;
  }

  function simulate(lv, angle, power, t0) {
    var s = makeShot(lv, angle, power, t0);
    while (!s.result) step(lv, s);
    return s;
  }

  function stars(throws) { return throws <= 1 ? 3 : throws <= 3 ? 2 : 1; }
  function freshSave() { return { unlocked: 1, stars: {}, plays: 0 }; }
  // A save from when there were fewer levels: whoever had passed the last one can go on.
  function grow(save) {
    while (save.unlocked < LEVELS.length && save.stars[save.unlocked]) save.unlocked++;
    save.done = !!save.stars[LEVELS.length];
    return save;
  }
  function finishLevel(save, n, throws) {
    save.plays++;
    save.stars[n] = Math.max(save.stars[n] || 0, stars(throws));
    save.unlocked = Math.min(LEVELS.length, Math.max(save.unlocked, n + 1));
    if (n === LEVELS.length) save.done = true;
    return save;
  }
  function starTotal(save) { return Object.keys(save.stars).reduce(function (a, k) { return a + save.stars[k]; }, 0); }

  var api = { W: W, H: H, FLOOR: FLOOR, LAUNCH: LAUNCH, R: R, DT: DT, MIN_A: MIN_A, MAX_A: MAX_A, LEVELS: LEVELS,
    targetX: targetX, solids: solids, aimAngle: aimAngle, aimPower: aimPower, makeShot: makeShot, step: step,
    simulate: simulate, stars: stars, freshSave: freshSave, grow: grow, finishLevel: finishLevel, starTotal: starTotal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
