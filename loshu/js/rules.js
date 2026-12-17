/*
 * The River Turtle: rules, solver, puzzle maker and village economy.
 * No DOM here, so Node can run the tests and the level builder.
 *
 * A puzzle is a square of n x n cells. Every number from `nums` goes in
 * exactly one cell, and every row, column and both long diagonals must add
 * up to the same total (the magic sum). Clues help pin the answer down:
 *   givens  - stones already placed                     { cell: value }
 *   parity  - a white dot (odd, yang) or black dot (even, yin)   { cell: 'odd' | 'even' }
 *   gt      - a ripple between two touching cells, pointing at the smaller [[bigCell, smallCell]]
 * Every puzzle shipped or made by the game has exactly one answer.
 */
(function (root) {
  'use strict';

  // ---------- small helpers ----------

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function shuffle(arr, rand) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function range(a, step, count) {
    var out = [];
    for (var i = 0; i < count; i++) out.push(a + i * step);
    return out;
  }

  function sum(arr) { var s = 0; for (var i = 0; i < arr.length; i++) s += arr[i]; return s; }

  // ---------- lines ----------

  var lineCache = {};
  /* Rows, then columns, then the two diagonals (main, anti). */
  function lines(n) {
    if (lineCache[n]) return lineCache[n];
    var out = [], r, c, l;
    for (r = 0; r < n; r++) { l = []; for (c = 0; c < n; c++) l.push(r * n + c); out.push(l); }
    for (c = 0; c < n; c++) { l = []; for (r = 0; r < n; r++) l.push(r * n + c); out.push(l); }
    l = []; for (r = 0; r < n; r++) l.push(r * n + r); out.push(l);
    l = []; for (r = 0; r < n; r++) l.push(r * n + (n - 1 - r)); out.push(l);
    lineCache[n] = out;
    return out;
  }

  function magicSum(puzzle) { return sum(puzzle.nums) / puzzle.n; }

  function isMagic(grid, n, target) {
    var ls = lines(n);
    for (var i = 0; i < ls.length; i++) {
      var s = 0;
      for (var j = 0; j < n; j++) { if (grid[ls[i][j]] == null) return false; s += grid[ls[i][j]]; }
      if (s !== target) return false;
    }
    return true;
  }

  // ---------- solver ----------

  /*
   * Finds up to `limit` answers. Returns { count, solutions, nodes }.
   * opts.random: a rand() to try numbers in random order (used to make new squares).
   */
  function solve(puzzle, limit, opts) {
    opts = opts || {};
    var n = puzzle.n, N = n * n;
    var target = magicSum(puzzle);
    var vals = puzzle.nums.slice().sort(function (a, b) { return a - b; });
    var used = new Array(N).fill(false);
    var grid = new Array(N).fill(null);
    var ls = lines(n);
    var cellLines = [];
    for (var i = 0; i < N; i++) cellLines.push([]);
    ls.forEach(function (l, li) { l.forEach(function (c) { cellLines[c].push(li); }); });
    var lineSum = new Array(ls.length).fill(0), lineCnt = new Array(ls.length).fill(0);
    var parity = puzzle.parity || {};
    var gtBy = []; for (i = 0; i < N; i++) gtBy.push([]);
    (puzzle.gt || []).forEach(function (p) { gtBy[p[0]].push([p[1], 1]); gtBy[p[1]].push([p[0], -1]); });
    var solutions = [], count = 0, nodes = 0;
    var maxNodes = opts.maxNodes || Infinity;

    function fits(cell, v) {
      var p = parity[cell];
      if (p === 'odd' && v % 2 === 0) return false;
      if (p === 'even' && v % 2 !== 0) return false;
      var rel = gtBy[cell];
      for (var k = 0; k < rel.length; k++) {
        var o = grid[rel[k][0]];
        if (o == null) continue;
        if (rel[k][1] === 1 && !(v > o)) return false;
        if (rel[k][1] === -1 && !(v < o)) return false;
      }
      return true;
    }

    // Can every line through `cell` still reach the target after v goes in?
    function linesOk(cell) {
      var cl = cellLines[cell];
      for (var k = 0; k < cl.length; k++) {
        var li = cl[k], s = lineSum[li], left = n - lineCnt[li], need = target - s;
        if (left === 0) { if (need !== 0) return false; continue; }
        var lo = 0, hi = 0, got = 0, j;
        for (j = 0; j < vals.length && got < left; j++) if (!used[j]) { lo += vals[j]; got++; }
        if (got < left || need < lo) return false;
        got = 0;
        for (j = vals.length - 1; j >= 0 && got < left; j--) if (!used[j]) { hi += vals[j]; got++; }
        if (need > hi) return false;
      }
      return true;
    }

    function put(cell, j) {
      used[j] = true; grid[cell] = vals[j];
      var cl = cellLines[cell];
      for (var k = 0; k < cl.length; k++) { lineSum[cl[k]] += vals[j]; lineCnt[cl[k]]++; }
    }
    function take(cell, j) {
      used[j] = false; grid[cell] = null;
      var cl = cellLines[cell];
      for (var k = 0; k < cl.length; k++) { lineSum[cl[k]] -= vals[j]; lineCnt[cl[k]]--; }
    }

    // Place the givens first.
    var givens = puzzle.givens || {};
    for (var key in givens) {
      var cellG = +key, j0 = vals.indexOf(givens[key]);
      if (j0 < 0 || used[j0] || !fits(cellG, givens[key])) return { count: 0, solutions: [], nodes: 0 };
      put(cellG, j0);
      if (!linesOk(cellG)) return { count: 0, solutions: [], nodes: 0 };
    }

    // Fill cells on the diagonals first, then row by row: lines close early.
    var order = [];
    for (i = 0; i < N; i++) if (grid[i] == null) order.push(i);
    var diagSet = {}; ls[2 * n].concat(ls[2 * n + 1]).forEach(function (c) { diagSet[c] = 1; });
    order.sort(function (a, b) { return (diagSet[b] || 0) - (diagSet[a] || 0) || a - b; });
    var idx = vals.map(function (_, k) { return k; });

    function rec(pos) {
      if (count >= limit || nodes > maxNodes) return;
      if (pos === order.length) {
        count++;
        solutions.push(grid.slice());
        return;
      }
      var cell = order[pos];
      var tryOrder = opts.random ? shuffle(idx.slice(), opts.random) : idx;
      for (var t = 0; t < tryOrder.length; t++) {
        var jj = tryOrder[t];
        if (used[jj] || !fits(cell, vals[jj])) continue;
        nodes++;
        put(cell, jj);
        if (linesOk(cell)) rec(pos + 1);
        take(cell, jj);
        if (count >= limit || nodes > maxNodes) return;
      }
    }
    rec(0);
    return { count: count, solutions: solutions, nodes: nodes, aborted: nodes > maxNodes };
  }

  /* With maxNodes, a search that runs too long counts as "not unique", so a
   * puzzle maker keeps the clue: puzzles stay quick to reason about. */
  function countSolutions(puzzle, limit, maxNodes) {
    var r = solve(puzzle, limit || 2, { maxNodes: maxNodes });
    return r.aborted ? Infinity : r.count;
  }

  // ---------- making puzzles ----------

  var LO_SHU = [4, 9, 2, 3, 5, 7, 8, 1, 6];

  function transform(grid, n, k) {
    // k in 0..7: rotations and mirrors of the square
    var out = new Array(n * n);
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      var rr = r, cc = c, t;
      for (var q = 0; q < (k & 3); q++) { t = rr; rr = cc; cc = n - 1 - t; }
      if (k & 4) cc = n - 1 - cc;
      out[rr * n + cc] = grid[r * n + c];
    }
    return out;
  }

  /* A random magic square of the numbers in nums (sorted arithmetic run). */
  function randomSquare(n, nums, rand) {
    var sorted = nums.slice().sort(function (a, b) { return a - b; });
    if (n === 3) {
      var base = transform(LO_SHU, 3, Math.floor(rand() * 8));
      return base.map(function (v) { return sorted[v - 1]; });
    }
    if (n === 5) return square5(rand).map(function (v) { return sorted[v - 1]; });
    for (var tries = 0; tries < 50; tries++) {
      var res = solve({ n: n, nums: sorted }, 1, { random: rand, maxNodes: 200000 });
      if (res.count) return res.solutions[0];
    }
    throw new Error('could not make a square');
  }

  /*
   * A random 5x5 magic square of 1..25, made from two Latin squares:
   * cell = 5 * A + B + 1, where A and B step through 0..4 along every row,
   * column and both diagonals (each in its own shuffled order).
   */
  function square5(rand) {
    var STEPS = [[1, 2], [2, 1], [1, 3], [3, 1], [2, 4], [4, 2], [3, 4], [4, 3]];
    function perm() { return shuffle([0, 1, 2, 3, 4], rand); }
    var a, b;
    do {
      a = STEPS[Math.floor(rand() * STEPS.length)];
      b = STEPS[Math.floor(rand() * STEPS.length)];
    } while (((a[0] * b[1] - a[1] * b[0]) % 5 + 5) % 5 === 0);
    var pa = perm(), pb = perm(), sa = Math.floor(rand() * 5), sb = Math.floor(rand() * 5);
    var out = [];
    for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++) {
      out.push(5 * pa[(a[0] * r + a[1] * c + sa) % 5] + pb[(b[0] * r + b[1] * c + sb) % 5] + 1);
    }
    return transform(out, 5, Math.floor(rand() * 8));
  }

  function gtPairs(n, solution) {
    var out = [];
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      var a = r * n + c;
      if (c < n - 1) { var b = a + 1; out.push(solution[a] > solution[b] ? [a, b] : [b, a]); }
      if (r < n - 1) { var d = a + n; out.push(solution[a] > solution[d] ? [a, d] : [d, a]); }
    }
    return out;
  }

  function clone(p) { return JSON.parse(JSON.stringify(p)); }

  var NODE_CAP = 60000; // search effort allowed when checking an answer is unique

  function puzzleFromClues(base, clues) {
    var p = { n: base.n, nums: base.nums, givens: {}, parity: {}, gt: [] };
    clues.forEach(function (cl) {
      if (cl.t === 'g') p.givens[cl.c] = cl.v;
      else if (cl.t === 'p') p.parity[cl.c] = cl.v;
      else p.gt.push(cl.v);
    });
    return p;
  }

  /*
   * Make a puzzle with one answer.
   * spec: { n, nums, clues: ['parity', 'gt'], extra: givens to add back, seed, hideTarget }
   * Starts from every allowed clue and takes them away at random while the
   * answer stays unique (givens are tried first, so few stones stay placed),
   * then puts `extra` givens back to make it gentler.
   */
  function makePuzzle(spec) {
    var rand = rng(spec.seed);
    var n = spec.n, nums = spec.nums.slice().sort(function (a, b) { return a - b; });
    var solution = randomSquare(n, nums, rand);
    var base = { n: n, nums: nums };
    var kinds = spec.clues || [];
    var givens = [], others = [];
    for (var c = 0; c < n * n; c++) givens.push({ t: 'g', c: c, v: solution[c] });
    if (kinds.indexOf('parity') >= 0) {
      for (c = 0; c < n * n; c++) others.push({ t: 'p', c: c, v: solution[c] % 2 ? 'odd' : 'even' });
    }
    if (kinds.indexOf('gt') >= 0) gtPairs(n, solution).forEach(function (pr) { others.push({ t: 'r', v: pr }); });
    shuffle(givens, rand); shuffle(others, rand);
    var clues = givens.concat(others);
    var removedGivens = [];
    var keep = spec.keep || 0, maxNodes = spec.maxNodes || NODE_CAP;
    var othersLeft = others.length;
    // First pass: givens. Second pass: the other clues, down to `keep` of them.
    for (var i = 0; i < clues.length; i++) {
      if (clues[i].t !== 'g' && othersLeft <= keep) continue;
      var trial = clues.slice(0, i).concat(clues.slice(i + 1));
      if (countSolutions(puzzleFromClues(base, trial), 2, maxNodes) === 1) {
        if (clues[i].t !== 'g') othersLeft--;
        if (clues[i].t === 'g') removedGivens.push(clues[i]);
        clues = trial; i--;
      }
    }
    // Keep a few clue marks off the board for small squares, so dots and ripples stay readable.
    var extra = Math.min(spec.extra || 0, removedGivens.length);
    for (i = 0; i < extra; i++) clues.push(removedGivens[i]);
    var p = puzzleFromClues(base, clues);
    p.solution = solution;
    if (spec.hideTarget) p.hideTarget = true;
    return p;
  }

  // ---------- chapters ----------

  var CHAPTERS = [
    { id: 'bank', name: 'The Flooded Bank', place: 'Where the turtle first rose' },
    { id: 'terraces', name: 'The Rice Terraces', place: 'Ripples show which stone is heavier' },
    { id: 'tea', name: 'The Tea Garden', place: 'Bigger shells, sixteen stones' },
    { id: 'lanterns', name: 'The Lantern Town', place: 'Yin and yang dots' },
    { id: 'temple', name: "The Turtle's Temple", place: 'Every clue, and hidden sums' },
    { id: 'bamboo', name: 'The Bamboo Grove', place: 'The upper river: five by five, sum 65', upper: true },
    { id: 'marsh', name: 'The Crane Marsh', place: 'Ripples on the big shells', upper: true },
    { id: 'pass', name: 'The Mountain Pass', place: 'Yin and yang on twenty-five stones', upper: true },
    { id: 'library', name: 'The Cloud Library', place: 'Strange stones and hidden sums', upper: true },
    { id: 'spring', name: "The River's Source", place: 'The last shells: every clue at once', upper: true }
  ];
  var VALLEY_CHAPTERS = 5; // the first part of the story: the flood in the valley

  /* The recipe for every shipped level. tools/build-levels.js turns these into js/levels.js. */
  function levelSpecs() {
    var specs = [];
    var one9 = range(1, 1, 9), one16 = range(1, 1, 16);
    var bank = [4, 3, 3, 2, 2, 1, 1, 0];
    bank.forEach(function (ex, i) { specs.push({ ch: 0, n: 3, nums: one9, extra: ex }); });
    var terraceSets = [one9, one9, range(2, 1, 9), range(1, 2, 9), range(0, 1, 9), range(10, 10, 9), range(3, 3, 9), range(5, 5, 9)];
    terraceSets.forEach(function (nums, i) { specs.push({ ch: 1, n: 3, nums: nums, clues: ['gt'], keep: i < 4 ? 1 : 2, extra: [2, 1, 1, 0, 0, 0, 0, 0][i], hideTarget: i >= 6 }); });
    [5, 4, 3, 3, 2, 1, 1, 0].forEach(function (ex) { specs.push({ ch: 2, n: 4, nums: one16, extra: ex }); });
    [3, 2, 2, 1, 1, 0, 0, 0].forEach(function (ex, i) { specs.push({ ch: 3, n: 4, nums: i < 6 ? one16 : range(2, 2, 16), clues: ['parity'], keep: i < 4 ? 8 : 5, extra: ex }); });
    var templeSets = [one16, one16, range(0, 1, 16), range(3, 1, 16), one16, range(5, 5, 16), one16, range(1, 2, 16)];
    templeSets.forEach(function (nums, i) {
      specs.push({ ch: 4, n: 4, nums: nums, clues: i % 2 ? ['gt', 'parity'] : ['gt'], keep: 4, extra: i < 3 ? 1 : 0, hideTarget: i >= 4 });
    });
    // Part two, the upper river: 5x5 shells of 25 stones.
    var one25 = range(1, 1, 25);
    [7, 6, 5, 4, 3, 2, 1, 0].forEach(function (ex) { specs.push({ ch: 5, n: 5, nums: one25, extra: ex }); });
    [4, 3, 3, 2, 2, 1, 1, 0].forEach(function (ex, i) { specs.push({ ch: 6, n: 5, nums: one25, clues: ['gt'], keep: i < 4 ? 6 : 4, extra: ex }); });
    [4, 3, 3, 2, 2, 1, 1, 0].forEach(function (ex, i) { specs.push({ ch: 7, n: 5, nums: i < 6 ? one25 : range(2, 2, 25), clues: ['parity'], keep: i < 4 ? 10 : 7, extra: ex }); });
    var librarySets = [range(0, 1, 25), range(2, 2, 25), range(1, 2, 25), range(3, 1, 25), range(0, 2, 25), range(4, 1, 25), range(2, 2, 25), range(1, 2, 25)];
    librarySets.forEach(function (nums, i) {
      specs.push({ ch: 8, n: 5, nums: nums, clues: ['gt'], keep: 4, extra: [3, 2, 2, 1, 1, 1, 0, 0][i], hideTarget: i >= 2 });
    });
    var springSets = [one25, one25, range(0, 1, 25), one25, range(2, 1, 25), one25, range(0, 1, 25), one25];
    springSets.forEach(function (nums, i) {
      specs.push({ ch: 9, n: 5, nums: nums, clues: i % 2 ? ['gt', 'parity'] : ['gt'], keep: 5, extra: i < 4 ? 2 : 1, hideTarget: i >= 4 });
    });
    specs.forEach(function (s, i) {
      var inCh = specs.filter(function (x, k) { return k < i && x.ch === s.ch; }).length;
      s.id = CHAPTERS[s.ch].id + '-' + (inCh + 1);
      s.seed = hashString('loshu:' + s.id);
    });
    return specs;
  }

  // ---------- playing a board ----------

  function newBoard(puzzle) {
    var N = puzzle.n * puzzle.n, cells = new Array(N).fill(null);
    for (var k in puzzle.givens || {}) cells[+k] = puzzle.givens[k];
    return { cells: cells, moves: 0, hints: 0, hinted: {}, history: [] };
  }

  function isGiven(puzzle, cell) { return puzzle.givens && puzzle.givens[cell] != null; }

  function trayOf(puzzle, board) {
    var left = puzzle.nums.slice().sort(function (a, b) { return a - b; });
    board.cells.forEach(function (v) {
      if (v == null) return;
      var i = left.indexOf(v); if (i >= 0) left.splice(i, 1);
    });
    return left;
  }

  /* Put stone v in cell. A stone already there goes back to the tray. */
  function place(puzzle, board, cell, v) {
    if (isGiven(puzzle, cell) || board.hinted[cell]) return false;
    if (trayOf(puzzle, board).indexOf(v) < 0) return false;
    board.history.push(board.cells.slice());
    board.cells[cell] = v;
    board.moves++;
    return true;
  }

  function lift(puzzle, board, cell) {
    if (isGiven(puzzle, cell) || board.hinted[cell] || board.cells[cell] == null) return null;
    board.history.push(board.cells.slice());
    var v = board.cells[cell];
    board.cells[cell] = null;
    return v;
  }

  /* Swap two placed stones (or move one into an empty cell). Counts as one move. */
  function swap(puzzle, board, a, b) {
    if (a === b) return false;
    if (isGiven(puzzle, a) || isGiven(puzzle, b) || board.hinted[a] || board.hinted[b]) return false;
    if (board.cells[a] == null) return false;
    board.history.push(board.cells.slice());
    var t = board.cells[a]; board.cells[a] = board.cells[b]; board.cells[b] = t;
    board.moves++;
    return true;
  }

  function undo(board) {
    if (!board.history.length) return false;
    board.cells = board.history.pop();
    return true;
  }

  function clearBoard(puzzle, board) {
    board.history.push(board.cells.slice());
    for (var i = 0; i < board.cells.length; i++) if (!isGiven(puzzle, i) && !board.hinted[i]) board.cells[i] = null;
  }

  /* A hint sets one stone right for good. Prefers a wrong stone, then an empty cell. */
  function hint(puzzle, board, rand) {
    var sol = puzzle.solution, wrong = [], empty = [];
    board.cells.forEach(function (v, i) {
      if (isGiven(puzzle, i) || board.hinted[i]) return;
      if (v == null) empty.push(i); else if (v !== sol[i]) wrong.push(i);
    });
    var pool = wrong.length ? wrong : empty;
    if (!pool.length) return -1;
    var cell = pool[Math.floor((rand || Math.random)() * pool.length)];
    board.history.push(board.cells.slice());
    var v = sol[cell];
    for (var i = 0; i < board.cells.length; i++) if (board.cells[i] === v && i !== cell) board.cells[i] = null;
    board.cells[cell] = v;
    board.hinted[cell] = true;
    board.hints++;
    board.history = []; // a hint can't be undone
    return cell;
  }

  /* Live sums for the board edges: { sum, full, ok } per line. */
  function lineStatus(puzzle, board) {
    var target = magicSum(puzzle);
    return lines(puzzle.n).map(function (l) {
      var s = 0, full = true;
      l.forEach(function (c) { if (board.cells[c] == null) full = false; else s += board.cells[c]; });
      return { sum: s, full: full, ok: full && s === target, over: s > target || (full && s !== target) };
    });
  }

  /* Which clue marks are broken right now (only when both cells are filled). */
  function brokenClues(puzzle, board) {
    var out = { parity: {}, gt: {} };
    for (var k in puzzle.parity || {}) {
      var v = board.cells[+k];
      if (v == null) continue;
      if ((puzzle.parity[k] === 'odd') !== (v % 2 !== 0)) out.parity[k] = true;
    }
    (puzzle.gt || []).forEach(function (p, i) {
      var a = board.cells[p[0]], b = board.cells[p[1]];
      if (a != null && b != null && !(a > b)) out.gt[i] = true;
    });
    return out;
  }

  /* Any magic square that also keeps every clue counts, but our puzzles have one answer. */
  function isSolved(puzzle, board) {
    if (board.cells.some(function (v) { return v == null; })) return false;
    if (!isMagic(board.cells, puzzle.n, magicSum(puzzle))) return false;
    var br = brokenClues(puzzle, board);
    return !Object.keys(br.parity).length && !Object.keys(br.gt).length;
  }

  function emptyCount(puzzle) { return puzzle.n * puzzle.n - Object.keys(puzzle.givens || {}).length; }

  /* 1 star for solving, 1 for no hints, 1 for few moves (each stone placed once, plus a little slack). */
  function starsFor(puzzle, board) {
    var s = 1;
    if (!board.hints) s++;
    if (board.moves <= parMoves(puzzle)) s++;
    return s;
  }
  function parMoves(puzzle) { return emptyCount(puzzle) + (puzzle.n === 3 ? 2 : puzzle.n === 4 ? 4 : 6); }

  // ---------- the village ----------

  var PLACES = [
    { id: 'dock', name: 'Ferry dock', icon: '🛶', lotus: 2, tea: 0, perHour: 2, text: 'A little dock where the ferryman ties up his boat.' },
    { id: 'willow', name: 'Weeping willow', icon: '🌿', lotus: 4, tea: 10, perHour: 1, text: 'Long green hair trailing in the water.' },
    { id: 'rice', name: 'Rice terraces', icon: '🌾', lotus: 7, tea: 20, perHour: 4, text: 'Steps of bright green paddies climb the hill.' },
    { id: 'wheel', name: 'Water wheel', icon: '⚙️', lotus: 10, tea: 30, perHour: 3, text: 'It creaks and turns all day, and never hurries.' },
    { id: 'teagarden', name: 'Tea garden', icon: '🍵', lotus: 14, tea: 40, perHour: 8, text: 'Rows of tea bushes and pickers in wide straw hats.' },
    { id: 'teahouse', name: 'Tea house', icon: '🏮', lotus: 19, tea: 60, perHour: 6, text: 'Warm lamps, steaming cups, a grandmother who tells the old stories.' },
    { id: 'bridge', name: 'Stone bridge', icon: '🌉', lotus: 25, tea: 80, perHour: 6, text: 'A round-backed bridge, so the villages can visit each other.' },
    { id: 'koi', name: 'Koi pond', icon: '🐟', lotus: 32, tea: 110, perHour: 7, text: 'Orange and white koi who think every visitor brings bread.' },
    { id: 'plum', name: 'Plum orchard', icon: '🌸', lotus: 40, tea: 140, perHour: 9, text: 'Pink blossoms in spring, sour plums in summer.' },
    { id: 'lanterns', name: 'Lantern path', icon: '🪔', lotus: 49, tea: 180, perHour: 9, text: 'Paper lanterns light the way home after dark.' },
    { id: 'pagoda', name: 'Pagoda', icon: '🛕', lotus: 59, tea: 230, perHour: 11, text: 'Nine stories tall, with a bell under every roof corner.' },
    { id: 'boats', name: 'Dragon boats', icon: '🐉', lotus: 70, tea: 290, perHour: 12, text: 'Long boats with painted heads, and drummers who never tire.' },
    { id: 'market', name: 'Night market', icon: '🥟', lotus: 82, tea: 360, perHour: 14, text: 'Dumplings, kites and a man who sells crickets in tiny cages.' },
    { id: 'moongate', name: 'Moon gate', icon: '🌕', lotus: 95, tea: 440, perHour: 16, text: 'A perfect round doorway in the garden wall.' },
    { id: 'shrine', name: "Turtle's shrine", icon: '🐢', lotus: 110, tea: 520, perHour: 20, text: 'A quiet shrine where the nine numbers are carved in stone.' },
    { id: 'bamboo', name: 'Bamboo grove', icon: '🎋', lotus: 130, tea: 620, perHour: 22, text: 'Tall green stems that click together in the wind.' },
    { id: 'cranes', name: 'Crane marsh', icon: '🕊️', lotus: 155, tea: 740, perHour: 24, text: 'White cranes fly over the valley every evening.' },
    { id: 'kites', name: 'Kite hill', icon: '🪁', lotus: 180, tea: 880, perHour: 26, text: 'Children fly paper kites shaped like fish and dragons.' },
    { id: 'fishers', name: 'Cormorant fishers', icon: '🎣', lotus: 205, tea: 1040, perHour: 28, text: 'An old fisherman poles his raft along with two clever birds.' },
    { id: 'monastery', name: 'Mountain monastery', icon: '🏯', lotus: 235, tea: 1220, perHour: 32, text: 'High on the far peak, where the river begins as a spring.' }
  ];

  var BASE_TEA_PER_HOUR = 2;
  var OFFLINE_CAP_HOURS = 12;
  var BASKET_CAP_HOURS = 12;
  var HINT_TEA = 15;
  var TURTLE_GIFT_MS = 4 * 3600 * 1000;
  var MAX_TOKENS = 3;

  /* nowMs is optional everywhere below: without it, the last tick's time decides the streak perks. */
  function teaPerHour(state, nowMs) {
    var r = BASE_TEA_PER_HOUR;
    PLACES.forEach(function (p) { if (state.built[p.id]) r += p.perHour; });
    if (hasPerk(state, 'tea', nowMs)) r = Math.round(r * 1.25);
    return r;
  }

  function capHours(state, nowMs) { return hasPerk(state, 'basket', nowMs) ? 18 : BASKET_CAP_HOURS; }
  function basketCap(state, nowMs) { return Math.max(20, teaPerHour(state, nowMs) * capHours(state, nowMs)); }

  /* Fill the tea basket for the time that passed (capped). */
  function tick(state, nowMs) {
    var dt = Math.max(0, nowMs - (state.lastTick == null ? nowMs : state.lastTick));
    dt = Math.min(dt, Math.max(OFFLINE_CAP_HOURS, capHours(state, nowMs)) * 3600 * 1000);
    state.basket = Math.min(basketCap(state, nowMs), (state.basket || 0) + teaPerHour(state, nowMs) * dt / 3600000);
    state.lastTick = nowMs;
    return state;
  }

  function collect(state) {
    var got = Math.floor(state.basket);
    state.tea += got;
    state.basket -= got;
    return got;
  }

  function totalStars(state) {
    var s = 0; for (var k in state.stars) s += state.stars[k]; return s;
  }

  /* Lotus blossoms: one for every star, plus the daily shells. Spending them only unlocks places. */
  function lotusEarned(state) { return totalStars(state) + (state.dailyLotus || 0) + (state.bonusLotus || 0) + CHALLENGE_LOTUS * challengesDone(state); }
  function lotusSpent(state) {
    var s = 0; PLACES.forEach(function (p) { if (state.built[p.id]) s += p.lotus; }); return s;
  }

  /* Places need a total of lotus blossoms earned (not spent) and cost tea. */
  function canBuild(state, place) {
    return !state.built[place.id] && lotusEarned(state) >= place.lotus && state.tea >= place.tea;
  }
  function build(state, id) {
    var p = PLACES.filter(function (x) { return x.id === id; })[0];
    if (!p || !canBuild(state, p)) return false;
    state.tea -= p.tea;
    state.built[p.id] = true;
    return true;
  }

  /* How high the flood still is, from 1 (all flooded) to 0 (calm river). */
  function floodLevel(state, levelCount) {
    var done = 0; for (var k in state.stars) if (state.stars[k] > 0) done++;
    return Math.max(0, 1 - done / Math.max(1, levelCount || 40));
  }

  function recordSolve(state, levelId, stars, nowMs) {
    var before = state.stars[levelId] || 0;
    var gain = Math.max(0, stars - before);
    if (stars > before) state.stars[levelId] = stars;
    var tea = (5 + 3 * stars) * (hasPerk(state, 'gold', nowMs) ? 2 : 1);
    state.tea += tea;
    var bonus = before === 0 && hasPerk(state, 'lotus', nowMs) ? 1 : 0;
    state.bonusLotus = (state.bonusLotus || 0) + bonus;
    return { newStars: gain, tea: tea, first: before === 0, bonusLotus: bonus };
  }

  // ---------- turtle and daily shell ----------

  function maxTokens(state, nowMs) { return hasPerk(state, 'turtle', nowMs) ? MAX_TOKENS + 1 : MAX_TOKENS; }
  function giftMs(state, nowMs) { return hasPerk(state, 'turtle', nowMs) ? 3 * 3600 * 1000 : TURTLE_GIFT_MS; }
  function turtleReady(state, nowMs) {
    return state.hintTokens < maxTokens(state, nowMs) && nowMs - (state.lastTurtle || 0) >= giftMs(state, nowMs);
  }
  function petTurtle(state, nowMs) {
    if (!turtleReady(state, nowMs)) return false;
    state.hintTokens++;
    state.lastTurtle = nowMs;
    return true;
  }

  /* Pay for a hint: a turtle token first, then tea. */
  function payHint(state) {
    if (state.hintTokens > 0) { state.hintTokens--; return 'token'; }
    if (state.tea >= HINT_TEA) { state.tea -= HINT_TEA; return 'tea'; }
    return null;
  }

  function dayKey(date) {
    var d = date instanceof Date ? date : new Date(date);
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function daysBetween(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }

  var DAILY_KINDS = [
    { n: 3, nums: range(1, 1, 9), clues: ['gt'], label: 'a small shell with ripples' },
    { n: 4, nums: range(1, 1, 16), clues: [], extra: 1, label: 'a sixteen-stone shell' },
    { n: 4, nums: range(1, 1, 16), clues: ['parity'], keep: 6, extra: 0, label: 'a shell of yin and yang' },
    { n: 3, nums: range(2, 2, 9), clues: ['gt'], hideTarget: true, label: 'a small shell with a hidden sum' },
    { n: 4, nums: range(1, 1, 16), clues: ['gt'], keep: 3, extra: 1, label: 'a big shell with ripples' },
    { n: 4, nums: range(0, 1, 16), clues: ['gt', 'parity'], keep: 4, label: 'a shell of every clue' },
    { n: 4, nums: range(1, 1, 16), clues: ['parity', 'gt'], keep: 4, hideTarget: true, label: 'a temple shell with a hidden sum' }
  ];

  function dailySpec(key) {
    var seed = hashString('loshu-daily:' + key);
    var weekday = new Date(key + 'T12:00:00Z').getUTCDay(); // 0 Sunday
    var kind = DAILY_KINDS[(weekday + 6) % 7];
    return { id: 'daily-' + key, n: kind.n, nums: kind.nums, clues: kind.clues, keep: kind.keep || 0, extra: kind.extra || 0, hideTarget: kind.hideTarget, seed: seed, label: kind.label };
  }

  function dailyPuzzle(key) {
    var spec = dailySpec(key);
    var p = makePuzzle(spec);
    p.id = spec.id; p.label = spec.label;
    return p;
  }

  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  /* Solve today's shell: keeps the streak going if yesterday was solved too. */
  function recordDaily(state, key, stars) {
    if (state.daily[key]) return { already: true, lotus: 0, streak: state.streak };
    state.daily[key] = stars;
    var grace = graceOk(state.lastDaily, state.graceAt, key);
    if (grace) state.graceAt = key;
    if (state.lastDaily && daysBetween(state.lastDaily, key) === 1 || grace) state.streak++;
    else if (!state.lastDaily || daysBetween(state.lastDaily, key) !== 0) state.streak = 1;
    state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
    state.lastDaily = key;
    var lotus = 3 + Math.min(4, Math.floor(state.streak / 3)); // longer streaks bloom more
    state.dailyLotus = (state.dailyLotus || 0) + lotus;
    var tea = 20 + 5 * Math.min(10, state.streak);
    state.tea += tea;
    var hint = 0;
    if (state.streak >= perkDays('hint') && state.hintTokens < MAX_TOKENS + 2) { state.hintTokens++; hint = 1; }
    var perk = STREAK_PERKS.filter(function (p) { return p.days === state.streak; })[0] || null;
    return { already: false, lotus: lotus, tea: tea, streak: state.streak, grace: grace, hint: hint, newPerk: perk };
  }

  /* The streak counts as alive if the last daily shell was today or yesterday. */
  function liveStreak(state, todayKey) {
    if (!state.lastDaily) return 0;
    var d = daysBetween(state.lastDaily, todayKey);
    return d <= 1 || graceOk(state.lastDaily, state.graceAt, todayKey) ? state.streak : 0;
  }

  // ---------- streak perks: a live daily streak makes the valley kinder ----------

  var STREAK_PERKS = [
    { days: 2, id: 'tea', icon: '🍵', name: 'Busy pickers', text: 'Tea pickers work 25% faster.' },
    { days: 3, id: 'hint', icon: '✦', name: 'Morning hint', text: 'Every finished race gives a free hint.' },
    { days: 5, id: 'turtle', icon: '🐢', name: 'Friendly turtle', text: 'A turtle gift every 3 hours, and room for 4 hints.' },
    { days: 7, id: 'basket', icon: '🧺', name: 'Big basket', text: 'The basket holds 18 hours of tea, not 12.' },
    { days: 14, id: 'lotus', icon: '🪷', name: 'Double bloom', text: '+1 lotus for every new shell you solve.' },
    { days: 30, id: 'gold', icon: '✨', name: 'Golden shells', text: 'Every shell pays double tea.' }
  ];
  function perkDays(id) { return STREAK_PERKS.filter(function (p) { return p.id === id; })[0].days; }

  function streakAt(state, nowMs) {
    var t = nowMs != null ? nowMs : state.lastTick;
    if (t == null) return 0;
    return liveStreak(state, dayKey(new Date(t)));
  }
  function hasPerk(state, id, nowMs) { return streakAt(state, nowMs) >= perkDays(id); }
  function activePerks(state, nowMs) {
    var s = streakAt(state, nowMs);
    return STREAK_PERKS.filter(function (p) { return s >= p.days; });
  }
  function nextPerk(state, nowMs) {
    var s = streakAt(state, nowMs);
    return STREAK_PERKS.filter(function (p) { return s < p.days; })[0] || null;
  }

  function addDays(key, n) {
    var p = key.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }

  /* The streak saver (grace day): ready, or the day it is ready again. */
  function saverReadyOn(state) {
    if (!state.graceAt) return null;
    var back = addDays(state.graceAt, 7);
    return back;
  }

  /* The last seven days for the streak strip: 'done', 'saved' (the saver covered it), 'today', 'missed'. */
  function streakWeek(state, todayKey) {
    var out = [];
    for (var i = 6; i >= 0; i--) {
      var k = addDays(todayKey, -i), st;
      if (state.daily[k]) st = 'done';
      else if (state.graceAt && addDays(state.graceAt, -1) === k) st = 'saved';
      else if (i === 0) st = 'today';
      else st = 'missed';
      out.push({ key: k, state: st });
    }
    return out;
  }


  // ---------- daily race: five shells, the same for everybody ----------

  var RACE_KINDS = [
    { n: 3, nums: range(1, 1, 9), clues: [], extra: 0 },
    { n: 3, nums: range(1, 1, 9), clues: ['gt'], keep: 1 },
    { n: 4, nums: range(1, 1, 16), clues: [], extra: 2 },
    { n: 4, nums: range(1, 1, 16), clues: ['parity'], keep: 6, extra: 1 },
    { n: 4, nums: range(1, 1, 16), clues: ['gt', 'parity'], keep: 4, extra: 1 }
  ];
  var RACE_SIZE = RACE_KINDS.length;
  var RACE_HINT_MS = 30000; // every hint adds 30 seconds to the race time

  function raceSpec(key, i) {
    var k = RACE_KINDS[i];
    return { id: 'race-' + key + '-' + (i + 1), n: k.n, nums: k.nums, clues: k.clues, keep: k.keep || 0, extra: k.extra || 0,
      seed: hashString('loshu-race:' + key + ':' + i) };
  }
  function racePuzzle(key, i) {
    var spec = raceSpec(key, i), p = makePuzzle(spec);
    p.id = spec.id;
    return p;
  }

  /* Race time with hint penalties, the number the leaderboard sorts by. */
  function raceTotal(e) { return (e.ms || 0) + (e.hints || 0) * RACE_HINT_MS; }

  function sortBoard(list) {
    return list.slice().sort(function (a, b) { return raceTotal(a) - raceTotal(b) || String(a.at || '').localeCompare(String(b.at || '')); });
  }

  /* Merge two boards, one row per name (the faster run wins). */
  function mergeBoard(a, b) {
    var by = {};
    (a || []).concat(b || []).forEach(function (e) {
      if (!e || !e.name) return;
      var k = e.name.toLowerCase(), old = by[k];
      if (!old || raceTotal(e) < raceTotal(old)) by[k] = e;
    });
    return sortBoard(Object.keys(by).map(function (k) { return by[k]; }));
  }

  function cleanName(s) {
    return String(s || '').replace(/[<>&"'`~|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  }

  function formatTime(ms) {
    var t = Math.max(0, Math.round(ms / 1000)), m = Math.floor(t / 60), sec = t % 60;
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  }

  /* Start or continue today's race. Only time with a race shell open counts. */
  function raceRun(state, key) {
    if (!state.race) state.race = {};
    if (!state.race[key]) state.race[key] = { shell: 0, ms: 0, hints: 0, done: false };
    return state.race[key];
  }

  /* One race shell solved. Returns the finished run after the last one. */
  function raceSolved(state, key, ms, hints) {
    var run = raceRun(state, key);
    if (run.done) return { finished: true, run: run, already: true };
    run.ms += ms; run.hints += hints;
    run.shell++;
    if (run.shell < RACE_SIZE) return { finished: false, run: run };
    run.done = true;
    var daily = recordDaily(state, key, run.hints ? 2 : 3);
    return { finished: true, run: run, daily: daily };
  }

  // ---------- story challenges: one per chapter ----------

  /*
   * Every chapter ends with a challenge shell with a twist rule, told as a
   * small story. Beating it opens the next chapter.
   * rule: { timeSec, movesPar (moves at most the par), noHints }
   */
  var CHALLENGES = [
    { ch: 0, id: 'challenge-bank', rule: { timeSec: 120 }, spec: { n: 3, nums: range(1, 1, 9), extra: 0 } },
    { ch: 1, id: 'challenge-terraces', rule: { movesPar: true }, spec: { n: 3, nums: range(2, 2, 9), clues: ['gt'], keep: 2 } },
    { ch: 2, id: 'challenge-tea', rule: { timeSec: 300 }, spec: { n: 4, nums: range(1, 1, 16), extra: 2 } },
    { ch: 3, id: 'challenge-lanterns', rule: { noHints: true, movesPar: true }, spec: { n: 4, nums: range(1, 1, 16), clues: ['parity'], keep: 6, extra: 1 } },
    { ch: 4, id: 'challenge-temple', rule: { noHints: true, timeSec: 600 }, spec: { n: 4, nums: range(1, 1, 16), clues: ['gt', 'parity'], keep: 4, extra: 1, hideTarget: true } },
    { ch: 5, id: 'challenge-bamboo', rule: { timeSec: 480 }, spec: { n: 5, nums: range(1, 1, 25), extra: 3 } },
    { ch: 6, id: 'challenge-marsh', rule: { movesPar: true }, spec: { n: 5, nums: range(1, 1, 25), clues: ['gt'], keep: 5, extra: 2 } },
    { ch: 7, id: 'challenge-pass', rule: { noHints: true, timeSec: 720 }, spec: { n: 5, nums: range(1, 1, 25), clues: ['parity'], keep: 8, extra: 2 } },
    { ch: 8, id: 'challenge-library', rule: { noHints: true, movesPar: true }, spec: { n: 5, nums: range(2, 2, 25), clues: ['gt'], keep: 5, extra: 2, hideTarget: true } },
    { ch: 9, id: 'challenge-spring', rule: { noHints: true, timeSec: 900 }, spec: { n: 5, nums: range(1, 1, 25), clues: ['gt', 'parity'], keep: 5, extra: 2, hideTarget: true } }
  ];
  var CHALLENGE_LOTUS = 5;

  function challengePuzzle(i) {
    var c = CHALLENGES[i], spec = Object.assign({ seed: hashString('loshu:' + c.id) }, c.spec);
    var p = makePuzzle(spec);
    p.id = c.id; p.ch = c.ch;
    return p;
  }

  /* Has the challenge rule already been broken? Returns the reason or ''. */
  function challengeBroken(i, puzzle, board, elapsedMs) {
    var r = CHALLENGES[i].rule;
    if (r.timeSec && elapsedMs > r.timeSec * 1000) return 'time';
    if (r.movesPar && board.moves > parMoves(puzzle)) return 'moves';
    if (r.noHints && board.hints > 0) return 'hints';
    return '';
  }

  function recordChallenge(state, i) {
    if (!state.challenges) state.challenges = {};
    var first = !state.challenges[CHALLENGES[i].id];
    state.challenges[CHALLENGES[i].id] = true;
    var tea = first ? 40 + 20 * i : 10;
    state.tea += tea;
    return { first: first, tea: tea, lotus: first ? CHALLENGE_LOTUS : 0 };
  }
  function challengesDone(state) {
    var n = 0; CHALLENGES.forEach(function (c) { if (state.challenges && state.challenges[c.id]) n++; }); return n;
  }

  // ---------- save state ----------

  function newState(nowMs) {
    return {
      v: 1,
      stars: {},
      tea: 0,
      basket: 0,
      lastTick: nowMs || 0,
      built: {},
      hintTokens: 1,
      lastTurtle: 0,
      daily: {},
      dailyLotus: 0,
      streak: 0,
      bestStreak: 0,
      lastDaily: null,
      graceAt: null,
      bonusLotus: 0,
      race: {},
      challenges: {},
      name: '',
      boards: {},
      seenIntro: false,
      seenChapters: {},
      lastSeen: null,
      settings: { sound: true, music: true, dots: false }
    };
  }

  function loadState(text, nowMs) {
    var s = newState(nowMs);
    if (!text) return s;
    try {
      var d = JSON.parse(text);
      for (var k in s) if (d[k] !== undefined) s[k] = d[k];
      s.settings = Object.assign(newState().settings, d.settings || {});
    } catch (e) { /* start fresh */ }
    return s;
  }

  var api = {
    rng: rng, hashString: hashString, shuffle: shuffle, range: range,
    lines: lines, magicSum: magicSum, isMagic: isMagic,
    solve: solve, countSolutions: countSolutions, transform: transform,
    randomSquare: randomSquare, makePuzzle: makePuzzle, gtPairs: gtPairs,
    CHAPTERS: CHAPTERS, VALLEY_CHAPTERS: VALLEY_CHAPTERS, levelSpecs: levelSpecs, square5: square5,
    newBoard: newBoard, isGiven: isGiven, trayOf: trayOf, place: place, lift: lift, swap: swap,
    undo: undo, clearBoard: clearBoard, hint: hint, lineStatus: lineStatus, brokenClues: brokenClues,
    isSolved: isSolved, starsFor: starsFor, parMoves: parMoves, emptyCount: emptyCount,
    PLACES: PLACES, HINT_TEA: HINT_TEA, TURTLE_GIFT_MS: TURTLE_GIFT_MS, MAX_TOKENS: MAX_TOKENS,
    OFFLINE_CAP_HOURS: OFFLINE_CAP_HOURS, maxTokens: maxTokens, giftMs: giftMs, capHours: capHours,
    STREAK_PERKS: STREAK_PERKS, hasPerk: hasPerk, activePerks: activePerks, nextPerk: nextPerk, streakAt: streakAt,
    streakWeek: streakWeek, saverReadyOn: saverReadyOn, addDays: addDays,
    teaPerHour: teaPerHour, basketCap: basketCap, tick: tick, collect: collect,
    totalStars: totalStars, lotusEarned: lotusEarned, lotusSpent: lotusSpent,
    canBuild: canBuild, build: build, floodLevel: floodLevel, recordSolve: recordSolve,
    turtleReady: turtleReady, petTurtle: petTurtle, payHint: payHint,
    dayKey: dayKey, daysBetween: daysBetween, graceOk: graceOk, dailySpec: dailySpec, dailyPuzzle: dailyPuzzle,
    recordDaily: recordDaily, liveStreak: liveStreak,
    RACE_SIZE: RACE_SIZE, RACE_HINT_MS: RACE_HINT_MS, raceSpec: raceSpec, racePuzzle: racePuzzle, raceTotal: raceTotal,
    sortBoard: sortBoard, mergeBoard: mergeBoard, cleanName: cleanName, formatTime: formatTime, raceRun: raceRun, raceSolved: raceSolved,
    CHALLENGES: CHALLENGES, CHALLENGE_LOTUS: CHALLENGE_LOTUS, challengePuzzle: challengePuzzle, challengeBroken: challengeBroken,
    recordChallenge: recordChallenge, challengesDone: challengesDone,
    newState: newState, loadState: loadState
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LoShuRules = api;
})(this);
