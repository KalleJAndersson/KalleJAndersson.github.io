/* Ice to Meet You: the rules, without any drawing (also run by tests/ and tools/bot.js).
 *
 * A snowball breaks a wall of ice that keeps sinking. Animals are frozen inside. A freed animal falls, and if the
 * boat catches it, it comes along: everyone aboard makes the boat wider, multiplies the points and is a spare life.
 * A lost ball or a wall that comes too low costs one passenger. An empty boat ends the round.
 *
 * Sizes are in blocks: the sea is W wide and H high, y points down. */
(function (root) {
  'use strict';
  var W = 8, H = 14.2, STEP = 1 / 240, BALL = 0.21, BOAT = 12.9, LINE = 10.6, SEATS = 6, START = 3;
  // hits: how many it takes. fox, owl: see caught()
  var KINDS = { snow: 1, ice: 2, chick: 1, fox: 2, hare: 1, seal: 2, box: 1 };

  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function newGame(seed) {
    var g = { r: rng(seed), t: 0, x: W / 2, want: W / 2, crew: [], blocks: [], balls: [], falls: [], down: 0, rows: 0, score: 0, chain: 0, best: 0, freed: 0, most: START, fire: 0, still: 0, over: false, events: [], wait: 1.1, no: 0, safe: 0, lost: 0, bag: [] };
    for (var i = 0; i < START; i++) g.crew.push('chick');
    for (i = 0; i < 6; i++) row(g, 5 - i);
    serve(g); return g;
  }
  function level(g) { return Math.min(1, g.rows / 60); }
  function width(g) { return 1.5 + g.crew.length * 0.16; }
  function pace(g) { return (7.8 + 4.2 * level(g) + g.rows / 28) * (g.fire > 0 ? 1.12 : 1); }      // blocks a second
  function sink(g) { return g.still > 0 ? 0 : (0.1 + 0.16 * level(g) + g.rows / 700) * (g.blocks.length < 9 ? 7 : lowest(g) < 5 ? 3 : 1); }
  function mult(g) { return 1 + g.crew.length; }
  function lowest(g) { var a = -1e9; g.blocks.forEach(function (b) { a = Math.max(a, b.y + b.s); }); return a + g.down; }

  // ---------- the wall ----------
  // Rows are numbered upwards; g.down is how far the whole wall has sunk. A new row always lies ready above the edge.
  function animal(g) { if (!g.bag.length) { g.bag = ['chick', 'hare', 'fox', 'seal', 'chick', 'hare']; for (var i = 5; i > 0; i--) { var j = Math.floor(g.r() * (i + 1)), t = g.bag[i]; g.bag[i] = g.bag[j]; g.bag[j] = t; } } return g.bag.pop(); }
  function row(g, y) {
    var n = ++g.rows, shape = Math.floor(g.r() * 6), hard = 0.1 + 0.5 * level(g), taken = {}, x, at, kind;
    g.blocks.forEach(function (b) { if (b.y <= y && b.y + b.s > y) for (var k = 0; k < b.s; k++) taken[b.x + k] = 1; });
    if (n % 2 === 0 && (n < 24 || n % 4 === 0)) { at = Math.floor(g.r() * W); if (!taken[at]) { kind = animal(g); taken[at] = 1; g.blocks.push(block(g, at, y, kind)); } }
    if (n % 7 === 5) { at = Math.floor(g.r() * W); if (!taken[at]) { taken[at] = 1; g.blocks.push(block(g, at, y, 'box')); } }
    for (x = 0; x < W; x++) {
      if (taken[x]) continue;
      if (shape === 1 && (x + n) % 2) continue; if (shape === 2 && (x === 3 || x === 4)) continue; if (shape === 3 && (x === 0 || x === W - 1)) continue; if (shape === 4 && x % 3 === 1) continue; if (g.r() < 0.07) continue;
      g.blocks.push(block(g, x, y, g.r() < hard ? 'ice' : 'snow'));
    }
  }
  function block(g, x, y, kind) { return { id: ++g.no, x: x, y: y, s: 1, kind: kind, hits: KINDS[kind], full: KINDS[kind] }; }

  // ---------- balls ----------
  function serve(g) { g.balls.push({ x: g.x, y: BOAT - 0.35, vx: 0, vy: 0, held: true, id: ++g.no }); g.wait = Math.max(g.wait, 0.9); }
  function launch(g, b) { var a = (g.r() - 0.5) * 0.7; b.held = false; b.vx = Math.sin(a) * pace(g); b.vy = -Math.cos(a) * pace(g); g.events.push({ type: 'launch', x: b.x, y: b.y }); }
  function go(g) { g.balls.forEach(function (b) { if (b.held && g.wait <= 0.8) launch(g, b); }); }

  function give(g, p, x, y, why) { p *= mult(g); g.score += p; g.events.push({ type: 'points', n: p, x: x, y: y, why: why }); }
  function smash(g, b, ball) {      // one hit
    var i = g.blocks.indexOf(b), y = b.y + g.down + 0.5; if (i < 0) return;
    b.hits -= ball && g.fire > 0 ? 9 : 1; if (b.hits > 0) { g.events.push({ type: 'crack', x: b.x + 0.5, y: y, id: b.id }); b.shake = 0.2; return; }
    g.blocks.splice(i, 1); g.chain++; g.best = Math.max(g.best, g.chain); g.events.push({ type: 'break', kind: b.kind, x: b.x + 0.5, y: y, chain: g.chain });
    give(g, 10 + Math.min(20, g.chain - 1) * 5, b.x + 0.5, y, 'break');
    if (b.kind === 'box') { g.events.push({ type: 'boom', x: b.x + 0.5, y: y }); g.blocks.slice().forEach(function (o) { if (Math.abs(o.x - b.x) <= 1 && Math.abs(o.y - b.y) <= 1) smash(g, o, null); }); }
    else if (b.kind !== 'snow' && b.kind !== 'ice') { g.freed++; g.falls.push({ kind: b.kind, x: b.x + 0.5, y: y, vy: -2.2, t: 0, id: b.id }); }
  }
  // What an animal does when it comes aboard.
  function caught(g, o) {
    var full = g.crew.length >= SEATS; if (!full) { g.crew.push(o.kind); g.most = Math.max(g.most, g.crew.length); } g.events.push({ type: 'catch', kind: o.kind, x: o.x, full: full }); give(g, full ? 150 : 50, o.x, BOAT - 1, 'catch');
    if (o.kind === 'chick' && g.balls.length < 3) { var b = { x: g.x, y: BOAT - 0.4, vx: 0, vy: 0, id: ++g.no }; g.balls.push(b); launch(g, b); }
    if (o.kind === 'fox') g.fire = 6; if (o.kind === 'hare') g.still = 9; if (o.kind === 'seal') lift(g, 2);
  }
  function lift(g, n) { g.down -= n; g.events.push({ type: 'lift', n: n }); g.blocks.forEach(function (b) { b.push = n; }); }
  function leave(g, why) {
    if (g.over) return; g.lost++; var k = g.crew.pop(); g.events.push({ type: 'leave', kind: k, why: why, x: g.x }); g.chain = 0; if (!g.crew.length) { g.over = true; g.events.push({ type: 'over', why: why }); }
  }

  function step(g, dt) {
    if (g.over) return; var i, k, b, o, d, w = width(g);
    g.t += dt; g.wait -= dt; g.fire = Math.max(0, g.fire - dt); g.still = Math.max(0, g.still - dt); g.safe = Math.max(0, g.safe - dt);
    d = Math.max(w / 2 - 0.1, Math.min(W - w / 2 + 0.1, g.want)) - g.x; g.x += Math.max(-26 * dt, Math.min(26 * dt, d)); g.vx = d;
    g.down += sink(g) * dt; k = 99; for (i = 0; i < g.blocks.length; i++) { b = g.blocks[i]; k = Math.min(k, b.y); if (b.shake) b.shake = Math.max(0, b.shake - dt); }
    if (k === 99) k = Math.floor(-g.down) + 1; while (k + g.down > -1) row(g, --k);
    if (lowest(g) > LINE) { g.events.push({ type: 'crash' }); g.blocks = g.blocks.filter(function (q) { var low = q.y + g.down > LINE - 3.2; if (low) g.events.push({ type: 'break', kind: 'snow', x: q.x + 0.5, y: q.y + g.down + 0.5, chain: 1, quiet: true }); return !low; }); leave(g, 'wall'); if (g.over) return; }
    for (i = g.falls.length - 1; i >= 0; i--) {
      o = g.falls[i]; o.t += dt; o.vy = Math.min(3.1 + level(g) * 1.2, o.vy + 9 * dt); o.y += o.vy * dt;
      if (o.y > BOAT - 0.55 && o.y < BOAT + 0.3 && Math.abs(o.x - g.x) < w / 2 + 0.38) { g.falls.splice(i, 1); caught(g, o); } else if (o.y > BOAT + 0.75) { g.falls.splice(i, 1); g.events.push({ type: 'splash', kind: o.kind, x: o.x }); }
    }
    for (i = g.balls.length - 1; i >= 0; i--) {
      b = g.balls[i]; if (b.held) { b.x = g.x; b.y = BOAT - 0.35; if (g.wait <= 0) launch(g, b); continue; }
      fly(g, b, dt, w); if (b.y > H + 0.6) { g.balls.splice(i, 1); g.events.push({ type: 'gone', x: b.x }); if (!g.balls.length) { leave(g, 'ball'); if (g.over) return; g.wait = 1.1; serve(g); } }
    }
  }
  function fly(g, b, dt, w) {
    var v = pace(g), s = Math.hypot(b.vx, b.vy) || 1, i, o, px, py, dx, dy, d, hit = null, best = 9, a;
    b.vx *= v / s; b.vy *= v / s; if (Math.abs(b.vy) < v * 0.24) { b.vy = (b.vy < 0 ? -1 : 1) * v * 0.25; }      // never flat for long
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < BALL) { b.x = BALL; b.vx = Math.abs(b.vx); g.events.push({ type: 'side', x: b.x, y: b.y }); } if (b.x > W - BALL) { b.x = W - BALL; b.vx = -Math.abs(b.vx); g.events.push({ type: 'side', x: b.x, y: b.y }); } if (b.y < BALL) { b.y = BALL; b.vy = Math.abs(b.vy); }
    for (i = 0; i < g.blocks.length; i++) { o = g.blocks[i]; px = Math.max(o.x, Math.min(o.x + o.s, b.x)); py = Math.max(o.y + g.down, Math.min(o.y + o.s + g.down, b.y)); dx = b.x - px; dy = b.y - py; d = dx * dx + dy * dy; if (d < BALL * BALL && d < best) { best = d; hit = { o: o, dx: dx, dy: dy }; } }
    if (hit) {
      o = hit.o; if (!(g.fire > 0)) {
        if (!hit.dx && !hit.dy) { b.vy = Math.abs(b.vy); b.y += 0.1; } else if (Math.abs(hit.dx) > Math.abs(hit.dy)) { b.vx = Math.abs(b.vx) * (hit.dx > 0 ? 1 : -1); b.x += hit.dx > 0 ? 0.02 : -0.02; } else { b.vy = Math.abs(b.vy) * (hit.dy > 0 ? 1 : -1); b.y += hit.dy > 0 ? 0.02 : -0.02; }
      }
      smash(g, o, b);
    }
    if (b.vy > 0 && b.y > BOAT - BALL && b.y < BOAT + 0.45 && Math.abs(b.x - g.x) < w / 2 + BALL) {
      a = Math.max(-1, Math.min(1, (b.x - g.x) / (w / 2))); a = a * 1.02; b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; b.y = BOAT - BALL; if (g.chain >= 5) g.events.push({ type: 'chain', n: g.chain }); g.chain = 0; g.events.push({ type: 'bounce', x: b.x, side: a });
    }
  }
  var R = { W: W, H: H, STEP: STEP, BALL: BALL, BOAT: BOAT, LINE: LINE, SEATS: SEATS, KINDS: KINDS, rng: rng, newGame: newGame, step: step, go: go, width: width, mult: mult, pace: pace, lowest: lowest, lift: lift };
  if (typeof module === 'object' && module.exports) module.exports = R; else root.Rules = R;
})(typeof window === 'undefined' ? this : window);
