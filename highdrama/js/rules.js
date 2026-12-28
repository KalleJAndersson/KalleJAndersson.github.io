/* High Drama: the rules, without any page. The stage is 9 wide. A frog with a cup of tea climbs the scenery towards an
 * opera singer who throws furniture. What the frog catches becomes the next step up; painted waves rise from below.
 *
 *   var g = Rules.newGame(seed);  Rules.step(g, Rules.STEP);  g.events tells what happened
 *   g.to = x        walk there (null: stand still)          Rules.put(g, column)   puts down what the frog holds
 * Heights: y goes up, the stage floor is 0, one crate is 1 high. The frog hops up at most 2 by itself. */
(function (root) {
  'use strict';
  var W = 9, STEP = 1 / 120, WALK = 5.2, HOP = 2, REACH = 2, ACT = 24, FALL = 9;
  // What she throws: width, height
  var THINGS = {
    trunk: { w: 1, h: 1 }, sofa: { w: 2, h: 1 }, ladder: { w: 1, h: 3 }, drum: { w: 1, h: 1, up: 5 }, piano: { w: 2, h: 2, heavy: true },
    cactus: { w: 1, bad: true }, anvil: { w: 1, bad: true }, lamp: { w: 3, bad: true }
  };
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function newGame(seed) {
    var g = { seed: seed, t: 0, x: 4.5, y: 0, face: 1, to: null, hop: null, hold: null, hearts: 3, safe: 0, stun: 0, over: false, score: 0, high: 0, chain: 0, best: 1, caught: 0, roses: 0, teas: 0, act: 0, tea: 0,
      sea: -5, ledges: [{ y: 0, a: 0, b: 8, act: 0 }], blocks: [], air: [], notes: [], flowers: [], next: 1.6, aria: 26, thrown: 0, lx: 4.5, goal: 4.5, events: [], build: rng(seed), toss: rng(seed ^ 0x5bd1e995) };
    more(g); return g;
  }
  function tell(g, type, o) { o = o || {}; o.type = type; if (o.x === undefined) { o.x = g.x; o.y = g.y; } g.events.push(o); }
  function level(g) { return Math.min(1, g.high / 170); }        // how hard: 0 at the start, 1 high up
  function applause(g) { return Math.min(5, 1 + Math.floor(g.chain / 4)); }

  // The scenery above, far enough ahead. Every 24 metres a golden balcony goes all the way across.
  function more(g) {
    var r = g.build;
    while (g.ledges[g.ledges.length - 1].y < g.high + 34) {
      var last = g.ledges[g.ledges.length - 1], hard = Math.min(1, last.y / 150), dy = r() < 0.35 - hard * 0.25 ? 3 : r() < 0.72 - hard * 0.3 ? 4 : 5, act = Math.floor(last.y / ACT) + 1, left = act * ACT - last.y, y = last.y + Math.min(dy, left - 3);      // never more than 5 between two
      if (left <= 5) { g.ledges.push({ y: act * ACT, a: 0, b: 8, act: act }); continue; }
      var w = Math.round(6 - hard * 2.4 + r() * 1.6 - 0.8), from = Math.max(0, last.a - w + 2), to = Math.min(W - w, last.b - 1), a = Math.round(from + r() * (to - from));
      g.ledges.push({ y: y, a: a, b: a + w - 1, act: 0 });
      if (r() < 0.5) g.flowers.push({ x: a + Math.floor(r() * w) + 0.5, y: y });
    }
  }
  // Does something stand in this place already?
  function filled(g, col, y) { return g.blocks.some(function (b) { return col >= b.x && col < b.x + b.w && y > b.y - 0.01 && y < b.y + b.h - 0.01; }); }
  // Everything one can stand on in a column (a crate with another on top is a wall, not a step), highest first: { y, block or ledge }
  function tops(g, col) {
    var out = [], i, l; for (i = 0; i < g.ledges.length; i++) { l = g.ledges[i]; if (col >= l.a && col <= l.b) out.push({ y: l.y, ledge: l }); }
    for (i = 0; i < g.blocks.length; i++) { l = g.blocks[i]; if (col >= l.x && col < l.x + l.w && !filled(g, col, l.y + l.h)) out.push({ y: l.y + l.h, block: l }); }
    return out.sort(function (a, b) { return b.y - a.y; });
  }
  function under(g, col, y) { var t = tops(g, col), i; for (i = 0; i < t.length; i++) if (t[i].y <= y + 0.01) return t[i]; return null; }
  // Where the frog gets from height y into a column: up to 2 higher by hopping, a ladder all the way
  function reach(g, col, y) {
    if (col < 0 || col >= W) return null; var t = tops(g, col), i, l;
    for (i = 0; i < t.length; i++) { l = t[i]; if (l.y <= y + HOP + 0.01) return l; if (l.block && l.block.kind === 'ladder' && l.block.y <= y + HOP + 0.01 && l.y > y) return l; }
    return null;
  }
  function leap(g, x, y, secs, kind) { g.hop = { x0: g.x, y0: g.y, x1: x, y1: y, t: 0, of: secs, kind: kind }; }
  function gain(g, points, x, y) { points = Math.round(points * applause(g)); g.score += points; return points; }

  // May what the frog holds be put in this column, and on what?
  function spot(g, col, kind) {
    var q = THINGS[kind || g.hold], me = Math.floor(clamp(g.x, 0, W - 0.01)), x = col, i, base = -99; if (!q || col === me || Math.abs(col - me) > REACH || col < 0 || col >= W) return null;
    if (q.w === 2) x = col > me ? col : col - 1; if (x < 0 || x + q.w > W) x = clamp(x, 0, W - q.w); if (me >= x && me < x + q.w) return null;
    for (i = 0; i < q.w; i++) { var u = under(g, x + i, g.y + HOP); if (u) base = Math.max(base, u.y); }
    if (base < g.y - 6 || base < g.sea) return null;
    for (i = 0; i < q.w; i++) if (filled(g, x + i, base)) return null;      // too high a pile to put anything on
    return { x: x, y: base, w: q.w, h: q.h };
  }
  function put(g, col) {
    if (!g.hold || g.over || g.stun > 0) return false;
    var s = spot(g, col), me = Math.floor(g.x), k, d = col >= me ? 1 : -1;
    if (!s) [me + d, me - d, me + 2 * d, me - 2 * d].some(function (c) { s = spot(g, c); return s; });
    if (!s) { tell(g, 'no'); return false; }
    k = { x: s.x, y: s.y, w: s.w, h: s.h, kind: g.hold, look: g.look, t: 0 }; g.blocks.push(k); g.face = s.x + s.w / 2 > g.x ? 1 : -1; g.hold = null; g.placed = (g.placed || 0) + 1;
    tell(g, 'put', { x: s.x + s.w / 2, y: s.y, kind: k.kind }); return true;
  }

  function throwOne(g) {
    var r = g.toss, d = level(g), me = clamp(Math.floor(g.x), 0, 8), n = g.thrown++, bad = n > 3 && r() < 0.16 + d * 0.32, kind, roll = r(), act = g.act;
    if (bad) kind = act >= 2 && roll < 0.3 ? 'lamp' : roll < 0.65 ? 'cactus' : 'anvil';
    else kind = n < 3 ? 'trunk' : act >= 2 && roll < 0.08 ? 'piano' : roll < 0.2 ? 'ladder' : act >= 1 && roll < 0.34 ? 'drum' : roll < 0.56 ? 'sofa' : 'trunk';
    var q = THINGS[kind], off = bad ? Math.round((r() - 0.5) * 2.4) : Math.round((r() - 0.5) * (n < 3 ? 4 : 6)), col = clamp(me + off, 0, 8), l = null, i;
    // useful things come down where the frog can get to them
    if (!bad) { for (i = 0; i < g.ledges.length; i++) if (g.ledges[i].y <= g.y + 0.01) l = g.ledges[i]; col = clamp(col, l.a, l.b); }
    var x = clamp(col + 0.5, q.w / 2, W - q.w / 2);
    g.air.push({ kind: kind, bad: !!q.bad, x: x, y: g.y + 12, wait: 1.15 - d * 0.35, of: 1.15 - d * 0.35, w: q.w, look: Math.floor(r() * 4), turn: r() * 6 }); g.goal = x; tell(g, 'warn', { x: x, y: g.y, bad: !!q.bad, kind: kind });
  }
  // A long high note: five notes come down side by side, with a gap to stand in
  function sing(g) { var gap = clamp(Math.floor(g.x) + Math.round((g.toss() - 0.5) * 5), 1, 7), i; for (i = 0; i < W; i++) if (Math.abs(i - gap) > 1) g.notes.push({ x: i + 0.5, y: g.y + 12 + Math.sin(i * 1.1) * 0.35, wait: 1.5, gap: gap }); g.gap = gap; tell(g, 'aria', { x: gap + 0.5, y: g.y }); }

  function hurt(g, why) {
    if (g.safe > 0 || g.over) return; g.hearts--; g.safe = 2.2; g.chain = 0; g.hold = null; g.why = why; tell(g, 'ouch', { x: g.x, y: g.y, why: why });
    if (g.hearts <= 0) { g.over = true; tell(g, 'over'); } else g.stun = 0.45;
  }
  function land(g) {
    var u = under(g, clamp(Math.floor(g.x), 0, 8), g.y), l; if (g.y > g.high) { gain(g, (g.y - g.high) * 10); g.high = g.y; more(g); }
    if (u && u.ledge && u.ledge.act && !u.ledge.done) {
      l = u.ledge; l.done = true; g.teas++; g.act = l.act; var p = gain(g, 250); g.tea = 2.4; g.air = []; g.notes = []; g.next = 3; g.sea = Math.min(g.sea, g.y - 9); if (g.hearts < 3 && l.act % 2 === 0) { g.hearts++; tell(g, 'heart'); } tell(g, 'tea', { x: 4.5, y: l.y, points: p, act: l.act });
    }
    if (u && u.block && u.block.kind === 'drum') {
      var col = Math.floor(clamp(g.x, 0, 8)), best = null, bx = 0; [0, 1, -1].forEach(function (d) { var c = col + d; if (c < 0 || c > 8) return; tops(g, c).forEach(function (t) { if (t.y > g.y + (d ? HOP : 0) + 0.01 && t.y <= g.y + 5.01 && t.block !== u.block && (!best || t.y > best.y)) { best = t; bx = c + 0.5; } }); });
      if (best) { u.block.t = 0; leap(g, bx, best.y, 0.62, 'boing'); tell(g, 'boing'); u.block.beat = g.t; }
    }
  }

  function walk(g, dt) {
    var col = Math.floor(clamp(g.x, 0, W - 0.01)), up = reach(g, col, g.y);
    if (up && up.y > g.y + 0.01) { leap(g, col + 0.5, up.y, up.y - g.y > HOP + 0.01 ? 0.5 : 0.26 + (up.y - g.y) * 0.04, up.y - g.y > HOP + 0.01 ? 'climb' : 'hop'); tell(g, 'hop'); return; }
    if (!up || up.y < g.y - 0.01) { var low = up ? up.y : g.sea - 1; leap(g, g.x, low, 0.16 + (g.y - low) * 0.07, 'drop'); return; }
    if (g.to === null) return;
    var d = g.to - g.x; if (Math.abs(d) < 0.06) return; g.face = d > 0 ? 1 : -1;
    var speed = WALK * (g.hold && THINGS[g.hold].heavy ? 0.6 : 1), nx = g.x + clamp(d, -speed * dt, speed * dt), nc = Math.floor(nx); if (nx < 0.3 || nx > W - 0.3) return;
    if (nc !== col) {
      var r = reach(g, nc, g.y); if (!r || r.y < g.y - 3.01) { tell(g, 'edge'); g.x = col + (d > 0 ? 0.94 : 0.06); g.to = null; return; }      // the frog is no fool
      if (Math.abs(r.y - g.y) > 0.01) { var h = r.y - g.y; leap(g, nc + 0.5, r.y, h > HOP + 0.01 ? 0.55 : 0.26 + Math.abs(h) * 0.045, h > HOP + 0.01 ? 'climb' : 'hop'); tell(g, 'hop'); return; }
    }
    g.x = nx; g.step = (g.step || 0) + dt;
  }

  function step(g, dt) {
    if (g.over) return; var i, o, d = level(g), h; g.t += dt; g.safe = Math.max(0, g.safe - dt); g.stun = Math.max(0, g.stun - dt); g.lx += (g.goal - g.lx) * Math.min(1, dt * 4);
    if (g.tea > 0) { g.tea -= dt; if (g.tea <= 0) tell(g, 'bah', { act: g.act }); }
    // the frog
    if (g.hop) { h = g.hop; h.t += dt; if (h.t >= h.of) { g.x = h.x1; g.y = h.y1; g.hop = null; tell(g, 'land', { x: g.x, y: g.y, far: Math.abs(h.y1 - h.y0) }); land(g); } else { var k = h.t / h.of; g.x = h.x0 + (h.x1 - h.x0) * k; g.y = h.y0 + (h.y1 - h.y0) * (h.kind === 'climb' ? k : h.y1 > h.y0 ? Math.sin(k * 1.5708) : k * k); } }
    else if (!g.stun) walk(g, dt);
    // the waves
    if (g.t > 6 && g.tea <= 0) g.sea += dt * (0.34 + d * 0.62 + Math.min(0.5, g.t / 900)); g.sea = Math.max(g.sea, g.high - 13);
    if (g.sea > g.y + 0.2 && !(g.hop && g.hop.kind === 'boing')) {
      for (i = 0; i < g.ledges.length && g.ledges[i].y < g.sea + 1.5; i++) { /* the first dry one */ } o = g.ledges[i]; g.safe = 0; hurt(g, 'sea');
      if (!g.over) { g.sea -= 4; g.stun = 0; g.hop = null; leap(g, clamp(g.x, o.a + 0.5, o.b + 0.5), o.y, 0.9, 'boing'); tell(g, 'splash', { x: g.x, y: g.sea }); } return;
    }
    // what she throws
    if (g.tea <= 0) { g.next -= dt; if (g.next <= 0) { throwOne(g); g.next = 1.75 - d * 0.65 + (g.thrown < 4 ? 0.5 : 0); } if (g.act >= 1) { g.aria -= dt; if (g.aria <= 0) { sing(g); g.aria = 19 - d * 7; g.next = Math.max(g.next, 1.6); } } }
    for (i = g.air.length - 1; i >= 0; i--) {
      o = g.air[i]; if (o.wait > 0) { o.wait -= dt; o.y = g.y + 11; continue; } o.y -= FALL * dt; var near = Math.abs(o.x - g.x) < o.w / 2 + (o.bad ? 0.22 : 0.42);
      if (o.bad) { if (near && o.y < g.y + 1 && o.y > g.y - 0.3) { g.air.splice(i, 1); hurt(g, o.kind); continue; } }
      else if (near && !g.hold && g.stun <= 0 && o.y < g.y + 1.25 && o.y > g.y - 0.2) { g.air.splice(i, 1); g.hold = o.kind; g.look = o.look; g.caught++; g.chain++; var was = applause(g); if (was > g.best) g.best = was; tell(g, 'catch', { x: g.x, y: g.y, kind: o.kind, points: gain(g, 15), up: g.chain % 4 === 0 && g.chain <= 16 }); continue; }
      var f = under(g, clamp(Math.floor(o.x), 0, 8), g.y + 0.5), low = Math.max(f ? f.y : -99, g.sea); if (o.y <= low) { g.air.splice(i, 1); tell(g, o.y <= g.sea ? 'plop' : 'smash', { x: o.x, y: low, kind: o.kind, bad: o.bad }); }
    }
    for (i = g.notes.length - 1; i >= 0; i--) { o = g.notes[i]; if (o.wait > 0) { o.wait -= dt; o.y = g.y + 11 + Math.sin(o.x * 1.1) * 0.35; continue; } o.y -= 7 * dt; if (Math.abs(o.x - g.x) < 0.62 && o.y < g.y + 0.9 && o.y > g.y) { g.notes = []; hurt(g, 'note'); break; } if (o.y < g.y - 5) g.notes.splice(i, 1); }
    for (i = g.flowers.length - 1; i >= 0; i--) { o = g.flowers[i]; if (Math.abs(o.x - g.x) < 0.6 && Math.abs(o.y - g.y) < 0.8) { g.flowers.splice(i, 1); g.roses++; tell(g, 'rose', { x: o.x, y: o.y, points: gain(g, 40) }); } else if (o.y < g.sea - 3) g.flowers.splice(i, 1); }
    for (i = g.blocks.length - 1; i >= 0; i--) { o = g.blocks[i]; o.t += dt; if (o.y + o.h < g.sea - 4) g.blocks.splice(i, 1); }
    while (g.ledges.length > 3 && g.ledges[2].y < g.sea - 6) g.ledges.shift();
  }

  var api = { W: W, STEP: STEP, THINGS: THINGS, ACT: ACT, HOP: HOP, rng: rng, newGame: newGame, step: step, put: put, spot: spot, reach: reach, under: under, tops: tops, applause: applause, level: level, more: more };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof self !== 'undefined' ? self : this);
