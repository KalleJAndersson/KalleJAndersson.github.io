/* One Plank Short: rules with no DOM, so Node can test them.
   Run the tests with: node oneplank/tests/rules.test.js

   The board is a grid of cells, y points down. Map characters:
     ' ' sky (nothing can be built here)   '#' rock
     '.' build zone (empty)                '~' river (nothing can be built here)
     'S' where the walker starts           'G' where the walker is going
   The walker walks along the row of S, so every cell under that row, from S to G,
   has to be rock or a piece that stands.

   A piece stands if the cells it rests on (rock, or pieces that stand) are on both
   sides of its middle: a plank on one post at its end tips over, a plank on a post
   under its middle balances. Every piece in the bag must be used: leftovers cost stars. */
(function (root) {
  'use strict';

  // shapes, lying flat. Planks turn (rot 1 = standing up); crates and boxes don't need to.
  var SHAPES = {
    c:  { name: 'Crate',   cells: [[0, 0]], turns: false },
    p2: { name: 'Plank 2', cells: [[0, 0], [1, 0]], turns: true },
    p3: { name: 'Plank 3', cells: [[0, 0], [1, 0], [2, 0]], turns: true },
    p4: { name: 'Plank 4', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], turns: true },
    p5: { name: 'Plank 5', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], turns: true },
    b:  { name: 'Big box', cells: [[0, 0], [1, 0], [0, 1], [1, 1]], turns: false }
  };
  function shapeCells(shape, rot) {
    var s = SHAPES[shape];
    if (s.turns && rot === 1) return s.cells.map(function (c) { return [c[1], c[0]]; });
    return s.cells.map(function (c) { return [c[0], c[1]]; });
  }
  function cellsOf(p) { return shapeCells(p.shape, p.rot || 0).map(function (c) { return [c[0] + p.x, c[1] + p.y]; }); }
  function size(shape) { return SHAPES[shape].cells.length; }

  /* ---------- the level ---------- */
  function info(level) {
    if (level._info) return level._info;
    var m = level.map, rows = m.length, cols = m[0].length, S = null, G = null;
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      if (m[y][x] === 'S') S = { x: x, y: y };
      if (m[y][x] === 'G') G = { x: x, y: y };
    }
    var out = { cols: cols, rows: rows, S: S, G: G };
    Object.defineProperty(level, '_info', { value: out, enumerable: false });
    return out;
  }
  function at(level, x, y) {
    var m = level.map;
    if (y < 0 || y >= m.length || x < 0 || x >= m[0].length) return null;
    return m[y][x];
  }

  /* ---------- placing ---------- */
  // placed: array, one slot per bag piece: null (in the bag) or { shape, rot, x, y }
  function owners(level, placed, skip) {
    var I = info(level), o = [];
    for (var y = 0; y < I.rows; y++) { o.push([]); for (var x = 0; x < I.cols; x++) o[y].push(-1); }
    placed.forEach(function (p, i) {
      if (!p || i === skip) return;
      cellsOf(p).forEach(function (c) { if (o[c[1]] && o[c[1]][c[0]] !== undefined) o[c[1]][c[0]] = i; });
    });
    return o;
  }
  function canPlace(level, placed, piece, skip) {
    var o = owners(level, placed, skip), cells = cellsOf(piece);
    for (var i = 0; i < cells.length; i++) {
      var x = cells[i][0], y = cells[i][1];
      if (at(level, x, y) !== '.') return false;
      if (o[y][x] >= 0) return false;
    }
    return true;
  }

  /* ---------- standing up ---------- */
  // returns stable[i] = true/false for every placed piece
  function stability(level, placed) {
    var o = owners(level, placed, -1), stable = placed.map(function () { return false; });
    var changed = true;
    while (changed) {
      changed = false;
      placed.forEach(function (p, i) {
        if (!p || stable[i]) return;
        if (stands(level, o, stable, p, i)) { stable[i] = true; changed = true; }
      });
    }
    return stable;
  }
  function stands(level, o, stable, p, i) {
    var cells = cellsOf(p), sx = 0, lo = Infinity, hi = -Infinity;
    cells.forEach(function (c) {
      sx += c[0];
      var below = at(level, c[0], c[1] + 1);
      var held = below === '#' || (below !== null && o[c[1] + 1] && o[c[1] + 1][c[0]] >= 0 && o[c[1] + 1][c[0]] !== i && stable[o[c[1] + 1][c[0]]]);
      if (held) { lo = Math.min(lo, c[0]); hi = Math.max(hi, c[0]); }
    });
    var mid = sx / cells.length;
    return lo <= mid + 1e-9 && hi >= mid - 1e-9;
  }

  /* ---------- the walk ---------- */
  // { ok, fallAt }: fallAt is the first column with nothing to stand on
  function walk(level, placed, stable) {
    var I = info(level), o = owners(level, placed, -1);
    stable = stable || stability(level, placed);
    var y = I.S.y + 1, dir = I.G.x >= I.S.x ? 1 : -1;
    for (var x = I.S.x; x !== I.G.x + dir; x += dir) {
      var c = at(level, x, y);
      var ok = c === '#' || (o[y][x] >= 0 && stable[o[y][x]]);
      if (!ok) return { ok: false, fallAt: x };
    }
    return { ok: true, fallAt: -1 };
  }

  function leftovers(placed) { return placed.filter(function (p) { return !p; }).length; }
  function starsFor(crossed, left) { return !crossed ? 0 : left === 0 ? 3 : left === 1 ? 2 : 1; }

  // everything about a try: { stable, fell:[i], crossed, fallAt, left, stars }
  function judge(level, placed) {
    var stable = stability(level, placed);
    var fell = [];
    placed.forEach(function (p, i) { if (p && !stable[i]) fell.push(i); });
    var w = walk(level, placed, stable);
    var crossed = w.ok && fell.length === 0;
    var left = leftovers(placed);
    return { stable: stable, fell: fell, crossed: crossed, fallAt: w.fallAt, left: left, stars: starsFor(crossed, left) };
  }

  /* ---------- random ---------- */
  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) || 1;
  }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function shuffle(r, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function between(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }

  /* ---------- making a level ----------
     The level is built from a finished bridge, so it can always be solved with every
     piece. P: { w gap width, depth rows under the road, stumps [lo,hi], maxH tallest post,
     maxLen longest plank, crate, box, shelf, pieces [lo,hi] } */
  function generate(seed, P) {
    var r = rng(seed);
    for (var attempt = 0; attempt < 400; attempt++) {
      var lv = tryMake(r, P);
      if (lv) { lv.seed = seed; return lv; }
    }
    return null;
  }
  function tryMake(r, P) {
    var w = P.w, C = Math.max(P.minCols || 8, w + 4), road = 3, R = road + 1 + P.depth;
    var a = Math.floor((C - w) / 2), nl = a - 1, nr = a + w;
    var g = [];
    for (var y = 0; y < R; y++) {
      var row = [];
      for (var x = 0; x < C; x++) {
        var ch = ' ';
        if (y >= road) {
          if (x < nl || x > nr) ch = '#';
          else if (x === nl || x === nr) ch = y === road ? '.' : '#';
          else ch = y === R - 1 ? '~' : '.';
        }
        row.push(ch);
      }
      g.push(row);
    }
    g[road - 1][0] = 'S'; g[road - 1][C - 1] = 'G';
    // stumps of rock standing in the river
    var gapCols = []; for (var gx = a; gx < nr; gx++) gapCols.push(gx);
    var k = Math.min(gapCols.length, between(r, P.stumps[0], P.stumps[1]));
    var stumpCols = shuffle(r, gapCols.slice()).slice(0, k).sort(function (p, q) { return p - q; });
    var top = {};
    stumpCols.forEach(function (c) {
      var t = between(r, road + 2, Math.min(R - 1, road + 1 + P.maxH));
      if (P.even && r() < 0.5 && top[c - 1]) t = top[c - 1];
      top[c] = t;
      for (var yy = t; yy < R; yy++) g[yy][c] = '#';
    });
    var map = g.map(function (row) { return row.join(''); });
    var supports = [nl, nr].concat(stumpCols);

    // the road: planks (and crates on posts) from notch to notch, each one balanced
    var lens = []; for (var L = 2; L <= P.maxLen; L++) lens.push(L);
    if (P.crate) lens.push(1);
    function balanced(s, e) {
      var lo = Infinity, hi = -Infinity;
      supports.forEach(function (c) { if (c >= s && c <= e) { lo = Math.min(lo, c); hi = Math.max(hi, c); } });
      var mid = (s + e) / 2;
      return lo <= mid && hi >= mid;
    }
    function part(s) {
      if (s > nr) return [];
      var opts = shuffle(r, lens.slice());
      if (r() < 0.8) opts.sort(function (p, q) { return (p === 1) - (q === 1); });
      for (var i = 0; i < opts.length; i++) {
        var e = s + opts[i] - 1;
        if (e > nr || !balanced(s, e)) continue;
        var rest = part(e + 1);
        if (rest) return [[s, opts[i]]].concat(rest);
      }
      return null;
    }
    var roadParts = part(nl);
    if (!roadParts) return null;
    var sol = roadParts.map(function (q) { return { shape: q[1] === 1 ? 'c' : 'p' + q[1], rot: 0, x: q[0], y: road }; });

    var used = {};
    function mark(p) { cellsOf(p).forEach(function (c) { used[c[0] + ',' + c[1]] = true; }); }
    function free(x, y) { return map[y] && map[y][x] === '.' && !used[x + ',' + y]; }
    sol.forEach(mark);

    // posts: split a column of n cells (from y0 down) into standing planks / crates
    var vlens = []; for (var V = 2; V <= P.maxLen; V++) vlens.push(V);
    if (P.crate) vlens.push(1);
    function column(c, y0, n) {
      var out = [], y = y0;
      while (n > 0) {
        var ok = vlens.filter(function (v) { return v <= n && (n - v === 0 || n - v >= (P.crate ? 1 : 2)); });
        if (!ok.length) return null;
        // crates fit anywhere, so keep them rare: mostly planks
        if (ok.length > 1 && r() < 0.8) ok = ok.filter(function (v) { return v > 1; });
        var v = pick(r, ok);
        out.push(v === 1 ? { shape: 'c', rot: 0, x: c, y: y } : { shape: 'p' + v, rot: 1, x: c, y: y });
        y += v; n -= v;
      }
      return out;
    }
    var skip = {};
    for (var si = 0; si < stumpCols.length; si++) {
      var c = stumpCols[si];
      if (skip[c]) continue;
      var t = top[c], h = t - (road + 1);
      if (h <= 0) continue;
      var parts = [];
      // a big box on two even stumps side by side
      if (P.box && top[c + 1] === t && h >= 2 && r() < 0.75 && free(c + 1, t - 1) && free(c + 1, t - 2)) {
        var bx = { shape: 'b', rot: 0, x: c, y: t - 2 };
        var upL = column(c, road + 1, h - 2), upR = column(c + 1, road + 1, h - 2);
        if (!upL || !upR) return null;
        parts = [bx].concat(upL, upR);
        skip[c + 1] = true;
      } else if (P.shelf && h >= 2 && r() < 0.7) {
        // a shelf: a plank across the post, balanced on it, maybe with crates on its ends
        var sy = between(r, road + 2, t - 1), sl = pick(r, [3, 5].filter(function (q) { return q <= P.maxLen; }));
        var sx0 = c - (sl - 1) / 2, okShelf = true;
        for (var q = 0; q < sl; q++) if (!free(sx0 + q, sy) || (sx0 + q !== c && map[sy + 1] && map[sy + 1][sx0 + q] === '#')) okShelf = false;
        // nothing else may be planned in the shelf's columns (other posts)
        for (var q2 = 0; q2 < sl; q2++) if (sx0 + q2 !== c && top[sx0 + q2] !== undefined && top[sx0 + q2] > sy) okShelf = false;
        if (okShelf) {
          var shelf = { shape: 'p' + sl, rot: 0, x: sx0, y: sy };
          var above = column(c, road + 1, sy - (road + 1)), below = column(c, sy + 1, t - sy - 1);
          if (!above || !below) return null;
          parts = [shelf].concat(above, below);
          if (P.crate) [sx0, sx0 + sl - 1].forEach(function (ex) {
            if (sy - 1 > road && r() < 0.6) parts.push({ shape: 'c', rot: 0, x: ex, y: sy - 1 });
          });
        } else parts = column(c, road + 1, h);
      } else parts = column(c, road + 1, h);
      if (!parts) return null;
      for (var pi = 0; pi < parts.length; pi++) {
        var cs = cellsOf(parts[pi]);
        for (var ci = 0; ci < cs.length; ci++) if (!free(cs[ci][0], cs[ci][1])) return null;
        mark(parts[pi]);
      }
      sol = sol.concat(parts);
    }
    if (sol.length < P.pieces[0] || sol.length > P.pieces[1]) return null;
    var level = { map: map, bag: [], sol: sol };
    // check it with the same rules the player gets
    var j = judge(level, sol);
    if (!j.crossed || j.left) return null;
    // the bag, biggest first
    level.bag = sol.map(function (p) { return p.shape; }).sort(function (p, q) { return size(q) - size(p) || (p < q ? -1 : 1); });
    // solution in bag order (for hints)
    var pool = sol.slice(), ordered = [];
    level.bag.forEach(function (s) { for (var i = 0; i < pool.length; i++) if (pool[i].shape === s) { ordered.push(pool.splice(i, 1)[0]); return; } });
    level.sol = ordered;
    return level;
  }

  /* ---------- the daily bridge ---------- */
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function gap(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  // '2026-12-25' -> '25 Dec'
  function dateLabel(key) { var p = key.split('-'); return +p[2] + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[p[1] - 1]; }
  // easier early in the week, bigger at the weekend
  var DAILY = [
    { w: 6, depth: 7, stumps: [2, 3], maxH: 5, maxLen: 5, crate: true, box: true, shelf: true, even: true, pieces: [9, 13] },  // Sunday
    { w: 4, depth: 6, stumps: [1, 2], maxH: 4, maxLen: 5, crate: false, pieces: [4, 6] },                                     // Monday
    { w: 5, depth: 6, stumps: [2, 2], maxH: 4, maxLen: 5, crate: true, pieces: [5, 8] },
    { w: 5, depth: 7, stumps: [2, 3], maxH: 5, maxLen: 5, crate: true, box: true, even: true, pieces: [6, 9] },
    { w: 6, depth: 7, stumps: [2, 3], maxH: 5, maxLen: 5, crate: true, shelf: true, pieces: [7, 10] },
    { w: 6, depth: 7, stumps: [2, 4], maxH: 5, maxLen: 5, crate: true, box: true, shelf: true, even: true, pieces: [8, 11] },
    { w: 6, depth: 7, stumps: [3, 4], maxH: 5, maxLen: 5, crate: true, box: true, shelf: true, even: true, pieces: [9, 12] }   // Saturday
  ];
  function dailyLevel(k) {
    var p = k.split('-').map(Number), wd = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    var lv = generate(hash('oneplank:' + k), DAILY[wd]);
    lv.id = 'daily-' + k; lv.name = 'Daily ' + dateLabel(k);
    return lv;
  }
  function dailyScore(stars, left, hints, secs) {
    if (!stars) return 0;
    return Math.max(50, 1000 - 250 * left - 100 * hints + Math.max(0, 300 - Math.round(secs)));
  }
  function graceOk(last, graceAt, k) {
    return !!last && gap(last, k) === 2 && (!graceAt || gap(graceAt, k) >= 7);
  }
  // a crossing of the daily bridge; only the first crossing of a day moves the streak
  function recordDaily(d, k, score) {
    d.scores[k] = Math.max(d.scores[k] || 0, score);
    if (!score || d.done[k]) return { first: false, streak: d.streak };
    d.done[k] = true;
    var grace = graceOk(d.last, d.graceAt, k);
    if (grace) d.graceAt = k;
    d.streak = (d.last && gap(d.last, k) === 1) || grace ? d.streak + 1 : 1;
    d.best = Math.max(d.best, d.streak);
    d.last = k;
    Object.keys(d.scores).forEach(function (q) { if (gap(q, k) > 60) { delete d.scores[q]; delete d.done[q]; } });
    return { first: true, streak: d.streak };
  }
  function streakNow(d, k) {
    if (!d.last) return 0;
    var g = gap(d.last, k);
    return g <= 1 || graceOk(d.last, d.graceAt, k) ? d.streak : 0;
  }

  /* ---------- save, badges ---------- */
  function freshSave() {
    return { v: 1, stars: {}, hinted: {}, badges: {}, stats: { crossings: 0, perfect: 0, tipped: 0, shares: 0, fastest: 0 },
             daily: { last: '', streak: 0, best: 0, graceAt: '', scores: {}, done: {} }, guided: false };
  }
  var BADGES = [
    { id: 'first',   icon: '🥾', name: 'First steps',        text: 'Get across a bridge.' },
    { id: 'perfect', icon: '🪵', name: 'Not one plank short', text: 'Cross with an empty bag.' },
    { id: 'tidy',    icon: '🧰', name: 'Tidy carpenter',      text: 'Empty the bag 10 times.' },
    { id: 'tipped',  icon: '🙃', name: 'Oops!',               text: 'Watch a plank tip over.' },
    { id: 'quick',   icon: '⚡', name: 'Quick hands',         text: 'Empty the bag in under 20 seconds.' },
    { id: 'brook',   icon: '🌿', name: 'Brook builder',       text: 'Finish the Brook.' },
    { id: 'crates',  icon: '📦', name: 'Crate stacker',       text: 'Finish Crate Canyon.' },
    { id: 'gorge',   icon: '🏔️', name: 'Gorge master',        text: 'Finish Shelf Gorge.' },
    { id: 'gold',    icon: '🌟', name: 'Every star',          text: 'Get 3 stars on every bridge.' },
    { id: 'daily',   icon: '☀️', name: 'Daily builder',       text: 'Cross a daily bridge.' },
    { id: 'streak3', icon: '🔥', name: 'Three in a row',      text: 'A 3-day daily streak.' },
    { id: 'streak7', icon: '🏅', name: 'Week of bridges',     text: 'A 7-day daily streak.' },
    { id: 'share',   icon: '📣', name: 'Show-off',            text: 'Share a result.' },
    { id: 'storm',   icon: '⛈️', name: 'Storm builder',       text: 'Finish Storm Cliffs.' } // new ones last: the links that show a shelf count on the order
  ];
  // which badges are earned now (ids not yet in save.badges)
  function newBadges(save, levels, chapters) {
    var s = save.stats, out = [];
    function chk(id, cond) { if (cond && !save.badges[id]) { save.badges[id] = true; out.push(id); } }
    chk('first', s.crossings >= 1);
    chk('perfect', s.perfect >= 1);
    chk('tidy', s.perfect >= 10);
    chk('tipped', s.tipped >= 1);
    chk('quick', s.fastest > 0 && s.fastest < 20);
    (chapters || []).forEach(function (ch) {
      chk(ch.badge, ch.levels.every(function (id) { return (save.stars[id] || 0) > 0; }));
    });
    chk('gold', (levels || []).length > 0 && levels.every(function (l) { return save.stars[l.id] === 3; }));
    chk('daily', Object.keys(save.daily.done).length > 0);
    chk('streak3', save.daily.best >= 3);
    chk('streak7', save.daily.best >= 7);
    chk('share', s.shares >= 1);
    return out;
  }
  function totalStars(save) { var t = 0; for (var k in save.stars) t += save.stars[k] || 0; return t; }
  function shareText(name, stars, left, secs, streak, url) {
    var m = Math.floor(secs / 60), s = Math.round(secs % 60);
    return '🪵 One Plank Short · ' + name + '\n' + '⭐'.repeat(stars) + '☆'.repeat(3 - stars) + '  ' +
      (left === 0 ? 'empty bag!' : left + ' left over') + ' · ' + m + ':' + two(s) +
      (streak ? '  🔥' + streak : '') + '\n' + url;
  }

  var api = {
    SHAPES: SHAPES, shapeCells: shapeCells, cellsOf: cellsOf, size: size, info: info, at: at,
    owners: owners, canPlace: canPlace, stability: stability, walk: walk, judge: judge,
    leftovers: leftovers, starsFor: starsFor, rng: rng, hash: hash, generate: generate,
    dayKey: dayKey, gap: gap, dateLabel: dateLabel, dailyLevel: dailyLevel, dailyScore: dailyScore,
    graceOk: graceOk, recordDaily: recordDaily, streakNow: streakNow, DAILY: DAILY,
    freshSave: freshSave, BADGES: BADGES, newBadges: newBadges, totalStars: totalStars, shareText: shareText
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OPS = api;
})(this);
