/* Milky Wash: the rules, no DOM. A flying washing machine in a world of w x h that goes round: out on one side, in on the other.
 * Bundles of laundry split in two, small ones into socks. Two of the same kind make a pair, and every pair raises the multiplier.
 * There are PEGS pegs for odd socks: one too many and the line snaps. A sock that floats away takes one off the multiplier. Angles: 0 is up, clockwise.
 * Everything random comes from the seed, so a daily has the same laundry for everyone. */
(function (root) {
  'use strict';
  var STEP = 1 / 60, HEARTS = 3, PEGS = 3, KINDS = 10, AREA = 480000, SHIP = 19, BIG = 45, SMALL = 29, SOCK = 17, LIFE = 14, FIRE = 0.21, PULL = 105, WASH = 9;
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function turnTo(a, b) { var d = (b - a) % 6.28319; return d > 3.14159 ? d - 6.28319 : d < -3.14159 ? d + 6.28319 : d; }
  // The world has the shape of the screen and always the same area.
  function size(w, h) { var k = Math.sqrt(AREA / (w * h)); return { w: w * k, h: h * k }; }

  function newGame(seed, w, h) {
    var s = size(w || 390, h || 664), g = { r: rng(seed), w: s.w, h: s.h, t: 0, score: 0, hearts: HEARTS, mult: 1, top: 1, wave: 0, ship: { x: s.w / 2, y: s.h * 0.55, vx: 0, vy: 0, a: 0, safe: 2.2 }, aim: null, mx: 0, my: 0, gun: 0, soap: 0, next: 1.2,
      shots: [], bundles: [], socks: [], line: [], moth: null, mothIn: 14, iron: null, ironIn: 12, box: null, pairs: 0, run: 0, bestRun: 0, moths: 0, clean: 0, hurt: false, id: 0, events: [], over: false };
    return g;
  }
  function resize(g, w, h) { var s = size(w, h), kx = s.w / g.w, ky = s.h / g.h; g.w = s.w; g.h = s.h; [g.ship].concat(g.shots, g.bundles, g.socks, g.moth || [], g.box || []).forEach(function (o) { o.x *= kx; o.y *= ky; }); }
  // From a to b the short way round the edges.
  function gap(g, a, b) { var x = b.x - a.x, y = b.y - a.y; if (x > g.w / 2) x -= g.w; if (x < -g.w / 2) x += g.w; if (y > g.h / 2) y -= g.h; if (y < -g.h / 2) y += g.h; return { x: x, y: y, d: Math.sqrt(x * x + y * y) }; }
  function drift(g, o, dt) { o.x += o.vx * dt; o.y += o.vy * dt; if (o.x < 0) o.x += g.w; if (o.x >= g.w) o.x -= g.w; if (o.y < 0) o.y += g.h; if (o.y >= g.h) o.y -= g.h; }
  function haste(g) { return 1 + Math.min(2.4, (g.wave - 1) * 0.13); }

  function bundle(g, big, x, y, a, socks) { var v = (big ? 32 + g.r() * 24 : 55 + g.r() * 38) * haste(g), b = { id: ++g.id, big: big, r: big ? BIG : SMALL, x: x, y: y, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, hp: big ? 3 : 2, spin: (g.r() - 0.5) * 1.6, a: g.r() * 6, look: Math.floor(g.r() * 4), socks: socks, hit: 0 }; g.bundles.push(b); return b; }
  function wave(g) {
    g.wave++; var n = Math.min(11, 1 + Math.ceil(g.wave * 0.8)), kinds = Math.min(KINDS, 3 + Math.floor(g.wave * 0.7)), all = [], i, j, t;
    for (i = 0; i < n * 2; i++) { t = (i + g.wave) % 3 ? Math.floor(g.r() * kinds) : (i + g.wave) % kinds; all.push(t, t); }      // n big ones hold 2 n small ones, each with two socks: all of them have a friend somewhere
    for (i = all.length - 1; i > 0; i--) { j = Math.floor(g.r() * (i + 1)); t = all[i]; all[i] = all[j]; all[j] = t; }
    for (i = 0; i < n; i++) { var x, y, k = 0; do { x = g.r() * g.w; y = g.r() * g.h; } while (gap(g, g.ship, { x: x, y: y }).d < 230 - k && ++k < 150); bundle(g, true, x, y, g.r() * 6.283, all.slice(i * 4, i * 4 + 4)); }
    g.hurt = false; g.events.push({ type: 'wave', n: g.wave });
  }
  function sock(g, kind, x, y, vx, vy, wait) { g.socks.push({ id: ++g.id, kind: kind, x: x, y: y, vx: vx, vy: vy, a: g.r() * 6, spin: (g.r() - 0.5) * 2, t: 0, wait: wait || 0.35 }); }
  function burst(g, b) {
    var i = g.bundles.indexOf(b), a = Math.atan2(b.vx, -b.vy), pts = (b.big ? 20 : 30) * g.mult; if (i >= 0) g.bundles.splice(i, 1); g.score += pts; g.events.push({ type: 'burst', x: b.x, y: b.y, big: b.big, look: b.look, points: pts });
    if (b.big) { bundle(g, false, b.x, b.y, a + 0.6 + g.r() * 0.7, b.socks.slice(0, 2)).look = b.look; bundle(g, false, b.x, b.y, a - 0.6 - g.r() * 0.7, b.socks.slice(2)).look = b.look; }
    else b.socks.forEach(function (k, n) { var q = a + (n ? 1.4 : -1.4) + (g.r() - 0.5), v = 34 + g.r() * 26; sock(g, k, b.x, b.y, Math.sin(q) * v, -Math.cos(q) * v); });
  }
  function matches(g, s) { return g.line.indexOf(s.kind) >= 0; }
  function scatter(g, extra) { g.line.concat(extra).forEach(function (k, i, all) { var a = i / all.length * 6.283 + g.r(), v = 120 + g.r() * 60; sock(g, k, g.ship.x + Math.sin(a) * 30, g.ship.y - Math.cos(a) * 30, Math.sin(a) * v, -Math.cos(a) * v, 1.3); }); g.line = []; g.mult = Math.max(1, Math.floor(g.mult / 2)); g.run = 0; }
  function take(g, s) {
    var i = g.line.indexOf(s.kind), pts;
    if (i >= 0) { g.line.splice(i, 1); pts = 50 * g.mult; g.score += pts; g.mult++; g.top = Math.max(g.top, g.mult); g.pairs++; g.run++; g.bestRun = Math.max(g.bestRun, g.run); g.events.push({ type: 'pair', x: s.x, y: s.y, kind: s.kind, points: pts, mult: g.mult }); }
    else if (g.line.length < PEGS) { g.line.push(s.kind); g.events.push({ type: 'peg', x: s.x, y: s.y, kind: s.kind, n: g.line.length }); }
    else { scatter(g, [s.kind]); g.events.push({ type: 'snap', x: g.ship.x, y: g.ship.y }); }
  }
  function ouch(g, by) {
    var s = g.ship; g.hearts--; g.hurt = true; g.events.push({ type: 'ouch', x: s.x, y: s.y, by: by }); scatter(g, []); s.safe = 2.4; s.vx *= -0.4; s.vy *= -0.4;
    if (g.hearts <= 0) { g.over = true; g.events.push({ type: 'over' }); }
  }

  function step(g, dt) {
    if (g.over) return; g.t += dt; var s = g.ship, i, o, d, k;
    // the washing machine: it turns to where it is aimed and is pushed the way the player wants
    if (g.aim !== null) { d = turnTo(s.a, g.aim); k = 11 * dt; s.a += Math.max(-k, Math.min(k, d)); }
    s.vx += g.mx * 640 * dt; s.vy += g.my * 640 * dt; k = Math.exp(-(g.mx || g.my ? 1.5 : 2.1) * dt); s.vx *= k; s.vy *= k; drift(g, s, dt); s.safe = Math.max(0, s.safe - dt); g.soap = Math.max(0, g.soap - dt);
    g.gun -= dt; if (g.gun <= 0) { g.gun = FIRE; (g.soap ? [-0.22, 0, 0.22] : [0]).forEach(function (q) { var a = s.a + q; g.shots.push({ x: s.x + Math.sin(a) * 26, y: s.y - Math.cos(a) * 26, vx: Math.sin(a) * 470 + s.vx * 0.3, vy: -Math.cos(a) * 470 + s.vy * 0.3, t: 0 }); }); g.events.push({ type: 'shot' }); }
    g.shots = g.shots.filter(function (q) {
      q.t += dt; if (q.t > 0.72) return false; drift(g, q, dt);
      for (var n = 0; n < g.bundles.length; n++) { var b = g.bundles[n]; if (gap(g, q, b).d < b.r + 5) { b.hp--; b.hit = 0.12; b.vx += q.vx * 0.02; b.vy += q.vy * 0.02; g.events.push({ type: 'hit', x: q.x, y: q.y }); if (b.hp <= 0) burst(g, b); return false; } }
      if (g.moth && gap(g, q, g.moth).d < 30) { g.moth.hp--; g.moth.hit = 0.12; g.events.push({ type: 'hit', x: q.x, y: q.y }); if (g.moth.hp <= 0) shoo(g); return false; }
      return true;
    });
    for (i = 0; i < g.bundles.length; i++) { o = g.bundles[i]; drift(g, o, dt); o.a += o.spin * dt; o.hit = Math.max(0, o.hit - dt); }
    // socks: a friend of one on the line comes closer by itself
    for (i = g.socks.length - 1; i >= 0; i--) {
      o = g.socks[i]; o.t += dt; o.a += o.spin * dt; d = gap(g, o, s); if (o.t > o.wait && matches(g, o) && d.d < PULL) { o.vx += d.x / d.d * 520 * dt; o.vy += d.y / d.d * 520 * dt; } k = Math.exp(-0.35 * dt); if (Math.abs(o.vx) + Math.abs(o.vy) > 60) { o.vx *= k; o.vy *= k; } drift(g, o, dt);
      if (o.t > LIFE) { g.socks.splice(i, 1); g.mult = Math.max(1, g.mult - 1); g.events.push({ type: 'lost', x: o.x, y: o.y }); continue; }
      if (o.t > o.wait && d.d < SHIP + SOCK - 4) { g.socks.splice(i, 1); take(g, o); }
    }
    // things that hurt
    if (!s.safe) for (i = 0; i < g.bundles.length; i++) if (gap(g, g.bundles[i], s).d < g.bundles[i].r + SHIP - 7) { o = g.bundles[i]; o.hp = 0; burst(g, o); ouch(g, 'bundle'); return; }
    moth(g, dt); iron(g, dt); if (g.over) return;
    if (g.box) { o = g.box; o.t += dt; drift(g, o, dt); if (gap(g, o, s).d < SHIP + 24) { g.box = null; g.soap = WASH; g.events.push({ type: 'soap', x: o.x, y: o.y }); } else if (o.t > 14) g.box = null; }
    if (!g.bundles.length) { if (g.next === null) { g.next = 2.4; if (g.wave) { var pts = 100 * g.wave; g.score += pts; if (!g.hurt) g.clean++; g.events.push({ type: 'clear', n: g.wave, points: pts, clean: !g.hurt }); if (g.wave % 4 === 0 && g.hearts < HEARTS) { g.hearts++; g.events.push({ type: 'heart' }); } } } g.next -= dt; if (g.next <= 0) { g.next = null; wave(g); } }
  }
  // A moth flies from sock to sock and eats them. Chased away it drops a box of washing powder: three bubbles at a time.
  function moth(g, dt) {
    var m = g.moth; if (!m) { if (g.wave < 2) return; g.mothIn -= dt; if (g.mothIn <= 0 && g.socks.length) { var side = g.r() < 0.5; g.moth = { x: side ? 0 : g.w - 1, y: g.r() * g.h, vx: 0, vy: 0, hp: 3, hit: 0, t: 0, ate: 0 }; g.events.push({ type: 'moth' }); } return; }
    m.t += dt; m.hit = Math.max(0, m.hit - dt); var best = null, d; g.socks.forEach(function (s) { var q = gap(g, m, s); if (!best || q.d < best.d) { best = q; best.s = s; } });
    var full = m.ate >= 4 || m.t > 16, a = full || !best ? { x: m.x < g.w / 2 ? -1 : 1, y: Math.sin(m.t * 3), d: 1.2 } : best; m.vx += (a.x / a.d * 105 - m.vx) * dt * 2.4; m.vy += (a.y / a.d * 105 - m.vy) * dt * 2.4 + Math.sin(m.t * 9) * 60 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
    if (full && (m.x < -40 || m.x > g.w + 40)) { g.moth = null; g.mothIn = 15; return; } if (!full) { m.x = Math.max(0, Math.min(g.w - 1, m.x)); m.y = (m.y + g.h) % g.h; }
    if (!full && best && best.d < 26) { g.socks.splice(g.socks.indexOf(best.s), 1); m.ate++; g.events.push({ type: 'ate', x: m.x, y: m.y }); }
  }
  function shoo(g) { var m = g.moth, pts = 100 * g.mult; g.moth = null; g.mothIn = 16 + g.r() * 8; g.moths++; g.score += pts; g.box = { x: Math.max(0, Math.min(g.w - 1, m.x)), y: m.y, vx: (g.r() - 0.5) * 40, vy: (g.r() - 0.5) * 40, t: 0 }; g.events.push({ type: 'shoo', x: m.x, y: m.y, points: pts }); }
  // A hot iron crosses the sky in a straight line. A light shows the way first.
  function iron(g, dt) {
    var o = g.iron, s = g.ship; if (!o) { if (g.wave < 3 || !g.bundles.length) return; g.ironIn -= dt; if (g.ironIn > 0) return; var up = g.r() < 0.4, side = g.r() < 0.5 ? -1 : 1; g.iron = up ? { x: s.x, y: side < 0 ? g.h + 60 : -60, vx: 0, vy: side * (330 + 22 * Math.min(14, g.wave)), t: -1.3 } : { x: side > 0 ? -60 : g.w + 60, y: s.y, vx: side * (330 + 22 * Math.min(14, g.wave)), vy: 0, t: -1.3 }; g.events.push({ type: 'warn' }); return; }
    var was = o.t; o.t += dt; if (o.t < 0) return; if (was < 0) g.events.push({ type: 'iron' }); o.x += o.vx * dt; o.y += o.vy * dt;
    if (!s.safe && Math.abs(o.x - s.x) < 40 && Math.abs(o.y - s.y) < 36 && Math.hypot(o.x - s.x, o.y - s.y) < 42) { ouch(g, 'iron'); }
    if (o.x < -90 || o.x > g.w + 90 || o.y < -90 || o.y > g.h + 90) { g.iron = null; g.ironIn = Math.max(1.5, 12 - g.wave * 0.9) + g.r() * 4; }
  }

  // ---------- a computer player: sharp 0..1 how far ahead it looks and how well it aims; tidy: leaves odd socks when the line is full ----------
  function bot(g, sharp, tidy, r) {
    if (g.over) return; r = r || Math.random; var s = g.ship, o = g.bot || (g.bot = { at: 0, err: 0 }); if (g.t < o.at) return; o.at = g.t + 0.06 + (1 - sharp) * 0.25; o.err = (r() - 0.5) * (1 - sharp) * 0.9;
    var fx = 0, fy = 0, danger = 0; function flee(p, rad, w) { var ahead = 0.25 + 0.5 * sharp, d = gap(g, s, { x: p.x + ((p.vx || 0) - s.vx) * ahead * 0.5, y: p.y + ((p.vy || 0) - s.vy) * ahead * 0.5 }), n = d.d - rad - SHIP; if (n < 70) { var f = w * (70 - n) / 70; fx -= d.x / (d.d || 1) * f; fy -= d.y / (d.d || 1) * f; danger = Math.max(danger, f); } }
    g.bundles.forEach(function (b) { flee(b, b.r, 1); }); if (g.line.length >= PEGS && tidy) g.socks.forEach(function (k) { if (!matches(g, k)) flee(k, 0, 0.45); });
    if (g.iron) { var i = g.iron, off = i.vx ? s.y - i.y : s.x - i.x; if (Math.abs(off) < 70) { if (i.vx) fy += (off < 0 ? -1 : 1) * 1.4; else fx += (off < 0 ? -1 : 1) * 1.4; danger = 1; } }
    var goal = null; g.socks.forEach(function (k) { var ok = matches(g, k) ? 2 : g.line.length < (tidy ? PEGS - 1 : PEGS + 1) ? 1 : 0; if (!ok) return; var d = gap(g, s, k), v = d.d / ok; if (!goal || v < goal.v) goal = { v: v, d: d }; }); if (g.box) { var bd = gap(g, s, g.box); if (!goal || bd.d < goal.v) goal = { v: bd.d, d: bd }; }
    if (goal && danger < 0.75) { fx += goal.d.x / goal.d.d * 0.7; fy += goal.d.y / goal.d.d * 0.7; }
    var n = Math.hypot(fx, fy); g.mx = n > 0.15 ? fx / Math.max(1, n) : 0; g.my = n > 0.15 ? fy / Math.max(1, n) : 0;
    var t = null; g.bundles.concat(g.moth || []).forEach(function (b) { var d = gap(g, s, b); if (!t || d.d < t.d) { t = d; t.b = b; } }); if (t) { var lead = t.d / 470; g.aim = Math.atan2(t.x + t.b.vx * lead, -(t.y + t.b.vy * lead)) + o.err; }
  }

  var api = { STEP: STEP, HEARTS: HEARTS, PEGS: PEGS, KINDS: KINDS, LIFE: LIFE, BIG: BIG, SMALL: SMALL, SHIP: SHIP, WASH: WASH, newGame: newGame, resize: resize, gap: gap, matches: matches, take: take, bundle: bundle, sock: sock, step: step, bot: bot, rng: rng, turnTo: turnTo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
