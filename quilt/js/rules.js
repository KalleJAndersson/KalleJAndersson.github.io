/* Grandma's Quilt rules, no DOM (node quilt/tests/rules.test.js).
 *
 * A patch is { bg, ink, shape, rot, count }. Each of those follows its own simple
 * rule over the quilt (stripes, diagonals, a mirror, a turn, a sum) or stays the same.
 *
 * Fairness: before a puzzle is used, `guesses` tries every repeating or mirrored
 * pattern that fits the patches you can see. If any of them would put something else
 * in a hole than the real answer, the puzzle is thrown away and a new one is made.
 */
(function (root) {
  'use strict';
  var ATTRS = ['bg', 'ink', 'shape', 'rot', 'count'];
  var SIZES = { bg: 6, ink: 4, shape: 16, rot: 4, count: 5 };
  var TURNING = [4, 5, 6, 7, 12, 13, 14, 15];      // shapes that look different when turned
  var PLAIN = [0, 1, 2, 3, 8, 9, 10, 11];

  // One line per level. rules: attribute -> kind of rule. holes, or moth (one patch is wrong).
  //   stripe = same along a row or a column, diag = three taking turns along the diagonals, check = every other,
  //   mirror = left side reflected, turn = a quarter turn per step, sum = first + second = third
  //   ring = frames from the edge to the middle, snake = in turn along one row and back along the next,
  //   minus = first - second = third, fold = mirrored both ways (folded in four)
  //   blocks = squares of two by two, spin = the same upside down, zigzag = mountains, spiral = in turn along a spiral,
  //   corner = folded corner to corner, once = every one once in each row and column, climb = one more (or less) per step,
  //   tile = four in a square, the same square over and over, brick = every other row one step along,
  //   diamond = diamonds round the middle, star = a plus sign that grows out to the corners
  var LEVELS = [
    { r: 3, c: 3, holes: 1, opts: 3, rules: { shape: 'stripe' } },
    { r: 3, c: 3, holes: 2, opts: 4, rules: { shape: 'stripe', bg: 'cross' } },
    { r: 4, c: 4, holes: 2, opts: 4, rules: { shape: 'check', bg: 'check' } },
    { r: 4, c: 4, holes: 2, opts: 4, rules: { shape: 'diag' } },
    { r: 4, c: 4, moth: true, rules: { shape: 'stripe', bg: 'cross' } },
    { r: 4, c: 4, holes: 3, opts: 4, rules: { shape: 'diag', bg: 'stripe' } },
    { r: 4, c: 4, holes: 2, opts: 4, rules: { rot: 'turn' } },
    { r: 4, c: 5, holes: 3, opts: 5, rules: { shape: 'mirror', bg: 'mirror' } },
    { r: 3, c: 3, holes: 1, opts: 5, rules: { count: 'sum' } },
    { r: 5, c: 5, moth: true, rules: { shape: 'diag', bg: 'diag' } },
    { r: 4, c: 4, holes: 3, opts: 5, rules: { shape: 'diag', ink: 'stripe', bg: 'cross' } },
    { r: 4, c: 4, holes: 3, opts: 5, rules: { rot: 'turn', bg: 'stripe' } },
    { r: 4, c: 3, holes: 2, opts: 5, rules: { count: 'sum', bg: 'stripe' } },
    { r: 5, c: 5, holes: 4, opts: 5, rules: { shape: 'mirror', bg: 'mirror', ink: 'mirror' } },
    { r: 5, c: 5, moth: true, rules: { rot: 'turn', bg: 'diag' } },
    { r: 4, c: 4, holes: 3, opts: 6, rules: { shape: 'diag', bg: 'diag', ink: 'check' } },
    { r: 4, c: 4, holes: 3, opts: 6, rules: { count: 'stripe', shape: 'diag', bg: 'cross' } },
    { r: 5, c: 5, holes: 4, opts: 6, rules: { rot: 'turn', shape: 'stripe', bg: 'diag' } },
    { r: 4, c: 3, holes: 3, opts: 6, rules: { count: 'sum', shape: 'stripe', bg: 'cross' } },
    { r: 5, c: 5, moth: true, rules: { shape: 'diag', ink: 'diag', bg: 'check' } },
    { r: 5, c: 5, holes: 4, opts: 6, rules: { shape: 'diag', bg: 'diag', ink: 'diag' } },
    { r: 5, c: 5, holes: 5, opts: 6, rules: { shape: 'mirror', bg: 'diag', ink: 'mirror' } },
    { r: 5, c: 5, moth: true, rules: { rot: 'turn', bg: 'diag', ink: 'check' } },
    { r: 5, c: 5, holes: 6, opts: 6, rules: { rot: 'turn', shape: 'diag', bg: 'diag', ink: 'check' } },
    { r: 5, c: 5, holes: 3, opts: 4, rules: { shape: 'ring', bg: 'ring' } },
    { r: 4, c: 4, holes: 3, opts: 4, rules: { shape: 'snake' } },
    { r: 4, c: 3, holes: 2, opts: 5, rules: { count: 'minus', bg: 'stripe' } },
    { r: 5, c: 5, moth: true, rules: { shape: 'ring', bg: 'check' } },
    { r: 5, c: 5, holes: 4, opts: 6, rules: { shape: 'fold', bg: 'fold' } },
    { r: 5, c: 5, holes: 4, opts: 6, rules: { shape: 'snake', bg: 'stripe', ink: 'cross' } },
    { r: 4, c: 3, holes: 3, opts: 6, rules: { count: 'minus', shape: 'stripe', bg: 'cross' } },
    { r: 5, c: 5, moth: true, rules: { rot: 'turn', bg: 'ring', ink: 'stripe' } },
    { r: 5, c: 5, holes: 5, opts: 6, rules: { rot: 'turn', shape: 'ring', bg: 'snake' } },
    { r: 5, c: 5, holes: 5, opts: 6, rules: { shape: 'fold', ink: 'fold', bg: 'diag' } },
    { r: 5, c: 5, moth: true, rules: { shape: 'snake', bg: 'diag', ink: 'ring' } },
    { r: 6, c: 6, holes: 6, opts: 6, rules: { rot: 'turn', shape: 'snake', bg: 'ring', ink: 'check' } },
    { r: 4, c: 4, holes: 3, opts: 4, rules: { shape: 'blocks' } },
    { r: 5, c: 5, holes: 4, opts: 6, rules: { shape: 'mirror', bg: 'check', ink: 'stripe' } },
    { r: 4, c: 4, holes: 3, opts: 5, rules: { shape: 'spin', bg: 'spin' } },
    { r: 6, c: 5, moth: true, rules: { shape: 'blocks', bg: 'diag' } },
    { r: 4, c: 4, holes: 3, opts: 4, rules: { shape: 'once' } },
    { r: 5, c: 5, holes: 4, opts: 6, rules: { rot: 'turn', bg: 'blocks' } },
    { r: 4, c: 3, holes: 2, opts: 5, rules: { count: 'climb', bg: 'stripe' } },
    { r: 4, c: 4, moth: true, rules: { shape: 'once', bg: 'stripe' } },
    { r: 5, c: 5, holes: 4, opts: 5, rules: { shape: 'zigzag' } },
    { r: 5, c: 5, holes: 5, opts: 6, rules: { shape: 'spin', ink: 'spin', bg: 'stripe' } },
    { r: 4, c: 4, holes: 4, opts: 6, rules: { shape: 'once', bg: 'check' } },
    { r: 5, c: 5, moth: true, rules: { shape: 'zigzag', bg: 'check' } },
    { r: 5, c: 5, holes: 4, opts: 5, rules: { shape: 'spiral' } },
    { r: 4, c: 4, holes: 4, opts: 6, rules: { count: 'climb', shape: 'check', bg: 'stripe' } },
    { r: 5, c: 5, holes: 5, opts: 6, rules: { shape: 'corner', bg: 'corner' } },
    { r: 6, c: 6, moth: true, rules: { shape: 'spiral', bg: 'blocks' } },
    { r: 5, c: 5, holes: 5, opts: 6, rules: { shape: 'once', bg: 'ring' } },
    { r: 5, c: 5, holes: 5, opts: 6, rules: { rot: 'turn', shape: 'zigzag', bg: 'cross' } },
    { r: 6, c: 6, holes: 6, opts: 6, rules: { shape: 'blocks', bg: 'zigzag', ink: 'stripe' } },
    { r: 5, c: 5, moth: true, rules: { shape: 'once', bg: 'diag', ink: 'ring' } },
    { r: 5, c: 5, holes: 6, opts: 6, rules: { shape: 'corner', ink: 'corner', bg: 'spiral' } },
    { r: 5, c: 4, holes: 5, opts: 6, rules: { count: 'climb', shape: 'diag', bg: 'snake' } },
    { r: 6, c: 6, moth: true, rules: { rot: 'turn', shape: 'spiral', bg: 'zigzag', ink: 'check' } },
    { r: 6, c: 6, holes: 8, opts: 6, rules: { rot: 'turn', shape: 'zigzag', bg: 'spiral', ink: 'blocks' } },
    { r: 4, c: 4, holes: 3, opts: 5, rules: { shape: 'tile' } },
    { r: 5, c: 5, holes: 4, opts: 6, rules: { shape: 'tile', bg: 'stripe' } },
    { r: 5, c: 5, moth: true, rules: { shape: 'tile', bg: 'diag' } },
    { r: 6, c: 6, holes: 6, opts: 6, rules: { shape: 'tile', bg: 'ring', ink: 'cross' } },
    { r: 4, c: 4, holes: 3, opts: 5, rules: { shape: 'brick' } },
    { r: 5, c: 5, holes: 5, opts: 6, rules: { shape: 'brick', bg: 'tile' } },
    { r: 5, c: 5, moth: true, rules: { shape: 'brick', bg: 'check', ink: 'stripe' } },
    { r: 6, c: 6, holes: 7, opts: 6, rules: { rot: 'turn', bg: 'brick', shape: 'diag' } },
    { r: 5, c: 5, holes: 4, opts: 5, rules: { shape: 'diamond' } },
    { r: 5, c: 5, holes: 5, opts: 6, rules: { shape: 'diamond', bg: 'brick' } },
    { r: 5, c: 5, moth: true, rules: { shape: 'diamond', bg: 'tile' } },
    { r: 4, c: 3, holes: 4, opts: 6, rules: { count: 'sum', shape: 'brick', bg: 'diag' } },
    { r: 5, c: 5, holes: 4, opts: 5, rules: { shape: 'star' } },
    { r: 5, c: 5, holes: 6, opts: 6, rules: { shape: 'star', bg: 'diamond' } },
    { r: 6, c: 6, moth: true, rules: { rot: 'turn', shape: 'tile', bg: 'brick', ink: 'diag' } },
    { r: 5, c: 5, holes: 6, opts: 6, rules: { shape: 'once', bg: 'star', ink: 'brick' } },
    { r: 5, c: 4, holes: 6, opts: 6, rules: { count: 'climb', shape: 'tile', bg: 'zigzag' } },
    { r: 5, c: 5, holes: 7, opts: 6, rules: { shape: 'corner', bg: 'diamond', ink: 'tile' } },
    { r: 5, c: 5, moth: true, rules: { rot: 'turn', shape: 'diamond', bg: 'star', ink: 'brick' } },
    { r: 6, c: 6, holes: 10, opts: 6, rules: { rot: 'turn', shape: 'tile', bg: 'brick', ink: 'spiral' } }
  ];
  // Only in expert mode, numbered on from the levels above. Append new ones at the end.
  var EXTRA = [
    { r: 5, c: 5, holes: 8, opts: 6, rules: { rot: 'turn', shape: 'diag', bg: 'snake', ink: 'stripe' } },
    { r: 6, c: 6, moth: true, rules: { rot: 'turn', shape: 'snake', bg: 'diag', ink: 'check' } },
    { r: 5, c: 3, holes: 4, opts: 6, rules: { count: 'minus', shape: 'diag', bg: 'snake', ink: 'check' } },
    { r: 6, c: 6, holes: 8, opts: 6, rules: { shape: 'fold', bg: 'fold', ink: 'snake' } },
    { r: 6, c: 6, moth: true, rules: { rot: 'turn', shape: 'diag', bg: 'snake', ink: 'ring' } },
    { r: 6, c: 6, holes: 10, opts: 6, rules: { rot: 'turn', shape: 'snake', bg: 'ring', ink: 'diag' } }
  ];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function ring(r, c, R, C) { return Math.min(r, c, R - 1 - r, C - 1 - c); }
  // How far along the snake a patch lies; down = it runs along the columns.
  function snake(r, c, R, C, down) {
    return down ? c * R + (c % 2 ? R - 1 - r : r) : r * C + (r % 2 ? C - 1 - c : c);
  }
  function blocks(r, c) { return (r >> 1) + (c >> 1); }
  // Up and down like mountains; side = the mountains lie on their side.
  function zigzag(r, c, R, C, side) { return side ? c + Math.abs(r - (R >> 1)) : r + Math.abs(c - (C >> 1)); }
  function tile(r, c) { return r % 2 * 2 + c % 2; }
  function brick(r, c, R, C, down) { return down ? r + c % 2 : c + r % 2; }
  function diamond(r, c, R, C) { return Math.abs(r - (R >> 1)) + Math.abs(c - (C >> 1)); }
  function star(r, c, R, C) { return Math.min(Math.abs(r - (R >> 1)), Math.abs(c - (C >> 1))); }
  // How far along the spiral a patch lies, from the top left corner to the middle.
  function spiral(r, c, R, C, down) {
    if (down) return spiral(c, r, C, R);
    var n = 0;
    for (var k = ring(r, c, R, C), i = 0; i < k; i++) n += 2 * (R - 2 * i + C - 2 * i) - 4;
    r -= k; c -= k; R -= 2 * k; C -= 2 * k;
    if (r === 0) return n + c;
    if (c === C - 1) return n + C - 1 + r;
    if (r === R - 1) return n + C + R - 2 + C - 1 - c;
    return n + 2 * C + R - 3 + R - 1 - r;
  }
  function same(p, q) { return ATTRS.every(function (k) { return p[k] === q[k]; }); }
  function copy(p) { var q = {}; ATTRS.forEach(function (k) { q[k] = p[k]; }); return q; }

  // ---------- making a quilt ----------
  function paint(spec, rand) {
    var R = spec.r, C = spec.c, down = rand() < 0.5;   // 'stripe' runs one way, 'cross' the other
    var kinds = spec.rules, cells = range(R * C).map(function () { return {}; });
    var shapes = kinds.rot ? TURNING : kinds.count ? PLAIN : PLAIN.concat(TURNING);
    ATTRS.forEach(function (k) {
      var kind = kinds[k], pool = shuffle(k === 'shape' ? shapes : k === 'count' ? [1, 2, 3, 4] : range(SIZES[k]), rand);
      var base = k === 'rot' ? 0 : k === 'count' ? 1 : pool[0];
      var p = 2 + Math.floor(rand() * 2);              // how many different ones take turns
      var dir = rand() < 0.5 ? 1 : 2, start = Math.floor(rand() * 4), turn = rand() < 0.5 ? 1 : 3, tr = rand() < 0.5 ? 1 : 0;
      var sums = range(R).map(function () { var a = 1 + Math.floor(rand() * 3); return [a, 1 + Math.floor(rand() * (5 - a - 0.001))]; });
      var half = range(R * C).map(function () { return pool[Math.floor(rand() * Math.min(4, pool.length))]; });
      var rows = shuffle(range(R), rand), cols = shuffle(range(C), rand);
      var step = rand() < 0.5 ? 1 : -1, first = range(R).map(function () { var a = 1 + Math.floor(rand() * (6 - C)); return step > 0 ? a : 6 - a; });
      cells.forEach(function (cell, i) {
        var r = Math.floor(i / C), c = i % C, v = base;
        if (kind === 'stripe') v = pool[(down ? c : r) % p];
        if (kind === 'cross') v = pool[(down ? r : c) % p];
        if (kind === 'check') v = pool[(r + c) % 2];
        if (kind === 'diag') v = pool[(r + dir * c) % 3];
        if (kind === 'turn') v = (start + turn * (c + tr * r)) % 4;
        if (kind === 'mirror') v = half[r * C + Math.min(c, C - 1 - c)];
        if (kind === 'fold') v = half[Math.min(r, R - 1 - r) * C + Math.min(c, C - 1 - c)];
        if (kind === 'ring') v = pool[ring(r, c, R, C)];
        if (kind === 'snake') v = pool[snake(r, c, R, C, down) % 3];
        if (kind === 'blocks') v = pool[blocks(r, c) % p];
        if (kind === 'zigzag') v = pool[zigzag(r, c, R, C, down) % 3];
        if (kind === 'spiral') v = pool[spiral(r, c, R, C, down) % 3];
        if (kind === 'tile') v = pool[tile(r, c)];
        if (kind === 'brick') v = pool[brick(r, c, R, C, down) % 3];
        if (kind === 'diamond') v = pool[diamond(r, c, R, C) % 3];
        if (kind === 'star') v = pool[star(r, c, R, C)];
        if (kind === 'spin') v = half[Math.min(i, R * C - 1 - i)];
        if (kind === 'corner') v = half[Math.min(r, c) * C + Math.max(r, c)];
        if (kind === 'once') v = pool[(rows[r] + cols[c]) % C];
        if (kind === 'climb') v = first[r] + step * c;
        if (kind === 'minus') v = c === 0 ? sums[r][0] + sums[r][1] : c === 1 ? sums[r][0] : sums[r][1];
        if (kind === 'sum') v = c === 0 ? sums[r][0] : c === 1 ? sums[r][1] : sums[r][0] + sums[r][1];
        cell[k] = v;
      });
    });
    return cells;
  }

  // ---------- fairness ----------
  // Values that some simple pattern, true to every visible patch, would put in cell `at`.
  function guesses(cells, R, C, k, hidden, at, noMirror) {
    var out = {}, n = R * C, i, a, b, p;
    function seen(j) { return !hidden[j]; }
    // Patches in the same group look the same: does that hold, and what does it say about `at`?
    function groups(of) {
      var val = {}, ok = true;
      for (i = 0; i < n && ok; i++) if (seen(i)) {
        var g = of(Math.floor(i / C), i % C);
        if (g in val && val[g] !== cells[i][k]) ok = false;
        val[g] = cells[i][k];
      }
      var h = of(Math.floor(at / C), at % C);
      if (ok && h in val) out[val[h]] = true;
    }
    for (p = 1; p <= 4; p++) for (a = 0; a < p; a++) for (b = 0; b < p; b++) groups(function (r, c) { return (a * r + b * c) % p; });
    for (p = 2; p <= 4; p++) for (a = 0; a < 2; a++) [snake, zigzag, spiral, brick].forEach(function (way) { groups(function (r, c) { return way(r, c, R, C, a) % p; }); });
    for (p = 2; p <= 3; p++) groups(function (r, c) { return blocks(r, c) % p; });
    groups(function (r, c) { return ring(r, c, R, C); });
    groups(tile);
    if (R % 2 && C % 2) {       // these need a middle patch
      for (p = 2; p <= 5; p++) groups(function (r, c) { return diamond(r, c, R, C) % p; });
      groups(function (r, c) { return star(r, c, R, C); });
    }
    if (!noMirror) [function (r, c) { return r * C + C - 1 - c; }, function (r, c) { return (R - 1 - r) * C + c; },
      function (r, c) { return n - 1 - (r * C + c); }].concat(R === C ? [function (r, c) { return c * C + r; }, function (r, c) { return (C - 1 - c) * C + R - 1 - r; }] : []).forEach(function (flip) {
      var fits = true;
      for (i = 0; i < n && fits; i++) {
        var j = flip(Math.floor(i / C), i % C);
        if (seen(i) && seen(j) && cells[i][k] !== cells[j][k]) fits = false;
      }
      var m = flip(Math.floor(at / C), at % C);
      if (fits && m !== at && seen(m)) out[cells[m][k]] = true;
    });
    // Each one once in every row and column: what is left for this patch?
    if (R === C) {
      var kinds = {}, once = true, taken = {}, ar = Math.floor(at / C), ac = at % C;
      for (i = 0; i < n; i++) if (seen(i)) {
        var v = cells[i][k], r = Math.floor(i / C), c = i % C;
        kinds[v] = kinds[v] || {};
        if (kinds[v]['r' + r] || kinds[v]['c' + c]) once = false;
        kinds[v]['r' + r] = kinds[v]['c' + c] = true;
        if (r === ar || c === ac) taken[v] = true;
      }
      var free = Object.keys(kinds).filter(function (x) { return !taken[x]; });
      if (once && Object.keys(kinds).length === C && free.length === 1) out[free[0]] = true;
    }
    // Along every row one more, or one less, each time.
    if (k === 'count') [1, -1].forEach(function (d) {
      var start = {}, climbs = true;
      for (i = 0; i < n; i++) if (seen(i)) {
        var row = Math.floor(i / C), s = cells[i][k] - d * (i % C);
        if (row in start && start[row] !== s) climbs = false;
        start[row] = s;
      }
      var mine = Math.floor(at / C);
      if (climbs && mine in start) out[start[mine] + d * (at % C)] = true;
    });
    if (k === 'count' && C === 3) {
      // In each row the patch in column `big` is the other two together: 2 = plus, 0 = minus.
      [2, 0].forEach(function (big) {
        var adds = true, r0 = Math.floor(at / 3) * 3;
        for (i = 0; i < R; i++) if (seen(i * 3) && seen(i * 3 + 1) && seen(i * 3 + 2) && cells[i * 3 + 1][k] + cells[i * 3 + 2 - big][k] !== cells[i * 3 + big][k]) adds = false;
        if (!adds) return;
        var others = [r0, r0 + 1, r0 + 2].filter(function (x) { return x !== at; });
        if (!others.every(seen)) return;
        var v = others.map(function (x) { return cells[x][k]; });
        out[at === r0 + big ? v[0] + v[1] : big === 2 ? v[1] - v[0] : v[0] - v[1]] = true;
      });
    }
    return Object.keys(out).map(Number);
  }
  // True when every hole has one answer and it can be worked out.
  function fair(q) {
    var hidden = {};
    q.holes.forEach(function (h) { hidden[h] = true; });
    return q.holes.every(function (h) {
      return Object.keys(q.spec.rules).every(function (k) {   // the rest never change
        var g = guesses(q.cells, q.r, q.c, k, hidden, h);
        return g.length === 1 && g[0] === q.cells[h][k];
      });
    });
  }
  // For a moth quilt: which patches could be the wrong one (their attribute fits no
  // pattern, and mending that patch alone makes the pattern whole)? Moth quilts never use
  // mirrors: in a stripe three against one is clear, a mirror pair would be one against one.
  function suspects(q) {
    return range(q.r * q.c).filter(function (at) {
      var hidden = {}; hidden[at] = true;
      return Object.keys(q.spec.rules).every(function (k) { return guesses(q.cells, q.r, q.c, k, hidden, at, true).length > 0; });
    });
  }

  function options(q, at, count, rand) {
    var real = q.cells[at], list = [copy(real)], vary = Object.keys(q.spec.rules), used = {}, tries = 0;
    // Wrong options use what is in the quilt already, so nothing gives itself away.
    vary.forEach(function (k) { used[k] = q.cells.map(function (c) { return c[k]; }); });
    while (list.length < count && tries++ < 400) {
      var o = copy(real), times = 1 + Math.floor(rand() * Math.min(2, vary.length));
      for (var i = 0; i < times; i++) {
        var k = vary[Math.floor(rand() * vary.length)];
        if (k === 'rot' || (k === 'count' && tries > 40)) o[k] = k === 'rot' ? Math.floor(rand() * 4) : 1 + Math.floor(rand() * 5);
        else if (tries > 60 && k === 'shape') o[k] = (q.spec.rules.rot ? TURNING : PLAIN)[Math.floor(rand() * PLAIN.length)];
        else if (tries > 60) o[k] = Math.floor(rand() * SIZES[k]);
        else o[k] = used[k][Math.floor(rand() * used[k].length)];
      }
      if (!list.some(function (x) { return same(x, o); })) list.push(o);
    }
    return shuffle(list, rand);
  }

  function build(n, rand) {
    var spec = LEVELS.concat(EXTRA)[n - 1], q = { level: n, spec: spec, r: spec.r, c: spec.c, cells: paint(spec, rand), holes: [], moth: -1, done: false };
    var size = q.r * q.c;
    // Every rule should really show: no quilt where an attribute turned out all the same.
    var dull = Object.keys(spec.rules).some(function (k) { return q.cells.every(function (c) { return c[k] === q.cells[0][k]; }); });
    if (dull) return null;
    if (spec.moth) {
      q.moth = Math.floor(rand() * size);
      q.real = copy(q.cells[q.moth]);
      var k = shuffle(Object.keys(spec.rules), rand)[0];
      var vals = q.cells.map(function (c) { return c[k]; }).filter(function (v) { return v !== q.real[k]; });
      q.cells[q.moth][k] = vals[Math.floor(rand() * vals.length)];
      var s = suspects(q);
      return s.length === 1 && s[0] === q.moth ? q : null;
    }
    q.holes = shuffle(range(size), rand).slice(0, spec.holes);
    if (!fair(q)) return null;
    q.options = {};
    q.holes.forEach(function (h) { q.options[h] = options(q, h, spec.opts, rand); });
    if (q.holes.some(function (h) { return q.options[h].length < spec.opts; })) return null;
    q.filled = [];
    return q;
  }
  function newQuilt(n, seed) {
    var rand = rng(seed), q = null;
    for (var i = 0; i < 5000 && !q; i++) q = build(n, rand);
    return q;
  }

  // Sew option i into hole h. Returns true when it is the right patch.
  function sew(q, h, i) {
    if (q.filled.indexOf(h) >= 0 || !same(q.options[h][i], q.cells[h])) return false;
    q.filled.push(h);
    q.done = q.filled.length === q.holes.length;
    return true;
  }
  // Tap the patch the moth spoiled.
  function spot(q, i) {
    if (i !== q.moth) return false;
    q.cells[i] = copy(q.real);
    q.done = true;
    return true;
  }

  var api = { LEVELS: LEVELS, EXTRA: EXTRA, ATTRS: ATTRS, same: same, fair: fair, suspects: suspects, build: build, rng: rng, newQuilt: newQuilt, sew: sew, spot: spot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
