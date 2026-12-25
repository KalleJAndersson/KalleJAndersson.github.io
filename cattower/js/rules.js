/* Cat Tower: rules with no DOM (node cattower/tests/rules.test.js).
 *
 * A cat swings from a balloon; drop() lets it fall on the pile. Up is +y, a cat is about 2 wide and 1 high.
 * Every cat holds points: more the higher it lies, and more for every `purr` (landing in the middle) in a row.
 * save() keeps the points and starts the next, harder tower, but only from goal() cats. Cats that fall take their
 * points with them and cost one of three bowls of milk. A tower of LIFE cats gives a bowl back. No highest score.
 * The pile is a chain: at each joint the weight above must stay over the part that touches (`load`, 1 = tips over).
 * The whole pile also sways: it moves by lean * height. */
(function (root) {
  'use strict';
  var STEP = 1 / 240, FALL = 0.36, PURR = 0.16, LIFE = 14, HANG = 4.2, REACH = 2.5;
  var MOODS = {
    sleepy: { w: 2, h: 1, m: 1 }, cuddle: { w: 2, h: 1, m: 1 }, stretch: { w: 2, h: 0.95, m: 1 }, push: { w: 1.9, h: 1.05, m: 1 },
    big: { w: 2.8, h: 1.35, m: 2.3 }, kitten: { w: 1.25, h: 0.72, m: 0.4 }, zoom: { w: 1.9, h: 0.95, m: 0.9 }
  };
  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function newGame(seed) {
    var g = { rand: rng(seed), t: 0, score: 0, tower: 1, left: 3, cats: [], lean: 0, leanV: 0, streak: 0, purrs: 0, most: 0, high: 0, saved: 0, id: 0, held: null, next: null, phase: 0, ready: 0, falling: null, load: 0, weak: -1, over: false, events: [], gust: 0, gustIn: 9, dropped: 0, pause: 0 };
    g.next = pick(g); g.held = pick(g); g.held = { kind: 'sleepy', dir: 1, look: g.held.look }; return g;
  }
  // The first cats are easy ones; moods come one by one.
  function pick(g) {
    var d = g.dropped, r = g.rand(), bag = ['sleepy', 'sleepy', 'sleepy'];
    if (d > 1) bag.push('cuddle', 'cuddle'); if (d > 3) bag.push('stretch', 'stretch'); if (d > 5) bag.push('kitten', 'big'); if (d > 7) bag.push('push', 'push'); if (d > 11) bag.push('zoom');
    if (g.tower > 2) bag.push('push', 'stretch', 'zoom');
    return { kind: bag[Math.floor(r * bag.length)], dir: g.rand() < 0.5 ? -1 : 1, look: Math.floor(g.rand() * 6) };
  }
  function goal(g) { return Math.min(12, 4 + g.tower); }
  function base(g) { return Math.max(0.95, 1.6 - 0.13 * (g.tower - 1)); }        // half the width of what the tower stands on
  function middle(g) { return Math.max(0.08, PURR - 0.007 * (g.tower - 1)); }      // how near the middle counts as a purr
  function height(g) { var c = g.cats[g.cats.length - 1]; return c ? c.y + c.h : 0; }
  function pot(g) { return g.cats.reduce(function (s, c) { return s + c.pts; }, 0); }
  function speed(g) { return (1.35 + 0.05 * g.cats.length + 0.2 * (g.tower - 1)) * (g.held && g.held.kind === 'zoom' ? 1.5 : 1); }
  function crane(g) { return REACH * Math.sin(g.phase); }
  function bend(g, y) { return g.lean * y; }          // how far to the side the pile is at a height
  function canSave(g) { return !g.over && !g.falling && !g.pause && g.cats.length >= goal(g) && g.t >= g.ready; }

  function drop(g) {
    if (g.over || g.falling || g.pause || g.t < g.ready) return false;
    var m = MOODS[g.held.kind];
    g.falling = { id: ++g.id, kind: g.held.kind, dir: g.held.dir, look: g.held.look, x: crane(g), y: height(g) + HANG - m.h, y0: height(g) + HANG - m.h, t: 0, w: m.w, h: m.h, m: m.m };
    g.held = null; g.dropped++; g.events.push({ type: 'drop' }); return true;
  }
  function refill(g) { g.held = g.next; g.next = pick(g); g.ready = g.t + 0.25; }

  function land(g) {
    var f = g.falling, top = g.cats[g.cats.length - 1], y = height(g), under = top ? top.x : 0, x = f.x - bend(g, y), dx = x - under, half = top ? top.w * 0.43 : base(g);
    g.falling = null;
    if (Math.abs(dx) > half + f.w * 0.3) { fell(g, [{ kind: f.kind, look: f.look, dir: f.dir, x: f.x, y: y, w: f.w, h: f.h }], dx > 0 ? 1 : -1); refill(g); return; }
    var purr = Math.abs(dx) <= middle(g), k = g.cats.length + 1;
    if (purr) { x = under; dx = 0; g.streak++; g.purrs++; g.most = Math.max(g.most, g.streak); g.leanV *= 0.4; } else g.streak = 0;
    var c = { id: f.id, kind: f.kind, dir: f.dir, look: f.look, x: x, y: y, w: f.w, h: f.h, m: f.m, mx: 0, t: 0, done: false, squash: 1, pts: 0 };
    c.pts = Math.round(10 * k * g.tower * (1 + 0.5 * g.streak) * (f.kind === 'kitten' ? 2 : f.kind === 'zoom' ? 1.5 : 1));
    g.cats.push(c); g.high = Math.max(g.high, g.cats.length); g.leanV += dx * 0.022 * f.m;
    g.events.push({ type: 'land', x: x, y: y, purr: purr, streak: g.streak, points: c.pts, kind: f.kind });
    refill(g);
  }
  // What a cat does a moment after it has landed.
  function act(g, c, i) {
    c.done = true; var b = g.cats[i - 1];
    if (c.kind === 'cuddle') { g.leanV *= 0.2; g.events.push({ type: 'cuddle', x: c.x, y: c.y }); }
    if (c.kind === 'stretch') { g.events.push({ type: 'stretch', x: c.x, y: c.y, dir: c.dir }); g.leanV += c.dir * 0.012; }
    if (c.kind === 'push') { if (b && b.kind !== 'cuddle' && b.kind !== 'big') { b.to = b.x + c.dir * 0.34; g.leanV += c.dir * 0.012; g.events.push({ type: 'push', x: b.x, y: b.y, dir: c.dir }); } else g.events.push({ type: 'calm', x: c.x, y: c.y }); }
  }
  // The heaviest strained joint: weight above against the middle of what touches.
  function strain(g) {
    var m = 0, mx = 0, my = 0, worst = 0, at = -1, side = 1;
    for (var i = g.cats.length - 1; i >= 0; i--) {
      var c = g.cats[i], b = g.cats[i - 1];
      m += c.m; mx += c.m * (c.x + c.mx); my += c.m * (c.y + c.h * 0.5);
      var bl = b ? b.x - b.w * 0.43 + Math.min(0, b.mx) : -base(g), br = b ? b.x + b.w * 0.43 + Math.max(0, b.mx) : base(g), l = Math.max(bl, c.x - c.w * 0.43 + Math.min(0, c.mx)), r = Math.min(br, c.x + c.w * 0.43 + Math.max(0, c.mx)), mid = (l + r) / 2, half = Math.max(0.05, (r - l) / 2);
      if (c.kind === 'cuddle' || b && b.kind === 'cuddle') half *= 1.3;
      var off = (mx / m + g.lean * (my / m - c.y) * 2.2 - mid) / half; c.load = Math.abs(off);
      if (Math.abs(off) > worst) { worst = Math.abs(off); at = i; side = off > 0 ? 1 : -1; }
    }
    g.load = worst; g.weak = at; g.side = side;
  }
  function fell(g, cats, side) {
    g.left--; g.streak = 0; g.events.push({ type: 'fall', cats: cats, side: side, left: g.left });
    if (g.left <= 0) { g.score += Math.floor(pot(g) / 2); g.over = true; g.events.push({ type: 'over', half: Math.floor(pot(g) / 2) }); }
  }
  function save(g) {
    if (!canSave(g)) return false;
    var p = pot(g), n = g.cats.length; g.score += p; g.saved++; g.events.push({ type: 'save', points: p, n: n, cats: g.cats });
    if (n >= LIFE && g.left < 3) { g.left++; g.events.push({ type: 'milk' }); }
    g.cats = []; g.lean = g.leanV = 0; g.tower++; g.pause = 1.5; g.load = 0; g.weak = -1; g.streak = 0; g.gust = 0; g.gustIn = 7;
    return true;
  }

  function step(g, dt) {
    if (g.over) return;
    var i, c, k = g.cats.length, y = height(g); g.t += dt;
    if (g.pause) { g.pause = Math.max(0, g.pause - dt); if (!g.pause) { g.ready = g.t + 0.2; g.events.push({ type: 'tower', n: g.tower }); } return; }
    g.phase += speed(g) * dt;
    // sway: slower and wider the higher the pile, drawn to the side it is heavy on; it never stops completely
    var bias = 0, m = 0; for (i = 0; i < k; i++) { c = g.cats[i]; bias += c.m * (c.x + c.mx); m += c.m; } bias = m ? bias / m : 0;
    var stiff = 16 / (1 + y / 9), rest = bias * 0.008 + Math.sin(g.t * 1.7) * 0.0011 * k * (1 + 0.15 * g.tower);
    if (g.tower > 2) {      // wind, from the third tower
      g.gustIn -= dt; if (g.gustIn < 0) { if (!g.gust) { g.gust = g.rand() < 0.5 ? -1 : 1; g.gustIn = 1.6; g.events.push({ type: 'wind', dir: g.gust }); } else { g.gust = 0; g.gustIn = 6 + g.rand() * 5; } }
      rest += g.gust * 0.011;
    }
    g.leanV += (-(g.lean - rest) * stiff - g.leanV * 1.3) * dt; g.lean += g.leanV * dt;
    for (i = 0; i < k; i++) {
      c = g.cats[i]; c.t += dt; c.squash = Math.max(0, c.squash - dt * 3);
      if (!c.done && c.t > 0.75) act(g, c, i);
      if (c.kind === 'cuddle' && c.done && i && c.t < 1.6) c.x += ((g.cats[i - 1].x) - c.x) * Math.min(1, dt * 2.2);
      if (c.kind === 'stretch' && c.done) c.mx += (c.dir * 0.5 - c.mx) * Math.min(1, dt * 6);
      if (c.to !== undefined) { c.x += (c.to - c.x) * Math.min(1, dt * 7); if (Math.abs(c.to - c.x) < 0.005) c.to = undefined; }
    }
    if (g.falling) { var f = g.falling; f.t += dt / FALL; f.y = f.y0 + (y - f.y0) * f.t * f.t; if (f.t >= 1) land(g); }
    strain(g);
    if (g.load > 1) { g.tip = (g.tip || 0) + dt; if (g.tip > 0.3) { g.tip = 0; var off = g.cats.splice(g.weak), yy = g.lean; fell(g, off.map(function (o) { return { kind: o.kind, look: o.look, dir: o.dir, x: o.x + yy * o.y, y: o.y, w: o.w, h: o.h }; }), g.side); g.leanV -= g.side * 0.02; strain(g); } }
    else g.tip = 0;
  }

  // Drops when the cat is over the middle, missing by more the lower `sharp` (0 to 1) is; saves at `stop` cats.
  function bot(g, sharp, rand, stop) {
    if (g.over || g.pause) return;
    if (canSave(g) && (g.cats.length >= Math.max(goal(g), stop) || g.load > 0.85)) { save(g); return; }
    if (g.falling || g.t < g.ready + 0.3 || (g.cats.length && g.cats[g.cats.length - 1].t < 1.2)) return;
    if (g.want === undefined) g.want = (rand() + rand() + rand() - 1.5) * (1 - sharp) * 0.9;
    var top = g.cats[g.cats.length - 1], at = (top ? top.x : 0) + bend(g, height(g)) + g.leanV * height(g) * FALL * 0.7 + g.want, x = crane(g);
    if (Math.abs(x - at) < 0.05) { drop(g); g.want = undefined; }
  }
  var api = { STEP: STEP, MOODS: MOODS, LIFE: LIFE, HANG: HANG, REACH: REACH, newGame: newGame, step: step, drop: drop, save: save, canSave: canSave, goal: goal, base: base, pot: pot, height: height, crane: crane, bend: bend, bot: bot, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
