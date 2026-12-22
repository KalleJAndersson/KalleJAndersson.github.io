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
  var SIZES = { bg: 5, ink: 4, shape: 8, rot: 4, count: 5 };
  var TURNING = [4, 5, 6, 7];      // shapes that look different when turned
  var PLAIN = [0, 1, 2, 3];

  // One line per level. rules: attribute -> kind of rule. holes, or moth (one patch is wrong).
  //   stripe = same along a row or a column, diag = three taking turns along the diagonals, check = every other,
  //   mirror = left side reflected, turn = a quarter turn per step, sum = first + second = third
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
    { r: 5, c: 5, holes: 6, opts: 6, rules: { rot: 'turn', shape: 'diag', bg: 'diag', ink: 'check' } }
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
      cells.forEach(function (cell, i) {
        var r = Math.floor(i / C), c = i % C, v = base;
        if (kind === 'stripe') v = pool[(down ? c : r) % p];
        if (kind === 'cross') v = pool[(down ? r : c) % p];
        if (kind === 'check') v = pool[(r + c) % 2];
        if (kind === 'diag') v = pool[(r + dir * c) % 3];
        if (kind === 'turn') v = (start + turn * (c + tr * r)) % 4;
        if (kind === 'mirror') v = half[r * C + Math.min(c, C - 1 - c)];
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
    for (p = 1; p <= 4; p++) for (a = 0; a < p; a++) for (b = 0; b < p; b++) {
      var val = {}, ok = true;
      for (i = 0; i < n && ok; i++) if (seen(i)) {
        var g = (a * Math.floor(i / C) + b * (i % C)) % p;
        if (g in val && val[g] !== cells[i][k]) ok = false;
        val[g] = cells[i][k];
      }
      var h = (a * Math.floor(at / C) + b * (at % C)) % p;
      if (ok && h in val) out[val[h]] = true;
    }
    if (!noMirror) [function (r, c) { return r * C + C - 1 - c; }, function (r, c) { return (R - 1 - r) * C + c; }].forEach(function (flip) {
      var fits = true;
      for (i = 0; i < n && fits; i++) {
        var j = flip(Math.floor(i / C), i % C);
        if (seen(i) && seen(j) && cells[i][k] !== cells[j][k]) fits = false;
      }
      var m = flip(Math.floor(at / C), at % C);
      if (fits && m !== at && seen(m)) out[cells[m][k]] = true;
    });
    if (k === 'count' && C === 3) {
      var adds = true;
      for (i = 0; i < R; i++) if (seen(i * 3) && seen(i * 3 + 1) && seen(i * 3 + 2) && cells[i * 3][k] + cells[i * 3 + 1][k] !== cells[i * 3 + 2][k]) adds = false;
      if (adds) {
        var r0 = Math.floor(at / 3) * 3, c0 = at % 3;
        var others = [r0, r0 + 1, r0 + 2].filter(function (x) { return x !== at; });
        if (others.every(seen)) out[c0 === 2 ? cells[r0][k] + cells[r0 + 1][k] : cells[r0 + 2][k] - cells[others[0]][k]] = true;
      }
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
        else if (tries > 60 && k === 'shape') o[k] = (q.spec.rules.rot ? TURNING : PLAIN)[Math.floor(rand() * 4)];
        else if (tries > 60) o[k] = Math.floor(rand() * SIZES[k]);
        else o[k] = used[k][Math.floor(rand() * used[k].length)];
      }
      if (!list.some(function (x) { return same(x, o); })) list.push(o);
    }
    return shuffle(list, rand);
  }

  function build(n, rand) {
    var spec = LEVELS[n - 1], q = { level: n, spec: spec, r: spec.r, c: spec.c, cells: paint(spec, rand), holes: [], moth: -1, done: false };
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

  var api = { LEVELS: LEVELS, ATTRS: ATTRS, same: same, fair: fair, suspects: suspects, build: build, rng: rng, newQuilt: newQuilt, sew: sew, spot: spot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
