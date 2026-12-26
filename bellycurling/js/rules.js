/* Belly Curling: rules with no DOM (node bellycurling/tests/rules.test.js).
 *
 * The rink is 6 wide (x -3..3) and runs from z = 0, where you push off, to the rings around z = 22.
 * Each side slides four penguins. The side with a penguin nearest the middle gets one point for each
 * of its penguins that lies closer than the best one of the other side. Two rounds, then sudden death. */
(function (root) {
  'use strict';
  var SIDE = 3, HOUSE = 22, RING = 2.4, BACK = 25.9, SHORT = 11, STEP = 1 / 120, ICE = 1.6;
  var V0 = 5.4, V1 = 6.4, TURN = 0.2;

  // r: size, m: weight, ice: how much the ice slows it, curl: bends back towards the middle line
  var KINDS = {
    bo: { name: 'Bo', r: 0.42, m: 1, ice: 1, curl: 0 },
    pip: { name: 'Pip', r: 0.33, m: 0.55, ice: 0.82, curl: 0 },
    berta: { name: 'Berta', r: 0.54, m: 2.3, ice: 1.12, curl: 0 },
    twirl: { name: 'Twirl', r: 0.42, m: 1, ice: 1, curl: 0.42 }
  };
  var TEAM = ['bo', 'pip', 'berta', 'twirl'];

  // things: rock (bounces), snow (slows), hole (gone), fish (extra points for you), drum (kicks you away),
  // slick (polished ice, hardly slows), blow (a wind from below pushes sideways, `push` is how hard and which way),
  // ball (a snowball rolling from side to side; always before the red line, so it never meets a penguin lying still)
  function t(kind, x, z, r) { return { kind: kind, x: x, z: z, r: r || { rock: 0.42, snow: 0.95, hole: 0.6, fish: 0.4, drum: 0.46, slick: 1.05, blow: 1 }[kind] }; }
  function blow(x, z, push, r) { var o = t('blow', x, z, r); o.push = push; return o; }
  function ball(z, far, pace, from) { return { kind: 'ball', x: 0, z: z, r: 0.55, far: far, pace: pace, from: from || 0 }; }
  function where(o, time) { return o.kind === 'ball' ? Math.sin(time * o.pace + o.from) * o.far : o.x; }
  // How long until every ball on the rink is back where it was; 0 without balls. They share one pace.
  function lap(rink) { var b = rink.things.filter(function (o) { return o.kind === 'ball'; })[0]; return b ? Math.PI * 2 / b.pace : 0; }
  // miss: how far off the other team is, smaller is better
  var RINKS = [
    { name: 'Puddle Pond', foe: 'seal', miss: 3.6, things: [t('fish', 0, 9)] },
    { name: 'Seal Bay', foe: 'seal', miss: 2.7, things: [t('fish', -1.4, 12), t('fish', 1.4, 16)] },
    { name: 'Two Rocks', foe: 'puffin', miss: 2.1, things: [t('rock', -1.3, 15), t('rock', 1.3, 15), t('fish', 0, 15)] },
    { name: 'Snowy Lane', foe: 'puffin', miss: 1.6, things: [t('snow', -1.7, 11), t('snow', 1.5, 15.5), t('fish', 1.6, 11), t('fish', -1.6, 16)] },
    { name: 'Thin Ice', foe: 'walrus', miss: 1.45, things: [t('hole', 0, 13), t('fish', -1, 13), t('fish', 1, 13)] },
    { name: 'Walrus Row', foe: 'walrus', miss: 1.3, things: [t('rock', 0, 17), t('snow', -2, 13), t('fish', 2, 12), t('fish', 0, 12)] },
    { name: 'Crosswind', foe: 'puffin', miss: 1.15, wind: 0.16, things: [t('fish', 1.8, 10), t('fish', -1.8, 14)] },
    { name: 'Fishing Holes', foe: 'seal', miss: 1.0, things: [t('hole', -1.6, 12), t('hole', 1.6, 12), t('hole', 0, 16.5), t('fish', 0, 12)] },
    { name: 'Bear Garden', foe: 'bear', miss: 0.85, things: [t('rock', -1.8, 18.6), t('rock', 1.8, 18.6), t('snow', 0, 12), t('fish', -2, 12), t('fish', 2, 12)] },
    { name: 'The Big Freeze', foe: 'bear', miss: 0.65, wind: -0.12, things: [t('hole', -2.1, 14), t('rock', 0.9, 16), t('snow', 1.9, 11), t('fish', -0.6, 13), t('fish', 2.2, 17)] },
    // morning
    { name: 'Drum Corner', foe: 'seal', miss: 1.9, theme: 1, tip: 'Drums kick you away', things: [t('drum', -1.1, 24.9), t('drum', 0, 25.1), t('drum', 1.1, 24.9), t('fish', -1.5, 13), t('fish', 1.5, 13)] },
    { name: 'Slippery Slope', foe: 'fox', miss: 1.6, theme: 1, tip: 'Polished ice: push softly', things: [t('slick', 0, 8, 1.2), t('slick', -0.5, 11.5, 1.2), t('slick', 0.5, 15, 1.2), t('fish', -1.9, 11), t('fish', 1.9, 15)] },
    { name: 'Snowball Alley', foe: 'puffin', miss: 1.35, theme: 1, tip: 'Wait for the snowball', things: [ball(8.5, 2.1, 1.7), t('fish', -1.3, 13), t('fish', 1.3, 16)] },
    { name: 'Blowhole Bay', foe: 'walrus', miss: 1.2, theme: 1, tip: 'The bubbles push sideways', things: [blow(0, 9, 1.5, 1.3), blow(0, 15, -1.5, 1.3), t('fish', -1.8, 12), t('fish', 1.8, 17.5)] },
    { name: 'Fox Hollow', foe: 'fox', miss: 1.05, theme: 1, things: [t('drum', -1.7, 18), t('drum', 1.7, 18), t('hole', -1.7, 12, 0.5), t('hole', 1.7, 12, 0.5), t('fish', 0, 12), t('fish', -2.1, 15), t('fish', 2.1, 15)] },
    // the winter carnival
    { name: 'Drum Roll', foe: 'owl', miss: 1.1, theme: 2, things: [t('drum', -2, 14), t('drum', 0, 15.5), t('drum', 2, 14), t('slick', -1, 10), t('slick', 1, 10), t('fish', -1, 15), t('fish', 1, 15)] },
    { name: 'Glass Lake', foe: 'owl', miss: 0.95, theme: 2, things: [t('slick', 0, 10, 1.5), t('slick', 0, 14.5, 1.5), t('hole', -2.2, 12.5), t('hole', 2.2, 12.5), t('rock', 0, 18.2), t('fish', -1.3, 17.5), t('fish', 1.3, 17.5)] },
    { name: 'Rolling Thunder', foe: 'bear', miss: 0.85, theme: 2, tip: 'Two at a time', things: [ball(6.5, 2, 1.5), ball(9.5, 2, 1.5, 2.6), t('snow', -1.8, 15), t('snow', 1.8, 15), t('fish', 0, 15)] },
    { name: 'Whirlwind Ridge', foe: 'owl', miss: 0.75, theme: 2, wind: 0.14, things: [blow(-1.2, 9, 1.9), blow(1.2, 14, -2.2), t('drum', -1.5, 18.4), t('hole', 1.9, 17.6), t('fish', 0, 12), t('fish', -2, 15)] },
    { name: 'The Royal Rink', foe: 'king', miss: 0.55, theme: 2, tip: 'The King has never lost', things: [ball(8, 2, 1.6), t('slick', -1.5, 13), blow(1.4, 13, -1.6), t('drum', -1.7, 24.4), t('drum', 1.7, 24.4), t('rock', 0, 16.4), t('fish', -1.2, 16.5), t('fish', 1.2, 16.5)] }
  ];

  function newSheet(rink) { return { rink: rink, stones: [], fish: rink.things.filter(function (o) { return o.kind === 'fish'; }).map(function () { return true; }), sweep: 0, steer: 0, t: 0, events: [] }; }

  // power 0..1, angle in radians from straight ahead (right is +)
  function slide(sh, team, kind, angle, power) {
    var k = KINDS[kind], v = V0 + V1 * Math.max(0, Math.min(1, power));
    angle = Math.max(-TURN, Math.min(TURN, angle));
    var s = { team: team, kind: kind, r: k.r, m: k.m, ice: k.ice, x: 0, z: 0, vx: Math.sin(angle) * v, vz: Math.cos(angle) * v, curl: angle ? -Math.sign(angle) * k.curl : 0, live: true, thrown: true, bumped: false, spin: 0 };
    sh.stones.push(s); sh.sweep = sh.steer = 0;
    return s;
  }
  function moving(sh) { return sh.stones.some(function (s) { return s.live && (s.vx || s.vz); }); }

  function step(sh, dt) {
    var st = sh.stones, i, j, s, o, d, dx, dz, v, things = sh.rink.things;
    sh.t += dt;
    for (i = 0; i < st.length; i++) {
      s = st[i];
      if (!s.live || (!s.vx && !s.vz)) continue;
      v = Math.sqrt(s.vx * s.vx + s.vz * s.vz);
      var slow = ICE * s.ice, rub = s.thrown && !s.bumped && s.z > 1.5 ? sh.sweep : 0, fish = 0;
      for (j = 0; j < things.length; j++) {
        o = things[j]; dx = s.x - where(o, sh.t); dz = s.z - o.z; d = Math.sqrt(dx * dx + dz * dz);
        if (o.kind === 'snow' && d < o.r) slow *= 2.1;
        else if (o.kind === 'slick' && d < o.r) slow *= 0.3;
        else if (o.kind === 'blow' && d < o.r) s.vx += o.push * dt;
        else if (o.kind === 'ball' && d < o.r + s.r) {
          var roll = Math.cos(sh.t * o.pace + o.from) * o.far * o.pace, hit = (s.vx - roll) * dx / d + s.vz * dz / d;
          dx /= d; dz /= d; s.x = where(o, sh.t) + dx * (o.r + s.r); s.z = o.z + dz * (o.r + s.r);
          if (hit < 0) { s.vx -= 1.6 * hit * dx; s.vz -= 1.6 * hit * dz; s.bumped = true; sh.events.push({ type: 'bump', x: s.x - dx * s.r, z: s.z - dz * s.r, hard: Math.min(1, -hit / 7), a: s }); }
        }
        else if (o.kind === 'drum' && d < o.r + s.r) {
          dx /= d; dz /= d; s.x = o.x + dx * (o.r + s.r); s.z = o.z + dz * (o.r + s.r);
          var into = s.vx * dx + s.vz * dz;
          if (into < 0) { var kick = -into * 1.95 + 0.9 / Math.sqrt(s.m); s.vx += kick * dx; s.vz += kick * dz; s.bumped = true; sh.events.push({ type: 'bump', drum: o, x: s.x - dx * s.r, z: s.z - dz * s.r, hard: Math.min(1, -into / 6 + 0.2), a: s }); }
        }
        else if (o.kind === 'hole' && d < o.r) { s.live = false; sh.events.push({ type: 'splash', s: s, x: o.x, z: o.z }); }
        else if (o.kind === 'rock' && d < o.r + s.r) {
          dx /= d; dz /= d; s.x = o.x + dx * (o.r + s.r); s.z = o.z + dz * (o.r + s.r);
          var n = s.vx * dx + s.vz * dz;
          if (n < 0) { s.vx -= 1.7 * n * dx; s.vz -= 1.7 * n * dz; s.bumped = true; sh.events.push({ type: 'bump', x: s.x - dx * s.r, z: s.z - dz * s.r, hard: Math.min(1, -n / 7), a: s }); }
        }
        if (o.kind === 'fish') { if (sh.fish[fish] && d < o.r + s.r) { sh.fish[fish] = false; sh.events.push({ type: 'fish', x: o.x, z: o.z, s: s }); } fish++; }
      }
      if (!s.live) continue;
      slow *= 1 - 0.36 * rub;
      var bend = (s.bumped ? 0 : s.curl) + (sh.rink.wind || 0) + rub * sh.steer * 0.85, k = Math.max(0, 1 - slow * dt / v);
      s.vx = s.vx * k + bend * dt; s.vz *= k;
      s.x += s.vx * dt; s.z += s.vz * dt; s.spin += (s.curl * 5 + s.vx) * dt;
      if (Math.abs(s.x) > SIDE - s.r) {                 // the snowbanks are soft
        s.x = Math.sign(s.x) * (SIDE - s.r);
        if (Math.abs(s.vx) > 0.6) sh.events.push({ type: 'bump', x: Math.sign(s.x) * SIDE, z: s.z, hard: Math.min(1, Math.abs(s.vx) / 5), a: s, soft: true });
        s.vx *= -0.45; s.bumped = true;
      }
      if (s.z > BACK) { s.live = false; sh.events.push({ type: 'splash', s: s, x: s.x, z: BACK + 0.4 }); continue; }
      if (s.vx * s.vx + s.vz * s.vz < 0.0036) {
        s.vx = s.vz = 0;
        if (s.z < SHORT) { s.live = false; sh.events.push({ type: 'short', s: s }); }
      }
    }
    for (i = 0; i < st.length; i++) for (j = i + 1; j < st.length; j++) {
      var a = st[i], b = st[j];
      if (!a.live || !b.live || (!a.vx && !a.vz && !b.vx && !b.vz)) continue;
      dx = b.x - a.x; dz = b.z - a.z; d = Math.sqrt(dx * dx + dz * dz);
      var gap = d - a.r - b.r;
      if (gap >= 0 || !d) continue;
      dx /= d; dz /= d; var m = a.m + b.m;
      a.x += dx * gap * b.m / m; a.z += dz * gap * b.m / m; b.x -= dx * gap * a.m / m; b.z -= dz * gap * a.m / m;
      v = (a.vx - b.vx) * dx + (a.vz - b.vz) * dz;
      if (v <= 0) continue;
      var p = 1.82 * v / m;
      a.vx -= p * b.m * dx; a.vz -= p * b.m * dz; b.vx += p * a.m * dx; b.vz += p * a.m * dz;
      a.bumped = b.bumped = true;
      sh.events.push({ type: 'bump', x: a.x + dx * a.r, z: a.z + dz * a.r, hard: Math.min(1, v / 7), a: a, b: b });
    }
  }
  function dist(s) { return Math.sqrt(s.x * s.x + (s.z - HOUSE) * (s.z - HOUSE)); }
  // { team, n, stones } for the round as it lies; team -1 when nobody is on the rings
  function count(sh) {
    var on = sh.stones.filter(function (s) { return s.live && dist(s) < RING + s.r; }).sort(function (a, b) { return dist(a) - dist(b); });
    if (!on.length) return { team: -1, n: 0, stones: [] };
    var got = [];
    for (var i = 0; i < on.length && on[i].team === on[0].team; i++) got.push(on[i]);
    return { team: on[0].team, n: got.length, stones: got };
  }

  // ---------- the other team ----------
  function copy(sh) { return { rink: sh.rink, stones: sh.stones.map(function (s) { return Object.assign({}, s); }), fish: sh.fish.slice(), sweep: 0, steer: 0, t: sh.t, events: [] }; }
  function worth(sh, team) {
    var c = count(sh), v = c.team < 0 ? 0 : (c.team === team ? 1 : -1) * c.n * 10;
    sh.stones.forEach(function (s) { if (s.live) v += (s.team === team ? 1 : -1.1) * Math.max(0, 4 - dist(s)); });
    return v;
  }
  function tryOut(sh, team, kind, angle, power, t) {
    var c = copy(sh), n = 0; c.t = t;
    slide(c, team, kind, angle, power);
    while (moving(c) && n++ < 1500) step(c, STEP * 1.5);
    return worth(c, team);
  }
  function wobble(rand) { return rand() + rand() + rand() - 1.5; }       // about -1.5..1.5, mostly near 0
  // Thinks a little at a time so the picture never stops: call .next() until .done, then .best.
  function thinker(sh, team, kinds, miss, rand) {
    var todo = [], best = null, t0 = sh.t;      // snowballs roll on while it thinks: the plan is for the moment it began
    kinds.slice(0, 2).forEach(function (kind) {
      var mid = needed(kind);
      for (var a = -4; a <= 4; a++) (sh.rink.things.some(function (o) { return o.kind === 'slick'; }) ? [-0.36, -0.24, -0.13, -0.05, 0.03, 0.28] : [-0.05, 0, 0.05, 0.28]).forEach(function (p) { todo.push({ kind: kind, angle: a * 0.026 - (sh.rink.wind || 0) * 0.17 + (KINDS[kind].curl && a ? Math.sign(a) * 0.05 : 0), power: mid + p + (rand() - 0.5) * 0.02 }); });
    });
    return {
      done: false, best: null, t0: t0,
      next: function () {
        var c = todo.pop();
        if (!c) {
          this.done = true;
          this.best = { kind: best.kind, angle: best.angle + wobble(rand) * 0.014 * miss, power: Math.max(0.05, Math.min(1, best.power + wobble(rand) * 0.035 * miss)) };
          return;
        }
        var v = tryOut(sh, team, c.kind, c.angle, c.power, t0) - (c.power > 0.6 ? 0.5 : 0);
        if (!best || v > best.v) { best = c; best.v = v; }
      }
    };
  }
  // The power that stops a penguin in the middle of the rings with no sweeping.
  function needed(kind) { return (Math.sqrt(2 * ICE * KINDS[kind].ice * HOUSE) - V0) / V1; }

  function stars(margin) { return margin >= 4 ? 3 : margin >= 2 ? 2 : margin > 0 ? 1 : 0; }
  function points(margin, fish) { return margin > 0 ? 100 + Math.min(8, margin) * 25 + fish * 10 : 0; }

  var api = { SIDE: SIDE, HOUSE: HOUSE, RING: RING, BACK: BACK, SHORT: SHORT, STEP: STEP, TURN: TURN, KINDS: KINDS, TEAM: TEAM, RINKS: RINKS, newSheet: newSheet, slide: slide, moving: moving, step: step,
    dist: dist, count: count, thinker: thinker, needed: needed, stars: stars, points: points, where: where, lap: lap };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
