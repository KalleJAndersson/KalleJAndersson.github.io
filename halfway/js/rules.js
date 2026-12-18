/* Meet Me Halfway: two builders, two cliffs, one bridge. Rules with no DOM, so Node can test them.
   Run the tests with: node halfway/tests/rules.test.js

   Each builder makes half a bridge from their own cliff and never sees the other half: it is
   hidden in the fog. Both halves end on the misty middle line (x = 480). When the fog lifts,
   joints on the middle line that are at the same height shake hands; joints one grid step
   apart get tugged together; anything further apart misses. Then the travellers cross.

   The beam physics is borrowed from Tiny Truss Co. (../antbridge/js/rules.js, global TT), so a
   bridge that would stand there stands here too. */
(function (root) {
  'use strict';
  var TT = root.TT || (typeof require === 'function' ? require('../../antbridge/js/rules.js') : null);
  var W = TT.W, H = TT.H, GRID = TT.GRID, M = TT.MATERIALS;
  var MID = 480;            // the misty middle line
  var TUG = GRID;           // joints this close get tugged together
  var VIEW = { L: [0, MID + 40], R: [MID - 40, W] }; // what each builder sees (x range)

  /* Shouts: before the fog lifts you may shout roughly how high your half ends.
     Three bands of three grid rows each. */
  var BANDS = [
    { id: 'high', icon: '⬆️', name: 'High', ys: [260, 280, 300] },
    { id: 'mid', icon: '➡️', name: 'Middle', ys: [320, 340, 360] },
    { id: 'low', icon: '⬇️', name: 'Low', ys: [380, 400, 420] }
  ];
  function bandOf(y) { for (var i = 0; i < BANDS.length; i++) if (BANDS[i].ys.indexOf(y) >= 0) return BANDS[i].id; return ''; }

  function ants(n, extra) { var a = []; for (var i = 0; i < n; i++) a.push('a'); return a.concat(extra || []); }
  function mix(n, every, kind) { var a = []; for (var i = 0; i < n; i++) a.push(i % every === every - 1 ? kind : 'a'); return a; }

  /* Canyons. Same shape as a Tiny Truss level. `budget` is per builder (each half), `par` is the
     whole bridge. Travellers walk from the red village (left) to the blue village (right):
     'a' = a kid, 'c' = a kid with a picnic basket, 'b' = the goat. */
  var CANYONS = [
    { id: 'creek', name: 'Little Creek', place: 'meadow', icon: '🌼',
      tip: 'Both cliffs are the same height here. Build to the fog and meet!',
      left: { x: 400, y: 340 }, right: { x: 560, y: 340 },
      anchors: [{ x: 400, y: 420 }, { x: 560, y: 420 }], solids: [], materials: ['twig', 'needle'],
      ants: ants(4), need: 3, budget: 35, par: 45 },
    { id: 'steps', name: 'Uneven Steps', place: 'meadow', icon: '🪜',
      tip: 'Your friend’s cliff may be higher or lower than yours. Shout to help!',
      left: { x: 380, y: 300 }, right: { x: 580, y: 380 },
      anchors: [{ x: 380, y: 380 }, { x: 580, y: 460 }], solids: [], materials: ['twig', 'needle'],
      ants: ants(6), need: 5, budget: 60, par: 85 },
    { id: 'rock', name: 'The Middle Rock', place: 'river', icon: '🪨',
      tip: 'A rock stands right on the fog line. You can both pin to its top.',
      left: { x: 320, y: 320 }, right: { x: 640, y: 320 },
      anchors: [{ x: 320, y: 400 }, { x: 640, y: 400 }, { x: 480, y: 440 }],
      solids: [[[450, 600], [450, 460], [465, 444], [480, 440], [495, 444], [510, 460], [510, 600]]],
      materials: ['twig', 'needle'],
      ants: ants(8), need: 6, budget: 90, par: 140 },
    { id: 'vines', name: 'Vine Hooks', place: 'forest', icon: '🌿',
      tip: 'Hang your road from the hook with vine. Vine only pulls.',
      left: { x: 300, y: 360 }, right: { x: 660, y: 360 },
      anchors: [{ x: 300, y: 440 }, { x: 660, y: 440 }, { x: 380, y: 160 }, { x: 580, y: 160 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: ants(10), need: 8, budget: 90, par: 140 },
    { id: 'lowhigh', name: 'Up the Hill', place: 'meadow', icon: '⛰️',
      tip: 'Somebody is higher up. Kids slip on very steep roads.',
      left: { x: 340, y: 400 }, right: { x: 620, y: 300 },
      anchors: [{ x: 340, y: 480 }, { x: 620, y: 380 }], solids: [], materials: ['twig', 'needle', 'silk'],
      ants: ants(10), need: 8, budget: 90, par: 145 },
    { id: 'baskets', name: 'Picnic Baskets', place: 'river', icon: '🧺',
      tip: 'Some kids carry heavy picnic baskets. Make it strong!',
      left: { x: 320, y: 340 }, right: { x: 640, y: 340 },
      anchors: [{ x: 320, y: 420 }, { x: 640, y: 420 }, { x: 320, y: 480 }, { x: 640, y: 480 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(12, 3, 'c'), need: 10, budget: 100, par: 160 },
    { id: 'goat', name: 'The Goat', place: 'forest', icon: '🐐',
      tip: 'The goat crosses last. It weighs as much as five kids.',
      left: { x: 340, y: 340 }, right: { x: 620, y: 340 },
      anchors: [{ x: 340, y: 420 }, { x: 620, y: 420 }, { x: 400, y: 160 }, { x: 560, y: 160 }], solids: [],
      materials: ['twig', 'needle', 'silk'],
      ants: ants(8, ['b']), need: 9, budget: 110, par: 170 },
    { id: 'gorge', name: 'The Great Gorge', place: 'river', icon: '🏞️',
      tip: 'The big one. Everyone is coming, goat and baskets too.',
      left: { x: 240, y: 320 }, right: { x: 720, y: 340 },
      anchors: [{ x: 240, y: 400 }, { x: 720, y: 420 }, { x: 480, y: 440 }, { x: 340, y: 140 }, { x: 620, y: 140 }],
      solids: [[[450, 600], [450, 460], [465, 444], [480, 440], [495, 444], [510, 460], [510, 600]]],
      materials: ['twig', 'needle', 'silk'],
      ants: mix(12, 3, 'c').concat(['b']), need: 11, budget: 150, par: 240 }
  ];
  function canyon(id) { for (var i = 0; i < CANYONS.length; i++) if (CANYONS[i].id === id) return CANYONS[i]; return null; }
  function canyonIndex(id) { for (var i = 0; i < CANYONS.length; i++) if (CANYONS[i].id === id) return i; return -1; }

  function onSide(side, x) { return side === 'L' ? x <= MID : x >= MID; }

  /* ---------- building one half ---------- */
  function newHalf(level, side) {
    return { side: side, level: level.id, beams: [],
      nodes: TT.anchorsOf(level).filter(function (a) { return onSide(side, a.x); })
        .map(function (a) { return { x: a.x, y: a.y, fixed: true, role: a.role }; }) };
  }
  function checkHalf(half, level, ax, ay, bx, by, mat) {
    var sa = TT.snap(ax), sb = TT.snap(bx);
    if (!onSide(half.side, sa) || !onSide(half.side, sb)) {
      var c = TT.checkBeam(half, level, ax, ay, bx, by, mat);
      c.ok = false; c.reason = 'That side is your friend’s. Stop at the fog!'; c.fog = true;
      return c;
    }
    return TT.checkBeam(half, level, ax, ay, bx, by, mat);
  }
  function addHalf(half, level, ax, ay, bx, by, mat) {
    var c = checkHalf(half, level, ax, ay, bx, by, mat);
    if (!c.ok) return c;
    return TT.addBeam(half, level, ax, ay, bx, by, mat);
  }
  // joints a half has on the middle line (fixed shared anchors included), sorted top to bottom
  function midJoints(half) {
    var used = half.nodes.map(function () { return false; });
    half.beams.forEach(function (b) { used[b.a] = used[b.b] = true; });
    return half.nodes.filter(function (n, i) { return n.x === MID && used[i]; }).map(function (n) { return n.y; }).sort(function (a, b) { return a - b; });
  }
  // the deck (road) joint on the middle line: the highest one a twig reaches
  function deckY(half) {
    var y = -1;
    half.beams.forEach(function (b) {
      if (!M[b.mat].road) return;
      [b.a, b.b].forEach(function (i) { var n = half.nodes[i]; if (n.x === MID && (y < 0 || n.y < y)) y = n.y; });
    });
    return y;
  }

  /* ---------- the fog lifts: join the halves ----------
     Returns { build, joins: [{ y, dy, kind }], meet: 'handshake' | 'tug' | 'miss', deck: {l, r} } */
  function join(level, L, R) {
    var build = { level: level.id, nodes: [], beams: [] }, map = [];
    L.nodes.forEach(function (n) { build.nodes.push({ x: n.x, y: n.y, fixed: n.fixed, role: n.role }); });
    L.beams.forEach(function (b) { build.beams.push({ a: b.a, b: b.b, mat: b.mat }); });
    var lm = midJoints(L), rm = midJoints(R), taken = {}, joins = [];
    // pair right joints with left joints: exact matches first, then neighbours one step away
    var pairs = {};
    rm.forEach(function (y) { if (lm.indexOf(y) >= 0) { pairs[y] = y; taken[y] = true; } });
    rm.forEach(function (y) {
      if (y in pairs) return;
      [y - TUG, y + TUG].some(function (ly) { if (lm.indexOf(ly) >= 0 && !taken[ly]) { pairs[y] = ly; taken[ly] = true; return true; } return false; });
    });
    R.nodes.forEach(function (n, i) {
      if (n.x === MID && n.y in pairs) {
        var li = TT.findNode(build, MID, pairs[n.y]), ln = build.nodes[li];
        var dy = n.y - pairs[n.y];
        if (dy) { // tug: meet in the middle (a fixed joint does not move)
          if (n.fixed && !ln.fixed) { ln.y = n.y; ln.fixed = true; }
          else if (!ln.fixed) ln.y = pairs[n.y] + dy / 2;
        }
        joins.push({ y: ln.y, dy: dy, kind: dy ? 'tug' : 'handshake', shared: n.fixed && ln.fixed });
        map[i] = li;
      } else if (n.fixed && n.x === MID && TT.findNode(build, n.x, n.y) >= 0) {
        map[i] = TT.findNode(build, n.x, n.y);
      } else {
        build.nodes.push({ x: n.x, y: n.y, fixed: n.fixed, role: n.role });
        map[i] = build.nodes.length - 1;
      }
    });
    R.beams.forEach(function (b) { build.beams.push({ a: map[b.a], b: map[b.b], mat: b.mat }); });
    // the meet is judged on the roads: do the two plank decks join on the fog line?
    var dl = deckY(L), dr = deckY(R), meet = 'miss';
    if (dl >= 0 && dr >= 0 && pairs[dr] === dl) meet = dl === dr ? 'handshake' : 'tug';
    return { build: build, joins: joins, meet: meet, deck: { l: dl, r: dr } };
  }

  function cost(half) { return TT.cost(half); }

  // how a test went: stars and points
  function grade(level, res, meet, crumbs) {
    var st = 0;
    if (res.pass) { st = 1; if (meet === 'handshake') st++; if (crumbs <= level.par) st++; }
    var pts = res.home * 10 + (meet === 'handshake' ? 50 : meet === 'tug' ? 20 : 0) + st * 100 + (res.pass ? Math.max(0, level.par - crumbs) : 0);
    return { stars: st, points: pts };
  }

  function test(level, L, R, maxTime) {
    var j = join(level, L, R), res = TT.runHeadless(level, j.build, maxTime);
    var crumbs = cost(L) + cost(R), g = grade(level, res, j.meet, crumbs);
    res.meet = j.meet; res.joins = j.joins; res.crumbs = crumbs; res.stars = g.stars; res.points = g.points;
    return res;
  }

  /* ---------- Bo the beaver: builds a half on its own ----------
     A simple truss from the cliff edge to (MID, y): twig road on top, pine needle bracing under it,
     and vine from a hook when the canyon has one. Used for the daily canyon and the tests. */
  function edgeOf(level, side) { return side === 'L' ? level.left : level.right; }
  function lowAnchor(level, side) {
    var e = edgeOf(level, side), best = null;
    level.anchors.forEach(function (a) { if (a.x === e.x && a.y > e.y && (!best || a.y < best.y)) best = a; });
    return best;
  }
  function hooks(level, side) { return level.anchors.filter(function (a) { return a.y < 250 && onSide(side, a.x); }); }
  function botHalf(level, side, y) {
    var half = newHalf(level, side), e = edgeOf(level, side), low = lowAnchor(level, side);
    var span = Math.abs(MID - e.x), n = Math.max(1, Math.ceil(span / 80)), dir = side === 'L' ? 1 : -1;
    var deck = [], i;
    for (i = 0; i <= n; i++) {
      var x = i === n ? MID : TT.snap(e.x + dir * span * i / n);
      deck.push({ x: x, y: i === n ? y : TT.snap(e.y + (y - e.y) * i / n) });
    }
    var D = low ? low.y - e.y : 80;
    function add(a, b, mat) { addHalf(half, level, a.x, a.y, b.x, b.y, mat); }
    for (i = 1; i < deck.length; i++) add(deck[i - 1], deck[i], 'twig');
    if (n > 1 || !low) {
      var bot = deck.map(function (p, k) { return k === 0 && low ? { x: low.x, y: low.y } : { x: p.x, y: p.y + D }; });
      if (!low) bot[0] = null;
      for (i = 1; i < deck.length; i++) {
        if (bot[i - 1]) { add(bot[i - 1], bot[i], Math.hypot(bot[i].x - bot[i - 1].x, bot[i].y - bot[i - 1].y) <= M.twig.maxLen ? 'twig' : 'needle'); add(bot[i - 1], deck[i], 'needle'); add(deck[i - 1], bot[i], 'needle'); }
        add(deck[i], bot[i], 'needle');
      }
    } else {
      add(low, deck[1], 'needle');
    }
    var hk = hooks(level, side);
    if (hk.length && level.materials.indexOf('silk') >= 0) {
      var h = hk[0];
      deck.slice(1).forEach(function (p) { if (Math.hypot(p.x - h.x, p.y - h.y) <= M.silk.maxLen) add(h, p, 'silk'); });
    }
    return half;
  }
  // heights on the middle line Bo may aim for in this canyon: near the cliffs, and only where
  // two of Bo's halves really hold, so a daily canyon can always be solved
  var rowCache = {};
  function botRows(level) {
    if (rowCache[level.id]) return rowCache[level.id];
    var lo = Math.min(level.left.y, level.right.y) - 20, hi = Math.max(level.left.y, level.right.y) + 20, rows = [];
    BANDS.forEach(function (b) {
      b.ys.forEach(function (y) {
        if (y >= lo && y <= hi && test(level, botHalf(level, 'L', y), botHalf(level, 'R', y)).pass) rows.push(y);
      });
    });
    return (rowCache[level.id] = rows);
  }

  /* ---------- links: a half travels in a URL ----------
     Each beam is 5 characters: material letter + 4 grid coordinates in base 64. */
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  var MAT_CH = { twig: 't', needle: 'n', silk: 's' }, CH_MAT = { t: 'twig', n: 'needle', s: 'silk' };
  function encodeHalf(half) {
    return half.beams.map(function (b) {
      var p = half.nodes[b.a], q = half.nodes[b.b];
      return MAT_CH[b.mat] + [p.x, p.y, q.x, q.y].map(function (v) { return B64[Math.round(v / GRID)]; }).join('');
    }).join('');
  }
  function decodeHalf(level, side, code) {
    var half = newHalf(level, side), segs = [];
    code = String(code || '').replace(/[^A-Za-z0-9_-]/g, '');
    for (var i = 0; i + 5 <= code.length && segs.length < 200; i += 5) {
      var mat = CH_MAT[code[i]], v = code.substr(i + 1, 4).split('').map(function (c) { return B64.indexOf(c) * GRID; });
      if (mat && v.every(function (x) { return x >= 0; })) segs.push([mat].concat(v));
    }
    // replay; a beam may start on a joint a later beam makes, so loop until nothing changes
    var left = segs, moved = true;
    while (left.length && moved) {
      moved = false;
      left = left.filter(function (s) {
        var r = addHalf(half, level, s[1], s[2], s[3], s[4], s[0]);
        if (!r.ok && /Start from/.test(r.reason)) r = addHalf(half, level, s[3], s[4], s[1], s[2], s[0]);
        if (r.ok) moved = true;
        return !r.ok && /Start from/.test(r.reason);
      });
    }
    return half;
  }
  // "#h=steps.L.mid.<code>": a friend built one half and passes the other to you
  function halfHash(level, half, shout) { return '#h=' + level.id + '.' + half.side + '.' + (shout || 'x') + '.' + encodeHalf(half); }
  function parseHalf(hash) {
    var m = /(?:^#|[#&])h=([a-z]+)\.([LR])\.([a-z]+)\.([A-Za-z0-9_-]*)/.exec(String(hash || ''));
    if (!m || !canyon(m[1])) return null;
    var lv = canyon(m[1]);
    return { level: lv, side: m[2], shout: bandOf(BANDS.reduce(function (y, b) { return b.id === m[3] ? b.ys[1] : y; }, 0)) ? m[3] : '', half: decodeHalf(lv, m[2], m[4]) };
  }
  // "#r=steps.<left>.<right>.<shoutL>.<shoutR>": both halves, to watch the crossing again
  function resultHash(level, L, R, sl, sr) { return '#r=' + level.id + '.' + encodeHalf(L) + '.' + encodeHalf(R) + '.' + (sl || 'x') + '.' + (sr || 'x'); }
  function parseResult(hash) {
    var m = /(?:^#|[#&])r=([a-z]+)\.([A-Za-z0-9_-]*)\.([A-Za-z0-9_-]*)(?:\.([a-z]+)\.([a-z]+))?/.exec(String(hash || ''));
    if (!m || !canyon(m[1])) return null;
    var lv = canyon(m[1]);
    return { level: lv, L: decodeHalf(lv, 'L', m[2]), R: decodeHalf(lv, 'R', m[3]), shoutL: m[4] || '', shoutR: m[5] || '' };
  }

  /* ---------- daily: Bo builds one half, you build the other ---------- */
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function daily(seed) {
    var r = rng(seed), lv = CANYONS[1 + Math.floor(r() * (CANYONS.length - 1))];
    var botSide = r() < 0.5 ? 'L' : 'R', rows = botRows(lv), y = rows[Math.floor(r() * rows.length)];
    return { level: lv, botSide: botSide, you: botSide === 'L' ? 'R' : 'L', y: y, shout: bandOf(y), bot: botHalf(lv, botSide, y) };
  }

  /* ---------- badges ---------- */
  var BADGES = [
    { id: 'firstMeet', icon: '🤝', name: 'First handshake', text: 'Meet exactly in the fog' },
    { id: 'tug', icon: '🪢', name: 'Tug of war', text: 'Get two halves tugged together' },
    { id: 'silent', icon: '🤫', name: 'Mind readers', text: 'Meet exactly with no shouts at all' },
    { id: 'goat', icon: '🐐', name: 'Goat crossing', text: 'Get the goat across' },
    { id: 'thrifty', icon: '🪙', name: 'Thrifty pair', text: 'Three stars on any canyon' },
    { id: 'faraway', icon: '📨', name: 'Long distance', text: 'Finish a bridge with a friend over a link' },
    { id: 'beaver', icon: '🦫', name: 'Beaver buddy', text: 'Meet Bo the beaver in a daily canyon' },
    { id: 'streak3', icon: '🔥', name: 'Three days', text: 'Daily canyon three days in a row' },
    { id: 'allCanyons', icon: '🌉', name: 'Bridge the valley', text: 'Pass all eight canyons' }
  ];
  // which badges a finished test earns; ctx: { mode, shouts (count), streak }
  function earned(level, res, ctx) {
    var out = [];
    if (res.meet === 'handshake') out.push('firstMeet');
    if (res.joins && res.joins.some(function (j) { return j.kind === 'tug'; }) && res.pass) out.push('tug');
    if (res.meet === 'handshake' && ctx.shouts === 0) out.push('silent');
    if (res.pass && level.ants.indexOf('b') >= 0 && res.beetleHome) out.push('goat');
    if (res.stars === 3) out.push('thrifty');
    if (res.pass && ctx.mode === 'link') out.push('faraway');
    if (res.pass && ctx.mode === 'daily' && res.meet !== 'miss') out.push('beaver');
    if (ctx.streak >= 3) out.push('streak3');
    return out;
  }

  function shareText(level, res, url) {
    var walk = '', i;
    for (i = 0; i < res.home; i++) walk += '🧒';
    for (i = 0; i < res.total - res.home; i++) walk += '🪂';
    var meet = res.meet === 'handshake' ? '🤝 met exactly' : res.meet === 'tug' ? '🪢 tugged together' : '🌫️ missed in the fog';
    return '🌉 Meet Me Halfway · ' + level.name + '\n' + '★★★'.slice(0, res.stars) + '☆☆☆'.slice(0, 3 - res.stars) +
      ' · ' + meet + '\n' + walk + '\n' + url;
  }

  var api = {
    TT: TT, W: W, H: H, GRID: GRID, MID: MID, TUG: TUG, VIEW: VIEW, BANDS: BANDS, CANYONS: CANYONS, BADGES: BADGES,
    canyon: canyon, canyonIndex: canyonIndex, bandOf: bandOf, onSide: onSide,
    newHalf: newHalf, checkHalf: checkHalf, addHalf: addHalf, midJoints: midJoints, deckY: deckY,
    join: join, cost: cost, grade: grade, test: test, botHalf: botHalf, botRows: botRows,
    encodeHalf: encodeHalf, decodeHalf: decodeHalf, halfHash: halfHash, parseHalf: parseHalf,
    resultHash: resultHash, parseResult: parseResult, daily: daily, earned: earned, shareText: shareText
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HW = api;
})(this);
