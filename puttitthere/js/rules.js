/* Putt It There: mini golf rules with no DOM (node puttitthere/tests/rules.test.js).
 *
 * A hole is a string of 9 x 13 tiles, read row by row. The ball lives in tile units.
 *   . grass   # wall   ~ water   : sand   * ice   ^ v < > slopes   T tee   O hole
 *   a b c d   corner walls, solid in the top left / top right / bottom right / bottom left
 *   o bumper  W windmill  M block sliding sideways  N block sliding up and down  1 a pair of tunnels */
(function (root) {
  'use strict';
  var W = 9, H = 13, BALL = 0.19, CUP = 0.3, VMAX = 13.5, STEP = 1 / 240, MAX_STROKES = 10;
  var TILES = '.#~:*^v<>TOabcdoWMN1';
  var LETTERS = 'abcdefghijklmnopqrst';       // the same tiles, safe in a link
  var LIMIT = { W: 3, M: 4, N: 4, o: 12 };

  var CORNER = { a: [[0, 0], [1, 0], [0, 1]], b: [[0, 0], [1, 0], [1, 1]], c: [[1, 0], [1, 1], [0, 1]], d: [[0, 0], [1, 1], [0, 1]] };
  var SLOPE = { '^': [0, -1], v: [0, 1], '<': [-1, 0], '>': [1, 0] };

  // Why a hole can't be played, or '' when it is fine.
  function problem(cells) {
    if (typeof cells !== 'string' || cells.length !== W * H) return 'size';
    var n = {};
    for (var i = 0; i < cells.length; i++) { if (TILES.indexOf(cells[i]) < 0) return 'tile'; n[cells[i]] = (n[cells[i]] || 0) + 1; }
    if (n.T !== 1) return 'tee';
    if (n.O !== 1) return 'cup';
    if (n['1'] && n['1'] !== 2) return 'tunnel';
    for (var k in LIMIT) if (n[k] > LIMIT[k]) return 'many';
    return '';
  }

  // cells -> everything the ball can meet
  function build(cells) {
    var h = { cells: cells, movers: [], mills: [], bumpers: [], tunnels: [] }, i;
    function at(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? '#' : cells[y * W + x]; }
    h.at = at;
    for (i = 0; i < cells.length; i++) {
      var c = cells[i], x = i % W, y = Math.floor(i / W), a, b;
      if (c === 'T') h.tee = { x: x + 0.5, y: y + 0.5 };
      if (c === 'O') h.cup = { x: x + 0.5, y: y + 0.5 };
      if (c === 'o') h.bumpers.push({ x: x + 0.5, y: y + 0.5, r: 0.36 });
      if (c === '1') h.tunnels.push({ x: x + 0.5, y: y + 0.5 });
      if (c === 'W') h.mills.push({ x: x + 0.5, y: y + 0.5, len: 1.3, spin: 1.35, phase: (x * 3 + y) % 6 });
      if (c === 'M' || c === 'N') {
        var dx = c === 'M' ? 1 : 0, dy = 1 - dx;
        a = b = 0;
        while (a < 3 && free(at(x - dx * (a + 1), y - dy * (a + 1)))) a++;
        while (b < 3 && free(at(x + dx * (b + 1), y + dy * (b + 1)))) b++;
        h.movers.push({ x: x + 0.5, y: y + 0.5, dx: dx, dy: dy, from: -a, span: a + b, rate: a + b ? 2.6 / (a + b) : 0, phase: (x + y * 2) % 6 });
      }
    }
    return h;
  }
  function free(c) { return '.:*^v<>'.indexOf(c) >= 0; }
  function moverAt(m, t) {
    var a = t * m.rate * 1.2 + m.phase, k = m.from + m.span * (1 - Math.cos(a)) / 2, v = m.span * Math.sin(a) / 2 * m.rate * 1.2;
    return { x: m.x + m.dx * k, y: m.y + m.dy * k, vx: m.dx * v, vy: m.dy * v };
  }
  function millAngle(m, t) { return m.phase + t * m.spin; }

  function newBall(h) { return { x: h.tee.x, y: h.tee.y, vx: 0, vy: 0, t: 0, strokes: 0, moving: false, sunk: false, still: 0, shot: 0, home: { x: h.tee.x, y: h.tee.y }, inside: -1, events: [] }; }
  // How hard a pull is, 0..1. from, to: where the finger went down and is now; w, h: the screen;
  // full: the pull for full power when there is room. Close to an edge the first bit of a pull feels
  // the same, then the power climbs faster, so it is full just before the finger runs out of screen.
  var EDGE = 16, EDGE_DOWN = 26, SLACK = 6;
  function pull(from, to, w, h, full) {
    var dx = to.x - from.x, dy = to.y - from.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 12) return 0;
    var rx = dx > 0 ? w - EDGE - from.x : from.x - EDGE, ry = dy > 0 ? h - EDGE_DOWN - from.y : from.y - EDGE;
    var room = Math.min(dx ? rx * d / Math.abs(dx) : Infinity, dy ? ry * d / Math.abs(dy) : Infinity);
    room = Math.min(full, Math.max(24, room - SLACK));
    var u = Math.min(1, (d - SLACK) / room), k = room / full;
    return k * u + (1 - k) * u * u * u;
  }

  // power 0..1
  function putt(b, angle, power) {
    if (b.moving || b.sunk) return false;
    var v = VMAX * Math.max(0.03, Math.min(1, power));
    b.home = { x: b.x, y: b.y }; b.vx = Math.cos(angle) * v; b.vy = Math.sin(angle) * v;
    b.moving = true; b.strokes++; b.still = 0; b.shot = 0; b.lip = false;
    return true;
  }

  // Push the ball out along (nx, ny) by `deep` and bounce. (wx, wy): speed of the wall.
  function bounce(b, nx, ny, deep, bouncy, wx, wy) {
    b.x += nx * deep; b.y += ny * deep;
    var v = (b.vx - (wx || 0)) * nx + (b.vy - (wy || 0)) * ny;
    if (v >= 0) return;
    b.vx -= (1 + bouncy) * v * nx; b.vy -= (1 + bouncy) * v * ny;
    if (v < -0.8) b.events.push({ type: 'wall', x: b.x - nx * BALL, y: b.y - ny * BALL, hard: Math.min(1, -v / 9) });
  }
  function nearBox(px, py, x0, y0, x1, y1) {
    var qx = Math.max(x0, Math.min(x1, px)), qy = Math.max(y0, Math.min(y1, py)), dx = px - qx, dy = py - qy, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 0) return d < BALL ? { nx: dx / d, ny: dy / d, deep: BALL - d } : null;
    var l = px - x0, r = x1 - px, t = py - y0, u = y1 - py, m = Math.min(l, r, t, u);     // the middle of the ball is inside
    return m === l ? { nx: -1, ny: 0, deep: l + BALL } : m === r ? { nx: 1, ny: 0, deep: r + BALL } : m === t ? { nx: 0, ny: -1, deep: t + BALL } : { nx: 0, ny: 1, deep: u + BALL };
  }
  function nearCorner(px, py, cx, cy, pts) {
    var best = null, inside = true;
    for (var i = 0; i < 3; i++) {
      var p = pts[i], q = pts[(i + 1) % 3], ax = cx + p[0], ay = cy + p[1], ex = q[0] - p[0], ey = q[1] - p[1];
      var k = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey))), dx = px - ax - ex * k, dy = py - ay - ey * k, d = Math.sqrt(dx * dx + dy * dy);
      if (ex * (py - ay) - ey * (px - ax) < 0) inside = false;
      if (!best || d < best.d) best = { d: d, dx: dx, dy: dy, ex: ex, ey: ey };
    }
    if (inside) { var l = Math.sqrt(best.ex * best.ex + best.ey * best.ey); return { nx: best.ey / l, ny: -best.ex / l, deep: best.d + BALL }; }
    return best.d < BALL && best.d > 0 ? { nx: best.dx / best.d, ny: best.dy / best.d, deep: BALL - best.d } : null;
  }

  function step(h, b, dt) {
    b.t += dt;
    if (!b.moving) return pushed(h, b);
    b.shot += dt;
    var c = h.at(Math.floor(b.x), Math.floor(b.y)), v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    var stop = c === ':' ? 9 + 1.6 * v : c === '*' ? 0.35 + 0.08 * v : 2.1 + 0.34 * v;
    var sl = SLOPE[c];
    if (sl) { b.vx += sl[0] * 5.5 * dt; b.vy += sl[1] * 5.5 * dt; }
    if (v > 0) { var k = Math.max(0, 1 - stop * dt / v); b.vx *= k; b.vy *= k; }
    // the cup
    var dx = h.cup.x - b.x, dy = h.cup.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < CUP) {
      if (v < 6.8) { b.sunk = true; b.moving = false; b.vx = b.vy = 0; b.events.push({ type: 'sunk' }); return; }
      if (!b.lip) { b.lip = true; b.vx *= 0.8; b.vy *= 0.8; b.events.push({ type: 'lip' }); }
    } else if (d < 0.5 && v < 2.5) { b.vx += dx / d * 5 * dt; b.vy += dy / d * 5 * dt; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    walls(h, b); things(h, b); walls(h, b);      // walls last: a sliding block never pushes the ball through one
    if (h.at(Math.floor(b.x), Math.floor(b.y)) === '~') {
      b.events.push({ type: 'splash', x: b.x, y: b.y });
      b.x = b.home.x; b.y = b.home.y; b.vx = b.vy = 0; b.moving = false; b.strokes++; return;
    }
    v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    if (v > VMAX * 1.1) { b.vx *= VMAX * 1.1 / v; b.vy *= VMAX * 1.1 / v; }
    b.still = v < 0.12 ? b.still + dt : 0;
    if ((v < 0.12 && !sl) || b.still > 0.25 || b.shot > 14) { b.moving = false; b.vx = b.vy = 0; b.events.push({ type: 'rest' }); }
  }
  function walls(h, b) {
    for (var pass = 0; pass < 3; pass++) {
      var best = null, cx = Math.floor(b.x), cy = Math.floor(b.y);
      for (var y = cy - 1; y <= cy + 1; y++) for (var x = cx - 1; x <= cx + 1; x++) {
        var c = h.at(x, y), hit = c === '#' ? nearBox(b.x, b.y, x, y, x + 1, y + 1) : CORNER[c] ? nearCorner(b.x, b.y, x, y, CORNER[c]) : null;
        if (hit && (!best || hit.deep > best.deep)) best = hit;       // deepest first, so the seams between tiles don't trip the ball
      }
      if (!best || best.deep < 1e-6) return;
      bounce(b, best.nx, best.ny, best.deep, 0.78);
    }
  }
  function things(h, b) {
    var i, dx, dy, d, hit;
    for (i = 0; i < h.bumpers.length; i++) {
      var o = h.bumpers[i]; dx = b.x - o.x; dy = b.y - o.y; d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      if (d < o.r + BALL) {
        bounce(b, dx / d, dy / d, o.r + BALL - d, 0.9);
        var out = b.vx * dx / d + b.vy * dy / d;
        if (out < 5) { b.vx += dx / d * (5 - out); b.vy += dy / d * (5 - out); }
        b.moving = true; b.events.push({ type: 'boing', i: i, x: b.x, y: b.y });
      }
    }
    for (i = 0; i < h.movers.length; i++) {
      var m = moverAt(h.movers[i], b.t);
      hit = nearBox(b.x, b.y, m.x - 0.44, m.y - 0.44, m.x + 0.44, m.y + 0.44);
      if (hit) { shove(b, hit, m.vx, m.vy); }
    }
    for (i = 0; i < h.mills.length; i++) {
      var w = h.mills[i]; dx = b.x - w.x; dy = b.y - w.y; d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      if (d > w.len + 0.5) continue;
      var a = millAngle(w, b.t), ux = Math.cos(a), uy = Math.sin(a), k = Math.max(-w.len, Math.min(w.len, dx * ux + dy * uy));
      var ex = dx - ux * k, ey = dy - uy * k, e = Math.sqrt(ex * ex + ey * ey) || 1e-6;
      if (e < BALL + 0.09) shove(b, { nx: ex / e, ny: ey / e, deep: BALL + 0.09 - e }, -w.spin * uy * k, w.spin * ux * k);
      if (d < BALL + 0.24) shove(b, { nx: dx / d, ny: dy / d, deep: BALL + 0.24 - d }, 0, 0);
    }
    var near = -1;
    for (i = 0; i < h.tunnels.length; i++) { dx = b.x - h.tunnels[i].x; dy = b.y - h.tunnels[i].y; if (dx * dx + dy * dy < 0.12) near = i; }
    if (near >= 0 && b.inside < 0) {
      var to = h.tunnels[1 - near];
      b.events.push({ type: 'tunnel', x: b.x, y: b.y, tx: to.x, ty: to.y });
      b.x = to.x; b.y = to.y; b.inside = 1 - near;
    } else if (near < 0) b.inside = -1;
  }
  function shove(b, hit, wx, wy) {
    bounce(b, hit.nx, hit.ny, hit.deep, 0.55, wx, wy);
    if (!b.moving) { b.moving = true; b.still = 0; b.shot = 0; }
  }
  // A ball at rest can be pushed by a block or a mill.
  function pushed(h, b) { if (!b.sunk && (h.movers.length || h.mills.length)) { things(h, b); if (b.moving) walls(h, b); } }

  // ---------- links ----------
  // One letter per tile, then how many times it repeats.
  function encode(cells) {
    return cells.replace(/(.)\1*/g, function (run, c) { return LETTERS[TILES.indexOf(c)] + (run.length > 1 ? run.length : ''); });
  }
  function decode(code) {
    code = String(code || '');
    if (code.length > 300 || !/^([a-t]\d{0,3})+$/.test(code)) return null;
    var out = '';
    code.replace(/([a-t])(\d*)/g, function (_, c, n) { if (out.length <= W * H) out += new Array(Math.min(118, Number(n || 1)) + 1).join(TILES[LETTERS.indexOf(c)]); });
    return problem(out) ? null : out;
  }

  // ---------- score ----------
  function stars(par, strokes) { return strokes < par ? 3 : strokes === par ? 2 : 1; }
  function points(par, strokes) { return strokes === 1 ? 150 : Math.max(10, 100 + (par - strokes) * 20); }
  function word(par, strokes) {
    if (strokes === 1) return 'Hole in one!';
    var d = strokes - par;
    return d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par' : d === 1 ? 'Bogey' : 'In at last';
  }

  var api = { W: W, H: H, BALL: BALL, CUP: CUP, VMAX: VMAX, STEP: STEP, MAX_STROKES: MAX_STROKES, TILES: TILES, LIMIT: LIMIT, CORNER: CORNER, SLOPE: SLOPE, problem: problem, build: build, free: free,
    moverAt: moverAt, millAngle: millAngle, newBall: newBall, putt: putt, pull: pull, step: step, encode: encode, decode: decode, stars: stars, points: points, word: word };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
