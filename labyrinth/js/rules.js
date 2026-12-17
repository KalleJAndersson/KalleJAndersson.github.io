/*
 * The Labyrinth of Daedalus: puzzle rules, level generator, solver and the
 * cozy island economy.
 *
 * A room is a grid of carved stone tiles. Each tile has corridor openings on
 * some of its four sides. One or two cells are empty. Tap a tile that has an
 * empty cell somewhere along its row or column (with only movable tiles in
 * between) and the whole line slides one step into the gap.
 *
 * Ariadne waits at the entrance with her thread. The room is solved when a
 * chain of matching corridors runs from the entrance to the heart gate, where
 * Asterion waits. Lamplight runs along every corridor joined to the entrance,
 * so lamp niches on joined cells are lit.
 *
 * No DOM code here, so the same rules run in the browser, in a desktop
 * wrapper (Electron / NW.js for Steam) and in Node for tests and level tools.
 */
(function (root) {
  'use strict';

  var N = 0, E = 1, S = 2, W = 3;
  var DX = [0, 1, 0, -1];
  var DY = [-1, 0, 1, 0];
  var SIDE_NAMES = ['N', 'E', 'S', 'W'];
  var FIXED = 16, CAKE = 32;
  var GAP = '.';
  // One character per cell: 64 symbols cover openings (0-15) + fixed + cake.
  var ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';

  function opp(side) { return (side + 2) % 4; }

  // ---------- cells ----------

  function code(open, fixed, cake) { return ALPHA[open | (fixed ? FIXED : 0) | (cake ? CAKE : 0)]; }
  function val(ch) { return ch === GAP ? -1 : ALPHA.indexOf(ch); }
  function openings(ch) { var v = val(ch); return v < 0 ? 0 : v & 15; }
  function isFixed(ch) { var v = val(ch); return v >= 0 && (v & FIXED) !== 0; }
  function isCake(ch) { var v = val(ch); return v >= 0 && (v & CAKE) !== 0; }
  function isGap(ch) { return ch === GAP; }
  function opens(ch, side) { return (openings(ch) & (1 << side)) !== 0; }

  /* Readable token -> cell char. Tokens: '.' gap, hex digit of openings
   * (N=1 E=2 S=4 W=8), then '#' for a bolted tile, '*' for the honey cake. */
  function parseToken(t) {
    if (t === '.') return GAP;
    return code(parseInt(t[0], 16), t.indexOf('#') > 0, t.indexOf('*') > 0);
  }
  function tokenOf(ch) {
    if (ch === GAP) return '.';
    return openings(ch).toString(16) + (isFixed(ch) ? '#' : '') + (isCake(ch) ? '*' : '');
  }
  function parseBoard(text) { return text.trim().split(/\s+/).map(parseToken).join(''); }
  function boardText(cells, w) {
    var rows = [];
    for (var i = 0; i < cells.length; i += w) {
      rows.push(cells.slice(i, i + w).split('').map(tokenOf).join(' '));
    }
    return rows.join(' / ').replace(/ \/ /g, '  ');
  }

  // ---------- rooms ----------

  /* A room: { w, h, cells (string), entrance: [x, y, side], heart: [x, y, side],
   * lamps: [[x, y]], needCake }. */
  function hasCake(cells) { for (var i = 0; i < cells.length; i++) if (isCake(cells[i])) return true; return false; }

  /* All cells joined to the entrance by matching corridors. Returns
   * { reached: Int8Array (1 = lit), parent: Int16Array, heart: bool, cake: bool, lamps: n lit } */
  function flow(room, cells) {
    cells = cells || room.cells;
    var w = room.w, h = room.h, n = w * h;
    var reached = new Int8Array(n), parent = new Int16Array(n).fill(-1);
    var ex = room.entrance[0], ey = room.entrance[1], es = room.entrance[2];
    var start = ey * w + ex;
    var out = { reached: reached, parent: parent, heart: false, cake: false, lamps: 0, start: start };
    if (!opens(cells[start], es)) return out;
    var queue = [start]; reached[start] = 1;
    for (var q = 0; q < queue.length; q++) {
      var i = queue[q], x = i % w, y = (i / w) | 0, c = cells[i];
      for (var s = 0; s < 4; s++) {
        if (!opens(c, s)) continue;
        var nx = x + DX[s], ny = y + DY[s];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        var j = ny * w + nx;
        if (reached[j] || !opens(cells[j], opp(s))) continue;
        reached[j] = 1; parent[j] = i; queue.push(j);
      }
    }
    var hi = room.heart[1] * w + room.heart[0];
    out.heart = reached[hi] === 1 && opens(cells[hi], room.heart[2]);
    for (var k = 0; k < n; k++) if (reached[k] && isCake(cells[k])) out.cake = true;
    room.lamps.forEach(function (l) { if (reached[l[1] * w + l[0]]) out.lamps++; });
    return out;
  }

  function isSolved(room, cells, f) {
    f = f || flow(room, cells);
    return f.heart && (!room.needCake || f.cake);
  }
  function allLamps(room, cells, f) {
    f = f || flow(room, cells);
    return isSolved(room, cells, f) && f.lamps === room.lamps.length;
  }

  /* The thread: the shortest corridor route from the entrance to the heart
   * (through the honey cake when the room has one). List of cell indices. */
  function thread(room, cells) {
    cells = cells || room.cells;
    var f = flow(room, cells);
    if (!f.heart) return null;
    var hi = room.heart[1] * room.w + room.heart[0];
    if (!room.needCake) return walkBack(f.parent, hi);
    var ci = -1;
    for (var i = 0; i < cells.length; i++) if (isCake(cells[i])) ci = i;
    if (ci < 0 || !f.reached[ci]) return null;
    var toCake = walkBack(f.parent, ci);
    var fromCake = pathBetween(room, cells, ci, hi);
    return fromCake ? toCake.concat(fromCake.slice(1)) : null;
  }
  function walkBack(parent, i) {
    var path = [];
    while (i >= 0) { path.push(i); i = parent[i]; }
    return path.reverse();
  }
  function pathBetween(room, cells, a, b) {
    var w = room.w, h = room.h, parent = new Int16Array(w * h).fill(-2);
    var queue = [a]; parent[a] = -1;
    for (var q = 0; q < queue.length; q++) {
      var i = queue[q]; if (i === b) return walkBack(parent, b);
      var x = i % w, y = (i / w) | 0;
      for (var s = 0; s < 4; s++) {
        if (!opens(cells[i], s)) continue;
        var nx = x + DX[s], ny = y + DY[s];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        var j = ny * w + nx;
        if (parent[j] !== -2 || !opens(cells[j], opp(s))) continue;
        parent[j] = i; queue.push(j);
      }
    }
    return null;
  }

  // ---------- moves ----------

  /* A move is cell * 4 + dir: the tile at `cell` slides one step towards
   * `dir`, pushing the movable tiles in front of it into the gap. */
  function moveOf(cell, dir) { return cell * 4 + dir; }

  /* How far the gap is when sliding the tile at i towards dir, or 0. */
  function slideDistance(room, cells, i, dir) {
    if (isGap(cells[i]) || isFixed(cells[i])) return 0;
    var w = room.w, h = room.h, x = i % w, y = (i / w) | 0, d = 0;
    for (;;) {
      x += DX[dir]; y += DY[dir]; d++;
      if (x < 0 || y < 0 || x >= w || y >= h) return 0;
      var c = cells[y * w + x];
      if (isGap(c)) return d;
      if (isFixed(c)) return 0;
    }
  }

  function canMove(room, cells, move) { return slideDistance(room, cells, move >> 2, move & 3) > 0; }

  function applyMove(room, cells, move) {
    var i = move >> 2, dir = move & 3, d = slideDistance(room, cells, i, dir);
    if (!d) return null;
    var arr = cells.split(''), step = DY[dir] * room.w + DX[dir];
    var g = i + step * d;
    for (var k = d; k > 0; k--) { arr[g] = arr[g - step]; g -= step; }
    arr[i] = GAP;
    return arr.join('');
  }

  /* A tap: the direction with the nearest gap, or -1. */
  function tapDir(room, cells, i) {
    var best = -1, bestD = 99;
    for (var dir = 0; dir < 4; dir++) {
      var d = slideDistance(room, cells, i, dir);
      if (d && d < bestD) { best = dir; bestD = d; }
    }
    return best;
  }

  function legalMoves(room, cells) {
    var out = [], w = room.w, h = room.h;
    for (var g = 0; g < cells.length; g++) {
      if (!isGap(cells[g])) continue;
      var gx = g % w, gy = (g / w) | 0;
      for (var dir = 0; dir < 4; dir++) {
        // tiles that slide towards dir into this gap sit on the opposite side
        var back = opp(dir), x = gx, y = gy;
        for (;;) {
          x += DX[back]; y += DY[back];
          if (x < 0 || y < 0 || x >= w || y >= h) break;
          var c = cells[y * w + x];
          if (isGap(c) || isFixed(c)) break;
          out.push(moveOf(y * w + x, dir));
        }
      }
    }
    return out;
  }

  /* Breadth-first search for the fewest moves to a solved room (all lamps lit
   * too with needLamps). Returns { moves: [...], explored } or null. */
  function solve(room, cells, opts) {
    opts = opts || {};
    var cap = opts.cap || 2e6;
    var goal = opts.needLamps ? allLamps : isSolved;
    cells = cells || room.cells;
    if (goal(room, cells)) return { moves: [], explored: 1 };
    var seen = new Map(); seen.set(cells, null);
    var frontier = [cells];
    while (frontier.length) {
      var next = [];
      for (var f = 0; f < frontier.length; f++) {
        var cur = frontier[f], moves = legalMoves(room, cur);
        for (var m = 0; m < moves.length; m++) {
          var nb = applyMove(room, cur, moves[m]);
          if (seen.has(nb)) continue;
          seen.set(nb, [cur, moves[m]]);
          if (goal(room, nb)) {
            var path = [], k = nb;
            while (seen.get(k)) { path.push(seen.get(k)[1]); k = seen.get(k)[0]; }
            return { moves: path.reverse(), explored: seen.size };
          }
          next.push(nb);
          if (seen.size > cap) return null;
        }
      }
      frontier = next;
    }
    return null;
  }

  // ---------- generator ----------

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
  function pick(r, list) { return list[Math.floor(r() * list.length)]; }
  function shuffle(r, list) {
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
    return list;
  }

  // Filler stones: mostly straights and bends, some forks, rare dead ends.
  var FILLER = [10, 10, 10, 5, 5, 3, 6, 12, 9, 3, 6, 12, 9, 7, 11, 13, 14, 1, 2, 4, 8, 15];

  /* Generate a room. p: { w, h, gaps, fixed, lamps, cake, scramble, minPath, seed }
   * Returns a room plus `solved` (the layout it was scrambled from) and
   * `scrambleMoves` (undoing them in reverse solves it). */
  function generate(p) {
    var r = rng(p.seed);
    for (var attempt = 0; attempt < 500; attempt++) {
      var room = tryGenerate(p, r);
      if (room) return room;
    }
    throw new Error('could not generate a room for seed ' + p.seed);
  }

  function tryGenerate(p, r) {
    var w = p.w, h = p.h;
    var layouts = [
      { entrance: [Math.floor(r() * w), h - 1, S], heart: [Math.floor(r() * w), 0, N] },
      { entrance: [0, h - 1 - Math.floor(r() * Math.ceil(h / 2)), W], heart: [w - 1, Math.floor(r() * Math.ceil(h / 2)), E] },
      { entrance: [w - 1, h - 1 - Math.floor(r() * Math.ceil(h / 2)), E], heart: [Math.floor(r() * w), 0, N] },
      { entrance: [Math.floor(r() * w), h - 1, S], heart: [0, Math.floor(r() * Math.ceil(h / 2)), W] }
    ];
    var lay = r() < 0.55 ? layouts[0] : pick(r, layouts);
    var start = lay.entrance[1] * w + lay.entrance[0];
    var end = lay.heart[1] * w + lay.heart[0];
    var path = randomPath(r, w, h, start, end, p.minPath || 0, w * h - p.gaps);
    if (!path) return null;

    var open = new Array(w * h).fill(-1);
    path.forEach(function (c, k) {
      var o = 0;
      var prevSide = k === 0 ? lay.entrance[2] : sideTo(w, c, path[k - 1]);
      var nextSide = k === path.length - 1 ? lay.heart[2] : sideTo(w, c, path[k + 1]);
      o |= 1 << prevSide; o |= 1 << nextSide;
      open[c] = o;
    });
    var off = [];
    for (var i = 0; i < w * h; i++) if (open[i] < 0) off.push(i);
    if (off.length < p.gaps) return null;
    shuffle(r, off);
    var gapCells = off.slice(0, p.gaps);
    off.slice(p.gaps).forEach(function (c) { open[c] = pick(r, FILLER); });

    var fixed = {};
    var pathInner = path.slice(1, -1);
    var fixedPool = shuffle(r, pathInner.slice()).slice(0, Math.ceil((p.fixed || 0) / 2))
      .concat(shuffle(r, off.slice(p.gaps)).slice(0, Math.floor((p.fixed || 0) / 2)));
    fixedPool.forEach(function (c) { fixed[c] = true; });
    var cakeCell = -1;
    if (p.cake) {
      var cakePool = pathInner.filter(function (c) { return !fixed[c]; });
      if (!cakePool.length) return null;
      cakeCell = pick(r, cakePool.slice(Math.floor(cakePool.length / 3)));
    }
    var lampPool = shuffle(r, path.filter(function (c) { return c !== start || path.length < 4; }));
    var lamps = lampPool.slice(0, p.lamps || 0).map(function (c) { return [c % w, (c / w) | 0]; });

    var cells = '';
    for (i = 0; i < w * h; i++) {
      cells += gapCells.indexOf(i) >= 0 ? GAP : code(open[i], !!fixed[i], i === cakeCell);
    }
    var room = { w: w, h: h, cells: cells, entrance: lay.entrance, heart: lay.heart, lamps: lamps, needCake: p.cake ? true : false };
    if (!allLamps(room, cells)) return null;
    // Fixed tiles must not cut every gap off from the movable tiles.
    if (legalMoves(room, cells).length === 0) return null;

    var solved = cells, cur = cells, scramble = [], lastUndo = -1;
    var target = p.scramble || 10;
    for (var step = 0, guard = 0; step < target && guard < target * 30; guard++) {
      var moves = legalMoves(room, cur).filter(function (m) { return m !== lastUndo; });
      if (!moves.length) break;
      var mv = pick(r, moves);
      var nb = applyMove(room, cur, mv);
      // the move that undoes mv: the tile now next to where it started slides back
      lastUndo = undoOf(room, cur, mv);
      cur = nb; scramble.push(mv); step++;
    }
    if (isSolved(room, cur)) return null;
    room.cells = cur;
    room.solved = solved;
    room.scrambleMoves = scramble;
    return room;
  }

  /* The move that undoes `move` made on `cells`. */
  function undoOf(room, cells, move) {
    var i = move >> 2, dir = move & 3, d = slideDistance(room, cells, i, dir);
    var step = DY[dir] * room.w + DX[dir];
    return moveOf(i + step * d, opp(dir)); // the far tile (now next to the old gap... ) slides back
  }

  /* Undo list for a scramble made from solvedCells: reverse order, each
   * move reversed. Played from the scrambled room it solves it. */
  function unscramble(room, solvedCells, scramble) {
    var states = [solvedCells], cur = solvedCells;
    for (var k = 0; k < scramble.length; k++) { cur = applyMove(room, cur, scramble[k]); states.push(cur); }
    var out = [];
    for (k = scramble.length - 1; k >= 0; k--) out.push(undoOf(room, states[k], scramble[k]));
    return out;
  }

  function sideTo(w, a, b) {
    var ax = a % w, ay = (a / w) | 0, bx = b % w, by = (b / w) | 0;
    if (bx === ax && by === ay - 1) return N;
    if (bx === ax + 1) return E;
    if (by === ay + 1) return S;
    return W;
  }

  function randomPath(r, w, h, start, end, minLen, maxLen) {
    for (var tries = 0; tries < 60; tries++) {
      var path = [start], used = {}; used[start] = true;
      var ok = walk(start);
      if (ok && path.length >= minLen && path.length <= maxLen) return path;
    }
    return null;
    function walk(c) {
      if (c === end) return path.length >= minLen;
      if (path.length > maxLen) return false;
      var x = c % w, y = (c / w) | 0, dirs = shuffle(r, [0, 1, 2, 3]);
      for (var k = 0; k < 4; k++) {
        var nx = x + DX[dirs[k]], ny = y + DY[dirs[k]];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        var j = ny * w + nx;
        if (used[j]) continue;
        used[j] = true; path.push(j);
        if (walk(j)) return true;
        path.pop(); used[j] = false;
        if (path.length > 2 && r() < 0.15) return false; // give up on twisty dead branches
      }
      return false;
    }
  }

  // ---------- stars ----------

  /* Stars for a finished room: reach the heart, light every lamp, and do
   * both within par. golden = all lamps in Daedalus' own count (lampOpt). */
  function starsFor(level, moves, lampsLit) {
    var s = 1;
    if (lampsLit) s++;
    if (lampsLit && moves <= level.par) s++;
    return { stars: s, golden: lampsLit && moves <= level.lampOpt };
  }

  function parFor(lampOpt) { return lampOpt + Math.max(1, Math.ceil(lampOpt * 0.3)); }

  // ---------- daily and night rooms ----------

  function daySeed(dateStr) {
    var h = 2166136261;
    for (var i = 0; i < dateStr.length; i++) { h ^= dateStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  var DAILY_PARAMS = { w: 4, h: 5, gaps: 1, fixed: 2, lamps: 2, scramble: 14, minPath: 6, minMoves: 6 };

  function nightParams(n) {
    var sizes = [[4, 4, 1], [4, 5, 1], [4, 5, 1], [5, 5, 2], [4, 5, 2]];
    var s = sizes[n % sizes.length];
    return { w: s[0], h: s[1], gaps: s[2], fixed: 1 + (n % 3), lamps: 2 + (n % 2), cake: n % 4 === 3,
      scramble: 10 + Math.min(10, n), minPath: s[0] + 2, minMoves: 6 + Math.min(4, Math.floor(n / 3)) };
  }

  /* A generated room with its par. The solver gives the true fewest moves
   * when it can within `cap` states; otherwise the scramble length stands in. */
  function generatedLevel(params, id, name, cap) {
    var room, lamp, lampOpt;
    // Retry nearby seeds until the room takes some thought.
    for (var k = 0; k < 40; k++) {
      room = generate(Object.assign({}, params, { seed: (params.seed + k * 7919) >>> 0 }));
      lamp = solve(room, room.cells, { needLamps: true, cap: cap || 150000 });
      lampOpt = lamp ? lamp.moves.length : room.scrambleMoves.length;
      if (lampOpt >= (params.minMoves || 1)) break;
    }
    return {
      id: id, name: name, w: room.w, h: room.h, cells: room.cells, entrance: room.entrance, heart: room.heart,
      lamps: room.lamps, needCake: room.needCake, lampOpt: lampOpt, par: parFor(lampOpt),
      solution: lamp ? lamp.moves : unscramble(room, room.solved, room.scrambleMoves)
    };
  }

  function dailyLevel(dateStr) {
    var p = Object.assign({ seed: daySeed('daedalus-' + dateStr) }, DAILY_PARAMS);
    return generatedLevel(p, 'daily-' + dateStr, 'Room of the day');
  }

  function nightLevel(n) {
    var p = Object.assign({ seed: daySeed('night-' + n) }, nightParams(n));
    return generatedLevel(p, 'night-' + n, 'Night room ' + (n + 1));
  }

  /* Turn a stored level (readable tokens) into a playable room object. */
  function loadLevel(def) {
    var cells = def.cells || parseBoard(def.start);
    return {
      id: def.id, name: def.name, ch: def.ch, w: def.w, h: def.h, cells: cells,
      entrance: def.entrance, heart: def.heart, lamps: def.lamps || [], needCake: hasCake(cells),
      opt: def.opt, lampOpt: def.lampOpt, par: def.par, solution: def.solution || [], note: def.note
    };
  }

  // ======================================================================
  // The island: olives, buildings, thread spools, the owl, the daily streak
  // ======================================================================

  var SAVE_VERSION = 1;
  var OFFLINE_CAP_HOURS = 12;
  var SPOOL_HOURS = 4, SPOOL_HOURS_LOOM = 2, SPOOL_CAP = 5, SPOOL_CAP_LOOM = 8;
  var STAR_OLIVES = 15, GOLDEN_OLIVES = 25;
  var TREE_BASE = 30, TREE_GROWTH = 1.32, TREE_MAX = 12, TREE_RATE = 6; // olives per hour each
  var HINT_PRICE = 40;

  var BUILDINGS = [
    { id: 'well',     name: 'Village well',        icon: '🪣', cost: 40,   text: 'Cool water for the saplings. Olive trees grow 25% more.', grove: 0.25 },
    { id: 'workshop', name: "Daedalus' workshop",  icon: '🛠️', cost: 80,   text: 'The old inventor sets up his bench by the sea. +10% olives from every room.', rooms: 0.1 },
    { id: 'goats',    name: 'Goat pen',            icon: '🐐', cost: 120,  text: 'Three goats with bells. They keep the grass short and the mood high. +25% grove.', grove: 0.25 },
    { id: 'loom',     name: "Ariadne's loom",      icon: '🧶', cost: 170,  text: 'A new thread spool every 2 hours instead of 4, and room for 8.', loom: true },
    { id: 'press',    name: 'Olive press',         icon: '🫒', cost: 240,  text: 'Stone wheels and warm oil. Olive trees give twice as much.', groveMult: 2 },
    { id: 'hives',    name: 'Beehives',            icon: '🐝', cost: 320,  text: 'Thyme honey for the cakes. +20% olives from every room.', rooms: 0.2 },
    { id: 'harbour',  name: 'Little harbour',      icon: '⛵', cost: 420,  text: 'A fishing boat brings back a crate of olives every few hours.', boat: true },
    { id: 'vineyard', name: 'Vineyard terraces',   icon: '🍇', cost: 560,  text: 'Rows of vines on the slope. +50% grove.', grove: 0.5 },
    { id: 'feathers', name: 'Feather loft',        icon: '🪶', cost: 720,  text: "Daedalus keeps Icarus' feathers here, and the doves keep him company. +25% olives from rooms.", rooms: 0.25 },
    { id: 'lighthouse', name: 'Lamp tower',        icon: '🗼', cost: 900,  text: 'A lamp for ships at night. The owl visits twice as often.', owl: 2 },
    { id: 'theatre',  name: 'Hillside theatre',    icon: '🎭', cost: 1150, text: 'Stone seats where the village tells stories. +100% grove.', grove: 1 },
    { id: 'garden',   name: "Asterion's garden",   icon: '🌼', cost: 1500, text: 'A garden with no walls at all, where Asterion can sit in the sun. The last gift.', finale: true }
  ];

  function findBuilding(id) { for (var i = 0; i < BUILDINGS.length; i++) if (BUILDINGS[i].id === id) return BUILDINGS[i]; return null; }

  function newState(now) {
    if (now == null) now = Date.now();
    var s = {
      v: SAVE_VERSION,
      olives: 0,
      trees: 1,          // one sapling to start, so the basket shows how the grove works
      built: {},
      best: {},          // level id -> { stars, golden, moves }
      spools: 3,
      spoolAt: now,      // when the last spool started growing
      lastSeen: now,
      boatAt: now,
      owlAt: now + 90 * 1000,
      daily: { last: '', streak: 0, best: 0, done: {} },
      keepsakes: 0,
      night: 0,          // night rooms finished
      seenStory: {},
      stats: { moves: 0, rooms: 0, hints: 0 }
    };
    BUILDINGS.forEach(function (b) { s.built[b.id] = false; });
    return s;
  }

  function groveRate(s) {
    var add = 1, mult = 1;
    BUILDINGS.forEach(function (b) {
      if (!s.built[b.id]) return;
      if (b.grove) add += b.grove;
      if (b.groveMult) mult *= b.groveMult;
    });
    return s.trees * TREE_RATE * add * mult; // olives per hour
  }

  function roomMult(s) {
    var m = 1;
    BUILDINGS.forEach(function (b) { if (s.built[b.id] && b.rooms) m += b.rooms; });
    return m;
  }

  function treeCost(s) { return Math.round(TREE_BASE * Math.pow(TREE_GROWTH, s.trees)); }
  function canPlantTree(s) { return s.trees < TREE_MAX && s.olives >= treeCost(s); }
  function plantTree(s) {
    if (!canPlantTree(s)) return false;
    s.olives -= treeCost(s); s.trees++;
    return true;
  }

  function canBuild(s, id) { var b = findBuilding(id); return !!b && !s.built[id] && s.olives >= b.cost; }
  function build(s, id) {
    if (!canBuild(s, id)) return false;
    s.olives -= findBuilding(id).cost; s.built[id] = true;
    return true;
  }

  function spoolHours(s) { return s.built.loom ? SPOOL_HOURS_LOOM : SPOOL_HOURS; }
  function spoolCap(s) { return s.built.loom ? SPOOL_CAP_LOOM : SPOOL_CAP; }

  /* Move the clock forward: olives from the grove, thread spools, the boat.
   * Away time counts up to OFFLINE_CAP_HOURS. Returns what was earned. */
  function advance(s, now) {
    var gained = { olives: 0, spools: 0 };
    var dtH = Math.max(0, Math.min(OFFLINE_CAP_HOURS, (now - s.lastSeen) / 3600000));
    var g = groveRate(s) * dtH;
    s.grovePending = (s.grovePending || 0) + g;
    gained.olives = g;
    s.lastSeen = now;
    var per = spoolHours(s) * 3600000;
    if (s.spools >= spoolCap(s)) s.spoolAt = now;
    else {
      while (now - s.spoolAt >= per && s.spools < spoolCap(s)) { s.spools++; s.spoolAt += per; gained.spools++; }
      if (s.spools >= spoolCap(s)) s.spoolAt = now;
    }
    return gained;
  }

  /* The grove fills a basket; tapping it brings the olives home. */
  function collectBasket(s) {
    var n = Math.floor(s.grovePending || 0);
    s.olives += n; s.grovePending = (s.grovePending || 0) - n;
    return n;
  }

  var BOAT_HOURS = 3;
  function boatReady(s, now) { return !!s.built.harbour && now - s.boatAt >= BOAT_HOURS * 3600000; }
  function boatCrate(s) { return Math.round(40 + groveRate(s) * 0.75); }
  function unloadBoat(s, now) {
    if (!boatReady(s, now)) return 0;
    var n = boatCrate(s);
    s.olives += n; s.boatAt = now;
    return n;
  }

  /* The owl of Athena drops by now and then; a pat brings a small gift. */
  function owlHere(s, now) { return now >= s.owlAt && now < s.owlAt + 60000; }
  function owlGift(s) { return Math.max(10, Math.round(groveRate(s) / 4 + 8)); }
  function patOwl(s, now) {
    if (!owlHere(s, now)) return 0;
    var n = owlGift(s);
    s.olives += n;
    scheduleOwl(s, now);
    return n;
  }
  function scheduleOwl(s, now) {
    var mins = 4 + ((now / 1000) % 5); // 4-9 minutes, no randomness needed
    s.owlAt = now + mins * 60000 / (s.built.lighthouse ? 2 : 1);
  }
  function owlTick(s, now) { if (now >= s.owlAt + 60000) scheduleOwl(s, now); }

  function useSpool(s) {
    if (s.spools <= 0) return false;
    if (s.spools >= spoolCap(s)) s.spoolAt = s.lastSeen;
    s.spools--; s.stats.hints++;
    return true;
  }
  function buySpool(s) {
    if (s.olives < HINT_PRICE) return false;
    s.olives -= HINT_PRICE; s.spools++;
    return true;
  }

  /* Record a finished room. Olives only for stars not earned before.
   * Returns { stars, golden, olives, newBest }. */
  function finishRoom(s, level, moves, lampsLit) {
    var res = starsFor(level, moves, lampsLit);
    var prev = s.best[level.id] || { stars: 0, golden: false, moves: Infinity };
    var newStars = Math.max(0, res.stars - prev.stars);
    var olives = newStars * STAR_OLIVES + (res.golden && !prev.golden ? GOLDEN_OLIVES : 0);
    olives = Math.round(olives * roomMult(s));
    s.best[level.id] = { stars: Math.max(prev.stars, res.stars), golden: prev.golden || res.golden, moves: Math.min(prev.moves, moves) };
    s.olives += olives;
    s.stats.rooms++;
    return { stars: res.stars, golden: res.golden, olives: olives, newBest: moves < prev.moves };
  }

  function dayKey(d) {
    var y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate();
    return y + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
  }
  function prevDayKey(key) {
    var p = key.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2] - 1);
    return dayKey(d);
  }

  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  var DAILY_BASE = 40, DAILY_STREAK = 10, DAILY_STREAK_CAP = 7;
  var KEEPSAKES = 14;

  /* The room of the day: first finish each day pays out, keeps the streak and
   * brings a keepsake for Daedalus' notebook. */
  function finishDaily(s, key, level, moves, lampsLit) {
    var res = starsFor(level, moves, lampsLit);
    if (s.daily.done[key]) return { stars: res.stars, golden: res.golden, olives: 0, repeat: true };
    var grace = graceOk(s.daily.last, s.daily.graceAt, key);
    if (grace) s.daily.graceAt = key;
    s.daily.streak = s.daily.last === prevDayKey(key) || grace ? s.daily.streak + 1 : 1;
    s.daily.best = Math.max(s.daily.best, s.daily.streak);
    s.daily.last = key;
    s.daily.done[key] = res.stars;
    var olives = Math.round((DAILY_BASE + DAILY_STREAK * Math.min(s.daily.streak, DAILY_STREAK_CAP) + res.stars * 10) * roomMult(s));
    s.olives += olives;
    var keepsake = -1;
    if (s.keepsakes < KEEPSAKES) { keepsake = s.keepsakes; s.keepsakes++; }
    s.stats.rooms++;
    return { stars: res.stars, golden: res.golden, olives: olives, streak: s.daily.streak, keepsake: keepsake };
  }

  /* Streak shown today: still alive if the last daily was today or yesterday. */
  function liveStreak(s, todayKey) {
    if (s.daily.last === todayKey || s.daily.last === prevDayKey(todayKey)) return s.daily.streak;
    if (graceOk(s.daily.last, s.daily.graceAt, todayKey)) return s.daily.streak;
    return 0;
  }

  function finishNight(s, level, moves, lampsLit) {
    var res = starsFor(level, moves, lampsLit);
    var olives = Math.round((20 + res.stars * 8 + (res.golden ? 15 : 0)) * roomMult(s));
    s.olives += olives; s.night++; s.stats.rooms++;
    return { stars: res.stars, golden: res.golden, olives: olives };
  }

  function totalStars(s) {
    var n = 0;
    Object.keys(s.best).forEach(function (k) { n += s.best[k].stars; });
    return n;
  }

  function serialize(s) { return JSON.stringify(s); }
  function deserialize(text, now) {
    try {
      var d = JSON.parse(text);
      if (!d || d.v !== SAVE_VERSION) return null;
      var s = newState(now);
      Object.keys(s).forEach(function (k) { if (d[k] !== undefined) s[k] = d[k]; });
      BUILDINGS.forEach(function (b) { if (s.built[b.id] === undefined) s.built[b.id] = false; });
      s.daily = Object.assign(newState(now).daily, d.daily || {});
      s.stats = Object.assign(newState(now).stats, d.stats || {});
      if (d.grovePending) s.grovePending = d.grovePending;
      return s;
    } catch (e) { return null; }
  }

  var api = {
    N: N, E: E, S: S, W: W, DX: DX, DY: DY, SIDE_NAMES: SIDE_NAMES, GAP: GAP,
    code: code, openings: openings, isFixed: isFixed, isCake: isCake, isGap: isGap, opens: opens,
    parseBoard: parseBoard, boardText: boardText, tokenOf: tokenOf,
    flow: flow, isSolved: isSolved, allLamps: allLamps, thread: thread,
    moveOf: moveOf, slideDistance: slideDistance, canMove: canMove, applyMove: applyMove,
    tapDir: tapDir, legalMoves: legalMoves, solve: solve, undoOf: undoOf, unscramble: unscramble,
    rng: rng, generate: generate, starsFor: starsFor, parFor: parFor,
    daySeed: daySeed, dailyLevel: dailyLevel, nightLevel: nightLevel, nightParams: nightParams,
    generatedLevel: generatedLevel, loadLevel: loadLevel, DAILY_PARAMS: DAILY_PARAMS,

    BUILDINGS: BUILDINGS, TREE_MAX: TREE_MAX, HINT_PRICE: HINT_PRICE, KEEPSAKES: KEEPSAKES,
    OFFLINE_CAP_HOURS: OFFLINE_CAP_HOURS, BOAT_HOURS: BOAT_HOURS,
    newState: newState, groveRate: groveRate, roomMult: roomMult,
    treeCost: treeCost, canPlantTree: canPlantTree, plantTree: plantTree,
    findBuilding: findBuilding, canBuild: canBuild, build: build,
    spoolHours: spoolHours, spoolCap: spoolCap, advance: advance, collectBasket: collectBasket,
    boatReady: boatReady, boatCrate: boatCrate, unloadBoat: unloadBoat,
    owlHere: owlHere, owlGift: owlGift, patOwl: patOwl, owlTick: owlTick,
    useSpool: useSpool, buySpool: buySpool,
    finishRoom: finishRoom, finishDaily: finishDaily, finishNight: finishNight,
    dayKey: dayKey, prevDayKey: prevDayKey, graceOk: graceOk, liveStreak: liveStreak, totalStars: totalStars,
    serialize: serialize, deserialize: deserialize
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LabyrinthRules = api;
})(this);
