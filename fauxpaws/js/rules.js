/* Faux Paws: the rules, without any drawing (also run by tests/ and tools/bot.js).
 *
 * A painting is shown for a moment. The player draws its outline from memory in one line. The closer the copy, the
 * more points; a bad copy makes the guard suspicious, and the third one ends the round. Later paintings have a twist. */
(function (root) {
  'use strict';
  var LIST = typeof module === 'object' && module.exports ? require('../../shared/shapes.js') : root.Shapes;
  var STRIKES = 3, GREAT = 85, TWISTS = ['mirror', 'flip', 'ghost', 'torch'];

  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- how alike are two outlines? ----------
  function even(p, n) {      // n points at equal distances along a closed line
    var len = [0], i, a, b, out = [], k = 0, d, t; for (i = 1; i <= p.length; i++) { a = p[i - 1]; b = p[i % p.length]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    var all = len[p.length]; for (i = 0; i < n; i++) { d = all * i / n; while (len[k + 1] < d) k++; a = p[k]; b = p[(k + 1) % p.length]; t = len[k + 1] > len[k] ? (d - len[k]) / (len[k + 1] - len[k]) : 0; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    return out;
  }
  function middle(p) { var x = 0, y = 0, r = 0; p.forEach(function (q) { x += q[0]; y += q[1]; }); x /= p.length; y /= p.length; p.forEach(function (q) { r += Math.pow(q[0] - x, 2) + Math.pow(q[1] - y, 2); }); return { x: x, y: y, r: Math.sqrt(r / p.length) }; }
  function inside(p, x, y) { var c = false, i, j, a, b; for (i = 0, j = p.length - 1; i < p.length; j = i++) { a = p[i]; b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function apart(a, b) { var s = 0; a.forEach(function (p) { var m = 1e9, i, d; for (i = 0; i < b.length; i++) { d = (p[0] - b[i][0]) * (p[0] - b[i][0]) + (p[1] - b[i][1]) * (p[1] - b[i][1]); if (d < m) m = d; } s += Math.sqrt(m); }); return s / a.length; }
  // Where it was drawn and how large do not matter much: the drawing is moved and scaled onto the original first.
  // Gives { pct, k, x, y }: original = drawing * k + (x, y).
  function compare(drawn, original) {
    var a = even(drawn, 150), b = even(original, 150), m = middle(a), o = middle(b), k = Math.max(0.55, Math.min(2.4, o.r / (m.r || 1))), dx = o.x - m.x * k, dy = o.y - m.y * k, both = 0, any = 0, x, y, p, q;
    a = a.map(function (v) { return [v[0] * k + dx, v[1] * k + dy]; });
    for (y = -9; y < 110; y += 2.5) for (x = -9; x < 110; x += 2.5) { p = inside(a, x, y); q = inside(b, x, y); if (p && q) both++; if (p || q) any++; }
    var over = both / (any || 1), off = (apart(a, b) + apart(b, a)) / 2;
    var one = (over - 0.5) / 0.42, two = 1 - (off - 1.1) / 7; one = Math.max(0, Math.min(1, one)); two = Math.max(0, Math.min(1, two));
    return { pct: Math.round(100 * Math.pow(one * 0.4 + two * 0.6, 0.9)), k: k, x: dx, y: dy, over: over, off: off };
  }
  // The outline the player should draw, with the twist
  function wanted(job) { return job.shape.pts.map(function (p) { return [job.twist === 'mirror' ? 100 - p[0] : p[0], job.twist === 'flip' ? 100 - p[1] : p[1]]; }); }

  // ---------- a round ----------
  function newGame(seed) { var g = { r: rng(seed), t: 0, n: 0, score: 0, strikes: 0, streak: 0, best: 0, bestPct: 0, great: 0, passed: 0, twists: 0, wall: [], bag: [], old: [], job: null, phase: 'look', left: 0, over: false, events: [] }; next(g); return g; }
  function pick(g, tier) {
    var l = LIST.filter(function (s) { return s.tier === tier && g.old.indexOf(s.id) < 0; }), s = l[Math.floor(g.r() * l.length)]; g.old.push(s.id); if (g.old.length > 6) g.old.shift(); return s;
  }
  function next(g) {
    var n = ++g.n, tier = n < 4 ? 1 : n < 7 ? 2 : g.r() < 0.2 ? 1 : g.r() < 0.5 ? 2 : 3, s, twist = null, l;
    if (n === 4) tier = 1; s = pick(g, tier);
    if (n === 4 || (n > 5 && g.r() < 0.55)) { l = TWISTS.filter(function (t) { return t !== g.was && (t !== 'mirror' || s.turned); }); twist = n === 4 ? 'flip' : l[Math.floor(g.r() * l.length)]; g.was = twist; }
    g.job = { shape: s, twist: twist, look: Math.max(1.1, 2.7 - 0.09 * n) + (s.tier - 1) * 0.35 + (twist === 'torch' ? 1.5 : 0) + (twist === 'mirror' || twist === 'flip' ? 0.5 : 0), draw: Math.max(5.5, 13 - 0.35 * n) + s.tier, pass: Math.round(Math.min(82, 40 + n * 1.4)) };
    g.phase = 'look'; g.left = g.job.look; g.events.push({ type: 'look' });
  }
  function mult(g) { return Math.min(5, 1 + g.streak); }
  function blank(g) { if (g.phase === 'look') { g.phase = 'draw'; g.left = g.job.draw; g.events.push({ type: 'draw' }); } }
  // The line is done: line is [[x, y], ...] in the 100 x 100 box of the canvas. Too short a line does not count: returns null.
  function finish(g, line) {
    if (g.phase !== 'draw' || g.over) return null; var size = 0, i; for (i = 1; i < line.length; i++) size += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (line.length < 6 || size < 45) return null;
    var r = compare(line, wanted(g.job)); mark(g, r.pct, r, line); return r;
  }
  function mark(g, pct, r, line) {
    var ok = pct >= g.job.pass, m, p = 0; if (pct >= GREAT) { g.streak++; g.great++; } else g.streak = 0; m = mult(g); g.best = Math.max(g.best, g.streak); g.bestPct = Math.max(g.bestPct, pct);
    if (ok) { p = Math.round(pct * pct / 20 * (g.job.twist ? 2 : 1) * m / 5) * 5; g.score += p; g.passed++; if (g.job.twist) g.twists++; } else g.strikes++;
    var calm = pct >= 95 && g.strikes > 0; if (calm) g.strikes--;
    if (line) g.wall.push({ shape: g.job.shape, twist: g.job.twist, line: line, pct: pct, r: r, ok: ok });
    g.result = { pct: pct, ok: ok, points: p, mult: m, calm: calm, r: r, line: line, late: !line }; g.phase = 'judge'; g.left = 2.3; g.events.push({ type: 'judge', ok: ok, pct: pct, points: p });
    if (g.strikes >= STRIKES) { g.over = true; g.events.push({ type: 'over' }); }
  }
  function step(g, dt) {
    if (g.over) return; g.t += dt; g.left -= dt; if (g.left > 0) return;
    if (g.phase === 'look') blank(g); else if (g.phase === 'draw') { g.events.push({ type: 'late' }); if (g.phase === 'draw') mark(g, 0, null, null); } else next(g);
  }
  function skip(g) { if (g.phase === 'judge' && !g.over && g.left < 1.5) { g.left = 0; next(g); return true; } return false; }

  var R = { STRIKES: STRIKES, GREAT: GREAT, TWISTS: TWISTS, LIST: LIST, rng: rng, compare: compare, wanted: wanted, newGame: newGame, step: step, finish: finish, blank: blank, skip: skip, mult: mult, inside: inside };
  if (typeof module === 'object' && module.exports) module.exports = R; else root.Rules = R;
})(typeof window === 'undefined' ? this : window);
