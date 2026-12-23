/* Little Big Bang: rules with no DOM (node littlebigbang/tests/rules.test.js).
 *
 * Everything falls towards the middle. Two of the same kind that touch become the next kind.
 * Two of the biggest make a black hole, which swallows the whole sky and starts a new, more valuable one
 * with a rule of its own (RULES). The biggest is Stripes in the first sky, Ember in the second, then the Sun.
 * Every planet does something to the others when it is made (power). People move in on Home, build for as
 * long as it is left alone, and send rockets with a comet. Merges fill a meter, which pays for one flick().
 * The game is over when something that has landed stays outside the ring. */
(function (root) {
  'use strict';
  var LIMIT = 4.7, START = 5.45, PULL = 15, GRACE = 3, STEP = 1 / 240, WAIT = 0.42;
  var KINDS = [
    { name: 'Pebble', r: 0.32 }, { name: 'Snowball', r: 0.43 }, { name: 'Moon', r: 0.56 }, { name: 'Rusty', r: 0.7 }, { name: 'Minty', r: 0.86 },
    { name: 'Home', r: 1.03 }, { name: 'Ringo', r: 1.22 }, { name: 'Stripes', r: 1.42 }, { name: 'Ember', r: 1.64 }, { name: 'Sun', r: 1.88 }
  ];
  var SUN = KINDS.length - 1, COMET = -1, DROPS = [0.3, 0.28, 0.2, 0.14, 0.08], COMET_EVERY = 25;
  var HOME = 5, RULES = ['spin', 'ice', 'beat', 'twins'], TURN = 0.3, BEAT = 1.7, TOWN = 4, CITY = 10, ROCKET = 8, SWIRL = 1.3;
  function top(g) { return Math.min(SUN, 6 + g.sky); }
  // The rules of a sky: none in the first, then one at a time, then two at once.
  function rules(sky) { return sky < 2 ? [] : sky < 6 ? [RULES[sky - 2]] : [RULES[(sky - 6) % 4], RULES[(sky - 5) % 4]]; }
  function has(g, rule) { return g.rules.indexOf(rule) >= 0; }

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function radius(kind) { return kind === COMET ? 0.42 : KINDS[kind].r; }
  function newGame(seed) {
    var g = { rand: rng(seed), t: 0, list: [], score: 0, sky: 1, merges: 0, chain: 0, lastMerge: -9, best: 0, ready: 0, over: false, hole: 0, events: [], next: 0, held: 0, drops: 0, id: 0, danger: 0, rules: [], flick: 0, swirl: null, calm: 0, tide: 0, magnet: 0 };
    g.held = draw(g); g.next = draw(g); return g;
  }
  function draw(g) {
    if (g.drops && g.drops % COMET_EVERY === 0) return COMET;
    var x = g.rand(), k = 0;
    while (k < DROPS.length - 1 && x >= DROPS[k]) x -= DROPS[k++];
    return Math.min(k, 1 + Math.floor(g.drops / 3), has(g, 'twins') ? 2 : 9);      // small ones first
  }
  function add(g, kind, x, y, vx, vy) {
    var b = { id: ++g.id, kind: kind, r: radius(kind), x: x, y: y, px: x, py: y, vx: vx || 0, vy: vy || 0, a: 0, age: 0, out: 0, landed: false, gone: false, ice: 0, life: 0, twin: null };
    g.list.push(b); return b;
  }
  // Let go of what you hold, from the direction `angle`.
  function drop(g, angle) {
    if (g.over || g.hole || g.t < g.ready) return null;
    var c = Math.cos(angle), s = Math.sin(angle), b = add(g, g.held, c * START, s * START, -c * 3, -s * 3);
    if (has(g, 'twins')) add(g, g.held, -c * START, -s * START, c * 3, s * 3);
    g.drops++; g.held = g.next; g.next = draw(g); g.ready = g.t + WAIT; live(g);
    return b;
  }
  // Life on Home is counted in drops, not seconds, so waiting gives nothing.
  function live(g) {
    g.list.forEach(function (b) {
      if (b.kind !== HOME || !b.landed) return;
      b.life++;
      if (b.life === TOWN || b.life === CITY) g.events.push({ type: 'build', x: b.x, y: b.y, stage: stage(b) });
      if (b.life >= CITY && (b.life - CITY) % ROCKET === 0) { g.next = COMET; g.events.push({ type: 'rocket', x: b.x, y: b.y }); }
    });
  }
  function stage(b) { return b.life >= CITY ? 3 : b.life >= TOWN ? 2 : 1; }

  // What a planet does when it is made.
  function power(g, n) {
    var e = { type: 'power', kind: n.kind, x: n.x, y: n.y, hits: [] }, near = g.list.filter(function (o) { return o !== n && !o.gone && gap(o, n) < 0.6; });
    function gap(a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) - a.r - b.r; }
    function smallest(list, max) { return list.filter(function (o) { return o.kind >= 0 && o.kind <= max && o.landed; }).sort(function (a, b) { return a.kind - b.kind || gap(a, n) - gap(b, n); })[0]; }
    function hit(o) { e.hits.push({ x: o.x, y: o.y, kind: o.kind }); }
    function melt(o) { hit(o); o.gone = true; g.score += value(o.kind) * 2 * g.sky; }
    if (n.kind === 1) near.forEach(function (o) { o.ice = 4; hit(o); });                                 // Snowball: neighbours stand still, and are safe
    if (n.kind === 2) g.tide = 0.9;                                                                      // Moon: everything is drawn in
    if (n.kind === 3) near.forEach(function (o) { push(n, o, 3.2); });                                   // Rusty: bumps its neighbours away
    if (n.kind === 4) { var o = smallest(near, 3); if (o) { hit(o); o.kind++; } }                        // Minty: the smallest neighbour grows
    if (n.kind === 6) g.magnet = 2.4;                                                                    // Ringo: two of a kind are drawn together
    if (n.kind === 7) g.swirl = { w: n.id % 2 ? 2.6 : -2.6, t: 0, len: 0.9 };                            // Stripes: a storm stirs the pile
    if (n.kind === 8) { var m = smallest(near, 4) || smallest(g.list, 4); if (m) melt(m); }              // Ember: melts a small one
    if (n.kind === 9) g.list.forEach(function (q) { if (!q.gone && q.landed && (q.kind === 0 || q.kind === 1)) melt(q); });      // Sun: melts all the smallest
    g.events.push(e);
  }
  function push(from, o, v) { var dx = o.x - from.x, dy = o.y - from.y, d = Math.sqrt(dx * dx + dy * dy) || 1; o.vx += dx / d * v; o.vy += dy / d * v; }

  // One go at spinning the whole pile, when the meter is full. w: how hard and which way, -1 to 1.
  function flick(g, w) {
    if (g.flick < 1 || g.over || g.hole) return false;
    g.flick = 0; g.calm = SWIRL + 1.5; g.magnet = SWIRL + 1; w = Math.max(-1, Math.min(1, w)); g.swirl = { w: (w < 0 ? -1 : 1) * (3 + 3 * Math.abs(w)), t: 0, len: SWIRL, big: true };
    g.list.forEach(function (b) { b.ice = 0; b.out = 0; });
    return true;
  }
  function value(kind) { return (kind + 1) * (kind + 2) / 2; }

  function merge(g, a, b) {
    var kind = (a.kind === COMET ? b.kind : a.kind) + 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, i, o;
    if (a.kind === COMET) { x = b.x; y = b.y; } else if (b.kind === COMET) { x = a.x; y = a.y; }
    a.gone = b.gone = true; g.merges++;
    g.chain = g.t - g.lastMerge < 0.9 ? g.chain + 1 : 1; g.lastMerge = g.t;
    if (kind > top(g)) { blackHole(g, x, y); return; }
    var n = add(g, kind, x, y, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2);
    n.r = Math.max(a.r, b.r); n.landed = true; n.a = a.a; g.best = Math.max(g.best, kind);
    var lost = a.life + b.life, pts = (value(kind) * Math.min(g.chain, 8) + lost * 3) * g.sky; g.score += pts;
    if (g.flick < 1) { g.flick = Math.min(1, g.flick + (g.chain > 1 ? 0.035 * Math.min(g.chain, 5) : 0.014)); if (g.flick > 0.999) { g.flick = 1; g.events.push({ type: 'full' }); } }
    for (i = 0; i < g.list.length; i++) {        // a little push outwards, so piles settle
      o = g.list[i]; if (o === n || o.gone) continue;
      var dx = o.x - x, dy = o.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1, reach = n.r + o.r + 0.8;
      if (d < reach) { var p = 2.2 * (1 - d / reach) + 0.4; if (has(g, 'ice')) p *= 1.6; o.vx += dx / d * p; o.vy += dy / d * p; }
    }
    g.events.push({ type: 'merge', kind: kind, x: x, y: y, points: pts, chain: g.chain, lost: lost });
    power(g, n);
  }
  function blackHole(g, x, y) {
    g.hole = 0.0001; g.hx = x; g.hy = y; g.score += 500 * g.sky;
    g.events.push({ type: 'hole', x: x, y: y, points: 500 * g.sky });
  }
  // How hard everything is pulled in just now.
  function pulling(g) {
    var p = PULL;
    if (has(g, 'beat')) p *= 0.4 + 2.7 * Math.exp(-(g.t % BEAT) / BEAT * 5);
    if (g.tide > 0) p *= 2.2;
    if (g.swirl) p *= g.swirl.big ? 1.5 : 1;
    return p;
  }
  function forces(g, dt) {
    var L = g.list, n = L.length, i, j, a, b, d, w = g.swirl;
    g.tide = Math.max(0, g.tide - dt); g.calm = Math.max(0, g.calm - dt); g.magnet = Math.max(0, g.magnet - dt);
    if (w) {          // the outside is dragged along faster than the inside, so the pile is mixed
      var s = 1 - w.t / w.len;
      for (i = 0; i < n; i++) {
        a = L[i]; if (!a.landed) continue;
        d = Math.sqrt(a.x * a.x + a.y * a.y) || 1; var tx = -a.y / d, ty = a.x / d, v = (w.w * d * (0.3 + 0.7 * d / LIMIT) - a.vx * tx - a.vy * ty) * Math.min(1, dt * 9) * s;
        a.vx += tx * v; a.vy += ty * v;
      }
      w.t += dt; if (w.t >= w.len) g.swirl = null;
    }
    for (i = 0; i < n; i++) {
      a = L[i]; a.ice = Math.max(0, a.ice - dt); a.twin = null;
      if (!g.magnet || a.kind < 0 || !a.landed) continue;
      var best = 25;
      for (j = 0; j < n; j++) { b = L[j]; if (b === a || b.kind !== a.kind || !b.landed) continue; d = (b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y); if (d < best) { best = d; a.twin = b; } }
      if (a.twin) push(a.twin, a, -30 * dt);
    }
  }
  function turnAll(g, w) {
    var c = Math.cos(w), s = Math.sin(w), i, a, x;
    for (i = 0; i < g.list.length; i++) { a = g.list[i]; x = a.x; a.x = x * c - a.y * s; a.y = x * s + a.y * c; x = a.vx; a.vx = x * c - a.vy * s; a.vy = x * s + a.vy * c; a.a += w; }
  }
  function sweep(g) { var k = 0; for (var i = 0; i < g.list.length; i++) if (!g.list[i].gone) g.list[k++] = g.list[i]; g.list.length = k; }

  function step(g, dt) {
    var L = g.list, i, j, a, b, d, dx, dy, n = L.length;
    g.t += dt;
    if (g.over) return;
    if (g.hole) { swallow(g, dt); return; }
    forces(g, dt); var strong = pulling(g), slip = has(g, 'ice');
    for (i = 0; i < n; i++) {
      a = L[i]; a.age += dt; a.px = a.x; a.py = a.y;
      var full = radius(a.kind); if (a.r < full) a.r = Math.min(full, a.r + dt * 3.2);
      d = Math.sqrt(a.x * a.x + a.y * a.y) || 1e-6;
      var pull = strong * Math.min(1, d / 0.7) * dt / d; a.vx -= a.x * pull; a.vy -= a.y * pull;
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
        d = Math.sqrt(dd) || 1e-6; var deep = (reach - d) * 0.6 / d, ma = a.r * a.r * (a.ice ? 8 : 1), mb = b.r * b.r * (b.ice ? 8 : 1), wa = mb / (ma + mb), wb = 1 - wa;
        a.x -= dx * deep * wa; a.y -= dy * deep * wa; b.x += dx * deep * wb; b.y += dy * deep * wb;
      }
    }
    sweep(g); n = L.length; g.danger = 0;
    for (i = 0; i < n; i++) {
      a = L[i]; if (a.age === 0) continue;
      a.vx = (a.x - a.px) / dt; a.vy = (a.y - a.py) / dt;
      var v = Math.sqrt(a.vx * a.vx + a.vy * a.vy), most = a.landed ? g.swirl || slip ? 10 : 7 : 14, k = (v > most ? most / v : 1) * (a.touch ? 1 - (slip ? 0.8 : a.ice ? 20 : 3.2) * dt : 1);
      a.vx *= k; a.vy *= k;
      if (a.touch && !a.landed) { a.landed = true; g.events.push({ type: 'land', x: a.x, y: a.y, kind: a.kind, hard: Math.min(1, v / 10) }); }
      if (!a.landed && a.x * a.x + a.y * a.y < 0.02) a.landed = true;
      d = Math.sqrt(a.x * a.x + a.y * a.y) || 1; a.a += (a.vx * -a.y + a.vy * a.x) / d / a.r * dt * 0.6;
      a.out = a.landed && !g.calm && !a.ice && d + a.r > LIMIT + 0.12 ? a.out + dt : Math.max(0, a.out - dt * 3);
      g.danger = Math.max(g.danger, a.out / GRACE);
      if (a.out > GRACE) { g.over = true; g.events.push({ type: 'over', x: a.x, y: a.y }); return; }
    }
    if (has(g, 'spin')) turnAll(g, TURN * dt);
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
    if (g.hole > 2.2 && !g.list.length) { g.hole = 0; g.sky++; g.rules = rules(g.sky); g.swirl = null; g.tide = g.magnet = 0; g.ready = g.t + 0.6; g.events.push({ type: 'bang' }); }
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

  var api = { LIMIT: LIMIT, START: START, GRACE: GRACE, STEP: STEP, KINDS: KINDS, SUN: SUN, COMET: COMET, radius: radius, value: value, newGame: newGame, add: add, drop: drop, step: step, landing: landing,
    HOME: HOME, BEAT: BEAT, top: top, rules: rules, has: has, stage: stage, flick: flick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
