/* Before the Tide: beach, sand and tide rules.
 * No DOM here, so Node can run it (tests/rules.test.js, tools/sim.js).
 *
 * The beach is a grid of sand cells. Each cell has
 *   h     built sand on top of the natural beach (negative = dug moat)
 *   pack  how firm the sand is (0 loose .. 1 patted / bucket-pressed)
 *   wet   how wet it looks (0 dry .. 1 just washed)
 * The natural beach slopes up from the sea (bottom row) to the dunes (top row).
 * The tide sets a water level; waves add a swell on top. Water floods in from
 * the sea edge over every cell lower than the water, so walls really keep it out.
 * Waves wear down built sand at the waterline, moats calm them, patted sand lasts longer.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SandRules = api;
})(this, function () {
  'use strict';

  var W = 96, H = 60, N = W * H;
  var DT = 1 / 30;                // fixed simulation step (seconds)
  var BASE_TOP = 2.0;             // natural beach height at the dunes
  var DAMP_LINE = 1.28;           // towers need damp sand: natural height below this
  var HMIN = -0.6, HMAX = 1.35;   // dig depth / pile height limits
  var TOWER_R = 2.3, TOWER_H = 1.05, TOWER_COST = 2.5, TOWER_GAP = 4.2;
  var BUILD_R = 1.9, BUILD_RATE = 2.1;   // 20 Dec: bigger, faster tools (Kalle: "ganska segt")
  var DIG_R = 1.8, DIG_RATE = 2.1;
  var PAT_R = 2.1, PAT_RATE = 2.6;
  var SAND_START = 30, SAND_MAX = 99.9;
  var K_EDGE = 0.2;     // wave wear on dry built sand at the waterline
  var K_SOAK = 0.1;     // wear on built sand under water
  var K_FILL = 0.012;   // waves slowly fill moats back in
  var DECAY_BEACH = 0.975, DECAY_MOAT = 0.55;  // wave energy kept per cell travelled
  var SHELL_TYPES = ['scallop', 'spiral', 'star', 'glass', 'cockle'];
  var SHELL_WEIGHTS = [5, 3, 1.5, 1, 4];
  var SCENERY = { x0: 3, y0: 1, x1: 22, y1: 11 }; // towel and parasol, no digging there

  var BASE = new Float32Array(N);
  for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) BASE[yy * W + xx] = baseAt(yy);

  function baseAt(y) { return (H - 1 - y) / (H - 1) * BASE_TOP; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }

  function makeRng(seed) {
    var s = (seed >>> 0) || 0x9e3779b9;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  function hash01(n) {
    n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) >>> 0; n ^= n >>> 4;
    n = Math.imul(n, 0x27d4eb2d) >>> 0; n ^= n >>> 15;
    return (n >>> 0) / 4294967296;
  }

  /* Each new day the tide reaches a little higher and the waves get a little bigger. */
  function dayParams(day) {
    var d = Math.max(1, day | 0) - 1;
    return {
      low: 0.35,
      high: Math.min(1.42, 0.95 + 0.06 * d),
      amp: Math.min(0.3, 0.16 + 0.02 * d),
      period: 7.5 - Math.min(1.5, 0.15 * d),
      riseTime: 150, highTime: 25, ebbTime: 30
    };
  }

  function createBeach(opts) {
    opts = opts || {};
    var day = Math.max(1, opts.day | 0 || 1);
    var seed = (opts.seed >>> 0) || (day * 7919 + 17);
    var rand = makeRng(seed);
    var st = {
      W: W, H: H, day: day, seed: seed, rand: rand, params: dayParams(day),
      h: new Float32Array(N), pack: new Float32Array(N), wet: new Float32Array(N), damp: new Float32Array(N),
      flooded: new Uint8Array(N), energy: new Float32Array(N), depth: new Float32Array(N),
      queue: new Int32Array(N),
      level: new Float32Array(W), force: new Float32Array(W), offs: new Float32Array(W),
      towers: [], decor: [], shells: [], nextId: 1,
      sand: SAND_START, t: 0, phase: 'build', phaseT: 0, tide: 0.35,
      waveK: -1, peakVolume: 0, events: [], lastTowerCheck: 0
    };
    st.tide = st.params.low;
    var p1 = rand() * 6.28, p2 = rand() * 6.28;
    for (var x = 0; x < W; x++) st.offs[x] = 0.8 * Math.sin(x * 0.08 + p1) + 0.4 * Math.sin(x * 0.21 + p2);
    for (var i = 0; i < N; i++) {
      st.damp[i] = clamp((DAMP_LINE - BASE[i]) / 0.25, 0, 0.7);
      st.wet[i] = st.damp[i];
    }
    for (var s = 0; s < 4; s++) spawnShell(st, true);
    updateLevels(st);
    flood(st);
    return st;
  }

  function idx(x, y) { return y * W + x; }
  function inGrid(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
  function surface(st, i) { return BASE[i] + st.h[i]; }
  function isScenery(x, y) { return x >= SCENERY.x0 && x <= SCENERY.x1 && y >= SCENERY.y0 && y <= SCENERY.y1; }
  function cellOf(st, cx, cy) { var x = Math.floor(cx), y = Math.floor(cy); return inGrid(x, y) ? idx(x, y) : -1; }

  /* ---------- tide and waves ---------- */

  function wavePulse(ph) {
    if (ph < 0.3) return smooth(ph / 0.3);
    return 1 - smooth((ph - 0.3) / 0.7);
  }

  function updateLevels(st) {
    var p = st.params, amp = st.phase === 'build' ? p.amp * 0.6 : p.amp;
    for (var x = 0; x < W; x++) {
      var tt = st.t + st.offs[x] + 20;
      var k = Math.floor(tt / p.period), ph = tt / p.period - k;
      var a = amp * (0.75 + 0.5 * hash01(k * 7919 + st.seed));
      st.level[x] = st.tide + a * wavePulse(ph);
      st.force[x] = ph < 0.3 ? 1 : 0.12;
    }
  }

  /* Water flows in from the sea edge over every cell lower than the local water level.
   * Energy fades with distance, much faster over a dug moat. */
  function flood(st) {
    var fl = st.flooded, E = st.energy, q = st.queue, h = st.h, lv = st.level;
    fl.fill(0); E.fill(0);
    var head = 0, tail = 0;
    for (var x = 0; x < W; x++) {
      var i0 = (H - 1) * W + x;
      if (BASE[i0] + h[i0] < lv[x]) { fl[i0] = 1; E[i0] = 1; q[tail++] = i0; }
    }
    while (head < tail) {
      var i = q[head++], cx = i % W, cy = (i / W) | 0, e = E[i];
      for (var n = 0; n < 4; n++) {
        var nx = cx + (n === 0 ? -1 : n === 1 ? 1 : 0), ny = cy + (n === 2 ? -1 : n === 3 ? 1 : 0);
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        var j = ny * W + nx;
        var ej = e * (h[j] < -0.12 ? DECAY_MOAT : DECAY_BEACH);
        if (fl[j]) { if (E[j] < ej) E[j] = ej; continue; }
        if (BASE[j] + h[j] < lv[nx]) { fl[j] = 1; E[j] = ej; q[tail++] = j; }
      }
    }
    var D = st.depth;
    for (var k = 0; k < N; k++) {
      var d = lv[k % W] - (BASE[k] + h[k]);
      D[k] = fl[k] ? d : Math.min(-0.02, d);
    }
  }

  /* ---------- the player's tools ---------- */

  function brush(st, cx, cy, r, fn) {
    var x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r));
    var y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r));
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      if (isScenery(x, y)) continue;
      var d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d < r) fn(y * W + x, 1 - d / r);
    }
  }

  /* Pile sand from the bucket. Returns how much sand was used. */
  function applyBuild(st, cx, cy, dt) {
    var used = 0, h = st.h, pack = st.pack;
    brush(st, cx, cy, BUILD_R, function (i, w) {
      var room = st.sand - used; if (room <= 0) return;
      var inc = Math.min(BUILD_RATE * w * dt, HMAX - h[i], room);
      if (inc <= 0) return;
      h[i] += inc; used += inc;
      if (pack[i] < 0.3) pack[i] = 0.3;
    });
    st.sand -= used;
    return used;
  }

  /* Dig a moat. Every bit of sand dug goes into the bucket. */
  function applyDig(st, cx, cy, dt) {
    var got = 0, h = st.h;
    brush(st, cx, cy, DIG_R, function (i, w) {
      var dec = Math.min(DIG_RATE * w * dt, h[i] - HMIN);
      if (dec <= 0) return;
      h[i] -= dec; got += dec;
    });
    st.sand = Math.min(SAND_MAX, st.sand + got);
    return got;
  }

  /* Pat the sand firm and smooth. Firm sand stands steeper and lasts longer in the waves. */
  function applyPat(st, cx, cy, dt) {
    var done = 0, h = st.h, pack = st.pack;
    brush(st, cx, cy, PAT_R, function (i, w) {
      if (h[i] <= 0.02) return;
      var before = pack[i];
      pack[i] = Math.min(1, pack[i] + PAT_RATE * w * dt);
      done += pack[i] - before;
      var x = i % W, y = (i / W) | 0, sum = 0, c = 0;
      if (x > 0) { sum += h[i - 1]; c++; } if (x < W - 1) { sum += h[i + 1]; c++; }
      if (y > 0) { sum += h[i - W]; c++; } if (y < H - 1) { sum += h[i + W]; c++; }
      var avg = sum / c;
      if (avg > 0) h[i] += (avg - h[i]) * Math.min(1, 0.6 * w * dt);
    });
    return done;
  }

  function canPlaceTower(st, cx, cy) {
    var x = Math.floor(cx), y = Math.floor(cy);
    if (!inGrid(x, y) || isScenery(x, y)) return { ok: false, reason: 'scenery' };
    var i = idx(x, y);
    if (st.flooded[i]) return { ok: false, reason: 'water' };
    if (BASE[i] >= DAMP_LINE) return { ok: false, reason: 'dry' };
    if (st.sand < TOWER_COST) return { ok: false, reason: 'sand' };
    for (var t = 0; t < st.towers.length; t++) {
      var tw = st.towers[t];
      if (tw.standing && Math.hypot(tw.x - cx, tw.y - cy) < TOWER_GAP) return { ok: false, reason: 'close' };
    }
    return { ok: true };
  }

  /* Turn the bucket upside down: a packed tower, standing on whatever sand is already there. */
  function placeTower(st, cx, cy) {
    var c = canPlaceTower(st, cx, cy);
    if (!c.ok) return c;
    cx = Math.floor(cx) + 0.5; cy = Math.floor(cy) + 0.5;
    var h = st.h, pack = st.pack, under = 0, n = 0;
    brush(st, cx, cy, TOWER_R, function (i) { under += Math.max(0, h[i]); n++; });
    under = n ? under / n : 0;
    var core = 0, cn = 0;
    brush(st, cx, cy, TOWER_R, function (i, w) {
      var d = (1 - w) * TOWER_R, inner = TOWER_R - 0.7;
      var top = TOWER_H * (d <= inner ? 1 : 1 - (d - inner) / 0.7 * 0.45);
      var target = Math.min(HMAX + 0.6, under + top);
      if (h[i] < target) h[i] = target;
      pack[i] = 1;
    });
    brush(st, cx, cy, 1.3, function (i) { core += h[i]; cn++; });
    st.sand -= TOWER_COST;
    var tower = { id: st.nextId++, x: cx, y: cy, init: core / cn, now: core / cn, standing: true, color: st.towers.length % 6 };
    st.towers.push(tower);
    return { ok: true, tower: tower };
  }

  function towerCore(st, tw) {
    var s = 0, n = 0;
    brush(st, tw.x, tw.y, 1.3, function (i) { s += st.h[i]; n++; });
    return n ? s / n : 0;
  }

  /* Press a shell from your pocket into the castle. Needs built sand that is above water. */
  function placeDecor(st, cx, cy, type) {
    var i = cellOf(st, cx, cy);
    if (i < 0 || st.flooded[i] || st.h[i] < 0.25) return false;
    st.decor.push({ x: cx, y: cy, type: type });
    return true;
  }

  function collectShellAt(st, cx, cy, radius) {
    var best = -1, bd = radius || 1.6;
    for (var k = 0; k < st.shells.length; k++) {
      var d = Math.hypot(st.shells[k].x - cx, st.shells[k].y - cy);
      if (d < bd) { bd = d; best = k; }
    }
    if (best < 0) return null;
    return st.shells.splice(best, 1)[0];
  }

  function pickShellType(rand) {
    var total = 0, k;
    for (k = 0; k < SHELL_WEIGHTS.length; k++) total += SHELL_WEIGHTS[k];
    var r = rand() * total;
    for (k = 0; k < SHELL_WEIGHTS.length; k++) { r -= SHELL_WEIGHTS[k]; if (r <= 0) return SHELL_TYPES[k]; }
    return SHELL_TYPES[0];
  }

  /* Waves leave shells on freshly washed sand. */
  function spawnShell(st, anywhereDamp) {
    if (st.shells.length >= 6) return null;
    for (var tries = 0; tries < 40; tries++) {
      var x = 2 + Math.floor(st.rand() * (W - 4)), y = 2 + Math.floor(st.rand() * (H - 4));
      var i = idx(x, y);
      if (st.flooded[i] || isScenery(x, y) || st.h[i] > 0.2 || st.h[i] < -0.1) continue;
      if (anywhereDamp ? (BASE[i] > DAMP_LINE || BASE[i] < st.tide + 0.25) : st.wet[i] < 0.75) continue;
      var sh = { x: x + st.rand(), y: y + st.rand(), type: pickShellType(st.rand), rot: st.rand() * 6.28 };
      st.shells.push(sh);
      return sh;
    }
    return null;
  }

  /* ---------- phases ---------- */

  function castleVolume(st) {
    var v = 0;
    for (var i = 0; i < N; i++) if (st.h[i] > 0) v += st.h[i];
    return v;
  }

  function startTide(st) {
    if (st.phase !== 'build') return false;
    if (!st.towers.length) return false;
    st.phase = 'rise'; st.phaseT = 0;
    st.peakVolume = castleVolume(st);
    return true;
  }

  function tideProgress(st) {
    var p = st.params;
    if (st.phase === 'build') return 0;
    if (st.phase === 'rise') return st.phaseT / p.riseTime * 0.75;
    if (st.phase === 'high') return 0.75 + st.phaseT / p.highTime * 0.1;
    if (st.phase === 'ebb') return 0.85 + st.phaseT / p.ebbTime * 0.15;
    return 1;
  }

  function advancePhase(st) {
    var p = st.params, ev = st.events;
    st.phaseT += DT;
    if (st.phase === 'rise') {
      st.tide = p.low + (p.high - p.low) * smooth(st.phaseT / p.riseTime);
      if (st.phaseT >= p.riseTime) { st.phase = 'high'; st.phaseT = 0; ev.push({ type: 'phase', phase: 'high' }); }
    } else if (st.phase === 'high') {
      st.tide = p.high;
      if (st.phaseT >= p.highTime) { st.phase = 'ebb'; st.phaseT = 0; ev.push({ type: 'phase', phase: 'ebb' }); }
    } else if (st.phase === 'ebb') {
      st.tide = p.high - (p.high - p.low) * 0.6 * smooth(st.phaseT / p.ebbTime);
      if (st.phaseT >= p.ebbTime) { st.phase = 'done'; st.phaseT = 0; ev.push({ type: 'phase', phase: 'done' }); }
    }
  }

  /* ---------- one simulation step ---------- */

  function step(st) {
    st.events = [];
    var ev = st.events;
    if (st.phase === 'done') return ev;
    st.t += DT;
    advancePhase(st);
    updateLevels(st);
    flood(st);
    erode(st);
    slump(st);

    // wave clock for shells and wave sounds
    var p = st.params, k = Math.floor((st.t + 20) / p.period);
    if (k !== st.waveK) {
      if (st.waveK >= 0) {
        ev.push({ type: 'wave' });
        if (st.phase !== 'build' && st.rand() < 0.55) { var sh = spawnShell(st, false); if (sh) ev.push({ type: 'shellWashedUp', shell: sh }); }
        else if (st.phase === 'build' && st.rand() < 0.25) { var sb = spawnShell(st, false); if (sb) ev.push({ type: 'shellWashedUp', shell: sb }); }
      }
      st.waveK = k;
    }

    // shells on the beach that sit in strong water get carried off
    for (var s = st.shells.length - 1; s >= 0; s--) {
      var ci = cellOf(st, st.shells[s].x, st.shells[s].y);
      if (ci >= 0 && st.flooded[ci] && st.energy[ci] > 0.3 && st.rand() < 0.004) st.shells.splice(s, 1);
    }
    // decorations fall off when their sand is gone or under water
    for (var d = st.decor.length - 1; d >= 0; d--) {
      var dc = st.decor[d], di = cellOf(st, dc.x, dc.y);
      if (di < 0 || st.flooded[di] || st.h[di] < 0.12) {
        st.decor.splice(d, 1);
        st.shells.push({ x: dc.x, y: dc.y, type: dc.type, rot: st.rand() * 6.28 });
        ev.push({ type: 'decorLost', decor: dc });
      }
    }
    // towers
    if (st.t - st.lastTowerCheck >= 0.2) {
      st.lastTowerCheck = st.t;
      for (var t = 0; t < st.towers.length; t++) {
        var tw = st.towers[t];
        tw.now = towerCore(st, tw);
        if (tw.standing && tw.now < tw.init * 0.5) { tw.standing = false; ev.push({ type: 'towerFell', tower: tw }); }
      }
    }
    return ev;
  }

  function erode(st) {
    var h = st.h, pack = st.pack, wet = st.wet, fl = st.flooded, E = st.energy, F = st.force;
    for (var i = 0; i < N; i++) {
      var x = i % W;
      if (fl[i]) {
        wet[i] = 1;
        var e = E[i];
        if (h[i] > 0) {
          var dh = K_SOAK * e * (0.25 + F[x]) * (1 - 0.5 * pack[i]) * DT;
          h[i] -= dh < h[i] ? dh : h[i];
          if (pack[i] > 0) pack[i] = Math.max(0, pack[i] - 0.06 * DT);
        } else if (h[i] < -0.04) {
          h[i] = Math.min(0, h[i] + K_FILL * e * DT);
        }
        continue;
      }
      var y = (i / W) | 0, em = 0;
      if (x > 0 && fl[i - 1] && E[i - 1] > em) em = E[i - 1];
      if (x < W - 1 && fl[i + 1] && E[i + 1] > em) em = E[i + 1];
      if (y > 0 && fl[i - W] && E[i - W] > em) em = E[i - W];
      if (y < H - 1 && fl[i + W] && E[i + W] > em) em = E[i + W];
      if (em > 0) {
        if (wet[i] < 0.85) wet[i] = 0.85;
        if (h[i] > 0) {
          var de = K_EDGE * em * F[x] * (1 - 0.75 * pack[i]) * DT;
          h[i] -= de < h[i] ? de : h[i];
        }
      } else {
        var dw = wet[i] - 0.015 * DT;
        wet[i] = dw > st.damp[i] ? dw : st.damp[i];
      }
    }
  }

  /* Sand slides when a slope is steeper than it can hold. Firm sand holds steeper. */
  function slump(st) {
    var h = st.h, pack = st.pack, fl = st.flooded;
    for (var i = 0; i < N; i++) {
      var x = i % W;
      for (var n = 0; n < 2; n++) {
        var j;
        if (n === 0) { if (x === W - 1) continue; j = i + 1; }
        else { if (i + W >= N) continue; j = i + W; }
        var si = BASE[i] + h[i], sj = BASE[j] + h[j], hi, lo, d;
        if (si >= sj) { hi = i; lo = j; d = si - sj; } else { hi = j; lo = i; d = sj - si; }
        var rep = 0.42 + 0.8 * pack[hi];
        if (fl[hi]) rep *= 0.6;
        if (d <= rep) continue;
        var m = Math.min((d - rep) * 0.25, h[hi] - HMIN);
        if (m <= 0) continue;
        h[hi] -= m; h[lo] += m;
        if (pack[lo] < 0.2) pack[lo] = 0.2;
      }
    }
  }

  /* ---------- end of day ---------- */

  function results(st) {
    var total = st.towers.length, standing = 0;
    for (var t = 0; t < total; t++) if (st.towers[t].standing) standing++;
    var kept = st.peakVolume > 0 ? Math.min(1, castleVolume(st) / st.peakVolume) : 0;
    var frac = total ? standing / total : 0;
    var stars = frac >= 0.999 ? 3 : frac >= 0.5 ? 2 : frac > 0 ? 1 : 0;
    var mood = stars === 3 ? 'all' : stars === 2 ? 'most' : stars === 1 ? 'some' : 'none';
    return { day: st.day, towers: total, standing: standing, kept: kept, charm: st.decor.length, stars: stars, mood: mood };
  }

  return {
    W: W, H: H, N: N, DT: DT, BASE: BASE, DAMP_LINE: DAMP_LINE, HMIN: HMIN, HMAX: HMAX,
    TOWER_R: TOWER_R, TOWER_COST: TOWER_COST, BUILD_R: BUILD_R, DIG_R: DIG_R, PAT_R: PAT_R,
    SHELL_TYPES: SHELL_TYPES, SCENERY: SCENERY,
    baseAt: baseAt, dayParams: dayParams, createBeach: createBeach, step: step,
    applyBuild: applyBuild, applyDig: applyDig, applyPat: applyPat,
    canPlaceTower: canPlaceTower, placeTower: placeTower, placeDecor: placeDecor,
    collectShellAt: collectShellAt, startTide: startTide, tideProgress: tideProgress,
    results: results, castleVolume: castleVolume, surface: surface, isScenery: isScenery,
    rowForHeight: function (b) { return Math.round((H - 1) - b / BASE_TOP * (H - 1)); }
  };
});
