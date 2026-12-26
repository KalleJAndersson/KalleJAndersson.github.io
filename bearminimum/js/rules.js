/* Bear Minimum: the rules, no DOM. A mole digs down through soil where bears sleep. A number says how many of the eight tiles
 * around it hide a bear. What is found lies in a sack; every bear that is tucked in makes the sack worth more, a bear that
 * wakes up empties it. Points count once the sack is sent up. The lamp burns down; every new depth gives it more oil.
 * Rows are made from the seed one after the other, so a daily is the same ground for everyone. */
(function (root) {
  'use strict';
  var W = 8, STEP = 1 / 60, HEARTS = 3, OIL = 45, BLANKETS = 2, MOST = 3, NEXT = 7, TOP = 20, LAYER = 8;
  var AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function newGame(seed) { return { r: rng(seed), t: 0, rows: [], hearts: HEARTS, oil: OIL, blankets: BLANKETS, sack: 0, mult: 1, score: 0, deep: -1, tucked: 0, streak: 0, longest: 0, best: 0, high: 1, mole: { x: 4, y: -1 }, events: [], over: false }; }
  // How many bears there are per tile at a depth: about one in six at first, almost one in three far down.
  function crowd(y) { return Math.min(0.3, 0.155 + y * 0.0027); }
  function row(g, y) {
    while (g.rows.length <= y) {
      var n = g.rows.length, cells = [], bears = 0, p = crowd(n), x;
      for (x = 0; x < W; x++) {
        var a = g.r(), b = g.r(), bear = n > 0 && bears < 4 && a < p && !(n === 1 && x > 1 && x < 6);
        if (bear) bears++;
        cells.push({ bear: bear, open: false, tuck: false, woke: false, item: !bear && n > 1 ? b < 0.03 ? 'fly' : b < 0.065 ? 'gem' : '' : '' });
      }
      g.rows.push(cells);
    }
    return g.rows[y];
  }
  function cell(g, x, y) { return x < 0 || x >= W || y < 0 ? null : row(g, y)[x]; }
  function number(g, x, y) { var n = 0; AROUND.forEach(function (d) { var c = cell(g, x + d[0], y + d[1]); if (c && c.bear) n++; }); return n; }
  function known(c) { return c.open || c.tuck || c.woke; }
  // Only what touches the tunnel can be dug; the uppermost row touches the grass.
  function near(g, x, y) { return y === 0 || AROUND.some(function (d) { var b = y + d[1] < g.rows.length && cell(g, x + d[0], y + d[1]); return !!b && known(b); }); }
  function value(y) { return 5 * (1 + Math.floor(y / LAYER)); }
  function sum(g) { return g.sack * g.mult; }
  function drop(y) { return Math.max(1.6, 4.8 - y * 0.04); }      // seconds of light for a new depth

  function deeper(g, y) {
    while (g.deep < y) {
      g.deep++; g.oil = Math.min(OIL, g.oil + drop(g.deep));
      if (g.deep && g.deep % NEXT === 0 && g.blankets < MOST) { g.blankets++; g.events.push({ type: 'blanket', x: 0, y: g.deep }); }
      if (g.deep && g.deep % 25 === 0 && g.hearts < HEARTS) { g.hearts++; g.events.push({ type: 'heart' }); }
      if (g.deep && g.deep % LAYER === 0) g.events.push({ type: 'layer', n: g.deep / LAYER });
    }
  }
  function open(g, x, y) {      // opens a safe tile, and everything around it as long as no bear is near
    var list = [{ x: x, y: y, d: 0 }], seen = {}, i, got = 0, far = y; seen[x + y * W] = 1;
    for (i = 0; i < list.length; i++) {
      var q = list[i], c = cell(g, q.x, q.y); if (c.open) continue;
      c.open = true; c.at = g.t + q.d * 0.035; c.n = number(g, q.x, q.y); got += value(q.y); far = Math.max(far, q.y);
      if (c.item === 'gem') { got += value(q.y) * 8; g.events.push({ type: 'gem', x: q.x, y: q.y, d: q.d, points: value(q.y) * 8 }); }
      if (c.item === 'fly') { g.oil = Math.min(OIL, g.oil + 8); g.events.push({ type: 'fly', x: q.x, y: q.y, d: q.d }); }
      if (!c.n) AROUND.forEach(function (d) { var a = q.x + d[0], b = q.y + d[1], o = cell(g, a, b); if (o && !known(o) && !o.bear && !seen[a + b * W]) { seen[a + b * W] = 1; list.push({ x: a, y: b, d: q.d + 1 }); } });
    }
    g.sack += got; deeper(g, far); g.streak += 1; g.longest = Math.max(g.longest, g.streak);
    g.events.push({ type: 'dig', x: x, y: y, n: list.length, points: got });
  }
  function wake(g, x, y) {
    var c = cell(g, x, y), lost = sum(g); c.woke = true; c.at = g.t; g.hearts--; g.sack = 0; g.mult = 1; g.streak = 0; deeper(g, y);
    g.events.push({ type: 'wake', x: x, y: y, lost: lost }); if (g.hearts <= 0) end(g, 'bear');
  }
  function end(g, why) {
    if (g.over) return;
    var half = Math.floor(sum(g) / 2); g.score += half; g.over = true; g.why = why; g.half = half; g.events.push({ type: 'over', why: why, half: half });
  }
  // A tap: digs a tile, or on a number whose bears are all known, everything else around it.
  function dig(g, x, y) {
    var c = cell(g, x, y); if (g.over || !c) return false;
    if (c.open) {
      var n = 0, hidden = []; if (!c.n) return false;
      AROUND.forEach(function (d) { var o = cell(g, x + d[0], y + d[1]); if (!o) return; if (o.tuck || o.woke) n++; else if (!o.open) hidden.push([x + d[0], y + d[1]]); });
      if (n < c.n || !hidden.length) { if (hidden.length) g.events.push({ type: 'count', x: x, y: y }); return false; }
      g.mole = { x: x, y: y }; hidden.forEach(function (h) { if (!cell(g, h[0], h[1]).open) open(g, h[0], h[1]); }); return true;
    }
    if (known(c)) return false;
    if (!near(g, x, y)) { g.events.push({ type: 'far', x: x, y: y }); return false; }
    g.mole = { x: x, y: y }; if (c.bear) wake(g, x, y); else open(g, x, y);
    return true;
  }
  // A blanket on a bear that sleeps there: the sack is worth one time more. On an empty tile the blanket is gone.
  function tuck(g, x, y) {
    var c = cell(g, x, y); if (g.over || !c || known(c)) return false;
    if (!near(g, x, y)) { g.events.push({ type: 'far', x: x, y: y }); return false; }
    if (!g.blankets) { g.events.push({ type: 'none', x: x, y: y }); return false; }
    if (c.bear) { c.tuck = true; c.at = g.t; g.tucked++; g.sack += value(y) * 3; g.mult = Math.min(TOP, g.mult + 1); g.high = Math.max(g.high, g.mult); deeper(g, y); g.events.push({ type: 'tuck', x: x, y: y, mult: g.mult, points: value(y) * 3 }); }
    else { g.blankets--; g.events.push({ type: 'wrong', x: x, y: y }); open(g, x, y); }
    return true;
  }
  function save(g) {
    var n = sum(g); if (g.over || !n) return 0;
    g.score += n; g.best = Math.max(g.best, n); g.events.push({ type: 'save', points: n, mult: g.mult }); g.sack = 0; g.mult = 1; return n;
  }
  function step(g, dt) {
    if (g.over) return;
    g.t += dt; if (g.deep >= 0) g.oil -= dt * (1 + Math.min(0.5, g.t / 1200));      // the lamp is lit with the first tile
    if (g.oil <= 0) { g.oil = 0; end(g, 'dark'); }
  }

  // ---------- a player for the balance and the tests ----------
  // What can be told for sure from the numbers: { safe: [[x, y]], bears: [[x, y]], edge: [[x, y, chance]] }
  function think(g, deepTo) {
    var rules = [], safe = {}, bears = {}, chance = {}, from = Math.max(0, g.deep - 11), y, x, again = true, guard = 0;
    for (y = from; y <= Math.min(g.rows.length - 1, g.deep); y++) for (x = 0; x < W; x++) {
      var c = g.rows[y][x]; if (!c.open || !c.n) continue;
      var left = c.n, hid = []; AROUND.forEach(function (d) { var o = cell(g, x + d[0], y + d[1]); if (!o) return; if (o.tuck || o.woke) left--; else if (!o.open) hid.push(x + d[0] + (y + d[1]) * W); });
      if (hid.length) rules.push({ n: left, s: hid });
    }
    function clean(r) { r.s = r.s.filter(function (k) { if (safe[k]) return false; if (bears[k]) { r.n--; return false; } return true; }); }
    while (again && guard++ < 12) {
      again = false; rules.forEach(clean); rules = rules.filter(function (r) { return r.s.length; });
      rules.forEach(function (r) { if (r.n <= 0) r.s.forEach(function (k) { safe[k] = 1; again = true; }); else if (r.n === r.s.length) r.s.forEach(function (k) { if (!bears[k]) { bears[k] = 1; again = true; } }); });
      if (deepTo && !again && rules.length < 70) { var more = []; rules.forEach(function (a) { rules.forEach(function (b) { if (a === b || a.s.length >= b.s.length || more.length > 60) return; if (a.s.every(function (k) { return b.s.indexOf(k) >= 0; })) { var rest = b.s.filter(function (k) { return a.s.indexOf(k) < 0; }), m = b.n - a.n; if (m === 0 || m === rest.length) more.push({ n: m, s: rest }); } }); }); if (more.length) { rules = rules.concat(more); again = guard < 6; } }
    }
    rules.forEach(function (r) { r.s.forEach(function (k) { chance[k] = Math.max(chance[k] || 0, r.n / r.s.length); }); });
    function at(o) { return Object.keys(o).map(function (k) { return [k % W, Math.floor(k / W), o[k]]; }); }
    return { safe: at(safe), bears: at(bears), edge: at(chance) };
  }
  // One move. slip: how often it digs somewhere without thinking; smart: sees what two numbers say together.
  function bot(g, r, slip, smart, keep) {
    var t = think(g, smart), pick = function (l) { return l.sort(function (a, b) { return b[1] - a[1] || a[0] - b[0]; })[0]; }, q;
    if (g.deep < 0) return dig(g, 4, 0);
    if (r() < slip) { var all = t.edge.concat(t.safe, t.bears); if (all.length) { q = all[Math.floor(r() * all.length)]; return dig(g, q[0], q[1]); } }
    if (t.bears.length && g.blankets) { q = pick(t.bears); return tuck(g, q[0], q[1]); }
    if (t.safe.length) { q = pick(t.safe); return dig(g, q[0], q[1]); }
    if (sum(g) > keep) return save(g);
    if (t.edge.length) { q = t.edge.sort(function (a, b) { return a[2] - b[2] || b[1] - a[1]; }); var last = q[q.length - 1]; if (g.blankets > 1 && last[2] >= 0.5 && q[0][2] > 0.2) return tuck(g, last[0], last[1]); return dig(g, q[0][0], q[0][1]); }
    for (var y = g.deep; y >= 0; y--) for (var x = 0; x < W; x++) if (!known(cell(g, x, y)) && near(g, x, y)) return dig(g, x, y);
    return dig(g, Math.floor(r() * W), g.deep + 1);
  }

  root.Rules = { W: W, STEP: STEP, HEARTS: HEARTS, OIL: OIL, TOP: TOP, LAYER: LAYER, AROUND: AROUND, rng: rng, newGame: newGame, row: row, cell: cell, number: number, known: known, near: near, value: value, sum: sum, crowd: crowd, dig: dig, tuck: tuck, save: save, step: step, think: think, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Rules;
})(typeof window !== 'undefined' ? window : globalThis);
