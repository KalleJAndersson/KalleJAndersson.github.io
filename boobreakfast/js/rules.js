/* Boo & Breakfast: the rules, no DOM. A board of 6 x 7. Tap a box to get a thing (one moon each), put two alike
 * together to get the next one, serve what the guests ask for. The twist is the domino: when a new thing lands
 * next to one exactly like it, they merge by themselves, and every such extra merge gives a moon back. */
(function (root) {
  'use strict';
  var W = 6, H = 7, TOP = 5, SEATS = 3;
  var CHAINS = ['breakfast', 'light', 'linen', 'potion'];
  var GUESTS = 9;

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function near(i) {
    var x = i % W, y = Math.floor(i / W), out = [];
    if (x) out.push(i - 1); if (x < W - 1) out.push(i + 1); if (y) out.push(i - W); if (y < H - 1) out.push(i + W);
    return out;
  }
  function worth(t) { return Math.pow(2, t - 1); }

  // What a night is made of. orders: how many guests; hard: 0 to 1; boxes: which kinds each box gives.
  function plan(n, extra, daily) {
    if (daily) return { orders: 7, hard: 0.6, boxes: [[0, 3], [1, 2]], webs: 4, cat: 1, ghost: 0, two: 0.35 };
    if (extra) return { orders: 8 + Math.floor(n / 3), hard: 0.8 + n * 0.03, boxes: [[0, 3], [1, 2]], webs: 4 + n, cat: n > 1 ? 2 : 1, ghost: n % 2 ? 7 : 9, two: 0.5 };
    return {
      orders: n === 1 ? 3 : Math.min(8, 3 + Math.floor((n + 1) / 4)), hard: Math.min(0.85, n / 32),
      boxes: n < 5 ? [[0]] : n < 9 ? [[0], [1]] : n < 13 ? [[0], [1, 2]] : [[0, 3], [1, 2]],
      webs: n < 4 ? 0 : 2 + n % 4, cat: n < 10 ? 0 : n % 3 === 1 || n > 24 ? 1 : 0, ghost: n < 16 ? 0 : n % 3 === 1 ? 0 : 10, two: n < 7 ? 0 : 0.2 + n / 100
    };
  }

  // o: { n, extra (1 to 6 or 0), daily, seed, moons, s2, s3 }
  function create(o) {
    var p = plan(o.extra || o.n, !!o.extra, o.daily), rand = rng(o.seed), i;
    var g = { W: W, H: H, cells: [], queue: [], seats: [], moon: 0, got: 0, taps: 0, best: 0, extraMerges: 0, served: 0, plan: p, rand: rand, id: 1, ghostIn: p.ghost, over: false, won: false };
    for (i = 0; i < W * H; i++) g.cells.push(null);
    p.boxes.forEach(function (kinds, k) { g.cells[W * 3 + (p.boxes.length === 1 ? 2 : 1 + k * 3)] = { k: 'box', box: k, kinds: kinds, id: g.id++ }; });
    var kinds = []; p.boxes.forEach(function (b) { kinds = kinds.concat(b); });
    function free() { var c, tries = 0; do { c = Math.floor(rand() * W * H); } while (g.cells[c] && tries++ < 200); return c; }
    var last = [];
    for (i = 0; i < p.orders; i++) {
      var want = [], m = rand() < p.two ? 2 : 1;
      for (var j = 0; j < m; j++) {
        var c; do { c = kinds[Math.floor(rand() * kinds.length)]; } while (kinds.length > 1 && j && c === want[0].c);
        var t = o.n === 1 && !o.extra && !o.daily ? 2 + (i > 0) : Math.min(TOP, 2 + Math.floor(rand() * 1.6 + p.hard * 2.1));
        if (m === 2 && t > 4) t = 4;
        want.push({ c: c, t: t });
      }
      var who; do { who = Math.floor(rand() * GUESTS); } while (last.indexOf(who) >= 0); last = last.slice(-2).concat(who);
      g.queue.push({ who: who, want: want, id: g.id++ });
    }
    for (i = 0; i < p.webs; i++) g.cells[free()] = { k: 'item', c: kinds[Math.floor(rand() * kinds.length)], t: 1 + Math.floor(rand() * 3), web: true, id: g.id++ };
    for (i = 0; i < p.cat; i++) g.cells[free()] = { k: 'cat', id: g.id++ };
    if (o.n === 2 && !o.extra && !o.daily) {   // the night that shows the domino: egg, egg, toast, croissant in a row
      [[25, 1], [32, 1], [33, 2], [34, 3]].forEach(function (s) { g.cells[s[0]] = { k: 'item', c: 0, t: s[1], id: g.id++ }; });
      g.queue[0].want = [{ c: 0, t: 4 }];
      g.seats = [null, g.queue.shift(), null];   // one guest at a time, so nobody takes a piece of the row
    }
    while (g.seats.length < SEATS) g.seats.push(g.queue.shift() || null);
    g.moon = o.moons || 999; g.full = g.moon; g.s2 = o.s2 || 0; g.s3 = o.s3 || 0;
    return g;
  }

  function empty(g, from) {       // the free place closest to a box
    var x = from % W, y = Math.floor(from / W), best = -1, d = 99;
    for (var i = 0; i < W * H; i++) if (!g.cells[i]) { var e = Math.abs(i % W - x) + Math.abs(Math.floor(i / W) - y) + (i % W) * 0.01; if (e < d) { d = e; best = i; } }
    return best;
  }
  // Tap a box. Returns the place of the new thing, or -1 (no room or no moons).
  function tap(g, i) {
    var b = g.cells[i];
    if (g.over || !b || b.k !== 'box' || g.moon < 1) return -1;
    var to = empty(g, i);
    if (to < 0) return -1;
    var c = b.kinds[b.kinds.length > 1 && g.rand() < 0.45 ? 1 : 0];
    g.cells[to] = { k: 'item', c: c, t: g.rand() < 0.1 ? 2 : 1, id: g.id++ };
    g.moon--; g.taps++;
    if (g.ghostIn) g.ghostIn--;
    return to;
  }
  // The ghost swaps two things. Returns [a, b] or null. Call after a tap when g.ghostIn is 0.
  function haunt(g) {
    if (!g.plan.ghost || g.ghostIn > 0) return null;
    g.ghostIn = g.plan.ghost;
    var list = [];
    g.cells.forEach(function (c, i) { if (c && c.k === 'item' && !c.web) list.push(i); });
    if (list.length < 2) return null;
    var a = list.splice(Math.floor(g.rand() * list.length), 1)[0], b = list[Math.floor(g.rand() * list.length)], t = g.cells[a];
    g.cells[a] = g.cells[b]; g.cells[b] = t;
    return [a, b];
  }
  function same(a, b) { return !!a && !!b && a.k === 'item' && b.k === 'item' && a.c === b.c && a.t === b.t && a.t < TOP; }
  function movable(c) { return !!c && !c.web && c.k !== 'cat'; }
  function can(g, a, b) {
    var x = g.cells[a], y = g.cells[b];
    if (a === b || g.over || !movable(x)) return '';
    if (!y) return 'move';
    if (same(x, y)) return 'merge';
    return movable(y) ? 'swap' : '';
  }
  // Move the thing at a to b. Returns 'move', 'swap', 'merge' or ''. After a merge, call react until it gives -1.
  function move(g, a, b) {
    var how = can(g, a, b), x = g.cells[a];
    if (how === 'move' || how === 'swap') { g.cells[a] = g.cells[b]; g.cells[b] = x; }
    if (how === 'merge') { g.cells[a] = null; g.cells[b] = { k: 'item', c: x.c, t: x.t + 1, id: g.id++ }; g.run = 1; g.best = Math.max(g.best, 1); }
    return how;
  }
  function reach(g, i, c, t, used) {   // the places the domino would run through from here, with a new thing of kind c, size t
    if (t >= TOP) return [];
    var best = [];
    near(i).forEach(function (j) { var q = g.cells[j]; if (used.indexOf(j) < 0 && q && q.k === 'item' && q.c === c && q.t === t) { var r = [j].concat(reach(g, j, c, t + 1, used.concat(j))); if (r.length > best.length) best = r; } });
    return best;
  }
  // Shown while a thing is held over another: where the domino would go.
  function preview(g, a, b) { var x = g.cells[a]; return can(g, a, b) === 'merge' ? [b].concat(reach(g, b, x.c, x.t + 1, [a, b])) : []; }
  // One step of the domino: the new thing at i jumps onto a neighbour just like it. Returns where it is now, or -1.
  function react(g, i) {
    var me = g.cells[i], to = -1, best = -1;
    if (!me || me.k !== 'item' || me.t >= TOP) return -1;
    near(i).forEach(function (j) { if (same(me, g.cells[j])) { var r = reach(g, j, me.c, me.t + 1, [i, j]).length; if (r > best) { best = r; to = j; } } });
    if (to < 0) return -1;
    g.cells[i] = null; g.cells[to] = { k: 'item', c: me.c, t: me.t + 1, id: g.id++ };
    g.run++; g.best = Math.max(g.best, g.run); g.moon++; g.got++; g.extraMerges++;
    return to;
  }
  // The cat wakes when something merges next to it and lies down somewhere else. Returns [[from, to], ...].
  function wake(g, spots) {
    var out = [], done = [];
    spots.forEach(function (s) {
      near(s).forEach(function (j) {
        var cat = g.cells[j];
        if (!cat || cat.k !== 'cat' || done.indexOf(cat.id) >= 0) return;
        var free = []; g.cells.forEach(function (c, i) { if (!c && near(s).indexOf(i) < 0) free.push(i); });
        if (!free.length) return;
        var to = free[Math.floor(g.rand() * free.length)];
        g.cells[to] = cat; g.cells[j] = null; done.push(cat.id); out.push([j, to]);
      });
    });
    return out;
  }
  // Where the things a guest wants are, one place per wish (-1 when missing).
  function find(g, seat) {
    var s = g.seats[seat], used = [];
    return s ? s.want.map(function (w) {
      for (var i = 0; i < W * H; i++) { var c = g.cells[i]; if (c && c.k === 'item' && !c.web && c.c === w.c && c.t === w.t && used.indexOf(i) < 0) { used.push(i); return i; } }
      return -1;
    }) : [];
  }
  function ready(g, seat) { var f = find(g, seat); return f.length > 0 && f.indexOf(-1) < 0; }
  // Returns the places the things were taken from, or null.
  function serve(g, seat) {
    if (g.over || !ready(g, seat)) return null;
    var f = find(g, seat);
    f.forEach(function (i) { g.cells[i] = null; });
    g.seats[seat] = g.queue.shift() || null; g.served++;
    if (!g.seats.some(Boolean)) { g.over = true; g.won = true; }
    return f;
  }
  function stars(g) { return !g.won ? 0 : g.moon >= g.s3 ? 3 : g.moon >= g.s2 ? 2 : 1; }
  // No moons, nothing to merge and nobody to serve: the night is over.
  function stuck(g) {
    if (g.over) return false;
    for (var s = 0; s < SEATS; s++) if (ready(g, s)) return false;
    var room = g.cells.some(function (c) { return !c; });
    if (g.moon > 0 && room) return false;
    for (var i = 0; i < W * H; i++) if (movable(g.cells[i])) for (var j = 0; j < W * H; j++) if (i !== j && same(g.cells[i], g.cells[j])) return false;
    return true;
  }

  var api = { W: W, H: H, TOP: TOP, SEATS: SEATS, CHAINS: CHAINS, GUESTS: GUESTS, rng: rng, near: near, worth: worth, plan: plan, create: create, tap: tap, haunt: haunt, preview: preview, can: can, move: move,
    react: react, wake: wake, find: find, ready: ready, serve: serve, stars: stars, stuck: stuck, same: same, movable: movable };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
