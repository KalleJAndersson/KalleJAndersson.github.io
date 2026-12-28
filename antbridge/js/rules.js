/* Tiny Truss Co.: bridge rules and physics with no DOM, so Node can test them.
   Run the tests with: node antbridge/tests/rules.test.js

   The world is 960 x 600 "ant pixels", y points down. A bridge is a set of nodes joined by
   beams. Beams are pin-jointed (a truss), so a bridge only stands if it is made of triangles,
   or hangs like a rope. The physics is XPBD (extended position based dynamics) with many small
   substeps, which gives each beam a real force we can compare with its strength. */
(function (root) {
  'use strict';

  var W = 960, H = 600, GRID = 20;
  var GRAVITY = 600;          // px/s^2
  var SUBSTEPS = 24;          // per 1/60 s frame
  var DT = 1 / 60;
  var RAMP = 0.5;             // gravity fades in over this many seconds, so nothing snaps at "Go"
  var MAX_CLIMB = 55 * Math.PI / 180; // ants slip on anything steeper
  var ANT_MASS = 1, ANT_SPEED = 46, ANT_GAP = 0.9;  // seconds between ants leaving the nest
  var CARGO_MASS = 2.2, BEETLE_MASS = 5;
  var TIME_LIMIT = 150;

  /* ---------- materials ----------
     strength: largest pull (tension) before the beam snaps, crush: largest push.
     density: mass per px. price: crumbs per px. stiff: EA, so stretch = force / stiff. */
  var MATERIALS = {
    twig:   { id: 'twig',   name: 'Twig',        road: true,  rope: false, density: 0.005, price: 0.10,
              strength: 5000, crush: 4400, stiff: 9e5, maxLen: 100, color: '#8a5a2b',
              blurb: 'Ants can walk on it. Strong both ways.' },
    needle: { id: 'needle', name: 'Pine needle', road: false, rope: false, density: 0.0025, price: 0.05,
              strength: 3800, crush: 3400, stiff: 6e5, maxLen: 120, color: '#6f8f3a',
              blurb: 'Light and cheap bracing. Too thin to walk on.' },
    silk:   { id: 'silk',   name: 'Spider silk', road: false, rope: true,  density: 0.0006, price: 0.05,
              strength: 6000, crush: 0,    stiff: 4e5, maxLen: 220, color: '#dfe6ee',
              blurb: 'Very strong when pulled, useless when pushed. Long.' }
  };
  var MATERIAL_ORDER = ['twig', 'needle', 'silk'];

  /* ---------- levels ----------
     left/right: the ledges the ants walk on (top y and edge x). Their edges are anchors.
     anchors: extra fixed points (walls, pebbles, stems). solids: extra polygons you can't build in.
     ants: list of 'a' (ant), 'c' (ant with a crumb), 'b' (beetle). need: ants that must arrive.
     budget: most crumbs you may spend. par: spend this or less for the third star. */
  function ants(n, extra) { var a = []; for (var i = 0; i < n; i++) a.push('a'); return a.concat(extra || []); }
  function mix(n, every, kind) { var a = []; for (var i = 0; i < n; i++) a.push(i % every === every - 1 ? kind : 'a'); return a; }

  var LEVELS = [
    { id: 'crack', name: 'The Crack', place: 'sidewalk',
      intro: 'The colony found a sugar cube! One small crack stands in the way. Drag from the red pin to build a twig.',
      left: { x: 440, y: 360 }, right: { x: 520, y: 360 },
      anchors: [], solids: [], materials: ['twig'],
      ants: ants(3), need: 3, budget: 30, par: 9 },
    { id: 'puddle', name: 'Puddle Jump', place: 'puddle',
      intro: 'Twigs only reach 100 px. Prop the middle up with pine needles from the pins on the walls. Triangles are your friends.',
      left: { x: 400, y: 340 }, right: { x: 560, y: 340 },
      anchors: [{ x: 400, y: 420 }, { x: 560, y: 420 }], solids: [], materials: ['twig', 'needle'],
      ants: ants(5), need: 4, budget: 60, par: 30 },
    { id: 'gutter', name: 'The Gutter', place: 'sidewalk',
      intro: 'A longer gap. Build a truss: a twig road on top, needles zig-zagging under it.',
      left: { x: 360, y: 320 }, right: { x: 600, y: 320 },
      anchors: [{ x: 360, y: 400 }, { x: 600, y: 400 }], solids: [], materials: ['twig', 'needle'],
      ants: ants(8), need: 6, budget: 100, par: 65 },
    { id: 'pebble', name: 'Pebble Stop', place: 'puddle',
      intro: 'A pebble sits in the middle of the puddle. You can pin beams to it.',
      left: { x: 300, y: 320 }, right: { x: 660, y: 320 },
      anchors: [{ x: 300, y: 400 }, { x: 660, y: 400 }, { x: 460, y: 420 }, { x: 500, y: 420 }],
      solids: [[[440, 600], [440, 440], [455, 422], [480, 414], [505, 422], [520, 440], [520, 600]]],
      materials: ['twig', 'needle'],
      ants: ants(10), need: 8, budget: 150, par: 105 },
    { id: 'stem', name: 'Silk Road', place: 'garden',
      intro: 'A friendly spider left you some silk. Hang the road from the flower stalks. Silk only pulls.',
      left: { x: 320, y: 360 }, right: { x: 640, y: 360 },
      anchors: [{ x: 360, y: 180 }, { x: 600, y: 180 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: ants(12), need: 10, budget: 120, par: 75 },
    { id: 'cargo', name: 'Crumb Delivery', place: 'kitchen',
      intro: 'Some ants carry crumbs home. A crumb weighs twice as much as an ant.',
      left: { x: 300, y: 340 }, right: { x: 620, y: 340 },
      anchors: [{ x: 300, y: 420 }, { x: 620, y: 420 }, { x: 300, y: 480 }, { x: 620, y: 480 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(12, 3, 'c'), need: 10, budget: 150, par: 105 },
    { id: 'uphill', name: 'Uphill Picnic', place: 'garden',
      intro: 'The picnic blanket is higher up. Ants slip on slopes steeper than 55 degrees.',
      left: { x: 340, y: 400 }, right: { x: 620, y: 320 },
      anchors: [{ x: 340, y: 460 }, { x: 620, y: 400 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: ants(14), need: 12, budget: 120, par: 75 },
    { id: 'beetle', name: 'The Beetle', place: 'sidewalk',
      intro: 'A beetle (the queen’s cousin, apparently) insists on crossing last. It weighs as much as five ants.',
      left: { x: 360, y: 340 }, right: { x: 600, y: 340 },
      anchors: [{ x: 360, y: 420 }, { x: 600, y: 420 }, { x: 480, y: 160 }],
      solids: [[[470, 160], [490, 160], [490, 120], [470, 120]]],
      materials: ['twig', 'needle', 'silk'],
      ants: ants(10, ['b']), need: 10, budget: 140, par: 85 },
    { id: 'downspout', name: 'Downspout Drop', place: 'kitchen',
      intro: 'A long gap under the drainpipe. Two hooks hang above it.',
      left: { x: 260, y: 360 }, right: { x: 700, y: 360 },
      anchors: [{ x: 260, y: 440 }, { x: 700, y: 440 }, { x: 400, y: 160 }, { x: 560, y: 160 }],
      solids: [[[380, 160], [580, 160], [580, 130], [380, 130]]],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(16, 4, 'c'), need: 13, budget: 190, par: 130 },
    { id: 'canyon', name: 'The Patio Canyon', place: 'sidewalk',
      intro: 'The big one. Everyone is coming, crumbs and beetle included. Make the colony proud.',
      left: { x: 200, y: 340 }, right: { x: 760, y: 340 },
      anchors: [{ x: 200, y: 420 }, { x: 760, y: 420 }, { x: 460, y: 420 }, { x: 500, y: 420 }],
      solids: [[[440, 600], [440, 440], [455, 422], [480, 414], [505, 422], [520, 440], [520, 600]]],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(18, 3, 'c').concat(['b']), need: 15, budget: 260, par: 180 },
    // six harder ones, added 25 Dec 2026
    { id: 'parade', name: 'The Beetle Parade', place: 'garden',
      intro: 'Three beetles in a row, and only silk to hold them up.',
      left: { x: 320, y: 360 }, right: { x: 640, y: 360 },
      anchors: [{ x: 320, y: 440 }, { x: 640, y: 440 }, { x: 400, y: 160 }, { x: 560, y: 160 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: ants(8, ['b', 'b', 'b']), need: 10, budget: 125, par: 80 },
    { id: 'lonehook', name: 'One Hook', place: 'kitchen',
      intro: 'A long gap and a single hook, high above the middle.',
      left: { x: 280, y: 360 }, right: { x: 680, y: 360 },
      anchors: [{ x: 280, y: 440 }, { x: 680, y: 440 }, { x: 480, y: 160 }],
      solids: [[[460, 160], [500, 160], [500, 130], [460, 130]]],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(14, 2, 'c').concat(['b']), need: 13, budget: 190, par: 130 },
    { id: 'hill', name: 'Up the Watering Can', place: 'garden',
      intro: 'A long way up with crumbs on their backs. Keep the slope gentle.',
      left: { x: 280, y: 440 }, right: { x: 680, y: 300 },
      anchors: [{ x: 280, y: 480 }, { x: 680, y: 380 }, { x: 400, y: 220 }, { x: 600, y: 180 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(16, 2, 'c'), need: 15, budget: 160, par: 95 },
    { id: 'needles', name: 'No Silk Today', place: 'sidewalk',
      intro: 'The spider is on holiday. Twigs and needles only, and the widest gap you have ever propped up from below.',
      left: { x: 300, y: 320 }, right: { x: 660, y: 320 },
      anchors: [{ x: 300, y: 400 }, { x: 660, y: 400 }, { x: 300, y: 480 }, { x: 660, y: 480 }], solids: [],
      materials: ['twig', 'needle'],
      ants: ants(18), need: 17, budget: 230, par: 160 },
    { id: 'twostones', name: 'Two Pebbles', place: 'puddle',
      intro: 'Two pebbles, three gaps and a very long queue.',
      left: { x: 160, y: 340 }, right: { x: 800, y: 340 },
      anchors: [{ x: 160, y: 420 }, { x: 800, y: 420 }, { x: 380, y: 420 }, { x: 580, y: 420 }],
      solids: [[[340, 600], [340, 450], [360, 428], [380, 420], [400, 428], [420, 450], [420, 600]],
        [[540, 600], [540, 450], [560, 428], [580, 420], [600, 428], [620, 450], [620, 600]]],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(24, 2, 'c'), need: 23, budget: 220, par: 145 },
    { id: 'gorge', name: 'The Garden Gorge', place: 'garden',
      intro: 'The longest bridge the colony has ever tried. The queen is watching.',
      left: { x: 160, y: 360 }, right: { x: 800, y: 360 },
      anchors: [{ x: 160, y: 440 }, { x: 800, y: 440 }, { x: 260, y: 160 }, { x: 480, y: 180 }, { x: 700, y: 160 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(20, 2, 'c').concat(['b', 'b']), need: 20, budget: 215, par: 145 },
    // eight more, added 28 Dec 2026
    { id: 'downhill', name: 'Down the Garden Path', place: 'garden',
      intro: 'Downhill all the way, with crumbs on their backs. Not steeper than they can walk!',
      left: { x: 280, y: 280 }, right: { x: 680, y: 440 },
      anchors: [{ x: 280, y: 360 }, { x: 680, y: 480 }, { x: 400, y: 140 }, { x: 560, y: 200 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(18, 2, 'c'), need: 16, budget: 160, par: 105 },
    { id: 'wall', name: 'Over the Stone', place: 'puddle',
      intro: 'A big stone stands in the way. Go up one side and down the other.',
      left: { x: 260, y: 400 }, right: { x: 700, y: 400 },
      anchors: [{ x: 260, y: 460 }, { x: 700, y: 460 }, { x: 440, y: 300 }, { x: 520, y: 300 }, { x: 420, y: 380 }, { x: 540, y: 380 }],
      solids: [[[400, 600], [410, 440], [420, 380], [428, 340], [440, 300], [520, 300], [532, 340], [540, 380], [550, 440], [560, 600]]],
      materials: ['twig', 'needle'],
      ants: mix(16, 2, 'c').concat(['b']), need: 15, budget: 170, par: 110 },
    { id: 'lowshelf', name: 'Mind Your Head', place: 'kitchen',
      intro: 'A low shelf hangs over the road. Build underneath, there is no silk today.',
      left: { x: 320, y: 340 }, right: { x: 640, y: 340 },
      anchors: [{ x: 320, y: 420 }, { x: 640, y: 420 }],
      solids: [[[380, 300], [580, 300], [580, 270], [380, 270]]],
      materials: ['twig', 'needle'],
      ants: mix(12, 2, 'c').concat(['b']), need: 12, budget: 190, par: 120 },
    { id: 'swing', name: 'The Swing', place: 'kitchen',
      intro: 'Nothing to stand on below. Everything has to hang from two hooks.',
      left: { x: 240, y: 380 }, right: { x: 720, y: 380 },
      anchors: [{ x: 380, y: 200 }, { x: 580, y: 200 }],
      solids: [[[360, 200], [400, 200], [400, 170], [360, 170]], [[560, 200], [600, 200], [600, 170], [560, 170]]],
      materials: ['twig', 'silk'],
      ants: mix(18, 2, 'c'), need: 17, budget: 170, par: 115 },
    { id: 'offstone', name: 'Lonely Pebble', place: 'puddle',
      intro: 'The pebble is not in the middle. The far side is the hard one.',
      left: { x: 240, y: 340 }, right: { x: 720, y: 340 },
      anchors: [{ x: 240, y: 420 }, { x: 720, y: 420 }, { x: 400, y: 420 }, { x: 440, y: 420 }],
      solids: [[[380, 600], [380, 450], [386, 430], [400, 420], [440, 420], [454, 430], [460, 450], [460, 600]]],
      materials: ['twig', 'needle'],
      ants: mix(18, 6, 'c'), need: 17, budget: 230, par: 160 },
    { id: 'rushhour', name: 'Beetle Rush Hour', place: 'sidewalk',
      intro: 'Six beetles, all late for work. They will not wait for each other.',
      left: { x: 300, y: 360 }, right: { x: 660, y: 360 },
      anchors: [{ x: 300, y: 440 }, { x: 660, y: 440 }, { x: 400, y: 180 }, { x: 560, y: 180 }],
      solids: [[[380, 180], [580, 180], [580, 150], [380, 150]]],
      materials: ['twig', 'needle', 'silk'],
      ants: ants(4, ['b', 'b', 'b', 'b', 'b', 'b']), need: 10, budget: 170, par: 115 },
    { id: 'staircase', name: 'The Long Way Up', place: 'garden',
      intro: 'One pebble, two high pins and a very long climb.',
      left: { x: 200, y: 460 }, right: { x: 760, y: 280 },
      anchors: [{ x: 200, y: 500 }, { x: 760, y: 360 }, { x: 380, y: 480 }, { x: 360, y: 240 }, { x: 600, y: 160 }],
      solids: [[[340, 600], [340, 510], [360, 488], [380, 480], [400, 488], [420, 510], [420, 600]]],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(20, 2, 'c').concat(['b']), need: 19, budget: 210, par: 145 },
    { id: 'wedding', name: 'Royal Wedding', place: 'garden',
      intro: 'The whole colony is invited, and four beetles carry the cake. Everyone must get there.',
      left: { x: 160, y: 380 }, right: { x: 800, y: 320 },
      anchors: [{ x: 160, y: 460 }, { x: 800, y: 400 }, { x: 320, y: 200 }, { x: 460, y: 440 }, { x: 500, y: 440 }, { x: 640, y: 180 }],
      solids: [[[440, 600], [440, 470], [446, 450], [460, 440], [500, 440], [514, 450], [520, 470], [520, 600]]],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(22, 2, 'c').concat(['b', 'b', 'b', 'b']), need: 25, budget: 230, par: 150 }
  ];

  /* ---------- geometry helpers ---------- */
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
  // the ledges as polygons (left cliff, right cliff) plus any level solids
  function solidsOf(level) {
    var L = level.left, R = level.right;
    return [[[0, L.y], [L.x, L.y], [L.x, H], [0, H]], [[R.x, R.y], [W, R.y], [W, H], [R.x, H]]].concat(level.solids || []);
  }
  function insideSolid(level, x, y) {
    var s = solidsOf(level);
    for (var i = 0; i < s.length; i++) {
      // nudge inwards a hair so points exactly on an edge count as outside
      if (pointInPoly(x, y, s[i]) && pointInPoly(x + 0.5, y + 0.5, s[i]) && pointInPoly(x - 0.5, y - 0.5, s[i]) &&
          pointInPoly(x + 0.5, y - 0.5, s[i]) && pointInPoly(x - 0.5, y + 0.5, s[i])) return true;
    }
    return false;
  }
  function anchorsOf(level) {
    var a = [{ x: level.left.x, y: level.left.y, role: 'start' }, { x: level.right.x, y: level.right.y, role: 'end' }];
    (level.anchors || []).forEach(function (p) { a.push({ x: p.x, y: p.y, role: '' }); });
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
  function beamCost(build, b) { return beamLength(build, b) * MATERIALS[b.mat].price; }
  function cost(build) {
    var c = 0;
    build.beams.forEach(function (b) { c += beamCost(build, b); });
    return Math.round(c);
  }
  // check (and snap) a beam from (ax,ay) to (bx,by); returns { ok, reason, a:{x,y}, b:{x,y}, len, cost }
  function checkBeam(build, level, ax, ay, bx, by, mat) {
    var m = MATERIALS[mat];
    var out = { ok: false, reason: '', a: { x: snap(ax), y: snap(ay) }, b: { x: snap(bx), y: snap(by) } };
    out.len = dist(out.a.x, out.a.y, out.b.x, out.b.y);
    out.cost = m ? out.len * m.price : 0;
    if (!m || level.materials.indexOf(mat) < 0) { out.reason = 'That material is not available here.'; return out; }
    if (findNode(build, out.a.x, out.a.y) < 0) { out.reason = 'Start from a pin or a joint.'; return out; }
    if (out.len < GRID - 0.5) { out.reason = ''; return out; }
    if (out.len > m.maxLen + 0.5) { out.reason = m.name + 's are at most ' + m.maxLen + ' px long.'; return out; }
    if (out.b.x < 0 || out.b.x > W || out.b.y < 0 || out.b.y > H - GRID) { out.reason = 'Out of bounds.'; return out; }
    var bi = findNode(build, out.b.x, out.b.y);
    if (bi < 0 && insideSolid(level, out.b.x, out.b.y)) { out.reason = 'Pin beams to the red pins, not into the ground.'; return out; }
    // the beam itself must not run through the ground
    for (var k = 1; k < 10; k++) {
      var t = k / 10;
      if (insideSolid(level, out.a.x + (out.b.x - out.a.x) * t, out.a.y + (out.b.y - out.a.y) * t)) { out.reason = 'That goes through the ground.'; return out; }
    }
    var ai = findNode(build, out.a.x, out.a.y);
    for (var i = 0; i < build.beams.length; i++) {
      var bb = build.beams[i];
      if ((bb.a === ai && bb.b === bi) || (bb.a === bi && bb.b === ai)) { out.reason = 'There is already a beam there.'; return out; }
    }
    if (cost(build) + out.cost > level.budget + 0.5) { out.reason = 'Over budget! You have ' + level.budget + ' crumbs.'; return out; }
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
  // remove a beam and any free joint it leaves behind
  function removeBeam(build, index) {
    build.beams.splice(index, 1);
    var used = build.nodes.map(function (n) { return n.fixed; });
    build.beams.forEach(function (b) { used[b.a] = used[b.b] = true; });
    var remap = [], nodes = [];
    build.nodes.forEach(function (n, i) { if (used[i]) { remap[i] = nodes.length; nodes.push(n); } });
    build.beams.forEach(function (b) { b.a = remap[b.a]; b.b = remap[b.b]; });
    build.nodes = nodes;
  }
  // the beam closest to a point (within maxD px), or -1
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
      var o = JSON.parse(s);
      var anchors = build.nodes.length;
      if (!o || !o.n || o.n.length < anchors) return build;
      build.nodes = o.n.map(function (n, i) { return { x: n[0], y: n[1], fixed: i < anchors, role: i < anchors ? build.nodes[i].role : '' }; });
      build.beams = o.b.filter(function (b) { return MATERIALS[b[2]] && b[0] < build.nodes.length && b[1] < build.nodes.length; })
        .map(function (b) { return { a: b[0], b: b[1], mat: b[2] }; });
    } catch (e) { return newBuild(level); }
    return build;
  }

  /* ---------- simulation ---------- */
  var KIND = { a: { mass: ANT_MASS, label: 'ant' }, c: { mass: CARGO_MASS, label: 'ant with crumb' }, b: { mass: BEETLE_MASS, label: 'beetle' } };

  function nestX(level) { return Math.max(24, level.left.x - 160); }
  function goalX(level) { return Math.min(W - 36, level.right.x + 150); }

  function createSim(level, build) {
    var sim = { level: level, t: 0, nodes: [], beams: [], ants: [], spawned: 0, done: false, events: [], nextSpawn: 0 };
    build.nodes.forEach(function (n) {
      sim.nodes.push({ x: n.x, y: n.y, px: n.x, py: n.y, vx: 0, vy: 0, mass: 0.08, w: 0, fx: 0, fy: 0, fixed: n.fixed, role: n.role });
    });
    build.beams.forEach(function (b) {
      var m = MATERIALS[b.mat], a = sim.nodes[b.a], c = sim.nodes[b.b];
      var len = dist(a.x, a.y, c.x, c.y);
      a.mass += len * m.density / 2; c.mass += len * m.density / 2;
      sim.beams.push({ a: b.a, b: b.b, mat: b.mat, rest: len, len: len, force: 0, stress: 0, peak: 0, broken: false, lambda: 0 });
    });
    sim.nodes.forEach(function (n) { n.w = n.fixed ? 0 : 1 / n.mass; });
    sim.links = sim.nodes.map(function () { return []; });
    sim.beams.forEach(function (b, i) { sim.links[b.a].push(i); sim.links[b.b].push(i); });
    sim.start = sim.nodes.findIndex(function (n) { return n.role === 'start'; });
    sim.end = sim.nodes.findIndex(function (n) { return n.role === 'end'; });
    sim.goalX = goalX(level);
    return sim;
  }

  function antPos(sim, ant) {
    if (ant.state === 'beam') {
      var b = sim.beams[ant.beam], p = sim.nodes[ant.from], q = sim.nodes[ant.from === b.a ? b.b : b.a];
      var t = Math.max(0, Math.min(1, ant.s / (b.len || 1)));
      return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, t: t, p: p, q: q, ang: Math.atan2(q.y - p.y, q.x - p.x) };
    }
    return { x: ant.x, y: ant.y, ang: ant.ang || 0 };
  }

  // the most level road leading on to the right from node ni (skipping beam `except`)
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
    return { beam: best, ang: bestAng };
  }

  function fall(sim, ant, why) {
    var p = antPos(sim, ant);
    ant.state = 'fall'; ant.x = p.x; ant.y = p.y; ant.vx = ANT_SPEED * 0.6; ant.vy = -40; ant.beam = -1; ant.why = why;
    sim.events.push({ type: 'fall', ant: ant.id, why: why, x: p.x, y: p.y });
  }

  function enterBeam(sim, ant, ni, bi) {
    var b = sim.beams[bi], n = sim.nodes[ni], o = sim.nodes[b.a === ni ? b.b : b.a];
    var ang = Math.abs(Math.atan2(o.y - n.y, o.x - n.x));
    if (ang > MAX_CLIMB) { ant.x = n.x; ant.y = n.y; fall(sim, ant, 'steep'); return; }
    ant.state = 'beam'; ant.beam = bi; ant.from = ni; ant.s = 0;
  }

  function moveAnts(sim, dt) {
    var lv = sim.level, L = lv.left, R = lv.right;
    sim.ants.forEach(function (ant) {
      var step = ant.speed * dt;
      if (ant.state === 'walkL') {
        ant.x += step; ant.y = L.y;
        if (ant.x >= L.x) {
          ant.x = L.x;
          var nr = sim.start >= 0 ? nextRoad(sim, sim.start, -1) : { beam: -1 };
          if (nr.beam >= 0) enterBeam(sim, ant, sim.start, nr.beam);
          else { ant.state = 'wait'; ant.waited = (ant.waited || 0); }
        }
      } else if (ant.state === 'wait') {
        ant.waited += dt;
        var nr2 = sim.start >= 0 ? nextRoad(sim, sim.start, -1) : { beam: -1 };
        if (nr2.beam >= 0) enterBeam(sim, ant, sim.start, nr2.beam);
      } else if (ant.state === 'beam') {
        var b = sim.beams[ant.beam];
        if (b.broken) { fall(sim, ant, 'snap'); return; }
        ant.s += step;
        if (ant.s >= b.len) {
          var to = ant.from === b.a ? b.b : b.a, n = sim.nodes[to];
          if (to === sim.end || (n.x >= R.x - 2 && n.y <= R.y + 2 && n.y >= R.y - 14)) {
            ant.state = 'walkR'; ant.x = Math.max(n.x, R.x); ant.y = R.y; return;
          }
          var nx = nextRoad(sim, to, ant.beam);
          if (nx.beam >= 0) { var over = ant.s - b.len; enterBeam(sim, ant, to, nx.beam); if (ant.state === 'beam') ant.s = over; }
          else { ant.s = b.len; fall(sim, ant, 'deadend'); }
        }
      } else if (ant.state === 'walkR') {
        ant.x += step; ant.y = R.y;
        if (ant.x >= sim.goalX) { ant.state = 'home'; sim.events.push({ type: 'home', ant: ant.id }); }
      } else if (ant.state === 'fall') {
        // every ant carries a leaf parachute, so they drift down gently
        ant.vy = Math.min(ant.vy + 300 * dt, 70);
        ant.x += ant.vx * dt; ant.y += ant.vy * dt;
        if (ant.y > H + 20) { ant.state = 'lost'; }
      }
    });
  }

  function solve(sim, h, g) {
    var nodes = sim.nodes, beams = sim.beams, i;
    for (i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.fixed) continue;
      n.vx += h * n.fx * n.w;
      n.vy += h * (g + n.fy * n.w);
      n.px = n.x; n.py = n.y;
      n.x += h * n.vx; n.y += h * n.vy;
    }
    var h2 = h * h;
    for (i = 0; i < beams.length; i++) {
      var b = beams[i];
      if (b.broken) continue;
      var a = nodes[b.a], c = nodes[b.b];
      var dx = c.x - a.x, dy = c.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      var C = len - b.rest;
      var m = MATERIALS[b.mat];
      if (m.rope && C < 0) { b.lambda = 0; b.len = len; continue; }
      var wsum = a.w + c.w;
      if (wsum === 0) { b.lambda = 0; b.len = len; continue; }
      var alpha = b.rest / m.stiff / h2;
      var dl = (-C - alpha * 0) / (wsum + alpha); // one iteration per substep, lambda starts at 0
      b.lambda = dl;
      var nx = dx / len, ny = dy / len;
      a.x -= nx * dl * a.w; a.y -= ny * dl * a.w;
      c.x += nx * dl * c.w; c.y += ny * dl * c.w;
      b.len = len;
    }
    for (i = 0; i < nodes.length; i++) {
      var q = nodes[i];
      if (q.fixed) continue;
      q.vx = (q.x - q.px) / h; q.vy = (q.y - q.py) / h;
      q.vx *= 0.9995; q.vy *= 0.9995;
    }
    for (i = 0; i < beams.length; i++) {
      var bb = beams[i];
      if (bb.broken) continue;
      bb.acc += -bb.lambda / h2; // positive = tension
    }
  }

  function step(sim, dt) {
    if (sim.done) return;
    dt = dt || DT;
    var lv = sim.level;
    // nest: send out the next ant
    while (sim.spawned < lv.ants.length && sim.t >= sim.nextSpawn) {
      var kind = lv.ants[sim.spawned];
      sim.ants.push({ id: sim.spawned, kind: kind, mass: KIND[kind].mass, speed: kind === 'b' ? ANT_SPEED * 0.8 : ANT_SPEED,
        state: 'walkL', x: nestX(lv) - (kind === 'b' ? 20 : 0), y: lv.left.y, s: 0, beam: -1, from: -1 });
      sim.spawned++;
      sim.nextSpawn = sim.t + (kind === 'b' || lv.ants[sim.spawned] === 'b' ? ANT_GAP * 3 : ANT_GAP);
    }
    moveAnts(sim, dt);
    // loads from ants standing on beams
    sim.nodes.forEach(function (n) { n.fx = 0; n.fy = 0; });
    sim.ants.forEach(function (ant) {
      if (ant.state !== 'beam') return;
      var b = sim.beams[ant.beam], t = Math.max(0, Math.min(1, ant.s / (b.len || 1)));
      var p = sim.nodes[ant.from], q = sim.nodes[ant.from === b.a ? b.b : b.a];
      var wgt = ant.mass * GRAVITY * Math.min(1, sim.t / RAMP + 0.0001);
      p.fy += wgt * (1 - t); q.fy += wgt * t;
    });
    var g = GRAVITY * Math.min(1, sim.t / RAMP), h = dt / SUBSTEPS;
    sim.beams.forEach(function (b) { b.acc = 0; });
    for (var s = 0; s < SUBSTEPS; s++) solve(sim, h, g);
    sim.beams.forEach(function (b) {
      if (b.broken) return;
      b.force = b.acc / SUBSTEPS;
      var m = MATERIALS[b.mat];
      b.stress = b.force >= 0 ? b.force / m.strength : (m.crush ? -b.force / m.crush : 0);
      if (b.stress > b.peak) b.peak = b.stress;
      if (b.stress > 1) { b.broken = true; sim.events.push({ type: 'snap', beam: sim.beams.indexOf(b) }); }
    });
    // loose joints that fall far below the screen stop being simulated
    sim.nodes.forEach(function (n) { if (!n.fixed && n.y > H + 200) { n.fixed = true; n.w = 0; n.gone = true; } });
    sim.t += dt;
    var r = result(sim);
    if (r.settled || sim.t > TIME_LIMIT) sim.done = true;
  }

  function result(sim) {
    var lv = sim.level, home = 0, lost = 0, waiting = 0, moving = 0, beetleHome = true;
    sim.ants.forEach(function (a) {
      if (a.state === 'home') home++;
      else if (a.state === 'lost') lost++;
      else if (a.state === 'wait') waiting++;
      else moving++;
      if (a.kind === 'b' && a.state !== 'home') beetleHome = false;
    });
    var all = sim.spawned === lv.ants.length;
    var stuck = all && moving === 0 && waiting > 0 && sim.ants.every(function (a) { return a.state !== 'wait' || a.waited > 2.5; });
    var settled = all && moving === 0 && (waiting === 0 || stuck);
    var total = lv.ants.length;
    var pass = home >= lv.need && (lv.ants.indexOf('b') < 0 || beetleHome);
    return { home: home, lost: lost, waiting: waiting, total: total, need: lv.need, settled: settled, pass: pass, beetleHome: beetleHome };
  }

  function stars(level, res, crumbs) {
    if (!res.pass) return 0;
    var s = 1;
    if (res.home === res.total) s++;
    if (crumbs <= level.par) s++;
    return s;
  }

  // run a build to the end without drawing anything
  function runHeadless(level, build, maxTime) {
    var sim = createSim(level, build), limit = maxTime || TIME_LIMIT, peak = 0, snaps = 0;
    while (!sim.done && sim.t < limit) step(sim, DT);
    sim.beams.forEach(function (b) { if (b.peak > peak) peak = b.peak; if (b.broken) snaps++; });
    var res = result(sim), c = cost(build);
    res.cost = c; res.stars = stars(level, res, c); res.peak = peak; res.snaps = snaps; res.time = sim.t;
    res.falls = sim.events.filter(function (e) { return e.type === 'fall'; }).map(function (e) { return e.why; });
    return res;
  }


  /* ---------- blueprints: dotted "trace me" bridges for the first jobs ----------
     Each segment is [material, x1, y1, x2, y2], in the order a beginner should build them
     (every segment starts on a pin or on a joint an earlier segment made). */
  var BLUEPRINTS = {
    crack: [['twig', 440, 360, 520, 360]],
    puddle: [['twig', 400, 340, 480, 340], ['twig', 480, 340, 560, 340],
      ['needle', 400, 420, 480, 340], ['needle', 560, 420, 480, 340]],
    gutter: [['twig', 360, 320, 440, 320], ['twig', 440, 320, 520, 320], ['twig', 520, 320, 600, 320],
      ['needle', 360, 320, 400, 400], ['needle', 400, 400, 440, 320], ['needle', 440, 320, 480, 400],
      ['needle', 480, 400, 520, 320], ['needle', 520, 320, 560, 400], ['needle', 560, 400, 600, 320],
      ['needle', 400, 400, 480, 400], ['needle', 480, 400, 560, 400],
      ['needle', 360, 400, 400, 400], ['needle', 560, 400, 600, 400]]
  };
  function hasBeamAt(build, x1, y1, x2, y2) {
    var a = findNode(build, x1, y1), b = findNode(build, x2, y2);
    if (a < 0 || b < 0) return false;
    return build.beams.some(function (bm) { return (bm.a === a && bm.b === b) || (bm.a === b && bm.b === a); });
  }
  // the next blueprint segment still to build, oriented so it starts on an existing node; null when done
  function nextBlueprint(levelId, build) {
    var bp = BLUEPRINTS[levelId];
    if (!bp) return null;
    for (var i = 0; i < bp.length; i++) {
      var s = bp[i];
      if (hasBeamAt(build, s[1], s[2], s[3], s[4])) continue;
      if (findNode(build, s[1], s[2]) >= 0) return { i: i, mat: s[0], ax: s[1], ay: s[2], bx: s[3], by: s[4] };
      if (findNode(build, s[3], s[4]) >= 0) return { i: i, mat: s[0], ax: s[3], ay: s[4], bx: s[1], by: s[2] };
      return { i: i, mat: s[0], ax: s[1], ay: s[2], bx: s[3], by: s[4], stuck: true };
    }
    return null;
  }

  /* ---------- friend challenge ----------
     A link carries a job and the crumbs a friend spent: "#c=gutter.62". No server: the friend
     opens it, builds, and wins by passing the job for fewer crumbs. */
  function challengeHash(levelId, crumbs) { return '#c=' + levelId + '.' + Math.round(crumbs); }
  function parseChallenge(hash) {
    var m = /(?:^#|[#&])c=([a-z]+)\.(\d{1,4})(?:$|&)/.exec(String(hash || ''));
    if (!m) return null;
    var li = -1;
    LEVELS.forEach(function (l, i) { if (l.id === m[1]) li = i; });
    var c = +m[2];
    if (li < 0 || c < 1 || c > LEVELS[li].budget) return null;
    return { level: m[1], li: li, crumbs: c };
  }
  // 'won' (passed, cheaper), 'tie' (passed, same), 'lost' (passed, dearer), 'fail' (didn't pass)
  function challengeVerdict(ch, res, crumbs) {
    if (!res.pass) return 'fail';
    return crumbs < ch.crumbs ? 'won' : crumbs === ch.crumbs ? 'tie' : 'lost';
  }
  function shareText(level, li, res, crumbs, st, url) {
    var walk = '', i;
    for (i = 0; i < res.home; i++) walk += '🐜';
    for (i = 0; i < res.total - res.home; i++) walk += '🪂';
    return '🌉 Tiny Truss Co. · Job ' + (li + 1) + ': ' + level.name + '\n' +
      '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) + ' · ' + crumbs + ' crumbs\n' + walk + '\n' +
      'Can you build it cheaper? ' + url + challengeHash(level.id, crumbs);
  }

  var api = {
    W: W, H: H, GRID: GRID, GRAVITY: GRAVITY, DT: DT, MAX_CLIMB: MAX_CLIMB, KIND: KIND,
    MATERIALS: MATERIALS, MATERIAL_ORDER: MATERIAL_ORDER, LEVELS: LEVELS,
    snap: snap, insideSolid: insideSolid, solidsOf: solidsOf, anchorsOf: anchorsOf,
    newBuild: newBuild, findNode: findNode, checkBeam: checkBeam, addBeam: addBeam, removeBeam: removeBeam,
    beamAt: beamAt, beamLength: beamLength, cost: cost, serialize: serialize, deserialize: deserialize,
    nestX: nestX, goalX: goalX, createSim: createSim, step: step, result: result, stars: stars, antPos: antPos, runHeadless: runHeadless,
    BLUEPRINTS: BLUEPRINTS, nextBlueprint: nextBlueprint, hasBeamAt: hasBeamAt,
    challengeHash: challengeHash, parseChallenge: parseChallenge, challengeVerdict: challengeVerdict, shareText: shareText
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TT = api;
})(this);
