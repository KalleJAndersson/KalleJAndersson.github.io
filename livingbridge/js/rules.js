/*
 * Living Bridge: game rules.
 *
 * No DOM in this file, so Node can load it for tests (tests/rules.test.js) and
 * the balance bot (tools/sim.js). The browser gets a global `LB`.
 *
 * A ravine is a grid of air, rocks and dew drops. Root seeds sit on the left
 * (and sometimes right) cliff. Every "day" each growing bud grows one cell in
 * the way it points, while the sun lasts (sun = buds that can grow per day).
 * A cell gets one ring thicker every two days of age (max 4 rings), so the
 * older a bridge is, the stronger. Wild shoots sprout on their own and are
 * hungry: they eat sun first, so the gardener snips them. Steer buds round
 * rocks, drink dew drops for extra sun, reach the far cliff, then let the
 * traveller cross. A dew drop gives every cell its plant has grown so far one
 * extra ring, so a shoot steered to dew late in the game is worth keeping. Every cell on the way must have at least as many rings as
 * the traveller is heavy.
 */
(function (root) {
  'use strict';

  var MAX_RING = 4;
  // 0 E, 1 SE, 2 S, 3 SW, 4 W, 5 NW, 6 N, 7 NE (y grows downwards)
  var DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

  var TRAVELLERS = {
    bug:   { emoji: '🐞', name: 'Ladybird', weight: 1 },
    snail: { emoji: '🐌', name: 'Snail', weight: 1 },
    hog:   { emoji: '🦔', name: 'Hedgehog', weight: 2 },
    fox:   { emoji: '🦊', name: 'Fox', weight: 2 },
    goat:  { emoji: '🐐', name: 'Goat', weight: 3 },
    bear:  { emoji: '🐻', name: 'Bear', weight: 3 }
  };

  // Map key: . air, # rock, o dew drop, > seed on the left cliff, < seed on the right cliff.
  // days = the traveller arrives at dawn of that day; sun = buds that may grow per day.
  var LEVELS = [
    { name: 'First sprout', who: 'bug', days: 8, sun: 1, map: [
      '......',
      '......',
      '>.....',
      '......',
      '......'] },
    { name: 'Round the rock', who: 'snail', days: 9, sun: 1, map: [
      '.......',
      '.......',
      '>..#...',
      '...#...',
      '.......'] },
    { name: 'Hungry shoots', who: 'hog', days: 11, sun: 1, map: [
      '.......',
      '.......',
      '>......',
      '.......',
      '.......',
      '.......'] },
    { name: 'A sip of dew', who: 'hog', days: 11, sun: 1, map: [
      '.......',
      '..o....',
      '.......',
      '>..##..',
      '....#..',
      '.......'] },
    { name: 'Two cliffs', who: 'fox', days: 8, sun: 2, map: [
      '........',
      '........',
      '>.......',
      '.......<',
      '........',
      '........'] },
    { name: 'Boulder field', who: 'fox', days: 12, sun: 1, map: [
      '..#.....',
      '..#..#..',
      '>.#..#..',
      '.....#..',
      '..#.....',
      '..#..o..'] },
    { name: 'Sunny side', who: 'hog', days: 13, sun: 2, map: [
      '........',
      '.#....#.',
      '>#.o..#.',
      '.#....#.',
      '........',
      '........'] },
    { name: 'The goat path', who: 'goat', days: 11, sun: 2, map: [
      '........',
      '...#....',
      '>..#.o..',
      '...#....',
      '...#...<',
      '........',
      '........'] },
    { name: 'Low road', who: 'fox', days: 11, sun: 1, map: [
      '.......',
      '#######',
      '>......',
      '######.',
      '.......',
      'o......'] },
    { name: 'Dew garden', who: 'goat', days: 14, sun: 1, map: [
      '..o.....',
      '........',
      '>...#...',
      '....#..o',
      '..o.#...',
      '........'] },
    { name: 'Zigzag gorge', who: 'fox', days: 12, sun: 2, map: [
      '...#....',
      '...#..#.',
      '>..#..#.',
      '......#.',
      '.#....#.',
      '.#..o...',
      '.#......'] },
    { name: 'Meeting halfway', who: 'goat', days: 11, sun: 2, map: [
      '.........',
      '....#....',
      '>...#....',
      '....#...<',
      '.........',
      '..o...o..',
      '.........'] },
    { name: 'Long drop', who: 'bear', days: 15, sun: 2, map: [
      '.........',
      '.........',
      '>...#....',
      '....#....',
      '.o..#..o.',
      '.........',
      '.........'] },
    { name: 'Rock maze', who: 'goat', days: 14, sun: 1, map: [
      '..#....#',
      '..#.##.#',
      '>.#..#..',
      '..##.#.#',
      '.....#.o',
      '.###...#',
      '........'] },
    { name: 'Grandpa Bear', who: 'bear', days: 14, sun: 1, map: [
      '..o......',
      '...#.....',
      '>..#..#..',
      '...#..#.<',
      '......#..',
      '.o.......',
      '.........'] }
  ];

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
    return r;
  }

  // ---------------------------------------------------------------- level

  function parse(def) {
    var h = def.map.length, w = def.map[0].length, lv = {
      name: def.name, who: def.who, days: def.days, sun: def.sun, w: w, h: h,
      rocks: {}, dew: {}, seeds: []
    };
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var c = def.map[y][x];
        if (c === '#') lv.rocks[k(x, y)] = true;
        else if (c === 'o') lv.dew[k(x, y)] = true;
        else if (c === '>') lv.seeds.push({ x: x, y: y, side: 0, dir: 0 });
        else if (c === '<') lv.seeds.push({ x: x, y: y, side: 1, dir: 4 });
      }
    }
    return lv;
  }

  function k(x, y) { return x + ',' + y; }
  function weight(lv) { return TRAVELLERS[lv.who].weight; }

  // ---------------------------------------------------------------- state

  function start(lv) {
    var st = { lv: lv, day: 0, cells: {}, grafts: [], drunk: {}, nextId: 0, snips: 0, steers: 0, over: null };
    lv.seeds.forEach(function (s, i) {
      st.cells[k(s.x, s.y)] = { x: s.x, y: s.y, plant: i, side: s.side, parent: null, born: 0, depth: 0,
        tip: true, dir: s.dir, branch: 0, shootSide: 0, sprouted: false, wild: false, seed: true };
    });
    return st;
  }

  function clone(st) {
    var c = { lv: st.lv, day: st.day, cells: {}, grafts: st.grafts.slice(), drunk: {}, nextId: st.nextId,
      snips: st.snips, steers: st.steers, over: st.over };
    for (var key in st.cells) {
      var o = st.cells[key], n = {};
      for (var f in o) n[f] = o[f];
      c.cells[key] = n;
    }
    for (var d in st.drunk) c.drunk[d] = true;
    return c;
  }

  function rings(st, cell) { return Math.min(MAX_RING, 1 + Math.floor((st.day - cell.born) / 2) + (cell.bonus || 0)); }
  function sun(st) { return st.lv.sun; }

  // A dew drop feeds the whole plant: every cell it has grown so far gets one ring.
  function drink(st, key, plant, log) {
    if (!st.lv.dew[key] || st.drunk[key]) return;
    st.drunk[key] = true;
    for (var c in st.cells) if (st.cells[c].plant === plant && c !== key) st.cells[c].bonus = (st.cells[c].bonus || 0) + 1;
    log.push({ type: 'dew', x: st.cells[key].x, y: st.cells[key].y, plant: plant });
  }
  function inside(lv, x, y) { return x >= 0 && y >= 0 && x < lv.w && y < lv.h; }
  function farCol(lv, side) { return side === 0 ? lv.w - 1 : 0; }

  function tips(st) {
    var list = [];
    for (var key in st.cells) if (st.cells[key].tip) list.push(st.cells[key]);
    // Hungry: the youngest branch eats first, so wild shoots steal sun from the main stem.
    list.sort(function (a, b) { return b.branch - a.branch || a.y - b.y || a.x - b.x; });
    return list;
  }

  // What would happen if this bud grew now: 'grow' | 'graft' | 'blocked'.
  function look(st, cell) {
    var d = DIRS[cell.dir], x = cell.x + d[0], y = cell.y + d[1];
    if (!inside(st.lv, x, y) || st.lv.rocks[k(x, y)]) return { what: 'blocked', x: x, y: y };
    var o = st.cells[k(x, y)];
    if (o) return { what: o.plant !== cell.plant && !linked(st, cell, o) ? 'graft' : 'blocked', x: x, y: y };
    return { what: 'grow', x: x, y: y };
  }

  function linked(st, a, b) {
    var ka = k(a.x, a.y), kb = k(b.x, b.y);
    return st.grafts.some(function (g) { return (g[0] === ka && g[1] === kb) || (g[0] === kb && g[1] === ka); });
  }

  // Can this bud be pointed in direction d? Points must lead into free air or another plant.
  function canSteer(st, cell, d) {
    if (!cell || !cell.tip || st.over) return false;
    var p = cell.parent && st.cells[cell.parent];
    if (p) { var back = DIRS[d]; if (cell.x + back[0] === p.x && cell.y + back[1] === p.y) return false; }
    var t = { dir: d, x: cell.x, y: cell.y, plant: cell.plant };
    return look(st, t).what !== 'blocked';
  }

  function steer(st, key, d) {
    var cell = st.cells[key];
    if (!canSteer(st, cell, d)) return false;
    if (cell.dir !== d) { cell.dir = d; st.steers++; }
    return true;
  }

  // Cut a cell and everything that grew out of it. Seeds can't be cut.
  function snip(st, key) {
    var cell = st.cells[key];
    if (!cell || cell.seed || st.over) return 0;
    var gone = subtree(st, key);
    gone.forEach(function (g) { delete st.cells[g]; });
    st.grafts = st.grafts.filter(function (g) { return st.cells[g[0]] && st.cells[g[1]]; });
    var p = st.cells[cell.parent];
    if (p && !hasChild(st, cell.parent) && !p.anchored && !grafted(st, cell.parent)) { p.tip = true; p.dir = cell.dir; p.branch = cell.branch; }
    st.snips++;
    return gone.length;
  }

  function grafted(st, key) { return st.grafts.some(function (g) { return g[0] === key || g[1] === key; }); }
  function hasChild(st, key) { for (var c in st.cells) if (st.cells[c].parent === key) return true; return false; }

  function subtree(st, key) {
    var out = [key], i = 0;
    while (i < out.length) {
      var cur = out[i++];
      for (var c in st.cells) if (st.cells[c].parent === cur) out.push(c);
    }
    return out;
  }

  // One day passes: buds grow, rings thicken, shoots sprout. Returns a log of events.
  function grow(st) {
    if (st.over) return [];
    var lv = st.lv, log = [], left = sun(st);
    st.day++;
    tips(st).forEach(function (tip) {
      var now = look(st, tip);
      tip.stuck = false;
      // Wild shoots never wait: blocked, they wander off another way.
      if (now.what === 'blocked' && tip.wild) {
        for (var turn = 1; turn < 8 && now.what === 'blocked'; turn++) {
          var nd = (tip.dir + (turn % 2 ? 1 : -1) * Math.ceil(turn / 2) + 8) % 8;
          if (canSteer(st, tip, nd)) { tip.dir = nd; now = look(st, tip); }
        }
      }
      if (now.what === 'blocked') { tip.stuck = true; return; }
      if (left <= 0) { tip.hungry = true; return; }
      tip.hungry = false;
      left--;
      var key = k(tip.x, tip.y), nk = k(now.x, now.y);
      if (now.what === 'graft') {
        st.grafts.push([key, nk]);
        tip.tip = false;
        log.push({ type: 'graft', x: now.x, y: now.y });
        return;
      }
      var n = { x: now.x, y: now.y, plant: tip.plant, side: tip.side, parent: key, born: st.day, depth: tip.depth + 1,
        tip: true, dir: tip.dir, branch: tip.branch, shootSide: 0, sprouted: false, wild: tip.wild, seed: false };
      st.cells[nk] = n;
      tip.tip = false;
      drink(st, nk, n.plant, log);
      if (n.x === farCol(lv, n.side)) { n.tip = false; n.anchored = true; log.push({ type: 'anchor', x: n.x, y: n.y }); }
      log.push({ type: 'grow', x: n.x, y: n.y });
    });
    // Wild shoots: every third cell of a stem, two days old, pushes out a side shoot.
    for (var key in st.cells) {
      var c = st.cells[key];
      if (c.seed || c.sprouted || c.wild || c.depth % 3 !== 1 || st.day - c.born < 2) continue;
      c.sprouted = true;
      var side = (c.depth / 3 | 0) % 2 === 0 ? 6 : 2;    // up first, then down
      if (c.side === 1) side = side === 6 ? 2 : 6;
      var dx = c.x + DIRS[side][0], dy = c.y + DIRS[side][1], sk = k(dx, dy);
      if (!inside(lv, dx, dy) || lv.rocks[sk] || st.cells[sk]) continue;
      st.cells[sk] = { x: dx, y: dy, plant: c.plant, side: c.side, parent: key, born: st.day, depth: c.depth + 1,
        tip: true, dir: side, branch: st.day * 100 + (++st.nextId), shootSide: 0, sprouted: true, wild: true, seed: false };
      drink(st, sk, c.plant, log);
      log.push({ type: 'shoot', x: dx, y: dy });
    }
    return log;
  }

  // ---------------------------------------------------------------- crossing

  function edges(st) {
    var adj = {};
    function add(a, b) { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
    for (var key in st.cells) { var c = st.cells[key]; if (c.parent && st.cells[c.parent]) add(key, c.parent); }
    st.grafts.forEach(function (g) { add(g[0], g[1]); });
    return adj;
  }

  // Which cliff a cell is rooted in: 0 left, 1 right, -1 none.
  function bankOf(st, c) {
    if (c.seed) return c.side;
    if (c.anchored) return 1 - c.side;
    return -1;
  }

  // Strongest way across: the path whose thinnest cell is thickest.
  // Returns { rings, path: [keys from left cliff to right cliff] } or null.
  function bestPath(st, minRing) {
    var adj = edges(st);
    for (var t = MAX_RING; t >= (minRing || 1); t--) {
      var prev = {}, queue = [];
      for (var key in st.cells) {
        var c = st.cells[key];
        if (bankOf(st, c) === 0 && rings(st, c) >= t) { prev[key] = null; queue.push(key); }
      }
      for (var i = 0; i < queue.length; i++) {
        var cur = queue[i], cc = st.cells[cur];
        if (bankOf(st, cc) === 1) {
          var path = [];
          for (var p = cur; p !== null; p = prev[p]) path.unshift(p);
          return { rings: t, path: path };
        }
        (adj[cur] || []).forEach(function (n) {
          if (!(n in prev) && rings(st, st.cells[n]) >= t) { prev[n] = cur; queue.push(n); }
        });
      }
    }
    return null;
  }

  // The thinnest spot on any whole way across (for the "snap" animation), or null if no way across.
  function weakest(st, path) {
    var low = null;
    path.forEach(function (key) { var c = st.cells[key]; if (!low || rings(st, c) < rings(st, low)) low = c; });
    return low;
  }

  // Send the traveller over now. Sets st.over and returns the result.
  function cross(st) {
    var w = weight(st.lv), any = bestPath(st, 1), ok = any && any.rings >= w, early = st.lv.days - st.day;
    var res = { ok: !!ok, rings: any ? any.rings : 0, path: any ? any.path : [], weight: w, day: st.day,
      early: Math.max(0, early), dew: Object.keys(st.drunk).length, dewAll: Object.keys(st.lv.dew).length };
    if (ok) {
      res.stars = 1 + (any.rings > w ? 1 : 0) + (early > 0 ? 1 : 0);
      res.score = score(res);
    } else {
      res.stars = 0; res.score = 0;
      res.snap = any ? weakest(st, any.path) : null;
    }
    st.over = res;
    return res;
  }

  function score(r) {
    if (!r.ok) return 0;
    return 300 + 100 * r.weight + 80 * r.early + 60 * (r.rings - r.weight) + 50 * r.dew;
  }

  // ---------------------------------------------------------------- daily

  var WHO = ['bug', 'snail', 'hog', 'fox', 'goat', 'bear'];

  // A seeded ravine. `solve` (the bot) is passed in so the daily is always crossable.
  function dailyLevel(seed, solve) {
    var r = rng(seed);
    for (var tries = 0; tries < 60; tries++) {
      var w = 7 + r.int(2), h = 6 + r.int(2), two = r() < 0.35, rows = [];
      for (var y = 0; y < h; y++) {
        var row = '';
        for (var x = 0; x < w; x++) {
          var v = r();
          row += x === 0 || x === w - 1 ? '.' : v < 0.17 ? '#' : v < 0.2 ? 'o' : '.';
        }
        rows.push(row);
      }
      var sy = 1 + r.int(h - 2);
      rows[sy] = '>' + rows[sy].slice(1);
      if (two) { var ry = 1 + r.int(h - 2); rows[ry] = rows[ry].slice(0, w - 1) + '<'; }
      var who = WHO[r.int(WHO.length)];
      var def = { name: 'Daily ravine', who: who, days: 99, sun: two ? 2 : 1 + (r() < 0.4 ? 1 : 0), map: rows };
      var lv = parse(def);
      if (!solve) return lv;
      var best = solve(lv);
      if (!best || !best.ok) continue;
      lv.days = best.day + 1 + (r() < 0.5 ? 1 : 0);
      def.days = lv.days;
      lv.def = def;
      return lv;
    }
    return parse(LEVELS[seed % LEVELS.length]);
  }

  // ---------------------------------------------------------------- progress

  // Elder bridge: your own bridge back home, one ring older for each real day you tend any bridge.
  var ELDER = [
    { rings: 1, icon: '🌱', name: 'Sapling' },
    { rings: 3, icon: '🌸', name: 'Blossom', note: 'Flowers on all your vines' },
    { rings: 7, icon: '🏮', name: 'Lanterns', note: 'Lanterns hang from your bridges' },
    { rings: 14, icon: '✨', name: 'Fireflies', note: 'Fireflies at dusk' },
    { rings: 30, icon: '🪺', name: 'Bird nest', note: 'A bird family moves in' }
  ];
  function elderPerks(n) { return ELDER.filter(function (e) { return n >= e.rings; }); }

  var BADGES = [
    { id: 'first', icon: '🌿', name: 'First crossing', test: function (s) { return s.crossings >= 1; } },
    { id: 'three', icon: '⭐', name: 'Three stars', test: function (s) { return s.threeStar >= 1; } },
    { id: 'snip', icon: '✂️', name: 'Busy gardener', sub: '50 shoots snipped', test: function (s) { return s.snips >= 50; } },
    { id: 'dew', icon: '💧', name: 'Dew drinker', sub: '10 dew drops', test: function (s) { return s.dew >= 10; } },
    { id: 'bear', icon: '🐻', name: 'Bear-proof', sub: 'A bear crossed', test: function (s) { return s.bears >= 1; } },
    { id: 'early', icon: '🔔', name: 'Early bell', sub: '3 days early', test: function (s) { return s.bestEarly >= 3; } },
    { id: 'daily3', icon: '📅', name: 'Daily gardener', sub: '3 dailies', test: function (s) { return s.dailies >= 3; } },
    { id: 'streak7', icon: '🔥', name: 'Week of green', sub: '7-day streak', test: function (s) { return s.bestStreak >= 7; } },
    { id: 'elder7', icon: '🌳', name: 'Old roots', sub: 'Elder bridge 7 rings', test: function (s) { return s.elder >= 7; } },
    { id: 'all', icon: '🏆', name: 'Every ravine', sub: 'All 15 bridges', test: function (s) { return s.levelsDone >= LEVELS.length; } }
  ];
  function newBadges(stats, have) {
    return BADGES.filter(function (b) { return !have[b.id] && b.test(stats); });
  }

  function shareText(title, r, streak, url) {
    var ringIcons = '';
    for (var i = 0; i < MAX_RING; i++) ringIcons += i < r.rings ? '🟫' : '⬜';
    return '🌿 Living Bridge · ' + title + '\n' +
      (r.ok ? r.emoji + ' crossed on day ' + r.day + (r.early ? ' (' + r.early + ' early)' : '') : '💦 splash!') + '\n' +
      ringIcons + ' ' + '⭐'.repeat(r.stars || 0) + (r.score ? ' · ' + r.score + ' pts' : '') +
      (streak ? ' · 🔥' + streak : '') + '\n' + url;
  }

  var api = {
    MAX_RING: MAX_RING, DIRS: DIRS, TRAVELLERS: TRAVELLERS, LEVELS: LEVELS, ELDER: ELDER, BADGES: BADGES,
    rng: rng, parse: parse, k: k, weight: weight, start: start, clone: clone, rings: rings, sun: sun,
    tips: tips, look: look, canSteer: canSteer, steer: steer, snip: snip, subtree: subtree, grow: grow,
    bestPath: bestPath, cross: cross, score: score, dailyLevel: dailyLevel, elderPerks: elderPerks,
    newBadges: newBadges, shareText: shareText, inside: inside
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LB = api;
})(this);
