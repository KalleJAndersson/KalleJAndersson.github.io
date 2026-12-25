/* Day for Knight: the rules, without any drawing (also run by tests/ and tools/bot.js).
 *
 * A knight runs by himself. A tap jumps, and every jump flips day and night. Sun islands carry him by day,
 * moon islands by night, castle walls always. So one jump leads to the other kind of island, and a second
 * jump in the air flips back to the same kind.
 *
 * Sizes are in units (the knight is about one unit wide), y points up. The road is made ahead of him from the
 * seed, always so that it can be done: tools/bot.js plans every jump and says so if one is impossible. */
(function (root) {
  'use strict';
  var STEP = 1 / 120, G = 34, JUMP = 12.4, JUMP2 = 11.2, HEARTS = 3, DAY = 0, NIGHT = 1, WALL = 2;

  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // How fast he runs after x units: quick to grow at first, then slower and slower, but it never stops.
  function speed(x) { return 5.3 + 3.4 * x / (x + 420) + x / 750; }
  // Time in the air until he is `rise` above where the jump started.
  function air(rise, v) { return (v + Math.sqrt(Math.max(0, v * v - 2 * G * rise))) / G; }

  function newGame(seed) {
    var g = { r: rng(seed), t: 0, x: 0, y: 0, vy: 0, time: DAY, on: null, jumps: 0, hearts: HEARTS, land: [], things: [], score: 0, coins: 0, chain: 0, mult: 1, most: 1, asleep: 0, flips: 0,
      safe: 0, ride: null, over: false, events: [], made: 0, doubles: 0, clean: 0, longest: 0 };
    g.land.push({ x: -6, y: 0, w: 17, kind: DAY, no: 0 }); g.on = g.land[0];
    while (g.land.length < 8) add(g);
    return g;
  }

  // ---------- the road ----------
  function coin(g, x, y, kind) { g.things.push({ type: 'coin', x: x, y: y, kind: kind }); }
  function between(g, a, b) { return a + g.r() * (b - a); }
  function add(g) {
    var last = g.land[g.land.length - 1], end = last.x + last.w, v = speed(end), n = ++g.made, tight = Math.min(1, end / 900), p, i, k, T, rise, gap, len, t, x, y;
    var roll = g.r(), two = false, bell = false, wall = false;
    if (n > 3 && last.kind !== WALL) { if (n === 4 || roll < 0.24 + tight * 0.12) two = true; else if (n === 9 || (n > 9 && roll < 0.56)) wall = true; else if (n === 15 || (n > 15 && roll < 0.68)) bell = true; }

    if (bell) {      // the island simply goes on as the other kind: a bell on the seam flips the time, so do not jump there
      len = v * between(g, 1.15, 1.5); p = { x: end, y: last.y, w: len, kind: 1 - last.kind, no: n, seam: true };
      g.things.push({ type: 'bell', x: end, y: last.y, kind: p.kind }); last.w += v * 0.5; p.x += v * 0.5; g.things[g.things.length - 1].x = p.x;
      for (i = 0; i < 4; i++) coin(g, p.x + v * (0.16 + i * 0.13), p.y + 0.7, p.kind);
      g.land.push(p); return p;
    }
    rise = between(g, -1.7, two ? 2.2 : 1.25); if (last.y + rise > 6) rise = -Math.abs(rise); if (last.y + rise < -5) rise = Math.abs(rise) * 0.7;
    T = air(Math.min(rise, 1.9), JUMP);
    if (two) { t = 0.36; y = JUMP * t - G * t * t / 2; T = t + air(rise - y, JUMP2); gap = v * T * between(g, 0.62, 0.7 + tight * 0.08); } else gap = v * T * between(g, 0.42, 0.62 + tight * 0.12);
    len = Math.max(2.6, v * T - gap) + v * between(g, 0.62 - tight * 0.17, 1.15 - tight * 0.4);
    p = { x: end + gap, y: last.y + rise, w: len, no: n };
    p.kind = wall ? WALL : last.kind === WALL ? (g.r() < 0.5 ? DAY : NIGHT) : two ? last.kind : 1 - last.kind; p.two = two;
    if (two) g.doubles++;
    if (wall) {      // long, with creatures that only bite in their own time: come through while they sleep
      p.w += v * (0.9 + g.r() * 0.7); k = g.r() < 0.5 ? DAY : NIGHT; g.things.push({ type: 'foe', x: p.x + p.w - v * between(g, 0.5, 0.75), y: p.y, kind: k });
      if (end > 420 && g.r() < 0.5) { p.w += v * 1.25; g.things.push({ type: 'foe', x: p.x + p.w - v * 0.5, y: p.y, kind: 1 - k }); }
    }
    // coins along the way that works, each in the colour of the time it is there: the arc shows the jumps
    x = end - v * 0.1; if (last.kind !== WALL && !wall) {
      if (two) {
        for (i = 1; i <= 2; i++) { t = i * 0.13; coin(g, x + v * t, last.y + 0.7 + JUMP * t - G * t * t / 2, 1 - last.kind); }
        y = JUMP * 0.36 - G * 0.36 * 0.36 / 2; for (i = 1; i <= 3; i++) { t = i * 0.17; coin(g, x + v * (0.36 + t), last.y + 0.7 + y + JUMP2 * t - G * t * t / 2, last.kind); }
      } else for (i = 1; i <= 4; i++) { t = T * i / 5; coin(g, x + v * t, last.y + 0.7 + JUMP * t - G * t * t / 2, p.kind); }
    }
    if (p.kind !== WALL && g.r() < 0.5) for (i = 0; i < 3; i++) coin(g, p.x + p.w * 0.5 + i * 0.9, p.y + 0.7, p.kind);
    if (n % 26 === 0) g.things.push({ type: 'heart', x: p.x + p.w * 0.6, y: p.y + 0.8, kind: WALL });
    g.land.push(p); return p;
  }
  function solid(g, p) { return p.kind === WALL || p.kind === g.time; }
  function flip(g, why) { g.time = 1 - g.time; g.flips++; g.events.push({ type: 'flip', why: why, x: g.x, y: g.y, time: g.time }); }

  // ---------- what the player does ----------
  function jump(g) {
    if (g.over || g.ride || g.jumps >= 2) return false;
    g.vy = g.jumps ? JUMP2 : JUMP; g.jumps++; g.on = null; flip(g, g.jumps); return true;
  }

  // ---------- a step ----------
  function hurt(g, fell) {
    g.hearts--; g.chain = 0; g.mult = 1; g.clean = 0; g.events.push({ type: 'hurt', fell: fell, x: g.x, y: g.y });
    if (g.hearts <= 0) { g.over = true; g.events.push({ type: 'over' }); return; }
    g.safe = 1.6;
    if (fell) {      // the owl picks him up and puts him down on the next island
      var p = g.land.filter(function (q) { return q.x + q.w > g.x + 0.5 && !q.seam && q.w > 3.4; })[0];
      g.ride = { t: 0, x: g.x, y: Math.max(g.y, p.y - 5), tx: Math.max(g.x, p.x + 0.8), ty: p.y + 1.6, p: p };
    }
  }
  function step(g, dt) {
    if (g.over) return;
    g.t += dt; g.safe = Math.max(0, g.safe - dt);
    if (g.ride) {
      var q = g.ride, k; q.t += dt / 1.05; k = Math.min(1, q.t); k = k * k * (3 - 2 * k); g.x = q.x + (q.tx - q.x) * k; g.y = q.y + (q.ty - q.y) * k + Math.sin(k * 3.14) * 1.4; g.vy = 0;
      if (q.t >= 1) { g.ride = null; g.jumps = 0; g.on = null; g.safe = 1; if (q.p.kind !== WALL && g.time !== q.p.kind) flip(g, 'owl'); }
      return;
    }
    var v = speed(g.x), was = g.y, i, p, o; g.x += v * dt; g.clean += v * dt; g.longest = Math.max(g.longest, g.clean); g.score += v * dt * g.mult * 2;
    if (g.on && (g.x > g.on.x + g.on.w + 0.25 || !solid(g, g.on))) {
      p = g.land[g.land.indexOf(g.on) + 1]; if (p && p.seam && solid(g, p)) g.on = p; else { g.on = null; if (!g.jumps) g.late = 0.09; }
    }
    if (!g.on) {
      g.vy -= G * dt; g.y += g.vy * dt;
      if (g.late > 0) { g.late -= dt; if (g.late <= 0 && !g.jumps) g.jumps = 1; }      // a moment of grace after the edge
      if (g.vy <= 0) for (i = 0; i < g.land.length; i++) {
        p = g.land[i]; if (g.x < p.x - 0.3 || g.x > p.x + p.w + 0.25 || !solid(g, p) || was < p.y - 0.02 || g.y > p.y) continue;
        g.y = p.y; g.vy = 0; g.on = p; g.jumps = 0; g.late = 0; g.events.push({ type: 'land', x: g.x, y: g.y, kind: p.kind }); break;
      }
      if (g.y < low(g) - 7) { hurt(g, true); return; }
    }
    for (i = g.things.length - 1; i >= 0; i--) {
      o = g.things[i]; if (o.x > g.x + 1.4) continue; if (o.x < g.x - 9) { g.things.splice(i, 1); continue; }
      if (o.got) continue; var dx = Math.abs(o.x - g.x), dy = Math.abs(o.y - (g.y + (o.type === 'coin' || o.type === 'heart' ? 0.6 : 0)));
      if (o.type === 'coin' && o.kind === g.time && dx < 0.85 && dy < 1.0) {
        o.got = true; g.coins++; g.chain++; var m = Math.min(10, 1 + Math.floor(g.chain / 12)); if (m > g.mult) { g.mult = m; g.most = Math.max(g.most, m); g.events.push({ type: 'mult', n: m }); }
        g.score += 10 * g.mult; g.events.push({ type: 'coin', x: o.x, y: o.y, kind: o.kind });
      } else if (o.type === 'heart' && dx < 0.9 && dy < 1.2) { o.got = true; if (g.hearts < HEARTS) g.hearts++; else g.score += 250 * g.mult; g.events.push({ type: 'heart', x: o.x, y: o.y }); }
      else if (o.type === 'bell' && g.x >= o.x && g.x < o.x + 0.6 && g.on) { o.got = true; if (g.time !== o.kind) flip(g, 'bell'); g.events.push({ type: 'bell', x: o.x, y: o.y }); }
      else if (o.type === 'foe' && dx < 0.55 && dy < 0.75) {
        if (o.kind === g.time) { if (!g.safe) { o.got = true; hurt(g, false); if (g.over) return; } }
        else if (g.x > o.x) { o.got = o.slept = true; g.asleep++; g.score += 60 * g.mult; g.events.push({ type: 'asleep', x: o.x, y: o.y, points: 60 * g.mult }); }
      }
    }
    while (g.land.length > 2 && g.land[0].x + g.land[0].w < g.x - 12 && g.land[0] !== g.on) g.land.shift();
    while (g.land[g.land.length - 1].x < g.x + 34) add(g);
  }
  function low(g) { var a = 99; g.land.forEach(function (p) { if (p.x < g.x + 8 && p.x + p.w > g.x - 6) a = Math.min(a, p.y); }); return a === 99 ? 0 : a; }

  var R = { STEP: STEP, G: G, JUMP: JUMP, JUMP2: JUMP2, HEARTS: HEARTS, DAY: DAY, NIGHT: NIGHT, WALL: WALL, rng: rng, speed: speed, newGame: newGame, jump: jump, step: step, solid: solid };
  if (typeof module === 'object' && module.exports) module.exports = R; else root.Rules = R;
})(typeof window === 'undefined' ? this : window);
