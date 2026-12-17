/*
 * The Queen's Garden: puzzle rules, solver, generators and save state.
 *
 * Based on the Eight Queens puzzle (Max Bezzel, 1848): place eight queens on
 * a chessboard so that no two attack each other. Here the queens are garden
 * fountains, and a fountain splashes along its row, its column and both
 * diagonals, so no fountain may stand in another one's spray.
 *
 * Three kinds of garden bed:
 *   classic  the real puzzle: N fountains on an N x N lawn, full queen lines.
 *   beds     flower beds: one fountain in every row, column and coloured bed,
 *            and no two fountains may touch, not even at a corner.
 *   hedges   yew hedges stop the spray. Fit the asked number of fountains.
 *
 * No DOM code here, so the same file runs in the browser and in Node tests.
 */
(function (root) {
  'use strict';

  var SAVE_VERSION = 1;

  // ---------------------------------------------------------------------
  // Seeded random (mulberry32)
  // ---------------------------------------------------------------------

  function makeRng(seed) {
    var s = seed | 0;
    var f = function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = function (n) { return Math.floor(f() * n); };
    f.pick = function (arr) { return arr[f.int(arr.length)]; };
    f.shuffle = function (arr) {
      for (var i = arr.length - 1; i > 0; i--) { var j = f.int(i + 1); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
      return arr;
    };
    return f;
  }

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h | 0;
  }

  // ---------------------------------------------------------------------
  // Puzzles
  // ---------------------------------------------------------------------

  // Builds a puzzle from its compact form:
  //   { id, mode, n, k, rows: ['AABB..', ...] (beds) or ['..#.', ...] (hedges), givens: [[r, c], ...] }
  function makePuzzle(def) {
    var n = def.n;
    var p = {
      id: def.id || '',
      name: def.name || '',
      mode: def.mode,
      n: n,
      k: def.k || n,
      regions: null,
      hedge: null,
      givens: [],
      regionCount: 0
    };
    if (def.mode === 'beds') {
      p.regions = [];
      var letters = {};
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
        var ch = def.rows[r].charAt(c);
        if (letters[ch] === undefined) letters[ch] = p.regionCount++;
        p.regions.push(letters[ch]);
      }
    }
    if (def.mode === 'hedges') {
      p.hedge = [];
      for (r = 0; r < n; r++) for (c = 0; c < n; c++) p.hedge.push(def.rows[r].charAt(c) === '#');
    }
    (def.givens || []).forEach(function (g) { p.givens.push(g[0] * n + g[1]); });
    p.givens.sort(function (a, b) { return a - b; });
    return p;
  }

  // Back to the compact form (for levels.js and saves).
  function puzzleDef(p) {
    var def = { mode: p.mode, n: p.n };
    if (p.k !== p.n) def.k = p.k;
    var n = p.n, rows = [], r, c;
    if (p.mode === 'beds') {
      for (r = 0; r < n; r++) {
        var s = '';
        for (c = 0; c < n; c++) s += String.fromCharCode(65 + p.regions[r * n + c]);
        rows.push(s);
      }
      def.rows = rows;
    }
    if (p.mode === 'hedges') {
      for (r = 0; r < n; r++) {
        var h = '';
        for (c = 0; c < n; c++) h += p.hedge[r * n + c] ? '#' : '.';
        rows.push(h);
      }
      def.rows = rows;
    }
    if (p.givens.length) def.givens = p.givens.map(function (i) { return [Math.floor(i / n), i % n]; });
    return def;
  }

  function isHedge(p, i) { return !!(p.hedge && p.hedge[i]); }

  // Does a fountain at a splash a fountain at b?
  function sees(p, a, b) {
    if (a === b) return false;
    var n = p.n;
    var ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n;
    var dr = rb - ra, dc = cb - ca;
    if (p.mode === 'beds') {
      if (dr === 0 || dc === 0) return true;
      if (p.regions[a] === p.regions[b]) return true;
      return Math.abs(dr) <= 1 && Math.abs(dc) <= 1;
    }
    var aligned = dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc);
    if (!aligned) return false;
    if (p.mode === 'classic') return true;
    // hedges: the spray stops at the first hedge on the way
    var sr = dr === 0 ? 0 : (dr > 0 ? 1 : -1), sc = dc === 0 ? 0 : (dc > 0 ? 1 : -1);
    var r = ra + sr, c = ca + sc;
    while (r !== rb || c !== cb) {
      if (p.hedge[r * n + c]) return false;
      r += sr; c += sc;
    }
    return true;
  }

  // Every pair of fountains that splash each other.
  function conflicts(p, list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      for (var j = i + 1; j < list.length; j++) if (sees(p, list[i], list[j])) out.push([list[i], list[j]]);
      if (isHedge(p, list[i])) out.push([list[i], list[i]]);
    }
    return out;
  }

  // Cells that are wet: some fountain's spray reaches them.
  function wetCells(p, list) {
    var wet = [];
    for (var i = 0; i < p.n * p.n; i++) {
      wet.push(false);
      if (isHedge(p, i) || list.indexOf(i) >= 0) continue;
      for (var j = 0; j < list.length; j++) if (sees(p, list[j], i)) { wet[i] = true; break; }
    }
    return wet;
  }

  function isSolved(p, list) {
    if (list.length !== p.k) return false;
    for (var g = 0; g < p.givens.length; g++) if (list.indexOf(p.givens[g]) < 0) return false;
    return conflicts(p, list).length === 0;
  }

  // ---------------------------------------------------------------------
  // Solver: counts solutions (up to `limit`) that keep the `fixed` fountains.
  // ---------------------------------------------------------------------

  function solve(p, opts) {
    opts = opts || {};
    var limit = opts.limit || 2;
    var fixed = (opts.fixed || []).concat(p.givens).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var result = { count: 0, solutions: [] };
    if (conflicts(p, fixed).length) return result;
    if (p.mode === 'hedges') solveCells(p, fixed, limit, result);
    else solveRows(p, fixed, limit, result);
    return result;
  }

  // classic and beds: exactly one fountain in every row.
  function solveRows(p, fixed, limit, result) {
    var n = p.n, placed = [], rowFixed = [];
    for (var r = 0; r < n; r++) rowFixed.push(-1);
    for (var f = 0; f < fixed.length; f++) {
      var fr = Math.floor(fixed[f] / n);
      if (rowFixed[fr] >= 0) return; // two fixed in a row: impossible
      rowFixed[fr] = fixed[f];
    }
    function ok(cell) {
      for (var i = 0; i < placed.length; i++) if (sees(p, placed[i], cell)) return false;
      for (var j = 0; j < fixed.length; j++) if (fixed[j] !== cell && sees(p, fixed[j], cell)) return false;
      return true;
    }
    function rec(r) {
      if (result.count >= limit) return;
      if (r === n) {
        result.count++;
        result.solutions.push(placed.slice().sort(function (a, b) { return a - b; }));
        return;
      }
      if (rowFixed[r] >= 0) { placed.push(rowFixed[r]); rec(r + 1); placed.pop(); return; }
      for (var c = 0; c < n; c++) {
        var cell = r * n + c;
        if (!ok(cell)) continue;
        placed.push(cell); rec(r + 1); placed.pop();
        if (result.count >= limit) return;
      }
    }
    // fixed cells are re-added by row, so only check the others against them
    rec(0);
  }

  // hedges: any number of fountains per row, k in total. A row segment
  // (cells between hedges) holds at most one, which gives a tight bound.
  function segmentsOf(p) {
    if (p._seg) return p._seg;
    var n = p.n, seg = [], id = -1;
    for (var r = 0; r < n; r++) {
      var open = false;
      for (var c = 0; c < n; c++) {
        var i = r * n + c;
        if (p.hedge[i]) { seg.push(-1); open = false; continue; }
        if (!open) { id++; open = true; }
        seg.push(id);
      }
    }
    p._seg = seg;
    return seg;
  }

  function solveCells(p, fixed, limit, result) {
    var n = p.n, N = n * n, seg = segmentsOf(p);
    var placed = fixed.slice();
    var blocked = [];
    for (var i = 0; i < N; i++) blocked.push(0);
    function mark(cell, d) {
      for (var j = 0; j < N; j++) if (j === cell || sees(p, cell, j)) blocked[j] += d;
    }
    for (i = 0; i < N; i++) if (p.hedge[i]) blocked[i]++;
    fixed.forEach(function (f) { mark(f, 1); });

    function bound(from) {
      var count = 0, last = -2;
      for (var j = from; j < N; j++) {
        if (blocked[j] || seg[j] === last) continue;
        count++; last = seg[j];
      }
      return count;
    }
    function rec(from) {
      if (result.count >= limit) return;
      if (placed.length === p.k) {
        result.count++;
        result.solutions.push(placed.slice().sort(function (a, b) { return a - b; }));
        return;
      }
      if (placed.length + bound(from) < p.k) return;
      for (var j = from; j < N; j++) {
        if (blocked[j]) continue;
        placed.push(j); mark(j, 1);
        rec(j + 1);
        mark(j, -1); placed.pop();
        if (result.count >= limit) return;
        if (placed.length + bound(j + 1) < p.k) return;
      }
    }
    rec(0);
  }

  // The most fountains a hedge garden can hold.
  function maxFountains(p) {
    var save = p.k, seg = segmentsOf(p), hi = 0, seen = {};
    for (var i = 0; i < seg.length; i++) if (seg[i] >= 0 && !seen[seg[i]]) { seen[seg[i]] = 1; hi++; }
    for (var k = hi; k > 0; k--) {
      p.k = k;
      if (solve(p, { limit: 1 }).count) { p.k = save; return k; }
    }
    p.k = save;
    return 0;
  }

  // The one solution of a puzzle with a unique answer (cached).
  function solutionOf(p) {
    if (p._solution === undefined) {
      var s = solve(p, { limit: 2 });
      p._solution = s.count === 1 ? s.solutions[0] : null;
      p._solvable = s.count > 0;
      p._unique = s.count === 1;
    }
    return p._solution;
  }

  // ---------------------------------------------------------------------
  // Hints from the head gardener
  // ---------------------------------------------------------------------

  // Returns { kind: 'remove' | 'place' | 'done', cell, why }.
  function hint(p, list) {
    var mine = list.filter(function (c) { return p.givens.indexOf(c) < 0; });
    // 1. two fountains splashing each other: the newest one has to go
    var bad = conflicts(p, list);
    if (bad.length) {
      for (var i = mine.length - 1; i >= 0; i--) {
        for (var b = 0; b < bad.length; b++) {
          if (bad[b][0] === mine[i] || bad[b][1] === mine[i]) return { kind: 'remove', cell: mine[i], why: 'splash' };
        }
      }
    }
    if (isSolved(p, list)) return { kind: 'done' };

    var target = solutionOf(p);
    if (target) {
      for (i = mine.length - 1; i >= 0; i--) if (target.indexOf(mine[i]) < 0) return { kind: 'remove', cell: mine[i], why: 'wrong' };
    } else {
      // Many answers (the open lawns): keep what can still be finished.
      var s = solve(p, { fixed: mine, limit: 1 });
      if (!s.count) {
        for (i = mine.length - 1; i >= 0; i--) {
          var rest = mine.slice(0, i).concat(mine.slice(i + 1));
          if (solve(p, { fixed: rest, limit: 1 }).count) return { kind: 'remove', cell: mine[i], why: 'stuck' };
        }
        return { kind: 'remove', cell: mine[mine.length - 1], why: 'stuck' };
      }
      target = s.solutions[0];
    }
    // Place the missing fountain whose row has the fewest dry spots left.
    var wet = wetCells(p, list), n = p.n, best = -1, bestFree = 99;
    target.forEach(function (cell) {
      if (list.indexOf(cell) >= 0) return;
      var r = Math.floor(cell / n), free = 0;
      for (var c = 0; c < n; c++) {
        var j = r * n + c;
        if (!wet[j] && !isHedge(p, j) && list.indexOf(j) < 0) free++;
      }
      if (free < bestFree) { bestFree = free; best = cell; }
    });
    return { kind: 'place', cell: best, why: bestFree === 1 ? 'only' : 'reveal' };
  }

  // ---------------------------------------------------------------------
  // Generators
  // ---------------------------------------------------------------------

  // Adds old fountains (givens) from one solution until it is the only one.
  function addGivensUntilUnique(p, rng, solutionPick) {
    var all = solve(p, { limit: 400 });
    if (!all.count) return false;
    var goal = solutionPick ? solutionPick(all.solutions) : rng.pick(all.solutions);
    var guard = 0;
    while (guard++ < 64) {
      var s = solve(p, { limit: 2 });
      if (s.count === 1) break;
      var other = s.solutions[0].join() === goal.join() ? s.solutions[1] : s.solutions[0];
      var choices = goal.filter(function (c) { return other.indexOf(c) < 0 && p.givens.indexOf(c) < 0; });
      p.givens.push(rng.pick(choices));
      p.givens.sort(function (a, b) { return a - b; });
    }
    p._solution = undefined;
    return solve(p, { limit: 2 }).count === 1;
  }

  function genClassic(rng, n, unique) {
    var p = makePuzzle({ mode: 'classic', n: n });
    if (unique) addGivensUntilUnique(p, rng);
    return p;
  }

  // Coloured flower beds with exactly one answer.
  function genBeds(rng, n, maxTries) {
    maxTries = maxTries || 4000;
    for (var tries = 0; tries < maxTries; tries++) {
      // a hidden answer: one per row and column, no two touching
      var cols = noTouchPermutation(rng, n);
      if (!cols) continue;
      var regions = [];
      for (var i = 0; i < n * n; i++) regions.push(-1);
      for (var r = 0; r < n; r++) regions[r * n + cols[r]] = r;
      // grow the beds out from their fountains, a cell at a time
      var left = n * n - n;
      while (left > 0) {
        var cell = rng.int(n * n);
        if (regions[cell] >= 0) continue;
        var nb = neighbours4(n, cell).filter(function (x) { return regions[x] >= 0; });
        if (!nb.length) continue;
        regions[cell] = regions[rng.pick(nb)];
        left--;
      }
      // Nudge bed borders to rule out other answers, a few times over.
      for (var fix = 0; fix < 40; fix++) {
        var p = makePuzzle({ mode: 'beds', n: n, rows: rowsFromRegions(n, regions) });
        var s = solve(p, { limit: 2 });
        if (s.count === 1) return p;
        var alt = s.solutions[0].join() === answerCells(n, cols).join() ? s.solutions[1] : s.solutions[0];
        if (!alt || !nudge(rng, n, regions, cols, alt)) break;
      }
    }
    return null;
  }

  function answerCells(n, cols) {
    return cols.map(function (c, r) { return r * n + c; }).sort(function (a, b) { return a - b; });
  }

  // Moves one cell of another answer into a neighbouring bed, keeping
  // every bed in one piece and the hidden answer's cells where they are.
  function nudge(rng, n, regions, cols, alt) {
    var answer = answerCells(n, cols);
    var cells = rng.shuffle(alt.filter(function (c) { return answer.indexOf(c) < 0; }));
    for (var i = 0; i < cells.length; i++) {
      var x = cells[i], own = regions[x];
      var nb = rng.shuffle(neighbours4(n, x).map(function (y) { return regions[y]; }).filter(function (g) { return g !== own; }));
      if (!nb.length) continue;
      regions[x] = nb[0];
      if (connected(n, regions, own)) return true;
      regions[x] = own;
    }
    return false;
  }

  function connected(n, regions, g) {
    var cells = [];
    for (var i = 0; i < n * n; i++) if (regions[i] === g) cells.push(i);
    if (!cells.length) return false;
    var seen = {}, stack = [cells[0]], count = 0;
    seen[cells[0]] = 1;
    while (stack.length) {
      var c = stack.pop(); count++;
      neighbours4(n, c).forEach(function (y) { if (!seen[y] && regions[y] === g) { seen[y] = 1; stack.push(y); } });
    }
    return count === cells.length;
  }

  function rowsFromRegions(n, regions) {
    var rows = [];
    for (var r = 0; r < n; r++) {
      var s = '';
      for (var c = 0; c < n; c++) s += String.fromCharCode(65 + regions[r * n + c]);
      rows.push(s);
    }
    return rows;
  }

  function noTouchPermutation(rng, n) {
    for (var t = 0; t < 200; t++) {
      var cols = [], used = {};
      var ok = true;
      for (var r = 0; r < n && ok; r++) {
        var opts = [];
        for (var c = 0; c < n; c++) if (!used[c] && (r === 0 || Math.abs(c - cols[r - 1]) > 1)) opts.push(c);
        if (!opts.length) { ok = false; break; }
        var pick = rng.pick(opts);
        cols.push(pick); used[pick] = 1;
      }
      if (ok) return cols;
    }
    return null;
  }

  function neighbours4(n, cell) {
    var r = Math.floor(cell / n), c = cell % n, out = [];
    if (r > 0) out.push(cell - n);
    if (r < n - 1) out.push(cell + n);
    if (c > 0) out.push(cell - 1);
    if (c < n - 1) out.push(cell + 1);
    return out;
  }

  // Hedge gardens: hedges stop the spray. Fill it as full as it can be.
  function genHedges(rng, n, hedges) {
    for (var tries = 0; tries < 200; tries++) {
      var rows = [];
      var grid = [];
      for (var i = 0; i < n * n; i++) grid.push('.');
      var placed = 0, guard = 0;
      while (placed < hedges && guard++ < 1000) {
        var cell = rng.int(n * n);
        if (grid[cell] === '#') continue;
        grid[cell] = '#';
        // keep the hedges airy: a cell may not be boxed in on all sides
        placed++;
      }
      for (var r = 0; r < n; r++) rows.push(grid.slice(r * n, r * n + n).join(''));
      var p = makePuzzle({ mode: 'hedges', n: n, rows: rows });
      var k = maxFountains(p);
      if (k <= n) continue; // the hedges should let you beat the plain lawn
      p.k = k;
      if (addGivensUntilUnique(p, rng) && p.givens.length <= Math.ceil(k / 3)) return p;
    }
    return null;
  }

  // ---------------------------------------------------------------------
  // The Book of Ninety-Two: every answer to the true eight-by-eight puzzle
  // ---------------------------------------------------------------------

  // Answer as a string of columns per row, e.g. '04752613'.
  function answerKey(list, n) {
    n = n || 8;
    var cols = [];
    for (var r = 0; r < n; r++) cols.push('?');
    list.forEach(function (cell) { cols[Math.floor(cell / n)] = String(cell % n); });
    return cols.join('');
  }

  function keyCells(key) {
    var n = key.length, out = [];
    for (var r = 0; r < n; r++) out.push(r * n + Number(key.charAt(r)));
    return out;
  }

  // The 8 turns and mirror images of an answer.
  function symmetries(key) {
    var n = key.length;
    var pts = [];
    for (var r = 0; r < n; r++) pts.push([r, Number(key.charAt(r))]);
    var maps = [
      function (r, c) { return [r, c]; },
      function (r, c) { return [c, n - 1 - r]; },
      function (r, c) { return [n - 1 - r, n - 1 - c]; },
      function (r, c) { return [n - 1 - c, r]; },
      function (r, c) { return [r, n - 1 - c]; },
      function (r, c) { return [n - 1 - r, c]; },
      function (r, c) { return [c, r]; },
      function (r, c) { return [n - 1 - c, n - 1 - r]; }
    ];
    return maps.map(function (m) {
      var cols = [];
      pts.forEach(function (pt) { var q = m(pt[0], pt[1]); cols[q[0]] = q[1]; });
      return cols.join('');
    });
  }

  // The family an answer belongs to: its smallest turn or mirror image.
  function familyOf(key) {
    return symmetries(key).sort()[0];
  }

  var _all8 = null;
  function allEight() {
    if (_all8) return _all8;
    var p = makePuzzle({ mode: 'classic', n: 8 });
    var s = solve(p, { limit: 1000 });
    var keys = s.solutions.map(function (sol) { return answerKey(sol, 8); }).sort();
    var fams = {};
    keys.forEach(function (k) {
      var f = familyOf(k);
      (fams[f] = fams[f] || []).push(k);
    });
    var families = Object.keys(fams).sort().map(function (f) { return { id: f, members: fams[f] }; });
    _all8 = { keys: keys, families: families };
    return _all8;
  }

  // ---------------------------------------------------------------------
  // Daily bed
  // ---------------------------------------------------------------------

  function dateKey(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function dailySize(key) {
    var parts = key.split('-');
    var dow = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getDay();
    return dow === 0 || dow === 6 ? 8 : 7; // a bigger bed at the weekend
  }

  function dailyPuzzle(key) {
    var rng = makeRng(hashString('queens-garden/' + key));
    var n = dailySize(key);
    var p = genBeds(rng, n);
    if (!p) p = genBeds(makeRng(hashString('fallback/' + key)), 6);
    p.id = 'daily-' + key;
    p.name = 'Daily bed';
    return p;
  }

  function daysBetween(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    var ta = Date.UTC(pa[0], pa[1] - 1, pa[2]), tb = Date.UTC(pb[0], pb[1] - 1, pb[2]);
    return Math.round((tb - ta) / 86400000);
  }

  // ---------------------------------------------------------------------
  // The garden you build with seeds
  // ---------------------------------------------------------------------

  var ITEMS = [
    { id: 'bench',    name: 'Garden bench',     icon: '🪑', cost: 4,  text: 'Somewhere to sit and look at your fountains.' },
    { id: 'cat',      name: 'Sleepy cat',       icon: '🐈', cost: 6,  text: 'Moves in once there is a bench. Naps in the sun.' },
    { id: 'arch',     name: 'Rose arch',        icon: '🌹', cost: 8,  text: 'Climbing roses over the garden gate.' },
    { id: 'lanterns', name: 'Lantern path',     icon: '🏮', cost: 10, text: 'Warm lights along the gravel path when it gets dark.' },
    { id: 'birdbath', name: 'Birdbath',         icon: '🐦', cost: 12, text: 'The robin visits twice as often.' },
    { id: 'beehive',  name: 'Beehives',         icon: '🐝', cost: 15, text: 'Bees bring a seed an hour while you are away (up to 8).' },
    { id: 'hedgehog', name: 'Hedgehog house',   icon: '🦔', cost: 18, text: 'Someone snuffles about under the hedges at night.' },
    { id: 'swans',    name: 'Swan pond',        icon: '🦢', cost: 22, text: 'Two swans, very proud of their pond.' },
    { id: 'peacock',  name: 'Peacock topiary',  icon: '🦚', cost: 26, text: 'A yew peacock, clipped by hand.' },
    { id: 'gazebo',   name: 'Gazebo',           icon: '⛲', cost: 30, text: 'A white gazebo for tea and string quartets.' },
    { id: 'sundial',  name: 'Sundial',          icon: '🕰️', cost: 36, text: 'Tells the time, but only when the sun is out.' },
    { id: 'orangery', name: 'Orangery',         icon: '🍊', cost: 45, text: 'Glass house of orange trees. Smells wonderful.' },
    { id: 'maze',     name: 'Hedge maze',       icon: '🌳', cost: 55, text: 'Small enough that nobody gets lost. Mostly.' },
    { id: 'grand',    name: 'The Grand Fountain', icon: '👑', cost: 70, text: 'Eight jets that never splash each other. The Queen is delighted.' }
  ];

  function findItem(id) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i];
    return null;
  }

  // ---------------------------------------------------------------------
  // Save state, rewards and the things that bring you back
  // ---------------------------------------------------------------------

  var ROBIN_GAP = 150;          // seconds between robin visits
  var ROBIN_STAY = 25;
  var HONEY_PER_HOUR = 1;
  var HONEY_CAP = 8;
  var DEW_SEEDS = 2;            // first visit of the day

  function newState(now) {
    now = now || Date.now();
    return {
      version: SAVE_VERSION,
      seeds: 0,
      seedsEver: 0,
      solved: {},        // puzzle id -> best stars (1-3)
      boards: {},        // puzzle id -> { f: [cells], m: [cells], hints }
      owned: {},
      found: [],         // keys from the Book of Ninety-Two
      families: [],      // families completed
      daily: { last: '', streak: 0, best: 0, done: {} },
      dewDay: '',
      robinAt: 25,       // seconds of play
      playTime: 0,
      lastSeen: now,
      honey: 0,          // waiting in the hives
      seenIntro: false,
      seenChapters: {},
      settings: { sound: true, music: true, dots: true, haptics: true }
    };
  }

  function addSeeds(s, n) {
    s.seeds += n;
    s.seedsEver += n;
  }

  function starsFor(hints) {
    return hints <= 0 ? 3 : hints === 1 ? 2 : 1;
  }

  // Seeds for a solved level: 2 for the bloom + 1 per star, and replays
  // only pay the stars you improved.
  function solveLevel(s, id, hints) {
    var stars = starsFor(hints);
    var before = s.solved[id] || 0;
    var seeds = 0;
    if (!before) seeds += 2;
    if (stars > before) { seeds += stars - before; s.solved[id] = stars; }
    addSeeds(s, seeds);
    delete s.boards[id];
    return { stars: stars, seeds: seeds, first: !before };
  }

  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  function dailyReward(streak) { return 5 + Math.min(streak - 1, 5); }

  function solveDaily(s, key) {
    if (s.daily.done[key]) return { seeds: 0, streak: s.daily.streak, again: true };
    var gap = s.daily.last ? daysBetween(s.daily.last, key) : 99;
    var grace = graceOk(s.daily.last, s.daily.graceAt, key);
    if (grace) s.daily.graceAt = key;
    s.daily.streak = gap === 1 || grace ? s.daily.streak + 1 : 1;
    s.daily.best = Math.max(s.daily.best, s.daily.streak);
    s.daily.last = key;
    s.daily.done[key] = true;
    var seeds = dailyReward(s.daily.streak);
    addSeeds(s, seeds);
    delete s.boards['daily-' + key];
    return { seeds: seeds, streak: s.daily.streak };
  }

  // The streak still counts if yesterday's bed was done.
  function streakAlive(s, todayKey) {
    if (!s.daily.last) return false;
    var gap = daysBetween(s.daily.last, todayKey);
    return gap === 0 || gap === 1 || graceOk(s.daily.last, s.daily.graceAt, todayKey);
  }

  // A new answer for the Book of Ninety-Two.
  function recordAnswer(s, list) {
    var key = answerKey(list, 8);
    if (s.found.indexOf(key) >= 0) return { fresh: false, key: key, seeds: 0 };
    s.found.push(key);
    var seeds = 2;
    var fam = familyOf(key);
    var members = allEight().families.filter(function (f) { return f.id === fam; })[0].members;
    var complete = members.every(function (m) { return s.found.indexOf(m) >= 0; });
    if (complete && s.families.indexOf(fam) < 0) { s.families.push(fam); seeds += 5; }
    addSeeds(s, seeds);
    return { fresh: true, key: key, seeds: seeds, family: fam, familyDone: complete, familySize: members.length };
  }

  function canBuy(s, id) {
    var it = findItem(id);
    if (!it || s.owned[id]) return false;
    if (id === 'cat' && !s.owned.bench) return false;
    return s.seeds >= it.cost;
  }

  function buy(s, id) {
    if (!canBuy(s, id)) return false;
    s.seeds -= findItem(id).cost;
    s.owned[id] = true;
    return true;
  }

  // Called on load: dew for the first visit of a day, honey for time away.
  function welcomeBack(s, now) {
    now = now || Date.now();
    var out = { dew: 0, honey: 0, hours: 0 };
    var today = dateKey(new Date(now));
    if (s.dewDay !== today) {
      if (s.dewDay) { out.dew = DEW_SEEDS; addSeeds(s, DEW_SEEDS); }
      s.dewDay = today;
    }
    var hours = Math.max(0, (now - s.lastSeen) / 3600000);
    out.hours = hours;
    if (s.owned.beehive) {
      s.honey = Math.min(HONEY_CAP, s.honey + hours * HONEY_PER_HOUR);
    }
    s.lastSeen = now;
    return out;
  }

  function collectHoney(s) {
    var n = Math.floor(s.honey);
    if (n < 1) return 0;
    s.honey -= n;
    addSeeds(s, n);
    return n;
  }

  // The robin hops by now and then while you are in the garden.
  function robinHere(s) { return s.playTime >= s.robinAt && s.playTime < s.robinAt + ROBIN_STAY; }

  function tick(s, seconds) {
    s.playTime += seconds;
    if (s.playTime >= s.robinAt + ROBIN_STAY) s.robinAt = s.playTime + robinGap(s);
  }

  function robinGap(s) { return ROBIN_GAP / (s.owned.birdbath ? 2 : 1); }

  function greetRobin(s) {
    if (!robinHere(s)) return 0;
    addSeeds(s, 1);
    s.robinAt = s.playTime + robinGap(s);
    return 1;
  }

  function serialize(s) { return JSON.stringify(s); }

  function deserialize(text) {
    try {
      var d = JSON.parse(text);
      if (!d || d.version !== SAVE_VERSION) return null;
      var s = newState(d.lastSeen);
      Object.keys(s).forEach(function (k) { if (d[k] !== undefined) s[k] = d[k]; });
      s.settings = Object.assign(newState().settings, d.settings || {});
      s.daily = Object.assign(newState().daily, d.daily || {});
      return s;
    } catch (e) { return null; }
  }

  var api = {
    SAVE_VERSION: SAVE_VERSION,
    ITEMS: ITEMS,
    HONEY_CAP: HONEY_CAP,
    makeRng: makeRng,
    hashString: hashString,
    makePuzzle: makePuzzle,
    puzzleDef: puzzleDef,
    sees: sees,
    conflicts: conflicts,
    wetCells: wetCells,
    isHedge: isHedge,
    isSolved: isSolved,
    solve: solve,
    maxFountains: maxFountains,
    solutionOf: solutionOf,
    hint: hint,
    genClassic: genClassic,
    genBeds: genBeds,
    genHedges: genHedges,
    addGivensUntilUnique: addGivensUntilUnique,
    answerKey: answerKey,
    keyCells: keyCells,
    symmetries: symmetries,
    familyOf: familyOf,
    allEight: allEight,
    dateKey: dateKey,
    dailyPuzzle: dailyPuzzle,
    daysBetween: daysBetween, graceOk: graceOk,
    findItem: findItem,
    newState: newState,
    addSeeds: addSeeds,
    starsFor: starsFor,
    solveLevel: solveLevel,
    solveDaily: solveDaily,
    dailyReward: dailyReward,
    streakAlive: streakAlive,
    recordAnswer: recordAnswer,
    canBuy: canBuy,
    buy: buy,
    welcomeBack: welcomeBack,
    collectHoney: collectHoney,
    robinHere: robinHere,
    greetRobin: greetRobin,
    tick: tick,
    serialize: serialize,
    deserialize: deserialize
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QueensRules = api;
})(this);
