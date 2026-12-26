/* Crumbs After Dark: the rules, no DOM. A mouse runs through a museum café at night, W x H tiles, after crumbs and slices of cake.
 * When all the slices of a room are eaten the way out opens. Guards see along the corridors while the lamps are on. In the
 * dark they only see what their torch shines on, and everything the mouse eats counts double, but the fuse does not last long.
 * Every room comes from the seed and its number, so a daily is the same night for everyone. */
(function (root) {
  'use strict';
  var W = 9, H = 11, STEP = 1 / 60, LIVES = 3, DARK = 7, CHARGE = 15, SHEET = 6.5, TORCH = 3, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  // speed: tiles a second in room 1; nose: follows the smell of cake, also in the dark
  var GUARDS = [{ id: 'dog', speed: 2.9 }, { id: 'wolf', speed: 3.25 }, { id: 'hound', speed: 2.6, nose: true }];
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function at(x, y) { return x + y * W; }
  function inside(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }

  // ---------- the room ----------
  // A thing on show stands on every other tile; some are joined to longer walls. No dead ends, everything can be reached.
  function wallsFrom(r, links) {
    var wall = [], x, y, i; for (i = 0; i < W * H; i++) wall.push(false);
    for (y = 1; y < H; y += 2) for (x = 1; x < W; x += 2) wall[at(x, y)] = true;
    for (var k = 0, done = 0; k < 90 && done < links; k++) {
      var side = r() < 0.5; x = side ? 2 : 1 + 2 * Math.floor(r() * 2); y = side ? 1 + 2 * Math.floor(r() * 5) : 2 + 2 * Math.floor(r() * 4);
      if (side && r() < 0.35) x = 4;
      if (wall[at(x, y)]) continue;
      wall[at(x, y)] = wall[at(W - 1 - x, y)] = true;
      if (fine(wall)) done++; else wall[at(x, y)] = wall[at(W - 1 - x, y)] = false;
    }
    return wall;
  }
  function ways(wall, x, y) { var n = []; for (var d = 0; d < 4; d++) if (inside(x + DX[d], y + DY[d]) && !wall[at(x + DX[d], y + DY[d])]) n.push(d); return n; }
  function fine(wall) {
    var open = 0, x, y; for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (!wall[at(x, y)]) { open++; if (ways(wall, x, y).length < 2) return false; }
    return field(wall, 0, 0).filter(function (v) { return v < 999; }).length === open;
  }
  // How far every tile is from one tile, walking.
  function field(wall, x, y) {
    var f = [], q = [[x, y]], i; for (i = 0; i < W * H; i++) f.push(999); f[at(x, y)] = 0;
    for (i = 0; i < q.length; i++) for (var d = 0; d < 4; d++) { var a = q[i][0] + DX[d], b = q[i][1] + DY[d]; if (!inside(a, b) || wall[at(a, b)] || f[at(a, b)] < 999) continue; f[at(a, b)] = f[at(q[i][0], q[i][1])] + 1; q.push([a, b]); }
    return f;
  }
  function crew(n) { return n === 1 ? [0] : n === 2 ? [0, 1] : n < 5 ? [0, 1, 2] : n < 9 ? [0, 1, 2, 1] : [0, 1, 2, 1, 2]; }

  function newGame(seed) { var g = { seed: seed, t: 0, room: 0, lives: LIVES, score: 0, fuse: 1, dark: false, ate: 0, inDark: 0, booed: 0, swept: 0, spotted: 0, events: [], over: false }; enter(g); return g; }
  function enter(g) {
    var n = ++g.room, r = rng((g.seed ^ Math.imul(n, 0x9E3779B1)) >>> 0), spots = [], i, c;
    g.r = r; g.wall = wallsFrom(r, 5 + Math.floor(r() * 4)); g.up = n % 2 === 1; g.food = []; g.cakes = 0; g.crumbs = 0; g.sheet = null; g.boo = 0; g.chain = 0; g.since = 0; g.exit = false; g.mode = 'ready'; g.pause = 1.1; g.trail = []; g.smell = null;
    g.door = { x: 4, y: g.up ? -1 : H }; g.start = { x: 4, y: g.up ? H - 1 : 0 };
    var far = field(g.wall, g.start.x, g.start.y), want = Math.min(8, 4 + Math.floor((n - 1) / 2));
    for (i = 0; i < W * H; i++) { g.food.push(g.wall[i] ? 0 : 1); if (!g.wall[i] && far[i] > 3) spots.push(i); }
    while (g.cakes < want && spots.length) {
      var best = -1, top = -1; for (i = 0; i < 7; i++) { c = spots[Math.floor(r() * spots.length)]; var near = 99; g.food.forEach(function (f, k) { if (f === 2) near = Math.min(near, Math.abs(k % W - c % W) + Math.abs(Math.floor(k / W) - Math.floor(c / W))); }); if (near > top) { top = near; best = c; } }
      g.food[best] = 2; g.cakes++; spots.splice(spots.indexOf(best), 1);
    }
    if (n > 1) { c = spots[Math.floor(r() * spots.length)]; g.food[c] = 3; }
    g.food[at(g.start.x, g.start.y)] = 0; g.crumbs = g.food.filter(function (f) { return f === 1; }).length; g.all = g.cakes;
    place(g); g.events.push({ type: 'room', n: n });
  }
  function place(g) {
    var y = g.up ? 0 : H - 1, spots = [[4, y], [0, y], [8, y], [0, 5], [8, 5]];
    g.mouse = { x: g.start.x, y: g.start.y, nx: g.start.x, ny: g.start.y, p: 0, dir: g.up ? 0 : 2, go: false }; g.want = -1;
    g.guards = crew(g.room).map(function (k, i) { var s = spots[i]; return { k: k, x: s[0], y: s[1], nx: s[0], ny: s[1], p: 0, dir: g.up ? 2 : 0, state: 'walk', goal: null, look: 0, wait: 0.4 + i * 0.7, faint: 0 }; });
    g.dark = false; g.boo = 0;
  }
  function worth(g) { return (4 + g.room) * (g.dark ? 2 : 1); }      // points for a crumb
  function pace(g) { return 4.5 + Math.min(0.5, g.room * 0.03); }

  // ---------- the mouse ----------
  function turn(g, d) { g.want = d; }
  function lights(g) {
    if (g.over || g.mode !== 'run') return false;
    if (g.dark) { g.dark = false; g.events.push({ type: 'light' }); return true; }
    if (g.fuse < 0.25) { g.events.push({ type: 'nofuse' }); return false; }
    g.dark = true; g.events.push({ type: 'dark' }); return true;
  }
  function open(g, x, y) { return (inside(x, y) && !g.wall[at(x, y)]) || (g.exit && x === g.door.x && y === g.door.y); }
  function run(g, dt) {
    var m = g.mouse, back = (m.dir + 2) % 4;
    if (m.go && g.want === back && m.p < 1) { var x = m.x, y = m.y; m.x = m.nx; m.y = m.ny; m.nx = x; m.ny = y; m.p = 1 - m.p; m.dir = back; g.want = -1; }
    m.p += m.go ? dt * pace(g) : 0;
    if (m.go && m.p < 1) return;
    if (m.go) { m.x = m.nx; m.y = m.ny; m.p -= 1; eat(g); if (g.mode !== 'run') return; }
    if (g.want >= 0 && open(g, m.x + DX[g.want], m.y + DY[g.want])) { m.dir = g.want; g.want = -1; m.go = true; }
    else if (!m.go || !open(g, m.x + DX[m.dir], m.y + DY[m.dir])) { m.go = false; m.p = 0; m.nx = m.x; m.ny = m.y; return; }
    m.nx = m.x + DX[m.dir]; m.ny = m.y + DY[m.dir];
  }
  function eat(g) {
    var m = g.mouse, k = at(m.x, m.y), f, pts; g.trail.push([m.x, m.y]); if (g.trail.length > 9) g.trail.shift();
    if (m.x === g.door.x && m.y === g.door.y) { leave(g); return; }
    f = g.food[k]; if (!f) return;
    g.food[k] = 0;
    if (f === 1) { pts = worth(g); g.crumbs--; g.events.push({ type: 'crumb', x: m.x, y: m.y, points: pts, dark: g.dark }); }
    if (f === 2) { g.cakes--; pts = worth(g) * 10; g.ate++; if (g.dark) g.inDark++; g.fuse = Math.min(1, g.fuse + 0.15); g.events.push({ type: 'cake', x: m.x, y: m.y, points: pts, dark: g.dark, left: g.cakes }); if (!g.cakes) { g.exit = true; g.events.push({ type: 'exit', x: g.door.x, y: g.door.y }); } }
    if (f === 3) { pts = worth(g) * 5; g.boo = SHEET; g.chain = 0; g.events.push({ type: 'sheet', x: m.x, y: m.y, points: pts }); g.guards.forEach(function (o) { o.goal = null; }); }
    g.score += pts;
    if (!g.crumbs && f === 1) { pts = (4 + g.room) * 45; g.score += pts; g.swept++; g.events.push({ type: 'swept', points: pts }); }
  }
  function leave(g) {
    var pts = (4 + g.room) * 15; g.score += pts; g.mode = 'out'; g.pause = 1; g.dark = false; g.boo = 0; g.events.push({ type: 'out', points: pts, n: g.room });
    if (g.room % 4 === 0 && g.lives < LIVES) { g.lives++; g.events.push({ type: 'life' }); }
  }

  // ---------- the guards ----------
  function clear(g, ax, ay, bx, by) {      // nothing in the way along a row or a column
    if (ax !== bx && ay !== by) return false;
    var dx = Math.sign(bx - ax), dy = Math.sign(by - ay); while (ax !== bx || ay !== by) { ax += dx; ay += dy; if (!inside(ax, ay) || g.wall[at(ax, ay)]) return false; } return true;
  }
  function sees(g, o) {
    var m = g.mouse, mx = m.p > 0.5 ? m.nx : m.x, my = m.p > 0.5 ? m.ny : m.y, dx = mx - o.x, dy = my - o.y, far = Math.abs(dx) + Math.abs(dy);
    if (!inside(mx, my) || !clear(g, o.x, o.y, mx, my)) return false;
    var ahead = dx * DX[o.dir] + dy * DY[o.dir];
    return g.dark ? far <= 1 || (ahead > 0 && far <= TORCH) : ahead >= 0 ? far <= 8 : far <= 2;
  }
  function speed(g, o) {
    var v = Math.min(4.7, GUARDS[o.k].speed + g.room * 0.11 + Math.max(0, g.since - 40) * 0.012); if (g.boo > 0) return v * 0.6;
    return o.state === 'chase' ? v * 1.08 : g.dark ? v * 0.62 : v * 0.8;
  }
  function think(g, o, i) {
    var m = g.mouse, seen = g.boo <= 0 && sees(g, o), f, d, best = -1, low = 1e9, ways4 = ways(g.wall, o.x, o.y), back = (o.dir + 2) % 4;
    if (seen) { if (o.state !== 'chase') { g.spotted++; g.events.push({ type: 'spot', i: i, x: o.x, y: o.y }); } o.state = 'chase'; o.goal = [Math.max(0, Math.min(W - 1, m.nx)), Math.max(0, Math.min(H - 1, m.ny))]; }
    else if (o.state === 'chase' && (!o.goal || (o.goal[0] === o.x && o.goal[1] === o.y))) { o.state = 'walk'; o.goal = null; o.wait = 0.9; o.look = 1; g.events.push({ type: 'lost', i: i, x: o.x, y: o.y }); return; }
    if (g.boo > 0) {      // runs from the ghost
      f = field(g.wall, m.x < 0 ? 0 : m.x, Math.max(0, Math.min(H - 1, m.y))); ways4.forEach(function (d) { var v = -f[at(o.x + DX[d], o.y + DY[d])] + (d === back ? 0.5 : 0) + g.r() * 0.6; if (v < low) { low = v; best = d; } }); o.state = 'walk'; o.goal = null; go(o, best); return;
    }
    if (o.state !== 'chase' && GUARDS[o.k].nose && g.trail.length > 4) o.goal = g.trail[Math.max(0, g.trail.length - 8)];
    if (!o.goal || (o.goal[0] === o.x && o.goal[1] === o.y)) {      // somewhere new to look, often near a slice of cake
      var cake = []; g.food.forEach(function (v, k) { if (v === 2) cake.push(k); }); var k = cake.length && g.r() < 0.55 ? cake[Math.floor(g.r() * cake.length)] : -1;
      while (k < 0 || g.wall[k]) k = Math.floor(g.r() * W * H); o.goal = [k % W, Math.floor(k / W)];
    }
    f = field(g.wall, o.goal[0], o.goal[1]);
    ways4.forEach(function (d) { var v = f[at(o.x + DX[d], o.y + DY[d])] + (d === back && o.state !== 'chase' ? 3 : 0); g.guards.forEach(function (q) { if (q !== o && q.nx === o.x + DX[d] && q.ny === o.y + DY[d]) v += 2.5; }); if (v < low) { low = v; best = d; } });
    go(o, best);
  }
  function go(o, d) { if (d < 0) return; o.dir = d; o.nx = o.x + DX[d]; o.ny = o.y + DY[d]; }
  function guards(g, dt) {
    g.guards.forEach(function (o, i) {
      if (o.faint > 0) { o.faint -= dt; return; }
      if (o.wait > 0) { o.wait -= dt; if (o.look && g.boo <= 0) { var turnTo = (o.dir + (o.wait > 0.45 ? 1 : 3)) % 4, was = o.dir; o.dir = turnTo; if (sees(g, o)) { o.wait = 0; } else o.dir = was; } if (o.wait > 0) return; o.look = 0; think(g, o, i); return; }
      if (o.nx === o.x && o.ny === o.y) { think(g, o, i); return; }
      o.p += dt * speed(g, o); if (o.p < 1) return;
      o.p -= 1; o.x = o.nx; o.y = o.ny; think(g, o, i); if (o.nx === o.x && o.ny === o.y) o.p = 0;
    });
  }
  function pos(o) { return { x: o.x + (o.nx - o.x) * o.p, y: o.y + (o.ny - o.y) * o.p }; }
  function meet(g) {
    var m = pos(g.mouse); if (g.mode !== 'run') return;
    for (var i = 0; i < g.guards.length; i++) {
      var o = g.guards[i], q = pos(o); if (o.faint > 0 || Math.abs(q.x - m.x) + Math.abs(q.y - m.y) > 0.62) continue;
      if (g.boo > 0) { g.chain++; g.booed++; var pts = (4 + g.room) * 10 * Math.pow(2, g.chain - 1); g.score += pts; o.faint = 4.5; o.state = 'walk'; o.goal = null; g.events.push({ type: 'boo', x: q.x, y: q.y, points: pts }); continue; }
      g.lives--; g.events.push({ type: 'caught', x: m.x, y: m.y }); g.dark = false; if (g.lives <= 0) { g.over = true; g.mode = 'over'; g.events.push({ type: 'over' }); } else { g.mode = 'caught'; g.pause = 1.3; } return;
    }
  }
  function step(g, dt) {
    if (g.over) return;
    g.t += dt;
    if (g.mode !== 'run') { g.pause -= dt; if (g.pause > 0) return; if (g.mode === 'out') enter(g); else if (g.mode === 'caught') { place(g); g.trail = []; g.fuse = Math.max(g.fuse, 0.6); g.mode = 'ready'; g.pause = 0.8; } else g.mode = 'run'; return; }
    g.since += dt; g.boo = Math.max(0, g.boo - dt);
    if (g.dark) { g.fuse -= dt / DARK; if (g.fuse <= 0) { g.fuse = 0; g.dark = false; g.events.push({ type: 'light', out: true }); } } else g.fuse = Math.min(1, g.fuse + dt / CHARGE);
    run(g, dt); if (g.mode === 'run') guards(g, dt); meet(g);
  }

  // ---------- a player for the balance and the tests ----------
  // care: how well it keeps away from the guards (0..1); night: uses the lamps; all: takes every crumb before it leaves
  function bot(g, r, care, night, all) {
    var m = g.mouse, d, best = -1, low = 1e9; if (g.mode !== 'run' || (m.go && m.p < 0.5) || g.saw === g.trail.length + g.t * 0 + m.nx * 100 + m.ny * 1e4) return;
    g.saw = g.trail.length + m.nx * 100 + m.ny * 1e4; var x = m.go ? m.nx : m.x, y = m.go ? m.ny : m.y; if (!inside(x, y)) return;
    var fear = [], hunted = false; g.guards.forEach(function (o) { if (o.faint > 0) return; if (o.state === 'chase') hunted = true; fear.push(field(g.wall, o.nx, o.ny)); });
    if (night && !g.dark && g.fuse > 0.6 && (hunted || g.cakes) && r() < 0.5) lights(g); if (g.dark && !night) lights(g);
    var goal = [], i; for (i = 0; i < W * H; i++) if (g.food[i] === 2 || (g.food[i] === 3) || ((all || !g.cakes) && all && g.food[i] === 1)) goal.push(i);
    var out = g.exit && !(all && g.crumbs), f = out ? field(g.wall, g.door.x, g.up ? 0 : H - 1) : null;
    if (!f) { f = []; for (i = 0; i < W * H; i++) f.push(999); goal.forEach(function (k) { var q = field(g.wall, k % W, Math.floor(k / W)); for (var j = 0; j < q.length; j++) f[j] = Math.min(f[j], q[j]); }); }
    if (out && x === g.door.x && y === (g.up ? 0 : H - 1)) { turn(g, g.up ? 0 : 2); return; }
    for (d = 0; d < 4; d++) { var a = x + DX[d], b = y + DY[d]; if (!inside(a, b) || g.wall[at(a, b)]) continue; var v = f[at(a, b)] + r() * 0.3; if (g.boo <= 0.8) fear.forEach(function (q) { var k = q[at(a, b)]; if (k < 4 && r() < care) v += (5 - k) * 9; }); if (v < low) { low = v; best = d; } }
    if (best >= 0) turn(g, best);
  }

  root.Rules = { W: W, H: H, STEP: STEP, LIVES: LIVES, DARK: DARK, TORCH: TORCH, SHEET: SHEET, GUARDS: GUARDS, DX: DX, DY: DY, at: at, inside: inside, rng: rng, fine: fine, field: field, ways: ways, newGame: newGame, enter: enter, step: step, turn: turn, lights: lights, sees: sees, pos: pos, worth: worth, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Rules;
})(typeof window !== 'undefined' ? window : globalThis);
