/* Hedgehog Pinball: rules with no DOM (node hedgehogpinball/tests/rules.test.js).
 *
 * The table is 10 wide and 17.5 high, y points down. The ball is a rolled-up hedgehog.
 * Six animals sleep on the table each night, picked and placed at random. A hit wakes one, and an animal
 * that is awake joins in and changes the table (KINDS). Every animal woken raises `mult`, which only falls back
 * to 1 when a hedgehog is lost, so there is no highest score. When all six are awake there is a party, and
 * the next night begins, with a stronger pull, shorter flippers and deeper sleepers.
 * The owl carries the hedgehog in, let_go() drops it. Three hedgehogs, one back at every party. */
(function (root) {
  'use strict';
  var W = 10, H = 17.5, R = 0.38, STEP = 1 / 300, FAST = 25, PIVOT = [2.7, 7.3], PY = 14.75, REST = 0.5, UP = -0.52, THICK = 0.22, LEFT = 0.35, RIGHT = 9.65, SLOPE = 12.4;
  var KINDS = {
    frog: 'jumps: a bumper with a real kick', rabbit: 'brings a little brother: two hedgehogs at once', owl: 'catches one hedgehog that falls out',
    beaver: 'builds a dam between the flippers', mole: 'digs a tunnel to another place', fox: 'trots back and forth',
    squirrel: 'throws acorns to collect', bear: 'stamps: everyone awake gives points', firefly: 'lights up: double points for a while'
  };
  var NAMES = Object.keys(KINDS), SLOTS = [[2.3, 4.7], [5, 3.6], [7.7, 4.7], [3.4, 7.3], [6.6, 7.3], [5, 9.8], [2.15, 9.5], [7.85, 9.5]], SIX = 6, SIZE = 0.76;
  var SHROOMS = [[2.35, 11.7], [7.65, 11.7]], DAM = [5, 16.1];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(list, rand) { list = list.slice(); for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; } return list; }
  // The walls: the dome, the sides and the two slopes down to the flippers.
  var WALLS = (function () {
    var w = [], i, n = 28, cy = 5.2, r = (RIGHT - LEFT) / 2, p = [LEFT, cy], q;
    for (i = 1; i <= n; i++) { var a = Math.PI + i / n * Math.PI; q = [5 + Math.cos(a) * r, cy + Math.sin(a) * r]; w.push([p[0], p[1], q[0], q[1]]); p = q; }
    w.push([LEFT, cy, LEFT, SLOPE], [RIGHT, cy, RIGHT, SLOPE], [LEFT, SLOPE, PIVOT[0], PY - 0.33], [RIGHT, SLOPE, PIVOT[1], PY - 0.33]);
    return w;
  })();

  function gravity(g) { return 12.5 * (1 + 0.09 * (g.night - 1)); }
  function reach(g) { return Math.max(1.45, 1.86 - 0.06 * (g.night - 1)); }
  function newGame(seed) {
    var g = { rand: rng(seed), t: 0, score: 0, night: 0, mult: 1, best: 1, left: 3, balls: [], animals: [], acorns: [], tunnel: null, dam: 0, glow: 0, chain: 0, woken: 0, state: 'carry', carry: 0, safe: 0, lit: -1, first: false,
      flip: [{ a: REST, on: false, v: 0 }, { a: REST, on: false, v: 0 }], events: [], over: false, party: 0, flips: 0 };
    night(g); return g;
  }
  function night(g) {
    g.night++;
    var places = shuffle(SLOTS, g.rand), kinds = shuffle(NAMES, g.rand).slice(0, SIX);
    g.animals = kinds.map(function (k, i) {
      var need = Math.min(4, g.night) + (k === 'bear' ? 1 : 0);
      return { kind: k, x: places[i][0], y: places[i][1], home: places[i][0], r: k === 'bear' ? SIZE * 1.12 : SIZE, need: need, hits: 0, awake: false, hot: 0, bump: 0, dir: i % 2 ? 1 : -1, used: false };
    });
    g.tunnel = { x: places[SIX][0], y: places[SIX][1], open: false };       // the way out of the mole's tunnel
    g.acorns = []; g.dam = 0; g.glow = 0; g.balls = []; carry(g);
  }
  function carry(g) {
    g.state = 'carry'; g.carry = 0; g.first = true;
    var asleep = g.animals.map(function (a, i) { return a.awake ? -1 : i; }).filter(function (i) { return i >= 0; });
    g.lit = asleep.length ? asleep[Math.floor(g.rand() * asleep.length)] : -1;
  }
  function carried(g) { return { x: 5 + 3.1 * Math.sin(g.carry * 1.5), y: 1.75 + 0.16 * Math.sin(g.carry * 4) }; }
  function ball(g, x, y, vx, vy, little) { var b = { x: x, y: y, vx: vx, vy: vy, a: 0, spin: 0, little: !!little, slow: 0, loose: 0, gone: false, under: 0, last: null, lastT: -9 }; g.balls.push(b); return b; }
  function let_go(g) {
    if (g.over || g.state !== 'carry' || g.carry < 0.25) return false;
    var p = carried(g); g.state = 'play'; ball(g, p.x, p.y, 3.1 * 1.5 * Math.cos(g.carry * 1.5) * 0.35, 0); g.safe = 7; g.events.push({ type: 'go' });
    return true;
  }
  function press(g, side, on) { var f = g.flip[side]; if (f.on === on) return; f.on = on; if (on) { g.flips++; g.events.push({ type: 'flip', side: side }); } }

  function pay(g, points, x, y, big) {
    points = Math.round(points * g.mult * (g.glow > 0 ? 2 : 1)); g.score += points;
    g.events.push({ type: 'points', points: points, x: x, y: y, big: !!big }); return points;
  }
  function awake(g) { return g.animals.filter(function (a) { return a.awake; }).length; }

  function wake(g, a) {
    a.awake = true; a.used = false; g.woken++; g.mult++; g.best = Math.max(g.best, g.mult);
    pay(g, 100, a.x, a.y - 0.6, true); g.events.push({ type: 'wake', kind: a.kind, x: a.x, y: a.y });
    if (a.kind === 'rabbit') brother(g, a);
    if (a.kind === 'beaver') g.dam = 14;
    if (a.kind === 'mole') g.tunnel.open = true;
    if (a.kind === 'squirrel') acorns(g, a, 6);
    if (a.kind === 'firefly') g.glow = 10;
    if (awake(g) === g.animals.length) { g.party = 2.6; g.state = 'party'; pay(g, 500, 5, 6, true); g.events.push({ type: 'party', night: g.night }); }
  }
  function brother(g, a) { if (g.balls.filter(function (b) { return !b.gone; }).length < 3) { ball(g, a.x, a.y - a.r - R - 0.05, a.x > 5 ? -4 : 4, -9, true); g.safe = Math.max(g.safe, 3); } }
  function acorns(g, a, n) {
    for (var i = 0; i < n && g.acorns.length < 14; i++) {
      var x = 1.2 + g.rand() * 7.6, y = 2.6 + g.rand() * 9;
      if (g.animals.some(function (o) { return Math.hypot(o.x - x, o.y - y) < 1.15; })) continue;
      g.acorns.push({ x: x, y: y, fx: a.x, fy: a.y, t: 0 });
    }
  }
  function hit(g, a, b) {
    a.bump = 1;
    if ((g.t - a.hot < 0.12 && a.hot) || b && b.loose > 14) return;      // the same touch, or a ball nobody plays
    a.hot = g.t; g.chain++;
    var lucky = g.first && g.animals.indexOf(a) === g.lit; g.first = false;
    if (!a.awake) {
      a.hits++; g.events.push({ type: 'nudge', x: a.x, y: a.y, left: a.need - a.hits });
      if (lucky) { pay(g, 250, a.x, a.y - 1.2, true); g.events.push({ type: 'lucky', x: a.x, y: a.y }); }
      if (a.hits >= a.need || lucky) wake(g, a); else pay(g, 10, a.x, a.y - 0.6);
      return;
    }
    pay(g, (a.kind === 'frog' ? 25 : 15) + 5 * Math.min(g.chain, 20), a.x, a.y - 0.6);
    a.hits++;
    g.events.push({ type: 'hit', kind: a.kind, x: a.x, y: a.y, chain: g.chain });
    if (a.kind === 'beaver') g.dam = Math.min(14, g.dam + 5);
    if (a.kind === 'squirrel') acorns(g, a, 3);
    if (a.kind === 'firefly') g.glow = 8;
    if (a.kind === 'rabbit' && a.hits % 5 === 0) brother(g, a);
    if (a.kind === 'bear' && a.hits % 2 === 0) { pay(g, 30 * awake(g), a.x, a.y - 1.2, true); g.events.push({ type: 'stamp', x: a.x, y: a.y }); g.animals.forEach(function (o) { if (o.awake) o.bump = 1; }); }
    if (a.kind === 'mole' && b && !b.gone) { b.under = 0.55; b.vx = b.vy = 0; g.events.push({ type: 'dig', x: a.x, y: a.y }); }
  }

  // Pushes a ball out of a round thing and sends it off with at least the speed `kick`.
  // A ball that has gone round for long without touching a flipper gets no more kicks, so it cannot be left to score by itself.
  function bounce(b, x, y, r, kick, soft) {
    if (b.loose > 8) { kick = Math.min(kick, 1.5); soft = 0.2; }
    var dx = b.x - x, dy = b.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    if (d >= r + R) return false;
    dx /= d; dy /= d; b.x = x + dx * (r + R); b.y = y + dy * (r + R);
    var v = b.vx * dx + b.vy * dy, out = Math.max(kick, -v * soft);
    if (v < out) { b.vx += (out - v) * dx; b.vy += (out - v) * dy; }
    return true;
  }
  function wall(b, s, keep) {
    var ex = s[2] - s[0], ey = s[3] - s[1], t = Math.max(0, Math.min(1, ((b.x - s[0]) * ex + (b.y - s[1]) * ey) / (ex * ex + ey * ey)));
    var dx = b.x - s[0] - ex * t, dy = b.y - s[1] - ey * t, d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    if (d >= R) return 0;
    dx /= d; dy /= d; b.x += dx * (R - d); b.y += dy * (R - d);
    var v = b.vx * dx + b.vy * dy; if (v < 0) { b.vx -= (1 + keep) * v * dx; b.vy -= (1 + keep) * v * dy; }
    return Math.max(0.001, -v);
  }
  function tip(g, side) { var f = g.flip[side], l = reach(g), s = side ? -1 : 1; return [PIVOT[side], PY, PIVOT[side] + s * Math.cos(f.a) * l, PY + Math.sin(f.a) * l]; }
  function flipper(g, b, side) {
    var s = tip(g, side), ex = s[2] - s[0], ey = s[3] - s[1], t = Math.max(0, Math.min(1, ((b.x - s[0]) * ex + (b.y - s[1]) * ey) / (ex * ex + ey * ey)));
    var px = s[0] + ex * t, py = s[1] + ey * t, dx = b.x - px, dy = b.y - py, d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    if (d >= R + THICK) return;
    dx /= d; dy /= d; b.x = px + dx * (R + THICK); b.y = py + dy * (R + THICK);
    var w = g.flip[side].v * (side ? -1 : 1), sx = -(py - s[1]) * w, sy = (px - s[0]) * w;      // how fast the flipper moves there
    var v = (b.vx - sx) * dx + (b.vy - sy) * dy;
    if (v < 0) { var keep = g.flip[side].v < -1 ? 0.42 : 0.24; b.vx -= (1 + keep) * v * dx; b.vy -= (1 + keep) * v * dy; if (g.flip[side].v < -1 && b.vy < -8) g.events.push({ type: 'shot', x: b.x, y: b.y }); }
    g.chain = 0; b.loose = 0;
  }

  function step(g, dt) {
    var i, j, k, a, b, f;
    g.t += dt; g.events.length > 200 && g.events.splice(0, 100);
    for (i = 0; i < 2; i++) { f = g.flip[i]; var goal = f.on ? UP : REST, was = f.a; f.a = f.on ? Math.max(goal, f.a - 15 * dt) : Math.min(goal, f.a + 11 * dt); f.v = (f.a - was) / dt; }
    if (g.over) return;
    if (g.state === 'carry') g.carry += dt;
    if (g.state === 'party') { g.party -= dt; if (g.party <= 0) { g.left = Math.min(3, g.left + 1); night(g); g.events.push({ type: 'night', night: g.night }); } return; }
    g.safe = Math.max(0, g.safe - (g.state === 'play' ? dt : 0)); g.dam = Math.max(0, g.dam - (g.state === 'play' ? dt : 0)); g.glow = Math.max(0, g.glow - (g.state === 'play' ? dt : 0));
    for (i = 0; i < g.animals.length; i++) {
      a = g.animals[i]; a.bump = Math.max(0, a.bump - dt * 4);
      if (a.kind === 'fox' && a.awake) { a.x += a.dir * 1.7 * dt; var lo = LEFT + a.r + 0.9, hi = RIGHT - a.r - 0.9; for (j = 0; j < g.animals.length; j++) { var o = g.animals[j]; if (o !== a && Math.abs(o.y - a.y) < 1.5) { if (o.x < a.x) lo = Math.max(lo, o.x + 1.6); else hi = Math.min(hi, o.x - 1.6); } } if (a.x < lo) a.dir = 1; if (a.x > hi) a.dir = -1; }
    }
    for (i = 0; i < g.acorns.length; i++) g.acorns[i].t = Math.min(1, g.acorns[i].t + dt * 2);
    var G = gravity(g), n = g.balls.length;
    for (i = 0; i < n; i++) {
      b = g.balls[i];
      if (b.under > 0) { b.under -= dt; if (b.under <= 0) { b.x = g.tunnel.x; b.y = g.tunnel.y - 0.3; b.vx = (g.rand() - 0.5) * 7; b.vy = -9; g.events.push({ type: 'pop', x: b.x, y: b.y }); } continue; }
      b.loose += dt; b.vy += G * dt; var v = Math.sqrt(b.vx * b.vx + b.vy * b.vy), top = FAST + g.night * 0.5; if (v > top) { b.vx *= top / v; b.vy *= top / v; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.spin += ((b.vx * 1.1) / R - b.spin) * Math.min(1, dt * 6); b.a += b.spin * dt * 0.6;
      for (k = 0; k < WALLS.length; k++) { var hard = wall(b, WALLS[k], 0.45); if (hard > 5) g.events.push({ type: 'wall', x: b.x, y: b.y, hard: hard }); }
      flipper(g, b, 0); flipper(g, b, 1);
      for (k = 0; k < 2; k++) if (bounce(b, SHROOMS[k][0], SHROOMS[k][1], 0.42, 8, 0.6)) { pay(g, 5, SHROOMS[k][0], SHROOMS[k][1] - 0.6); g.events.push({ type: 'shroom', n: k }); }
      if (g.dam > 0 && bounce(b, DAM[0], DAM[1], 0.75, 13, 0.5)) { b.vx += (g.rand() - 0.5) * 5; g.events.push({ type: 'dam' }); }
      for (k = 0; k < g.animals.length && g.state === 'play'; k++) {
        a = g.animals[k];
        if (bounce(b, a.x, a.y, a.r, !a.awake ? 4.5 : a.kind === 'frog' ? 14 : 7.5, 0.55)) hit(g, a, b);
      }
      for (k = g.acorns.length - 1; k >= 0; k--) { a = g.acorns[k]; if (a.t >= 1 && Math.abs(a.x - b.x) < 0.7 && Math.abs(a.y - b.y) < 0.7) { g.acorns.splice(k, 1); pay(g, 30, a.x, a.y - 0.4); g.events.push({ type: 'acorn', x: a.x, y: a.y }); } }
      for (j = i + 1; j < g.balls.length; j++) {
        var c = g.balls[j]; if (c.under > 0) continue; var dx = c.x - b.x, dy = c.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6; if (d >= R * 2) continue;
        dx /= d; dy /= d; var deep = (R * 2 - d) / 2; b.x -= dx * deep; b.y -= dy * deep; c.x += dx * deep; c.y += dy * deep;
        var rel = (c.vx - b.vx) * dx + (c.vy - b.vy) * dy; if (rel < 0) { b.vx += rel * dx; b.vy += rel * dy; c.vx -= rel * dx; c.vy -= rel * dy; }
      }
      // never lying still in a corner (a flipper that is held up may hold it)
      b.slow = v < 0.9 && b.y < 13.2 ? b.slow + dt : 0; if (b.slow > 1.2) { b.vx += b.x < 5 ? 4 : -4; b.vy -= 7; b.slow = 0; }
      if (b.y > H + 0.8) drain(g, b);
      if (g.state !== 'play') break;
    }
    g.balls = g.balls.filter(function (b) { return !b.gone; });
    if (g.state === 'play' && !g.balls.length) lost(g);
  }
  function drain(g, b) {
    var others = g.balls.some(function (o) { return o !== b && !o.gone; }), owl = g.animals.filter(function (a) { return a.kind === 'owl' && a.awake && !a.used; })[0];
    if (!others && g.safe > 0) { b.x = 5; b.y = H - 0.2; b.vx = (g.rand() - 0.5) * 3; b.vy = -21; g.safe = 0; g.events.push({ type: 'saved', by: 'spring' }); return; }
    b.gone = true;
    if (!others && owl) { owl.used = true; carry(g); g.events.push({ type: 'saved', by: 'owl' }); }
  }
  function lost(g) {
    g.left--; g.mult = 1; g.chain = 0; g.events.push({ type: 'lost', left: g.left });
    if (g.left <= 0) { g.over = true; g.events.push({ type: 'over' }); return; }
    carry(g);
  }

  // A player that presses when a ball comes near the end of a flipper. sharp: 0 to 1, how good its timing is.
  function bot(g, sharp, rand) {
    if (g.state === 'carry') { g.wait = g.wait || g.t + 0.4 + rand() * 1.5; if (g.t > g.wait) { g.wait = 0; let_go(g); } return; }
    for (var side = 0; side < 2; side++) {
      var s = side ? -1 : 1, want = false, f = g.flip[side];
      g.balls.forEach(function (b) {
        if (b.under > 0) return;
        var along = (b.x - PIVOT[side]) * s, above = PY + Math.max(0, along) * 0.546 - b.y;
        if (along > 0.35 && along < 2.25 && above < 0.75 + Math.max(0, b.vy) * 0.045 && above > -0.8) want = true;
      });
      f.think = want ? (f.think === undefined ? (rand() < (1 - sharp) * 0.3 ? 9 : (1 - sharp) * 0.16 * rand()) : f.think - 1 / 60) : undefined;
      if (want && f.think <= 0 && !f.on && !(f.rest > g.t)) { press(g, side, true); f.till = g.t + 0.16; }
      if (f.on && g.t > f.till) { press(g, side, false); f.rest = g.t + 0.12 + (1 - sharp) * 0.2; }
    }
  }

  var api = { W: W, H: H, R: R, STEP: STEP, PIVOT: PIVOT, PY: PY, THICK: THICK, LEFT: LEFT, RIGHT: RIGHT, SLOPE: SLOPE, KINDS: KINDS, NAMES: NAMES, SLOTS: SLOTS, SHROOMS: SHROOMS, DAM: DAM, WALLS: WALLS, UP: UP, REST: REST,
    newGame: newGame, step: step, press: press, let_go: let_go, carried: carried, tip: tip, awake: awake, hit: hit, bot: bot, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
