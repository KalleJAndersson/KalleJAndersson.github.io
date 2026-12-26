/* Bank Holiday: the rules, no DOM. Bags fall into the round hold of a plane, W x H places with the two lower corners cut off.
 * A full shelf sends every bag that touches it down the belt, whole. After a number of bags the plane banks: everything slides
 * to one side as far as it goes, falls into the gaps, and shelves that fill up then count three times. y grows downwards.
 * Everything random comes from the seed, so a daily is the same flight for everyone. */
(function (root) {
  'use strict';
  var W = 8, H = 13, STEP = 1 / 60, SHELVES = 5, BANK = 3;      // SHELVES: full shelves per flight
  var LEAN = 0.62, SLIDE = 0.42, BACK = 0.24, CLEAR = 0.4, DROP = 0.24;
  // The places a bag takes when it stands as it was packed: [x, y]. often: how many of them in a load of bags, later: that many more for every second flight, up to three times.
  var KINDS = [
    { name: 'ball', c: [[0, 0]], often: 1 },
    { name: 'cabin', c: [[0, 0], [0, 1]], often: 4 },
    { name: 'board', c: [[0, 0], [0, 1], [0, 2]], often: 3, turn: 1 },
    { name: 'flamingo', c: [[0, 0], [0, 1], [1, 1]], often: 4 },
    { name: 'trunk', c: [[0, 0], [1, 0], [0, 1], [1, 1]], often: 3 },
    { name: 'family', c: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], often: 3 },
    { name: 'giraffe', c: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], often: 1, later: 1 },
    { name: 'parasol', c: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], often: 0, later: 1 }
  ];
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // kind, turned a quarter `rot` times: { w, h, c }
  var SHAPES = KINDS.map(function (k) {
    var c = k.c, out = [];
    for (var r = 0; r < 4; r++) {
      var w = 1 + Math.max.apply(null, c.map(function (q) { return q[0]; })), h = 1 + Math.max.apply(null, c.map(function (q) { return q[1]; }));
      out.push({ w: w, h: h, c: c }); c = c.map(function (h) { return function (q) { return [h - 1 - q[1], q[0]]; }; }(h));
    }
    return out;
  });
  function shape(b) { return SHAPES[b.kind][b.rot]; }
  function hull(x, y) { return x >= 0 && x < W && y < H && !(y === H - 1 && (x === 0 || x === W - 1)); }
  function each(b, f) { shape(b).c.forEach(function (q) { f(b.x + q[0], b.y + q[1]); }); }

  function newGame(seed) {
    var g = { r: rng(seed), t: 0, score: 0, bags: [], load: [], now: null, next: null, n: 0, id: 0, shelves: 0, flight: 0, phase: 'fall', p: 0, wait: 0, down: 0, rest: 0, held: 0, soft: false,
      dir: 1, left: 0, chain: 0, bankPts: 0, banks: 0, bestBank: 0, bestChain: 0, most: 0, inBank: false, leaving: [], events: [], over: false };
    g.dir = g.r() < 0.5 ? -1 : 1; g.left = every(g); g.next = pick(g); spawn(g);
    return g;
  }
  function every(g) { return Math.max(4, 6 - Math.floor(g.flight / 3)); }                    // bags between two banks
  function pace(g) { return Math.max(0.03, 0.72 * Math.pow(0.78, g.flight)); }                // seconds per place down
  function rest(g) { return Math.max(0.12, 0.45 - 0.03 * g.flight); }                             // seconds on the floor before a bag stays
  function pick(g) {
    if (!g.load.length) {
      KINDS.forEach(function (k, i) { for (var n = k.often + (k.later || 0) * Math.min(3, Math.floor(g.flight / 2)); n--;) g.load.push(i); });
      for (var i = g.load.length - 1; i > 0; i--) { var j = Math.floor(g.r() * (i + 1)), t = g.load[i]; g.load[i] = g.load[j]; g.load[j] = t; }
    }
    return { kind: g.load.pop(), look: Math.floor(g.r() * 4) };
  }
  function grid(bags) { var m = []; for (var y = 0; y < H; y++) m.push(new Array(W).fill(0)); bags.forEach(function (b) { each(b, function (x, y) { if (y >= 0 && y < H) m[y][x] = b.id; }); }); return m; }
  function fits(m, b, dx, dy, rot) {
    var s = SHAPES[b.kind][rot === undefined ? b.rot : rot];
    return s.c.every(function (q) { var x = b.x + dx + q[0], y = b.y + dy + q[1]; return hull(x, y) && (y < 0 || !m[y][x]); });
  }
  function spawn(g) {
    var q = g.next, b = { id: ++g.id, kind: q.kind, look: q.look, rot: KINDS[q.kind].turn || 0, x: 0, y: 0, ox: 0, oy: 0 }, s = SHAPES[b.kind][b.rot];
    b.x = Math.floor((W - s.w) / 2); g.next = pick(g); g.phase = 'fall'; g.down = 0; g.rest = 0; g.held = 0; g.soft = false; g.chain = 0; g.inBank = false; g.m = grid(g.bags);
    if (!fits(g.m, b, 0, 0)) { b.y = -1; if (!fits(g.m, b, 0, 0)) { b.y = -s.h; } g.now = b; g.over = true; g.phase = 'over'; g.events.push({ type: 'over' }); return; }
    g.now = b; g.events.push({ type: 'new' });
  }

  // ---------- what the player does ----------
  function on(g) { return g.phase === 'fall' && !g.over && g.now; }
  function touched(g) { if (g.rest > 0 && g.held < 6) { g.rest = 0; g.held++; } }
  function move(g, dx) { if (!on(g) || !fits(g.m, g.now, dx, 0)) return false; g.now.x += dx; touched(g); g.events.push({ type: 'move' }); return true; }
  function turn(g) {
    if (!on(g)) return false;
    var b = g.now, rot = (b.rot + 1) % 4, a = SHAPES[b.kind][b.rot], z = SHAPES[b.kind][rot], cx = Math.floor((a.w - z.w) / 2), cy = Math.floor((a.h - z.h) / 2);
    if (b.rot % 2) { cx = Math.ceil((a.w - z.w) / 2); cy = Math.ceil((a.h - z.h) / 2); }
    var tries = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [0, -2]];
    for (var i = 0; i < tries.length; i++) if (fits(g.m, b, cx + tries[i][0], cy + tries[i][1], rot)) { b.x += cx + tries[i][0]; b.y += cy + tries[i][1]; b.rot = rot; touched(g); g.events.push({ type: 'turn' }); return true; }
    return false;
  }
  function floor(g) { var n = 0; if (!g.now) return 0; while (fits(g.m, g.now, 0, n + 1)) n++; return n; }     // how far it can fall
  function drop(g) { if (!on(g)) return; var n = floor(g); g.now.y += n; g.score += n; lock(g, n); }
  function lock(g, fell) {
    var b = g.now; g.now = null; g.bags.push(b); g.n++; g.left--; g.events.push({ type: 'lock', id: b.id, fell: fell || 0 }); resolve(g);
  }

  // ---------- shelves, falling, banking ----------
  function full(bags) {
    var m = grid(bags), rows = [], ids = {};
    m.forEach(function (row, y) { if (row.every(function (id, x) { return id || !hull(x, y); })) { rows.push(y); row.forEach(function (id) { if (id) ids[id] = 1; }); } });
    return { rows: rows, ids: ids };
  }
  // Moves every bag as far as it goes in one direction; b.ox, b.oy: where it came from, seen from where it is now. True if anything moved.
  function slide(bags, dx, dy) {
    var m = grid(bags), any = false, go, i;
    bags.forEach(function (b) { b.ox = b.oy = 0; });
    for (var k = 0; k < Math.max(W, H); k++) {
      go = {}; bags.forEach(function (b) { go[b.id] = 1; });
      for (var again = true; again;) {
        again = false;
        for (i = 0; i < bags.length; i++) { var b = bags[i]; if (!go[b.id]) continue; if (!shape(b).c.every(function (q) { var x = b.x + q[0] + dx, y = b.y + q[1] + dy, o; return hull(x, y) && (y < 0 || !(o = m[y][x]) || go[o]); })) { delete go[b.id]; again = true; } }
      }
      var some = false; bags.forEach(function (b) { if (go[b.id]) { b.x += dx; b.y += dy; b.ox -= dx; b.oy -= dy; some = any = true; } });
      if (!some) break; m = grid(bags);
    }
    return any;
  }
  function worth(cells, rows, chain, bank) { return 10 * cells * rows * chain * (bank ? BANK : 1); }
  function phase(g, name, secs) { g.phase = name; g.p = 0; g.wait = secs; }
  function resolve(g) {
    var f = full(g.bags);
    if (f.rows.length) {
      g.chain++; g.leaving = g.bags.filter(function (b) { return f.ids[b.id]; });
      var cells = g.leaving.reduce(function (n, b) { return n + shape(b).c.length; }, 0), pts = worth(cells, f.rows.length, g.chain, g.inBank);
      g.score += pts; g.shelves += f.rows.length; g.bestChain = Math.max(g.bestChain, g.chain); g.most = Math.max(g.most, pts);
      if (g.inBank) { g.bankPts += pts; g.bestBank = Math.max(g.bestBank, g.bankPts); }
      g.events.push({ type: 'clear', rows: f.rows, points: pts, chain: g.chain, bank: g.inBank, bags: g.leaving.slice() });
      phase(g, 'clear', CLEAR); return;
    }
    if (g.flight < Math.floor(g.shelves / SHELVES)) { g.flight = Math.floor(g.shelves / SHELVES); g.score += 100 * g.flight; g.events.push({ type: 'land', n: g.flight, points: 100 * g.flight }); }
    if (g.left <= 0 && !g.inBank) { g.inBank = true; g.bankPts = 0; g.chain = 0; g.banks++; phase(g, 'lean', LEAN); g.events.push({ type: 'lean', dir: g.dir }); return; }
    if (g.inBank) { g.left = every(g); g.dir = g.r() < 0.5 ? -1 : 1; g.events.push({ type: 'level' }); }
    spawn(g);
  }
  function settle(g) { if (slide(g.bags, 0, 1)) phase(g, 'drop', DROP); else resolve(g); }
  function ended(g) {
    if (g.phase === 'clear') { g.bags = g.bags.filter(function (b) { return g.leaving.indexOf(b) < 0; }); g.leaving = []; settle(g); }
    else if (g.phase === 'drop') { g.bags.forEach(function (b) { b.ox = b.oy = 0; }); g.events.push({ type: 'thud' }); resolve(g); }
    else if (g.phase === 'lean') { var any = slide(g.bags, g.dir, 0); phase(g, 'slide', SLIDE); g.events.push({ type: 'slide', any: any }); }
    else if (g.phase === 'slide') { g.bags.forEach(function (b) { b.ox = b.oy = 0; }); phase(g, 'back', BACK); g.events.push({ type: 'wall' }); }
    else if (g.phase === 'back') settle(g);
  }
  function step(g, dt) {
    if (g.over) return;
    g.t += dt;
    if (g.phase !== 'fall') { g.p += dt / g.wait; if (g.p >= 1) { g.p = 1; ended(g); } return; }
    var gap = g.soft ? Math.min(0.045, pace(g)) : pace(g);
    if (fits(g.m, g.now, 0, 1)) {
      g.rest = 0; g.down += dt;
      while (g.down >= gap && fits(g.m, g.now, 0, 1)) { g.down -= gap; g.now.y++; if (g.soft) g.score++; }
    } else { g.down = 0; g.rest += dt; if (g.rest >= (g.soft ? 0.12 : rest(g))) lock(g, 0); }
  }

  // ---------- a computer player ----------
  function copy(b) { return { id: b.id, kind: b.kind, rot: b.rot, x: b.x, y: b.y }; }
  // How good a hold looks after this: low, few gaps, nearly full shelves.
  function judge(g, bags, bank) {
    var pts = 0, chain = 0;
    function run(dbl) { for (;;) { var f = full(bags); if (!f.rows.length) return; chain++; var n = 0; bags = bags.filter(function (b) { if (f.ids[b.id]) { n += shape(b).c.length; return false; } return true; }); pts += worth(n, f.rows.length, chain, dbl); slide(bags, 0, 1); } }
    run(false); if (bank) { chain = 0; slide(bags, g.dir, 0); slide(bags, 0, 1); run(true); }
    var m = grid(bags), high = 0, gaps = 0, bumps = 0, prev = -1, near = 0;
    for (var x = 0; x < W; x++) { var top = H; for (var y = 0; y < H; y++) if (m[y][x]) { top = y; break; } for (y = top; y < H; y++) if (!m[y][x] && hull(x, y)) gaps++; var hh = H - top; high += hh * hh; if (prev >= 0) bumps += Math.abs(hh - prev); prev = hh; }
    m.forEach(function (row) { var n = row.filter(Boolean).length; near += n * n; });
    return pts * 0.035 - high * 0.1 - gaps * 2.2 - bumps * 0.35 + near * 0.05;
  }
  // sharp 0..1: how often it finds the best place; hands: moves per second
  function bot(g, sharp, hands, r) {
    if (!on(g)) return; r = r || Math.random;
    var b = g.now, o = g.bot || (g.bot = {});
    if (o.id !== b.id) {
      var best = [], m = g.m; o.id = b.id; o.at = g.t + 0.3;
      for (var rot = 0; rot < 4; rot++) for (var x = -1; x < W; x++) { var q = { id: b.id, kind: b.kind, rot: rot, x: x, y: 0 }; if (!fits(m, q, 0, 0)) continue; while (fits(m, q, 0, 1)) q.y++; best.push({ rot: rot, x: x, v: judge(g, g.bags.map(copy).concat(q), g.left === 1) + (1 - sharp) * (r() - 0.5) * 40 }); }
      best.sort(function (a, z) { return z.v - a.v; }); o.to = best[0];
    }
    if (!o.to || g.t < o.at) return; o.at = g.t + 1 / hands;
    if (b.rot !== o.to.rot) { if (!turn(g)) o.to = null; } else if (b.x !== o.to.x) { if (!move(g, b.x < o.to.x ? 1 : -1)) o.to = null; } else drop(g);
  }

  var api = { W: W, H: H, STEP: STEP, SHELVES: SHELVES, KINDS: KINDS, SHAPES: SHAPES, shape: shape, hull: hull, newGame: newGame, every: every, pace: pace, move: move, turn: turn, drop: drop, floor: floor, slide: slide, full: full, grid: grid, fits: fits, step: step, bot: bot, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
