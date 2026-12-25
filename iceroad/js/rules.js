/* Ice Road: rules and bridge maths with no DOM, so Node can test them.
   Run the tests with: node iceroad/tests/rules.test.js

   The twist: every lake is tested three times in one season.
     ❄️ Deep winter: thick ice. A heavy timber truck crosses. Pins on the ice hold well.
     🌤 Thaw: thin ice is gone, thick ice is weaker. A dog sled crosses.
     🌊 Break-up: no ice at all. A walker crosses.
   The same bridge must survive all three, and damage carries over. So ice props are a cheap
   way to carry today's heavy truck, but the bridge must also stand on its own by spring.

   The world is 640 x 384 px, y points down, grid 32. A bridge is nodes joined by beams.
   Beams are pin jointed (a truss), so it only stands if it is made of triangles. The maths is
   a plain linear truss solve (stiffness method): each beam gets a force we compare with its
   strength. A beam that is too weak snaps and we solve again, so a bridge can lose a beam and
   still stand if the rest can carry the load. */
(function (root) {
  'use strict';

  var W = 640, H = 384, GRID = 32, WATER = 256;

  /* ---------- materials ----------
     strength: largest pull before it snaps. crush: largest push. weight per px.
     price: coins per px. stiff: EA (only matters for how much it sags). */
  var MATERIALS = {
    plank: { id: 'plank', name: 'Plank', icon: '🪵', road: true, rope: false, weight: 0.03, price: 0.10,
             strength: 150, crush: 150, stiff: 1.2e5, maxLen: 96, color: '#9a6a3a' },
    pole:  { id: 'pole', name: 'Pole', icon: '🦯', road: false, rope: false, weight: 0.015, price: 0.05,
             strength: 100, crush: 100, stiff: 8e4, maxLen: 128, color: '#c9a66b' },
    cable: { id: 'cable', name: 'Cable', icon: '🪢', road: false, rope: true, weight: 0.004, price: 0.07,
             strength: 220, crush: 0, stiff: 6e4, maxLen: 288, color: '#4b5563' }
  };
  var MATERIAL_ORDER = ['plank', 'pole', 'cable'];

  /* ---------- seasons ----------
     ice: how strong each kind of ice is (0 = gone). */
  var SEASONS = [
    { id: 'winter', name: 'Deep winter', icon: '❄️', ice: { thick: 1, thin: 0.7 } },
    { id: 'thaw',   name: 'Thaw',        icon: '🌤️', ice: { thick: 0.45, thin: 0 } },
    { id: 'spring', name: 'Break-up',    icon: '🌊', ice: { thick: 0, thin: 0 } }
  ];
  var VEHICLES = {
    // axles: distance behind the front where the weight rests (shared evenly)
    truck:  { id: 'truck',  name: 'Timber truck', icon: '🚛', axles: [0, 64] },
    sled:   { id: 'sled',   name: 'Dog sled',     icon: '🛷', axles: [0, 32] },
    walker: { id: 'walker', name: 'Walker',       icon: '🚶', axles: [0] },
    bus:    { id: 'bus',    name: 'Ice bus',      icon: '🚌', axles: [0, 64] },
    moose:  { id: 'moose',  name: 'Moose',        icon: '🫎', axles: [0, 32] },
    bike:   { id: 'bike',   name: 'Cyclist',      icon: '🚲', axles: [0] }
  };
  var ICE_CAP = 150;  // the most a pin on thick winter ice can hold

  /* ---------- lakes ----------
     left / right: shore top (y) and edge (x). The edge corners are where the road starts and ends.
     pins: extra fixed points on the shore walls, rocks and pine trees (never melt).
     ice: stretches of ice on the water line, { from, to, thick }. Every grid point on them is an ice pin.
     rocks: polygons you can't build through (the pins on them are in pins).
     loads: what crosses in each season: [vehicle id, weight].
     budget: most coins you may spend. par: spend this or less for the third star. good: two stars. */
  var LAKES = [
    { id: 'creek', name: 'Frozen Creek', left: { x: 288, y: 192 }, right: { x: 352, y: 192 },
      pins: [], ice: [{ from: 288, to: 352, thick: false }], rocks: [], trees: [],
      materials: ['plank'], loads: [['truck', 60], ['sled', 25], ['walker', 10]], budget: 20, good: 10, par: 7,
      tip: 'Drag a plank from shore to shore.' },
    { id: 'bay', name: 'Narrow Bay', left: { x: 256, y: 192 }, right: { x: 384, y: 192 },
      pins: [{ x: 256, y: 224 }, { x: 384, y: 224 }], ice: [{ from: 256, to: 384, thick: false }], rocks: [], trees: [],
      materials: ['plank', 'pole'], loads: [['truck', 60], ['sled', 25], ['walker', 10]], budget: 40, good: 28, par: 22,
      tip: 'The ice melts by spring. Brace the middle with poles from the shore pins.' },
    { id: 'props', name: 'Truck Day', left: { x: 192, y: 192 }, right: { x: 448, y: 192 },
      pins: [{ x: 192, y: 224 }, { x: 448, y: 224 }], ice: [{ from: 192, to: 448, thick: true }], rocks: [], trees: [],
      materials: ['plank', 'pole'], loads: [['truck', 140], ['sled', 40], ['walker', 12]], budget: 110, good: 80, par: 65,
      tip: 'A huge truck today, only a walker in spring. Prop the road on the ice for now.' },
    { id: 'thin', name: 'Thin Spots', left: { x: 160, y: 192 }, right: { x: 480, y: 192 },
      pins: [{ x: 160, y: 224 }, { x: 480, y: 224 }],
      ice: [{ from: 160, to: 256, thick: true }, { from: 256, to: 384, thick: false }, { from: 384, to: 480, thick: true }], rocks: [], trees: [],
      materials: ['plank', 'pole'], loads: [['truck', 120], ['sled', 60], ['walker', 12]], budget: 140, good: 100, par: 80,
      tip: 'Blue ice is thin and goes first. White ice lasts into the thaw.' },
    { id: 'rock', name: 'Granite Rock', left: { x: 128, y: 192 }, right: { x: 512, y: 192 },
      pins: [{ x: 128, y: 224 }, { x: 512, y: 224 }, { x: 320, y: 224 }],
      ice: [{ from: 128, to: 288, thick: false }, { from: 352, to: 512, thick: false }],
      rocks: [[[288, 256], [296, 236], [320, 224], [344, 236], [352, 256]]], trees: [],
      materials: ['plank', 'pole'], loads: [['truck', 80], ['sled', 40], ['walker', 15]], budget: 125, good: 90, par: 70,
      tip: 'A rock never melts. Lean on it.' },
    { id: 'pines', name: 'Pine Point', left: { x: 160, y: 192 }, right: { x: 480, y: 192 },
      pins: [{ x: 160, y: 224 }, { x: 480, y: 224 }, { x: 128, y: 64 }, { x: 512, y: 64 }],
      ice: [{ from: 160, to: 480, thick: false }], rocks: [], trees: [128, 512],
      materials: ['plank', 'pole', 'cable'], loads: [['truck', 90], ['sled', 50], ['walker', 20]], budget: 160, good: 115, par: 90,
      tip: 'Cables only pull. Hang the road from the pine trees.' },
    { id: 'step', name: 'High Bank', left: { x: 160, y: 224 }, right: { x: 480, y: 160 },
      pins: [{ x: 160, y: 256 }, { x: 480, y: 224 }, { x: 512, y: 64 }],
      ice: [{ from: 160, to: 320, thick: true }, { from: 320, to: 480, thick: false }], rocks: [], trees: [512],
      materials: ['plank', 'pole', 'cable'], loads: [['truck', 110], ['sled', 50], ['walker', 15]], budget: 135, good: 95, par: 75,
      tip: 'The far bank is higher. Keep the road gentle.' },
    { id: 'moose', name: 'Moose Crossing', left: { x: 128, y: 192 }, right: { x: 512, y: 192 },
      pins: [{ x: 128, y: 224 }, { x: 512, y: 224 }, { x: 96, y: 64 }, { x: 544, y: 64 }],
      ice: [{ from: 128, to: 224, thick: true }, { from: 224, to: 416, thick: false }, { from: 416, to: 512, thick: true }], rocks: [], trees: [96, 544],
      materials: ['plank', 'pole', 'cable'], loads: [['truck', 100], ['sled', 50], ['moose', 45]], budget: 160, good: 115, par: 90,
      tip: 'A moose crosses in spring. It is heavier than a walker!' },
    { id: 'islands', name: 'Two Islets', left: { x: 64, y: 192 }, right: { x: 576, y: 192 },
      pins: [{ x: 64, y: 224 }, { x: 576, y: 224 }, { x: 224, y: 224 }, { x: 416, y: 224 }],
      ice: [{ from: 64, to: 192, thick: true }, { from: 256, to: 384, thick: false }, { from: 448, to: 576, thick: true }],
      rocks: [[[192, 256], [200, 236], [224, 224], [248, 236], [256, 256]], [[384, 256], [392, 236], [416, 224], [440, 236], [448, 256]]], trees: [],
      materials: ['plank', 'pole', 'cable'], loads: [['bus', 120], ['sled', 50], ['bike', 25]], budget: 260, good: 190, par: 150,
      tip: 'An ice bus in winter, a cyclist in spring.' },
    { id: 'lake', name: 'The Big Lake', left: { x: 64, y: 192 }, right: { x: 576, y: 192 },
      pins: [{ x: 64, y: 224 }, { x: 576, y: 224 }, { x: 32, y: 32 }, { x: 608, y: 32 }],
      ice: [{ from: 64, to: 192, thick: true }, { from: 192, to: 448, thick: false }, { from: 448, to: 576, thick: true }], rocks: [], trees: [32, 608],
      materials: ['plank', 'pole', 'cable'], loads: [['truck', 120], ['sled', 60], ['moose', 40]], budget: 300, good: 215, par: 170,
      tip: 'The longest road on the map. Make the village proud.' },
    // six harder ones, added 25 Dec 2026
    { id: 'onepine', name: 'One Old Pine', left: { x: 128, y: 192 }, right: { x: 512, y: 192 },
      pins: [{ x: 128, y: 224 }, { x: 512, y: 224 }, { x: 96, y: 32 }],
      ice: [{ from: 128, to: 320, thick: false }, { from: 320, to: 512, thick: true }], rocks: [], trees: [96],
      materials: ['plank', 'pole', 'cable'], loads: [['truck', 110], ['sled', 60], ['moose', 40]], budget: 170, good: 120, par: 93,
      tip: 'Only one pine to hang from. The other half has to stand by itself.' },
    { id: 'twobuses', name: 'Rush Hour', left: { x: 160, y: 192 }, right: { x: 480, y: 192 },
      pins: [{ x: 160, y: 224 }, { x: 480, y: 224 }], ice: [{ from: 160, to: 480, thick: true }], rocks: [], trees: [],
      materials: ['plank', 'pole'], loads: [['bus', 150], ['bus', 80], ['sled', 40]], budget: 160, good: 115, par: 90,
      tip: 'The bus runs in the thaw as well, when the ice holds only half as much.' },
    { id: 'steep', name: 'The Ski Slope', left: { x: 128, y: 224 }, right: { x: 512, y: 128 },
      pins: [{ x: 128, y: 256 }, { x: 512, y: 192 }, { x: 544, y: 32 }],
      ice: [{ from: 128, to: 256, thick: true }, { from: 256, to: 512, thick: false }], rocks: [], trees: [544],
      materials: ['plank', 'pole', 'cable'], loads: [['truck', 100], ['sled', 60], ['moose', 40]], budget: 210, good: 148, par: 115,
      tip: 'A long climb. Keep every plank gentle.' },
    { id: 'lonerock', name: 'Seal Rock', left: { x: 64, y: 192 }, right: { x: 576, y: 192 },
      pins: [{ x: 64, y: 224 }, { x: 576, y: 224 }, { x: 256, y: 224 }, { x: 608, y: 32 }],
      ice: [{ from: 64, to: 224, thick: false }, { from: 288, to: 576, thick: false }],
      rocks: [[[224, 256], [232, 236], [256, 224], [280, 236], [288, 256]]], trees: [608],
      materials: ['plank', 'pole', 'cable'], loads: [['truck', 100], ['sled', 60], ['moose', 45]], budget: 255, good: 180, par: 140,
      tip: 'The rock is not in the middle, and all the ice is thin.' },
    { id: 'noice', name: 'Open Water', left: { x: 96, y: 192 }, right: { x: 544, y: 192 },
      pins: [{ x: 96, y: 224 }, { x: 544, y: 224 }, { x: 64, y: 32 }, { x: 576, y: 32 }], ice: [], rocks: [], trees: [64, 576],
      materials: ['plank', 'pole', 'cable'], loads: [['bus', 90], ['truck', 80], ['moose', 60]], budget: 270, good: 190, par: 150,
      tip: 'A warm current. No ice at all, not even in winter.' },
    { id: 'archipelago', name: 'The Archipelago', left: { x: 32, y: 192 }, right: { x: 608, y: 192 },
      pins: [{ x: 32, y: 224 }, { x: 608, y: 224 }, { x: 160, y: 224 }, { x: 480, y: 224 }, { x: 320, y: 224 }],
      ice: [{ from: 32, to: 128, thick: false }, { from: 192, to: 288, thick: true }, { from: 352, to: 448, thick: false }, { from: 512, to: 608, thick: true }],
      rocks: [[[128, 256], [136, 236], [160, 224], [184, 236], [192, 256]], [[288, 256], [296, 236], [320, 224], [344, 236], [352, 256]], [[448, 256], [456, 236], [480, 224], [504, 236], [512, 256]]], trees: [],
      materials: ['plank', 'pole'], loads: [['bus', 140], ['truck', 100], ['moose', 60]], budget: 310, good: 220, par: 170,
      tip: 'Three rocks, four gaps, and heavy traffic in every season.' }
  ];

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
  function solidsOf(lake) {
    var L = lake.left, R = lake.right;
    return [[[0, L.y], [L.x, L.y], [L.x, H], [0, H]], [[R.x, R.y], [W, R.y], [W, H], [R.x, H]]].concat(lake.rocks || []);
  }
  function insideSolid(lake, x, y) {
    var s = solidsOf(lake);
    for (var i = 0; i < s.length; i++) {
      if (pointInPoly(x, y, s[i]) && pointInPoly(x + 0.5, y + 0.5, s[i]) && pointInPoly(x - 0.5, y - 0.5, s[i]) &&
          pointInPoly(x + 0.5, y - 0.5, s[i]) && pointInPoly(x - 0.5, y + 0.5, s[i])) return true;
    }
    return false;
  }
  // under the water line, away from any pin: no building in the lake
  function inWater(x, y) { return y > WATER + 0.5; }

  // every pin of a lake: { x, y, kind: 'start'|'end'|'shore'|'ice', thick }
  function pinsOf(lake) {
    var out = [{ x: lake.left.x, y: lake.left.y, kind: 'start' }, { x: lake.right.x, y: lake.right.y, kind: 'end' }];
    (lake.pins || []).forEach(function (p) { out.push({ x: p.x, y: p.y, kind: 'shore' }); });
    (lake.ice || []).forEach(function (s) {
      for (var x = s.from + GRID; x < s.to; x += GRID) {
        if (insideSolid(lake, x, WATER)) continue;
        if (out.some(function (p) { return p.x === x && p.y === WATER; })) continue;
        out.push({ x: x, y: WATER, kind: 'ice', thick: !!s.thick });
      }
    });
    return out;
  }
  // how much an ice pin holds in a season (Infinity for shore pins, 0 = melted)
  function capacity(pin, season) {
    if (pin.kind !== 'ice') return Infinity;
    return ICE_CAP * SEASONS[season].ice[pin.thick ? 'thick' : 'thin'];
  }
  // ice stretches still there in a season, for drawing
  function iceIn(lake, season) {
    var s = SEASONS[season].ice;
    return (lake.ice || []).filter(function (seg) { return s[seg.thick ? 'thick' : 'thin'] > 0; });
  }

  /* ---------- building ---------- */
  function newBuild(lake) {
    return { lake: lake.id, nodes: pinsOf(lake).map(function (p) { return { x: p.x, y: p.y, pin: true, kind: p.kind, thick: !!p.thick }; }), beams: [] };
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
  function checkBeam(build, lake, ax, ay, bx, by, mat) {
    var m = MATERIALS[mat];
    var out = { ok: false, reason: '', a: { x: snap(ax), y: snap(ay) }, b: { x: snap(bx), y: snap(by) } };
    out.len = dist(out.a.x, out.a.y, out.b.x, out.b.y);
    out.cost = m ? out.len * m.price : 0;
    if (!m || lake.materials.indexOf(mat) < 0) { out.reason = 'Not here.'; return out; }
    if (findNode(build, out.a.x, out.a.y) < 0) { out.reason = 'Start from a pin or a joint.'; return out; }
    if (out.len < GRID - 0.5) return out;
    if (out.len > m.maxLen + 0.5) { out.reason = 'Too long! ' + m.name + 's reach ' + (m.maxLen / GRID) + ' squares.'; return out; }
    if (out.b.x < 0 || out.b.x > W || out.b.y < 0 || out.b.y > H) { out.reason = 'Out of bounds.'; return out; }
    var bi = findNode(build, out.b.x, out.b.y);
    if (bi < 0 && (insideSolid(lake, out.b.x, out.b.y) || inWater(out.b.x, out.b.y))) { out.reason = 'Pin it to a pin, not the ground or water.'; return out; }
    if (bi < 0 && out.b.y >= WATER - 0.5) { out.reason = 'Only ice pins on the ice.'; return out; }
    for (var k = 1; k < 16; k++) {
      var t = k / 16, x = out.a.x + (out.b.x - out.a.x) * t, y = out.a.y + (out.b.y - out.a.y) * t;
      if (insideSolid(lake, x, y) || inWater(x, y)) { out.reason = 'That goes through the ground.'; return out; }
    }
    var ai = findNode(build, out.a.x, out.a.y);
    for (var i = 0; i < build.beams.length; i++) {
      var bb = build.beams[i];
      if ((bb.a === ai && bb.b === bi) || (bb.a === bi && bb.b === ai)) { out.reason = 'Already built.'; return out; }
    }
    if (cost(build) + out.cost > lake.budget + 0.5) { out.reason = 'Over budget! You have ' + lake.budget + ' coins.'; return out; }
    out.ok = true;
    return out;
  }
  function addBeam(build, lake, ax, ay, bx, by, mat) {
    var c = checkBeam(build, lake, ax, ay, bx, by, mat);
    if (!c.ok) return c;
    var ai = findNode(build, c.a.x, c.a.y), bi = findNode(build, c.b.x, c.b.y);
    if (bi < 0) { build.nodes.push({ x: c.b.x, y: c.b.y, pin: false, kind: '' }); bi = build.nodes.length - 1; }
    build.beams.push({ a: ai, b: bi, mat: mat });
    return c;
  }
  function removeBeam(build, index) {
    build.beams.splice(index, 1);
    var used = build.nodes.map(function (n) { return n.pin; });
    build.beams.forEach(function (b) { used[b.a] = used[b.b] = true; });
    var remap = [], nodes = [];
    build.nodes.forEach(function (n, i) { if (used[i]) { remap[i] = nodes.length; nodes.push(n); } });
    build.beams.forEach(function (b) { b.a = remap[b.a]; b.b = remap[b.b]; });
    build.nodes = nodes;
  }
  function beamAt(build, x, y, maxD) {
    var best = -1, bd = maxD;
    build.beams.forEach(function (b, i) {
      var a = build.nodes[b.a], c = build.nodes[b.b];
      var dx = c.x - a.x, dy = c.y - a.y, l2 = dx * dx + dy * dy || 1;
      var t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
      var d = dist(x, y, a.x + dx * t, a.y + dy * t);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  // build from a list of [x1, y1, x2, y2, mat] (for tests, blueprints and share links)
  function fromList(lake, list) {
    // beams may come in any order or direction: keep adding the ones that touch what is built
    var b = newBuild(lake), left = list.slice();
    for (var progress = true; progress && left.length;) {
      progress = false;
      left = left.filter(function (s) {
        var r = findNode(b, s[0], s[1]) >= 0 ? addBeam(b, lake, s[0], s[1], s[2], s[3], s[4]) :
          findNode(b, s[2], s[3]) >= 0 ? addBeam(b, lake, s[2], s[3], s[0], s[1], s[4]) : null;
        if (!r) return true;
        if (!r.ok) throw new Error('bad beam ' + s.join(',') + ': ' + r.reason);
        progress = true;
        return false;
      });
    }
    if (left.length) throw new Error('beams not connected: ' + JSON.stringify(left));
    return b;
  }
  function toList(build) {
    return build.beams.map(function (b) { var a = build.nodes[b.a], c = build.nodes[b.b]; return [a.x, a.y, c.x, c.y, b.mat]; });
  }
  function serialize(build) { return JSON.stringify(toList(build)); }
  function deserialize(lake, s) {
    var b = newBuild(lake);
    try {
      (JSON.parse(s) || []).forEach(function (e) { addBeam(b, lake, e[0], e[1], e[2], e[3], e[4]); });
    } catch (e) { /* keep what loaded */ }
    return b;
  }

  /* ---------- the road ----------
     The vehicle drives on planks from the start corner to the end corner, on the shortest way
     that is never steeper than 30 degrees. Returns a list of beam indexes (with direction) or null. */
  var MAX_SLOPE = Math.tan(31 * Math.PI / 180);
  function roadPath(build, broken) {
    var n = build.nodes.length, start = -1, end = -1;
    build.nodes.forEach(function (nd, i) { if (nd.kind === 'start') start = i; if (nd.kind === 'end') end = i; });
    var adj = build.nodes.map(function () { return []; });
    build.beams.forEach(function (b, i) {
      if (!MATERIALS[b.mat].road || (broken && broken[i])) return;
      var a = build.nodes[b.a], c = build.nodes[b.b];
      if (Math.abs(c.y - a.y) > Math.abs(c.x - a.x) * MAX_SLOPE + 0.01) return;
      adj[b.a].push([b.b, i]); adj[b.b].push([b.a, i]);
    });
    var d = [], prev = [], done = [];
    for (var k = 0; k < n; k++) { d[k] = Infinity; prev[k] = null; }
    d[start] = 0;
    for (;;) {
      var u = -1;
      for (k = 0; k < n; k++) if (!done[k] && d[k] < Infinity && (u < 0 || d[k] < d[u])) u = k;
      if (u < 0 || u === end) break;
      done[u] = true;
      adj[u].forEach(function (e) {
        var l = beamLength(build, build.beams[e[1]]);
        if (d[u] + l < d[e[0]]) { d[e[0]] = d[u] + l; prev[e[0]] = [u, e[1]]; }
      });
    }
    if (d[end] === Infinity) return null;
    var path = [], at = end;
    while (at !== start) { path.unshift({ beam: prev[at][1], from: prev[at][0], to: at }); at = prev[at][0]; }
    return path;
  }

  /* ---------- the truss solve ----------
     state: { broken: [bool per beam], gone: [bool per node] (melted or cracked pins) }
     loads: [{ node, fy }] extra downward loads. Returns forces per beam (+ pull, - push),
     reactions per pin, displacements, and whether it holds at all (mechanism -> collapse). */
  var EPS_K = 1e-7;
  function solve(build, lake, season, state, loads) {
    var nodes = build.nodes, beams = build.beams, nN = nodes.length;
    var active = beams.map(function (b, i) { return !state.broken[i]; });
    var slack = beams.map(function () { return false; });
    var fixed = nodes.map(function (nd, i) { return nd.pin && !state.gone[i]; });
    var res;
    for (var iter = 0; iter < 10; iter++) {
      res = solveOnce(nodes, beams, fixed, active.map(function (a, i) { return a && !slack[i]; }), loads);
      var changed = false;
      beams.forEach(function (b, i) {
        if (!active[i] || !MATERIALS[b.mat].rope) return;
        if (!slack[i] && res.force[i] < -1e-6) { slack[i] = true; changed = true; }
        else if (slack[i] && res.stretch[i] > 1e-9) { slack[i] = false; changed = true; }
      });
      if (!changed) break;
    }
    res.slack = slack;
    res.fixed = fixed;
    return res;
  }
  function solveOnce(nodes, beams, fixed, use, loads) {
    var nN = nodes.length, idx = [], n = 0, i;
    // dangling parts: free nodes held by one beam just hang; their weight goes to the other end
    var deg = nodes.map(function () { return 0; }), use2 = use.slice();
    beams.forEach(function (b, k) { if (use2[k]) { deg[b.a]++; deg[b.b]++; } });
    var hanging = beams.map(function () { return false; });
    for (var changed = true; changed;) {
      changed = false;
      beams.forEach(function (b, k) {
        if (!use2[k]) return;
        if ((!fixed[b.a] && deg[b.a] <= 1) || (!fixed[b.b] && deg[b.b] <= 1)) {
          use2[k] = false; hanging[k] = true; deg[b.a]--; deg[b.b]--; changed = true;
        }
      });
    }
    for (i = 0; i < nN; i++) { if (!fixed[i] && deg[i] > 0) { idx[i] = n; n += 2; } else idx[i] = -1; }
    var K = []; for (i = 0; i < n; i++) { K.push(new Float64Array(n)); }
    var F = new Float64Array(n);
    var fx = new Float64Array(nN), fy = new Float64Array(nN);
    // self weight (hanging beams pass theirs to whichever end is held)
    beams.forEach(function (b, k) {
      if (!use[k]) return;
      var a = nodes[b.a], c = nodes[b.b], w = dist(a.x, a.y, c.x, c.y) * MATERIALS[b.mat].weight;
      if (hanging[k]) {
        var to = (fixed[b.a] || deg[b.a] > 0) ? b.a : b.b;
        fy[to] += w;
      } else { fy[b.a] += w / 2; fy[b.b] += w / 2; }
    });
    (loads || []).forEach(function (l) { fy[l.node] += l.fy; });
    var geo = beams.map(function (b, k) {
      var a = nodes[b.a], c = nodes[b.b], L = dist(a.x, a.y, c.x, c.y);
      return { cx: (c.x - a.x) / L, cy: (c.y - a.y) / L, k: MATERIALS[b.mat].stiff / L };
    });
    var diag = 0;
    beams.forEach(function (b, k) {
      if (!use2[k]) return;
      var g = geo[k], m = [g.cx * g.cx, g.cx * g.cy, g.cy * g.cy];
      var ia = idx[b.a], ib = idx[b.b];
      var e = [[m[0], m[1]], [m[1], m[2]]];
      for (var r = 0; r < 2; r++) for (var s = 0; s < 2; s++) {
        var v = g.k * e[r][s];
        if (ia >= 0) K[ia + r][ia + s] += v;
        if (ib >= 0) K[ib + r][ib + s] += v;
        if (ia >= 0 && ib >= 0) { K[ia + r][ib + s] -= v; K[ib + r][ia + s] -= v; }
      }
      diag = Math.max(diag, g.k);
    });
    // a whisper of stiffness to the world so a wobbly bridge gives a huge sag instead of a crash
    for (i = 0; i < n; i++) K[i][i] += diag * EPS_K;
    for (i = 0; i < nN; i++) if (idx[i] >= 0) { F[idx[i]] = fx[i]; F[idx[i] + 1] = fy[i]; }
    var u = gauss(K, F);
    var ux = new Float64Array(nN), uy = new Float64Array(nN);
    for (i = 0; i < nN; i++) if (idx[i] >= 0) { ux[i] = u[idx[i]]; uy[i] = u[idx[i] + 1]; }
    var force = [], stretch = [];
    beams.forEach(function (b, k) {
      var g = geo[k], d = (ux[b.b] - ux[b.a]) * g.cx + (uy[b.b] - uy[b.a]) * g.cy;
      stretch[k] = use2[k] ? d : 0;
      force[k] = use2[k] ? g.k * d : 0;
    });
    // reactions at held pins: what the pin has to push back with
    var rx = new Float64Array(nN), ry = new Float64Array(nN);
    for (i = 0; i < nN; i++) if (fixed[i]) { rx[i] = -fx[i]; ry[i] = -fy[i]; }
    beams.forEach(function (b, k) {
      if (!use2[k]) return;
      var g = geo[k], N = force[k];
      // a pulled beam pulls node a towards b
      if (fixed[b.a]) { rx[b.a] -= N * g.cx; ry[b.a] -= N * g.cy; }
      if (fixed[b.b]) { rx[b.b] += N * g.cx; ry[b.b] += N * g.cy; }
    });
    var maxU = 0;
    for (i = 0; i < nN; i++) maxU = Math.max(maxU, Math.hypot(ux[i], uy[i]));
    return { force: force, stretch: stretch, ux: ux, uy: uy, rx: rx, ry: ry, hanging: hanging, used: use2, maxU: maxU, wobbly: maxU > 4 };
  }
  function gauss(K, F) {
    var n = F.length, A = K, b = Float64Array.from(F), i, j, k;
    for (i = 0; i < n; i++) {
      var p = i, big = Math.abs(A[i][i]);
      for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > big) { big = Math.abs(A[j][i]); p = j; }
      if (p !== i) { var t = A[i]; A[i] = A[p]; A[p] = t; var tb = b[i]; b[i] = b[p]; b[p] = tb; }
      var piv = A[i][i] || 1e-30;
      for (j = i + 1; j < n; j++) {
        var f = A[j][i] / piv;
        if (!f) continue;
        var rj = A[j], ri = A[i];
        for (k = i; k < n; k++) rj[k] -= f * ri[k];
        b[j] -= f * b[i];
      }
    }
    var x = new Float64Array(n);
    for (i = n - 1; i >= 0; i--) {
      var s = b[i];
      for (k = i + 1; k < n; k++) s -= A[i][k] * x[k];
      x[i] = s / (A[i][i] || 1e-30);
    }
    return x;
  }
  // how hard a beam is working: 1 = at its limit
  function usage(b, N) {
    var m = MATERIALS[b.mat];
    if (N >= 0) return N / m.strength;
    return m.crush > 0 ? -N / m.crush : 0;
  }

  /* ---------- one season test ----------
     Drives the season's vehicle across in small steps. At every step beams over their limit
     snap (worst first) and ice pins that are pushed too hard crack, then we solve again.
     Returns frames for the animation and the outcome. state carries damage to the next season. */
  var STEP = 8; // px of road per sample
  function runSeason(build, lake, season, state) {
    var load = lake.loads[season], veh = VEHICLES[load[0]], weight = load[1];
    var frames = [], events = [];
    // melt: pins that are gone this season
    build.nodes.forEach(function (nd, i) {
      if (nd.pin && nd.kind === 'ice' && !state.gone[i] && capacity(nd, season) <= 0) { state.gone[i] = true; events.push({ t: 0, type: 'melt', node: i }); }
    });
    var out = { season: season, vehicle: veh.id, weight: weight, frames: frames, events: events, ok: false, why: '' };
    function settle(loads, t) {
      // keep solving until nothing else snaps or cracks
      for (var guard = 0; guard < 80; guard++) {
        var r = solve(build, lake, season, state, loads);
        if (r.wobbly) return { r: r, collapse: true };
        var worst = -1, wu = 1;
        build.beams.forEach(function (b, i) {
          if (state.broken[i] || !r.used[i]) return;
          var u = usage(b, r.force[i]);
          if (u > wu) { wu = u; worst = i; }
        });
        var crack = -1, cu = 1;
        build.nodes.forEach(function (nd, i) {
          if (!r.fixed[i] || nd.kind !== 'ice') return;
          var u = Math.hypot(r.rx[i], r.ry[i]) / capacity(nd, season);
          if (u > cu) { cu = u; crack = i; }
        });
        if (worst < 0 && crack < 0) return { r: r, collapse: false };
        if (crack >= 0 && (worst < 0 || cu > wu)) { state.gone[crack] = true; events.push({ t: t, type: 'crack', node: crack }); }
        else { state.broken[worst] = true; events.push({ t: t, type: 'snap', beam: worst }); }
      }
      return { r: solve(build, lake, season, state, loads), collapse: true };
    }
    var s0 = settle([], 0);
    frames.push(frame(build, s0.r, null, 0, state));
    if (s0.collapse) { out.why = 'fell'; out.at = 0; return out; }
    var path = roadPath(build, state.broken);
    if (!path) { out.why = 'noroad'; out.at = 0; return out; }
    var total = 0;
    path.forEach(function (p) { p.len = beamLength(build, build.beams[p.beam]); p.at = total; total += p.len; });
    out.path = path; out.length = total;
    var back = veh.axles[veh.axles.length - 1], each = weight / veh.axles.length;
    function segAt(dd) {
      var seg = path[0];
      for (var k = 0; k < path.length; k++) if (dd >= path[k].at - 1e-9) seg = path[k];
      return seg;
    }
    for (var d = STEP; d <= total + back + 0.01; d += STEP) {
      var loads = [], on = [];
      veh.axles.forEach(function (off) {
        var dd = d - off;
        if (dd <= 0 || dd >= total) return;  // still on the shore
        var seg = segAt(dd), t = (dd - seg.at) / seg.len;
        loads.push({ node: seg.from, fy: each * (1 - t) }, { node: seg.to, fy: each * t });
        on.push(seg.beam);
      });
      var tt = Math.min(1, d / (total + back));
      var s = settle(loads, tt);
      var road = roadPath(build, state.broken);
      frames.push(frame(build, s.r, { d: d }, tt, state));
      if (s.collapse || on.some(function (bi) { return state.broken[bi]; })) { out.why = 'fell'; out.at = tt; return out; }
      if (!road) { out.why = 'broke'; out.at = tt; return out; }
    }
    out.ok = true;
    return out;
  }
  function frame(build, r, veh, t, state) {
    return {
      t: t, veh: veh,
      ux: Array.from(r.ux), uy: Array.from(r.uy),
      use: build.beams.map(function (b, i) { return state.broken[i] ? -1 : (r.slack[i] ? 0 : usage(b, r.force[i])); }),
      broken: state.broken.slice(), gone: state.gone.slice(), hanging: r.hanging.slice(),
      pinUse: build.nodes.map(function (nd, i) { return nd.kind === 'ice' && r.fixed[i] ? Math.hypot(r.rx[i], r.ry[i]) / Math.max(1e-9, capacity(nd, 0)) : 0; })
    };
  }

  /* ---------- the whole season ---------- */
  function runAll(build, lake) {
    var state = { broken: build.beams.map(function () { return false; }), gone: build.nodes.map(function () { return false; }) };
    var seasons = [];
    for (var s = 0; s < SEASONS.length; s++) {
      var r = runSeason(build, lake, s, state);
      seasons.push(r);
      if (!r.ok) break;
    }
    var passed = seasons.filter(function (r) { return r.ok; }).length;
    var c = cost(build);
    var usedIce = build.beams.some(function (b) { return build.nodes[b.a].kind === 'ice' || build.nodes[b.b].kind === 'ice'; });
    var snapped = state.broken.filter(Boolean).length;
    return { seasons: seasons, passed: passed, ok: passed === SEASONS.length, cost: c, stars: starsFor(lake, passed === SEASONS.length, c),
      usedIce: usedIce, snapped: snapped, state: state };
  }
  function starsFor(lake, ok, c) {
    if (!ok) return 0;
    return c <= lake.par ? 3 : c <= lake.good ? 2 : 1;
  }
  // points for the daily lake and the board: 1000 per season survived, + 10 per coin left over
  function points(lake, res) {
    return res.passed * 1000 + (res.ok ? Math.max(0, lake.budget - res.cost) * 10 : 0);
  }

  /* ---------- daily lake ----------
     A seeded lake, the same for everyone that day. Its budget comes from a plain truss we know
     holds, so every daily can be done. */
  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  // A Pratt-style truss we trust: planks along the road, poles above. Used for the daily budget.
  function referenceTruss(lake) {
    var L = lake.left, R = lake.right, list = [];
    var n = Math.round((R.x - L.x) / GRID), y = L.y, top = y - 2 * GRID;
    for (var i = 0; i < n; i++) list.push([L.x + i * GRID, y, L.x + (i + 1) * GRID, y, 'plank']);
    for (i = 1; i < n; i++) list.push([L.x + i * GRID, y, L.x + i * GRID, top, 'pole']);
    for (i = 1; i < n - 1; i++) list.push([L.x + i * GRID, top, L.x + (i + 1) * GRID, top, 'pole']);
    list.push([L.x, y, L.x + GRID, top, 'pole']);
    list.push([R.x, y, R.x - GRID, top, 'pole']);
    var mid = n / 2;
    for (i = 1; i < n - 1; i++) {
      if (i < mid) list.push([L.x + i * GRID, top, L.x + (i + 1) * GRID, y, 'pole']);
      else list.push([L.x + (i + 1) * GRID, top, L.x + i * GRID, y, 'pole']);
    }
    return list;
  }
  // the daily's known bridge: the plain truss plus a pole down to every ice pin or rock under the road
  function dailyReference(lake) {
    var L = Object.assign({}, lake, { budget: 1e9 }), b = fromList(L, referenceTruss(lake));
    pinsOf(lake).forEach(function (p) {
      if (p.x <= lake.left.x || p.x >= lake.right.x || p.y <= lake.left.y) return;
      addBeam(b, L, p.x, lake.left.y, p.x, p.y, 'pole');
    });
    return b;
  }
  function dailyLake(seed, date) {
    var r = rng(seed);
    for (var tries = 0; tries < 40; tries++) {
      var cells = 6 + Math.floor(r() * 7);              // 6..12 squares wide
      if (cells % 2) cells++;
      var lx = snap((W - cells * GRID) / 2), rx = lx + cells * GRID;
      var y = 192;
      var lake = { id: 'daily', daily: true, name: 'Daily lake ' + date, left: { x: lx, y: y }, right: { x: rx, y: y },
        pins: [{ x: lx, y: y + GRID }, { x: rx, y: y + GRID }], ice: [], rocks: [], trees: [],
        materials: ['plank', 'pole', 'cable'], tip: 'Same lake for everyone today.' };
      // ice: thick near the shores, thin in the middle (sometimes all thick or all thin)
      var style = pick(r, ['edges', 'all', 'thin', 'patchy']);
      var a = lx, b = rx, third = snap(cells / 3) * GRID || GRID;
      if (style === 'edges') lake.ice = [{ from: a, to: a + third, thick: true }, { from: a + third, to: b - third, thick: false }, { from: b - third, to: b, thick: true }];
      else if (style === 'all') lake.ice = [{ from: a, to: b, thick: true }];
      else if (style === 'thin') lake.ice = [{ from: a, to: b, thick: false }];
      else lake.ice = [{ from: a, to: a + third, thick: false }, { from: a + third, to: b - third, thick: true }, { from: b - third, to: b, thick: false }];
      if (r() < 0.45) {
        var tx = lx - GRID; lake.pins.push({ x: tx, y: 64 }, { x: rx + GRID, y: 64 }); lake.trees = [tx, rx + GRID];
      }
      if (cells >= 8 && r() < 0.4) {
        var cx = snap((lx + rx) / 2);
        lake.rocks.push([[cx - 32, 256], [cx - 24, 236], [cx, 224], [cx + 24, 236], [cx + 32, 256]]);
        lake.pins.push({ x: cx, y: 224 });
        lake.ice = lake.ice.map(function (s) { return s; });
      }
      var heavy = pick(r, [['truck', 80 + Math.floor(r() * 5) * 10], ['bus', 90 + Math.floor(r() * 4) * 10]]);
      lake.loads = [heavy, ['sled', 30 + Math.floor(r() * 3) * 10], pick(r, [['walker', 12], ['bike', 20], ['moose', 35]])];
      lake.budget = 1e9; lake.par = 0; lake.good = 0;
      var res = runAll(dailyReference(lake), lake);
      if (!res.ok) continue;
      lake.budget = Math.ceil(res.cost * 1.25 / 5) * 5;
      lake.good = Math.round(res.cost * 0.95);
      lake.par = Math.round(res.cost * 0.8);
      return lake;
    }
    return null;
  }

  /* ---------- badges ---------- */
  var BADGES = [
    { id: 'first',   icon: '🛣️', name: 'First Road',     text: 'Get a road through all three seasons.' },
    { id: 'props',   icon: '🧊', name: 'Ice Whisperer',  text: 'Pass a lake while using ice pins.' },
    { id: 'noice',   icon: '🌉', name: 'No Ice Needed',  text: 'Pass a lake with ice, without touching the ice.' },
    { id: 'thrift',  icon: '🪙', name: 'Penny Pincher',  text: 'Get three stars on a lake.' },
    { id: 'tough',   icon: '🩹', name: 'Still Standing', text: 'Pass even though a beam snapped.' },
    { id: 'half',    icon: '🗺️', name: 'Halfway North',  text: 'Pass five lakes.' },
    { id: 'all',     icon: '🏔️', name: 'Lake Master',    text: 'Pass every lake.' },
    { id: 'stars',   icon: '🌟', name: 'Northern Lights', text: 'Three stars on every lake.' },
    { id: 'daily',   icon: '📅', name: 'Daily Driver',   text: 'Finish a daily lake.' },
    { id: 'streak3', icon: '🔥', name: 'Three Days',     text: 'A 3 day daily streak.' },
    { id: 'streak7', icon: '🔥', name: 'Ice Road Week',  text: 'A 7 day daily streak.' },
    { id: 'friend',  icon: '🤝', name: 'Good Neighbour', text: 'Share a result with a friend.' }
  ];
  // which badges a save has earned now (returns the new ones and adds them)
  function checkBadges(save, ctx) {
    var got = [];
    function give(id) { if (!save.badges[id]) { save.badges[id] = true; got.push(id); } }
    ctx = ctx || {};
    var passed = LAKES.filter(function (l) { return (save.stars[l.id] || 0) > 0; }).length;
    if (passed > 0 || (ctx.res && ctx.res.ok)) give('first');
    if (ctx.res && ctx.res.ok && ctx.res.usedIce) give('props');
    if (ctx.res && ctx.res.ok && !ctx.res.usedIce && ctx.lake && (ctx.lake.ice || []).length) give('noice');
    if (ctx.res && ctx.res.ok && ctx.res.snapped > 0) give('tough');
    if (LAKES.some(function (l) { return save.stars[l.id] === 3; })) give('thrift');
    if (passed >= 5) give('half');
    if (passed === LAKES.length) give('all');
    if (LAKES.every(function (l) { return save.stars[l.id] === 3; })) give('stars');
    if (ctx.daily) give('daily');
    if (ctx.streak >= 3) give('streak3');
    if (ctx.streak >= 7) give('streak7');
    if (ctx.shared) give('friend');
    return got;
  }

  function freshSave() { return { stars: {}, best: {}, builds: {}, badges: {}, seen: {} }; }
  function totalStars(save) { return LAKES.reduce(function (s, l) { return s + (save.stars[l.id] || 0); }, 0); }
  function unlocked(save, i) { return i === 0 || (save.stars[LAKES[i - 1].id] || 0) > 0 || (save.stars[LAKES[i].id] || 0) > 0; }

  // share text: one emoji per season
  function shareLine(lake, res) {
    var marks = SEASONS.map(function (s, i) { return s.icon + (i < res.passed ? '✅' : i === res.passed ? '💦' : '⬜'); }).join(' ');
    return marks + (res.ok ? ' · ' + res.cost + ' coins' : '');
  }

  var api = {
    W: W, H: H, GRID: GRID, WATER: WATER, MATERIALS: MATERIALS, MATERIAL_ORDER: MATERIAL_ORDER, SEASONS: SEASONS,
    VEHICLES: VEHICLES, LAKES: LAKES, BADGES: BADGES, ICE_CAP: ICE_CAP,
    snap: snap, dist: dist, solidsOf: solidsOf, insideSolid: insideSolid, pinsOf: pinsOf, capacity: capacity, iceIn: iceIn,
    newBuild: newBuild, findNode: findNode, beamLength: beamLength, cost: cost, checkBeam: checkBeam, addBeam: addBeam,
    removeBeam: removeBeam, beamAt: beamAt, fromList: fromList, toList: toList, serialize: serialize, deserialize: deserialize,
    roadPath: roadPath, solve: solve, usage: usage, runSeason: runSeason, runAll: runAll, starsFor: starsFor, points: points,
    rng: rng, dailyLake: dailyLake, dailyReference: dailyReference, referenceTruss: referenceTruss, checkBadges: checkBadges, freshSave: freshSave,
    totalStars: totalStars, unlocked: unlocked, shareLine: shareLine
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.IceRoad = api;
})(this);
