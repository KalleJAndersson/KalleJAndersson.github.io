/* Bubble & Squeak: the rules, no page. A bubble shooter where a pop also splashes: every bubble that touches the
 * popped ones turns to the next colour on the wheel (0 > 1 > 2 > 3 > 4 > 0), and if that makes three alike they pop too.
 * Measures are in bubble radii: the field is 18 wide, row r lies at y = 1 + r * ROW, the ceiling at y = 0. */
(function (root) {
  'use strict';
  var COLS = 9, WIDTH = 18, ROW = Math.sqrt(3), ROWS = 13, COLORS = 5, SHOOT = { x: 9, y: 1 + ROWS * ROW + 3.4 }, SPEED = 62, CHEESE = 6;

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // How the round gets harder with the number of rows that have come: shots between rows, and soot bubbles.
  function pace(n) { return n < 5 ? 6 : n < 12 ? 5 : n < 22 ? 4 : n < 36 ? 3 : n < 56 ? 2 : 1; }
  function soot(n) { return n < 8 ? 0 : Math.min(0.2, 0.05 + (n - 8) * 0.005); }

  function newGame(seed) {
    var g = { rnd: rng(seed), rows: [], odd: 0, came: 0, shots: 0, until: pace(0), score: 0, mice: 0, meter: 0, cheese: 1, chain: 0, best: 0, most: 0, popped: 0, id: 0, phase: 'ready', wait: 0, fly: null, events: [], over: false, now: 0, next: 0, clears: 0 };
    for (var i = 0; i < 6; i++) row(g);
    g.came = 0; g.events = []; g.now = color(g); g.next = color(g); return g;
  }
  function width(g, r) { return COLS - ((r + g.odd) % 2); }        // every other row is one shorter, half a step in
  function place(g, r, c) { return { x: 1 + 2 * c + ((r + g.odd) % 2), y: 1 + r * ROW }; }
  function get(g, r, c) { return g.rows[r] && g.rows[r][c] || null; }
  function row(g) {
    var n = COLS, line = [], c, b; g.odd = g.odd ? 0 : 1; n = COLS - g.odd;
    for (c = 0; c < n; c++) {
      b = { id: ++g.id, c: Math.floor(g.rnd() * COLORS), mouse: false, soot: false };
      if (c && g.rnd() < 0.42 && !line[c - 1].soot) b.c = line[c - 1].c;
      if (g.rnd() < soot(g.came)) b.soot = true; else if (g.rnd() < 0.13) b.mouse = true;
      line.push(b);
    }
    g.rows.unshift(line); g.came++;
  }
  function around(g, r, c) {
    var s = (r + g.odd) % 2 ? 0 : -1;
    return [[r, c - 1], [r, c + 1], [r - 1, c + s], [r - 1, c + s + 1], [r + 1, c + s], [r + 1, c + s + 1]].filter(function (p) { return p[0] >= 0 && p[1] >= 0 && p[1] < width(g, p[0]); });
  }
  function each(g, f) { g.rows.forEach(function (l, r) { for (var c = 0; c < l.length; c++) if (l[c]) f(l[c], r, c); }); }
  function count(g) { var n = 0; each(g, function () { n++; }); return n; }
  function depth(g) { for (var r = g.rows.length - 1; r >= 0; r--) if (g.rows[r].some(Boolean)) return r + 1; return 0; }
  function color(g) { var have = []; each(g, function (b) { if (!b.soot && have.indexOf(b.c) < 0) have.push(b.c); }); return have.length ? have[Math.floor(g.rnd() * have.length)] : Math.floor(g.rnd() * COLORS); }
  // All bubbles of one colour that hang together with r, c.
  function group(g, r, c) {
    var b = get(g, r, c), out = [], seen = {}, todo = [[r, c]]; if (!b || b.soot) return out;
    while (todo.length) { var p = todo.pop(), k = p[0] * 20 + p[1], q = get(g, p[0], p[1]); if (seen[k] || !q || q.soot || q.c !== b.c) continue; seen[k] = 1; out.push(p); todo = todo.concat(around(g, p[0], p[1])); }
    return out;
  }
  // The way a bubble flies: points where it turns, and the empty place where it stops.
  function path(g, angle) {
    var x = SHOOT.x, y = SHOOT.y, dx = Math.cos(angle), dy = Math.sin(angle), pts = [{ x: x, y: y }], step = 0.12, hit = false, n = 0, r, c, p, low = 1 + g.rows.length * ROW + 2;
    while (!hit && n++ < 1500) {
      x += dx * step; y += dy * step;
      if (x < 1) { x = 2 - x; dx = -dx; pts.push({ x: 1, y: y }); } else if (x > WIDTH - 1) { x = 2 * (WIDTH - 1) - x; dx = -dx; pts.push({ x: WIDTH - 1, y: y }); }
      if (y <= 1) { y = 1; hit = true; }
      if (y < low) { var mid = Math.round((y - 1) / ROW); for (r = mid - 1; r <= mid + 1 && !hit; r++) for (c = 0; g.rows[r] && c < g.rows[r].length; c++) if (g.rows[r][c]) { p = place(g, r, c); if ((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < 2.9) { hit = true; break; } } }
    }
    var best = null, near = 1e9, R = Math.round((y - 1) / ROW);
    for (r = Math.max(0, R - 1); r <= R + 1; r++) for (c = 0; c < width(g, r); c++) if (!get(g, r, c)) { p = place(g, r, c); var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < near && (r === 0 || around(g, r, c).some(function (q) { return get(g, q[0], q[1]); }))) { near = d; best = { r: r, c: c }; } }
    pts.push(best ? place(g, best.r, best.c) : { x: x, y: y });
    return { pts: pts, cell: best };
  }
  // What a shot would do, for the marks shown while aiming.
  function preview(g, angle) {
    var way = path(g, angle), cell = way.cell; way.pop = []; way.turn = []; if (!cell) return way;
    if (g.now === 'cheese') { way.pop = blast(g, cell.r, cell.c); return way; }
    var rows = g.rows.length; set(g, cell.r, cell.c, { c: g.now }); var l = group(g, cell.r, cell.c); if (l.length >= 3) { way.pop = l; way.turn = edge(g, l).filter(function (p) { return !get(g, p[0], p[1]).soot; }); } set(g, cell.r, cell.c, null); g.rows.length = rows;
    return way;
  }
  function set(g, r, c, b) { while (g.rows.length <= r) g.rows.push(new Array(width(g, g.rows.length)).fill(null)); g.rows[r][c] = b; }
  function edge(g, list) { var seen = {}, out = []; list.forEach(function (p) { seen[p[0] * 20 + p[1]] = 1; }); list.forEach(function (p) { around(g, p[0], p[1]).forEach(function (q) { var k = q[0] * 20 + q[1]; if (!seen[k] && get(g, q[0], q[1])) { seen[k] = 1; out.push(q); } }); }); return out; }
  function blast(g, r, c) { var m = place(g, r, c), out = []; each(g, function (b, y, x) { var p = place(g, y, x); if ((p.x - m.x) * (p.x - m.x) + (p.y - m.y) * (p.y - m.y) < 27) out.push([y, x]); }); return out; }

  function shoot(g, angle) {
    if (g.phase !== 'ready' || g.over) return false;
    angle = Math.max(-Math.PI + 0.14, Math.min(-0.14, angle)); var way = path(g, angle); if (!way.cell) return false;
    var len = 0, i; for (i = 1; i < way.pts.length; i++) len += Math.hypot(way.pts[i].x - way.pts[i - 1].x, way.pts[i].y - way.pts[i - 1].y);
    g.fly = { c: g.now, way: way, len: len, at: 0, id: ++g.id }; g.phase = 'fly'; g.chain = 0; g.shots++; g.now = g.next; g.next = color(g); g.events.push({ type: 'shoot' }); return true;
  }
  function swap(g) { if (g.phase !== 'ready' || g.now === 'cheese') return false; var a = g.now; g.now = g.next; g.next = a; return true; }
  // Loads the cheese bubble, or puts it back.
  function cheese(g) { if (g.phase !== 'ready') return false; if (g.now === 'cheese') { g.now = g.kept; g.cheese++; return true; } if (!g.cheese) return false; g.kept = g.now; g.now = 'cheese'; g.cheese--; return true; }
  function where(f) { var left = f.at, p = f.way.pts, i; for (i = 1; i < p.length; i++) { var d = Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); if (left <= d || i === p.length - 1) { var k = d ? Math.min(1, left / d) : 1; return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * k, y: p[i - 1].y + (p[i].y - p[i - 1].y) * k }; } left -= d; } return p[0]; }

  function free(g, b) { if (!b.mouse) return; g.mice++; g.meter++; if (g.meter >= CHEESE) { g.meter = 0; g.cheese++; g.events.push({ type: 'cheese' }); } }
  // Pops a list of places, splashes the ones around, lets go of what hangs loose. What the splash made alike pops next.
  function pop(g, list, splash) {
    g.chain++; g.best = Math.max(g.best, g.chain); g.most = Math.max(g.most, list.length);
    var turned = splash ? edge(g, list).filter(function (p) { return !get(g, p[0], p[1]).soot; }) : [], pts = 0, sum = { x: 0, y: 0 }, out = [];
    list.forEach(function (p) { var b = get(g, p[0], p[1]), q = place(g, p[0], p[1]); sum.x += q.x; sum.y += q.y; pts += 10 + (b.mouse ? 40 : 0); out.push({ b: b, x: q.x, y: q.y }); free(g, b); g.rows[p[0]][p[1]] = null; });
    pts = (pts + Math.max(0, list.length - 3) * list.length * 4) * g.chain; g.score += pts; g.popped += list.length;
    g.events.push({ type: 'pop', list: out, points: pts, chain: g.chain, x: sum.x / list.length, y: sum.y / list.length });
    var loose = drop(g), fresh = [];
    turned.forEach(function (p) { var b = get(g, p[0], p[1]); if (b) { b.c = (b.c + 1) % COLORS; fresh.push(p); g.events.push({ type: 'turn', b: b }); } });
    g.fresh = fresh; return loose;
  }
  function drop(g) {
    var held = {}, todo = [], out = [], pts = 0; if (g.rows[0]) g.rows[0].forEach(function (b, c) { if (b) todo.push([0, c]); });
    while (todo.length) { var p = todo.pop(), k = p[0] * 20 + p[1]; if (held[k] || !get(g, p[0], p[1])) continue; held[k] = 1; todo = todo.concat(around(g, p[0], p[1])); }
    each(g, function (b, r, c) { if (!held[r * 20 + c]) { var q = place(g, r, c); out.push({ b: b, x: q.x, y: q.y }); pts += 20 + (b.mouse ? 40 : 0); g.rows[r][c] = null; free(g, b); } });
    if (out.length) { pts += 5 * out.length * (out.length - 1); pts *= Math.max(1, g.chain); g.score += pts; g.popped += out.length; g.events.push({ type: 'drop', list: out, points: pts }); }
    return out;
  }
  function again(g) { var seen = {}, all = []; (g.fresh || []).forEach(function (p) { if (seen[p[0] * 20 + p[1]]) return; var l = group(g, p[0], p[1]); l.forEach(function (q) { seen[q[0] * 20 + q[1]] = 1; }); if (l.length >= 3) all = all.concat(l); }); g.fresh = null; return all; }
  function land(g) {
    var f = g.fly, cell = f.way.cell; g.fly = null;
    if (f.c === 'cheese') { var l = blast(g, cell.r, cell.c), p = place(g, cell.r, cell.c); g.events.push({ type: 'boom', x: p.x, y: p.y }); if (l.length) pop(g, l, true); g.phase = 'pop'; g.wait = 0.42; return; }
    set(g, cell.r, cell.c, { id: f.id, c: f.c, mouse: false, soot: false }); var same = group(g, cell.r, cell.c); g.events.push({ type: 'land', r: cell.r, c: cell.c, id: f.id });
    if (same.length >= 3) { pop(g, same, true); g.phase = 'pop'; g.wait = 0.4; } else done(g);
  }
  function done(g) {
    g.until--; var came = 0;
    if (!count(g)) { g.score += 2000; g.clears++; g.events.push({ type: 'clear' }); }
    if (g.until <= 0) { row(g); came++; g.until = pace(g.came); }
    while (depth(g) < 4) { row(g); came++; }                       // never an empty ceiling
    if (came) g.events.push({ type: 'row', n: came });
    if (depth(g) > ROWS) { g.over = true; g.phase = 'over'; g.events.push({ type: 'over' }); return; }
    g.phase = 'row'; g.wait = came ? 0.25 : 0.06;
    var have = {}; each(g, function (b) { if (!b.soot) have[b.c] = 1; }); if (g.now !== 'cheese' && !have[g.now]) g.now = color(g); if (!have[g.next]) g.next = color(g);      // no colour that is gone
  }
  function step(g, dt) {
    if (g.over || g.phase === 'ready') return;
    if (g.phase === 'fly') { g.fly.at += SPEED * dt; if (g.fly.at >= g.fly.len) land(g); return; }
    g.wait -= dt; if (g.wait > 0) return;
    if (g.phase === 'pop') { var l = again(g); if (l.length) { pop(g, l, true); g.wait = 0.4; } else done(g); } else g.phase = 'ready';
  }

  // A player for the title and for testing the balance. sharp 0 to 1: how often the best of the shots seen is taken; sees: how many shots are looked at.
  function aim(g, rnd, sees, sharp) {
    var best = null, top = -1e9;
    for (var i = 0; i < sees; i++) {
      var a = -Math.PI + 0.2 + rnd() * (Math.PI - 0.4), w = preview(g, a); if (!w.cell) continue;
      var v = w.pop.length >= 3 ? 30 + w.pop.length * 8 + w.turn.length : 0, near = 0; if (!w.pop.length) { around(g, w.cell.r, w.cell.c).forEach(function (p) { var b = get(g, p[0], p[1]); if (b && !b.soot && b.c === g.now) near++; }); v += near * 9 - w.cell.r * 2.2; }
      v += rnd() * (1 - sharp) * 60; if (v > top) { top = v; best = a; }
    }
    return best === null ? -Math.PI / 2 : best;
  }

  var api = { COLS: COLS, WIDTH: WIDTH, ROW: ROW, ROWS: ROWS, COLORS: COLORS, SHOOT: SHOOT, CHEESE: CHEESE, rng: rng, pace: pace, newGame: newGame, width: width, place: place, get: get, set: set, each: each, count: count, depth: depth, around: around, group: group, path: path, preview: preview, shoot: shoot, swap: swap, cheese: cheese, where: where, step: step, aim: aim };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
