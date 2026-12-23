/*
 * Mind the Maze (formerly Mazejogger): game rules.
 *
 * No DOM in this file, so Node can load it for tests (tests/rules.test.js).
 * The browser loads it as a plain <script> and gets a global `MJ`.
 *
 * The maze is a "block grid": cells sit on odd coordinates, walls and the
 * connectors between cells on even ones. grid[y][x] is 1 for wall, 0 for open.
 * y points down (south). Headings: 0 = north, 1 = east, 2 = south, 3 = west.
 * The runner enters from the bottom edge facing north and escapes through
 * an opening in the top edge.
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
    r.shuffle = function (arr) {
      for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
      return arr;
    };
    return r;
  }

  // ---------------------------------------------------------------- moves

  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

  /** Every move the player can plan. `turn` moves change heading at junctions,
   *  the rest get the runner past an obstacle. */
  var MOVES = {
    left:  { key: 'left',  label: 'Left',     icon: '⬅', turn: 3 },
    right: { key: 'right', label: 'Right',    icon: '➡', turn: 1 },
    ahead: { key: 'ahead', label: 'Straight', icon: '⬆', turn: 0 },
    jump:  { key: 'jump',  label: 'Jump',     icon: '⤴', obstacle: 'pit' },
    duck:  { key: 'duck',  label: 'Duck',     icon: '⤵', obstacle: 'beam' },
    climb: { key: 'climb', label: 'Climb',    icon: '🧗', obstacle: 'wall' },
    wait:  { key: 'wait',  label: 'Wait',     icon: '⏸', obstacle: 'blade' }
  };
  var MOVE_ORDER = ['left', 'right', 'ahead', 'jump', 'duck', 'climb', 'wait'];

  /** Obstacles on the map, and the move that gets you past each one. */
  var OBSTACLES = {
    pit:   { key: 'pit',   name: 'Pit',            move: 'jump',  fail: 'You fell into the pit' },
    beam:  { key: 'beam',  name: 'Low beam',       move: 'duck',  fail: 'You ran head first into the beam' },
    wall:  { key: 'wall',  name: 'Barricade',      move: 'climb', fail: 'You slammed into the barricade' },
    blade: { key: 'blade', name: 'Swinging blade', move: 'wait',  fail: 'The blade swung right at you' }
  };

  // ---------------------------------------------------------------- themes

  /** Placeholder look per theme. game.js draws everything from these colours. */
  var THEMES = {
    garden:  { name: 'Hedge Garden',   wall: '#2f6b2a', wall2: '#3f8a36', floor: '#6b5a3a', sky: '#9fc7e8', fog: '#c8d9b0', fogDist: 9,
               monster: { name: 'the Scarecrow', head: '#c9a35b', eyes: '#ff9a1a', shape: 'sack', hat: true } },
    crypt:   { name: 'Old Crypt',      wall: '#6d6a63', wall2: '#86827a', floor: '#3a3630', sky: '#16141a', fog: '#0c0b10', fogDist: 6,
               monster: { name: 'the Skeleton',  head: '#e8e2cf', eyes: '#7dffef', shape: 'skull' } },
    sewer:   { name: 'Sewer Tunnels',  wall: '#4e5a3c', wall2: '#5f6e47', floor: '#2b3a2a', sky: '#1d231a', fog: '#1a2416', fogDist: 6,
               monster: { name: 'the Sewer Rat', head: '#6e625a', eyes: '#ff2a2a', shape: 'rat' } },
    ice:     { name: 'Ice Cavern',     wall: '#8fc3dc', wall2: '#b5dcef', floor: '#d6ecf5', sky: '#2a4a63', fog: '#b9d8e8', fogDist: 8,
               monster: { name: 'the Yeti',      head: '#f1f4f6', eyes: '#2a7cff', shape: 'furry' } },
    manor:   { name: 'Haunted Manor',  wall: '#5a2f45', wall2: '#6e3b55', floor: '#3b2418', sky: '#120a12', fog: '#0d070d', fogDist: 5,
               monster: { name: 'the Ghost',     head: '#e9f0ff', eyes: '#111111', shape: 'ghost' } },
    volcano: { name: 'Volcano Core',   wall: '#3c1a12', wall2: '#5a2416', floor: '#26100b', sky: '#3a0d05', fog: '#7a1e08', fogDist: 6,
               monster: { name: 'the Fire Demon', head: '#c2261b', eyes: '#ffe14a', shape: 'demon' } },
    abyss:   { name: 'The Abyss',      wall: '#232038', wall2: '#2f2a4d', floor: '#0e0c18', sky: '#06050c', fog: '#04030a', fogDist: 5.5,
               monster: { name: 'the Many-Eyed', head: '#0b0a12', eyes: '#d4ff3a', shape: 'eyes' } },
    tomb:    { name: 'Desert Tomb',    wall: '#b8925a', wall2: '#cfa86c', floor: '#7a5a32', sky: '#e8b86a', fog: '#d9a95e', fogDist: 7,
               monster: { name: 'the Mummy',     head: '#d8cba8', eyes: '#3aff6a', shape: 'mummy' },
               tip: 'The sand hides lots of pits here.' },
    jungle:  { name: 'Overgrown Temple', wall: '#4d6b3a', wall2: '#6b8a44', floor: '#3a3a22', sky: '#2c4a2a', fog: '#4a6a3a', fogDist: 6.5,
               monster: { name: 'the Snapvine',  head: '#3f8a2a', eyes: '#ff3a8a', shape: 'plant' },
               tip: 'Low vines everywhere: expect a lot of ducking.' },
    ship:    { name: 'Sunken Ship',    wall: '#5a4630', wall2: '#6e573b', floor: '#2e3a3a', sky: '#0a2a3a', fog: '#0f3a4a', fogDist: 5.5,
               monster: { name: 'the Kraken',    head: '#7a2e5a', eyes: '#ffd23a', shape: 'squid' },
               tip: 'Crates block the gangways: lots of climbing.' },
    clock:   { name: 'Clockwork Tower', wall: '#6a5530', wall2: '#8a7040', floor: '#2a2420', sky: '#1a1410', fog: '#3a2a18', fogDist: 6,
               monster: { name: 'the Tin Warden', head: '#a8b0b8', eyes: '#ff5a1a', shape: 'clock' },
               tip: 'The tower is full of swinging pendulums.' },
    carnival:{ name: 'Midnight Carnival', wall: '#6a1e3a', wall2: '#e8d8b0', floor: '#2a1a2a', sky: '#120818', fog: '#1e0c22', fogDist: 5.5,
               monster: { name: 'the Grinning Clown', head: '#f4f0e8', eyes: '#ff2a2a', shape: 'clown' },
               tip: 'Every trick at once. The last four mazes.' }
  };

  // ---------------------------------------------------------------- levels

  /*
   * w, h: maze size in cells. moves: what the player may plan.
   * obstacles: how many sit on the escape route (decoys go in side branches).
   * dec: [min, max] junction decisions on the route.
   * view: seconds you may look at the maze before it hides; the memory bonus
   * shrinks from full to zero over that time.
   */
  /*
   * 40 levels in 10 themed worlds of 4 mazes each. The first five worlds each bring
   * one new move (straight on, jump, duck, climb, wait) and favour its obstacle;
   * the last five mix everything. Mazes grow wider rather than taller after 10
   * cells, so the map stays readable on a sideways phone.
   */
  var WORLDS = [
    { theme: 'garden',   adds: [] },
    { theme: 'crypt',    adds: ['jump'],  favor: 'pit' },
    { theme: 'jungle',   adds: ['duck'],  favor: 'beam' },
    { theme: 'ship',     adds: ['climb'], favor: 'wall' },
    { theme: 'clock',    adds: ['wait'],  favor: 'blade' },
    { theme: 'ice',      adds: [] },
    { theme: 'manor',    adds: [] },
    { theme: 'tomb',     adds: [],        favor: 'pit' },
    { theme: 'volcano',  adds: [] },
    { theme: 'carnival', adds: [] }
  ];
  var LEVELS_PER_WORLD = 4;
  // maze size [w, h] per level
  var SIZES = [
    [3, 4], [4, 4], [4, 5], [5, 5],     [5, 5], [5, 6], [6, 6], [6, 6],
    [6, 6], [6, 7], [7, 7], [7, 7],     [7, 8], [8, 8], [8, 8], [9, 8],
    [9, 8], [9, 9], [10, 9], [10, 9],   [10, 9], [11, 9], [11, 10], [11, 10],
    [12, 10], [12, 10], [12, 10], [13, 10], [13, 10], [13, 10], [14, 10], [14, 10],
    [14, 10], [14, 10], [15, 10], [15, 10], [15, 10], [16, 10], [16, 10], [16, 10]
  ];
  var LEVELS = SIZES.map(function (wh, i) {
    var n = i + 1, wi = Math.floor(i / LEVELS_PER_WORLD), wo = WORLDS[wi];
    var moves = ['left', 'right'];
    if (n >= 3) moves.push('ahead');
    for (var j = 1; j <= wi && j < 5; j++) moves.push(WORLDS[j].adds[0]);
    var obs = n < 5 ? 0 : Math.ceil(1 + (n - 5) * 14 / 35);
    var lo = Math.floor(2 + (n - 1) * 0.37);
    var lv = { theme: wo.theme, w: wh[0], h: wh[1], moves: moves, obstacles: obs,
               decoys: n < 5 ? 0 : Math.max(1, obs - 1), dec: [lo, lo + 1 + Math.floor(n / 6)],
               view: Math.round(10 + (n - 1) * 0.55) };
    if (wo.favor) lv.favor = wo.favor;
    return lv;
  });

  /** Level n (1-based). Past the last one it keeps growing (endless mode). */
  function levelConfig(n) {
    if (n <= LEVELS.length) {
      var c = LEVELS[n - 1], o = {};
      for (var k in c) o[k] = c[k];
      o.n = n;
      return o;
    }
    var extra = n - LEVELS.length;
    // endless also visits the two bonus themes (sewer, abyss) that have no world of their own
    var themes = ['crypt', 'sewer', 'ice', 'manor', 'volcano', 'abyss', 'tomb', 'jungle', 'ship', 'clock', 'carnival'];
    return {
      n: n, theme: themes[extra % themes.length],
      w: Math.min(18, 16 + Math.ceil(extra / 2)), h: 10,
      moves: MOVE_ORDER, obstacles: 15 + extra, decoys: 14 + extra,
      dec: [16 + extra, 22 + extra * 2], view: 32
    };
  }

  /**
   * The same level, but as a tall maze (width and height swapped) for a phone held
   * upright. Route length and number of decisions stay about the same (see the test).
   */
  function tallConfig(cfg) {
    if (cfg.w <= cfg.h) return cfg;
    var o = {};
    for (var k in cfg) o[k] = cfg[k];
    o.w = cfg.h; o.h = cfg.w; o.tall = true;
    return o;
  }

  // ---------------------------------------------------------------- maze

  function carve(cw, ch, r) {
    var W = cw * 2 + 1, H = ch * 2 + 1, grid = [], y, x;
    for (y = 0; y < H; y++) { grid.push([]); for (x = 0; x < W; x++) grid[y].push(1); }
    var seen = [], stack = [];
    for (y = 0; y < ch; y++) { seen.push([]); for (x = 0; x < cw; x++) seen[y].push(false); }
    var sx = r.int(cw), sy = r.int(ch);
    seen[sy][sx] = true; grid[sy * 2 + 1][sx * 2 + 1] = 0; stack.push([sx, sy]);
    while (stack.length) {
      var top = stack[stack.length - 1], cx = top[0], cy = top[1], opts = [];
      for (var d = 0; d < 4; d++) {
        var nx = cx + DX[d], ny = cy + DY[d];
        if (nx >= 0 && ny >= 0 && nx < cw && ny < ch && !seen[ny][nx]) opts.push(d);
      }
      if (!opts.length) { stack.pop(); continue; }
      var dd = r.pick(opts), ax = cx + DX[dd], ay = cy + DY[dd];
      seen[ay][ax] = true;
      grid[cy * 2 + 1 + DY[dd]][cx * 2 + 1 + DX[dd]] = 0;
      grid[ay * 2 + 1][ax * 2 + 1] = 0;
      stack.push([ax, ay]);
    }
    // Knock out a few extra walls in bigger mazes so it is not a pure tree:
    // more loops means more junctions that look plausible.
    var loops = Math.floor(cw * ch / 10);
    for (var i = 0; i < loops; i++) {
      var wx = 1 + r.int(W - 2), wy = 1 + r.int(H - 2);
      if ((wx + wy) % 2 === 1 && grid[wy][wx] === 1) grid[wy][wx] = 0;
    }
    return grid;
  }

  function isOpen(m, x, y) {
    return x >= 0 && y >= 0 && x < m.W && y < m.H && m.grid[y][x] === 0;
  }
  function key(x, y) { return x + ',' + y; }

  /** Shortest route in blocks from start to exit (BFS). */
  function solve(m) {
    var prev = {}, q = [[m.start.x, m.start.y]], k0 = key(m.start.x, m.start.y);
    prev[k0] = null;
    while (q.length) {
      var p = q.shift();
      if (p[0] === m.exit.x && p[1] === m.exit.y) break;
      for (var d = 0; d < 4; d++) {
        var nx = p[0] + DX[d], ny = p[1] + DY[d], k = key(nx, ny);
        if (isOpen(m, nx, ny) && !(k in prev)) { prev[k] = p; q.push([nx, ny]); }
      }
    }
    var ke = key(m.exit.x, m.exit.y);
    if (!(ke in prev)) return null;
    var path = [], cur = [m.exit.x, m.exit.y];
    while (cur) { path.push({ x: cur[0], y: cur[1] }); cur = prev[key(cur[0], cur[1])]; }
    return path.reverse();
  }

  function headingOf(a, b) {
    for (var d = 0; d < 4; d++) if (a.x + DX[d] === b.x && a.y + DY[d] === b.y) return d;
    return -1;
  }

  /** Open headings out of (x, y), not counting the way back. */
  function exitsFrom(m, x, y, h) {
    var back = (h + 2) % 4, out = [];
    for (var d = 0; d < 4; d++) if (d !== back && isOpen(m, x + DX[d], y + DY[d])) out.push(d);
    return out;
  }

  /** Every spot with more than one way on, whichever way you come from: the only places a turn is planned. */
  function junctions(m) {
    var out = [];
    for (var y = 1; y < m.H - 1; y++) for (var x = 1; x < m.W - 1; x++) {
      if (!isOpen(m, x, y)) continue;
      var ways = 0;
      for (var d = 0; d < 4; d++) if (isOpen(m, x + DX[d], y + DY[d])) ways++;
      if (ways >= 3) out.push({ x: x, y: y });
    }
    return out;
  }

  /** The plan that escapes: one entry per junction decision and per obstacle. */
  function expectedPlan(m) {
    var plan = [], path = m.path, h = 0;
    for (var i = 1; i < path.length; i++) {
      var b = path[i], ob = m.obstacles[key(b.x, b.y)];
      if (ob) plan.push(OBSTACLES[ob].move);
      if (i === path.length - 1) break;
      var nh = headingOf(b, path[i + 1]);
      if (exitsFrom(m, b.x, b.y, h).length >= 2) {
        var rel = (nh - h + 4) % 4;
        plan.push(rel === 0 ? 'ahead' : rel === 1 ? 'right' : 'left');
      }
      h = nh;
    }
    return plan;
  }

  /** Connector blocks (between two cells, so a straight bit of corridor). */
  function isConnector(x, y) { return (x + y) % 2 === 1; }

  function placeObstacles(m, cfg, r) {
    var kinds = cfg.moves.filter(function (mv) { return MOVES[mv].obstacle; })
      .map(function (mv) { return MOVES[mv].obstacle; });
    m.obstacles = {};
    if (!kinds.length) return true;
    // On the route: connector blocks, at least one cell apart, never the entry or exit.
    var spots = [];
    for (var i = 2; i < m.path.length - 2; i++) if (isConnector(m.path[i].x, m.path[i].y)) spots.push(i);
    r.shuffle(spots);
    var chosen = [];
    for (var j = 0; j < spots.length && chosen.length < cfg.obstacles; j++) {
      var ok = chosen.every(function (c) { return Math.abs(c - spots[j]) > 2; });
      if (ok) chosen.push(spots[j]);
    }
    if (chosen.length < cfg.obstacles) return false;
    // Make sure each obstacle type in this level shows up at least once (newest first).
    var types = [];
    var extraKind = function () { return cfg.favor && r() < 0.6 ? cfg.favor : r.pick(kinds); };
    for (var t = 0; t < chosen.length; t++) types.push(t < kinds.length ? kinds[kinds.length - 1 - t] : extraKind());
    r.shuffle(types);
    chosen.forEach(function (idx, n) { m.obstacles[key(m.path[idx].x, m.path[idx].y)] = types[n]; });
    // Decoys in side passages so the map does not give the route away.
    var onPath = {};
    m.path.forEach(function (p) { onPath[key(p.x, p.y)] = true; });
    var off = [];
    for (var y = 1; y < m.H - 1; y++) for (var x = 1; x < m.W - 1; x++)
      if (m.grid[y][x] === 0 && isConnector(x, y) && !onPath[key(x, y)]) off.push({ x: x, y: y });
    r.shuffle(off);
    for (var d = 0; d < Math.min(cfg.decoys, off.length); d++) m.obstacles[key(off[d].x, off[d].y)] = extraKind();
    return true;
  }

  /**
   * Build the maze for a level. Retries seeds until the escape route has the
   * right number of decisions and only needs moves this level allows.
   */
  function makeMaze(cfg, seed) {
    var best = null, bestScore = Infinity;
    for (var attempt = 0; attempt < 400; attempt++) {
      var r = rng(seed * 7919 + attempt * 104729 + 1);
      var grid = carve(cfg.w, cfg.h, r);
      var W = cfg.w * 2 + 1, H = cfg.h * 2 + 1;
      var sx = r.int(cfg.w) * 2 + 1, ex = r.int(cfg.w) * 2 + 1;
      grid[H - 1][sx] = 0; grid[0][ex] = 0;
      var m = { W: W, H: H, grid: grid, cw: cfg.w, ch: cfg.h,
                start: { x: sx, y: H - 1 }, exit: { x: ex, y: 0 }, theme: cfg.theme, level: cfg.n };
      m.path = solve(m);
      if (!m.path) continue;
      if (!placeObstacles(m, cfg, r)) continue;
      m.plan = expectedPlan(m);
      var illegal = m.plan.some(function (mv) { return cfg.moves.indexOf(mv) < 0; });
      if (illegal) continue;
      var decs = m.plan.filter(function (mv) { return MOVES[mv].turn !== undefined; }).length;
      // Levels that introduce "straight" should actually need it once.
      if (cfg.moves.indexOf('ahead') >= 0 && cfg.n === 3 && m.plan.indexOf('ahead') < 0) continue;
      var miss = decs < cfg.dec[0] ? cfg.dec[0] - decs : decs > cfg.dec[1] ? decs - cfg.dec[1] : 0;
      if (miss === 0) { m.seed = seed; return m; }
      if (miss < bestScore) { bestScore = miss; best = m; }
    }
    if (best) best.seed = seed;
    return best;
  }

  // ---------------------------------------------------------------- run

  /**
   * Play a plan through the maze. Returns the list of animation steps and how
   * it ended. Steps:
   *   {k:'move', from, to, act?}  run in a straight line (act = jump/duck/... over an obstacle)
   *   {k:'turn', h0, h1}          turn on the spot
   *   {k:'wait'}                  stand still while the blade swings past
   *   {k:'win'} | {k:'scare', reason, at, step}
   */
  function simulate(m, plan) {
    var onPath = {};
    m.path.forEach(function (p) { onPath[key(p.x, p.y)] = true; });
    var steps = [], x = m.start.x, y = m.start.y, h = 0, pi = 0, guard = 0;
    function scare(reason, at, idx) {
      if (idx === undefined) idx = pi;
      steps.push({ k: 'scare', reason: reason, at: at, step: idx });
      return { ok: false, steps: steps, reason: reason, failedAt: idx, used: pi };
    }

    while (guard++ < 2000) {
      if (x === m.exit.x && y === m.exit.y) {
        steps.push({ k: 'move', from: { x: x, y: y }, to: { x: x, y: y - 1 } });
        steps.push({ k: 'win' });
        return { ok: true, steps: steps, used: pi, extra: plan.length - pi };
      }
      var nx = x + DX[h], ny = y + DY[h];
      if (!isOpen(m, nx, ny)) return scare('You ran into a dead end', { x: x, y: y, h: h }, Math.max(0, pi - 1));
      var ob = m.obstacles[key(nx, ny)];
      if (ob) {
        var mv = plan[pi];
        if (mv !== OBSTACLES[ob].move) {
          steps.push({ k: 'move', from: { x: x, y: y }, to: { x: x + DX[h] * 0.55, y: y + DY[h] * 0.55 }, act: mv && MOVES[mv].obstacle ? mv : null, bad: true });
          var why = !mv ? 'You ran out of moves at the ' + OBSTACLES[ob].name.toLowerCase()
                       : OBSTACLES[ob].fail + ' (you planned ' + MOVES[mv].label.toLowerCase() + ')';
          return scare(why, { x: nx, y: ny, h: h });
        }
        pi++;
        steps.push({ k: 'mark', uses: pi - 1 });
        if (ob === 'blade') steps.push({ k: 'wait', at: { x: nx, y: ny } });
        // Obstacles sit on straight connectors, so the block after it is straight on.
        steps.push({ k: 'move', from: { x: x, y: y }, to: { x: nx + DX[h], y: ny + DY[h] }, act: OBSTACLES[ob].move });
        x = nx + DX[h]; y = ny + DY[h];
      } else {
        steps.push({ k: 'move', from: { x: x, y: y }, to: { x: nx, y: ny } });
        x = nx; y = ny;
      }
      if (x === m.exit.x && y === m.exit.y) continue;
      var exits = exitsFrom(m, x, y, h);
      if (exits.length === 0) return scare('You ran into a dead end', { x: x, y: y, h: h }, Math.max(0, pi - 1));
      var nh;
      if (exits.length === 1) {
        nh = exits[0];
      } else {
        var want = plan[pi];
        if (!want) return scare('You ran out of moves at a junction', { x: x + DX[h], y: y + DY[h], h: h });
        if (MOVES[want].turn === undefined) return scare('You tried to ' + MOVES[want].label.toLowerCase() + ' at a junction', { x: x + DX[h], y: y + DY[h], h: h });
        pi++;
        steps.push({ k: 'mark', uses: pi - 1 });
        nh = (h + MOVES[want].turn) % 4;
        if (exits.indexOf(nh) < 0) {
          return scare('There is a wall ' + (MOVES[want].turn === 0 ? 'straight ahead' : 'on the ' + want), { x: x + DX[nh], y: y + DY[nh], h: nh, wall: true }, pi - 1);
        }
      }
      if (nh !== h) { steps.push({ k: 'turn', h0: h, h1: nh, at: { x: x, y: y } }); h = nh; }
      // Took a branch off the escape route: something is waiting down there.
      if (!onPath[key(x + DX[h], y + DY[h])]) {
        steps.push({ k: 'move', from: { x: x, y: y }, to: { x: x + DX[h] * 0.8, y: y + DY[h] * 0.8 } });
        return scare('Wrong way!', { x: x + DX[h] * 2, y: y + DY[h] * 2, h: h }, pi - 1);
      }
    }
    return scare('You got lost', { x: x, y: y, h: h }, Math.max(0, pi - 1));
  }

  // ---------------------------------------------------------------- scoring

  /**
   * Points for clearing a level.
   * base: 100 per planned move, times the level number.
   * memory bonus: up to 3x base, shrinking to 0 as viewing time reaches the level's limit.
   * flawless: +50% of base if no tries were lost on this maze.
   */
  function score(cfg, planLen, viewSeconds, fails) {
    var base = 100 * planLen * cfg.n;
    var frac = Math.max(0, Math.min(1, 1 - viewSeconds / cfg.view));
    var memory = Math.round(base * 3 * frac);
    var flawless = fails === 0 ? Math.round(base * 0.5) : 0;
    return { base: base, memory: memory, flawless: flawless, total: base + memory + flawless, frac: frac };
  }

  var START_LIVES = 3;

  // ---------------------------------------------------------------- party relay

  /**
   * Split a route's plan into relay legs, one per runner, as evenly as possible
   * (earlier legs get the extra move). With more runners than moves some runners
   * sit this maze out. `first` says who runs the first leg, so the start rotates
   * from maze to maze. Returns [{p: runner index, from: first plan index, n: moves}].
   */
  function relayLegs(planLen, runners, first) {
    var k = Math.max(1, Math.min(runners, planLen)), legs = [], from = 0;
    var base = Math.floor(planLen / k), extra = planLen - base * k;
    for (var i = 0; i < k; i++) {
      var n = base + (i < extra ? 1 : 0);
      legs.push({ p: ((first || 0) + i) % runners, from: from, n: n });
      from += n;
    }
    return legs;
  }

  /** Which leg a plan index belongs to (indexes past the end count as the last leg). */
  function legOf(legs, i) {
    for (var j = 0; j < legs.length; j++) if (i < legs[j].from + legs[j].n) return j;
    return legs.length - 1;
  }

  root.MJ = {
    WORLDS: WORLDS, LEVELS_PER_WORLD: LEVELS_PER_WORLD,
    rng: rng, DX: DX, DY: DY, MOVES: MOVES, MOVE_ORDER: MOVE_ORDER, OBSTACLES: OBSTACLES,
    THEMES: THEMES, LEVELS: LEVELS, levelConfig: levelConfig, tallConfig: tallConfig, makeMaze: makeMaze,
    solve: solve, expectedPlan: expectedPlan, simulate: simulate, score: score,
    exitsFrom: exitsFrom, junctions: junctions, isOpen: isOpen, key: key, START_LIVES: START_LIVES,
    relayLegs: relayLegs, legOf: legOf
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MJ;
})(typeof window !== 'undefined' ? window : globalThis);
