/* Hands Full: the rules, no DOM. A messy pile on the sea floor; an octopus holds what you pick, one thing per arm.
 * Three alike and they are gone. All arms full: the last three float back onto the pile and a heart is lost.
 * The pile is made backwards from one way to clear it, so every pile can be cleared without losing a heart. */
(function (root) {
  'use strict';
  var KINDS = 20, W = 360, H = 400, HEARTS = 3, ARMS = 7;

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // n things of k kinds, size in the 360 x 400 field, layers; then the surprises.
  function plan(n, extra, daily) {
    if (daily) return { n: 60, k: 11, size: 66, layers: 4, clams: 3, crabs: 1, ties: 3, sleep: 0, dark: false, room: 5 };
    if (extra) return { n: 72 + 6 * extra, k: 13 + (extra > 3), size: 62 - extra, layers: 5, clams: 4, crabs: 1 + (extra > 3), ties: 4 + (extra >> 1), sleep: extra % 2 ? 3 : 0, dark: true, room: 6 };
    if (n <= 3) return { n: [9, 18, 24][n - 1], k: [3, 4, 5][n - 1], size: 84 - n * 4, layers: n, clams: 0, crabs: 0, ties: 0, sleep: 0, dark: false, room: 4 };
    return {
      n: 24 + Math.floor((n - 3) * 1.75 / 1) * 1 - (24 + Math.floor((n - 3) * 1.75)) % 3 + (n % 3 === 0 ? 6 : 0), k: Math.min(13, 5 + Math.floor(n / 3)), size: Math.max(60, 75 - Math.floor(n / 2)), layers: Math.min(5, 3 + Math.floor(n / 11)),
      clams: n < 5 ? 0 : n % 3 === 2 ? 3 : n > 18 ? 2 : 0, crabs: n < 9 ? 0 : n % 3 === 0 ? 1 : n > 26 ? 1 : 0, ties: n < 13 ? 0 : n % 3 === 1 ? 3 : n > 22 ? 2 : 0,
      sleep: n < 17 ? 0 : n % 4 === 1 ? 3 : 0, dark: n > 24, room: n < 10 ? 5 : 6
    };
  }
  var SHAPES = [
    function (x, y) { return x * x + y * y < 1; },
    function (x, y) { return y > -0.95 && Math.abs(x) < 0.32 + (y + 0.95) * 0.4 && y < 0.95; },
    function (x, y) { return Math.abs(x) + Math.abs(y) * 0.85 < 1.12; },
    function (x, y) { var a = x - 0.48, b = x + 0.48; return (a * a * 3.4 + y * y < 1) || (b * b * 3.4 + y * y < 1); },
    function (x, y) { return Math.abs(x) < 0.98 && Math.abs(y) < 0.8; },
    function (x, y) { var r = x * x + y * y; return r < 1.02 && r > 0.1; }
  ];

  function layout(p, rand, shape) {
    var out = [], l, tries = 0, sx = W / 2 - p.size * 0.5, sy = H / 2 - p.size * 0.5, inside = SHAPES[shape];
    // enough room: thin the layers out, or stack more of them, until there are exactly n
    for (l = 0; out.length < p.n && l < 14; l++) {
      var step = p.size * 0.93, ox = (l % 2) * step / 2 + (rand() - 0.5) * 8, oy = (l % 3) * step / 3 + (rand() - 0.5) * 8, k = 1 - Math.min(0.42, l * 0.075), spots = [];
      for (var gy = -5; gy <= 5; gy++) for (var gx = -5; gx <= 5; gx++) {
        var x = gx * step + ox + (gy % 2 ? step / 2 : 0), y = gy * step * 0.9 + oy;
        if (inside(x / sx / k, y / sy / k) && Math.abs(x) <= sx && Math.abs(y) <= sy) spots.push([x + (rand() - 0.5) * p.size * 0.3, y + (rand() - 0.5) * p.size * 0.3]);
      }
      var left = Math.max(1, p.layers - l), want = Math.min(spots.length, Math.ceil((p.n - out.length) / left));
      while (want-- > 0) { var s = spots.splice(Math.floor(rand() * spots.length), 1)[0]; out.push({ x: Math.max(-sx, Math.min(sx, s[0])) + W / 2, y: Math.max(-sy, Math.min(sy, s[1])) + H / 2, rot: (rand() - 0.5) * 0.9 }); }
    }
    return out.slice(0, p.n);
  }
  function covers(g, a, b) { var dx = a.x - b.x, dy = a.y - b.y, d = g.size * 0.7; return dx * dx + dy * dy < d * d; }

  // o: { n, extra, daily, seed }
  function create(o) {
    var p = plan(o.n, o.extra, o.daily), rand = rng(o.seed), i, j;
    var g = { plan: p, size: p.size, rand: rand, things: [], tray: [], hearts: HEARTS, arms: ARMS, asleep: p.sleep, matches: 0, picks: 0, left: p.n, points: 0, streak: 0, since: 0, top: p.n, over: false, won: false, crabs: [] };
    var spots = layout(p, rand, p.n < 24 ? 0 : (o.extra || o.n || Math.floor(rand() * 6)) % SHAPES.length);
    g.things = spots.map(function (s, k) { return { id: k, z: k, x: s.x, y: s.y, rot: s.rot, kind: -1, clam: false, open: true, tie: -1, gone: false }; });
    // take the pile apart from the top in a random order, handing out kinds so the arms never hold more than p.room
    var kinds = []; for (i = 0; i < KINDS; i++) kinds.push(i);
    for (i = KINDS - 1; i > 0; i--) { j = Math.floor(rand() * (i + 1)); var t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
    kinds = kinds.slice(0, p.k);
    var hold = {}, held = 0, fresh = p.n / 3, turn = 0;
    for (var step = 0; step < p.n; step++) {
      var free = g.things.filter(function (q) { return q.kind < 0 && !g.things.some(function (r) { return r.kind < 0 && r.z > q.z && covers(g, r, q); }); });
      var q = free[Math.floor(rand() * free.length)], open = Object.keys(hold), use;
      if (fresh && (!open.length || (held < p.room - 1 && rand() < 0.62))) {      // begin a new three of a kind not being held
        var pool = kinds.filter(function (k) { return !hold[k]; });
        use = pool.length ? pool[turn++ % pool.length] : +open[0];
        if (pool.length) { hold[use] = 0; fresh--; }
      } else use = +open[Math.floor(rand() * open.length)];
      q.kind = use; hold[use]++; held++;
      if (hold[use] === 3) { delete hold[use]; held -= 3; }
    }
    // surprises
    var list = g.things.slice(); for (i = list.length - 1; i > 0; i--) { j = Math.floor(rand() * (i + 1)); t = list[i]; list[i] = list[j]; list[j] = t; }
    for (i = 0; i < p.clams; i++) { q = list.pop(); q.clam = true; q.open = i % 2 === 0; }
    for (i = 0; i < p.ties; i++) {
      q = list.pop(); var best = null, d = 1e9;
      list.forEach(function (r) { var e = Math.hypot(r.x - q.x, r.y - q.y); if (r.kind !== q.kind && e > g.size * 0.75 && e < d && Math.abs(r.z - q.z) < p.n / p.layers) { d = e; best = r; } });
      if (best) { list.splice(list.indexOf(best), 1); q.tie = best.id; best.tie = q.id; }
    }
    g.crabs = []; for (i = 0; i < p.crabs; i++) g.crabs.push(-1);
    scuttle(g);
    return g;
  }

  function covered(g, q) { return g.things.some(function (r) { return !r.gone && r.z > q.z && r !== q && covers(g, r, q); }); }
  function why(g, q) {      // '' when it can be taken
    if (q.gone || g.over) return 'gone';
    if (covered(g, q)) return 'covered';
    if (g.crabs.indexOf(q.id) >= 0) return 'crab';
    if (q.clam && !q.open) return 'clam';
    if (q.tie >= 0 && !g.things[q.tie].gone && covered(g, g.things[q.tie])) return 'tie';
    return '';
  }
  function free(g) { return g.things.filter(function (q) { return !why(g, q); }); }
  function room(g) { return g.arms - (g.asleep ? 1 : 0); }
  // Crabs sit down on something that could be taken, but never on the last few.
  function scuttle(g) {
    g.crabs = g.crabs.map(function (at, i) {
      var list = g.things.filter(function (q) { return !q.gone && !q.clam && q.tie < 0 && q.id !== at && g.crabs.indexOf(q.id) < 0 && !covered(g, q); });
      return list.length < 5 ? -1 : list[Math.floor(g.rand() * list.length)].id;
    });
  }
  function add(g, q, ev) {
    q.gone = true; g.left--; g.since++;
    var at = -1; g.tray.forEach(function (r, i) { if (r.kind === q.kind) at = i; });
    if (at < 0) g.tray.push(q); else g.tray.splice(at + 1, 0, q);
    ev.push({ e: 'hold', id: q.id });
    var three = g.tray.filter(function (r) { return r.kind === q.kind; });
    if (three.length === 3) {
      g.tray = g.tray.filter(function (r) { return r.kind !== q.kind; });
      g.streak = g.since <= 4 && g.matches ? g.streak + 1 : 1; g.since = 0; g.matches++; g.points += 100 + 50 * Math.min(6, g.streak - 1);
      ev.push({ e: 'match', ids: three.map(function (r) { return r.id; }), streak: g.streak });
      if (g.asleep && --g.asleep === 0) ev.push({ e: 'awake' });
    }
  }
  // Take thing id. Returns what happened, in order, or null when it cannot be taken.
  function pick(g, id) {
    var q = g.things[id], ev = [];
    if (!q || why(g, q)) return null;
    g.picks++;
    add(g, q, ev);
    if (q.tie >= 0 && !g.things[q.tie].gone) add(g, g.things[q.tie], ev);
    if (g.tray.length >= room(g) && g.left > 0) {      // hands full
      g.hearts--; g.streak = 0;
      if (g.hearts <= 0) { g.over = true; ev.push({ e: 'lost' }); return ev; }
      var back = g.tray.splice(Math.max(0, g.tray.length - 3), 3);
      back.forEach(function (r, i) { r.gone = false; r.tie = -1; r.clam = false; r.z = g.top++; r.x = W / 2 + (i - 1) * g.size * 0.98; r.y = H * 0.5 + (i % 2 ? -12 : 10); r.rot = (g.rand() - 0.5) * 0.6; g.left++; });
      ev.push({ e: 'drop', ids: back.map(function (r) { return r.id; }) });
    }
    g.things.forEach(function (r) { if (r.clam && !r.gone) r.open = !r.open; if (r.tie >= 0 && g.things[r.tie].gone) r.tie = -1; });
    scuttle(g);
    if (!g.left) { g.over = true; g.won = true; g.points += 500 * g.hearts; ev.push({ e: 'won' }); }
    else if (!free(g).length) {      // only shut clams left: they open for you
      g.things.forEach(function (r) { if (r.clam && !r.gone) r.open = true; });
    }
    return ev;
  }

  var api = { KINDS: KINDS, W: W, H: H, HEARTS: HEARTS, ARMS: ARMS, rng: rng, plan: plan, create: create, covers: covers, covered: covered, why: why, free: free, room: room, pick: pick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
