/* Draw the Line: the rules, no DOM (node drawtheline/tests/rules.test.js).
 *
 * The player draws a line on a 360 x 600 map before the time is up. Then the car follows that line
 * at full gas; the only control is the brake. Sharp parts of the line taken too fast end in a spin,
 * grass is slow, and things on the road stop the car for a moment. The line has to pass the small
 * flags along the road in order, so nobody cuts across the whole map. */
(function (root) {
  'use strict';
  var W = 360, H = 600;
  var VMAX = 250, GAS = 230, BRAKE = 420, GRIP = 350, GRASS = 62;
  var SPIN = 0.9, CAR = 9, HOME = 26, START = 46, STEP = 4;

  // p: where the road goes, first = car, last = flag. w: how wide. time: seconds to draw.
  // hide: the road is gone after this many seconds. gold / silver: seconds for 3 and 2 stars.
  // things: [kind, x, y] or for walkers [kind, x1, y1, x2, y2, seconds there and back].
  var LEVELS = [
    { p: [[180, 560], [180, 460], [100, 370], [100, 280], [200, 200], [260, 120], [180, 50]], w: 64, time: 15 },
    { p: [[75, 560], [75, 220], [120, 120], [240, 120], [285, 220], [285, 550]], w: 60, time: 13 },
    { p: [[50, 550], [240, 550], [310, 490], [240, 430], [115, 430], [50, 370], [115, 310], [240, 310], [310, 250], [240, 190], [60, 190], [50, 70]], w: 56, time: 14 },
    { p: [[180, 560], [70, 480], [60, 350], [180, 290], [300, 230], [300, 110], [180, 50]], w: 58, time: 11, things: [['boost', 60, 385], ['boost', 300, 175]] },
    { p: [[60, 560], [60, 90], [180, 60], [180, 480], [300, 520], [300, 60]], w: 54, time: 12, things: [['rock', 50, 330], ['rock', 192, 260], ['rock', 288, 300]] },
    { p: [[300, 560], [300, 430], [180, 390], [60, 340], [60, 200], [180, 150], [300, 110], [310, 40]], w: 58, time: 10, things: [['sheep', 180, 340, 180, 440, 3.2]] },
    { p: [[40, 560], [320, 540], [310, 440], [60, 420], [50, 320], [300, 300], [310, 200], [60, 180], [60, 60], [300, 60]], w: 50, time: 12 },
    { p: [[180, 560], [180, 440], [80, 360], [80, 220], [180, 140], [280, 220], [280, 340], [330, 440]], w: 54, time: 9, things: [['oil', 80, 290], ['oil', 280, 285]] },
    { p: [[60, 550], [130, 420], [60, 290], [130, 160], [240, 90], [300, 200], [230, 330], [300, 460], [290, 560]], w: 60, time: 12, hide: 4 },
    { p: [[38, 565], [38, 60], [320, 55], [322, 545], [130, 545], [128, 150], [228, 150], [228, 440]], w: 46, time: 13 },
    { p: [[180, 570], [180, 60]], w: 90, time: 7, things: [['sheep', 130, 440, 230, 440, 1.42], ['sheep', 230, 310, 130, 310, 2.12], ['sheep', 130, 180, 230, 180, 2.8]] },
    { p: [[310, 560], [200, 540], [70, 500], [60, 400], [180, 370], [300, 330], [300, 230], [180, 200], [60, 160], [60, 60]], w: 54, time: 10, hide: 4, things: [['rock', 180, 378]] },
    { p: [[50, 560], [50, 420], [180, 400], [180, 540], [310, 540], [310, 300], [180, 270], [50, 270], [50, 120], [180, 60], [310, 160]], w: 50, time: 11, things: [['boost', 310, 420], ['oil', 50, 190], ['rock', 115, 262]] },
    { p: [[330, 565], [40, 530], [60, 440], [310, 430], [300, 330], [50, 330], [60, 230], [310, 230], [290, 130], [50, 120], [60, 40]], w: 46, time: 13, hide: 5, things: [['sheep', 180, 300, 180, 360, 2.4]] },
    { p: [[180, 330], [180, 230], [250, 220], [270, 330], [230, 420], [110, 420], [80, 300], [90, 150], [190, 110], [325, 140], [330, 400], [310, 520], [180, 545], [40, 540], [28, 300], [30, 50]], w: 44, time: 14, things: [['boost', 330, 270], ['sheep', 180, 520, 180, 575, 2.2], ['rock', 80, 270], ['oil', 30, 400]] }
  ];
  var STARS = [[4.5, 5.7], [5.9, 7.6], [9.2, 11.8], [4.9, 6.3], [11.6, 14.8], [5.8, 7.4], [11.4, 14.7], [6.5, 8.4], [6.9, 8.9], [13.5, 17.3], [3.2, 4.1], [7.6, 9.8], [11.0, 14.1], [12.2, 15.6], [14.5, 18.6]];
  var SIZE = { rock: 11, sheep: 12, oil: 24, boost: 22 };

  function dist(ax, ay, bx, by) { return Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)); }
  // Evenly spaced points along a line of points.
  function resample(pts, gap) {
    var out = [pts[0].slice()], left = gap;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], d = dist(a[0], a[1], b[0], b[1]), at = 0;
      while (d - at >= left) { at += left; out.push([a[0] + (b[0] - a[0]) * at / d, a[1] + (b[1] - a[1]) * at / d]); left = gap; }
      left -= d - at;
    }
    var e = pts[pts.length - 1], l = out[out.length - 1];
    if (dist(e[0], e[1], l[0], l[1]) > 0.5) out.push(e.slice());
    return out;
  }
  // Straight roads between the points, with every corner rounded off.
  function spline(p) {
    var out = [p[0].slice()];
    for (var i = 1; i < p.length - 1; i++) {
      var a = p[i - 1], b = p[i], c = p[i + 1], la = dist(a[0], a[1], b[0], b[1]), lc = dist(b[0], b[1], c[0], c[1]);
      var ra = Math.min(62, la * 0.48) / la, rc = Math.min(62, lc * 0.48) / lc;
      for (var k = 0; k <= 16; k++) {
        var t = k / 16, q = [];
        for (var m = 0; m < 2; m++) q.push((1 - t) * (1 - t) * (b[m] + (a[m] - b[m]) * ra) + 2 * t * (1 - t) * b[m] + t * t * (b[m] + (c[m] - b[m]) * rc));
        out.push(q);
      }
    }
    out.push(p[p.length - 1].slice());
    return resample(out, STEP);
  }
  function flags(lv) {
    var n = Math.max(2, Math.round(lv.road.length * STEP / 190)), out = [];
    for (var i = 1; i < n; i++) out.push(lv.road[Math.round(i / n * (lv.road.length - 1))]);
    return out;
  }
  // How many flags, counted in order, a drawn line has passed.
  function passed(lv, raw) {
    var k = 0;
    raw.forEach(function (p) { while (k < lv.flags.length && dist(p[0], p[1], lv.flags[k][0], lv.flags[k][1]) <= lv.w / 2 + 6) k++; });
    return k;
  }
  LEVELS.forEach(function (lv, i) { lv.road = spline(lv.p); lv.things = lv.things || []; lv.flags = flags(lv); lv.gold = STARS[i][0]; lv.silver = STARS[i][1]; });

  // The drawn line as the car drives it: even steps, the shaky finger smoothed out, how sharp it is at each step.
  function makeLine(raw) {
    var pts = resample(raw, STEP), i, k;
    for (k = 0; k < 10; k++) {
      var old = pts.map(function (p) { return p.slice(); });
      for (i = 1; i < pts.length - 1; i++) for (var m = 0; m < 2; m++) pts[i][m] = (old[i - 1][m] + 2 * old[i][m] + old[i + 1][m]) / 4;
    }
    pts = pts.length > 1 ? resample(pts, STEP) : pts;
    var bend = pts.map(function (p, j) {
      var a = pts[Math.max(0, j - 3)], b = pts[Math.min(pts.length - 1, j + 3)];
      if (j < 3 || j > pts.length - 4) return 0;
      var t1 = Math.atan2(p[1] - a[1], p[0] - a[0]), t2 = Math.atan2(b[1] - p[1], b[0] - p[0]), d = t2 - t1;
      while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      return Math.abs(d) / (3 * STEP);
    });
    return { pts: pts, bend: bend, length: (pts.length - 1) * STEP };
  }
  function reaches(lv, raw) {
    var e = lv.p[lv.p.length - 1], q = raw[raw.length - 1];
    return !!q && passed(lv, resample(raw, STEP)) === lv.flags.length && dist(q[0], q[1], e[0], e[1]) <= HOME;
  }
  function onRoad(lv, x, y) {
    for (var i = 0; i < lv.road.length; i++) if (dist(x, y, lv.road[i][0], lv.road[i][1]) <= lv.w / 2 + 2) return true;
    return false;
  }
  function place(o, t) {
    if (o[0] !== 'sheep') return [o[1], o[2]];
    var k = 0.5 - 0.5 * Math.cos(t / o[5] * 2 * Math.PI);
    return [o[1] + (o[3] - o[1]) * k, o[2] + (o[4] - o[2]) * k];
  }

  function newRace(n, raw) {
    var lv = LEVELS[n - 1], line = makeLine(raw);
    return { n: n, lv: lv, line: line, grass: line.pts.map(function (p) { return !onRoad(lv, p[0], p[1]); }), done: lv.things.map(function () { return false; }),
      t: 0, d: 0, v: 0, slip: 0, spin: 0, boost: 0, oil: 0, x: line.pts[0][0], y: line.pts[0][1], dir: 0, over: false, home: reaches(lv, raw), events: [] };
  }
  function at(line, d) {
    var i = Math.min(line.pts.length - 2, Math.max(0, Math.floor(d / STEP))), t = Math.min(1, d / STEP - i), a = line.pts[i], b = line.pts[i + 1] || a;
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, dir: Math.atan2(b[1] - a[1], b[0] - a[0]), i: i };
  }
  function strain(r, i) { return r.v * r.v * (r.line.bend[i] || 0) / (GRIP * (r.oil > 0 ? 0.45 : 1)); }

  function step(r, dt, brake) {
    if (r.over) return;
    r.t += dt; r.oil = Math.max(0, r.oil - dt); r.boost = Math.max(0, r.boost - dt);
    if (r.spin > 0) { r.spin -= dt; r.v = 0; return; }
    var i = at(r.line, r.d).i, top = r.boost > 0 ? VMAX * 1.35 : VMAX;
    if (r.grass[i]) top = GRASS;
    if (brake) r.v = Math.max(r.v > 24 ? 24 : r.v, r.v - BRAKE * dt);           // it never quite stops
    else r.v += GAS * (r.boost > 0 ? 2.4 : 1) * dt;
    if (r.v < 24) r.v = Math.min(24, r.v + GAS * dt);
    if (r.v > top) r.v = Math.max(top, r.v - 700 * dt);
    r.d += r.v * dt;
    var q = at(r.line, r.d); r.x = q.x; r.y = q.y; r.dir = q.dir;
    var s = strain(r, q.i);
    r.slip = s > 1 ? r.slip + (s - 1) * dt * 5 : Math.max(0, r.slip - dt * 2);
    if (r.slip > 0.4) stop(r, { type: 'spin' });
    r.lv.things.forEach(function (o, k) {
      if (r.done[k]) return;
      var p = place(o, r.t), gap = dist(p[0], p[1], r.x, r.y), kind = o[0];
      if (gap > SIZE[kind] + (kind === 'rock' || kind === 'sheep' ? CAR - 2 : 0)) return;
      if (kind === 'oil') { if (!r.oil) r.events.push({ type: 'oil' }); r.oil = 0.35; }
      else if (kind === 'boost') { r.done[k] = true; r.boost = 1.1; r.events.push({ type: 'boost' }); }
      else { r.done[k] = true; stop(r, { type: 'crash', kind: kind }); }
    });
    if (r.d >= r.line.length) { r.over = true; r.events.push({ type: 'over' }); }
  }
  function stop(r, e) { r.spin = SPIN; r.slip = 0; r.v = 0; r.boost = 0; r.spins = (r.spins || 0) + 1; r.events.push(e); }
  function stars(r) { return !r.home ? 0 : r.t <= r.lv.gold ? 3 : r.t <= r.lv.silver ? 2 : 1; }

  // Points for the leaderboard: 1000 for the three-star time, more for a faster one.
  function points(n, t) { return Math.round(1000 * LEVELS[n - 1].gold / t); }

  var api = { points: points, W: W, H: H, LEVELS: LEVELS, STEP: STEP, HOME: HOME, START: START, SPIN: SPIN, SIZE: SIZE, GRIP: GRIP, BRAKE: BRAKE, VMAX: VMAX,
    makeLine: makeLine, resample: resample, passed: passed, reaches: reaches, newRace: newRace, step: step, stars: stars, strain: strain, place: place, dist: dist, onRoad: onRoad, at: at };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
