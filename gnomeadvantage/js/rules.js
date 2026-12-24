/* Gnome Advantage: the rules, no DOM. Free kicks in the garden, past a wall of gnomes and a dog in goal.
 * Metres: x to the right (0 = middle of the goal), y up, z from the kick (0) to the goal line (DEEP).
 * A kick is one curve: where it ends in the goal (x, y) and how much it bends. The dog runs to where the
 * ball SEEMS to be going, so a curl fools it, and between kicks it waits where the last goals went in. */
(function (root) {
  'use strict';
  var DEEP = 18, GOAL = 3.6, BAR = 2.6, BALL = 0.24, STEP = 1 / 120, FLIGHT = 0.95, LOFT = 0.45, BEND = 3, DOG_Z = 17.4;
  var DOG = { react: 0.24, wide: 0.9, mid: 0.7, tall: 1.72 }, PUP = { wide: 0.62, mid: 0.45, tall: 0.85 };
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* A stage, as in levels.js: { b: x of the ball, v: speed of the dog, g: [[kind, x, z, phase]] gnomes,
   *   m: [swing, speed] the wall marches, p: 1 a puppy helps, c: [x, y] the cowbell }
   * Kinds: s small, t tall hat, j jumper, w wide (with a wheelbarrow). */
  var KIND = { s: { w: 0.34, body: 0.72, h: 1.35 }, t: { w: 0.34, body: 0.8, h: 2.25 }, j: { w: 0.34, body: 0.72, h: 1.35 }, w: { w: 0.72, body: 0.8, h: 1.4 } };
  function gnomeAt(st, g, t) {
    var x = g[1], up = 0;
    if (st.m) x += st.m[0] * Math.sin(t * st.m[1]);
    if (g[0] === 'j') up = Math.max(0, Math.sin(t * 2.7 + (g[3] || 0))) * 1.05;
    return { x: x, y: up, z: g[2] };
  }
  function pupAt(st, t) { return 2.1 * Math.sin(t * 1.15); }

  // kick: { x, y, bend }
  function at(st, k, u) { return { x: st.b + (k.x - st.b) * u + k.bend * 4 * u * (1 - u), y: Math.max(BALL, k.y * u + LOFT * 4 * u * (1 - u)), z: DEEP * u }; }
  // Is the ball in this gnome? The hat gets thinner towards the tip.
  function hits(st, g, p, t) {
    var q = gnomeAt(st, g, t), k = KIND[g[0]], y = p.y - q.y, half;
    if (y < -BALL * 0.7 || y > k.h + BALL * 0.5) return false;
    half = y <= k.body ? k.w : k.w * 0.85 * (1 - (y - k.body) / (k.h - k.body));
    return Math.abs(p.x - q.x) < Math.max(0, half) + BALL * 0.75;
  }
  function start(st, k, home) { return { u: 0, k: k, dog: home, p: at(st, k, 0), done: null, ev: [] }; }
  // One step. time: the clock of the stage. s.done: 'goal', 'dog', 'pup', 'gnome', 'post' or 'wide'.
  function step(st, s, time) {
    if (s.done) return;
    var old = s.p.z, k = s.k, u, p, i, to;
    s.u = u = Math.min(1, s.u + STEP / FLIGHT); s.p = p = at(st, k, u);
    for (i = 0; i < st.g.length; i++) if (old < st.g[i][2] && p.z >= st.g[i][2] && hits(st, st.g[i], p, time)) { s.done = 'gnome'; s.who = i; return; }
    if (u * FLIGHT > DOG.react) {      // it follows the way the ball is heading right now
      to = clamp(p.x + ((k.x - st.b) + k.bend * 4 * (1 - 2 * u)) * (1 - u), -GOAL + 0.3, GOAL - 0.3);
      s.dog += clamp(to - s.dog, -st.v * STEP, st.v * STEP);
    }
    if (old < DOG_Z && p.z >= DOG_Z) {
      if (block(p, s.dog, DOG)) { s.done = 'dog'; return; }
      if (st.p && block(p, pupAt(st, time), PUP)) { s.done = 'pup'; return; }
    }
    if (u >= 1) {
      var ax = Math.abs(p.x);
      if (ax < GOAL - BALL * 0.6 && p.y < BAR - BALL * 0.6) { s.done = 'goal'; s.bell = !!st.c && Math.hypot(p.x - st.c[0], p.y - st.c[1]) < 0.62; s.top = p.y > 1.9; }
      else if (ax < GOAL + BALL && p.y < BAR + BALL) s.done = 'post';
      else s.done = 'wide';
    }
  }
  function block(p, x, d) { var a = (p.x - x) / (d.wide + BALL), b = (p.y - d.mid) / d.tall; return a * a + b * b < 1; }
  function run(st, k, home, time) { var s = start(st, k, home); while (!s.done) { step(st, s, time); time += STEP; } return s; }

  // ---------- a round ----------
  function create(stages) { return { stages: stages, at: 0, hearts: 3, home: 0, bells: 0, row: 0, bestRow: 0, bent: 0, saved: 0, kicks: 0, points: 0, over: false, won: false }; }
  function stage(g) { return g.stages[Math.min(g.at, g.stages.length - 1)]; }
  // The dog remembers: it waits part of the way to where the last ball went.
  function learn(home, x) { return clamp(home * 0.35 + clamp(x, -GOAL, GOAL) * 0.42, -1.9, 1.9); }
  function count(g, s) {
    var r = { back: false }; if (g.over) return r;
    g.kicks++; g.home = learn(g.home, s.k.x);
    if (s.done === 'goal') {
      g.at++; g.row++; g.bestRow = Math.max(g.bestRow, g.row); g.points += s.bell ? 150 : 100; if (Math.abs(s.k.bend) > 1.2) g.bent++;
      if (s.bell) { g.bells++; if (g.hearts < 3) { g.hearts++; r.back = true; } }
      if (g.at >= g.stages.length) { g.over = g.won = true; g.points += g.hearts * 100; }
    } else { g.row = 0; if (s.done === 'dog') g.saved++; g.hearts--; if (!g.hearts) g.over = true; }
    return r;
  }
  function mirror(st) {
    var o = { b: -st.b, v: st.v, g: st.g.map(function (g) { return [g[0], -g[1], g[2], g[3] || 0]; }), c: [-st.c[0], st.c[1]] };
    if (st.m) o.m = [-st.m[0], st.m[1]];
    if (st.p) o.p = 1;
    return o;
  }
  // The day's round: eight free kicks from the levels, easy ones first, half of them mirrored.
  function daily(levels, seed) {
    var r = rng(seed), out = [], used = {};
    [[2, 6], [4, 12], [6, 12], [12, 18], [12, 18], [18, 24], [20, 28], [24, 30]].forEach(function (z) {
      var l, s, key; do { l = z[0] + Math.floor(r() * (z[1] - z[0])); s = Math.floor(r() * levels[l].length); key = l + ':' + s; } while (used[key]);
      used[key] = true; out.push(r() < 0.5 ? mirror(levels[l][s]) : levels[l][s]);
    });
    return out;
  }
  var api = { DEEP: DEEP, GOAL: GOAL, BAR: BAR, BALL: BALL, STEP: STEP, FLIGHT: FLIGHT, BEND: BEND, LOFT: LOFT, DOG_Z: DOG_Z, KIND: KIND, rng: rng, clamp: clamp, gnomeAt: gnomeAt, pupAt: pupAt, at: at, start: start, step: step, run: run,
    create: create, stage: stage, learn: learn, count: count, mirror: mirror, daily: daily };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : this);
