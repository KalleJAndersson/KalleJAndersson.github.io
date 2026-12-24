/* Grease & Glory: the rules, no DOM. A workbench of 5 x 5. A swipe slides every part as far as it goes; two alike
 * that meet become the next part up, and a new part rolls in from the side you swiped away from. As soon as the
 * bench holds a part the car needs, it goes on the car. Three merges in one swipe give a roll of tape, which
 * goes with anything. Swipes are fuel: finish the job before the tank is empty. */
(function (root) {
  'use strict';
  var N = 5, TOP = 5, KINDS = ['wheels', 'engine', 'lights', 'cabin'], MAGNETS = 2, SHOWN = 3;
  var DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // What a job is made of. needs: how many parts; low and high: their sizes.
  function plan(n, extra, daily) {
    if (daily) return { kinds: 3, needs: 6, low: 3, high: 4.6, rust: 2, vice: 1, hens: 9 };
    if (extra) return { kinds: extra < 3 ? 3 : 4, needs: 6 + (extra >> 1), low: 3, high: 4.8, rust: 2 + extra % 3, vice: 1 + (extra > 3 ? 1 : 0), hens: extra % 2 ? 7 : 0 };
    return {
      kinds: n < 2 ? 1 : n < 11 ? 2 : n < 22 ? 3 : n % 3 ? 3 : 4, needs: n < 3 ? 1 + n : Math.min(7, 3 + Math.floor(n / 6)), low: n < 3 ? 2 : n < 14 ? 2.6 : 3, high: n > 21 && n % 3 === 0 ? 4.3 : Math.min(4.7, 3 + n * 0.075),
      rust: n < 6 ? 0 : [2, 1, 3][n % 3], vice: n < 10 ? 0 : n % 2 ? 0 : n > 20 ? 2 : 1, hens: n < 15 ? 0 : n % 3 === 0 ? 8 : n > 24 ? 11 : 0
    };
  }
  // o: { n, extra (1 to 6 or 0), daily, seed, fuel, s2, s3 }
  function create(o) {
    var p = plan(o.extra || o.n, !!o.extra, o.daily), rand = rng(o.seed), i, kinds = [], all = [0, 1, 2, 3];
    if (o.n === 1) all = [0]; for (i = 0; i < p.kinds; i++) kinds.push(all.splice(o.n === 2 ? 0 : Math.floor(rand() * all.length), 1)[0]);
    var g = { cells: [], plan: p, kinds: kinds, need: [], done: 0, fuel: o.fuel || 9999, s2: o.s2 || 0, s3: o.s3 || 0, magnets: MAGNETS, rand: rand, id: 1, swipes: 0, points: 0, best: 0, tapes: 0, hensOff: 0, henIn: p.hens, next: null, over: false, won: false };
    g.full = g.fuel;
    for (i = 0; i < N * N; i++) g.cells.push(null);
    for (i = 0; i < p.needs; i++) g.need.push({ c: kinds[i % kinds.length], t: Math.max(2, Math.min(TOP, Math.round(p.low + rand() * (p.high - p.low)))), done: false });
    for (i = g.need.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = g.need[i]; g.need[i] = g.need[j]; g.need[j] = t; }
    g.need.sort(function (a, b) { return a.t - b.t; });      // the small jobs first
    function free() { var c, tries = 0; do { c = Math.floor(rand() * N * N); } while (g.cells[c] && tries++ < 200); return c; }
    for (i = 0; i < p.vice; i++) g.cells[[12, 6, 18, 8, 16][Math.floor(rand() * 5)]] = { k: 'vice', id: g.id++ };
    for (i = 0; i < p.rust; i++) g.cells[free()] = { k: 'part', c: kinds[i % kinds.length], t: 1 + Math.floor(rand() * 2.4), rust: true, id: g.id++ };
    if (o.n === 1 && !o.extra) { g.cells[11] = part(g, 0, 1); g.cells[13] = part(g, 0, 1); }
    else if (o.n === 3 && !o.extra) [[0, 1], [4, 1], [10, 1], [14, 1], [20, 1], [24, 1]].forEach(function (s, i) { g.cells[s[0]] = part(g, kinds[Math.floor(i / 2) % 2], s[1]); });   // one swipe, three merges
    else for (i = 0; i < 3; i++) g.cells[free()] = part(g, kinds[i % kinds.length], 1);
    g.next = pick(g);
    return g;
  }
  function part(g, c, t) { return { k: 'part', c: c, t: t, id: g.id++ }; }
  function shown(g) { return g.need.filter(function (q) { return !q.done; }).slice(0, SHOWN); }
  // The part that rolls in next: only kinds the car still needs, more often the ones wanted now.
  function pick(g) {
    var left = g.need.filter(function (q) { return !q.done; }); if (!left.length) return null;
    var list = g.rand() < 0.6 ? left.slice(0, SHOWN) : left, q = list[Math.floor(g.rand() * list.length)];
    return { c: q.c, t: g.rand() < 0.12 ? 2 : 1 };
  }
  function joins(a, b) {      // may a slide onto b?
    if (!a || !b || a.rust) return false;
    if (a.k === 'tape') return b.k === 'part' && b.t < TOP;
    if (b.k === 'tape') return a.k === 'part' && a.t < TOP;
    return a.k === 'part' && b.k === 'part' && a.c === b.c && a.t === b.t && a.t < TOP;
  }
  function fixed(q) { return q && (q.k === 'vice' || q.rust); }
  // Works out a swipe without doing it: { cells, moves: [{id, from, to}], merges: [{a, b, at, part}] } or null if nothing moves.
  function slide(cells, dir, id) {
    var d = DIRS[dir], out = cells.slice(), moves = [], merges = [], line, i;
    for (line = 0; line < N; line++) {
      var spots = [], done = {};
      for (i = 0; i < N; i++) { var a = d[0] < 0 || d[1] < 0 ? i : N - 1 - i; spots.push(d[0] ? line * N + a : a * N + line); }
      for (i = 1; i < N; i++) {
        var q = out[spots[i]]; if (!q || fixed(q)) continue;
        var j = i; while (j > 0 && !out[spots[j - 1]]) j--;
        var hit = j > 0 ? out[spots[j - 1]] : null;
        if (hit && !done[j - 1] && joins(q, hit)) {
          var base = q.k === 'tape' ? hit : q, made = { k: 'part', c: base.c, t: base.t + 1, id: id ? id() : -1 };
          out[spots[i]] = null; out[spots[j - 1]] = made; done[j - 1] = true;
          merges.push({ a: q, b: hit, at: spots[j - 1], from: spots[i], part: made });
        } else if (j !== i) { out[spots[i]] = null; out[spots[j]] = q; moves.push({ id: q.id, from: spots[i], to: spots[j] }); }
      }
    }
    return moves.length || merges.length ? { cells: out, moves: moves, merges: merges } : null;
  }
  function near(i) { var x = i % N, y = Math.floor(i / N), o = []; if (x) o.push(i - 1); if (x < N - 1) o.push(i + 1); if (y) o.push(i - N); if (y < N - 1) o.push(i + N); return o; }

  // Does it. Returns { moves, merges, taken: [{part, at, need}], hens: [{id, at}], tape: place or -1, came: place or -1 } or null.
  function swipe(g, dir) {
    if (g.over || g.fuel < 1) return null;
    var s = slide(g.cells, dir, function () { return g.id++; }); if (!s) return null;
    g.cells = s.cells; g.swipes++; g.fuel--;
    s.taken = []; s.hens = []; s.tape = s.came = -1;
    var n = s.merges.length; g.best = Math.max(g.best, n); s.merges.forEach(function (m) { g.points += 10 * Math.pow(2, m.part.t - 1) * n; });
    // hens fly off when something clangs next to them, and leave an egg's worth of fuel
    s.merges.forEach(function (m) { near(m.at).forEach(function (i) { var h = g.cells[i]; if (h && h.k === 'hen') { g.cells[i] = null; s.hens.push({ id: h.id, at: i }); g.fuel++; g.hensOff++; } }); });
    take(g, s.taken);
    if (g.need.every(function (q) { return q.done; })) { g.over = g.won = true; g.points += g.fuel * 20; return s; }
    var d = DIRS[dir], edge = [], i;
    for (i = 0; i < N; i++) { var c = d[0] ? i * N + (d[0] < 0 ? N - 1 : 0) : (d[1] < 0 ? (N - 1) * N : 0) + i; if (!g.cells[c]) edge.push(c); }
    if (!edge.length) for (i = 0; i < N * N; i++) if (!g.cells[i]) edge.push(i);
    if (edge.length) {
      s.came = edge.splice(Math.floor(g.rand() * edge.length), 1)[0];
      if (g.plan.hens && --g.henIn <= 0 && g.cells.filter(function (q) { return q && q.k === 'hen'; }).length < 2) { g.henIn = g.plan.hens; g.cells[s.came] = { k: 'hen', id: g.id++ }; }
      else { g.cells[s.came] = part(g, g.next.c, g.next.t); g.next = pick(g); }
    }
    if (n >= 3 && edge.length) { s.tape = edge[Math.floor(g.rand() * edge.length)]; g.cells[s.tape] = { k: 'tape', id: g.id++ }; g.tapes++; }
    take(g, s.taken);      // a part that rolled in can be just what was missing
    if (g.need.every(function (q) { return q.done; })) { g.over = g.won = true; g.points += g.fuel * 20; }
    return s;
  }
  // The car takes what it needs, one at a time, as long as the bench has it. A part goes to the first wish on show.
  function take(g, out) {
    for (var again = true; again;) {
      again = false;
      var list = shown(g);
      for (var k = 0; k < list.length && !again; k++) for (var i = 0; i < N * N; i++) {
        var q = g.cells[i];
        if (q && q.k === 'part' && !q.rust && q.c === list[k].c && q.t === list[k].t) { g.cells[i] = null; list[k].done = true; g.done++; g.points += 50 * q.t; out.push({ part: q, at: i, need: g.need.indexOf(list[k]) }); again = true; break; }
      }
    }
  }
  // The scrap magnet lifts one thing away, whatever it is but the vice.
  function lift(g, i) { var q = g.cells[i]; if (g.over || !g.magnets || !q || q.k === 'vice') return null; g.cells[i] = null; g.magnets--; return q; }
  function moves(g) { return Object.keys(DIRS).filter(function (d) { return slide(g.cells, d); }); }
  function stuck(g) { return !g.over && (g.fuel < 1 || (!g.magnets && !moves(g).length)); }
  function jammed(g) { return !g.over && !moves(g).length; }
  function stars(g) { return !g.won ? 0 : g.fuel >= g.s3 ? 3 : g.fuel >= g.s2 ? 2 : 1; }

  var api = { N: N, TOP: TOP, KINDS: KINDS, DIRS: DIRS, SHOWN: SHOWN, rng: rng, plan: plan, create: create, slide: slide, swipe: swipe, shown: shown, lift: lift, moves: moves, stuck: stuck, jammed: jammed, stars: stars, joins: joins, near: near };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
