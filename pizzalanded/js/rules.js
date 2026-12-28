/* The Pizza Has Landed: the rules, no DOM. A drone with a pizza on its head flies along a coast, from one hungry customer to the next.
 * Up is minus y and the sea is y = 0. Two motors: left, right, or both. Tilting makes the toppings slide, and so does a hard landing;
 * hot cheese slides more than cold cheese. The coast is made piece by piece from the seed and the number of the customer, and the wind
 * from a list of its own, so everyone who flies a daily or a duel has the same coast and the same weather whatever they do. */
(function (root) {
  'use strict';
  var STEP = 1 / 120, HEARTS = 3, TOPS = 8, GRAV = 215, PUSH = 455, WIDE = 34, LEGS = 24, TALL = 26, SOFT = 62, HARD = 205, SKY = -980;
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function newGame(seed) {
    var g = { seed: seed, t: 0, score: 0, hearts: HEARTS, mult: 1, top: 1, n: 0, blocks: [], pads: [], gulls: [], balloons: [], gifts: [], end: 0, ship: { x: 0, y: -200, vx: 0, vy: 0, a: 0, on: null, turn: 0, safe: 0 }, left: false, right: false,
      tops: [], heat: 1, time: 20, wait: 0, state: 'ready', wind: 0, gust: null, gusts: rng(seed ^ 0x51ab), next: 14, done: 0, feather: 0, full: 0, run: 0, bestRun: 0, hot: 0, saved: 0, id: 0, events: [], over: false };
    var home = { x: -90, w: 210, h: 210, c: 0, home: true, id: ++g.id }; g.blocks.push({ x: -420, w: 300, h: 330, c: 3, id: ++g.id }); g.blocks.push(home); g.end = 150;
    g.start = { x: 10, y: -210, w: 150, kind: 'home', i: 0, t: 0 }; g.ship.x = 10; g.ship.y = -210 - LEGS; g.ship.on = g.start;
    piece(g, 1); piece(g, 2); bake(g); return g;
  }
  function hard(i) { return Math.min(1, (i - 1) / 26); }
  // The coast up to customer number i, and the customer.
  function piece(g, i) {
    var r = rng((g.seed + i * 7919) >>> 0), d = hard(i), x = g.end, k, w, h, n = 1 + Math.floor(r() * 2.2), first = x, kinds = ['roof', 'balcony', 'boat', 'lift'], kind = i === 1 ? 'roof' : i === 2 ? 'boat' : i === 3 ? 'balcony' : kinds[Math.floor(r() * (i < 7 ? 3 : 4))], pad;
    x += 60 + r() * 60;
    for (k = 0; k < n; k++) { w = 110 + r() * 80; h = 110 + r() * (180 + 190 * d); g.blocks.push({ x: x, w: w, h: h, c: Math.floor(r() * 6), roof: Math.floor(r() * 3), id: ++g.id }); x += w + (r() < 0.6 ? 0 : 26 + r() * 40); }
    var pw = Math.round(132 - 58 * d - r() * 10);
    if (kind === 'roof') { x += 70 + r() * 60; w = pw + 34; h = 130 + r() * 200; g.blocks.push({ x: x, w: w, h: h, c: Math.floor(r() * 6), roof: 1, id: ++g.id }); pad = { x: x + w / 2, y: -h, w: pw }; x += w; }
    if (kind === 'balcony') { x += 215 - 45 * d; w = 130 + r() * 50; h = 430 + r() * 130; k = 170 + r() * 170; g.blocks.push({ x: x, w: w, h: h, c: Math.floor(r() * 6), roof: Math.floor(r() * 3), id: ++g.id, balcony: k }); pad = { x: x - (pw * 0.86) / 2, y: -k, w: pw * 0.86 }; x += w; }
    if (kind === 'boat') { x += 130; pad = { x: x + 110, y: -50, w: pw, bob: 4 + 12 * d, drift: d > 0.12 ? 26 + 46 * d : 0, phase: r() * 6 }; x += 300; }
    if (kind === 'lift') { x += 130; pad = { x: x + 70, y: -230 - r() * 90, w: pw * 0.92, bob: 46 + 46 * d, slow: true, phase: r() * 6 }; x += 200; }
    pad.kind = kind; pad.i = i; pad.t = 0; pad.x0 = pad.x; pad.y0 = pad.y; pad.who = (i * 5 + g.seed % 12) % 12; g.pads.push(pad);
    if (i > 2 && r() < 0.35 + 0.65 * d) for (k = 0; k < (d > 0.5 && r() < 0.6 ? 2 : 1); k++) g.gulls.push({ x: first + 260 + r() * 260, y: -330 - r() * 260, x0: 0, v: 0, i: i, phase: r() * 6, id: ++g.id, state: 'sit' });
    if (i > 6 && r() < 0.25 + 0.55 * d) g.balloons.push({ x: first + (pad.x0 - first) * (0.3 + r() * 0.35), y: 0, y0: -470 - r() * 90, amp: 60 + r() * 50, phase: r() * 6, c: Math.floor(r() * 4), id: ++g.id });
    if (r() < 0.75) g.gifts.push({ x: first + (pad.x0 - first) * (0.35 + r() * 0.3), y: -Math.max(320, tallest(g, first, pad.x0) + 90 + r() * 90), i: i, phase: r() * 6, id: ++g.id });
    g.end = x;
  }
  function tallest(g, a, b) { var m = 0; g.blocks.forEach(function (o) { if (o.x < b && o.x + o.w > a) m = Math.max(m, o.h); }); return m; }
  function goal(g) { return g.pads[0]; }
  function bake(g) {
    var p = goal(g), d = hard(p.i), r = rng((g.seed + p.i * 31) >>> 0); g.tops = []; for (var i = 0; i < TOPS; i++) g.tops.push({ u: -0.52 + 1.04 * i / (TOPS - 1) + (r() - 0.5) * 0.08, z: (i % 2 ? 0.4 : -0.4) + (r() - 0.5) * 0.3, v: 0, kind: i % 4 });
    g.heat = 1; g.time = (15 + Math.abs(p.x0 - g.ship.x) / 70) * (1.1 - 0.5 * d);
  }
  function landed(o) { return o.on; }
  function jolt(g, power, side) { var r = Math.sin(g.t * 999 + g.id); g.tops.forEach(function (o, i) { o.v += (side || (((i * 7 + 3) % 5) / 2 - 1) + r * 0.4) * power; }); }

  function loseHeart(g, why) {
    g.hearts--; g.mult = 1; g.run = 0; g.events.push({ type: 'oops', why: why, x: g.ship.x, y: g.ship.y });
    if (g.hearts <= 0) { g.over = true; g.events.push({ type: 'over' }); return; }
    if (why === 'cold') { bake(g); g.events.push({ type: 'pizza' }); return; }
    var p = g.start; g.ship = { x: p.x, y: p.y - LEGS, vx: 0, vy: 0, a: 0, on: p, turn: 0, safe: 1.5 }; g.state = 'new'; g.wait = 0.9; bake(g);
  }
  function deliver(g, p, speed) {
    var n = g.tops.length, soft = speed <= SOFT, base = Math.round((n * 10 + (soft ? 20 : 0)) * (0.4 + 0.6 * g.heat)), pts;
    if (n === TOPS && soft) { g.mult++; g.run++; g.bestRun = Math.max(g.bestRun, g.run); g.top = Math.max(g.top, g.mult); } else { g.run = 0; if (n < TOPS - 2) g.mult = Math.max(1, Math.ceil(g.mult / 2)); }
    pts = base * g.mult; g.score += pts; g.done++; if (soft) g.feather++; if (n === TOPS) g.full++; if (g.heat > 0.6) g.hot++;
    g.events.push({ type: 'landed', x: p.x, y: p.y, points: pts, tops: n, soft: soft, heat: g.heat, mult: g.mult, who: p.who });
    if (g.done % 5 === 0 && g.hearts < HEARTS) { g.hearts++; g.events.push({ type: 'heart' }); }
    g.state = 'eat'; g.wait = 1.35; g.pads.shift(); g.start = p; g.n = p.i; piece(g, p.i + 2);
    // what has been left far behind is taken away
    var far = p.x - 1500; g.blocks = g.blocks.filter(function (o) { return o.x + o.w > far; }); g.gulls = g.gulls.filter(function (o) { return o.x > far; }); g.balloons = g.balloons.filter(function (o) { return o.x > far; }); g.gifts = g.gifts.filter(function (o) { return o.x > far; });
  }
  function movePad(g, p, dt) { p.t += dt; if (!p.bob && !p.drift) { p.vx = p.vy = 0; return; } var w = p.slow ? 0.75 : 1.5, x = p.x0 + (p.drift ? Math.sin(p.t * 0.55 + p.phase) * p.drift : 0), y = p.y0 + Math.sin(p.t * w + p.phase) * p.bob; p.vx = (x - p.x) / dt; p.vy = (y - p.y) / dt; p.x = x; p.y = y; }

  function step(g, dt) {
    if (g.over) return; g.t += dt; var s = g.ship, i, o, d, p = goal(g);
    g.pads.forEach(function (q) { movePad(g, q, dt); }); if (g.start.i) movePad(g, g.start, dt);
    weather(g, dt); birds(g, dt); g.balloons.forEach(function (b) { b.y = b.y0 + Math.sin(g.t * 0.6 + b.phase) * b.amp; }); s.safe = Math.max(0, s.safe - dt);
    if (g.state === 'eat' || g.state === 'new') { s.x += (s.on.vx || 0) * dt; s.y = s.on.y - LEGS; s.a *= 1 - 6 * dt; g.wait -= dt; if (g.wait <= 0) { if (g.state === 'eat') { g.state = 'new'; g.wait = 0.55; bake(g); g.events.push({ type: 'pizza' }); } else g.state = 'ready'; } return; }
    var dir = (g.right ? 1 : 0) - (g.left ? 1 : 0), on = g.left || g.right;
    if (g.state === 'ready') { if (!on) { s.x += (s.on.vx || 0) * dt; s.y = s.on.y - LEGS; return; } g.state = 'fly'; s.on = null; s.vy = -30; g.events.push({ type: 'up' }); }
    g.heat -= dt / g.time; if (g.heat <= 0) { g.heat = 0; loseHeart(g, 'cold'); return; }
    // the motors
    s.a += (dir * 0.4 - s.a) * Math.min(1, dt * (dir ? 5.5 : 4.2)); if (on && s.on) { s.on = null; s.vy = Math.min(s.vy, -20); }
    if (s.on) { s.y = -s.on.h - LEGS; s.vx *= 1 - 6 * dt; s.vy = 0; } else { if (on) { s.vx += Math.sin(s.a) * PUSH * 1.9 * dt; s.vy -= Math.cos(s.a) * PUSH * dt; } s.vy += GRAV * dt; s.vx += g.wind * dt; d = Math.exp(-0.42 * dt); s.vx *= d; s.vy *= Math.exp(-0.2 * dt); }
    if (s.y < SKY) s.vy += (SKY - s.y) * 6 * dt; var was = s.y; s.x += s.vx * dt; s.y += s.vy * dt; if (s.x < g.start.x - 520) s.vx += 300 * dt;
    slide(g, dt); if (touch(g, was, p)) return;
    for (i = g.gifts.length - 1; i >= 0; i--) { o = g.gifts[i]; if (Math.abs(o.x - s.x) < 44 && Math.abs(o.y - s.y) < 46) { g.gifts.splice(i, 1); var add = g.tops.length < TOPS, pts = 25 * g.mult; g.saved++; if (add) g.tops.push({ u: 0, z: 0, v: 0, kind: 1 }); g.score += pts; g.events.push({ type: 'gift', x: o.x, y: o.y, points: pts, add: add }); } }
    for (i = 0; i < g.balloons.length; i++) { o = g.balloons[i]; var bx = s.x - o.x, by = s.y - o.y, r = Math.hypot(bx, by); if (r < 82) { bx /= r; by /= r; d = s.vx * bx + s.vy * by; if (d < 0) { s.vx -= 1.8 * d * bx; s.vy -= 1.8 * d * by; jolt(g, Math.min(1.2, -d / 130), bx); g.events.push({ type: 'boing', x: s.x, y: s.y }); } s.x = o.x + bx * 82; s.y = o.y + by * 82; } }
  }
  function slide(g, dt) {
    var a = Math.sin(g.ship.a) * 2.3 * (0.7 + 0.5 * g.heat) + g.wind * 0.0014, i, o;
    for (i = g.tops.length - 1; i >= 0; i--) {
      o = g.tops[i]; if (Math.abs(a) > 0.5 || Math.abs(o.v) > 0.03) o.v += a * dt; o.v *= Math.exp(-(Math.abs(a) > 0.5 ? 1.5 : 3.6) * dt); o.u += o.v * dt;
      if (Math.abs(o.u) > 1) { g.tops.splice(i, 1); g.events.push({ type: 'drop', x: g.ship.x + o.u * WIDE, y: g.ship.y - TALL, kind: o.kind, v: o.v, left: g.tops.length }); }
    }
  }
  // Everything there is to stand on or bump into.
  function touch(g, was, p) {
    var s = g.ship, foot = s.y + LEGS, i, o, v;
    if (Math.abs(s.x - p.x) < p.w / 2 + 10 && foot >= p.y && was + LEGS <= p.y + 14 + Math.max(0, -p.vy * 0.05) && s.vy > -30) {
      v = s.vy - (p.vy || 0); if (v > HARD || Math.abs(s.a) > 0.62) { crash(g); return true; }
      if (v > SOFT) { jolt(g, (v - SOFT) / 24 + 0.8); for (i = 0; i < 24; i++) slide(g, 1 / 60); } s.on = p; s.vx = s.vy = 0; s.y = p.y - LEGS; deliver(g, p, Math.max(0, v)); return true;
    }
    if (foot > 0) { crash(g, 'splash'); return true; }
    for (i = 0; i < g.blocks.length; i++) {
      o = g.blocks[i]; if (s.x + WIDE < o.x || s.x - WIDE > o.x + o.w || foot < -o.h) continue;
      if (was + LEGS <= -o.h + 8 && s.x + 14 > o.x && s.x - 14 < o.x + o.w) { v = s.vy; if (v > HARD) { crash(g); return true; } if (v > 0) { if (v > SOFT) { jolt(g, (v - SOFT) / 95 + 0.15); g.events.push({ type: 'bump', x: s.x, y: foot }); } if (!s.on) s.on = o; s.vy = 0; s.y = -o.h - LEGS; } continue; }
      if (s.on === o) continue; var side = s.x < o.x + o.w / 2 ? -1 : 1; v = -s.vx * side; if (v > 190) { crash(g); return true; } s.x = side < 0 ? o.x - WIDE - 1 : o.x + o.w + WIDE + 1; if (v > 0) { s.vx = side * Math.max(24, v * 0.55); jolt(g, Math.min(1.2, v / 120), side); if (v > 30) g.events.push({ type: 'bump', x: s.x - side * WIDE, y: s.y }); }
    }
    return false;
  }
  function crash(g, how) { g.events.push({ type: how || 'crash', x: g.ship.x, y: g.ship.y }); loseHeart(g, how || 'crash'); }
  // Gusts: the flags tell a second ahead.
  function weather(g, dt) {
    var o = g.gust; if (!o) { g.wind *= Math.exp(-3 * dt); g.next -= dt; if (g.next <= 0) { var r = g.gusts, d = Math.min(1, g.t / 200); o = g.gust = { t: -1.2, dir: r() < 0.5 ? -1 : 1, power: 55 + 105 * d * (0.6 + 0.4 * r()), long: 1.8 + r() * 1.4 }; g.next = 11 - 4 * d + r() * 6; g.events.push({ type: 'warn', dir: o.dir }); } return; }
    var was = o.t; o.t += dt; if (was < 0 && o.t >= 0) g.events.push({ type: 'gust', dir: o.dir }); if (o.t > 0) g.wind += (o.dir * o.power - g.wind) * Math.min(1, dt * 4); if (o.t > o.long) g.gust = null;
  }
  // A gull sits in the sky until the pizza comes near, dives for it and gets one topping at most.
  function birds(g, dt) {
    var s = g.ship; g.gulls.forEach(function (b) {
      if (b.state === 'sit') { b.y += Math.sin(g.t * 2 + b.phase) * 8 * dt; if (g.state === 'fly' && b.i === goal(g).i && b.x - s.x < 330 && b.x > s.x - 120) { b.state = 'dive'; b.v = 150 + 70 * hard(b.i); b.t = 0; g.events.push({ type: 'gull', x: b.x, y: b.y }); } return; }
      b.t += dt; if (b.state === 'dive') { var dx = s.x - b.x, dy = s.y - TALL - b.y, d = Math.hypot(dx, dy) || 1; b.vx = (b.vx || 0) + (dx / d * b.v - (b.vx || 0)) * dt * 1.7; b.vy = (b.vy || 0) + (dy / d * b.v - (b.vy || 0)) * dt * 1.7; if (d < 36 && g.state === 'fly') { b.state = 'away'; if (g.tops.length) { var o = g.tops.splice(Math.floor(g.tops.length / 2), 1)[0]; b.got = o.kind; g.events.push({ type: 'steal', x: b.x, y: b.y, left: g.tops.length }); } } if (b.t > 4.2 || g.state !== 'fly') b.state = 'away'; }
      else { b.vx = (b.vx || 0) + ((b.vx >= 0 ? 190 : -190) - b.vx) * dt; b.vy = (b.vy || 0) + (-170 - b.vy) * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt;
    }); g.gulls = g.gulls.filter(function (b) { return b.y > -1500; });
  }

  // ---------- a computer player: sharp 0..1 how often it looks and how gently it lands ----------
  function bot(g, sharp, r) {
    if (g.over) return; r = r || Math.random; var o = g.bot || (g.bot = { at: 0 }); if (g.t < o.at) return; o.at = g.t + 0.05 + (1 - sharp) * 0.13;
    g.left = g.right = false; if (g.state === 'eat' || g.state === 'new') return; var s = g.ship, p = goal(g), dx = p.x + (p.vx || 0) * 0.8 - s.x, near = Math.abs(dx) < p.w * 0.45, top = tallest(g, Math.min(s.x, p.x) - 50, Math.max(s.x, p.x) + (p.kind === 'balcony' ? -60 : 20)), cruise = -Math.max(top + 95, -p.y + 110), e = (r() - 0.5) * (1 - sharp);
    if (p.kind === 'balcony' && dx > 0 && dx < 200) { cruise = p.y - 130; if (-cruise < tallest(g, s.x - 40, p.x - 30) + 60) cruise = -tallest(g, s.x - 40, p.x - 30) - 80; }
    var wantX = Math.max(-230, Math.min(230, dx * 0.8)) * (0.62 + 0.38 * sharp), ey = s.y + LEGS - (near ? p.y : cruise), wantY = near ? Math.max(26, Math.min(130, -ey * 0.62)) * (0.92 + (1 - sharp) * 0.75) + (p.vy || 0) : Math.max(-170, Math.min(120, -ey * 1.3)); if (!near && ey > 30) wantX *= 0.2;
    var climb = s.vy > wantY + e * 60, off = wantX - s.vx + e * 60, lean = Math.abs(off) > (near ? 9 : 26);
    if (climb || (lean && Math.abs(off) > 46 && s.vy > wantY - 60 && !near)) { var lop = 0; g.tops.forEach(function (q) { lop = Math.max(lop, q.u * (off > 0 ? 1 : -1)); }); if (lean && Math.abs(s.a) < (lop > 0.55 + 0.4 * (1 - sharp) ? 0.05 : 0.17 + 0.2 * (1 - sharp))) { if (off > 0) g.right = true; else g.left = true; } else g.left = g.right = true; }
  }

  var api = { STEP: STEP, HEARTS: HEARTS, TOPS: TOPS, WIDE: WIDE, LEGS: LEGS, TALL: TALL, SOFT: SOFT, HARD: HARD, rng: rng, newGame: newGame, goal: goal, hard: hard, piece: piece, bake: bake, tallest: tallest, deliver: deliver, step: step, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
