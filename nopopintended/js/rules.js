/* No Pop Intended: the rules, no DOM. A water bear lives on the skin of a soap bubble.
 *
 * The film is a grid of rows and columns over a ball with radius 1 (y is up). g.film holds how thick it is in every
 * cell: 0 is gone, WET and up lets things slip through. Soap runs down, gathers in the drop at the bottom and dries out.
 * Amounts of soap (bucket, drop, gifts) are counted in "whole bubbles": 0.1 makes the whole film 0.1 thicker.
 *
 * What is fair for the leaderboard is explained in README.md: every bubble meets the same things at the same moments
 * and the same distances, only left or right differs. */
(function (root) {
  'use strict';
  var ROWS = 32, COLS = 64, N = ROWS * COLS, STEP = 1 / 60, PI = Math.PI;
  var WET = 0.8, THIN = 0.13, HOLD = 7, SPLASH = 0.016, DROP_MAX = 0.3, TIME = 42;
  // hot: a warm patch dries the film. wind: pushes soap and bear sideways. ice: slippery, soap runs slower. wash: rain, soap runs faster.
  var PLACES = [
    { id: 'garden', name: 'Garden party', item: 'seed', big: 'finger' },
    { id: 'kitchen', name: 'Hot kitchen', item: 'pasta', big: 'spoon', hot: 1 },
    { id: 'cactus', name: 'Cactus window', item: 'spine', big: 'cactus', more: 1 },
    { id: 'cat', name: 'Cat on the sofa', item: 'feather', big: 'paw', fluff: 2 },
    { id: 'rain', name: 'Rainy street', item: 'leaf', big: 'umbrella', wash: 1 },
    { id: 'fair', name: 'Windy funfair', item: 'confetti', big: 'candy', wind: 1 },
    { id: 'winter', name: 'Winter night', item: 'flake', big: 'icicle', ice: 1 },
    { id: 'sky', name: 'Above the clouds', item: 'star', big: 'beak', hot: 1, wind: 0.6 }
  ];
  var GIFTS = {
    bucket: { name: 'Bigger bucket', text: 'Carry more soap' }, feet: { name: 'Quick feet', text: 'All eight of them' },
    honey: { name: 'Honey', text: 'Soap runs down slower' }, cream: { name: 'Hand cream', text: 'The film dries slower' },
    brush: { name: 'Wide brush', text: 'Paint faster and further' }, splash: { name: 'Big splash', text: 'Reaches further, wets more' },
    nerve: { name: 'Nerves of soap', text: 'Black spots hold longer' }, friend: { name: 'A friend', text: 'Mends the bubble with you' }
  };
  var MOST = { friend: 3 };

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function unit(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function gap(a, b) { return Math.acos(Math.max(-1, Math.min(1, dot(a, b)))); }
  function spot(lat, lon) { var c = Math.cos(lat); return [c * Math.sin(lon), Math.sin(lat), c * Math.cos(lon)]; }
  // The way along the ball from a towards b, length 1.
  function toward(a, b) { var d = dot(a, b), v = [b[0] - a[0] * d, b[1] - a[1] * d, b[2] - a[2] * d], l = Math.sqrt(dot(v, v)); return l < 1e-5 ? [0, 0, 0] : [v[0] / l, v[1] / l, v[2] / l]; }
  function walk(a, v, d) { return unit([a[0] + v[0] * d, a[1] + v[1] * d, a[2] + v[2] * d]); }

  // ---------- the grid: row 0 is the top ----------
  var CELL = [], AREA = new Float32Array(ROWS), DY = PI / ROWS, DX = 2 * PI / COLS;
  (function () {
    for (var r = 0; r < ROWS; r++) { AREA[r] = (Math.cos(r * DY) - Math.cos((r + 1) * DY)) / 2 / COLS; for (var c = 0; c < COLS; c++) CELL.push(spot(PI / 2 - (r + 0.5) * DY, (c + 0.5) * DX)); }
  })();
  // Calls f(cell, distance) for the cells within `reach` of p.
  function near(p, reach, f) {
    var th = Math.acos(Math.max(-1, Math.min(1, p[1]))), r0 = Math.max(0, Math.floor((th - reach) / DY)), r1 = Math.min(ROWS - 1, Math.floor((th + reach) / DY)), least = Math.cos(reach);
    for (var r = r0; r <= r1; r++) for (var c = 0, i = r * COLS; c < COLS; c++, i++) { var d = dot(CELL[i], p); if (d >= least) f(i, Math.acos(Math.min(1, d)), r); }
  }
  // How thick the film is on average within `reach` of p. A cell always counts, however small the reach.
  function wetness(g, p, reach) { var s = 0, a = 0; near(p, Math.max(reach, 0.11), function (i, d, r) { s += g.film[i] * AREA[r]; a += AREA[r]; }); return a ? s / a : 1; }
  function paint(g, p, reach, soap) {
    var w = 0; near(p, reach, function (i, d, r) { w += AREA[r] * soft(d / reach); }); if (!w) return;
    near(p, reach, function (i, d, r) { g.film[i] = Math.min(2, g.film[i] + soap * soft(d / reach) / w); });
  }
  function soft(k) { k = 1 - k * k; return k > 0 ? 0.15 + 0.85 * k : 0; }
  function whole(g) { var s = 0; for (var i = 0; i < N; i++) s += g.film[i] * AREA[(i / COLS) | 0]; return s; }

  // ---------- a round ----------
  function newGame(seed) {
    var g = { rand: rng(seed), seed: seed, t: 0, place: 0, clock: 0, score: 0, over: false, choice: null, film: new Float32Array(N), black: new Float32Array(N), worst: null,
      drop: 0.1, bucket: 0.05, pos: spot(0.35, 0), vel: [0, 0, 0], mv: [0, 0, 0], pokes: [], fluffs: [], drips: [], inside: [], plan: [], gifts: {}, deck: [], friends: [], sun: null, wind: null,
      slips: 0, torn: 0, tornHere: 0, kicks: 0, saves: 0, clean: 0, cool: 0, lon: 0, events: [], n: 0, scary: false, id: 0 };
    for (var i = 0; i < N; i++) g.film[i] = 0.92 - 0.2 * CELL[i][1];
    start(g); return g;
  }
  function has(g, k) { return g.gifts[k] || 0; }
  function here(g) { return PLACES[(g.place - 1) % PLACES.length]; }
  function sizes(g) { return { bucket: 0.06 * (1 + 0.45 * has(g, 'bucket')), speed: 1.12 * (1 + 0.14 * has(g, 'feet')), brush: 0.3 * (1 + 0.08 * has(g, 'brush')), splash: 0.5 * (1 + 0.28 * has(g, 'splash')), hold: HOLD + 3 * has(g, 'nerve') }; }

  // What a place brings, and when. The heights and the way around from one thing to the next are the same in every
  // round; only the order of the heights and left or right come from the seed.
  function start(g) {
    g.place++; g.clock = 0; g.tornHere = 0; var p = here(g), n = g.place, i, t, plan = [], flip = function () { return g.rand() < 0.5 ? -1 : 1; };
    var many = Math.min(15, 4 + Math.floor(n * 0.65) + (p.more ? 2 : 0)), from = 3, to = TIME - 9, warn = warnTime(n);
    var high = shuffle(g, Array.from({ length: many }, function (_, k) { return [0.95, 0.35, 0.7, -0.1, 1.2, 0.15][k % 6]; }));
    for (i = 0; i < many; i++) { t = from + (to - from) * i / (many - 1 || 1); plan.push({ t: t, type: 'poke', lat: high[i], turn: flip() * [1.1, 2, 0.6][i % 3], warn: warn }); }
    plan.push({ t: TIME - 9.5, type: 'poke', big: true, lat: 0.8, turn: flip() * 1.6, warn: warn + 1.5 });
    var dust = Math.min(9, (n > 1 ? 1 : 0) + Math.floor(n * 0.6) + (p.fluff || 0)); for (i = 0; i < dust; i++) plan.push({ t: 5 + 28 * i / dust, type: 'fluff', lat: [0.6, 0.1, 0.9][i % 3], turn: flip() * 2.2, burr: n > 2 && i % 3 === 2 });
    for (i = 0; i < 3; i++) plan.push({ t: 8 + 11 * i, type: 'drip', lat: [0.5, 0.9, 0.2][i], turn: flip() * 1.4 });
    g.plan = plan.sort(function (a, b) { return a.t - b.t; });
    g.sun = p.hot ? { pos: spot(0.7, g.lon + flip() * 1.5), dir: flip(), power: p.hot } : null; g.wind = p.wind ? { a: g.rand() * 6.28, dir: flip(), power: p.wind } : null;
    g.events.push({ type: 'place', n: n, place: p });
  }
  function warnTime(n) { return Math.max(4.8, 10 - 0.32 * n); }
  function shuffle(g, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(g.rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Gifts are dealt from a pack that holds each kind once, so luck evens out.
  function deal(g) {
    var out = [], keys = Object.keys(GIFTS), guard = 0;
    while (out.length < 3 && guard++ < 60) { if (!g.deck.length) g.deck = shuffle(g, keys.slice()); var k = g.deck.pop(); if (out.indexOf(k) < 0 && has(g, k) < (MOST[k] || 5)) out.push(k); }
    return out;
  }
  function choose(g, k) {
    if (!g.choice || g.choice.indexOf(k) < 0) return false;
    g.choice = null; g.gifts[k] = has(g, k) + 1; if (k === 'friend') g.friends.push({ pos: g.pos.slice(), to: null, load: 0.02, look: g.friends.length, v: [0, 0, 0] });
    g.events.push({ type: 'gift', kind: k }); start(g); return true;
  }
  function add(g, points, type, pos, more) { points *= g.place; g.score += points; var e = { type: type, points: points, pos: pos }; for (var k in more) e[k] = more[k]; g.events.push(e); }

  // ---------- the film ----------
  var flow = new Float32Array(N);
  function film(g, dt) {
    var f = g.film, p = here(g), n = g.place, run = 0.026 * (1 + 0.045 * n) * Math.pow(0.82, has(g, 'honey')) * (p.ice ? 0.6 : p.wash ? 1.3 : 1), dry = 0.0042 * (1 + 0.08 * n + 0.006 * n * n) * Math.pow(0.93, has(g, 'cream')), w = g.wind ? g.wind.power * 0.55 : 0, wx = 0, wz = 0, r, c, i, j, q;
    if (w) { wx = Math.sin(g.wind.a) * w; wz = Math.cos(g.wind.a) * w; }
    flow.fill(0);
    for (r = 0; r < ROWS - 1; r++) {                                    // downwards, over the edge between two rows
      var th = (r + 1) * DY, s = Math.sin(th), co = Math.cos(th), len = s * DX / (4 * PI);
      for (c = 0; c < COLS; c++) {
        i = r * COLS + c; j = i + COLS; var a = (c + 0.5) * DX, v = s + (w ? co * (Math.sin(a) * wx + Math.cos(a) * wz) : 0), h = v > 0 ? f[i] : f[j];
        q = (run * v * h * (0.35 + h) - 0.0035 * (f[j] - f[i]) / DY) * len * dt; flow[i] -= q; flow[j] += q;
      }
    }
    for (r = 2; r < ROWS - 2; r++) {                                    // sideways
      var sr = Math.sin((r + 0.5) * DY), l = DY / (4 * PI);
      for (c = 0; c < COLS; c++) {
        i = r * COLS + c; j = c === COLS - 1 ? r * COLS : i + 1; a = (c + 1) * DX; v = w ? Math.cos(a) * wx - Math.sin(a) * wz : 0; h = v > 0 ? f[i] : f[j];
        q = (run * v * h * (0.35 + h) - 0.0035 * (f[j] - f[i]) / (DX * sr)) * l * dt; flow[i] -= q; flow[j] += q;
      }
    }
    var worst = null, most = 0, hold = sizes(g).hold;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      i = r * COLS + c; h = f[i] + flow[i] / AREA[r] - dry * dt;
      if (g.sun) { var d = dot(CELL[i], g.sun.pos); if (d > 0.82) h -= 0.034 * g.sun.power * dt * Math.min(1, (d - 0.82) * 9); }
      if (r > 27 && h > 1) { q = (h - 1) * Math.min(1, dt * 2.5); h -= q; g.drop += q * AREA[r]; }
      f[i] = h < 0 ? 0 : h;
    }
    [0, 1, ROWS - 2, ROWS - 1].forEach(function (r) { var s = 0, c; for (c = 0; c < COLS; c++) s += f[r * COLS + c]; s /= COLS; var k = r % (ROWS - 1) ? 0.3 : 1; for (c = 0; c < COLS; c++) f[r * COLS + c] += (s - f[r * COLS + c]) * k; });
    for (i = 0; i < N; i++) { if (f[i] < THIN) { g.black[i] += dt; if (g.black[i] > most) { most = g.black[i]; worst = i; } } else g.black[i] = Math.max(0, g.black[i] - dt * 6); }
    g.worst = worst === null ? null : { pos: CELL[worst], k: Math.min(1, most / hold) };
    if (g.worst && g.worst.k > 0.62) g.scary = true;
    if (!g.worst && g.scary) { g.scary = false; g.saves++; g.events.push({ type: 'phew' }); }
    if (most >= hold) { g.over = true; g.events.push({ type: 'pop', pos: CELL[worst] }); }
    if (g.drop > DROP_MAX) { g.drop -= 0.07; g.events.push({ type: 'fell' }); }
  }

  // ---------- 1/60 of a second ----------
  function step(g, dt) {
    if (g.over || g.choice) return;
    var z = sizes(g), p = here(g), i, o, k; g.t += dt; g.clock += dt; g.cool = Math.max(0, g.cool - dt);
    // walking: the wish g.mv points along the ball, at most 1 long
    var grip = Math.min(1, dt * (p.ice ? 2.2 : 11)), v = g.vel, wish = g.mv, push = g.wind ? 0.16 * g.wind.power : 0, d;
    for (k = 0; k < 3; k++) v[k] += (wish[k] * z.speed - v[k]) * grip;
    if (g.wind) { g.wind.a += g.wind.dir * dt * 0.1; var side = [Math.sin(g.wind.a), 0, Math.cos(g.wind.a)]; d = dot(side, g.pos); for (k = 0; k < 3; k++) side[k] -= g.pos[k] * d; }
    g.pos = unit([g.pos[0] + (v[0] + (push ? side[0] * push : 0)) * dt, g.pos[1] + (v[1] + (push ? side[1] * push : 0)) * dt, g.pos[2] + (v[2] + (push ? side[2] * push : 0)) * dt]);
    d = dot(v, g.pos); for (k = 0; k < 3; k++) v[k] -= g.pos[k] * d;
    if (g.sun) { g.sun.pos = spot(0.55 + 0.5 * Math.sin(g.clock * 0.13), Math.atan2(g.sun.pos[0], g.sun.pos[2]) + g.sun.dir * dt * 0.13); }

    // the bucket: filled at the drop, poured where the film is thin or something is coming
    g.filling = g.pouring = false;
    if (g.pos[1] < -0.86 && g.drop > 0.001 && g.bucket < z.bucket - 0.0005) { k = Math.min(g.drop, z.bucket - g.bucket, dt * 0.13); g.bucket += k; g.drop -= k; g.filling = true; }
    else if (g.bucket > 0 && g.pos[1] > -0.8) {
      var want = 0.62, reach = z.brush * 0.6;
      for (i = 0; i < g.pokes.length; i++) if (gap(g.pos, g.pokes[i].pos) < g.pokes[i].r + z.brush * 0.55) want = 1.12;
      if (wetness(g, g.pos, reach) < want) { k = Math.min(g.bucket, dt * 0.038 * (1 + 0.5 * has(g, 'brush'))); g.bucket -= k; paint(g, g.pos, z.brush, k * (1 + 0.035 * has(g, 'brush'))); g.pouring = true; }
    }

    while (g.plan.length && g.plan[0].t <= g.clock) {
      o = g.plan.shift(); g.lon += o.turn; k = spot(o.lat, g.lon);
      if (o.type === 'poke') g.pokes.push({ id: ++g.id, pos: k, r: o.big ? 0.27 : 0.15, big: !!o.big, t: 0, warn: o.warn, wet: 0, kind: o.big ? p.big : p.item });
      if (o.type === 'fluff') g.fluffs.push({ id: ++g.id, pos: k, burr: !!o.burr, t: -1.2, full: 0, a: g.rand() * 6.28 });
      if (o.type === 'drip') g.drips.push({ id: ++g.id, pos: k, t: 0 });
      g.events.push({ type: 'coming', what: o.type, big: o.big, burr: o.burr, pos: k });
    }
    for (i = g.pokes.length - 1; i >= 0; i--) {
      o = g.pokes[i]; o.t += dt; o.wet = Math.min(1, wetness(g, o.pos, o.r) / WET); if (o.t < o.warn) continue;
      g.pokes.splice(i, 1);
      if (o.wet >= 1) { g.slips++; if (!o.big) { g.inside.push({ kind: o.kind, id: o.id }); if (g.inside.length > 16) g.inside.shift(); } add(g, o.big ? 60 : 20, 'slip', o.pos, { kind: o.kind, big: o.big, id: o.id }); }
      else { g.torn++; g.tornHere++; near(o.pos, o.r * 1.45, function (j) { g.film[j] *= 0.06 + 0.5 * o.wet * o.wet; }); g.events.push({ type: 'torn', pos: o.pos, big: o.big, kind: o.kind }); }
    }
    for (i = g.drips.length - 1; i >= 0; i--) { o = g.drips[i]; o.t += dt; if (o.t > 4) { g.drips.splice(i, 1); paint(g, o.pos, 0.55, 0.075); g.events.push({ type: 'joined', pos: o.pos }); } }
    for (i = g.fluffs.length - 1; i >= 0; i--) {
      o = g.fluffs[i]; o.t += dt; if (o.t < 0) continue;
      near(o.pos, 0.2, function (j) { k = Math.min(g.film[j], 0.07 * dt * (1 + 0.04 * g.place)); g.film[j] -= k; }); o.full = Math.min(1, o.full + dt / 14);
      o.a += (g.n % 60 === 0 ? 1 : 0) * 0.4; o.pos = walk(o.pos, toward(o.pos, spot(0.4 + 0.5 * Math.sin(o.a + o.id), Math.atan2(o.pos[0], o.pos[2]) + 0.5)), dt * 0.07);
      if (gap(o.pos, g.pos) < 0.19) {
        if (!o.burr) kick(g, i);
        else if (!g.cool) { k = toward(g.pos, o.pos); g.vel = [-k[0] * 2.6, -k[1] * 2.6, -k[2] * 2.6]; d = Math.min(g.bucket, z.bucket * 0.3); g.bucket -= d; g.cool = 0.7; g.events.push({ type: 'ouch', pos: g.pos }); }
      }
    }
    for (i = 0; i < g.friends.length; i++) help(g, g.friends[i], dt, z);
    if (g.n++ % 3 === 0) film(g, dt * 3);
    if (!g.over && g.clock >= TIME && !g.pokes.length && !g.plan.length) {
      if (!g.tornHere) g.clean++; add(g, 50, 'done', null, { clean: !g.tornHere }); if (!g.tornHere) add(g, 50, 'clean', null);
      g.fluffs = []; g.choice = deal(g); g.vel = [0, 0, 0]; g.mv = [0, 0, 0]; g.events.push({ type: 'choice', list: g.choice });
    }
  }
  function kick(g, i) { var o = g.fluffs[i]; g.fluffs.splice(i, 1); g.kicks++; paint(g, o.pos, 0.3, 0.004 + 0.008 * o.full); add(g, o.burr ? 15 : 10, 'kick', o.pos, { burr: o.burr }); }
  // The button: throws a third of the first bucket around, and everything uninvited flies off.
  function canSplash(g) { return !g.over && !g.choice && g.bucket >= SPLASH && !g.cool; }
  function splash(g) {
    if (!canSplash(g)) return false;
    var z = sizes(g), i; g.bucket -= SPLASH; g.cool = 0.6; paint(g, g.pos, z.splash * 0.9, SPLASH * (1.1 + 0.6 * has(g, 'splash')));
    for (i = g.fluffs.length - 1; i >= 0; i--) if (g.fluffs[i].t > -0.3 && gap(g.fluffs[i].pos, g.pos) < z.splash) kick(g, i);
    g.events.push({ type: 'splash', pos: g.pos.slice(), r: z.splash }); return true;
  }
  // The thinnest place on the upper part, looked at in big squares.
  function thinnest(g, from, away) {
    var best = null, low = 9, r, c; for (r = 1; r < 24; r += 2) for (c = (r >> 1) % 2 * 2; c < COLS; c += r < 6 ? 8 : 4) { var i = r * COLS + c, v = g.film[i] + 0.09 * gap(CELL[i], from), k; for (k = 0; away && k < away.length; k++) if (gap(CELL[i], away[k]) < 0.6) v += 0.5; if (v < low) { low = v; best = i; } }
    return { pos: CELL[best], h: g.film[best] };
  }
  function help(g, f, dt) {
    f.t = (f.t || 0) - dt; if (!f.to || f.t <= 0 || gap(f.pos, f.to) < 0.06) { f.to = f.load <= 0.0005 ? spot(-1.3, 0) : thinnest(g, f.pos, g.friends.filter(function (o) { return o !== f && o.to; }).map(function (o) { return o.to; }).concat([g.pos])).pos; f.t = 2.5; }
    var v = toward(f.pos, f.to); f.v = v; if (gap(f.pos, f.to) > 0.05) f.pos = walk(f.pos, v, dt * 0.55);
    if (f.pos[1] < -0.86 && f.load < 0.022) { var k = Math.min(g.drop, dt * 0.05); f.load += k; g.drop -= k; f.t = Math.max(f.t, 0.1); f.to = f.load < 0.021 && g.drop > 0.001 ? spot(-1.3, 0) : null; }
    else if (f.load > 0 && f.pos[1] > -0.5 && wetness(g, f.pos, 0.16) < 0.55) { k = Math.min(f.load, dt * 0.016); f.load -= k; paint(g, f.pos, 0.27, k); }
  }

  // ---------- a computer player: skill 0 to 1. Looks around now and then, and picks what hurts most ----------
  function bot(g, skill, rand, mind) {
    if (g.over) return;
    if (g.choice) { var like = ['friend', 'bucket', 'brush', 'honey', 'feet', 'cream', 'nerve', 'splash'], best = g.choice.slice().sort(function (a, b) { return like.indexOf(a) - like.indexOf(b); }); choose(g, rand() < 0.3 + skill * 0.7 ? best[0] : g.choice[Math.floor(rand() * g.choice.length)]); mind.to = null; return; }
    mind.t = (mind.t || 0) - STEP; var z = sizes(g), full = g.bucket / z.bucket, i, o;
    if (mind.t <= 0 || !mind.to) {
      mind.t = 0.25 + (1 - skill) * 1.5 * rand(); var list = [], sees = 0.45 + skill * 0.55;
      for (i = 0; i < g.pokes.length; i++) { o = g.pokes[i]; if (o.wet < 1.15 && (o.id * 7919 % 100) / 100 < sees && o.t > (1 - skill) * 2) { var left = o.warn - o.t, way = gap(g.pos, o.pos) / z.speed + 0.5; if (o.wet < 1 || o.t > o.warn - 3) list.push({ pos: o.pos, v: way > left + 0.3 ? 0.2 : (o.wet >= 1 ? 0.4 : 3) + 4 / (1 + left) - way * 0.4 }); } }
      if (g.worst) list.push({ pos: g.worst.pos, v: 3 + g.worst.k * 9 - gap(g.pos, g.worst.pos) * 0.5 });
      for (i = 0; i < g.fluffs.length; i++) { o = g.fluffs[i]; list.push({ pos: o.pos, burr: o.burr, v: 1.5 * skill + o.full - gap(g.pos, o.pos) * 0.6 }); }
      o = thinnest(g, g.pos); list.push({ pos: o.pos, v: 2.2 - o.h * 3 });
      list.sort(function (a, b) { return b.v - a.v; }); var top = list[0];
      if (full < 0.12 || (full < 0.45 && top.v < 1.5 && skill > 0.3)) top = { pos: spot(-1.35, 0), fill: true };
      mind.to = top.pos; mind.fill = top.fill; mind.burr = top.burr;
    }
    if (mind.fill && g.filling) { g.mv = [0, 0, 0]; if (full < 0.95) { mind.t = 0.2; return; } }
    if (mind.fill && (full > 0.95 || (g.drop < 0.002 && full > 0.2))) { mind.to = null; mind.fill = false; return; }
    var d = gap(g.pos, mind.to), v = toward(g.pos, mind.to), k = mind.burr && d < z.splash * 0.7 ? 0 : d > 0.09 ? 0.7 + 0.3 * skill : 0; g.mv = [v[0] * k, v[1] * k, v[2] * k];
    if (skill > 0.25) for (i = 0; i < g.fluffs.length; i++) if (g.fluffs[i].burr && gap(g.fluffs[i].pos, g.pos) < z.splash * 0.85) splash(g);
  }

  var api = { ROWS: ROWS, COLS: COLS, STEP: STEP, WET: WET, THIN: THIN, TIME: TIME, DROP_MAX: DROP_MAX, SPLASH: SPLASH, PLACES: PLACES, GIFTS: GIFTS, rng: rng, dot: dot, unit: unit, gap: gap, spot: spot, toward: toward, walk: walk,
    newGame: newGame, step: step, choose: choose, splash: splash, canSplash: canSplash, sizes: sizes, here: here, wetness: wetness, paint: paint, whole: whole, thinnest: thinnest, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : this);
