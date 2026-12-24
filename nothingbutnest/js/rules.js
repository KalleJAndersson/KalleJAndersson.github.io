/* Nothing But Nest: the rules, no DOM. Basketball where the ball is a chick and the basket is its nest.
 * The world is 9 wide and 15 high, y points down. A level is a list of nests; one chick at a time is
 * thrown from the seesaw. A miss costs a heart, and a clean one (no rim, "nothing but nest") gives one back. */
(function (root) {
  'use strict';
  var W = 9, H = 15, BALL = 0.38, STEP = 1 / 120, G = 20, RIM = 0.14, HALF = 1.06, FLOOR = 14.1, START_Y = 12.35, LONGEST = 7;
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* A stage (one nest and what is in the way), as it is stored in levels.js:
   * { s: x of the seesaw, n: [x, y, swing, speed], b: [[x1,y1,x2,y2]] branches, m: [[x,y]] mushrooms,
   *   o: [[x,y,swing,speed]] owls that glide from side to side, w: wind } */
  function nestAt(st, t) { var n = st.n; return { x: n[0] + (n[2] ? n[2] * Math.sin(t * n[3]) : 0), y: n[1], vx: n[2] ? n[2] * n[3] * Math.cos(t * n[3]) : 0 }; }
  function owlAt(o, t) { return { x: o[0] + o[2] * Math.sin(t * o[3]), y: o[1] + 0.18 * Math.sin(t * 3), vx: o[2] * o[3] * Math.cos(t * o[3]) }; }

  function ball(st) { return { x: st.s, y: START_Y, vx: 0, vy: 0, t: 0, flying: false, flapped: false, touched: false, inside: false, done: null, ev: [] }; }
  // power 0..1
  function speed(power) { return 9 + 15 * power; }
  function toss(b, angle, power) { var v = speed(power); b.vx = Math.cos(angle) * v; b.vy = Math.sin(angle) * v; b.flying = true; b.t = 0; }
  // One flap for each throw: a tap while the chick is in the air.
  function flap(b) { if (!b.flying || b.flapped || b.done) return false; b.flapped = true; b.vy = Math.min(0, b.vy * 0.25) - 8; b.vx *= 0.8; b.ev.push({ e: 'flap' }); return true; }

  function bounce(b, nx, ny, keep, wallV) {      // n: unit normal towards the chick
    var vx = b.vx - (wallV || 0), dot = vx * nx + b.vy * ny;
    if (dot >= 0) return 0;
    b.vx = (vx - (1 + keep) * dot * nx) * 0.99 + (wallV || 0); b.vy = b.vy - (1 + keep) * dot * ny; return -dot;
  }
  function round(b, x, y, r, keep, v) {
    var dx = b.x - x, dy = b.y - y, d = Math.sqrt(dx * dx + dy * dy), min = r + BALL;
    if (d >= min) return 0;
    if (d < 1e-6) { dy = -1; d = 1; }
    b.x = x + dx / d * min; b.y = y + dy / d * min;
    return bounce(b, dx / d, dy / d, keep, v);
  }
  function line(b, x1, y1, x2, y2, r, keep, v) {
    var dx = x2 - x1, dy = y2 - y1, k = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy)));
    return round(b, x1 + dx * k, y1 + dy * k, r, keep, v);
  }

  // One small step. time: the clock of the stage, which moves nests and owls. b.done: 'in' or 'out'.
  function step(st, b, time) {
    if (!b.flying || b.done) return;
    var n = nestAt(st, time), py = b.y, hit, i;
    b.t += STEP; b.vy += G * STEP; b.vx += (st.w || 0) * STEP; b.x += b.vx * STEP; b.y += b.vy * STEP;
    if (b.x < BALL) { b.x = BALL; if (b.vx < 0) { b.ev.push({ e: 'wall', hard: -b.vx }); b.vx = -b.vx * 0.62; b.touched = true; } }
    if (b.x > W - BALL) { b.x = W - BALL; if (b.vx > 0) { b.ev.push({ e: 'wall', hard: b.vx }); b.vx = -b.vx * 0.62; b.touched = true; } }
    // into the nest: over the edge, on the way down
    if (py <= n.y && b.y > n.y && b.vy > 0 && Math.abs(b.x - n.x) < HALF - 0.12) { b.done = 'in'; b.ev.push({ e: 'in', clean: !b.touched }); return; }
    hit = Math.max(round(b, n.x - HALF, n.y, RIM, 0.45, n.vx), round(b, n.x + HALF, n.y, RIM, 0.45, n.vx));
    if (hit > 0.4) { b.touched = true; b.ev.push({ e: 'rim', hard: hit }); }
    hit = Math.max(line(b, n.x - HALF, n.y + 0.1, n.x - 0.5, n.y + 0.85, 0.08, 0.4, n.vx), line(b, n.x + HALF, n.y + 0.1, n.x + 0.5, n.y + 0.85, 0.08, 0.4, n.vx), line(b, n.x - 0.5, n.y + 0.85, n.x + 0.5, n.y + 0.85, 0.08, 0.4, n.vx));
    if (hit > 0.4) { b.touched = true; b.ev.push({ e: 'wood', hard: hit }); }
    for (i = 0; st.b && i < st.b.length; i++) { hit = line(b, st.b[i][0], st.b[i][1], st.b[i][2], st.b[i][3], 0.17, 0.5); if (hit > 0.4) { b.touched = true; b.ev.push({ e: 'wood', hard: hit }); } }
    for (i = 0; st.m && i < st.m.length; i++) if (round(b, st.m[i][0], st.m[i][1], 0.55, 0.9)) { var v = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, to = Math.max(10.5, v); b.vx *= to / v; b.vy *= to / v; b.touched = true; b.ev.push({ e: 'boing', i: i }); }
    for (i = 0; st.o && i < st.o.length; i++) { var o = owlAt(st.o[i], time); hit = round(b, o.x, o.y, 0.55, 0.6, o.vx); if (hit > 0.2) { b.touched = true; b.ev.push({ e: 'owl', i: i }); } }
    if (b.y > FLOOR - BALL || b.t > LONGEST) { b.done = 'out'; b.ev.push({ e: 'out' }); }
  }
  // A whole throw without a flap; for the bot and the tests.
  function run(st, angle, power, time) { var b = ball(st); toss(b, angle, power); while (!b.done) { step(st, b, time); time += STEP; } return b; }

  // ---------- a round ----------
  function create(stages) { return { stages: stages, at: 0, hearts: 3, clean: 0, row: 0, bestRow: 0, throws: 0, points: 0, over: false, won: false }; }
  function stage(g) { return g.stages[Math.min(g.at, g.stages.length - 1)]; }
  // What a finished throw means. Returns { back: true } when a heart came back.
  function count(g, b) {
    var r = { back: false }; if (g.over) return r;
    g.throws++;
    if (b.done === 'in') {
      g.at++; g.row = b.touched ? 0 : g.row + 1; g.bestRow = Math.max(g.bestRow, g.row); g.points += b.touched ? 100 : 150;
      if (!b.touched) { g.clean++; if (g.hearts < 3) { g.hearts++; r.back = true; } }
      if (g.at >= g.stages.length) { g.over = g.won = true; g.points += g.hearts * 100; }
    } else { g.row = 0; g.hearts--; if (!g.hearts) g.over = true; }
    return r;
  }
  function mirror(st) {
    var f = function (x) { return +(W - x).toFixed(2); }, o = { s: f(st.s), n: [f(st.n[0]), st.n[1], -(st.n[2] || 0), st.n[3] || 0] };
    if (st.b) o.b = st.b.map(function (b) { return [f(b[0]), b[1], f(b[2]), b[3]]; });
    if (st.m) o.m = st.m.map(function (m) { return [f(m[0]), m[1]]; });
    if (st.o) o.o = st.o.map(function (m) { return [f(m[0]), m[1], -m[2], m[3]]; });
    if (st.w) o.w = -st.w;
    return o;
  }
  // The day's round: eight nests from the levels, easy ones first, half of them mirrored.
  function daily(levels, seed) {
    var r = rng(seed), out = [], used = {};
    [[3, 9], [3, 9], [9, 15], [9, 15], [15, 21], [15, 21], [21, 27], [24, 30]].forEach(function (z) {
      var l, s, key; do { l = z[0] + Math.floor(r() * (z[1] - z[0])); s = Math.floor(r() * levels[l].length); key = l + ':' + s; } while (used[key]);
      used[key] = true; out.push(r() < 0.5 ? mirror(levels[l][s]) : levels[l][s]);
    });
    return out;
  }
  var api = { W: W, H: H, BALL: BALL, STEP: STEP, HALF: HALF, RIM: RIM, FLOOR: FLOOR, START_Y: START_Y, rng: rng, nestAt: nestAt, owlAt: owlAt, ball: ball, toss: toss, flap: flap, step: step, run: run, create: create, stage: stage, count: count, mirror: mirror, daily: daily };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : this);
