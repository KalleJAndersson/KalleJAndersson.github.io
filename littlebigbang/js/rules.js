/* Little Big Bang: rules with no DOM (node littlebigbang/tests/rules.test.js).
 *
 * Everything falls towards the middle. Two of the same kind that touch become the next kind.
 * Two suns make a black hole, which swallows the whole sky and starts a new, more valuable one.
 * The game is over when something that has landed stays outside the ring. */
(function (root) {
  'use strict';
  var LIMIT = 4.7, START = 5.45, PULL = 15, GRACE = 3, STEP = 1 / 240, WAIT = 0.42;
  var KINDS = [
    { name: 'Pebble', r: 0.32 }, { name: 'Snowball', r: 0.43 }, { name: 'Moon', r: 0.56 }, { name: 'Rusty', r: 0.7 }, { name: 'Minty', r: 0.86 },
    { name: 'Home', r: 1.03 }, { name: 'Ringo', r: 1.22 }, { name: 'Stripes', r: 1.42 }, { name: 'Ember', r: 1.64 }, { name: 'Sun', r: 1.88 }
  ];
  var SUN = KINDS.length - 1, COMET = -1, DROPS = [0.3, 0.28, 0.2, 0.14, 0.08], COMET_EVERY = 25;

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function radius(kind) { return kind === COMET ? 0.42 : KINDS[kind].r; }
  function newGame(seed) {
    var g = { rand: rng(seed), t: 0, list: [], score: 0, sky: 1, merges: 0, chain: 0, lastMerge: -9, best: 0, ready: 0, over: false, hole: 0, events: [], next: 0, held: 0, drops: 0, id: 0, danger: 0 };
    g.held = draw(g); g.next = draw(g); return g;
  }
  function draw(g) {
    if (g.drops && g.drops % COMET_EVERY === 0) return COMET;
    var x = g.rand(), k = 0;
    while (k < DROPS.length - 1 && x >= DROPS[k]) x -= DROPS[k++];
    return Math.min(k, 1 + Math.floor(g.drops / 3));      // small ones first
  }
  function add(g, kind, x, y, vx, vy) {
    var b = { id: ++g.id, kind: kind, r: radius(kind), x: x, y: y, px: x, py: y, vx: vx || 0, vy: vy || 0, a: 0, age: 0, out: 0, landed: false, gone: false };
    g.list.push(b); return b;
  }
  // Let go of what you hold, from the direction `angle`.
  function drop(g, angle) {
    if (g.over || g.hole || g.t < g.ready) return null;
    var c = Math.cos(angle), s = Math.sin(angle), b = add(g, g.held, c * START, s * START, -c * 3, -s * 3);
    g.drops++; g.held = g.next; g.next = draw(g); g.ready = g.t + WAIT;
    return b;
  }
  function value(kind) { return (kind + 1) * (kind + 2) / 2; }

  function merge(g, a, b) {
    var kind = (a.kind === COMET ? b.kind : a.kind) + 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, i, o;
    if (a.kind === COMET) { x = b.x; y = b.y; } else if (b.kind === COMET) { x = a.x; y = a.y; }
    a.gone = b.gone = true; g.merges++;
    g.chain = g.t - g.lastMerge < 0.9 ? g.chain + 1 : 1; g.lastMerge = g.t;
    if (kind > SUN) { blackHole(g, x, y); return; }
    var n = add(g, kind, x, y, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2);
    n.r = Math.max(a.r, b.r); n.landed = true; n.a = a.a; g.best = Math.max(g.best, kind);
    var pts = value(kind) * g.sky * Math.min(g.chain, 8); g.score += pts;
    for (i = 0; i < g.list.length; i++) {        // a little push outwards, so piles settle
      o = g.list[i]; if (o === n || o.gone) continue;
      var dx = o.x - x, dy = o.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1, reach = n.r + o.r + 0.8;
      if (d < reach) { var p = 2.2 * (1 - d / reach) + 0.4; o.vx += dx / d * p; o.vy += dy / d * p; }
    }
    g.events.push({ type: 'merge', kind: kind, x: x, y: y, points: pts, chain: g.chain });
  }
  function blackHole(g, x, y) {
    g.hole = 0.0001; g.hx = x; g.hy = y; g.score += 500 * g.sky;
    g.events.push({ type: 'hole', x: x, y: y, points: 500 * g.sky });
  }
  function sweep(g) { var k = 0; for (var i = 0; i < g.list.length; i++) if (!g.list[i].gone) g.list[k++] = g.list[i]; g.list.length = k; }

  function step(g, dt) {
    var L = g.list, i, j, a, b, d, dx, dy, n = L.length;
    g.t += dt;
    if (g.over) return;
    if (g.hole) { swallow(g, dt); return; }
    for (i = 0; i < n; i++) {
      a = L[i]; a.age += dt; a.px = a.x; a.py = a.y;
      var full = radius(a.kind); if (a.r < full) a.r = Math.min(full, a.r + dt * 3.2);
      d = Math.sqrt(a.x * a.x + a.y * a.y) || 1e-6;
      var pull = PULL * Math.min(1, d / 0.7) * dt / d; a.vx -= a.x * pull; a.vy -= a.y * pull;
      a.x += a.vx * dt; a.y += a.vy * dt; a.touch = false;
    }
    for (var pass = 0; pass < 3; pass++) for (i = 0; i < n; i++) {
      a = L[i]; if (a.gone) continue;
      for (j = i + 1; j < n; j++) {
        b = L[j]; if (b.gone) continue;
        dx = b.x - a.x; dy = b.y - a.y; var reach = a.r + b.r, dd = dx * dx + dy * dy;
        if (dd >= (reach + 0.015) * (reach + 0.015)) continue;
        if (a.kind === b.kind ? a.kind !== COMET : a.kind === COMET || b.kind === COMET) { merge(g, a, b); if (g.hole) { sweep(g); return; } if (a.gone) break; continue; }
        a.touch = b.touch = true; if (dd >= reach * reach) continue;
        d = Math.sqrt(dd) || 1e-6; var deep = (reach - d) * 0.6 / d, ma = a.r * a.r, mb = b.r * b.r, wa = mb / (ma + mb), wb = 1 - wa;
        a.x -= dx * deep * wa; a.y -= dy * deep * wa; b.x += dx * deep * wb; b.y += dy * deep * wb;
      }
    }
    sweep(g); n = L.length; g.danger = 0;
    for (i = 0; i < n; i++) {
      a = L[i]; if (a.age === 0) continue;
      a.vx = (a.x - a.px) / dt; a.vy = (a.y - a.py) / dt;
      var v = Math.sqrt(a.vx * a.vx + a.vy * a.vy), top = a.landed ? 7 : 14, k = (v > top ? top / v : 1) * (a.touch ? 1 - 3.2 * dt : 1);
      a.vx *= k; a.vy *= k;
      if (a.touch && !a.landed) { a.landed = true; g.events.push({ type: 'land', x: a.x, y: a.y, kind: a.kind, hard: Math.min(1, v / 10) }); }
      if (!a.landed && a.x * a.x + a.y * a.y < 0.02) a.landed = true;
      d = Math.sqrt(a.x * a.x + a.y * a.y) || 1; a.a += (a.vx * -a.y + a.vy * a.x) / d / a.r * dt * 0.6;
      a.out = a.landed && d + a.r > LIMIT + 0.12 ? a.out + dt : Math.max(0, a.out - dt * 3);
      g.danger = Math.max(g.danger, a.out / GRACE);
      if (a.out > GRACE) { g.over = true; g.events.push({ type: 'over', x: a.x, y: a.y }); return; }
    }
  }
  function swallow(g, dt) {
    g.hole += dt; g.hx *= 1 - 2 * dt; g.hy *= 1 - 2 * dt;
    for (var i = 0; i < g.list.length; i++) {
      var a = g.list[i], dx = g.hx - a.x, dy = g.hy - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6, p = 5 + g.hole * 26;
      a.vx = (dx / d * p - dy / d * 5) * Math.min(1, g.hole * 2); a.vy = (dy / d * p + dx / d * 5) * Math.min(1, g.hole * 2);
      a.x += a.vx * dt; a.y += a.vy * dt; a.a += dt * 6; a.r = Math.min(a.r, 0.12 + d * 0.55);
      if (d < 0.5) { a.gone = true; var pts = (a.kind < 0 ? 1 : value(a.kind)) * 4 * g.sky; g.score += pts; g.events.push({ type: 'gulp', x: a.x, y: a.y, points: pts }); }
    }
    sweep(g);
    if (g.hole > 2.2 && !g.list.length) { g.hole = 0; g.sky++; g.ready = g.t + 0.6; g.events.push({ type: 'bang' }); }
  }
  // Where a drop from `angle` first touches something: the distance from the middle.
  function landing(g, angle, r) {
    var c = Math.cos(angle), s = Math.sin(angle), far = 0;
    for (var i = 0; i < g.list.length; i++) {
      var b = g.list[i], along = b.x * c + b.y * s, side = Math.abs(b.y * c - b.x * s), reach = b.r + r;
      if (side < reach) far = Math.max(far, along + Math.sqrt(reach * reach - side * side));
    }
    return Math.min(START, far);
  }

  var api = { LIMIT: LIMIT, START: START, GRACE: GRACE, STEP: STEP, KINDS: KINDS, SUN: SUN, COMET: COMET, radius: radius, value: value, newGame: newGame, add: add, drop: drop, step: step, landing: landing };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
