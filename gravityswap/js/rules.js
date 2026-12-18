/* Gravity Swap: bridge rules and physics with no DOM, so Node can test them.
   Run the tests with: node gravityswap/tests/rules.test.js

   The world is 600 x 800 (an upright phone screen), y points down. Sky sheep walk from the
   left island to the right island over your bridge. Halfway through the herd, gravity swaps:
   it flips upside down or turns sideways. Sky sheep have sticky hooves, so they keep walking,
   but every beam that was pushed is now pulled and the other way round. Ropes only pull, so a
   bridge hung from ropes above falls up unless it is also tied down.

   Beams are pin-jointed (a truss). The physics is XPBD with many small substeps, which gives
   each beam a real force we can compare with its strength. */
(function (root) {
  'use strict';

  var W = 600, H = 800, GRID = 20;
  var GRAVITY = 600;          // px/s^2
  var SUBSTEPS = 24;          // per 1/60 s frame
  var DT = 1 / 60;
  var RAMP = 0.5;             // gravity fades in at the start, so nothing snaps at "Go"
  var SWAP_TIME = 1.0;        // seconds a swap takes
  var MAX_TILT = 50 * Math.PI / 180; // sheep slip off planks tilted more than this
  var SHEEP_SPEED = 44, SHEEP_GAP = 1.0;
  var TIME_LIMIT = 150;

  // gravity directions, as unit vectors on screen
  var DIRS = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
  var ARROWS = { down: '⬇', up: '⬆', left: '⬅', right: '➡' };

  /* ---------- materials ----------
     strength: largest pull before the beam snaps, crush: largest push.
     density: mass per px. price: coins per px. stiff: EA. */
  var MATERIALS = {
    plank: { id: 'plank', name: 'Plank', road: true, rope: false, density: 0.005, price: 0.10,
             strength: 5000, crush: 4400, stiff: 9e5, maxLen: 100, color: '#c98d4b',
             blurb: 'Sheep walk on it. Strong both ways.' },
    rod:   { id: 'rod', name: 'Rod', road: false, rope: false, density: 0.0025, price: 0.05,
             strength: 3800, crush: 3400, stiff: 6e5, maxLen: 120, color: '#7c8bb0',
             blurb: 'Light bracing. Pushes and pulls.' },
    rope:  { id: 'rope', name: 'Rope', road: false, rope: true, density: 0.0006, price: 0.04,
             strength: 6000, crush: 0, stiff: 4e5, maxLen: 240, color: '#c08a3e',
             blurb: 'Long and strong, but it only pulls.' }
  };
  var MATERIAL_ORDER = ['plank', 'rod', 'rope'];

  /* ---------- levels ----------
     left/right: the island edges the deck starts and ends at. Their edges are pins.
     pins: extra fixed points (floating anchor stones). rocks: extra polygons you can't build in.
     herd: list of 's' (sheep) and 'r' (ram, three sheep heavy). need: sheep that must arrive.
     swaps: list of { after: n, to: dir }: when sheep number n steps out, gravity turns to dir.
     budget: most coins you may spend. par: spend this or less for the third star. */
  function flock(n, ramAt) { var a = []; for (var i = 0; i < n; i++) a.push(ramAt && i % ramAt === ramAt - 1 ? 'r' : 's'); return a; }

  var LEVELS = [
    { id: 'hop', name: 'First Hop', sky: 'dawn',
      intro: 'Drag a plank from pin to pin. Halfway, gravity flips!',
      left: { x: 260, y: 400 }, right: { x: 340, y: 400 }, pins: [], rocks: [], materials: ['plank'],
      herd: flock(4), need: 4, swaps: [{ after: 2, to: 'up' }], budget: 30, par: 8 },
    { id: 'prop', name: 'Prop It Both Ways', sky: 'dawn',
      intro: 'Rods brace the middle. Rods push and pull, so they hold when gravity flips.',
      left: { x: 220, y: 400 }, right: { x: 380, y: 400 }, pins: [{ x: 220, y: 480 }, { x: 380, y: 480 }], rocks: [],
      materials: ['plank', 'rod'], herd: flock(6), need: 5, swaps: [{ after: 3, to: 'up' }], budget: 50, par: 28 },
    { id: 'truss', name: 'Triangle Town', sky: 'day',
      intro: 'A longer gap. Planks on top, rods in a zig-zag below. Triangles never wobble.',
      left: { x: 180, y: 400 }, right: { x: 420, y: 400 }, pins: [{ x: 180, y: 480 }, { x: 420, y: 480 }], rocks: [],
      materials: ['plank', 'rod'], herd: flock(8), need: 7, swaps: [{ after: 4, to: 'up' }], budget: 100, par: 66 },
    { id: 'rope', name: 'Rope Trick', sky: 'day',
      intro: 'Ropes are cheap but only pull. Tie the deck up AND down, or it falls up after the flip.',
      left: { x: 160, y: 400 }, right: { x: 440, y: 400 },
      pins: [{ x: 220, y: 200 }, { x: 380, y: 200 }, { x: 220, y: 600 }, { x: 380, y: 600 }], rocks: [],
      materials: ['plank', 'rod', 'rope'], herd: flock(8), need: 7, swaps: [{ after: 4, to: 'up' }], budget: 100, par: 80 },
    { id: 'sidewind', name: 'Sidewind', sky: 'day',
      intro: 'This time gravity swings sideways! The sheep cling on. How cheap can you build it?',
      left: { x: 180, y: 380 }, right: { x: 420, y: 380 },
      pins: [{ x: 180, y: 460 }, { x: 420, y: 460 }, { x: 300, y: 560 }], rocks: [],
      materials: ['plank', 'rod', 'rope'], herd: flock(8), need: 7, swaps: [{ after: 4, to: 'right' }], budget: 80, par: 40 },
    { id: 'ram', name: 'The Big Ram', sky: 'dusk',
      intro: 'Every third walker is a ram. Rams weigh as much as three sheep.',
      left: { x: 140, y: 400 }, right: { x: 460, y: 400 },
      pins: [{ x: 140, y: 480 }, { x: 460, y: 480 }, { x: 140, y: 320 }, { x: 460, y: 320 }], rocks: [],
      materials: ['plank', 'rod', 'rope'], herd: flock(9, 3), need: 8, swaps: [{ after: 5, to: 'up' }], budget: 140, par: 95 },
    { id: 'double', name: 'Double Flip', sky: 'dusk',
      intro: 'Gravity flips up, then back down again. The bridge gets tested twice.',
      left: { x: 140, y: 400 }, right: { x: 460, y: 400 },
      pins: [{ x: 140, y: 480 }, { x: 460, y: 480 }, { x: 300, y: 240 }, { x: 300, y: 560 }], rocks: [],
      materials: ['plank', 'rod', 'rope'], herd: flock(10), need: 9, swaps: [{ after: 3, to: 'up' }, { after: 7, to: 'down' }], budget: 120, par: 88 },
    { id: 'steps', name: 'Up the Steps', sky: 'dusk',
      intro: 'The far island floats higher. A floating stone in the middle has pins too.',
      left: { x: 140, y: 440 }, right: { x: 460, y: 360 },
      pins: [{ x: 140, y: 520 }, { x: 460, y: 440 }, { x: 280, y: 480 }, { x: 320, y: 480 }],
      rocks: [[[270, 480], [330, 480], [320, 520], [300, 530], [280, 520]]],
      materials: ['plank', 'rod', 'rope'], herd: flock(10, 5), need: 9, swaps: [{ after: 5, to: 'left' }], budget: 110, par: 70 },
    { id: 'spin', name: 'Spin Cycle', sky: 'night',
      intro: 'Down, sideways, up. Whatever way is down, the sheep must get home.',
      left: { x: 140, y: 400 }, right: { x: 460, y: 400 },
      pins: [{ x: 140, y: 480 }, { x: 460, y: 480 }, { x: 140, y: 320 }, { x: 460, y: 320 }], rocks: [],
      materials: ['plank', 'rod', 'rope'], herd: flock(12, 4), need: 10, swaps: [{ after: 4, to: 'right' }, { after: 8, to: 'up' }], budget: 140, par: 100 },
    { id: 'great', name: 'The Great Gap', sky: 'night',
      intro: 'The widest gap in the sky. The whole herd is coming, rams too. Make them proud!',
      left: { x: 100, y: 400 }, right: { x: 500, y: 400 },
      pins: [{ x: 100, y: 480 }, { x: 500, y: 480 }, { x: 260, y: 480 }, { x: 340, y: 480 }, { x: 300, y: 200 }, { x: 300, y: 620 }],
      rocks: [[[250, 480], [350, 480], [335, 525], [300, 545], [265, 525]]],
      materials: ['plank', 'rod', 'rope'], herd: flock(14, 4), need: 12, swaps: [{ after: 5, to: 'up' }, { after: 10, to: 'left' }], budget: 160, par: 112 }
  ];

  /* ---------- daily island: one seeded gap a day, the same for everyone ----------
     Always has pins under both island edges, so a plank-and-rod truss can always cross it. */
  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  var DAILY_SWAPS = [['up'], ['right'], ['left'], ['up', 'down'], ['right', 'up'], ['left', 'up'], ['up', 'right']];
  function dailyLevel(seed, num) {
    var r = rng(seed), pick = function (a) { return a[Math.floor(r() * a.length)]; };
    var panels = 2 + Math.floor(r() * 3);                 // 2..4 panels of 80 px
    var span = panels * 80, lx = 300 - span / 2, rx = 300 + span / 2;
    var y = 360 + 20 * Math.floor(r() * 4);
    var pins = [{ x: lx, y: y + 80 }, { x: rx, y: y + 80 }];
    if (r() < 0.6) { pins.push({ x: 300, y: y - 180 - 20 * Math.floor(r() * 3) }); pins.push({ x: 300, y: y + 200 + 20 * Math.floor(r() * 3) }); }
    if (r() < 0.5) { pins.push({ x: lx, y: y - 80 }); pins.push({ x: rx, y: y - 80 }); }
    var dirs = pick(DAILY_SWAPS), n = 6 + 2 * Math.floor(r() * 4), ramAt = panels < 4 && r() < 0.5 ? 4 : 0;
    var swaps = dirs.map(function (d, i) { return { after: Math.round(n * (i + 1) / (dirs.length + 1)), to: d }; });
    // par is what the plain truss costs; the budget leaves room to try other shapes
    var lv = { left: { x: lx, y: y }, right: { x: rx, y: y }, pins: pins, rocks: [], materials: ['plank', 'rod', 'rope'], budget: 9999 };
    var par = cost(buildPaths(lv, trussPaths(lx, rx, y, 80, panels)));
    var budget = Math.round(par * 1.5 / 10) * 10;
    return { id: 'daily', name: 'Daily #' + (num || 1), sky: pick(['dawn', 'day', 'dusk', 'night']), daily: true,
      intro: 'Today’s gap is the same for everyone. Gravity swaps ' + dirs.map(function (d) { return ARROWS[d]; }).join(' then ') + '. Spend as few coins as you can.',
      left: { x: lx, y: y }, right: { x: rx, y: y }, pins: pins, rocks: [], materials: ['plank', 'rod', 'rope'],
      herd: flock(n, ramAt), need: n - 1, swaps: swaps, budget: budget, par: par };
  }
  // daily points: sheep home and coins saved; 0 if the bridge didn't pass
  function dailyScore(level, res, coins) {
    if (!res.pass) return 0;
    return res.home * 100 + Math.max(0, level.budget - coins) * 10;
  }

  /* ---------- geometry ---------- */
  function snap(v) { return Math.round(v / GRID) * GRID; }
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
  function pointInPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  // floating islands: a flat top, a cliff face, and a rocky underside that tapers away
  function islandPolys(level) {
    var L = level.left, R = level.right, d = 110;
    return [
      [[0, L.y], [L.x, L.y], [L.x, L.y + d], [L.x - 40, L.y + d + 50], [L.x - 110, L.y + d + 80], [0, L.y + d + 90]],
      [[R.x, R.y], [W, R.y], [W, R.y + d + 90], [R.x + 110, R.y + d + 80], [R.x + 40, R.y + d + 50], [R.x, R.y + d]]
    ];
  }
  function solidsOf(level) { return islandPolys(level).concat(level.rocks || []); }
  function insideSolid(level, x, y) {
    var s = solidsOf(level);
    for (var i = 0; i < s.length; i++) {
      if (pointInPoly(x, y, s[i]) && pointInPoly(x + 0.5, y + 0.5, s[i]) && pointInPoly(x - 0.5, y - 0.5, s[i]) &&
          pointInPoly(x + 0.5, y - 0.5, s[i]) && pointInPoly(x - 0.5, y + 0.5, s[i])) return true;
    }
    return false;
  }
  function anchorsOf(level) {
    var a = [{ x: level.left.x, y: level.left.y, role: 'start' }, { x: level.right.x, y: level.right.y, role: 'end' }];
    (level.pins || []).forEach(function (p) { a.push({ x: p.x, y: p.y, role: '' }); });
    return a;
  }

  /* ---------- building ---------- */
  function newBuild(level) {
    return { level: level.id, nodes: anchorsOf(level).map(function (a) { return { x: a.x, y: a.y, fixed: true, role: a.role }; }), beams: [] };
  }
  function findNode(build, x, y) {
    for (var i = 0; i < build.nodes.length; i++) if (Math.abs(build.nodes[i].x - x) < 0.5 && Math.abs(build.nodes[i].y - y) < 0.5) return i;
    return -1;
  }
  function beamLength(build, b) { var a = build.nodes[b.a], c = build.nodes[b.b]; return dist(a.x, a.y, c.x, c.y); }
  function cost(build) {
    var c = 0;
    build.beams.forEach(function (b) { c += beamLength(build, b) * MATERIALS[b.mat].price; });
    return Math.round(c);
  }
  function checkBeam(build, level, ax, ay, bx, by, mat) {
    var m = MATERIALS[mat];
    var out = { ok: false, reason: '', a: { x: snap(ax), y: snap(ay) }, b: { x: snap(bx), y: snap(by) } };
    out.len = dist(out.a.x, out.a.y, out.b.x, out.b.y);
    out.cost = m ? out.len * m.price : 0;
    if (!m || level.materials.indexOf(mat) < 0) { out.reason = 'That material is not here.'; return out; }
    if (findNode(build, out.a.x, out.a.y) < 0) { out.reason = 'Start from a pin or a joint.'; return out; }
    if (out.len < GRID - 0.5) return out;
    if (out.len > m.maxLen + 0.5) { out.reason = m.name + 's reach ' + m.maxLen + ' at most.'; return out; }
    if (out.b.x < 0 || out.b.x > W || out.b.y < GRID * 3 || out.b.y > H - GRID * 4) { out.reason = 'Out of bounds.'; return out; }
    var bi = findNode(build, out.b.x, out.b.y);
    if (bi < 0 && insideSolid(level, out.b.x, out.b.y)) { out.reason = 'That’s inside the island.'; return out; }
    for (var k = 1; k < 10; k++) {
      var t = k / 10;
      if (insideSolid(level, out.a.x + (out.b.x - out.a.x) * t, out.a.y + (out.b.y - out.a.y) * t)) { out.reason = 'That goes through rock.'; return out; }
    }
    var ai = findNode(build, out.a.x, out.a.y);
    for (var i = 0; i < build.beams.length; i++) {
      var bb = build.beams[i];
      if ((bb.a === ai && bb.b === bi) || (bb.a === bi && bb.b === ai)) { out.reason = 'There is a beam there already.'; return out; }
    }
    if (cost(build) + out.cost > level.budget + 0.5) { out.reason = 'Over budget! You have ' + level.budget + ' coins.'; return out; }
    out.ok = true;
    return out;
  }
  function addBeam(build, level, ax, ay, bx, by, mat) {
    var c = checkBeam(build, level, ax, ay, bx, by, mat);
    if (!c.ok) return c;
    var ai = findNode(build, c.a.x, c.a.y), bi = findNode(build, c.b.x, c.b.y);
    if (bi < 0) { build.nodes.push({ x: c.b.x, y: c.b.y, fixed: false, role: '' }); bi = build.nodes.length - 1; }
    build.beams.push({ a: ai, b: bi, mat: mat });
    return c;
  }
  function removeBeam(build, index) {
    build.beams.splice(index, 1);
    var used = build.nodes.map(function (n) { return n.fixed; });
    build.beams.forEach(function (b) { used[b.a] = used[b.b] = true; });
    var remap = [], nodes = [];
    build.nodes.forEach(function (n, i) { if (used[i]) { remap[i] = nodes.length; nodes.push(n); } });
    build.beams.forEach(function (b) { b.a = remap[b.a]; b.b = remap[b.b]; });
    build.nodes = nodes;
  }
  function beamAt(build, x, y, maxD) {
    var best = -1, bd = maxD || 10;
    build.beams.forEach(function (b, i) {
      var p = build.nodes[b.a], q = build.nodes[b.b];
      var dx = q.x - p.x, dy = q.y - p.y, l2 = dx * dx + dy * dy || 1;
      var t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / l2));
      var d = dist(x, y, p.x + dx * t, p.y + dy * t);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  function serialize(build) { return JSON.stringify({ n: build.nodes.map(function (n) { return [n.x, n.y, n.fixed ? 1 : 0, n.role]; }), b: build.beams.map(function (b) { return [b.a, b.b, b.mat]; }) }); }
  function deserialize(level, s) {
    var build = newBuild(level);
    try {
      var o = JSON.parse(s), anchors = build.nodes.length;
      if (!o || !o.n || o.n.length < anchors) return build;
      for (var i = 0; i < anchors; i++) if (o.n[i][0] !== build.nodes[i].x || o.n[i][1] !== build.nodes[i].y) return build;
      build.nodes = o.n.map(function (n, i) { return { x: n[0], y: n[1], fixed: i < anchors, role: i < anchors ? build.nodes[i].role : '' }; });
      build.beams = o.b.filter(function (b) { return MATERIALS[b[2]] && b[0] < build.nodes.length && b[1] < build.nodes.length; })
        .map(function (b) { return { a: b[0], b: b[1], mat: b[2] }; });
    } catch (e) { return newBuild(level); }
    return build;
  }

  /* ---------- gravity over time ---------- */
  // gravity vector at sim time t, given the times each swap started
  function gravityAt(sim) {
    var g = DIRS.down.slice(), from = g, t = sim.t;
    var ramp = Math.min(1, t / RAMP);
    for (var i = 0; i < sim.swapTimes.length; i++) {
      var st = sim.swapTimes[i], to = DIRS[sim.level.swaps[i].to];
      if (t < st) break;
      from = g;
      var k = Math.min(1, (t - st) / SWAP_TIME);
      k = k * k * (3 - 2 * k);
      if (from[0] * to[0] + from[1] * to[1] < -0.5) {
        g = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];   // flip: pass through weightless
      } else {
        var a0 = Math.atan2(from[1], from[0]), a1 = Math.atan2(to[1], to[0]), da = a1 - a0;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        g = [Math.cos(a0 + da * k), Math.sin(a0 + da * k)];                       // turn: swing round
      }
    }
    return [g[0] * GRAVITY * ramp, g[1] * GRAVITY * ramp];
  }
  // which way is "down" right now, as a name (for drawing sheep and the dial)
  function downName(g) {
    if (Math.abs(g[0]) > Math.abs(g[1])) return g[0] > 0 ? 'right' : 'left';
    return g[1] < 0 ? 'up' : 'down';
  }

  /* ---------- simulation ---------- */
  var KIND = { s: { mass: 1, label: 'sheep' }, r: { mass: 3, label: 'ram' } };

  function createSim(level, build) {
    var sim = { level: level, t: 0, nodes: [], beams: [], sheep: [], spawned: 0, done: false, events: [], nextSpawn: 0,
      swapTimes: level.swaps.map(function () { return Infinity; }), g: [0, 0] };
    build.nodes.forEach(function (n) {
      sim.nodes.push({ x: n.x, y: n.y, px: n.x, py: n.y, vx: 0, vy: 0, mass: 0.08, w: 0, fx: 0, fy: 0, fixed: n.fixed, role: n.role });
    });
    build.beams.forEach(function (b) {
      var m = MATERIALS[b.mat], a = sim.nodes[b.a], c = sim.nodes[b.b];
      var len = dist(a.x, a.y, c.x, c.y);
      a.mass += len * m.density / 2; c.mass += len * m.density / 2;
      sim.beams.push({ a: b.a, b: b.b, mat: b.mat, rest: len, len: len, force: 0, stress: 0, peak: 0, broken: false, lambda: 0, acc: 0 });
    });
    sim.nodes.forEach(function (n) { n.w = n.fixed ? 0 : 1 / n.mass; });
    sim.links = sim.nodes.map(function () { return []; });
    sim.beams.forEach(function (b, i) { sim.links[b.a].push(i); sim.links[b.b].push(i); });
    sim.start = sim.nodes.findIndex(function (n) { return n.role === 'start'; });
    sim.end = sim.nodes.findIndex(function (n) { return n.role === 'end'; });
    return sim;
  }

  function sheepPos(sim, s) {
    if (s.state === 'beam') {
      var b = sim.beams[s.beam], p = sim.nodes[s.from], q = sim.nodes[s.from === b.a ? b.b : b.a];
      var t = Math.max(0, Math.min(1, s.s / (b.len || 1)));
      return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, ang: Math.atan2(q.y - p.y, q.x - p.x) };
    }
    return { x: s.x, y: s.y, ang: s.ang || 0 };
  }

  // the flattest plank leading on to the right from node ni
  function nextRoad(sim, ni, except) {
    var n = sim.nodes[ni], best = -1, bestAng = Infinity;
    sim.links[ni].forEach(function (bi) {
      if (bi === except) return;
      var b = sim.beams[bi];
      if (b.broken || !MATERIALS[b.mat].road) return;
      var o = sim.nodes[b.a === ni ? b.b : b.a];
      if (o.x <= n.x + 1) return;
      var ang = Math.abs(Math.atan2(o.y - n.y, o.x - n.x));
      if (ang < bestAng) { bestAng = ang; best = bi; }
    });
    return best;
  }

  function drift(sim, s, why) {
    var p = sheepPos(sim, s);
    s.state = 'float'; s.x = p.x; s.y = p.y; s.vx = 0; s.vy = 0; s.beam = -1; s.why = why;
    sim.events.push({ type: 'float', sheep: s.id, why: why, x: p.x, y: p.y });
  }
  function enterBeam(sim, s, ni, bi) {
    var b = sim.beams[bi], n = sim.nodes[ni], o = sim.nodes[b.a === ni ? b.b : b.a];
    if (Math.abs(Math.atan2(o.y - n.y, o.x - n.x)) > MAX_TILT) { s.x = n.x; s.y = n.y; drift(sim, s, 'tilt'); return; }
    s.state = 'beam'; s.beam = bi; s.from = ni; s.s = 0;
  }

  function moveSheep(sim, dt) {
    var g = sim.g, gl = Math.hypot(g[0], g[1]) || 1;
    sim.sheep.forEach(function (s) {
      var step = s.speed * dt;
      if (s.state === 'door') {
        s.wait += dt;
        if (s.wait < 0.35) return;
        var nr = sim.start >= 0 ? nextRoad(sim, sim.start, -1) : -1;
        if (nr >= 0) enterBeam(sim, s, sim.start, nr);
        else if (s.wait > 3) { s.state = 'stuck'; }
      } else if (s.state === 'beam') {
        var b = sim.beams[s.beam];
        if (b.broken) { drift(sim, s, 'snap'); return; }
        // a plank that tilts too far under them, and they slide off
        var p = sim.nodes[b.a], q = sim.nodes[b.b];
        if (Math.abs(Math.atan2(Math.abs(q.y - p.y), Math.abs(q.x - p.x))) > MAX_TILT + 0.15) { drift(sim, s, 'tilt'); return; }
        s.s += step;
        if (s.s >= b.len) {
          var to = s.from === b.a ? b.b : b.a;
          if (to === sim.end) { s.state = 'home'; sim.events.push({ type: 'home', sheep: s.id }); return; }
          var nx = nextRoad(sim, to, s.beam);
          if (nx >= 0) { var over = s.s - b.len; enterBeam(sim, s, to, nx); if (s.state === 'beam') s.s = over; }
          else { s.s = b.len; drift(sim, s, 'deadend'); }
        }
      } else if (s.state === 'float') {
        // every sheep keeps a little balloon in its wool, so it drifts away gently
        s.vx += g[0] / gl * 140 * dt; s.vy += g[1] / gl * 140 * dt;
        var v = Math.hypot(s.vx, s.vy);
        if (v > 80) { s.vx *= 80 / v; s.vy *= 80 / v; }
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.y > H + 40 || s.y < -40 || s.x < -40 || s.x > W + 40) s.state = 'lost';
      }
    });
  }

  function solve(sim, h, gx, gy) {
    var nodes = sim.nodes, beams = sim.beams, i;
    for (i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.fixed) continue;
      n.vx += h * (gx + n.fx * n.w);
      n.vy += h * (gy + n.fy * n.w);
      n.px = n.x; n.py = n.y;
      n.x += h * n.vx; n.y += h * n.vy;
    }
    var h2 = h * h;
    for (i = 0; i < beams.length; i++) {
      var b = beams[i];
      if (b.broken) continue;
      var a = nodes[b.a], c = nodes[b.b];
      var dx = c.x - a.x, dy = c.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      var C = len - b.rest, m = MATERIALS[b.mat];
      if (m.rope && C < 0) { b.lambda = 0; b.len = len; continue; }
      var wsum = a.w + c.w;
      if (wsum === 0) { b.lambda = 0; b.len = len; continue; }
      var alpha = b.rest / m.stiff / h2;
      var dl = -C / (wsum + alpha);
      b.lambda = dl;
      var nx = dx / len, ny = dy / len;
      a.x -= nx * dl * a.w; a.y -= ny * dl * a.w;
      c.x += nx * dl * c.w; c.y += ny * dl * c.w;
      b.len = len;
    }
    for (i = 0; i < nodes.length; i++) {
      var q = nodes[i];
      if (q.fixed) continue;
      q.vx = (q.x - q.px) / h * 0.9995; q.vy = (q.y - q.py) / h * 0.9995;
    }
    for (i = 0; i < beams.length; i++) if (!beams[i].broken) beams[i].acc += -beams[i].lambda / h2;
  }

  function step(sim, dt) {
    if (sim.done) return;
    dt = dt || DT;
    var lv = sim.level;
    while (sim.spawned < lv.herd.length && sim.t >= sim.nextSpawn) {
      var kind = lv.herd[sim.spawned];
      // a swap starts as this sheep steps out of the door
      lv.swaps.forEach(function (sw, i) {
        if (sw.after === sim.spawned && sim.swapTimes[i] === Infinity) { sim.swapTimes[i] = sim.t; sim.events.push({ type: 'swap', to: sw.to, i: i }); }
      });
      sim.sheep.push({ id: sim.spawned, kind: kind, mass: KIND[kind].mass, speed: kind === 'r' ? SHEEP_SPEED * 0.8 : SHEEP_SPEED,
        state: 'door', wait: 0, x: lv.left.x, y: lv.left.y, s: 0, beam: -1, from: -1 });
      sim.spawned++;
      sim.nextSpawn = sim.t + SHEEP_GAP * (kind === 'r' ? 1.6 : 1) +
        (lv.swaps.some(function (sw) { return sw.after === sim.spawned; }) ? SWAP_TIME + 0.6 : 0);
    }
    sim.g = gravityAt(sim);
    moveSheep(sim, dt);
    sim.nodes.forEach(function (n) { n.fx = 0; n.fy = 0; });
    var gx = sim.g[0], gy = sim.g[1];
    sim.sheep.forEach(function (s) {
      if (s.state !== 'beam') return;
      var b = sim.beams[s.beam], t = Math.max(0, Math.min(1, s.s / (b.len || 1)));
      var p = sim.nodes[s.from], q = sim.nodes[s.from === b.a ? b.b : b.a];
      p.fx += s.mass * gx * (1 - t); p.fy += s.mass * gy * (1 - t);
      q.fx += s.mass * gx * t; q.fy += s.mass * gy * t;
    });
    var h = dt / SUBSTEPS;
    sim.beams.forEach(function (b) { b.acc = 0; });
    for (var k = 0; k < SUBSTEPS; k++) solve(sim, h, gx, gy);
    sim.beams.forEach(function (b, i) {
      if (b.broken) return;
      b.force = b.acc / SUBSTEPS;
      var m = MATERIALS[b.mat];
      b.stress = b.force >= 0 ? b.force / m.strength : (m.crush ? -b.force / m.crush : 0);
      if (b.stress > b.peak) b.peak = b.stress;
      if (b.stress > 1) { b.broken = true; sim.events.push({ type: 'snap', beam: i }); }
    });
    sim.nodes.forEach(function (n) { if (!n.fixed && (n.y > H + 300 || n.y < -300 || n.x < -300 || n.x > W + 300)) { n.fixed = true; n.w = 0; n.gone = true; } });
    sim.t += dt;
    var r = result(sim);
    if (r.settled || sim.t > TIME_LIMIT) sim.done = true;
  }

  function result(sim) {
    var lv = sim.level, home = 0, lost = 0, stuck = 0, moving = 0, ramHome = false;
    sim.sheep.forEach(function (s) {
      if (s.state === 'home') { home++; if (s.kind === 'r') ramHome = true; }
      else if (s.state === 'lost') lost++;
      else if (s.state === 'stuck') stuck++;
      else moving++;
    });
    var all = sim.spawned === lv.herd.length;
    // after the last swap the bridge must also stand on its own for a moment
    var lastSwap = sim.swapTimes.length ? Math.max.apply(null, sim.swapTimes) : 0;
    var settled = all && moving === 0 && sim.t > lastSwap + SWAP_TIME + 0.5;
    var swapped = sim.swapTimes.filter(function (t) { return t !== Infinity; }).length;
    return { home: home, lost: lost, stuck: stuck, total: lv.herd.length, need: lv.need, settled: settled,
      pass: home >= lv.need, swapped: swapped, ramHome: ramHome };
  }

  function stars(level, res, coins) {
    if (!res.pass) return 0;
    var s = 1;
    if (res.home === res.total) s++;
    if (coins <= level.par) s++;
    return s;
  }

  function runHeadless(level, build, maxTime) {
    var sim = createSim(level, build), limit = maxTime || TIME_LIMIT, peak = 0, snaps = 0;
    while (!sim.done && sim.t < limit) step(sim, DT);
    sim.beams.forEach(function (b) { if (b.peak > peak) peak = b.peak; if (b.broken) snaps++; });
    var res = result(sim), c = cost(build);
    res.cost = c; res.stars = stars(level, res, c); res.peak = peak; res.snaps = snaps; res.time = sim.t;
    res.floats = sim.events.filter(function (e) { return e.type === 'float'; }).map(function (e) { return e.why; });
    return res;
  }
  // build a list of [material, x1, y1, x2, y2, x3, y3, ...] paths
  function buildPaths(level, paths) {
    var b = newBuild(level);
    paths.forEach(function (p) {
      for (var i = 1; i + 3 < p.length; i += 2) {
        var r = addBeam(b, level, p[i], p[i + 1], p[i + 2], p[i + 3], p[0]);
        if (!r.ok && r.reason) throw new Error(level.id + ': ' + r.reason + ' ' + JSON.stringify(p.slice(i, i + 4)));
      }
    });
    return b;
  }
  // a known-good truss for any gap whose islands have pins `depth` below both edges
  function trussPaths(x0, x1, y, depth, panels) {
    var w = (x1 - x0) / panels, deck = ['plank'], zig = ['rod', x0, y], chord = ['rod'], i;
    for (i = 0; i <= panels; i++) deck.push(x0 + w * i, y);
    for (i = 0; i < panels; i++) zig.push(x0 + w * (i + 0.5), y + depth, x0 + w * (i + 1), y);
    for (i = 0; i < panels; i++) chord.push(x0 + w * (i + 0.5), y + depth);
    var out = [deck, zig];
    if (chord.length > 3) out.push(chord);
    out.push(['rod', x0, y + depth, x0 + w * 0.5, y + depth], ['rod', x1 - w * 0.5, y + depth, x1, y + depth]);
    return out;
  }

  /* ---------- blueprints: dotted "trace me" bridges for the first islands ---------- */
  var BLUEPRINTS = {
    hop: [['plank', 260, 400, 340, 400]],
    prop: [['plank', 220, 400, 300, 400], ['plank', 300, 400, 380, 400], ['rod', 220, 480, 300, 400], ['rod', 380, 480, 300, 400]],
    truss: [['plank', 180, 400, 260, 400], ['plank', 260, 400, 340, 400], ['plank', 340, 400, 420, 400],
      ['rod', 180, 480, 220, 480], ['rod', 180, 400, 220, 480], ['rod', 220, 480, 260, 400], ['rod', 260, 400, 300, 480],
      ['rod', 220, 480, 300, 480], ['rod', 300, 480, 340, 400], ['rod', 340, 400, 380, 480], ['rod', 300, 480, 380, 480],
      ['rod', 380, 480, 420, 400], ['rod', 380, 480, 420, 480]]
  };
  function hasBeamAt(build, x1, y1, x2, y2) {
    var a = findNode(build, x1, y1), b = findNode(build, x2, y2);
    if (a < 0 || b < 0) return false;
    return build.beams.some(function (bm) { return (bm.a === a && bm.b === b) || (bm.a === b && bm.b === a); });
  }
  function nextBlueprint(levelId, build) {
    var bp = BLUEPRINTS[levelId];
    if (!bp) return null;
    for (var i = 0; i < bp.length; i++) {
      var s = bp[i];
      if (hasBeamAt(build, s[1], s[2], s[3], s[4])) continue;
      if (findNode(build, s[1], s[2]) >= 0) return { i: i, mat: s[0], ax: s[1], ay: s[2], bx: s[3], by: s[4] };
      if (findNode(build, s[3], s[4]) >= 0) return { i: i, mat: s[0], ax: s[3], ay: s[4], bx: s[1], by: s[2] };
    }
    return null;
  }

  /* ---------- badges ---------- */
  var BADGES = [
    { id: 'first', icon: '🌉', name: 'First flip', text: 'Open your first bridge.' },
    { id: 'herd', icon: '🐑', name: 'Whole herd', text: 'Get every sheep home on an island.' },
    { id: 'thrifty', icon: '🪙', name: 'Thrifty', text: 'Win 3 stars on 3 islands.' },
    { id: 'rope', icon: '🪢', name: 'Rope trick', text: 'Pass Rope Trick.' },
    { id: 'side', icon: '↪️', name: 'Sideways', text: 'Pass an island where gravity turns sideways.' },
    { id: 'ram', icon: '🐏', name: 'Ram ready', text: 'Get a ram home.' },
    { id: 'daily', icon: '📅', name: 'Daily builder', text: 'Finish a Daily Island.' },
    { id: 'streak3', icon: '🔥', name: 'Three in a row', text: 'Play the Daily Island 3 days in a row.' },
    { id: 'streak7', icon: '🌟', name: 'Week of flips', text: 'Play the Daily Island 7 days in a row.' },
    { id: 'duel', icon: '🏆', name: 'Beat a friend', text: 'Win a friend’s challenge.' },
    { id: 'all', icon: '👑', name: 'Sky architect', text: 'Pass all 10 islands.' }
  ];
  // badges earned by a finished run; ctx: { level, res, stars, starsMap, streak, duelWon }
  function earnedBadges(ctx) {
    var out = [], r = ctx.res, lv = ctx.level;
    if (r.pass) out.push('first');
    if (r.pass && r.home === r.total) out.push('herd');
    if (r.pass && lv.id === 'rope') out.push('rope');
    if (r.pass && lv.swaps.some(function (s) { return s.to === 'left' || s.to === 'right'; })) out.push('side');
    if (r.pass && r.ramHome) out.push('ram');
    var three = 0, passed = 0;
    LEVELS.forEach(function (l) { var s = ctx.starsMap[l.id] || 0; if (s === 3) three++; if (s > 0) passed++; });
    if (three >= 3) out.push('thrifty');
    if (passed === LEVELS.length) out.push('all');
    if (lv.daily && r.pass) out.push('daily');
    if (ctx.streak >= 3) out.push('streak3');
    if (ctx.streak >= 7) out.push('streak7');
    if (ctx.duelWon) out.push('duel');
    return out;
  }

  /* ---------- friend challenge + share ---------- */
  function challengeHash(levelId, coins) { return '#c=' + levelId + '.' + Math.round(coins); }
  function parseChallenge(hash) {
    var m = /(?:^#|[#&])c=([a-z]+)\.(\d{1,4})(?:$|&)/.exec(String(hash || ''));
    if (!m) return null;
    var li = -1;
    LEVELS.forEach(function (l, i) { if (l.id === m[1]) li = i; });
    var c = +m[2];
    if (li < 0 || c < 1 || c > LEVELS[li].budget) return null;
    return { level: m[1], li: li, coins: c };
  }
  function challengeVerdict(ch, res, coins) {
    if (!res.pass) return 'fail';
    return coins < ch.coins ? 'won' : coins === ch.coins ? 'tie' : 'lost';
  }
  function herdLine(res) {
    var s = '', i;
    for (i = 0; i < res.home; i++) s += '🐑';
    for (i = 0; i < res.total - res.home; i++) s += '☂️';
    return s;
  }
  function shareText(level, li, res, coins, st, url) {
    var swaps = '⬇' + level.swaps.map(function (s) { return ARROWS[s.to]; }).join('');
    return '🌉 Gravity Swap · Island ' + (li + 1) + ': ' + level.name + ' ' + swaps + '\n' +
      '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) + ' · ' + coins + ' coins\n' + herdLine(res) + '\n' +
      'Can you build it cheaper? ' + url + challengeHash(level.id, coins);
  }

  var api = {
    W: W, H: H, GRID: GRID, GRAVITY: GRAVITY, DT: DT, SWAP_TIME: SWAP_TIME, KIND: KIND, DIRS: DIRS, ARROWS: ARROWS,
    MATERIALS: MATERIALS, MATERIAL_ORDER: MATERIAL_ORDER, LEVELS: LEVELS, BADGES: BADGES,
    snap: snap, insideSolid: insideSolid, solidsOf: solidsOf, islandPolys: islandPolys, anchorsOf: anchorsOf,
    newBuild: newBuild, findNode: findNode, checkBeam: checkBeam, addBeam: addBeam, removeBeam: removeBeam,
    beamAt: beamAt, beamLength: beamLength, cost: cost, serialize: serialize, deserialize: deserialize,
    createSim: createSim, step: step, result: result, stars: stars, sheepPos: sheepPos, runHeadless: runHeadless,
    gravityAt: gravityAt, downName: downName, buildPaths: buildPaths, trussPaths: trussPaths,
    dailyLevel: dailyLevel, dailyScore: dailyScore, rng: rng,
    BLUEPRINTS: BLUEPRINTS, nextBlueprint: nextBlueprint, hasBeamAt: hasBeamAt, earnedBadges: earnedBadges,
    challengeHash: challengeHash, parseChallenge: parseChallenge, challengeVerdict: challengeVerdict, shareText: shareText, herdLine: herdLine
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GS = api;
})(this);
