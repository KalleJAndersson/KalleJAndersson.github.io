/* Sloth in a Hurry: rules with no DOM (node slothinahurry/tests/rules.test.js).
 *
 * Hold to hang on the next vine, let go to fly. y points down, the river is at WATER, one unit is about a sloth.
 * Let go on the way up, ahead of the vine (PERFECT), and the sloth gets a push and `combo` goes up by one: every
 * metre is worth the combo, so there is no highest score. A release that is not even good breaks the combo.
 * The twist is sleep: it creeps up all the time, faster the further you get, and only brave things keep the
 * sloth awake: perfect releases, skimming the river, flying past a vine, coffee berries. */
(function (root) {
  'use strict';
  var STEP = 1 / 240, G = 17, WATER = 13, REACH = 7, FASTEST = 19, PERFECT = [0.52, 1.02], GOOD = [0.3, 1.22], SNAP = 1.15, SKIM = 1.75;
  var ZONE = 150;      // metres between the landscapes

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function newGame(seed) {
    var g = { rand: rng(seed), t: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, vines: [], things: [], on: null, len: 0, since: 0, swings: 0, hold: true, last: -1, score: 0, dist: 0, combo: 1, best: 1, sleep: 0, perfects: 0, skims: 0, low: false, end: 4, air: 0,
      hops: 0, over: false, why: '', events: [], stun: 0, passed: 0, started: false };
    g.vines.push({ id: 0, x: 4, y: 2.2, x0: 4, kind: 'vine', t: 0, gone: false });
    more(g);
    // waiting on the first vine, pulled back a little so the first swing goes the right way
    g.on = g.vines[0]; g.len = 4.6; g.x = 4 - Math.sin(1) * 4.6; g.y = 2.2 + Math.cos(1) * 4.6; g.start = g.x; g.a = 1;
    return g;
  }
  // New vines and things ahead, as far as the sloth can see. Harder with the distance.
  function more(g) {
    while (g.end < g.x + 40) {
      var id = g.vines.length ? g.vines[g.vines.length - 1].id + 1 : 0, d = g.end, hard = Math.min(1, d / 1100), r = g.rand;
      var gap = 5.2 + r() * 1.6 + hard * 1.5, x = g.end + gap, y = 1.4 + r() * (2 + hard * 1.6), kind = 'vine', k = r();
      if (d > 90 && k < 0.14 + hard * 0.16) kind = 'dry'; else if (d > 330 && k > 0.86 - hard * 0.1) kind = 'monkey';
      g.vines.push({ id: id, x: x, y: y, x0: x, kind: kind, t: 0, gone: false, phase: r() * 6 }); g.end = x;
      var mid = x - gap / 2, q = r();
      if (q < 0.34) { var low = r() < 0.45, h = low ? WATER - 1.7 : 5.4 + r() * 1.6; for (var i = -1; i < 2; i++) g.things.push({ kind: 'berry', x: (low ? x - gap * 0.9 : mid) + i * 0.95, y: h + (low ? -Math.abs(i) * 0.25 : Math.abs(i) * 0.3), r: 0.62 }); }
      else if (q < 0.46) g.things.push({ kind: 'hippo', x: mid + (r() - 0.5) * 2, y: WATER - 0.1, r: 1.25 });
      else if (d > 200 && q > 1 - 0.1 - hard * 0.18) g.things.push({ kind: 'bees', x: mid, y: r() < 0.5 ? 0.6 + r() * 2.2 : 7.4 + r() * 2.2, r: 0.72, y0: 0, phase: r() * 6 });
    }
    while (g.vines.length && g.vines[0].x < g.x - 16 && g.vines[0] !== g.on) g.vines.shift();
    while (g.things.length && g.things[0].x < g.x - 16) g.things.shift();
  }
  // The vine that would be grabbed now: the nearest one ahead that is within reach.
  function next(g) {
    var best = null, far = 1e9;
    g.vines.forEach(function (v) {
      if (v.gone || v.id === g.last || v.x < g.x - 0.4 || v.y > g.y - 0.9) return;
      var d = Math.hypot(v.x - g.x, v.y - g.y); if (d <= REACH && d < far) { far = d; best = v; }
    });
    return best;
  }
  function press(g) { g.hold = true; }
  function pay(g, points, x, y, word) { points = Math.round(points * g.combo); g.score += points; g.events.push({ type: 'points', points: points, x: x, y: y, word: word || '' }); }
  function wake(g, much) { g.sleep = Math.max(0, g.sleep - much); }
  function angle(g) { return g.on ? Math.atan2(g.x - g.on.x, g.y - g.on.y) : 0; }
  // How letting go right now would count: 2 perfect, 1 good, 0 poor.
  function quality(g) {
    if (!g.on || g.vx <= 0 || g.vy > 0.4) return 0;
    var a = angle(g); return a >= PERFECT[0] && a <= PERFECT[1] ? 2 : a >= GOOD[0] && a <= GOOD[1] ? 1 : 0;
  }
  // The first vine does not let go before it can go well, so a quick tap is not the end of the round.
  function early(g) { return g.vx <= 0 || angle(g) < GOOD[0]; }
  function release(g) {
    if (g.on && g.on.id === 0 && early(g)) return -1;
    g.hold = false; if (!g.on || g.over || !g.started) return -1;
    var q = quality(g), v = Math.hypot(g.vx, g.vy);
    if (q === 2) {
      g.combo++; g.perfects++; g.best = Math.max(g.best, g.combo); wake(g, 0.32); pay(g, 10, g.x, g.y - 1, 'perfect');
      var to = Math.min(FASTEST, Math.max(11.5, v * 1.1)); g.vx *= to / v; g.vy *= to / v; if (g.vy > -5.4) g.vy = -5.4;
    } else if (q === 1) wake(g, 0.08);
    else if (g.combo > 1) { g.combo = 1; g.events.push({ type: 'broken' }); }
    g.events.push({ type: 'release', q: q, x: g.x, y: g.y, combo: g.combo });
    drop(g); return q;
  }
  function drop(g) { g.last = g.on.id; g.on = null; g.air = 0; g.low = false; }
  function grab(g, v) {
    var dx = g.x - v.x, dy = g.y - v.y, d = Math.hypot(dx, dy), speed = Math.hypot(g.vx, g.vy);
    g.on = v; g.len = d; g.since = 0; v.t = 0; g.low = false; g.swings = 0;
    // the speed is turned along the swing, so a grab does not stop the sloth
    var tx = dy / d, ty = -dx / d, along = g.vx * tx + g.vy * ty, keep = Math.max(Math.abs(along), speed * 0.88) * (along < -2 ? -1 : 1);
    g.vx = tx * keep; g.vy = ty * keep;
    var skipped = g.last >= 0 ? v.id - g.last - 1 : 0; if (skipped > 0) { wake(g, 0.12 * skipped); pay(g, 20 * skipped, g.x, g.y - 1, 'skip'); g.events.push({ type: 'skip', n: skipped }); }
    g.events.push({ type: 'grab', kind: v.kind, x: v.x, y: v.y });
  }
  function drowsy(g) { return (0.085 + Math.min(0.2, g.dist * 0.00011)) * (g.on && g.since > 2.6 ? 2.2 : 1); }
  function begin(g) { if (!g.started) { g.started = true; g.hold = true; } }

  function step(g, dt) {
    var i, o; if (g.over || !g.started) return;
    g.t += dt; g.stun = Math.max(0, g.stun - dt);
    for (i = 0; i < g.vines.length; i++) { o = g.vines[i]; if (o.kind === 'monkey') o.x = o.x0 + Math.sin(g.t * 1.1 + o.phase) * 1.1; }
    if (g.hold && !g.on && g.stun <= 0) { var v = next(g); if (v) grab(g, v); }
    g.vy += G * dt;
    if (g.on) {
      g.since += dt; g.on.t += dt;
      var s = Math.hypot(g.vx, g.vy); if (s < 12.5) { var push = (g.vx >= 0 ? 4.2 : 2.5) * dt / (s || 1); g.vx += g.vx * push; g.vy += g.vy * push; }
      if (g.since < 0.35 && g.len > 3.4) g.len -= dt * 1.5;                   // pulls itself up a little
      if (g.on.y + g.len > WATER - 0.75) g.len = Math.max(2, g.len - dt * 5);          // and never drags in the river
      g.x += g.vx * dt; g.y += g.vy * dt;
      var dx = g.x - g.on.x, dy = g.y - g.on.y, d = Math.hypot(dx, dy) || 1e-6; dx /= d; dy /= d;
      g.x = g.on.x + dx * g.len; g.y = g.on.y + dy * g.len; var out = g.vx * dx + g.vy * dy; g.vx -= out * dx; g.vy -= out * dy;
      g.a += (-Math.atan2(dx, dy) - g.a) * Math.min(1, dt * 14);
      if (g.on.kind === 'dry' && g.on.t > SNAP) { g.on.gone = true; g.events.push({ type: 'snap', x: g.on.x, y: g.on.y }); g.combo = 1; drop(g); }
    } else {
      g.air += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.a += (Math.min(1.1, Math.max(-0.9, g.vy * 0.06)) - g.a) * Math.min(1, dt * 7);
      if (g.y < -5) { g.y = -5; g.vy = Math.max(0, g.vy); }
    }
    // metres, each worth the combo
    var far = Math.floor(g.x - g.start); if (far > g.dist) { g.score += (far - g.dist) * g.combo; if (Math.floor(far / ZONE) > Math.floor(g.dist / ZONE)) g.events.push({ type: 'zone', n: Math.floor(far / ZONE) }); g.dist = far; }
    if (g.y > WATER - SKIM && !g.low && g.vx > 7) { g.low = true; g.skims++; wake(g, 0.22); pay(g, 15, g.x, g.y - 1, 'skim'); g.events.push({ type: 'skim', x: g.x }); }
    for (i = g.things.length - 1; i >= 0; i--) {
      o = g.things[i]; if (o.x > g.x + 6) continue; if (o.x < g.x - 6) break;
      if (o.kind === 'bees') o.y0 = Math.sin(g.t * 1.7 + o.phase) * 0.7;
      var ex = g.x - o.x, ey = g.y - o.y - (o.y0 || 0), near = o.r + 0.55; if (ex * ex + ey * ey > near * near) continue;
      if (o.kind === 'berry') { g.things.splice(i, 1); wake(g, 0.13); pay(g, 5, o.x, o.y - 0.5); g.events.push({ type: 'berry', x: o.x, y: o.y }); }
      else if (o.kind === 'bees' && !o.hit) { o.hit = true; g.stun = 0.25; g.combo = 1; g.vx *= 0.8; g.vy = Math.min(g.vy, -5); if (g.on) drop(g); g.events.push({ type: 'sting', x: o.x, y: o.y }); }
      else if (o.kind === 'hippo' && g.vy > 0 && !g.on) { g.y = o.y - near; g.vy = -12.5; g.vx = Math.max(g.vx, 6.5); g.last = -1; g.hops++; wake(g, 0.2); pay(g, 25, g.x, g.y - 1, 'hop'); o.dip = g.t; g.events.push({ type: 'hippo', x: o.x, y: o.y }); }
    }
    g.sleep += drowsy(g) * dt;
    if (g.sleep >= 1) { g.sleep = 1; end(g, 'asleep'); return; }
    if (g.y > WATER) { end(g, 'splash'); return; }
    more(g);
  }
  function end(g, why) { g.over = true; g.why = why; g.events.push({ type: 'over', why: why, x: g.x, y: g.y }); }

  // Lets go near the middle of the perfect stretch, missing by more the lower `sharp` (0 to 1) is.
  function bot(g, sharp, rand) {
    begin(g);
    if (g.on) {
      if (g.aim === undefined || g.aimFor !== g.on.id) { g.aimFor = g.on.id; g.aim = 0.78 + (rand() + rand() - 1) * (1 - sharp) * 0.85; }
      if (g.vx > 0 && angle(g) > g.aim || g.vx > 0 && g.vy < 0 && g.vy > -0.8 && angle(g) > 0.3) { release(g); g.wait = 0.16 + (1 - sharp) * 0.3 * rand(); }
    } else { g.wait -= 1 / 60; if (g.vy > -1 && g.wait <= 0) press(g); }
  }
  var api = { STEP: STEP, WATER: WATER, ZONE: ZONE, SNAP: SNAP, PERFECT: PERFECT, newGame: newGame, step: step, press: press, release: release, begin: begin, next: next, angle: angle, quality: quality, bot: bot, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
