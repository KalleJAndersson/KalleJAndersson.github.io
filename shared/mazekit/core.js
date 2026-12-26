/* mazekit/core.js: the rules that the bomb maze games share (kernelpanic, todyefor). No DOM, so Node can test it.
 *
 * A board of W x H tiles with a pillar on every odd/odd tile (or where the game wants them). Players walk along the rows and columns, put
 * down things that go off in a cross, and the game's own rules say what the blast does. A game gives `rules`:
 *   fuse, blast (seconds)       time until it goes off, and how long the cross is dangerous
 *   ownSafe                     true: your own blast does nothing to you
 *   setup(g)                    after the board is made
 *   burst(g, flame)             a cross has just appeared; settle(g, flame) when it is gone
 *   hit(g, p, flame)            a player stands in it
 *   pace(g, p)                  speed factor; step(g, p, i): a player is in the middle of tile i
 *   tick(g, dt)                 every step; ends the round with Maze.end(g, winners)
 *   board(g)                    the tiles with a pillar, for a board of its own; clear: free steps round every start
 *   reach(g, i, power)          the tiles of a blast, when it is not a cross
 *   free                        true: people walk in eight directions, not along rows and columns
 *   bare(g, i)                  no crate on tile i; fuseAt(g, i): another fuse there
 *   belt(g, i)                  a moving walkway on tile i: 0 down, 1 right, 2 up, 3 left (else undefined)
 *   sees(g, p, b)               false: computer player p does not know about b yet
 *   worth(g, p, cells)          for computer players: how good a blast over these tiles would be
 *   like(g, p, i)               for computer players: how good it is just to stand on tile i
 * Everything a phone needs to draw goes through pack() and unpack(). */
(function (root) {
  'use strict';
  var W = 11, H = 13, N = W * H, FLOOR = 0, PILLAR = 1, CRATE = 2, SOFT = 3, SOLID = 4, STEP = 1 / 40;
  var DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  var STARTS = [[0, 0], [10, 12], [10, 0], [0, 12], [0, 6], [10, 6]];

  var BELT = 0.9;      // tiles a second on a moving walkway

  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function at(p) { return Math.round(p.y) * W + Math.round(p.x); }
  function bombAt(g, i) { for (var k = 0; k < g.B.length; k++) if (g.B[k].i === i) return g.B[k]; return null; }

  /* seats: [{ skill: undefined for a person, 0 to 1 for a computer player }], opts: { seed, crates (share of the free tiles), solo, ready } */
  function newGame(rules, seats, opts) {
    opts = opts || {};
    var g = { rules: rules, place: opts.place, t: [], paint: [], P: [], B: [], F: [], I: {}, fall: [], ev: [], time: 0, ready: opts.ready === undefined ? 3 : opts.ready, left: rules.time, over: false, winners: [], solo: !!opts.solo, rnd: rng(opts.seed || 1) };
    var i, x, y, share = opts.crates === undefined ? 0.62 : opts.crates;
    for (i = 0; i < N; i++) { x = i % W; y = (i / W) | 0; g.t.push(x % 2 && y % 2 ? PILLAR : FLOOR); g.paint.push(-1); }
    if (rules.board) { g.t.fill(FLOOR); rules.board(g).forEach(function (j) { g.t[j] = PILLAR; }); }
    // The board looks the same from both ends, so nobody gets a better corner.
    for (i = 0; i <= (N - 1) / 2; i++) {
      x = i % W; y = (i / W) | 0;
      if (g.t[i] === PILLAR || STARTS.some(function (s) { return Math.abs(s[0] - x) + Math.abs(s[1] - y) < (rules.clear || 2); })) continue;
      if (rules.bare && rules.bare(g, i)) continue;
      if (g.rnd() < share) g.t[i] = g.t[N - 1 - i] = CRATE;
    }
    var turn = Math.floor(g.rnd() * 4);      // who starts in which corner; two players always get opposite ones
    seats.forEach(function (s, k) {
      var at = STARTS[k < 4 ? k ^ turn : 4 + ((k ^ turn) & 1)];
      g.P.push({ i: k, x: at[0], y: at[1], dx: 0, dy: 0, sx: 0, sy: 0, face: 0, walk: false, want: 0, out: false, bird: 0, max: 1, power: 2, speed: 3.5, live: 0, stun: 0, safe: 0, ate: 0, kos: 0,
        skill: s.skill, think: 0, tile: -1, bad: {}, person: s.skill === undefined });
    });
    if (rules.setup) rules.setup(g);
    return g;
  }
  function end(g, winners) { if (g.over) return; g.over = true; g.winners = winners; g.ev.push({ e: 'over' }); }

  // ---------- walking ----------
  function open(g, p, x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    var i = y * W + x, t = g.t[i];
    if (t === PILLAR || t === CRATE || t === SOLID) return false;
    return i === at(p) || !bombAt(g, i);
  }
  // One push in a direction. Slides round corners by itself; false when there is a wall.
  function go(g, p, dx, dy, dist) {
    var a = dx ? 'x' : 'y', b = dx ? 'y' : 'x', d = dx || dy, ca = Math.round(p[a]), cb = Math.round(p[b]), off = p[b] - cb;
    function free(ta, tb) { return dx ? open(g, p, ta, tb) : open(g, p, tb, ta); }
    var ahead = free(ca + d, cb), room = (ca - p[a]) * d > 0.001;
    if (ahead || room) {
      var m = Math.min(dist, Math.abs(off)); p[b] -= Math.sign(off) * m; if (Math.abs(p[b] - cb) < 0.001) p[b] = cb;
      p[a] += d * (dist - m);
      if (!ahead && (p[a] - ca) * d > 0) p[a] = ca;
      return true;
    }
    if (Math.abs(off) > 0.12) {
      var s = Math.sign(off), side = cb + s;
      if (free(ca, side) && free(ca + d, side)) { p[b] += s * Math.min(dist, Math.abs(side - p[b])); return true; }
    }
    return false;
  }
  // Eight directions, one axis at a time. A player is a box of 2 x HALF; only a tile it is about to enter can stop it,
  // so nobody gets stuck on a balloon they are still standing beside. A corner that is just touched pushes it aside.
  var HALF = 0.3;
  function slide(g, p, a, d, dist, aside) {
    var b = a === 'x' ? 'y' : 'x', edge = p[a] + d * HALF, was = Math.round(edge), now = Math.round(edge + d * dist);
    function shut(tb) { return !(a === 'x' ? open(g, p, now, tb) : open(g, p, tb, now)); }
    if (now === was) { p[a] += d * dist; return true; }
    var lo = Math.round(p[b] - HALF), hi = Math.round(p[b] + HALF), l = shut(lo), h = shut(hi);
    if (!l && !h) { p[a] += d * dist; return true; }
    p[a] = now - d * (0.501 + HALF);
    if (aside && l !== h) slide(g, p, b, l ? 1 : -1, dist, false);
    return aside && l !== h;
  }
  function roam(g, p, dist) {
    var x = p.dx || p.sx, y = p.dy || p.sy, k = x && y ? dist * 0.7071 : dist, a = false, b = false;
    if (x) a = slide(g, p, 'x', x, k, !y); if (y) b = slide(g, p, 'y', y, k, !x);
    p.x = Math.max(0, Math.min(W - 1, p.x)); p.y = Math.max(0, Math.min(H - 1, p.y));
    return a || b;
  }
  function face(p, dx, dy) { p.face = dy > 0 ? 0 : dx > 0 ? 1 : dy < 0 ? 2 : 3; }
  function walk(g, p, dt) {
    stride(g, p, dt);
    var d = !p.out && g.rules.belt ? g.rules.belt(g, at(p)) : undefined;
    // The walkway takes along whoever stands on it, but never pulls back somebody who is stepping off.
    if (d !== undefined && Math.abs(DIRS[d][0] ? p.y - Math.round(p.y) : p.x - Math.round(p.x)) < 0.001) go(g, p, DIRS[d][0], DIRS[d][1], BELT * dt);
  }
  function stride(g, p, dt) {
    p.walk = false;
    if (p.stun > 0 || (!p.dx && !p.dy)) return;
    if (p.out) {      // a bird: straight over everything
      p.x = Math.max(0, Math.min(W - 1, p.x + p.dx * 4.2 * dt)); p.y = Math.max(0, Math.min(H - 1, p.y + p.dy * 4.2 * dt)); p.walk = true; face(p, p.dx, p.dy); return;
    }
    var dist = p.speed * (g.rules.pace ? g.rules.pace(g, p) : 1) * dt;
    if (g.rules.free) { p.walk = roam(g, p, dist); face(p, p.dx, p.dy); return; }
    if (go(g, p, p.dx, p.dy, dist)) { p.walk = true; face(p, p.dx, p.dy); }
    else if ((p.sx || p.sy) && go(g, p, p.sx, p.sy, dist)) { p.walk = true; face(p, p.sx, p.sy); }
    else face(p, p.dx, p.dy);
  }

  // ---------- things that go off ----------
  function reach(g, i, power) {
    if (g.rules.reach) return g.rules.reach(g, i, power);
    var out = [i], x = i % W, y = (i / W) | 0;
    DIRS.forEach(function (d) {
      for (var k = 1; k <= power; k++) {
        var tx = x + d[0] * k, ty = y + d[1] * k, j = ty * W + tx;
        if (tx < 0 || ty < 0 || tx >= W || ty >= H || g.t[j] === PILLAR || g.t[j] === SOLID) return;
        out.push(j);
        if (g.t[j] !== FLOOR) return;
      }
    });
    return out;
  }
  function fuse(g, i) { return g.rules.fuseAt ? g.rules.fuseAt(g, i) : g.rules.fuse; }
  // The next tile along the walkway, or -1 when something is in the way.
  function along(g, i) {
    var d = g.rules.belt ? g.rules.belt(g, i) : undefined; if (d === undefined) return -1;
    var x = i % W + DIRS[d][0], y = ((i / W) | 0) + DIRS[d][1], j = y * W + x;
    return x < 0 || y < 0 || x >= W || y >= H || g.t[j] !== FLOOR || bombAt(g, j) ? -1 : j;
  }
  function ride(g, b, dt) {      // ox, oy: how far it is from the middle of its tile
    var d = g.rules.belt(g, b.i), m = BELT * dt, j; if (d === undefined) return;
    if (!b.off) { b.ox = Math.sign(b.ox) * Math.max(0, Math.abs(b.ox) - m); b.oy = Math.sign(b.oy) * Math.max(0, Math.abs(b.oy) - m); if (!b.ox && !b.oy && along(g, b.i) >= 0) b.off = true; return; }
    j = along(g, b.i); if (j < 0) { b.off = false; return; }
    b.ox += DIRS[d][0] * m; b.oy += DIRS[d][1] * m;
    if (Math.abs(b.ox) + Math.abs(b.oy) >= 0.5) { b.i = j; b.ox = -DIRS[d][0] * 0.5; b.oy = -DIRS[d][1] * 0.5; b.off = false; }
  }
  // Where one that goes off in t seconds will be by then.
  function later(g, i, t) { for (var n = g.rules.belt ? Math.floor(t * BELT + 0.5) : 0; n > 0; n--) { var j = along(g, i); if (j < 0) break; i = j; } return i; }
  function drop(g, p) {
    var i = at(p);
    if (g.over || g.ready > 0 || p.stun > 0 || bombAt(g, i) || g.t[i] === PILLAR || g.t[i] === CRATE || g.t[i] === SOLID) return false;
    if (p.out) { if (!p.person || p.bird > 0) return false; p.bird = 6; }
    else if (p.live >= p.max) return false;
    else p.live++;
    if (g.t[i] === SOFT) g.t[i] = FLOOR;
    var b = { i: i, by: p.i, own: p.i, ox: 0, oy: 0, t: fuse(g, i), power: p.out ? 1 : p.power, bird: p.out, seen: g.P.map(function (q) { return q.person ? 0 : g.time + (1 - q.skill) * g.rnd() * 2.6; }) };
    b.seen[p.i] = 0;
    g.B.push(b); g.ev.push({ e: 'drop', i: i, p: p.i });
    return true;
  }
  // One that is set off by another one belongs to whoever set it off.
  function explode(g, b, by) {
    var k = g.B.indexOf(b); if (k < 0) return;
    g.B.splice(k, 1);
    if (!b.bird) g.P[b.own].live--;
    var stolen = by !== undefined && by !== b.by; if (stolen) b.by = by;
    var cells = reach(g, b.i, b.power), f = { cells: cells, by: b.by, at: b.i, t: g.rules.blast, was: cells.map(function (i) { return g.t[i]; }) };
    cells.forEach(function (i) { if (g.t[i] === CRATE) g.ev.push({ e: 'crate', i: i }); if (g.t[i] !== FLOOR) g.t[i] = FLOOR; });
    g.F.push(f); g.ev.push({ e: 'boom', i: b.i, p: b.by, s: stolen ? 1 : 0 });
    if (g.rules.burst) g.rules.burst(g, f);
    g.B.slice().forEach(function (o) { if (cells.indexOf(o.i) >= 0) explode(g, o, b.by); });
  }
  function hot(g, i, but) { return g.F.some(function (f) { return f !== but && f.cells.indexOf(i) >= 0; }); }

  // ---------- computer players ----------
  // When each tile becomes dangerous for p: seconds from now, Infinity for never.
  function danger(g, p, extra) {
    var T = [], bombs = [], i, k, m;
    for (i = 0; i < N; i++) T.push(Infinity);
    g.B.forEach(function (b) { if (b.seen[p.i] > g.time || (g.rules.sees && !g.rules.sees(g, p, b))) return; var i = later(g, b.i, b.t); bombs.push({ i: i, t: b.t, by: b.by, c: reach(g, i, b.power) }); });
    if (extra) bombs.push(extra);
    for (var turn = 0, more = true; more && turn < 8; turn++) {
      more = false;
      for (k = 0; k < bombs.length; k++) for (m = 0; m < bombs.length; m++) if (bombs[m].t > bombs[k].t && bombs[k].c.indexOf(bombs[m].i) >= 0) { bombs[m].t = bombs[k].t; bombs[m].by = bombs[k].by; more = true; }
    }
    bombs.forEach(function (b) { if (g.rules.ownSafe && b.by === p.i) return; b.c.forEach(function (j) { T[j] = Math.min(T[j], b.t); }); });
    g.F.forEach(function (f) { if (g.rules.ownSafe && f.by === p.i) return; f.cells.forEach(function (j) { T[j] = 0; }); });
    g.fall.forEach(function (f) { T[f.i] = Math.min(T[f.i], f.t); });
    return T;
  }
  // The quickest way from where p stands to every tile it can reach without being hit.
  function ways(g, p, T) {
    var from = at(p), dist = {}, prev = {}, todo = [from], done = {}, speed = p.speed;
    dist[from] = 0;
    while (todo.length) {
      var b = 0, k; for (k = 1; k < todo.length; k++) if (dist[todo[k]] < dist[todo[b]]) b = k;
      var i = todo.splice(b, 1)[0]; if (done[i]) continue; done[i] = true;
      for (k = 0; k < 4; k++) {
        var x = i % W + DIRS[k][0], y = ((i / W) | 0) + DIRS[k][1], j = y * W + x;
        if (done[j] || !open(g, p, x, y)) continue;
        var step = (g.t[j] === SOFT ? 1.9 : 1) / speed, d = dist[i] + step;
        if (T[j] < d + 0.3 && T[j] + g.rules.blast > d - step) continue;       // it goes off while we are there
        if (dist[j] === undefined || d < dist[j]) { dist[j] = d; prev[j] = i; todo.push(j); }
      }
    }
    return { from: from, dist: dist, prev: prev };
  }
  function first(w, to) { while (w.prev[to] !== undefined && w.prev[to] !== w.from) to = w.prev[to]; return to; }
  function best(w, score) {
    var top = -Infinity, pick = -1;
    Object.keys(w.dist).forEach(function (k) { var s = score(+k, w.dist[k]); if (s > top) { top = s; pick = +k; } });
    return pick;
  }
  // Would this one leave somebody close by with nowhere to go? Only the better computer players look.
  function traps(g, p, bomb) {
    if (g.rnd() > p.skill) return false;
    return g.P.some(function (q) {
      if (q === p || q.out || Math.abs(q.x - p.x) + Math.abs(q.y - p.y) > 4.5) return false;
      var T = danger(g, p, Object.assign({}, bomb)), w = ways(g, q, T);
      return !Object.keys(w.dist).some(function (i) { return T[i] === Infinity; });
    });
  }
  function think(g, p) {
    var T = danger(g, p), w = ways(g, p, T), here = w.from, goal;
    p.go = here;
    if (T[here] < Infinity) {
      goal = best(w, function (i, d) { return T[i] === Infinity ? -d + 0.05 * g.rnd() : -Infinity; });
      if (goal < 0 || T[goal] < Infinity) goal = best(w, function (i) { return T[i]; });
      if (goal >= 0) p.go = first(w, goal);
      return;
    }
    if (p.live < p.max && !bombAt(g, here)) {
      var wait = fuse(g, here), spot = later(g, here, wait), cells = reach(g, spot, p.power), worth = g.rules.worth(g, p, cells);
      if (!g.rules.ownSafe && traps(g, p, { i: spot, t: wait, by: p.i, c: cells })) worth += 10;
      if (worth >= 1 && g.rnd() < 0.35 + p.skill * 0.65) {
        var T2 = danger(g, p, { i: spot, t: wait, by: p.i, c: cells }), w2 = ways(g, p, T2);
        var hide = best(w2, function (i, d) { return T2[i] === Infinity ? -d : -Infinity; });
        if (hide >= 0 && T2[hide] === Infinity && drop(g, p)) { p.go = first(w2, hide); return; }
        p.bad[here] = g.time + 4;       // nowhere to hide from here: try another spot
      }
    }
    var was = p.goal;
    goal = best(w, function (i, d) {
      if (T[i] < Infinity) return -Infinity;
      var v = g.rules.like(g, p, i) + (p.live < p.max && !(p.bad[i] > g.time) ? Math.min(g.rules.cap || 6, g.rules.worth(g, p, reach(g, i, p.power))) : 0);
      return v / (0.7 + d) + (i === was ? 0.25 : 0) + g.rnd() * 0.3 * (1.2 - p.skill);
    });
    p.goal = goal;
    if (goal >= 0) p.go = first(w, goal);
  }
  function steer(g, p, dt) {
    p.think -= dt; var here = at(p);
    if (p.think <= 0 || here !== p.tile) { p.tile = here; p.think = 0.13 + (1 - p.skill) * 0.3; think(g, p); }
    p.sx = p.sy = 0;
    var dx = p.go % W - p.x, dy = ((p.go / W) | 0) - p.y;
    if (Math.abs(dx) < 0.04 && Math.abs(dy) < 0.04) { p.dx = p.dy = 0; return; }
    if (g.rules.free) {      // straight ahead, and back to the middle of the row on the way
      var flat = Math.abs(dx) > Math.abs(dy); p.dx = flat ? Math.sign(dx) : 0; p.dy = flat ? 0 : Math.sign(dy);
      if (flat && Math.abs(dy) > 0.1) p.sy = Math.sign(dy); if (!flat && Math.abs(dx) > 0.1) p.sx = Math.sign(dx);
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) { p.dx = Math.sign(dx); p.dy = 0; } else { p.dx = 0; p.dy = Math.sign(dy); }
  }

  // ---------- every step ----------
  function step(g, dt) {
    if (g.over) return;
    var i, p, f;
    if (g.ready > 0) { var was = Math.ceil(g.ready); g.ready -= dt; if (g.ready <= 0) g.ev.push({ e: 'go' }); else if (Math.ceil(g.ready) !== was) g.ev.push({ e: 'count' }); return; }
    g.time += dt; g.left = Math.max(0, g.left - dt);
    for (i = 0; i < g.P.length; i++) {
      p = g.P[i]; p.stun = Math.max(0, p.stun - dt); p.safe = Math.max(0, p.safe - dt); p.bird = Math.max(0, p.bird - dt);
      if (p.out && !p.person) continue;
      if (p.person || p.skill === undefined) { if (p.want > 0) { p.want -= dt; if (drop(g, p)) p.want = 0; } } else steer(g, p, dt);
      walk(g, p, dt);
      if (!p.out && (g.rules.free || (Math.abs(p.x - Math.round(p.x)) < 0.3 && Math.abs(p.y - Math.round(p.y)) < 0.3)) && g.rules.step) g.rules.step(g, p, at(p));
    }
    g.B.slice().forEach(function (b) { if (g.rules.belt) ride(g, b, dt); b.t -= dt; if (b.t <= 0) explode(g, b); });
    for (i = g.F.length - 1; i >= 0; i--) { f = g.F[i]; f.t -= dt; if (f.t <= 0) { g.F.splice(i, 1); if (g.rules.settle) g.rules.settle(g, f); } }
    g.P.forEach(function (q) { if (!q.out) for (var k = 0, j = at(q); k < g.F.length; k++) if (g.F[k].cells.indexOf(j) >= 0) { g.rules.hit(g, q, g.F[k]); if (q.out) break; } });
    g.rules.tick(g, dt);
  }
  // What a person does: a main direction, a second one to use when the first is a wall.
  function steerPerson(p, d) { p.dx = d[0] | 0; p.dy = d[1] | 0; p.sx = d[2] | 0; p.sy = d[3] | 0; if (p.dx) p.dy = 0; if (p.sx) p.sy = 0; }

  // ---------- to the other phones ----------
  function r2(n) { return Math.round(n * 100) / 100; }
  function pack(g, ev) {
    return { k: g.place, t: g.t.join(''), c: g.paint.map(function (c) { return c < 0 ? '.' : c; }).join(''), I: g.I, l: r2(g.left), r: r2(g.ready), o: g.over ? g.winners : 0, e: ev || [],
      P: g.P.map(function (p) { return [r2(p.x), r2(p.y), p.face, (p.walk ? 1 : 0) + (p.out ? 2 : 0), p.max, p.power, r2(p.speed), p.live, r2(p.stun), r2(p.safe), p.ate, p.kos, r2(p.bird), p.dx, p.dy]; }),
      B: g.B.map(function (b) { return [b.i, b.by, r2(b.t), b.power, r2(b.ox), r2(b.oy), b.off ? 1 : 0]; }), F: g.F.map(function (f) { return [f.cells, f.by, r2(f.t), f.at]; }), D: g.fall.map(function (f) { return [f.i, r2(f.t)]; }) };
  }
  function unpack(rules, s) {
    return { rules: rules, place: s.k, t: s.t.split('').map(Number), paint: s.c.split('').map(function (c) { return c === '.' ? -1 : +c; }), I: s.I, left: s.l, ready: s.r, over: !!s.o, winners: s.o || [], ev: s.e,
      P: s.P.map(function (a, i) { return { i: i, x: a[0], y: a[1], face: a[2], walk: !!(a[3] & 1), out: !!(a[3] & 2), max: a[4], power: a[5], speed: a[6], live: a[7], stun: a[8], safe: a[9], ate: a[10], kos: a[11], bird: a[12], dx: a[13], dy: a[14], sx: 0, sy: 0 }; }),
      B: s.B.map(function (a) { return { i: a[0], by: a[1], t: a[2], power: a[3], ox: a[4], oy: a[5], off: !!a[6] }; }), F: s.F.map(function (a) { return { cells: a[0], by: a[1], t: a[2], at: a[3] }; }), fall: s.D.map(function (a) { return { i: a[0], t: a[1] }; }) };
  }

  var api = { W: W, H: H, N: N, FLOOR: FLOOR, PILLAR: PILLAR, CRATE: CRATE, SOFT: SOFT, SOLID: SOLID, STEP: STEP, STARTS: STARTS, MAX: STARTS.length, rng: rng, newGame: newGame, step: step, end: end, at: at, open: open, walk: walk, ride: ride, BELT: BELT, DIRS: DIRS,
    reach: reach, drop: drop, explode: explode, bombAt: bombAt, hot: hot, danger: danger, steer: steerPerson, pack: pack, unpack: unpack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Maze = api;
})(typeof window !== 'undefined' ? window : globalThis);
