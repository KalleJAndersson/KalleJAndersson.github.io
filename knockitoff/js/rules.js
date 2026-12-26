/* Knock It Off! The rules: two cats at a table, everything must go over the other cat's edge. No page or canvas here.
 * Units: the table is 10 wide and 15 long. Side 0 sits at the bottom (y = 15), side 1 at the top (y = 0). */
(function (root) {
  'use strict';
  var W = 10, H = 15, STEP = 1 / 240, GOAL = 7, FAST = 27, PAW = 0.98;

  // r size, m weight, slow how quickly it stops, bounce, worth points
  var KINDS = {
    mug:    { r: 0.78, m: 1.3, slow: 0.62, bounce: 0.72, worth: 1 },
    yarn:   { r: 0.74, m: 0.7, slow: 0.26, bounce: 0.95, worth: 1 },
    jar:    { r: 0.88, m: 1.6, slow: 0.6,  bounce: 0.6,  worth: 1 },    // a hard hit breaks it into three cookies
    cookie: { r: 0.5,  m: 0.4, slow: 0.42, bounce: 0.8,  worth: 1 },
    fish:   { r: 0.72, m: 0.9, slow: 0.2,  bounce: 0.85, worth: 2 },    // still alive, swims about on its own
    plant:  { r: 0.95, m: 2.4, slow: 0.8,  bounce: 0.5,  worth: 1 },
    balloon: { r: 1,   m: 0.35, slow: 1.5, bounce: 1,    worth: 1 },    // light, stops soon: it takes several swats
    ice:    { r: 0.72, m: 0.9, slow: 0.03, bounce: 0.97, worth: 1 },    // never slows down
    cake:   { r: 1.08, m: 3,   slow: 0.95, bounce: 0.3,  worth: 3 },
    mouse:  { r: 0.66, m: 0.8, slow: 0.4,  bounce: 0.9,  worth: 2 }     // a wind-up toy that drives by itself
  };
  // posts: [x, y, 'jelly'] kicks things away. susan: a turntable [x, y, radius, turns this fast]. fan: a wind across the
  // table that changes sides. gap: the opening at both ends (GAP if nothing is said).
  // most: how many things at once at most (3 if nothing is said).
  // quick: top speed of the paw; eye: seconds between looks; miss: how badly it aims; back: how well it guards
  var LEVELS = [
    { name: 'Biscuit',   cat: 0, table: 0, things: ['mug', 'yarn'], quick: 4.6, eye: 0.56, miss: 3.49, most: 2 },
    { name: 'Mittens',   cat: 1, table: 0, things: ['mug', 'yarn', 'plant'], quick: 5.3, eye: 0.52, miss: 3.36, most: 2 },
    { name: 'Pickle',    cat: 2, table: 1, things: ['yarn', 'jar', 'mug'], quick: 6, eye: 0.49, miss: 3.25, most: 2, tuna: 1 },
    { name: 'Duchess',   cat: 3, table: 2, things: ['mug', 'plant', 'yarn', 'jar'], quick: 6.6, eye: 0.46, miss: 3.14, most: 2, posts: [[3, 7.5], [7, 7.5]] },
    { name: 'Tofu',      cat: 4, table: 3, things: ['fish', 'yarn', 'mug'], quick: 7, eye: 0.43, miss: 3.06, most: 2, tuna: 1, slip: 0.55 },
    { name: 'Marmalade', cat: 5, table: 1, things: ['jar', 'yarn', 'plant', 'fish'], quick: 7.5, eye: 0.41, miss: 2.98, most: 2, scare: 1 },
    { name: 'Sir Paws',  cat: 6, table: 2, things: ['mug', 'jar', 'fish'], quick: 7.9, eye: 0.39, miss: 2.9, tuna: 1, posts: [[5, 7.5]] },
    { name: 'Noodle',    cat: 7, table: 0, things: ['yarn', 'yarn', 'fish', 'jar'], quick: 8.3, eye: 0.38, miss: 2.82, scare: 1, tuna: 1 },
    { name: 'Zelda',     cat: 8, table: 3, things: ['fish', 'mug', 'jar'], quick: 8.7, eye: 0.36, miss: 2.76, slip: 0.45, posts: [[2.4, 7.5], [7.6, 7.5]] },
    { name: 'Boss Cat',  cat: 9, table: 4, things: ['mug', 'yarn', 'jar', 'fish', 'plant'], quick: 9.2, eye: 0.34, miss: 2.66, scare: 1, tuna: 1 },
    // out and about
    { name: 'Peaches', cat: 10, table: 5, things: ['balloon', 'mug', 'yarn'], quick: 9.6, eye: 0.33, miss: 2.6, tip: 'Swat the balloon again and again' },
    { name: 'Captain Whiskers', cat: 11, table: 6, things: ['fish', 'mug', 'jar'], quick: 10, eye: 0.32, miss: 2.52, fan: 6, tuna: 1, tip: 'The wind changes sides' },
    { name: 'Chef Chili', cat: 12, table: 7, things: ['cake', 'mug', 'jar'], quick: 10.4, eye: 0.3, miss: 2.44, tuna: 1, tip: 'Cake is worth 3!' },
    { name: 'Vinyl', cat: 13, table: 8, things: ['mug', 'yarn', 'jar', 'cake'], quick: 11.1, eye: 0.28, miss: 2.33, susan: [5, 7.5, 2.3, 3], tip: 'The table turns!' },
    { name: 'Frost', cat: 14, table: 3, things: ['ice', 'fish', 'yarn'], quick: 11.3, eye: 0.27, miss: 2.28, scare: 1, tip: 'Ice never slows down' },
    // the cat palace
    { name: 'Professor Purr', cat: 15, table: 7, things: ['mouse', 'yarn', 'jar'], quick: 11.9, eye: 0.26, miss: 2.17, posts: [[2.6, 7.5, 'jelly'], [7.4, 7.5, 'jelly']], tip: 'Jelly kicks, mice drive' },
    { name: 'Luna', cat: 16, table: 8, things: ['balloon', 'ice', 'cake'], quick: 13, eye: 0.23, miss: 1.98, gap: [1.1, 8.9], tuna: 1, tip: 'A wide edge to guard' },
    { name: 'Tango', cat: 17, table: 5, things: ['mouse', 'fish', 'plant'], quick: 13.3, eye: 0.22, miss: 1.93, fan: 9, scare: 1, posts: [[5, 7.5, 'jelly']] },
    { name: 'Count Meowt', cat: 18, table: 6, things: ['mouse', 'jar', 'cake', 'ice'], quick: 14.2, eye: 0.2, miss: 1.76, susan: [5, 7.5, 2.6, -3.2], tuna: 1, scare: 1 },
    { name: 'Queen Cleo', cat: 19, table: 9, things: ['cake', 'mouse', 'ice', 'fish', 'jar'], quick: 16.3, eye: 0.16, miss: 1.39, posts: [[2.2, 7.5, 'jelly'], [7.8, 7.5, 'jelly']], susan: [5, 7.5, 1.7, 3], tuna: 1, scare: 1, tip: 'Bow to the Queen. Then win.' }
  ];
  var GAP = [1.9, 8.1];
  var DUO = { name: '', cat: 5, table: 1, things: ['mug', 'yarn', 'jar', 'fish', 'plant'], tuna: 1, scare: 1 };

  function newGame(level, rand) {
    return { level: level, rand: rand || Math.random, t: 0, score: [0, 0], things: [], events: [], id: 0, cuke: null, tuna: null, gap: level.gap || GAP, wind: 0, quiet: 0, over: false, wait: 0.9, serve: 0, nextScare: 14, nextTuna: 9, bag: [],
      paws: [paw(0), paw(1)] };
  }
  function paw(side) { var y = side ? 1.6 : H - 1.6; return { side: side, x: 5, y: y, tx: 5, ty: y, vx: 0, vy: 0, r: PAW, big: 0, scared: 0, hit: 0, quick: 60 }; }

  function add(g, kind, x, y, vx, vy) {
    var k = KINDS[kind], o = { id: ++g.id, kind: kind, x: x, y: y, vx: vx || 0, vy: vy || 0, r: k.r, m: k.m, a: g.rand() * 6.28, va: (g.rand() - 0.5) * 3, stay: 0, free: 0, side: -1, turn: g.rand() * 6.28, fresh: 0.35 };
    g.things.push(o); return o;
  }
  function serve(g) {
    if (!g.bag.length) g.bag = g.level.things.slice().sort(function () { return g.rand() - 0.5; });
    var to = g.serve ? -1 : 1;       // slides towards the one who just lost a point
    add(g, g.bag.pop(), 5 + (g.rand() - 0.5) * 3, H / 2, (g.rand() - 0.5) * 4, to * (1.6 + g.rand()));
    g.events.push({ type: 'serve' }); g.quiet = 0;
  }
  // How many things may be on the table: more as the match goes on, and when nothing has fallen for a while.
  function wanted(g) { var s = g.score[0] + g.score[1]; return Math.min(g.level.most || 3, 1 + (s >= 4 ? 1 : 0) + (g.quiet > 11 ? 1 : 0)); }

  function hitCircle(o, x, y, r, bounce) {      // something that does not move
    var dx = o.x - x, dy = o.y - y, d = Math.sqrt(dx * dx + dy * dy) || 0.001, over = o.r + r - d;
    if (over <= 0) return 0;
    dx /= d; dy /= d; o.x += dx * over; o.y += dy * over;
    var v = o.vx * dx + o.vy * dy;
    if (v < 0) { o.vx -= (1 + bounce) * v * dx; o.vy -= (1 + bounce) * v * dy; return -v; }
    return 0;
  }
  function limit(o) { var v = Math.sqrt(o.vx * o.vx + o.vy * o.vy); if (v > FAST) { o.vx *= FAST / v; o.vy *= FAST / v; } }

  function movePaw(g, p, dt) {
    p.big = Math.max(0, p.big - dt); p.scared = Math.max(0, p.scared - dt); p.hit = Math.max(0, p.hit - dt);
    var want = PAW * (p.big > 0 ? 1.55 : 1); p.r += (want - p.r) * Math.min(1, dt * 12);
    var tx = p.tx, ty = p.ty, quick = p.quick;
    if (p.scared > 0) { tx = 5; ty = p.side ? 0.2 : H - 0.2; quick = 30; }
    tx = Math.max(p.r * 0.7, Math.min(W - p.r * 0.7, tx));
    ty = p.side ? Math.max(0.2, Math.min(H / 2, ty)) : Math.min(H - 0.2, Math.max(H / 2, ty));
    var dx = tx - p.x, dy = ty - p.y, d = Math.sqrt(dx * dx + dy * dy), go = Math.min(d, quick * dt, d * Math.min(1, dt * 45));
    if (d > 1e-5) { dx *= go / d; dy *= go / d; } else dx = dy = 0;
    p.vx += (dx / dt - p.vx) * 0.35; p.vy += (dy / dt - p.vy) * 0.35; p.x += dx; p.y += dy;
  }
  function smack(g, p, o) {
    var dx = o.x - p.x, dy = o.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 0.001, over = o.r + p.r - d;
    if (over <= 0) return;
    dx /= d; dy /= d; o.x += dx * over; o.y += dy * over;
    var v = (o.vx - p.vx) * dx + (o.vy - p.vy) * dy;
    if (v < 0) {
      var push = -(1 + KINDS[o.kind].bounce * 0.75) * v / (0.75 + o.m * 0.25);
      o.vx += push * dx; o.vy += push * dy; o.va = (g.rand() - 0.5) * Math.min(14, push); limit(o); if (push > 4) o.stay = 0;
      if (push > 1.5) g.events.push({ type: 'hit', x: o.x - dx * o.r, y: o.y - dy * o.r, hard: Math.min(1, push / 24), side: p.side, kind: o.kind });
      if (p.hit < 0.1) p.hit = 0.25;
      if (o.kind === 'jar' && push > 15 && o.fresh <= 0) crack(g, o);
    }
  }
  function crack(g, o) {
    o.gone = true; g.events.push({ type: 'crack', x: o.x, y: o.y });
    var a = Math.atan2(o.vy, o.vx), v = Math.sqrt(o.vx * o.vx + o.vy * o.vy) * 0.75;
    [-0.5, 0, 0.5].forEach(function (k) { add(g, 'cookie', o.x + Math.cos(a + k * 2) * 0.5, o.y + Math.sin(a + k * 2) * 0.5, Math.cos(a + k) * v, Math.sin(a + k) * v); });
  }
  function cukeSpots(c) { var x = Math.cos(c.a), y = Math.sin(c.a); return [[c.x - x * 0.95, c.y - y * 0.95], [c.x, c.y], [c.x + x * 0.95, c.y + y * 0.95]]; }

  function step(g, dt) {
    if (g.over) return;
    g.t += dt; g.quiet += dt; g.wait -= dt;
    var i, j, o, q, p, k;
    if (g.things.length < wanted(g) && g.wait <= 0) { serve(g); g.wait = 0.9; }
    for (i = 0; i < 2; i++) movePaw(g, g.paws[i], dt);
    // tuna: the first paw there grows
    if (g.level.tuna && !g.tuna && g.t > g.nextTuna) { g.tuna = { x: 1.6 + g.rand() * 6.8, y: H / 2, t: 0 }; g.events.push({ type: 'tuna' }); }
    if (g.tuna) {
      g.tuna.t += dt;
      for (i = 0; i < 2 && g.tuna; i++) { p = g.paws[i]; if (Math.hypot(p.x - g.tuna.x, p.y - g.tuna.y) < p.r + 0.35) { p.big = 7; g.events.push({ type: 'big', side: i, x: g.tuna.x, y: g.tuna.y }); g.tuna = null; g.nextTuna = g.t + 15; } }
      if (g.tuna && g.tuna.t > 9) { g.tuna = null; g.nextTuna = g.t + 10; }
    }
    // the cucumber: cats cannot stand it
    if (g.level.scare && !g.cuke && g.t > g.nextScare) { var left = g.rand() < 0.5; g.cuke = { x: left ? -2 : W + 2, y: H / 2 + (g.rand() - 0.5) * 2.4, vx: left ? 1.5 : -1.5, a: g.rand() * 3, t: 0 }; g.events.push({ type: 'cuke' }); }
    if (g.cuke) {
      q = g.cuke; q.t += dt; q.x += q.vx * dt; q.a += dt * 1.5;
      var spots = cukeSpots(q);
      for (i = 0; i < 2; i++) { p = g.paws[i]; for (j = 0; j < 3; j++) if (!p.scared && Math.hypot(p.x - spots[j][0], p.y - spots[j][1]) < p.r * 0.85 + 0.42) { p.scared = 1.3; g.events.push({ type: 'scared', side: i, x: p.x, y: p.y }); } }
      if (q.x < -2.5 || q.x > W + 2.5) { g.cuke = null; g.nextScare = g.t + 13; }
    }
    g.wind = g.level.fan ? g.level.fan * Math.max(-1, Math.min(1, 2.5 * Math.sin(g.t * 0.9))) : 0;
    for (i = 0; i < g.things.length; i++) {
      o = g.things[i]; k = KINDS[o.kind]; o.fresh -= dt; o.free -= dt;
      if (o.gone) continue;
      var slow = Math.exp(-k.slow * (g.level.slip || 1) * dt); o.vx *= slow; o.vy *= slow; o.va *= slow; o.a += o.va * dt;
      if (o.kind === 'fish') { o.turn += (g.rand() - 0.5) * 9 * dt; o.vx += Math.cos(o.turn) * 3.2 * dt; o.vy += Math.sin(o.turn) * 3.2 * dt; }
      if (o.kind === 'mouse') { o.turn += Math.sin(g.t * 1.7 + o.id) * 1.4 * dt; o.vx += Math.cos(o.turn) * 6.5 * dt; o.vy += Math.sin(o.turn) * 6.5 * dt; }
      if (g.wind) o.vx += g.wind / (0.6 + o.m) * dt;
      if (g.level.susan) {                            // carried round by the turntable, and slowly off it
        q = g.level.susan; var rx = o.x - q[0], ry = o.y - q[1];
        if (rx * rx + ry * ry < q[2] * q[2]) { o.vx += (-ry * q[3] - o.vx) * 1.1 * dt + rx * 1.6 * dt; o.vy += (rx * q[3] - o.vy) * 1.1 * dt + ry * 1.6 * dt; o.va += (q[3] - o.va) * dt; }
      }
      // nobody may sit on it: after a while it slides towards your own edge
      var side = o.y > H / 2 ? 0 : 1;
      if (side !== o.side) { o.side = side; o.stay = 0; }
      o.stay += dt;
      if (o.stay > 4) { var pull = Math.min(7, (o.stay - 4) * 2) * dt; o.vy += (side ? -pull : pull); if (o.x < g.gap[0] + o.r) o.vx += pull; if (o.x > g.gap[1] - o.r) o.vx -= pull; }
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.x < o.r) { o.x = o.r; if (o.vx < 0) { bump(g, o, -o.vx); o.vx *= -k.bounce; } o.turn = Math.PI - o.turn; }
      if (o.x > W - o.r) { o.x = W - o.r; if (o.vx > 0) { bump(g, o, o.vx); o.vx *= -k.bounce; } o.turn = Math.PI - o.turn; }
      ends(g, o, k);
      if (g.level.posts) g.level.posts.forEach(function (s) { var soft = s[2] === 'jelly', v = hitCircle(o, s[0], s[1], soft ? 0.8 : 0.62, soft ? 1.35 : 0.95); if (soft && v) limit(o); if (v > (soft ? 0.5 : 1.5)) g.events.push({ type: 'post', jelly: soft, x: s[0], y: s[1], hard: Math.min(1, v / 15) }); });
      if (g.cuke) cukeSpots(g.cuke).forEach(function (s) { hitCircle(o, s[0], s[1], 0.45, 0.8); });
      for (j = 0; j < 2; j++) if (!g.paws[j].scared && !(o.free > 0)) smack(g, g.paws[j], o);
      for (j = 0; j < i; j++) if (!g.things[j].gone) knock(g, o, g.things[j]);
      o.x = Math.max(o.r, Math.min(W - o.r, o.x));
      if (o.x < g.gap[0] || o.x > g.gap[1]) o.y = Math.max(o.r, Math.min(H - o.r, o.y));
      // squeezed into a corner by a paw: it slips out under it
      for (j = 0; j < 2; j++) { p = g.paws[j]; if (!(o.free > 0) && !p.scared && Math.hypot(o.x - p.x, o.y - p.y) < (o.r + p.r) * 0.8) { o.free = 0.3; o.vx = o.x < 5 ? 9 : -9; o.vy = (o.y > H / 2 ? -1 : 1) * (1 + g.rand() * 3); } }
      if (o.y > H + 0.15 || o.y < -0.15) fall(g, o);
      if (g.over) break;
    }
    for (i = g.things.length - 1; i >= 0; i--) if (g.things[i].gone) g.things.splice(i, 1);
  }
  function bump(g, o, v) { if (v > 2) g.events.push({ type: 'bump', x: o.x, y: o.y, hard: Math.min(1, v / 20) }); }
  // The ends of the table: a rim in the corners, open in the middle.
  function ends(g, o, k) {
    var low = o.y > H / 2, edge = low ? H : 0, dir = low ? 1 : -1, d = (edge - o.y) * dir;
    if (d >= o.r) return;
    if (o.x > g.gap[0] && o.x < g.gap[1]) {      // through the opening, past the two corners of the rim
      hitCircle(o, g.gap[0], edge, 0.02, k.bounce); hitCircle(o, g.gap[1], edge, 0.02, k.bounce); return;
    }
    o.y = edge - dir * o.r; if (o.vy * dir > 0) { bump(g, o, Math.abs(o.vy)); o.vy *= -k.bounce; o.turn = -o.turn; }
  }
  function knock(g, a, b) {
    var dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 0.001, over = a.r + b.r - d;
    if (over <= 0) return;
    dx /= d; dy /= d; var all = a.m + b.m;
    a.x += dx * over * b.m / all; a.y += dy * over * b.m / all; b.x -= dx * over * a.m / all; b.y -= dy * over * a.m / all;
    var v = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
    if (v >= 0) return;
    var j = -1.8 * v / all; a.vx += j * b.m * dx; a.vy += j * b.m * dy; b.vx -= j * a.m * dx; b.vy -= j * a.m * dy; limit(a); limit(b);
    if (v < -2) g.events.push({ type: 'bump', x: a.x - dx * a.r, y: a.y - dy * a.r, hard: Math.min(1, -v / 20) });
  }
  function fall(g, o) {
    var by = o.y > H / 2 ? 1 : 0, n = KINDS[o.kind].worth;      // over your edge is a point for the other one
    o.gone = true; g.score[by] = Math.min(GOAL, g.score[by] + n); g.serve = by; g.quiet = 0; g.wait = Math.max(g.wait, 0.7);
    g.events.push({ type: 'fall', by: by, kind: o.kind, x: o.x, y: o.y, vx: o.vx, vy: o.vy, n: n });
    if (g.score[by] >= GOAL) { g.over = true; g.winner = by; g.events.push({ type: 'over', by: by }); }
  }

  // ---------- the other cat ----------
  // Looks at the table now and then, picks the most urgent thing, gets behind it and swats it.
  function mind(side, how) { return { side: side, how: how, t: 0, goal: null, off: 0 }; }
  function think(g, m, dt) {
    var p = g.paws[m.side], up = m.side ? 1 : -1, home = m.side ? 0 : H, how = m.how;
    function dist(y) { return (y - home) * up; }         // how far from my own edge
    m.t -= dt;
    if (m.t <= 0) {
      m.t = how.eye * (0.7 + g.rand() * 0.6); m.goal = null; m.off = (g.rand() - 0.5) * how.miss;
      var best = 1e9;
      g.things.forEach(function (o) {
        var d = dist(o.y), v = -o.vy * up, when = v > 0.5 ? d / v : 3 + d * 0.25;
        if (d > H / 2 + 0.4 && v < 1) return;
        if (when < best) { best = when; m.goal = o; }
      });
      if (!m.goal && g.tuna && how.quick > 9) m.goal = g.tuna;
    }
    p.quick = how.quick;
    var o = m.goal;
    if (!o || o.gone) { p.tx = 5 + m.off * 0.6; p.ty = home + up * 2.1; return; }
    if (o === g.tuna) { p.tx = o.x; p.ty = o.y; return; }
    var d = dist(o.y), late = 0.09, ox = o.x + o.vx * late + m.off * 0.32, oy = o.y + o.vy * late;
    if (g.cuke && Math.hypot(g.cuke.x - ox, g.cuke.y - oy) < 2.2 && how.quick > 14) { p.tx = 5; p.ty = home + up * 2; return; }
    if (d > H / 2 + 0.2) { p.tx = 5 + (o.x - 5) * 0.75 + m.off * 0.4; p.ty = home + up * 1.9; return; }
    if (dist(p.y) < d - 0.35 && Math.abs(p.x - ox) < 1.5) { p.tx = ox; p.ty = oy + up * 1.8; p.quick = how.quick * 1.25; }          // behind it: swat
    else { p.tx = ox; p.ty = home + up * Math.max(0.6, Math.min(2.4, d - 1.9)); }
  }

  function stars(g) { return g.winner !== 0 ? 0 : g.score[1] <= 2 ? 3 : g.score[1] <= 4 ? 2 : 1; }
  // Points for a won match: a clean table counts, later cats are worth more, and quick helps a little.
  function points(n, g) { return 100 + n * 20 + (GOAL - g.score[1]) * 20 + Math.max(0, Math.round(60 - g.t) ) ; }

  var api = { W: W, H: H, STEP: STEP, GOAL: GOAL, PAW: PAW, KINDS: KINDS, LEVELS: LEVELS, DUO: DUO, newGame: newGame, step: step, add: add, mind: mind, think: think, cukeSpots: cukeSpots, stars: stars, points: points };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
