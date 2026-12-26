/* Conga-tulations: the rules, no DOM. A conga line walks over a dance floor of W x H tiles and grows with every guest.
 * Points only count once the line has danced out to a taxi; every guest is worth more than the one in front.
 * Everything random comes from the seed, so a daily is the same party for everyone. */
(function (root) {
  'use strict';
  var W = 11, H = 13, STEP = 1 / 60, HEARTS = 3, GRACE = 0.24, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], KINDS = 6, FLOOR = 4, REFUND = 15, STAR = 11;
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function same(a, b) { return a.x === b.x && a.y === b.y; }
  function inside(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }

  function newGame(seed) {
    var g = { r: rng(seed), t: 0, hearts: HEARTS, score: 0, cabs: 0, longest: 0, star: 0, best: 0, trio: 0, line: [{ x: 5, y: 9, px: 5, py: 10 }], dir: 0, queue: [], p: 1, beat: 0, wait: 0, stuck: 0, coming: [],
      guests: [], tables: [], waiters: [], taxi: null, mode: 'dance', since: 0, picked: 0, events: [], over: false };
    while (g.guests.length < FLOOR) guest(g);
    return g;
  }
  function pace(g) { return Math.max(0.118, 0.21 - 0.009 * g.cabs); }      // seconds per tile
  function need(g) { return Math.min(14, 4 + g.cabs); }                    // guests before the next taxi comes
  function count(g) { return g.line.length - 1 + g.coming.length; }

  // What guest number i (1 = first behind the leader) is worth: further back more, double beside a friend of the same kind, a star three times.
  function worth(line, i) { return 10 * i * (i > 1 && line[i].kind === line[i - 1].kind ? 2 : 1) * (line[i].star ? 3 : 1); }
  function pot(g) { var l = g.line.concat(g.coming), n = 0; for (var i = 1; i < l.length; i++) n += worth(l, i); return n; }

  function solid(g, x, y) { return !inside(x, y) || g.tables.some(function (t) { return t.x === x && t.y === y; }); }
  function onLine(g, x, y, skipTail) { for (var i = 0, n = g.line.length - (skipTail ? 1 : 0); i < n; i++) if (g.line[i].x === x && g.line[i].y === y) return true; return false; }
  function door(g, x, y) { return !!g.taxi && x === g.taxi.x && y === g.taxi.y; }
  function blocked(g, x, y) { return !door(g, x, y) && (solid(g, x, y) || onLine(g, x, y, !g.coming.length) || g.waiters.some(function (w) { return w.x === x && w.y === y; })); }

  function free(g, far) {
    for (var k = 0; k < 300; k++) {
      var c = { x: Math.floor(g.r() * W), y: Math.floor(g.r() * H) }, h = g.line[0];
      if (solid(g, c.x, c.y) || onLine(g, c.x, c.y) || Math.abs(c.x - h.x) + Math.abs(c.y - h.y) < (k < 200 ? far : 1)) continue;
      if (g.guests.some(function (o) { return same(o, c); }) || g.waiters.some(function (w) { return w.y === c.y && (k < 200 || w.x === c.x); })) continue;
      return c;
    }
    return null;
  }
  function guest(g) {
    var c = free(g, 3); if (!c) return false;
    var kinds = Math.min(KINDS, 3 + Math.floor(g.cabs / 2));
    c.kind = Math.floor(g.r() * kinds); c.t = 0; c.star = g.picked > 4 && g.picked % 6 === 5 && !g.guests.some(function (o) { return o.star; }); c.twin = !c.star && g.cabs > 0 && g.r() < 0.16;
    g.guests.push(c); return true;
  }
  // Tables stand at least two tiles from the walls and from each other, so there is always a way round.
  function table(g) {
    for (var k = 0; k < 200; k++) {
      var c = { x: 2 + Math.floor(g.r() * (W - 4)), y: 2 + Math.floor(g.r() * (H - 4)), t: 0 }, h = g.line[0];
      if (g.tables.some(function (t) { return Math.max(Math.abs(t.x - c.x), Math.abs(t.y - c.y)) < 2; }) || Math.abs(c.x - h.x) + Math.abs(c.y - h.y) < 4 || onLine(g, c.x, c.y)) continue;
      if (g.guests.some(function (o) { return same(o, c); }) || g.waiters.some(function (w) { return w.y === c.y; })) continue;
      g.tables.push(c); g.events.push({ type: 'table', x: c.x, y: c.y }); return;
    }
  }
  function waiter(g) {
    for (var k = 0; k < 100; k++) {
      var y = 1 + Math.floor(g.r() * (H - 2)), x = g.r() < 0.5 ? 0 : W - 1;
      if (Math.abs(y - g.line[0].y) < 3 || onLine(g, x, y) || g.waiters.some(function (w) { return Math.abs(w.y - y) < 3; }) || g.tables.some(function (t) { return t.y === y; }) || g.guests.some(function (o) { return o.y === y; })) continue;
      g.waiters.push({ x: x, y: y, px: x, py: y, dir: x ? -1 : 1, p: 1 }); g.events.push({ type: 'waiter', x: x, y: y }); return;
    }
  }
  function taxi(g) {
    var h = g.line[0], last = g.taxi, x, up, k = 0;
    do { x = 1 + Math.floor(g.r() * (W - 2)); up = last ? last.y > 0 : g.r() < 0.5; k++; } while (k < 60 && ((Math.abs(x - h.x) < 3 && Math.abs((up ? 0 : H - 1) - h.y) < 4) || g.waiters.some(function (w) { return w.y === (up ? 0 : H - 1); })));
    g.taxi = { x: x, y: up ? -1 : H, t: 0 }; g.events.push({ type: 'taxi', x: x, y: g.taxi.y, moved: !!last });
  }

  // ---------- steering ----------
  function turn(g, d) {
    var last = g.queue.length ? g.queue[g.queue.length - 1] : g.dir;
    if (g.over || d === last) return;
    if ((d + 2) % 4 === last && (g.line.length > 1 || g.queue.length)) return;      // a line can not turn on the spot
    if (g.queue.length > 1) g.queue.pop();
    g.queue.push(d);
  }
  // A turn that is not possible yet stays in mind until it is, as long as the way ahead is free: turning a bit early is fine.
  function pick(g) {
    var h = g.line[0], ahead = blocked(g, h.x + DX[g.dir], h.y + DY[g.dir]);
    while (g.queue.length) {
      var d = g.queue[0];
      if (d === g.dir || (g.line.length > 1 && (d + 2) % 4 === g.dir)) { g.queue.shift(); continue; }
      if (!blocked(g, h.x + DX[d], h.y + DY[d])) { g.queue.shift(); g.dir = d; return true; }
      if (g.queue.length > 1) { g.queue.shift(); continue; }
      break;
    }
    return !ahead;
  }

  function advance(g) {
    var h = g.line[0], x, y, i, tail;
    if (!pick(g)) return false;
    x = h.x + DX[g.dir]; y = h.y + DY[g.dir];
    if (door(g, x, y)) { board(g); return true; }
    tail = g.line[g.line.length - 1]; var tx = tail.x, ty = tail.y;
    for (i = g.line.length - 1; i > 0; i--) { g.line[i].px = g.line[i].x; g.line[i].py = g.line[i].y; g.line[i].x = g.line[i - 1].x; g.line[i].y = g.line[i - 1].y; }
    h.px = h.x; h.py = h.y; h.x = x; h.y = y; g.beat++;
    if (g.coming.length) {
      var o = g.coming.shift(), l = g.line; o.x = o.px = tx; o.y = o.py = ty; o.t = 0; l.push(o);
      var n = l.length - 1, run = 1; while (n - run > 0 && l[n - run].kind === o.kind) run++;
      if (run === 3) g.trio++;
      g.events.push({ type: 'join', x: tx, y: ty, fx: o.fx, fy: o.fy, n: n, run: run, points: worth(l, n), star: o.star, kind: o.kind }); g.longest = Math.max(g.longest, n);
    }
    for (i = 0; i < g.guests.length; i++) if (g.guests[i].x === x && g.guests[i].y === y) {
      var q = g.guests.splice(i, 1)[0]; g.picked++;
      g.coming.push({ kind: q.kind, star: q.star, fx: x, fy: y }); if (q.twin) g.coming.push({ kind: q.kind, star: false, fx: x, fy: y }); if (q.star) g.star++;
      g.events.push({ type: 'pick', x: x, y: y, kind: q.kind, star: q.star, twin: q.twin }); guest(g); break;
    }
    if (!g.taxi && count(g) >= need(g)) taxi(g);
    return true;
  }
  function board(g) { g.mode = 'ride'; g.since = 0; g.rode = 0; g.gain = 0; g.queue = []; g.line = g.line.concat(g.coming.map(function (o) { var t = g.line[g.line.length - 1]; o.x = o.px = t.x; o.y = o.py = t.y; return o; })); g.coming = []; g.full = g.line.map(function (o) { return { kind: o.kind, star: o.star }; }); g.events.push({ type: 'board', n: g.line.length - 1 }); }
  // The line runs out through the door, one guest after the other.
  function ride(g, dt) {
    var gap = Math.max(0.045, 0.11 - g.full.length * 0.002);
    g.since += dt; g.p = Math.min(1, g.since / gap);
    if (g.line.length > 1) {
      if (g.since < gap) return;
      g.since = 0; g.p = 0;
      for (var i = g.line.length - 1; i > 0; i--) { g.line[i].px = g.line[i].x; g.line[i].py = g.line[i].y; g.line[i].x = g.line[i - 1].x; g.line[i].y = g.line[i - 1].y; }
      g.rode++; var pts = worth(g.full, g.rode); g.gain += pts; g.score += pts;
      g.line.splice(1, 1); g.line[0].x = g.taxi.x; g.line[0].y = g.taxi.y; g.events.push({ type: 'seat', n: g.rode, points: pts, star: g.full[g.rode].star, x: g.taxi.x, y: g.taxi.y });
    } else if (g.since > 0.75) {
      var up = g.taxi.y < 0, n = g.rode; g.cabs++; g.best = Math.max(g.best, g.gain);
      if (n >= REFUND && g.hearts < HEARTS) { g.hearts++; g.events.push({ type: 'heart' }); }
      g.events.push({ type: 'leave', x: g.taxi.x, y: g.taxi.y, points: g.gain, n: n });
      g.line = [{ x: g.taxi.x, y: up ? 0 : H - 1, px: g.taxi.x, py: g.taxi.y }]; g.dir = up ? 2 : 0; g.taxi = null; g.mode = 'dance'; g.p = 0; g.wait = 0; g.queue = [];
      if (g.tables.length > 5) g.tables.shift(); table(g);
      if (g.waiters.length < (g.cabs > 8 ? 3 : g.cabs > 4 ? 2 : g.cabs > 1 ? 1 : 0)) waiter(g);
      g.guests = g.guests.filter(function (o) { return !same(o, g.line[0]); }); while (g.guests.length < FLOOR && guest(g)) { /* until enough are waiting */ }
    }
  }
  function crash(g) {
    var h = g.line[0]; g.hearts--;
    g.events.push({ type: 'crash', x: h.x + DX[g.dir] * 0.5, y: h.y + DY[g.dir] * 0.5, lost: pot(g), line: g.line.slice(1).map(function (o) { return { x: o.x, y: o.y, kind: o.kind }; }) });
    if (g.hearts <= 0) { g.over = true; g.events.push({ type: 'over' }); return; }
    g.mode = 'dizzy'; g.since = 0; g.coming = []; g.line = [{ x: h.x, y: h.y, px: h.x, py: h.y }]; g.queue = []; g.taxi = null;
  }
  function up(g) {      // on the feet again, facing the longest free way
    var h = g.line[0], best = -1;
    [0, 1, 2, 3].forEach(function (d) { var n = 0; while (n < 9 && !blocked(g, h.x + DX[d] * (n + 1), h.y + DY[d] * (n + 1))) n++; if (n > best) { best = n; g.dir = d; } });
    g.mode = 'dance'; g.p = 1; g.wait = 0;
  }
  function walkers(g, dt) {
    g.waiters.forEach(function (w) {
      w.p = Math.min(1, w.p + dt / 0.46); if (w.p < 1) return;
      var x = w.x + w.dir, wall = solid(g, x, w.y) || onLine(g, x, w.y) || g.guests.some(function (o) { return o.x === x && o.y === w.y; });
      w.px = w.x; if (wall) w.dir = -w.dir; else w.x = x;
      w.p = 0;
    });
  }
  function step(g, dt) {
    if (g.over) return;
    g.t += dt; g.tables.forEach(function (t) { t.t += dt; }); if (g.taxi) g.taxi.t += dt; g.line.forEach(function (o) { if (o.t !== undefined) o.t += dt; });
    if (g.mode === 'ride') { ride(g, dt); return; }
    walkers(g, dt);
    for (var i = g.guests.length - 1; i >= 0; i--) { var o = g.guests[i]; o.t += dt; if (o.star && o.t > STAR) { g.guests.splice(i, 1); g.picked++; g.events.push({ type: 'gone', x: o.x, y: o.y }); guest(g); } }
    if (g.mode === 'dizzy') { g.since += dt; if (g.since > 1.1) up(g); return; }
    // A taxi that nobody comes to drives round to the other door, but never right in front of the line.
    if (g.taxi && g.taxi.t > 16 && Math.abs(g.line[0].x - g.taxi.x) + Math.abs(g.line[0].y - g.taxi.y) > 5) taxi(g);
    if (g.wait > 0) {      // something is in the way: a moment to turn before it hurts
      if (advance(g)) { g.wait = 0; g.p = 0; return; }
      g.wait -= dt; if (g.wait <= 0) { g.wait = 0; crash(g); }
      return;
    }
    g.p += dt / pace(g);
    if (g.p >= 1) { var left = g.p - 1; if (advance(g)) g.p = g.mode === 'ride' ? 1 : left; else { g.p = 1; g.wait = GRACE; } }
  }

  // ---------- a player for the title and the balance ----------
  function reach(g, x, y) {      // how many tiles can be reached from here
    var seen = {}, q = [[x, y]], n = 0; seen[x + y * W] = 1;
    while (q.length && n < 90) { var c = q.pop(); n++; for (var d = 0; d < 4; d++) { var a = c[0] + DX[d], b = c[1] + DY[d]; if (!inside(a, b) || seen[a + b * W] || blocked(g, a, b)) continue; seen[a + b * W] = 1; q.push([a, b]); } }
    return n;
  }
  function route(g, goal) {      // first direction of the shortest way to a tile for which goal(x, y) holds
    var h = g.line[0], seen = {}, q = [], i, d; seen[h.x + h.y * 99] = 1;
    for (d = 0; d < 4; d++) { var x = h.x + DX[d], y = h.y + DY[d]; if ((g.line.length > 1 && (d + 2) % 4 === g.dir) || blocked(g, x, y)) continue; seen[x + y * 99] = 1; q.push([x, y, d]); }
    for (i = 0; i < q.length; i++) { var c = q[i]; if (goal(c[0], c[1])) return c[2]; if (!inside(c[0], c[1])) continue; for (d = 0; d < 4; d++) { var a = c[0] + DX[d], b = c[1] + DY[d]; if (seen[a + b * 99] || blocked(g, a, b)) continue; seen[a + b * 99] = 1; q.push([a, b, c[2]]); } }
    return -1;
  }
  // sharp: how often it looks up in time (0..1); stop: guests before it looks for the taxi.
  function bot(g, sharp, r, stop) {
    if (g.mode !== 'dance' || g.queue.length || g.saw === g.beat) return;
    if (r() > 0.25 + sharp * 0.75) { g.saw = g.beat; return; }
    g.saw = g.beat;
    var home = g.taxi && count(g) >= stop, tail = g.line[g.line.length - 1].kind, d = -1;
    if (home) d = route(g, function (x, y) { return door(g, x, y); });
    if (d < 0 && sharp > 0.8) d = route(g, function (x, y) { return g.guests.some(function (o) { return o.x === x && o.y === y && (o.star || o.kind === tail); }); });
    if (d < 0) d = route(g, function (x, y) { return g.guests.some(function (o) { return o.x === x && o.y === y; }); });
    var h = g.line[0], room = function (k) { return blocked(g, h.x + DX[k], h.y + DY[k]) ? 0 : door(g, h.x + DX[k], h.y + DY[k]) ? home ? 99 : 0 : reach(g, h.x + DX[k], h.y + DY[k]); };
    if (d < 0 || (sharp > 0.5 && room(d) < Math.min(90, g.line.length + 6))) { var best = -1; [0, 1, 2, 3].forEach(function (k) { if (g.line.length > 1 && (k + 2) % 4 === g.dir) return; var n = room(k); if (n > best) { best = n; d = k; } }); }
    if (d >= 0 && d !== g.dir) turn(g, d);
  }

  root.Rules = { W: W, H: H, STEP: STEP, HEARTS: HEARTS, KINDS: KINDS, REFUND: REFUND, STAR: STAR, DX: DX, DY: DY, rng: rng, newGame: newGame, step: step, turn: turn, pace: pace, need: need, count: count, worth: worth, pot: pot, blocked: blocked, taxi: taxi, table: table, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Rules;
})(typeof window !== 'undefined' ? window : globalThis);
