/* Air Moose: the rules, no DOM. A moose on skis is the airline: press to tuck and dive, let go to fly,
 * and take the birds along on the antlers. y points up here. A run is made from a level number and a seed:
 * the hills first, then a careful pilot skis them once, and the birds are put where that pilot went. So every
 * bird can be reached, snowmen stand under the flights and storm clouds hang beside them.
 * Three soft landings (or whole flocks) give turbo: a few fast seconds when nothing hurts and birds come flying by
 * themselves. Snow that goes down is gold in game.js: hold over gold, let go over white (gold()). */
(function (root) {
  'use strict';
  var STEP = 1 / 120, G = 10, DIVE = 24, AIRDIVE = 28, SLOW = 6, FAST = 25, CATCH = 1.6, HARD = 9, SNOWMAN = 1.7, CLOUD = 1.5, CHARGE = 3, TURBO = 4.5, PULL = 7, LEAD = 2.4;
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- the hill ----------
  function ground(run, x) {
    var p = run.pts, a = 0, b = p.length - 1, m;
    if (x <= p[0][0]) return p[0][1]; if (x >= p[b][0]) return p[b][1];
    while (b - a > 1) { m = (a + b) >> 1; if (p[m][0] <= x) a = m; else b = m; }
    var k = (x - p[a][0]) / (p[b][0] - p[a][0]);
    return p[a][1] + (p[b][1] - p[a][1]) * (1 - Math.cos(k * Math.PI)) / 2;
  }
  function slope(run, x) { return (ground(run, x + 0.05) - ground(run, x - 0.05)) / 0.1; }

  function skier() { return { x: 2, y: 0, vx: SLOW, vy: 0, t: 0, air: false, airT: 0, birds: 0, lost: 0, soft: 0, row: 0, bestRow: 0, dizzy: 0, charge: 0, turbo: 0, turbos: 0, top: 0, done: false, ev: [] }; }
  // Snow where it pays to hold. The colour starts a little before the snow goes down and ends before it turns up, at the speed
  // most players have, because a finger needs a moment.
  function gold(run, x) { return slope(run, x + LEAD) < -0.06; }
  function charge(run, s) {
    if (run.plain || s.turbo > 0) return;
    if (++s.charge >= CHARGE) { s.charge = 0; s.turbo = TURBO; s.turbos++; s.ev.push({ e: 'turbo' }); }
  }
  // One step. press: the finger is down.
  function step(run, s, press) {
    if (s.done) return;
    var gy, k, len, tx, ty, along, into, i, o, v, d;
    s.t += STEP; if (s.dizzy > 0) s.dizzy -= STEP; if (s.turbo > 0) { s.turbo -= STEP; if (s.turbo <= 0) { s.turbo = 0; s.ev.push({ e: 'calm' }); } }
    s.vy -= (G + (press ? (s.air ? AIRDIVE : DIVE) : 0)) * STEP;
    for (i = 0; i < run.springs.length; i++) { o = run.springs[i]; d = s.y - ground(run, s.x); if (Math.abs(s.x - o.x) < o.w && d < 8 && !press) { s.vy += 34 * STEP * (1 - d / 10); if (!o.on) { o.on = true; s.ev.push({ e: 'spring' }); } } }
    s.x += s.vx * STEP; s.y += s.vy * STEP; gy = ground(run, s.x);
    if (s.y <= gy) {
      k = slope(run, s.x); len = Math.sqrt(1 + k * k); tx = 1 / len; ty = k / len;
      along = s.vx * tx + s.vy * ty; into = -(s.vy * tx - s.vx * ty);          // speed along the snow and straight into it
      if (s.air) {
        if (s.airT > 0.35) {
          if (into > HARD && k > 0.05) { s.row = 0; s.charge = Math.max(0, s.charge - 1); s.ev.push({ e: 'hard', into: into }); if (!run.easy && !(s.turbo > 0)) drop(run, s, 1); along *= 0.85; }
          else if (k < -0.05) { s.soft++; s.row++; s.bestRow = Math.max(s.bestRow, s.row); along += 1.5; s.ev.push({ e: 'soft', row: s.row }); charge(run, s); }
          else { s.row = 0; s.ev.push({ e: 'land', into: into }); }
        }
        s.air = false; s.airT = 0;
      }
      v = Math.max(s.turbo > 0 ? 12 : s.dizzy > 0 ? 3.5 : SLOW, Math.min(FAST, along * (1 - 0.03 * STEP)));
      s.vx = v * tx; s.vy = v * ty; s.y = gy;
    } else if (s.y > gy + 0.06) { s.air = true; s.airT += STEP; s.top = Math.max(s.top, s.y - gy); }
    for (i = 0; i < run.birds.length; i++) {
      o = run.birds[i]; if (o.got) continue;
      if (s.turbo > 0) { var hx = s.x + 0.6 - o.x, hy = s.y + 1.1 - o.y, far = Math.hypot(hx, hy); if (far < PULL && far > 0.1) { k = Math.min(1, (s.vx + 14) * STEP / far); o.x += hx * k; o.y += hy * k; } }
      if (o.x > s.x + run.reach || o.x < s.x - run.reach) continue;
      d = o.y - s.y - 1.1; if (d * d + (o.x - s.x) * (o.x - s.x) < run.reach * run.reach) { o.got = true; s.birds++; s.ev.push({ e: 'bird', i: i }); if (o.flock && --run.flocks[o.flock] === 0) { s.ev.push({ e: 'flock' }); charge(run, s); } }
    }
    for (i = 0; i < run.snowmen.length; i++) { o = run.snowmen[i]; if (!o.hit && Math.abs(o.x - s.x) < 0.8 && s.y - ground(run, o.x) < SNOWMAN) { o.hit = true; crash(run, s, 'snowman', i); } }
    for (i = 0; i < run.clouds.length; i++) { o = run.clouds[i]; if (!o.hit && Math.hypot(o.x - s.x, (o.y - s.y - 0.8) * 1.3) < CLOUD + 0.5) { o.hit = true; crash(run, s, 'cloud', i); } }
    if (s.x >= run.len) { s.done = true; s.ev.push({ e: 'done' }); }
  }
  function crash(run, s, what, i) {
    if (s.turbo > 0) { s.ev.push({ e: 'smash', what: what, i: i }); return; }
    s.vx *= 0.55; s.vy *= 0.4; s.dizzy = 0.5; s.row = 0; s.charge = 0; s.ev.push({ e: what, i: i }); drop(run, s, 2);
  }
  // Birds that fall off fly ahead and wait there, so they can be caught again.
  function drop(run, s, n) {
    for (; n > 0 && s.birds > 0; n--) {
      var x = s.x + 15 + n * 2.2; s.birds--; s.lost++;
      if (x < run.len - 8) { run.birds.push({ x: x, y: ground(run, x) + 1.6, got: false, kind: s.lost % 5, back: true, from: { x: s.x, y: s.y + 2 }, at: s.t }); }
      s.ev.push({ e: 'off', x: x });
    }
  }

  // Where the skis touch the snow if the finger goes down now (or, in the air, if it stays up).
  function lands(run, s, press) {
    var x = s.x, y = s.y, vy = s.vy, t = 0.04, i;
    for (i = 0; i < 60; i++) { vy -= (G + (press ? AIRDIVE : 0)) * t; x += s.vx * t; y += vy * t; if (y <= ground(run, x)) break; }
    return x;
  }
  // The careful pilot: on the snow it holds where the next moment goes down, in the air when a dive would end in a downhill.
  // look: how many seconds ahead it judges the hill.
  function pilot(run, s, look) {
    if (!s.air || s.airT < 0.06) return slope(run, s.x + s.vx * look) < -0.06;
    return slope(run, lands(run, s, true) + s.vx * (look - 0.16)) < -0.08;
  }

  // ---------- a level ----------
  // n: 1 to 36 (31 and up are the expert levels), or 0 for the daily run
  function create(n, seed) {
    var r = rng(seed), x = n > 30 || !n ? 1 : (n - 1) / 29, zone = !n ? 4 : n > 30 ? 5 : Math.floor((n - 1) / 6);
    var run = { n: n, seed: seed, len: Math.round(!n ? 620 : n > 30 ? 700 : 260 + 360 * x), pts: [], birds: [], snowmen: [], springs: [], clouds: [], flocks: {}, easy: n > 0 && n <= 12, reach: CATCH + 0.9 - 0.4 * x, plain: true }, i, at = 0, y = 0, d;
    run.pts.push([-30, 9], [0, 8.6]); at = 10 + r() * 3; run.pts.push([at, 1.5]); y = 1.5;
    while (at < run.len + 60) {
      var up = 2.1 + r() * (1.3 + 1.7 * x), down = up + 1.5 + r() * 1.7, w1 = 6.5 + r() * 4 + up * 0.7, w2 = (6.5 + r() * 4 + down * 0.6) * (1.45 - 0.25 * x);    // long ways down: that is where to land
      if (at > run.len - 24) { up = 0.4; down = 1; }
      at += w1; y += up; run.pts.push([at, y]); at += w2; y -= down; run.pts.push([at, y]);
    }
    run.pts.forEach(function (p) { p[0] = +p[0].toFixed(3); p[1] = +p[1].toFixed(3); });
    if (zone >= 2) for (d = 70 + r() * 40; d < run.len - 70; d += 85 + r() * 60) {       // hot springs, near a hilltop
      var best = run.pts.filter(function (p, k) { return k > 2 && k % 2 === 1 && p[0] > d; })[0]; if (best) run.springs.push({ x: best[0] + 1.5, w: 2.6 });
    }
    // the pilot shows the way
    var s = skier(), path = []; s.y = ground(run, s.x);
    while (!s.done && s.t < 200) { step(run, s, pilot(run, s, 0.16)); path.push(s.x, s.y, s.air ? s.y - ground(run, s.x) : 0); }
    run.par = s.t; run.plain = false; run.springs.forEach(function (o) { o.on = false; });
    function when(x) { var a = 0, b = path.length / 3 - 1, m; while (a < b) { m = (a + b) >> 1; if (path[m * 3] < x) a = m + 1; else b = m; } return a * 3; }
    var total = !n ? 40 : n > 30 ? 40 : Math.round(12 + 22 * x), flock = 0, gap = (run.len - 50) / (total / 4 + 0.6);
    // flocks of four, most of them up where only a good jump goes: each flock takes the highest flight nearby
    for (d = 26; run.birds.length < total; d += gap) {
      flock++; var k, top = 0, mid = d + gap / 2;
      for (i = when(d); i < path.length && path[i] < Math.min(d + gap * 0.85, run.len - 8); i += 3) if (path[i + 2] > top) { top = path[i + 2]; mid = path[i]; }
      if (flock % 4 === 0) mid = d + gap * 0.4;
      for (k = 0; k < 4 && run.birds.length < total; k++) { i = Math.min(path.length - 3, when(mid + (k - 1.5) * 2.3)); run.birds.push({ x: path[i], y: Math.max(path[i + 1] + 1.1, ground(run, path[i]) + 1.3), got: false, kind: (flock + Math.floor(seed % 5)) % 5, flock: flock }); run.flocks[flock] = k + 1; }
    }
    if (zone >= 1) for (d = 55; d < run.len - 40; d += zone === 1 ? 60 : 68 - 14 * x + r() * 20) {
      for (i = when(d); i < path.length && path[i] < d + 40; i += 3) if (path[i + 2] > 2.6) { while (i < path.length - 3 && path[i + 5] > path[i + 2]) i += 3; if (clear(path[i], 3.2, true)) run.snowmen.push({ x: path[i], hit: false }); break; }
    }
    if (zone >= 3) for (d = 80; d < run.len - 50; d += 80 - 15 * x + r() * 30) { i = when(d); if (clear(path[i], 5, false)) run.clouds.push({ x: path[i], y: path[i + 1] + 5.2 + r() * 1.2, hit: false }); }
    function clear(x, w, low) { return run.birds.every(function (b) { return Math.abs(b.x - x) > w || (low && b.y - ground(run, x) > 3.6); }) && run.springs.every(function (o) { return Math.abs(o.x - x) > o.w + 5; }); }
    run.total = total;
    run.need = [0.32, 0.54, 0.78 + 0.04 * x].map(function (k) { return Math.round(total * k); });
    return run;
  }
  // Which hill each level uses: made by tools/seeds.js, so that good skiing pays and just standing there does not.
  var SEEDS = [6, 24, 16, 35, 33, 35, 3, 7, 34, 0, 11, 6, 9, 20, 17, 2, 5, 16, 37, 21, 28, 2, 16, 6, 22, 5, 19, 1, 13, 17, 24, 30, 6, 23, 31, 34];
  function level(n) { return create(n, n * 7919 + 13 + 1000003 * (SEEDS[n - 1] || 0)); }
  // The run of the day: the first hill from its seed where the careful pilot gets nearly all birds, so that no day is a bad one.
  function daily(seed) {
    for (var k = 0, best = null, most = -1; k < 6 && most < 37; k++) {
      var run = create(0, seed + k * 1000003), s = skier(); s.y = ground(run, s.x);
      while (!s.done && s.t < 200) step(run, s, pilot(run, s, 0.2));
      if (s.birds > most) { most = s.birds; best = seed + k * 1000003; }
    }
    return create(0, best);
  }
  function stars(run, birds) { return run.need.filter(function (k) { return birds >= k; }).length; }
  var api = { STEP: STEP, CATCH: CATCH, HARD: HARD, rng: rng, ground: ground, slope: slope, gold: gold, CHARGE: CHARGE, TURBO: TURBO, skier: skier, step: step, pilot: pilot, lands: lands, create: create, level: level, daily: daily, stars: stars };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : this);
