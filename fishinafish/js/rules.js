/* Fish in a Fish rules, no DOM. Sizes are half lengths in centimetres.
 * Every fish eats smaller fish, and what it ate stays in its belly. A fish with a fish in it is
 * worth far more than two loose ones, and a fish in a fish in a fish more still. So it pays to
 * wait for others to eat, but each meal makes them bigger, and soon they can eat you. */
(function (root) {
  'use strict';
  var TIME = 120, HEARTS = 3, SPEED = 6.6, CAN = 0.92, TAPS = 8;
  var MULT = [1, 3, 8, 20, 50, 100];                  // by how many fish are inside the one you eat
  var ZONES = [{ name: 'The pond', from: 0 }, { name: 'The reef', from: 7 }, { name: 'The open sea', from: 22 }, { name: 'The deep', from: 60 }];
  var SMALL = ['minnow', 'gold', 'stripe', 'puff'], BIG = ['piranha', 'tuna', 'angler', 'shark'];

  function newRun(opts) {
    opts = opts || {};
    var run = { x: 0, y: 0, r: 2, vx: 0, vy: 0, dir: 1, time: TIME, t: 0, score: 0, hearts: HEARTS, eaten: 0, deepest: 0, zone: 0, safe: 2, fish: [], belly: null, over: false, events: [],
      rnd: opts.rnd || Math.random, view: opts.view || { w: 6.5, h: 13 } };
    for (var i = 0; i < 90 && run.fish.length < target(run); i++) spawn(run, true);
    return run;
  }
  function target(run) { return Math.min(54, Math.round(run.view.w * run.view.h * 0.42) + 8); }
  function between(run, a, b) { return a + run.rnd() * (b - a); }
  function make(run, k, x, y) {
    var big = k > 1, list = big ? BIG : SMALL;
    return { r: k * run.r, kind: list[Math.min(3, Math.floor(run.rnd() * (big ? 2 + run.zone : 4)))], x: x, y: y, vx: 0, vy: 0, dir: run.rnd() < 0.5 ? -1 : 1, inside: null, depth: 0,
      hungry: run.rnd() < 0.72, full: between(run, 0, 2), a: run.rnd() * 6.28, turn: 0, chase: false, pace: between(run, 0.75, 1.15) };
  }
  function spawn(run, inside) {
    var X = run.view.w * 1.7 * run.r, Y = run.view.h * 1.4 * run.r, x, y, q = run.rnd(), hard = Math.min(1, run.t / 90);
    do { x = between(run, -X, X); y = between(run, -Y, Y); }
    while (inside ? Math.hypot(x, y) < run.r * 4 : Math.abs(x) < run.view.w * run.r * 1.35 && Math.abs(y) < run.view.h * run.r * 1.2);
    var big = 0.17 + 0.13 * hard, k = q < big * 0.35 ? between(run, 1.7, 2.5) : q < big ? between(run, 1.15, 1.6) : q < big + 0.36 ? between(run, 0.55, 0.88) : between(run, 0.24, 0.5);
    var f = make(run, k, run.x + x, run.y + y);
    if (k > 0.5 && run.rnd() < 0.2) { var g = make(run, k * 0.45, 0, 0); f.inside = g; f.depth = 1; if (run.rnd() < 0.2) { g.inside = make(run, k * 0.2, 0, 0); g.depth = 1; f.depth = 2; } }   // some come with their lunch in them
    run.fish.push(f);
  }

  function step(run, dt, ix, iy) {
    if (run.over) return;
    run.t += dt; run.time -= dt;
    if (run.time <= 0) { run.time = 0; return end(run); }
    if (run.belly) { run.belly.t -= dt; if (run.belly.t <= 0) free(run); return; }
    run.safe = Math.max(0, run.safe - dt);
    var v = SPEED * run.r, ease = Math.min(1, dt * 7);
    run.vx += (ix * v - run.vx) * ease; run.vy += (iy * v - run.vy) * ease;
    run.x += run.vx * dt; run.y += run.vy * dt;
    if (Math.abs(run.vx) > v * 0.12) run.dir = run.vx > 0 ? 1 : -1;
    var X = run.view.w * 2 * run.r, Y = run.view.h * 1.7 * run.r, F = run.fish, i, f, keep = 0;
    for (i = 0; i < F.length; i++) swim(run, F[i], dt);
    for (i = 0; i < F.length; i++) {
      f = F[i];
      if (f.gone || Math.abs(f.x - run.x) > X || Math.abs(f.y - run.y) > Y || f.r < run.r * 0.13 || f.r > run.r * 3.4) continue;
      var d = Math.hypot(f.x - run.x, f.y - run.y);
      if (f.r <= run.r * CAN && d < run.r * 0.8 + f.r * 0.45) { eat(run, f); continue; }
      F[keep++] = f;
      if (f.r > run.r * 1.12 && !run.safe && !f.sick && !run.belly && d < f.r * 0.7 + run.r * 0.4) swallowed(run, f);
      if (run.over) return;
    }
    F.length = keep;
    for (i = 0; i < 3 && F.length < target(run); i++) spawn(run, false);
  }
  function swim(run, f, dt) {
    f.full = Math.max(0, f.full - dt); f.turn -= dt; f.sick = Math.max(0, (f.sick || 0) - dt);
    var goal = null, near = 1e9, sp = run.r * 1.7 * f.pace, j, g, dx, dy, d, F = run.fish;
    f.chase = false;
    dx = run.x - f.x; dy = run.y - f.y; d = Math.hypot(dx, dy) || 1;
    if (f.sick) { sp = run.r * 6; goal = [-dx, -dy, d]; }
    else if (f.r <= run.r * CAN && d < run.r * 3 + f.r && !run.safe) { goal = [-dx, -dy, d]; sp = run.r * 3.1 * f.pace; }     // flees from you
    else if (f.hungry && !f.full) {
      if (f.r > run.r * 1.12 && !run.safe && d < run.r * 5.5) { goal = [dx, dy, d]; near = d * 0.8; f.chase = true; sp = run.r * (4.1 + Math.min(1.1, run.t / 90)) * Math.min(1.1, f.pace); }
      for (j = 0; j < F.length; j++) {
        g = F[j]; if (g === f || g.gone || g.r > f.r * 0.72) continue;
        dx = g.x - f.x; dy = g.y - f.y; d = Math.hypot(dx, dy);
        if (d < f.r * 0.7 + g.r * 0.3) { meal(run, f, g); return; }
        if (d < near && d < f.r * 7) { near = d; goal = [dx, dy, d || 1]; f.chase = false; sp = run.r * 3.9 * f.pace; }
      }
    }
    if (!goal) { if (f.turn <= 0) { f.turn = between(run, 1, 3); f.a = (run.rnd() < 0.5 ? 0 : Math.PI) + between(run, -0.5, 0.5); } goal = [Math.cos(f.a), Math.sin(f.a), 1]; }
    var e = Math.min(1, dt * 3.2);
    f.vx += (goal[0] / goal[2] * sp - f.vx) * e; f.vy += (goal[1] / goal[2] * sp - f.vy) * e;
    f.x += f.vx * dt; f.y += f.vy * dt;
    if (Math.abs(f.vx) > run.r * 0.4) f.dir = f.vx > 0 ? 1 : -1;
  }
  function meal(run, f, g) {
    g.gone = true; f.full = between(run, 0.7, 1.7);
    f.r = Math.sqrt(f.r * f.r + g.r * g.r * 0.34);
    if (!f.inside || g.depth + 1 >= f.depth) { f.inside = g; f.depth = Math.min(5, g.depth + 1); }
    run.events.push({ type: 'meal', x: f.x, y: f.y, fish: f });
  }
  function worth(run, f) { return Math.round(10 * MULT[f.depth] * (0.5 + f.r / run.r)); }
  function eat(run, f) {
    var pts = worth(run, f);
    f.gone = true; run.score += pts; run.eaten += f.depth + 1; run.deepest = Math.max(run.deepest, f.depth);
    run.r = Math.sqrt(run.r * run.r + f.r * f.r * 0.24 * (1 + 0.5 * f.depth));
    if (f.depth >= 2) run.time = Math.min(TIME, run.time + 3);
    run.events.push({ type: 'eat', fish: f, depth: f.depth, points: pts, x: f.x, y: f.y });
    var z = 0; ZONES.forEach(function (o, i) { if (run.r >= o.from) z = i; });
    if (z > run.zone) { run.zone = z; run.events.push({ type: 'zone', zone: z }); }
  }
  function swallowed(run, f) {
    run.hearts--;
    run.events.push({ type: 'swallowed', fish: f, hearts: run.hearts });
    if (run.hearts <= 0) { run.eatenBy = f; return end(run); }
    run.belly = { fish: f, taps: 0, need: TAPS, t: 6 };
  }
  // In the belly: each tap tickles. Enough of them and the fish burps you out, with its lunch.
  function tap(run) {
    var b = run.belly; if (!b || run.over) return false;
    b.taps++; run.events.push({ type: 'tickle', taps: b.taps });
    if (b.taps >= b.need) { b.quick = true; free(run); }
    return true;
  }
  function free(run) {
    var b = run.belly, f = b.fish, pts = 0;
    if (b.quick && f.inside) { pts = 30 * f.depth; run.score += pts; run.eaten += f.depth; f.inside = null; f.depth = 0; }
    run.belly = null; run.safe = 2.4; f.sick = 2.5; f.full = 6;
    run.x = f.x + f.dir * (f.r + run.r); run.y = f.y; run.vx = f.dir * run.r * 16; run.vy = 0;
    run.events.push({ type: 'burp', points: pts });
  }
  function end(run) { run.over = true; run.events.push({ type: 'over' }); }
  function size(r) { var d = r * 2; return d < 100 ? Math.round(d) + ' cm' : (d / 100).toFixed(1) + ' m'; }
  function words(depth) { var s = 'A fish'; for (var i = 0; i < depth; i++) s += ' in a fish'; return s; }

  function bot(run, greedy) {
    var best = null, top = 0, ax = 0, ay = 0;
    run.fish.forEach(function (f) {
      var dx = f.x - run.x, dy = f.y - run.y, d = Math.hypot(dx, dy) || 1;
      if (f.r > run.r * 1.12) { var room = f.r + run.r * 2.6; if (d < room && !run.safe) { ax -= dx / d * (room / d); ay -= dy / d * (room / d); } }
      else if (f.r <= run.r * CAN) { var v = (greedy ? 1 : worth(run, f)) / (d + run.r * 2); if (v > top) { top = v; best = [dx / d, dy / d]; } }
    });
    var x = ax || ay ? ax : best ? best[0] : 1, y = ax || ay ? ay : best ? best[1] : 0, n = Math.hypot(x, y) || 1;
    return [x / n, y / n];
  }
  var api = { ZONES: ZONES, MULT: MULT, TIME: TIME, HEARTS: HEARTS, CAN: CAN, KINDS: SMALL.concat(BIG), newRun: newRun, step: step, tap: tap, worth: worth, size: size, words: words, bot: bot, make: make, meal: meal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
