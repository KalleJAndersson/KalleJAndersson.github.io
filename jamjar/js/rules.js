/*
 * Jam Jar Jumble: game rules.
 *
 * No DOM in this file, so Node can load it for tests and balance sims
 * (see tests/rules.test.js and tools/sim.js). The browser loads it as a
 * plain <script> and gets a global `JJ`.
 *
 * A jar is a small grid. Row 0 is the top (the lid line), y grows downward.
 * A fruit is a little polyomino. You pick a column and it falls straight
 * down until it rests on the glass or on other fruit, like a gentle Tetris.
 * Empty cells left under fruit are air bubbles; the fuller the jar, the
 * sweeter the jam.
 *
 * Two fruits of the same kind that touch melt into jam. Jam is a liquid: it
 * runs down into the air bubbles it can reach, whatever stood on it sinks
 * after it, and that can bring the next pair together (see settle()).
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- random

  function rng(seed) {
    var s = (seed >>> 0) || 1;
    var r = function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = function (n) { return Math.floor(r() * n); };
    r.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    return r;
  }

  // ---------------------------------------------------------------- fruit

  // cells are [x, y] in the fruit's own frame
  var FRUITS = {
    berry:      { name: 'Blueberry',  cells: [[0, 0]],                         weight: 14, color: '#4f63d8' },
    cherry:     { name: 'Cherries',   cells: [[0, 0], [1, 0]],                 weight: 18, color: '#d8283f' },
    apricot:    { name: 'Apricot',    cells: [[0, 0], [0, 1], [1, 1]],         weight: 17, color: '#f59a2e' },
    rhubarb:    { name: 'Rhubarb',    cells: [[0, 0], [1, 0], [2, 0]],         weight: 12, color: '#e0567a' },
    plum:       { name: 'Plum',       cells: [[0, 0], [1, 0], [0, 1], [1, 1]], weight: 13, color: '#7a3f9e' },
    pear:       { name: 'Pear',       cells: [[1, 0], [0, 1], [1, 1], [2, 1]], weight: 11, color: '#a9c943' },
    fig:        { name: 'Fig',        cells: [[1, 0], [2, 0], [0, 1], [1, 1]], weight: 8,  color: '#8c4a5e' },
    strawberry: { name: 'Strawberry', cells: [[0, 0], [0, 1], [0, 2], [1, 2]], weight: 7,  color: '#ef3b4a' }
  };
  var FRUIT_KEYS = Object.keys(FRUITS);

  function normCells(cells) {
    var mx = Infinity, my = Infinity;
    cells.forEach(function (c) { mx = Math.min(mx, c[0]); my = Math.min(my, c[1]); });
    return cells.map(function (c) { return [c[0] - mx, c[1] - my]; })
      .sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  }

  /** The fruit's cells after `rot` quarter turns clockwise, top-left at (0, 0). */
  function cellsOf(piece) {
    var cells = FRUITS[piece.type].cells.map(function (c) { return [c[0], c[1]]; });
    for (var i = 0; i < ((piece.rot % 4) + 4) % 4; i++) {
      cells = cells.map(function (c) { return [-c[1], c[0]]; });
    }
    return normCells(cells);
  }

  function sizeOf(cells) {
    var w = 0, h = 0;
    cells.forEach(function (c) { w = Math.max(w, c[0] + 1); h = Math.max(h, c[1] + 1); });
    return { w: w, h: h };
  }

  // ---------------------------------------------------------------- jars

  // Each jar is a list of [left, right] column spans per row, top to bottom.
  // Spans never get wider further down, so nothing hides under an overhang
  // and every cell can be reached by a straight drop.
  function rows(w, h, bottom) {
    var out = [];
    for (var y = 0; y < h; y++) out.push([0, w - 1]);
    (bottom || []).forEach(function (inset, i) {
      out[h - 1 - i] = [inset, w - 1 - inset];
    });
    return out;
  }
  var JARS = {
    tumbler: { name: 'Little tumbler', w: 5, rows: rows(5, 7, [1]) },
    mason:   { name: 'Mason jar',      w: 6, rows: rows(6, 8, [1]) },
    tall:    { name: 'Tall jar',       w: 5, rows: rows(5, 10, [1]) },
    squat:   { name: 'Squat pot',      w: 7, rows: rows(7, 7, [2, 1]) },
    tulip:   { name: 'Tulip glass',    w: 7, rows: rows(7, 9, [2, 1]) },
    crock:   { name: 'Grandma\'s crock', w: 8, rows: rows(8, 9, [2, 1]) },
    vase:    { name: 'Fancy vase',     w: 7, rows: rows(7, 10, [3, 2, 1]) }
  };

  // The ten jars of the County Fair, then endless. The goals went up when equal
  // fruit began to melt (Dec 2026), because jam fills many bubbles by itself.
  var LEVELS = [
    { jar: 'tumbler', goal: 0.75, pods: 0 },
    { jar: 'mason',   goal: 0.77, pods: 0 },
    { jar: 'squat',   goal: 0.79, pods: 1 },
    { jar: 'tall',    goal: 0.79, pods: 0 },
    { jar: 'tulip',   goal: 0.82, pods: 2 },
    { jar: 'mason',   goal: 0.84, pods: 2 },
    { jar: 'crock',   goal: 0.85, pods: 2 },
    { jar: 'vase',    goal: 0.86, pods: 2 },
    { jar: 'tulip',   goal: 0.88, pods: 3 },
    { jar: 'crock',   goal: 0.90, pods: 3 }
  ];
  var FAIR_JARS = LEVELS.length;
  var ENDLESS_JARS = ['mason', 'tulip', 'crock', 'vase', 'tall', 'squat'];

  // ---------------------------------------------------------------- level map

  // Candy-Crush-style path of single jars. Side puzzles come in one at a time:
  // order: Grandma wants N of one fruit in the jar.
  // bees: seconds after the start when a bee lands on the jar's mouth. It
  //   blocks two columns until you feed it the fruit it wants.
  // snails: snails resting on the bottom. A snail crawls away when the rest of
  //   its row is full, and leaves an empty cell to fill (or a bubble if you
  //   covered it).
  var MAP = [
    { jar: 'tumbler', goal: 0.65 },
    { jar: 'mason',   goal: 0.68 },
    { jar: 'squat',   goal: 0.70, pods: 1 },
    { jar: 'tall',    goal: 0.70, pods: 1 },
    { jar: 'mason',   goal: 0.70, order: { type: 'cherry', n: 2 }, intro: 'order' },
    { jar: 'tulip',   goal: 0.72, pods: 2, order: { type: 'apricot', n: 2 } },
    { jar: 'mason',   goal: 0.70, bees: [8], intro: 'bee' },
    { jar: 'squat',   goal: 0.72, bees: [6] },
    { jar: 'tulip',   goal: 0.72, bees: [10], order: { type: 'plum', n: 2 } },
    { jar: 'tumbler', goal: 0.68, snails: 1, intro: 'snail' },
    { jar: 'mason',   goal: 0.72, snails: 1 },
    { jar: 'crock',   goal: 0.72, snails: 1, bees: [8] },
    { jar: 'tall',    goal: 0.74, pods: 1, order: { type: 'rhubarb', n: 2 } },
    { jar: 'squat',   goal: 0.72, snails: 2 },
    { jar: 'vase',    goal: 0.74, bees: [6, 30] },
    { jar: 'mason',   goal: 0.74, snails: 1, order: { type: 'berry', n: 4 } },
    { jar: 'tulip',   goal: 0.76, pods: 2, bees: [8] },
    { jar: 'crock',   goal: 0.76, snails: 2, order: { type: 'cherry', n: 3 } },
    { jar: 'tall',    goal: 0.76, bees: [5, 25] },
    { jar: 'vase',    goal: 0.76, snails: 1, bees: [12], order: { type: 'pear', n: 2 } },
    { jar: 'squat',   goal: 0.78, pods: 1, snails: 1, bees: [6] },
    { jar: 'crock',   goal: 0.78, bees: [5, 20, 40] },
    { jar: 'tulip',   goal: 0.78, snails: 2, order: { type: 'plum', n: 3 } },
    { jar: 'mason',   goal: 0.80, snails: 1, bees: [5, 25] },
    { jar: 'vase',    goal: 0.78, pods: 2, snails: 2, order: { type: 'apricot', n: 3 } },
    { jar: 'tall',    goal: 0.80, snails: 1, bees: [8, 30], order: { type: 'cherry', n: 2 } },
    { jar: 'crock',   goal: 0.80, pods: 2, snails: 2, bees: [10] },
    { jar: 'tulip',   goal: 0.80, bees: [5, 20, 35], order: { type: 'strawberry', n: 2 } },
    { jar: 'squat',   goal: 0.82, snails: 2, bees: [8], order: { type: 'fig', n: 2 } },
    { jar: 'crock',   goal: 0.82, pods: 3, snails: 2, bees: [6, 30], order: { type: 'plum', n: 3 } }
  ];
  var BEE_WANTS = ['cherry', 'apricot', 'plum', 'rhubarb', 'pear', 'berry'];
  var BEE_BONUS = 5; // seconds back on the lid for feeding a bee

  function levelFor(n, r) {
    if (n <= FAIR_JARS) return LEVELS[n - 1];
    return { jar: ENDLESS_JARS[r.int(ENDLESS_JARS.length)], goal: Math.min(0.92, 0.88 + (n - FAIR_JARS) * 0.005), pods: 3 };
  }

  // ---------------------------------------------------------------- shop

  var ITEMS = {
    syrup:   { name: 'Sugar Syrup',     kind: 'perk', cost: 6, desc: 'When the lid closes, syrup fills 2 air bubbles in every jar.' },
    syrup2:  { name: 'Golden Syrup',    kind: 'perk', cost: 9, desc: 'Syrup fills 2 more bubbles (4 in all).', needs: 'syrup' },
    lazylid: { name: 'Lazy Lid',        kind: 'perk', cost: 5, desc: 'The lid takes 20 seconds longer to close.' },
    bush:    { name: 'Blueberry Bush',  kind: 'perk', cost: 5, desc: 'Twice as many little blueberries in the basket.' },
    recipe:  { name: 'Grandma\'s Recipe', kind: 'perk', cost: 7, desc: '+1 coin for every star you earn.' },
    basket4: { name: 'Bigger Basket',   kind: 'perk', cost: 8, desc: 'Choose from 4 fruits instead of 3.' },
    masher:  { name: 'Masher',          kind: 'tool', cost: 3, desc: 'Squash a basket fruit into a single blueberry-sized lump.' },
    spoon:   { name: 'Spoon',           kind: 'tool', cost: 3, desc: 'Lift the last fruit back out of the jar.' },
    fresh:   { name: 'Fresh Basket',    kind: 'tool', cost: 2, desc: 'Swap every fruit in the basket for new ones.' },
    heart:   { name: 'Spare Jar',       kind: 'heart', cost: 6, desc: 'One more jar may fall short before the fair is over.' }
  };
  var MAX_TOOLS = 3;
  var MAX_HEARTS = 5;

  // ---------------------------------------------------------------- run

  function newRun(seed) {
    return {
      seed: seed >>> 0,
      rng: rng(seed),
      jarNo: 0,
      hearts: 3,
      coins: 0,
      sweetness: 0,
      stars: 0,
      perks: {},
      tools: { masher: 1, spoon: 1, fresh: 1 },
      jar: null,
      tray: [],
      history: [],
      timeLeft: 0,
      timeMax: 0,
      phase: 'jar',      // jar | shop | over
      won: false,
      lastResult: null,
      offers: [],
      rerolls: 0,
      nextId: 1
    };
  }

  function drawFruit(s) {
    var total = 0, w = {};
    FRUIT_KEYS.forEach(function (k) {
      w[k] = FRUITS[k].weight * (k === 'berry' && s.perks.bush ? 2 : 1);
      // Grandma slips the fruit she ordered into the basket more often
      if (s.order && s.order.got < s.order.n && k === s.order.type) w[k] *= 3;
      total += w[k];
    });
    var x = s.rng() * total;
    for (var i = 0; i < FRUIT_KEYS.length; i++) {
      x -= w[FRUIT_KEYS[i]];
      if (x < 0) break;
    }
    var type = FRUIT_KEYS[Math.min(i, FRUIT_KEYS.length - 1)];
    return { type: type, rot: s.rng.int(4), id: s.nextId++ };
  }

  function traySize(s) { return s.perks.basket4 ? 4 : 3; }

  function makeJar(level, r) {
    var def = JARS[level.jar];
    var h = def.rows.length, grid = [];
    for (var y = 0; y < h; y++) {
      var row = [];
      for (var x = 0; x < def.w; x++) row.push(x >= def.rows[y][0] && x <= def.rows[y][1] ? 0 : -1);
      grid.push(row);
    }
    // vanilla pods: single lumps resting on the bottom, making the floor bumpy
    var placedPods = 0, tries = 0;
    while (placedPods < (level.pods || 0) && tries++ < 50) {
      var px = r.int(def.w);
      var py = h - 1;
      while (py >= 0 && grid[py][px] !== 0) py--;
      if (py < h - 2 || py < 0) continue;            // keep pods low
      if (grid[py][px] !== 0) continue;
      grid[py][px] = { pod: true };
      placedPods++;
    }
    // snails: rest on the bottom, one per column, away from the side walls
    var snails = 0; tries = 0;
    var used = {};
    while (snails < (level.snails || 0) && tries++ < 80) {
      var sx = 1 + r.int(Math.max(1, def.w - 2));
      if (used[sx]) continue;
      var sy = h - 1;
      while (sy >= 0 && grid[sy][sx] !== 0) sy--;
      if (sy < h - 2 || sy < 0) continue;
      grid[sy][sx] = { snail: true };
      used[sx] = true;
      snails++;
    }
    var cap = 0;
    grid.forEach(function (row) { row.forEach(function (c) { if (c === 0 || (c && c.snail)) cap++; }); });
    return { key: level.jar, name: def.name, w: def.w, h: h, grid: grid, capacity: cap, goal: level.goal, filled: 0 };
  }

  function lidTime(s, jar) {
    return Math.round(jar.capacity * 1.3 + 22 + (s.perks.lazylid ? 20 : 0));
  }

  function startJar(s) {
    s.jarNo++;
    var level = s.mapLevel ? MAP[s.mapLevel - 1] : levelFor(s.jarNo, s.rng);
    s.jar = makeJar(level, s.mapLevel ? rng(7919 * s.mapLevel) : s.rng);
    s.level = level;
    s.order = level.order ? { type: level.order.type, n: level.order.n, got: 0 } : null;
    s.beeQueue = (level.bees || []).slice();
    s.bee = null;
    s.beesFed = 0;
    s.elapsed = 0;
    s.events = [];
    s.tray = [];
    for (var i = 0; i < traySize(s); i++) s.tray.push(drawFruit(s));
    s.history = [];
    s.timeMax = s.timeLeft = lidTime(s, s.jar);
    s.phase = 'jar';
    s.lastResult = null;
    return s.jar;
  }

  // ---------------------------------------------------------------- dropping

  function cellFree(jar, x, y) {
    if (x < 0 || x >= jar.w) return false;
    if (y < 0) {
      // above the lid line: open air over the jar's mouth, unless a bee sits there
      return jar.grid[0][x] !== -1 && !(jar.blocked && jar.blocked[x]);
    }
    if (y >= jar.h) return false;
    return jar.grid[y][x] === 0;
  }

  /**
   * Where does a fruit dropped with its left edge at column `col` come to rest?
   * Returns { ok, col, row, cells: [[x, y]...] }. ok is false when it would
   * stick up past the lid line or poke out of the glass.
   */
  function dropAt(jar, piece, col) {
    var cells = cellsOf(piece), sz = sizeOf(cells);
    if (col < 0 || col + sz.w > jar.w) return { ok: false, col: col, row: -sz.h, cells: [] };
    var fits = function (row) {
      return cells.every(function (c) { return cellFree(jar, col + c[0], row + c[1]); });
    };
    var row = -sz.h;
    if (!fits(row)) return { ok: false, col: col, row: row, cells: [] };
    while (fits(row + 1)) row++;
    var abs = cells.map(function (c) { return [col + c[0], row + c[1]]; });
    return { ok: row >= 0, col: col, row: row, cells: abs };
  }

  /** Clamp a column so the fruit's width stays within the jar. */
  function clampCol(jar, piece, col) {
    var w = sizeOf(cellsOf(piece)).w;
    return Math.max(0, Math.min(jar.w - w, col));
  }

  function canPlaceAny(s) {
    if (!s.jar) return false;
    return s.tray.some(function (p) {
      if (!p) return false;
      for (var r = 0; r < 4; r++) {
        var q = { type: p.type, rot: r };
        for (var c = 0; c < s.jar.w; c++) if (dropAt(s.jar, q, c).ok) return true;
      }
      return false;
    });
  }

  function place(s, slot, col) {
    var p = s.tray[slot];
    if (s.phase !== 'jar' || !p) return { ok: false };
    var d = dropAt(s.jar, p, col);
    if (!d.ok) return d;
    var before = copyGrid(s.jar.grid);
    d.cells.forEach(function (c) { s.jar.grid[c[1]][c[0]] = { type: p.type, id: p.id }; });
    d.landed = copyGrid(s.jar.grid);
    s.history.push({ piece: p, slot: slot, cells: d.cells, grid: before, sweetness: s.sweetness, order: s.order && s.order.got });
    s.tray[slot] = drawFruit(s);
    d.piece = p;
    if (s.order && p.type === s.order.type && !p.mashed) { s.order.got++; d.order = true; }
    if (s.bee && p.type === s.bee.wants && !p.mashed) {
      d.beeFed = s.bee;
      s.bee = null; s.jar.blocked = null; s.beesFed++;
      s.timeLeft += BEE_BONUS; s.timeMax = Math.max(s.timeMax, s.timeLeft);
    }
    var made = settle(s.jar, function () { return s.nextId++; });
    d.steps = made.steps; d.snailsFreed = made.snails; d.melted = made.melted;
    d.bonus = 0;
    made.steps.forEach(function (st, i) { d.bonus += st.melt.length * MELT_POINTS * (i + 1); });
    s.sweetness += d.bonus;
    s.jar.filled = countFilled(s.jar);
    d.full = s.jar.filled >= s.jar.capacity;
    d.stuck = !d.full && !canPlaceAny(s);
    return d;
  }

  // ---------------------------------------------------------------- melting

  var MELT_POINTS = 2;   // sweetness per melted cell, times the link of the chain
  var SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function copyGrid(g) { return g.map(function (row) { return row.slice(); }); }
  function whole(c) { return !!(c && c !== -1 && c.type && !c.jam); }

  /** Ids of the whole fruits of `type` that touch any of these cells. */
  function touching(jar, type, cells, ownId) {
    var ids = {};
    cells.forEach(function (q) {
      SIDES.forEach(function (d) {
        var c = jar.grid[q[1] + d[1]] && jar.grid[q[1] + d[1]][q[0] + d[0]];
        if (whole(c) && c.type === type && c.id !== ownId) ids[c.id] = true;
      });
    });
    return Object.keys(ids).map(Number);
  }

  /** Turns every pair of touching equal fruits into jam. Returns the melted cells. */
  function melt(jar, newId) {
    var gone = {}, out = [], x, y;
    for (y = 0; y < jar.h; y++) for (x = 0; x < jar.w; x++) {
      var c = jar.grid[y][x];
      if (whole(c)) touching(jar, c.type, [[x, y]], c.id).forEach(function (id) { gone[id] = true; });
    }
    for (y = 0; y < jar.h; y++) for (x = 0; x < jar.w; x++) {
      var k = jar.grid[y][x];
      if (whole(k) && gone[k.id]) { jar.grid[y][x] = { type: k.type, jam: true, id: newId() }; out.push([x, y, k.type]); }
    }
    return out;
  }

  /** Jam runs down and sideways, through other jam too, never up. */
  function flow(jar) {
    var moved = false;
    for (var y = jar.h - 2; y >= 0; y--) for (var x = 0; x < jar.w; x++) {
      var c = jar.grid[y][x];
      if (!c || !c.jam) continue;
      var seen = {}, queue = [[x, y]], best = null;
      seen[x + ',' + y] = true;
      while (queue.length) {
        var q = queue.shift();
        if (jar.grid[q[1]][q[0]] === 0 && q[1] > y && (!best || q[1] > best[1])) best = q;
        [[0, 1], [1, 0], [-1, 0]].forEach(function (d) {
          var nx = q[0] + d[0], ny = q[1] + d[1], key = nx + ',' + ny;
          if (seen[key] || ny >= jar.h || nx < 0 || nx >= jar.w) return;
          var n = jar.grid[ny][nx];
          if (n !== 0 && !(n && n.jam)) return;
          seen[key] = true; queue.push([nx, ny]);
        });
      }
      if (best) { jar.grid[y][x] = 0; jar.grid[best[1]][best[0]] = c; moved = true; }
    }
    return moved;
  }

  /** Whole fruits with nothing under them sink as one piece, one row at a time. */
  function sink(jar) {
    var groups = {}, moved = false, x, y;
    for (y = 0; y < jar.h; y++) for (x = 0; x < jar.w; x++) {
      var c = jar.grid[y][x];
      if (whole(c)) (groups[c.id] = groups[c.id] || []).push([x, y]);
    }
    Object.keys(groups).sort(function (a, b) { return low(groups[b]) - low(groups[a]); }).forEach(function (id) {
      var cells = groups[id], piece = jar.grid[cells[0][1]][cells[0][0]];
      var free = cells.every(function (q) {
        var n = jar.grid[q[1] + 1] && jar.grid[q[1] + 1][q[0]];
        return n === 0 || (n && n !== -1 && n.id === piece.id);
      });
      if (!free) return;
      cells.forEach(function (q) { jar.grid[q[1]][q[0]] = 0; });
      cells.forEach(function (q) { jar.grid[q[1] + 1][q[0]] = piece; });
      moved = true;
    });
    return moved;
  }
  function low(cells) { return Math.max.apply(null, cells.map(function (q) { return q[1]; })); }

  /**
   * Melts, runs and sinks until the jar is still. Each step holds the melted
   * cells and the jar afterwards, so the game can show them one by one.
   */
  function settle(jar, newId) {
    var steps = [], snails = [], melted = 0;
    for (;;) {
      var hot = melt(jar, newId);
      var from = copyGrid(jar.grid), moved = false;
      while (flow(jar) || sink(jar)) moved = true;
      var freed = freeSnails(jar);
      snails = snails.concat(freed);
      if (!hot.length && !moved && !freed.length) break;
      melted += hot.length;
      if (hot.length || moved) steps.push({ melt: hot, from: from, to: copyGrid(jar.grid) });
    }
    return { steps: steps, snails: snails, melted: melted };
  }

  function countFilled(jar) {
    var n = 0;
    jar.grid.forEach(function (row) { row.forEach(function (c) { if (c && c !== -1 && !c.snail) n++; }); });
    return n;
  }

  /* A snail leaves once every other cell of its row is taken. */
  function freeSnails(jar) {
    var out = [];
    for (var y = 0; y < jar.h; y++) for (var x = 0; x < jar.w; x++) {
      if (!(jar.grid[y][x] && jar.grid[y][x].snail)) continue;
      var full = true;
      for (var k = 0; k < jar.w; k++) if (k !== x && jar.grid[y][k] === 0) full = false;
      if (full) { jar.grid[y][x] = 0; out.push([x, y]); }
    }
    return out;
  }

  function snailsLeft(jar) {
    var n = 0; jar.grid.forEach(function (row) { row.forEach(function (c) { if (c && c.snail) n++; }); }); return n;
  }

  /* A bee lands over two open columns and asks for one fruit. */
  function spawnBee(s) {
    var jar = s.jar, opts = [];
    for (var x = 0; x + 1 < jar.w; x++) if (jar.grid[0][x] !== -1 && jar.grid[0][x + 1] !== -1) opts.push(x);
    if (!opts.length) return null;
    var c0 = opts[s.rng.int(opts.length)];
    var wants = BEE_WANTS[s.rng.int(BEE_WANTS.length)];
    s.bee = { cols: [c0, c0 + 1], wants: wants };
    jar.blocked = {}; jar.blocked[c0] = true; jar.blocked[c0 + 1] = true;
    // make sure the fruit it wants is in the basket
    if (!s.tray.some(function (p) { return p && p.type === wants; })) s.tray[s.rng.int(s.tray.length)] = { type: wants, rot: 0, id: s.nextId++ };
    s.events.push({ bee: s.bee });
    return s.bee;
  }

  function rotate(s, slot, dir) {
    var p = s.tray[slot];
    if (!p) return null;
    p.rot = (p.rot + (dir || 1) + 4) % 4;
    return p;
  }

  // ---------------------------------------------------------------- tools

  function useMasher(s, slot) {
    if (!s.tools.masher || !s.tray[slot] || s.phase !== 'jar') return false;
    s.tools.masher--;
    s.tray[slot] = { type: 'berry', rot: 0, id: s.nextId++, mashed: true };
    return true;
  }

  function useSpoon(s) {
    if (!s.tools.spoon || !s.history.length || s.phase !== 'jar') return false;
    var h = s.history.pop();
    s.jar.grid = copyGrid(h.grid);      // melted fruit is whole again
    s.sweetness = h.sweetness;
    s.tray[h.slot] = h.piece;
    s.tools.spoon--;
    if (s.order) s.order.got = h.order;
    s.jar.filled = countFilled(s.jar);
    return true;
  }

  function useFresh(s) {
    if (!s.tools.fresh || s.phase !== 'jar') return false;
    s.tools.fresh--;
    for (var i = 0; i < s.tray.length; i++) s.tray[i] = drawFruit(s);
    return true;
  }

  // ---------------------------------------------------------------- sealing

  /** Empty cells with fruit somewhere above them: trapped air. */
  function bubbles(jar) {
    var out = [];
    for (var x = 0; x < jar.w; x++) {
      var covered = false;
      for (var y = 0; y < jar.h; y++) {
        var c = jar.grid[y][x];
        if (c && c !== -1) covered = true;
        else if (c === 0 && covered) out.push([x, y]);
      }
    }
    // deepest first, so syrup sinks to the bottom
    return out.sort(function (a, b) { return b[1] - a[1]; });
  }

  function starsFor(fill, goal) {
    if (fill < goal - 1e-9) return 0;
    var two = goal + (0.95 - goal) / 2;
    if (fill >= 0.95 - 1e-9) return 3;
    if (fill >= two - 1e-9) return 2;
    return 1;
  }

  function tick(s, dt) {
    if (s.phase !== 'jar') return false;
    s.elapsed = (s.elapsed || 0) + dt;
    if (s.beeQueue && s.beeQueue.length && !s.bee && s.elapsed >= s.beeQueue[0]) { s.beeQueue.shift(); spawnBee(s); }
    s.timeLeft = Math.max(0, s.timeLeft - dt);
    return s.timeLeft <= 0;
  }

  function seal(s) {
    if (s.phase !== 'jar') return s.lastResult;
    var jar = s.jar;
    var syrup = [];
    var syrupMax = (s.perks.syrup ? 2 : 0) + (s.perks.syrup2 ? 2 : 0);
    var b = bubbles(jar);
    for (var i = 0; i < b.length && syrup.length < syrupMax; i++) {
      jar.grid[b[i][1]][b[i][0]] = { syrup: true };
      syrup.push(b[i]);
    }
    jar.filled += syrup.length;
    var fill = jar.filled / jar.capacity;
    var stars = starsFor(fill, jar.goal);
    var orderOk = !s.order || s.order.got >= s.order.n;
    if (!orderOk) stars = 0;
    var passed = stars > 0;
    var coins = passed ? 3 + stars * (2 + (s.perks.recipe ? 1 : 0)) : 1;
    if (fill >= 1 - 1e-9) coins += 3;
    var sweet = Math.round(jar.filled * 10 * (1 + stars * 0.5));
    s.coins += coins;
    s.sweetness += sweet;
    s.stars += stars;
    if (!passed && !s.mapLevel) s.hearts--;
    var justWon = false;
    if (passed && !s.mapLevel && s.jarNo === FAIR_JARS && !s.won) { s.won = true; justWon = true; }
    s.lastResult = {
      jarNo: s.jarNo, fill: fill, goal: jar.goal, stars: stars, passed: passed,
      coins: coins, sweetness: sweet, syrup: syrup, bubbles: bubbles(jar).length,
      perfect: fill >= 1 - 1e-9, justWon: justWon, orderMissed: !orderOk, order: s.order, beesFed: s.beesFed
    };
    if (s.mapLevel) {
      s.phase = 'done';
    } else if (s.hearts <= 0) {
      s.phase = 'over';
    } else {
      s.phase = 'shop';
      s.rerolls = 0;
      s.offers = rollOffers(s);
    }
    return s.lastResult;
  }

  // ---------------------------------------------------------------- shop

  function available(s, id) {
    var it = ITEMS[id];
    if (it.kind === 'perk') return !s.perks[id] && (!it.needs || s.perks[it.needs]);
    if (it.kind === 'tool') return (s.tools[id] || 0) < MAX_TOOLS;
    if (it.kind === 'heart') return s.hearts < MAX_HEARTS;
    return false;
  }

  function rollOffers(s) {
    var pool = Object.keys(ITEMS).filter(function (id) { return available(s, id); });
    var out = [];
    while (out.length < 4 && pool.length) out.push(pool.splice(s.rng.int(pool.length), 1)[0]);
    return out;
  }

  function rerollCost(s) { return 1 + s.rerolls; }

  function reroll(s) {
    var c = rerollCost(s);
    if (s.phase !== 'shop' || s.coins < c) return false;
    s.coins -= c;
    s.rerolls++;
    s.offers = rollOffers(s);
    return true;
  }

  function buy(s, id) {
    var it = ITEMS[id];
    if (s.phase !== 'shop' || !it || s.offers.indexOf(id) < 0 || s.coins < it.cost || !available(s, id)) return false;
    s.coins -= it.cost;
    if (it.kind === 'perk') s.perks[id] = true;
    else if (it.kind === 'tool') s.tools[id] = (s.tools[id] || 0) + 1;
    else if (it.kind === 'heart') s.hearts++;
    if (it.kind !== 'tool') s.offers = s.offers.filter(function (o) { return o !== id; });
    return true;
  }

  function nextJar(s) {
    if (s.phase !== 'shop') return null;
    return startJar(s);
  }

  /* One jar from the level map. */
  function newLevel(n, seed) {
    var s = newRun(seed == null ? 31337 * n : seed);
    s.mapLevel = n;
    s.tools = { masher: 1, spoon: 1, fresh: 1 };
    startJar(s);
    return s;
  }

  var api = {
    MAP: MAP, BEE_BONUS: BEE_BONUS, newLevel: newLevel, spawnBee: spawnBee, freeSnails: freeSnails, snailsLeft: snailsLeft, countFilled: countFilled,
    rng: rng, FRUITS: FRUITS, FRUIT_KEYS: FRUIT_KEYS, JARS: JARS, LEVELS: LEVELS, FAIR_JARS: FAIR_JARS,
    ITEMS: ITEMS, MAX_TOOLS: MAX_TOOLS,
    cellsOf: cellsOf, sizeOf: sizeOf, levelFor: levelFor, makeJar: makeJar,
    newRun: newRun, startJar: startJar, drawFruit: drawFruit, traySize: traySize, lidTime: lidTime,
    dropAt: dropAt, clampCol: clampCol, canPlaceAny: canPlaceAny, place: place, settle: settle, touching: touching, rotate: rotate,
    useMasher: useMasher, useSpoon: useSpoon, useFresh: useFresh,
    bubbles: bubbles, starsFor: starsFor, tick: tick, seal: seal,
    rollOffers: rollOffers, rerollCost: rerollCost, reroll: reroll, buy: buy, available: available, nextJar: nextJar
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.JJ = api;
})(typeof window !== 'undefined' ? window : this);
