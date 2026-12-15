/*
 * Memory Heist: game rules.
 *
 * No DOM in this file, so Node can load it for tests (tests/rules.test.js).
 * The browser loads it as a plain <script> and gets a global `MH`.
 *
 * The vault is a tile grid. y points down. Directions: 0 = north, 1 = east,
 * 2 = south, 3 = west. Camera angles are in degrees, 0 = east, 90 = south.
 *
 * Time runs in ticks of 0.1 s. The peek shows ticks -peek..0 with the lights
 * on; the lights go out at tick 0 and the world just keeps moving, so the last
 * thing you saw is what happens next.
 */
(function (root) {
  'use strict';

  var TICK = 0.1;          // seconds per tick
  var WALK = 3;            // ticks per tile, walking (silent)
  var RUN = 2;             // ticks per tile, running (guards hear it)
  var HEAR = 6;            // tiles: how far guards hear running
  var ALERT = 25;          // ticks a guard stops and stares after hearing you
  var FLASH = 10;          // ticks a flashbulb lights the vault
  var FLASHES = 2;         // flashbulbs per vault
  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

  function mod(a, n) { return ((a % n) + n) % n; }

  // ---------------------------------------------------------------- parsing

  function line(a, b) {
    var out = [], x = a[0], y = a[1];
    var sx = Math.sign(b[0] - a[0]), sy = Math.sign(b[1] - a[1]);
    if (sx && sy) throw new Error('lines must be straight: ' + a + ' -> ' + b);
    out.push([x, y]);
    while (x !== b[0] || y !== b[1]) { x += sx; y += sy; out.push([x, y]); }
    return out;
  }

  function dirOf(a, b) {
    if (b[0] > a[0]) return 1;
    if (b[0] < a[0]) return 3;
    if (b[1] > a[1]) return 2;
    return 0;
  }

  // Expand a guard's waypoints into one tile per step, plus the way it faces.
  function guardRoute(g) {
    var pts = g.path, tiles = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var seg = line(pts[i], pts[i + 1]);
      if (i > 0) seg.shift();
      tiles = tiles.concat(seg);
    }
    if (g.mode === 'loop') {
      var back = line(pts[pts.length - 1], pts[0]);
      back.shift(); back.pop();
      tiles = tiles.concat(back);
    } else {
      // ping-pong: walk back the same way
      for (var j = tiles.length - 2; j > 0; j--) tiles.push(tiles[j]);
    }
    var route = tiles.map(function (t, k) {
      var next = tiles[(k + 1) % tiles.length];
      var d = (next[0] === t[0] && next[1] === t[1]) ? 2 : dirOf(t, next);
      return { x: t[0], y: t[1], dir: d };
    });
    return route;
  }

  function parseLevel(def, index) {
    var map = def.map, h = map.length, w = map[0].length;
    var grid = [], start = null, pedestals = [], gems = [];
    for (var y = 0; y < h; y++) {
      if (map[y].length !== w) throw new Error(def.name + ': row ' + y + ' has the wrong width');
      var row = [];
      for (var x = 0; x < w; x++) {
        var c = map[y][x];
        row.push(c === '#' ? 1 : 0);
        if (c === 'S') start = { x: x, y: y };
        if (c === 'L') pedestals.push({ x: x, y: y, real: true });
        if (c === 'P') pedestals.push({ x: x, y: y, real: false });
        if (c === 'g') gems.push({ x: x, y: y });
      }
      grid.push(row);
    }
    if (!start) throw new Error(def.name + ': no start');
    var lv = {
      index: index || 0,
      name: def.name, tip: def.tip || '', peek: def.peek || 3,
      w: w, h: h, grid: grid, start: start, pedestals: pedestals, gems: gems,
      guards: (def.guards || []).map(function (g) {
        return { route: guardRoute(g), tpt: g.tpt || 5, offset: g.offset || 0, range: g.range || 3, path: g.path, mode: g.mode || 'pingpong' };
      }),
      lasers: (def.lasers || []).map(function (l) {
        return { tiles: line(l.from, l.to), period: l.period, on: l.on, offset: l.offset || 0, from: l.from, to: l.to };
      }),
      cameras: (def.cameras || []).map(function (c) {
        return { x: c.at[0], y: c.at[1], a0: c.from, a1: c.to, period: c.period, range: c.range || 5, half: c.half || 20 };
      })
    };
    return lv;
  }

  // ---------------------------------------------------------------- hazards

  function isWall(lv, x, y) {
    return x < 0 || y < 0 || x >= lv.w || y >= lv.h || lv.grid[y][x] === 1;
  }

  // Line of sight between tile centres. The tiles at both ends don't block.
  function los(lv, x0, y0, x1, y1) {
    var dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 4);
    for (var i = 1; i < n; i++) {
      var tx = Math.round(x0 + dx * i / n), ty = Math.round(y0 + dy * i / n);
      if ((tx !== x0 || ty !== y0) && (tx !== x1 || ty !== y1) && isWall(lv, tx, ty)) return false;
    }
    return true;
  }

  // Where a guard stands after `pc` ticks of patrolling.
  function guardAt(g, pc) {
    var n = g.route.length;
    return g.route[mod(Math.floor((pc + g.offset) / g.tpt), n)];
  }

  function laserOn(l, t) { return mod(t + l.offset, l.period) < l.on; }

  // Triangle wave between a0 and a1.
  function cameraAngle(c, t) {
    var p = mod(t, c.period) / c.period;
    var k = p < 0.5 ? p * 2 : 2 - p * 2;
    return c.a0 + (c.a1 - c.a0) * k;
  }

  function guardSees(lv, gx, gy, dir, range, x, y) {
    if (gx === x && gy === y) return true;
    var dx = x - gx, dy = y - gy;
    var fwd = dx * DX[dir] + dy * DY[dir];
    var lat = Math.abs(dx * DY[dir] - dy * DX[dir]);
    if (fwd < 1 || fwd > range || lat > Math.floor(fwd / 2)) return false;
    return los(lv, gx, gy, x, y);
  }

  function cameraSees(lv, c, ang, x, y) {
    var dx = x - c.x, dy = y - c.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d === 0 || d > c.range + 0.01) return false;
    var a = Math.atan2(dy, dx) * 180 / Math.PI;
    var diff = Math.abs(mod(a - ang + 180, 360) - 180);
    // close tiles get a little extra width so the cone has no holes
    if (diff > c.half + 25 / d) return false;
    return los(lv, c.x, c.y, x, y);
  }

  // Guard positions for a world (or plain patrol when `world` is null).
  function guardStates(lv, t, world) {
    return lv.guards.map(function (g, i) {
      var st = world ? world.guards[i] : null;
      var pc = st ? st.pc : t;
      var p = guardAt(g, pc);
      var dir = (st && st.alertUntil > t) ? st.alertDir : p.dir;
      return { x: p.x, y: p.y, dir: dir, alert: !!(st && st.alertUntil > t) };
    });
  }

  // Who spots a thief standing on (x, y) at tick t? null if nobody.
  function spottedBy(lv, t, x, y, world) {
    var gs = guardStates(lv, t, world);
    for (var i = 0; i < gs.length; i++) {
      if (guardSees(lv, gs[i].x, gs[i].y, gs[i].dir, lv.guards[i].range, x, y)) return { kind: 'guard', index: i };
    }
    for (var j = 0; j < lv.lasers.length; j++) {
      var l = lv.lasers[j];
      if (!laserOn(l, t)) continue;
      for (var k = 0; k < l.tiles.length; k++) if (l.tiles[k][0] === x && l.tiles[k][1] === y) return { kind: 'laser', index: j };
    }
    for (var m = 0; m < lv.cameras.length; m++) {
      if (cameraSees(lv, lv.cameras[m], cameraAngle(lv.cameras[m], t), x, y)) return { kind: 'camera', index: m };
    }
    for (var p = 0; p < lv.pedestals.length; p++) {
      var pd = lv.pedestals[p];
      if (!pd.real && pd.x === x && pd.y === y) return { kind: 'decoy', index: p };
    }
    return null;
  }

  // ---------------------------------------------------------------- world

  function newWorld(lv) {
    var t = -Math.round(lv.peek / TICK);
    return {
      t: t,
      guards: lv.guards.map(function () { return { pc: t, alertUntil: -1e9, alertDir: 0 }; }),
      player: { x: lv.start.x, y: lv.start.y, dir: 0, moveLeft: 0, moveLen: 0, fromX: lv.start.x, fromY: lv.start.y, running: false },
      hasLoot: false, gems: {}, gemCount: 0,
      flashes: FLASHES, flashUntil: -1e9,
      caught: null, escaped: false, events: []
    };
  }

  function lightsOn(world) { return world.t < 0 || world.t < world.flashUntil || !!world.caught; }

  // Start a step. Returns true when the thief starts moving.
  function tryMove(lv, world, dir, run) {
    var p = world.player;
    if (world.t < 0 || world.caught || world.escaped || p.moveLeft > 0) return false;
    p.dir = dir;
    var nx = p.x + DX[dir], ny = p.y + DY[dir];
    if (isWall(lv, nx, ny)) return false;
    p.fromX = p.x; p.fromY = p.y;
    p.x = nx; p.y = ny;
    p.running = !!run;
    p.moveLen = p.moveLeft = run ? RUN : WALK;
    world.events.push({ type: run ? 'run' : 'step', x: nx, y: ny });
    if (run) {
      lv.guards.forEach(function (g, i) {
        var st = world.guards[i], gp = guardAt(g, st.pc);
        var dx = nx - gp.x, dy = ny - gp.y;
        if (dx * dx + dy * dy <= HEAR * HEAR) {
          if (st.alertUntil <= world.t) world.events.push({ type: 'heard', index: i, x: gp.x, y: gp.y });
          st.alertUntil = world.t + ALERT;
          st.alertDir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        }
      });
    }
    return true;
  }

  function useFlash(world) {
    if (world.t < 0 || world.flashes <= 0 || world.caught || world.escaped || world.t < world.flashUntil) return false;
    world.flashes--;
    world.flashUntil = world.t + FLASH;
    world.events.push({ type: 'flash' });
    return true;
  }

  // Advance one tick.
  function tick(lv, world) {
    if (world.caught || world.escaped) return;
    world.t++;
    var t = world.t;
    lv.guards.forEach(function (g, i) {
      var st = world.guards[i];
      if (st.alertUntil > t) return; // standing still, staring
      var before = guardAt(g, st.pc);
      st.pc++;
      var after = guardAt(g, st.pc);
      if (before.x !== after.x || before.y !== after.y) world.events.push({ type: 'guardStep', index: i, x: after.x, y: after.y });
    });
    var p = world.player;
    if (p.moveLeft > 0) p.moveLeft--;
    if (t <= 0) return;

    var who = spottedBy(lv, t, p.x, p.y, world);
    if (who) { world.caught = who; world.events.push({ type: 'caught', by: who }); return; }

    if (p.moveLeft === 0) {
      for (var i = 0; i < lv.pedestals.length; i++) {
        var pd = lv.pedestals[i];
        if (pd.real && !world.hasLoot && pd.x === p.x && pd.y === p.y) { world.hasLoot = true; world.events.push({ type: 'loot' }); }
      }
      for (var j = 0; j < lv.gems.length; j++) {
        var gm = lv.gems[j];
        if (!world.gems[j] && gm.x === p.x && gm.y === p.y) { world.gems[j] = true; world.gemCount++; world.events.push({ type: 'gem', index: j }); }
      }
      if (world.hasLoot && p.x === lv.start.x && p.y === lv.start.y) { world.escaped = true; world.events.push({ type: 'escaped' }); }
    }
  }

  // ---------------------------------------------------------------- solver

  // Fastest silent route (walking + waiting) from the start, via the loot,
  // back to the start, with the lights out from tick 0. Returns the number of
  // ticks and the moves (-1 = wait a tick), or null when there is no way.
  function solve(lv, maxT) {
    maxT = maxT || 1500;
    var W = lv.w, H = lv.h, cells = W * H;
    var seen = new Uint8Array(cells * 2 * (maxT + 1));
    var danger = []; // danger[t] = Uint8Array(cells)
    function bad(t, x, y) {
      if (!danger[t]) {
        var d = new Uint8Array(cells);
        for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) if (!lv.grid[yy][xx] && spottedBy(lv, t, xx, yy, null)) d[yy * W + xx] = 1;
        danger[t] = d;
      }
      return danger[t][y * W + x] === 1;
    }
    var loot = lv.pedestals.filter(function (p) { return p.real; })[0];
    var q = [{ x: lv.start.x, y: lv.start.y, l: 0, t: 0, prev: null, mv: null }], head = 0;
    while (head < q.length) {
      var s = q[head++];
      if (s.l && s.x === lv.start.x && s.y === lv.start.y) {
        var moves = [];
        for (var n = s; n.prev; n = n.prev) moves.unshift(n.mv);
        return { ticks: s.t, moves: moves };
      }
      for (var a = -1; a < 4; a++) {
        var nx = s.x, ny = s.y, dt = 1;
        if (a >= 0) { nx += DX[a]; ny += DY[a]; dt = WALK; if (isWall(lv, nx, ny)) continue; }
        var nt = s.t + dt;
        if (nt > maxT) continue;
        var ok = true;
        for (var tt = s.t + 1; tt <= nt && ok; tt++) if (bad(tt, nx, ny)) ok = false;
        if (!ok) continue;
        var nl = s.l || (nx === loot.x && ny === loot.y ? 1 : 0);
        var key = ((nt * 2 + nl) * cells) + ny * W + nx;
        if (seen[key]) continue;
        seen[key] = 1;
        q.push({ x: nx, y: ny, l: nl, t: nt, prev: s, mv: a });
      }
    }
    return null;
  }

  // ---------------------------------------------------------------- scoring

  function par(lv) {
    var s = solve(lv);
    return s ? Math.ceil(s.ticks * TICK * 1.5) + 6 : 120;
  }

  // result: { seconds, gems, flashesUsed, catches, gemTotal, par }
  function score(r) {
    var timeBonus = Math.max(0, Math.round((r.par - r.seconds) * 20));
    var total = 1000 + 150 * r.gems + timeBonus - 200 * r.flashesUsed - 250 * r.catches;
    var stars = 1;
    if (r.catches === 0) stars = 2;
    if (r.catches === 0 && r.flashesUsed === 0 && r.gems === r.gemTotal) stars = 3;
    return { total: Math.max(100, total), timeBonus: timeBonus, stars: stars };
  }

  root.MH = {
    TICK: TICK, WALK: WALK, RUN: RUN, HEAR: HEAR, FLASH: FLASH, FLASHES: FLASHES, DX: DX, DY: DY,
    parseLevel: parseLevel, guardRoute: guardRoute, guardAt: guardAt, guardStates: guardStates,
    laserOn: laserOn, cameraAngle: cameraAngle, guardSees: guardSees, cameraSees: cameraSees,
    spottedBy: spottedBy, isWall: isWall, los: los,
    newWorld: newWorld, tryMove: tryMove, useFlash: useFlash, tick: tick, lightsOn: lightsOn,
    solve: solve, par: par, score: score
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MH;
})(typeof window !== 'undefined' ? window : globalThis);
