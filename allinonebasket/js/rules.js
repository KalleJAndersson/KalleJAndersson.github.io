/* All in One Basket: the rules, no DOM. A hen carries eggs over roads and rails. The world is rows of COLS places, row 0 at the
 * bottom, made a stretch at a time: a mat where eggs are sold, a farmyard with nests, then the traffic up to the next mat.
 * Every egg is worth more than the one before, and makes the hen slower. A fox comes up from behind.
 * Everything random comes from the seed, so a daily is the same road for everyone. */
(function (root) {
  'use strict';
  var COLS = 9, STEP = 1 / 60, HEARTS = 3, DX = [0, 1, 0, -1], DY = [1, 0, -1, 0], HALF = 0.27, WARN = 1.7, FAST = 7;
  // len: how many places it fills; v: slowest and fastest; from: the first stretch it drives on
  var CARS = [{ name: 'moped', len: 1.15, v: [2.4, 3.6], from: 1 }, { name: 'car', len: 1.75, v: [1.7, 3], from: 0 }, { name: 'tractor', len: 2.1, v: [0.9, 1.5], from: 0 }, { name: 'van', len: 2.3, v: [1.5, 2.6], from: 1 }, { name: 'bus', len: 3.5, v: [1.3, 2.2], from: 2 }, { name: 'racer', len: 1.8, v: [4.2, 5.4], from: 4 }];
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function mod(a, n) { return ((a % n) + n) % n; }

  function newGame(seed) {
    var g = { r: rng(seed), t: 0, score: 0, hearts: HEARTS, rows: [], made: 0, at: 0, far: 0, x: 4, y: 1, hop: null, face: 0, want: [], eggs: 0, gold: 0, corn: 0, safe: 1.2, fox: -7, down: 0, why: '', sold: 0, most: 0, best: 0, goldSold: 0, events: [], over: false };
    while (g.rows.length < 40) stretch(g);
    return g;
  }
  function row(g, type, s) { var q = { y: g.rows.length, type: type, s: s, blocks: {}, things: {} }; g.rows.push(q); return q; }
  function road(g, s) {
    var q = row(g, 'road', s), list = CARS.filter(function (c) { return c.from <= s; }), c = list[Math.floor(g.r() * list.length)], push = 1 + Math.min(0.75, s * 0.045);
    q.dir = g.r() < 0.5 ? -1 : 1; q.v = Math.min(6.4, (c.v[0] + g.r() * (c.v[1] - c.v[0])) * push); q.cars = []; q.kind = c.name;
    var x = 0, n = 2 + Math.floor(g.r() * 3), least = q.v * 0.5 + 1.15, room = Math.max(0.6, 4 - s * 0.22);      // a hen with a full basket always fits
    for (var i = 0; i < n; i++) { q.cars.push({ x: x + c.len / 2, len: c.len, name: c.name, look: Math.floor(g.r() * 4) }); x += c.len + least + g.r() * room; }
    q.period = x; q.off = g.r() * x; return q;
  }
  function rail(g, s) { var q = row(g, 'rail', s); q.dir = g.r() < 0.5 ? -1 : 1; q.every = Math.max(4.6, 8 - s * 0.2) + g.r() * 2; q.off = g.r() * q.every; q.look = Math.floor(g.r() * 3); return q; }
  function strew(g, q, blocks, eggs) {
    for (var i = 0; i < blocks; i++) q.blocks[Math.floor(g.r() * COLS)] = 1 + Math.floor(g.r() * 3);
    for (i = 0; i < eggs * 4 && eggs > 0; i++) { var x = Math.floor(g.r() * COLS); if (!q.blocks[x] && !q.things[x]) { q.things[x] = 'egg'; eggs--; } }
  }
  function stretch(g) {
    var s = g.made++, i, lanes = Math.min(9, 2 + Math.floor(s * 0.7 + g.r() * 1.5)), run = 0, q;
    q = row(g, 'mat', s); q = row(g, 'yard', s); strew(g, q, s ? 1 + Math.floor(g.r() * 2) : 0, 4); q = row(g, 'yard', s); strew(g, q, 1 + Math.floor(g.r() * 2), 5);
    for (i = 0; i < lanes; i++) {
      if (run >= 2 && (run >= 4 || g.r() < 0.45) && i < lanes - 1) {
        q = row(g, 'verge', s); strew(g, q, 1 + Math.floor(g.r() * 3), g.r() < 0.6 ? 1 : 2); run = 0;
        var x = Math.floor(g.r() * COLS), luck = g.r(); if (!q.blocks[x]) { if (luck < 0.3) q.things[x] = 'gold'; else if (luck < 0.52 && s > 1) q.things[x] = 'corn'; }
      }
      if (s >= 2 && g.r() < 0.16 + Math.min(0.12, s * 0.01)) rail(g, s); else road(g, s); run++;
    }
  }
  function home(g, y) { for (; y > 0; y--) if (g.rows[y].type === 'mat') return y; return 0; }

  // ---------- traffic ----------
  // Where a car is on the road at time t; it comes back every q.period places. In places, middle of the car.
  function car(q, c, t) { return c.x + q.off + q.dir * q.v * t; }
  function hitCar(q, x, t) { return q.cars.some(function (c) { var d = mod(x - car(q, c, t) + q.period / 2, q.period) - q.period / 2; return Math.abs(d) < c.len / 2 - 0.06 + HALF; }); }
  // A train: seconds since it came into sight (it is LONG places long), or less than 0 when it is still that far away.
  var LONG = 16, TRAIN = 46;
  function train(q, t) { var p = mod(t + q.off, q.every); return p > q.every - WARN ? p - q.every : p; }
  function nose(q, t) { var p = train(q, t), x = -14 + p * TRAIN; return q.dir > 0 ? x : COLS - 1 - x; }
  function hitTrain(q, x, t) { var p = train(q, t); if (p < 0) return false; var f = nose(q, t); return q.dir > 0 ? x < f + HALF && x > f - LONG - HALF : x > f - HALF && x < f + LONG + HALF; }
  function hit(q, x, t) { return q.type === 'road' ? hitCar(q, x, t) : q.type === 'rail' ? hitTrain(q, x, t) : false; }

  // ---------- the hen ----------
  function pace(g) { return g.corn > 0 ? 0.13 : Math.min(0.42, 0.135 + 0.021 * (g.eggs + g.gold)); }      // seconds per hop
  function worth(eggs, gold, s) { var n = eggs + gold * 3; return Math.round(5 * n * (n + 1) * (1 + 0.25 * s)); }
  function pot(g) { return worth(g.eggs, g.gold, g.rows[g.at].s); }
  function free(g, x, y) { return x >= 0 && x < COLS && y >= Math.max(0, home(g, g.at)) && !!g.rows[y] && !g.rows[y].blocks[x]; }
  function go(g, dir) { if (g.over || g.down > 0) return; if (g.want.length < 2) g.want.push(dir); }
  function start(g) {
    var dir = g.want.shift(), x = g.x + DX[dir], y = g.y + DY[dir]; g.face = dir;
    if (!free(g, x, y)) { g.events.push({ type: 'bump', dir: dir }); return; }
    g.hop = { x: x, y: y, fx: g.x, fy: g.y, t: 0, of: pace(g) }; g.events.push({ type: 'hop', weight: g.eggs + g.gold });
  }
  function where(g) { var h = g.hop, k = h ? Math.min(1, h.t / h.of) : 1; return h ? { x: h.fx + (h.x - h.fx) * k, y: h.fy + (h.y - h.fy) * k, row: k < 0.5 ? h.fy : h.y, k: k } : { x: g.x, y: g.y, row: g.y, k: 0 }; }
  function arrive(g) {
    var q = g.rows[g.y], a = q.things[g.x]; g.at = g.y;
    if (a) {
      delete q.things[g.x]; if (a === 'egg') g.eggs++; if (a === 'gold') g.gold++; if (a === 'corn') g.corn = FAST; if (a !== 'corn') (q.taken = q.taken || []).push([g.x, a]);
      g.most = Math.max(g.most, g.eggs + g.gold); g.events.push({ type: a, x: g.x, y: g.y, n: g.eggs + g.gold });
    }
    if (g.y > g.far) {
      g.far = g.y; if (q.type === 'road' || q.type === 'rail') { g.score += 5; }
      if (q.type === 'mat') { g.sold += g.eggs + g.gold; if (q.s % 5 === 0 && g.hearts < HEARTS) { g.hearts++; g.events.push({ type: 'heart' }); } sell(g, q); }
      while (g.rows.length < g.far + 40) stretch(g);
    }
  }
  function sell(g, q) {
    var n = g.eggs + g.gold, pts = worth(g.eggs, g.gold, q.s - 1); g.fox = Math.min(g.fox, g.y - 6);
    g.events.push({ type: 'sell', x: g.x, y: g.y, n: n, gold: g.gold, points: pts, s: q.s }); if (n) { g.score += pts; g.best = Math.max(g.best, pts); g.goldSold += g.gold; g.eggs = g.gold = 0; }
  }
  function ouch(g, why) {
    var p = where(g); g.hearts--; g.why = why; g.events.push({ type: 'ouch', why: why, x: p.x, y: p.row, eggs: g.eggs + g.gold }); g.eggs = g.gold = 0; g.want = []; g.hop = null; g.corn = 0; g.at = p.row; g.x = Math.max(0, Math.min(COLS - 1, Math.round(p.x))); g.y = p.row;
    if (g.hearts <= 0) { g.over = true; g.events.push({ type: 'over' }); return; }
    g.down = 1.25;
  }
  function again(g) {      // back in the farmyard, with new eggs in the nests
    var y = home(g, g.at); g.y = y; g.at = y; g.x = 4; g.safe = 1.2; g.fox = y - 7.5; g.face = 0;
    [1, 2].forEach(function (i) { var q = g.rows[y + i]; (q.taken || []).forEach(function (o) { q.things[o[0]] = o[1]; }); q.taken = []; }); g.events.push({ type: 'again' });
  }
  function hurry(g) { return Math.min(2, 0.5 + 0.06 * g.rows[g.at].s); }      // how fast the fox comes, rows a second
  function step(g, dt) {
    if (g.over) return;
    g.t += dt; g.safe = Math.max(0, g.safe - dt); g.corn = Math.max(0, g.corn - dt);
    if (g.down > 0) { g.down -= dt; if (g.down <= 0) again(g); return; }
    if (g.hop) { g.hop.t += dt; if (g.hop.t >= g.hop.of) { var left = g.hop.t - g.hop.of; g.x = g.hop.x; g.y = g.hop.y; g.hop = null; arrive(g); if (g.want.length) { start(g); if (g.hop) g.hop.t = Math.min(left, dt); } } }
    else if (g.want.length) start(g);
    var p = where(g), q = g.rows[p.row];
    if (hit(q, p.x, g.t)) { ouch(g, q.type === 'rail' ? 'train' : 'car'); return; }
    if (g.safe <= 0 && g.far > 0) { var was = g.fox; g.fox = Math.max(g.fox, p.y - 8) + hurry(g) * dt; if (was < p.y - 3 && g.fox >= p.y - 3) g.events.push({ type: 'fox' }); if (g.fox > p.y - 0.4) ouch(g, 'fox'); }
  }

  // ---------- a computer player ----------
  function calmRow(q) { return q.type !== 'road' && q.type !== 'rail'; }
  // The quickest way over the traffic, seen ahead: a list of moves (-1: wait a little), or null.
  function plan(g, late) {
    var d = pace(g), W = 0.1, open = [{ x: g.x, y: g.y, t: late, path: null }], seen = {}, n = 0;
    while (open.length && n++ < 1500) {
      var best = 0; for (var i = 1; i < open.length; i++) if (open[i].t - open[i].y * 0.35 < open[best].t - open[best].y * 0.35) best = i;
      var o = open.splice(best, 1)[0]; if (o.y > g.y && calmRow(g.rows[o.y])) { var out = []; for (; o.path; o = o.path) out.unshift(o.move); return out; }
      for (var k = -1; k < 4; k++) {
        var x = k < 0 ? o.x : o.x + DX[k], y = k < 0 ? o.y : o.y + DY[k], len = k < 0 ? W : d, bad = false, t; if (k >= 0 && !free(g, x, y) || y < g.y - 1 || o.t > 6) continue;
        for (t = 0; t <= len + 0.001 && !bad; t += 0.04) { var h = t / len, ry = h < 0.5 ? o.y : y; bad = hit(g.rows[ry], o.x + (x - o.x) * h, g.t + o.t + t) || hit(g.rows[ry], o.x + (x - o.x) * h, g.t + o.t + t + 0.05); }
        var key = x + ',' + y + ',' + Math.round((o.t + len) * 12); if (bad || seen[key]) continue; seen[key] = 1; open.push({ x: x, y: y, t: o.t + len, path: o, move: k });
      }
    }
    return null;
  }
  // eggs: how many it wants before it goes; react: seconds it needs to see what to do; sharp 0..1: how steady its fingers are
  function bot(g, eggs, react, sharp, r) {
    if (g.over || g.hop || g.want.length || g.down > 0) return; r = r || Math.random; var o = g.bot || (g.bot = { at: 0 });
    if (g.t < o.at) return; var q = g.rows[g.y], up = free(g, g.x, g.y + 1), slip = r() * r() * (1 - sharp) * 0.5;
    if (calmRow(q)) {
      if (g.eggs + g.gold < eggs && g.fox < g.y - 3) {      // the nearest egg here
        var best = null; for (var y = g.y; y <= g.y + 2 && calmRow(g.rows[y]); y++) for (var x = 0; x < COLS; x++) if (g.rows[y].things[x]) { var far = Math.abs(x - g.x) + Math.abs(y - g.y); if (!best || far < best.far) best = { x: x, y: y, far: far }; }
        if (best && (best.y > g.y || free(g, g.x + DX[best.x > g.x ? 1 : 3], g.y))) { var side = best.x > g.x ? 1 : 3; if (best.y > g.y && up && (best.x === g.x || r() < 0.4)) go(g, 0); else if (best.x !== g.x && free(g, g.x + DX[side], g.y)) go(g, side); else if (up) go(g, 0); else go(g, r() < 0.5 ? 1 : 3); o.at = g.t + react * 0.3 + slip; return; }
      }
      if (calmRow(g.rows[g.y + 1])) { go(g, up ? 0 : g.x < 4 || (g.x === 4 && r() < 0.5) ? 1 : 3); o.at = g.t + react * 0.3; return; }
    }
    var way = plan(g, 0) || [-1]; if (way[0] < 0) { o.at = g.t + 0.05; return; }
    go(g, way[0]); o.at = g.t + slip;
  }

  var api = { COLS: COLS, STEP: STEP, HEARTS: HEARTS, WARN: WARN, LONG: LONG, FAST: FAST, CARS: CARS, DX: DX, DY: DY, newGame: newGame, car: car, train: train, nose: nose, hit: hit, pace: pace, worth: worth, pot: pot, go: go, where: where, home: home, free: free, step: step, bot: bot, rng: rng, mod: mod };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
