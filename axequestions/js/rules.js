/* Axe Questions Later: the rules, without any drawing (tests/rules.test.js, tools/bot.js).
 *
 * By day a beaver chops, mines and picks on an island. Everything that was taken holds a grudge: at night it
 * comes back as a ghost, right where it stood. So the player decides how hard the night gets.
 *
 * Points, made to be fair on the leaderboard (see "Points" in README.md):
 *   - only ghosts put to rest and nights lived through give points, never loot, coins or lucky finds
 *   - every island has the same number of everything at the same distance from the fire
 *   - every gift is a choice of three, dealt from a pack that shows each gift equally often */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  var ISLAND = 860, DAY = 45, NIGHT = 42, SPEED = 172, STOMP = 135;
  // hp: hits with the first axe. gives/n: what it leaves. need: lowest axe that bites.
  var THINGS = {
    tree: { r: 22, hp: 4, gives: 'wood', n: 3 },
    rock: { r: 24, hp: 5, gives: 'stone', n: 3 },
    bush: { r: 19, hp: 2, gives: 'berry', n: 2 },
    crystal: { r: 22, hp: 9, gives: 'crystal', n: 2, need: 3 }
  };
  // How many of each there are in the three rings around the fire: the same on every island.
  var RINGS = [
    { from: 130, to: 330, tree: 10, rock: 6, bush: 4, crystal: 0 },
    { from: 330, to: 570, tree: 14, rock: 10, bush: 7, crystal: 2 },
    { from: 570, to: 800, tree: 16, rock: 12, bush: 8, crystal: 6 }
  ];
  var CHESTS = [240, 420, 470, 690, 740];                     // their distances from the fire
  var GHOSTS = {
    tree: { r: 24, hp: 4, speed: 66, points: 10, coins: 1 },
    rock: { r: 24, hp: 7, speed: 48, points: 15, coins: 2 },    // stops, shakes, then rolls straight ahead
    bush: { r: 13, hp: 1, speed: 112, points: 3, coins: 0.34, many: 3 },
    crystal: { r: 21, hp: 6, speed: 52, points: 25, coins: 3 }, // keeps away and shoots
    wisp: { r: 15, hp: 2, speed: 84, points: 5, coins: 0.5 },   // from the sea, comes every night whatever you did
    oak: { r: 48, hp: 34, speed: 38, points: 150, coins: 12 }   // every fourth night
  };
  var GIFTS = {
    hands: { name: 'Quick paws', text: 'Swing 15% faster', max: 5 },
    boots: { name: 'Bouncy boots', text: 'Walk 8% faster', max: 5 },
    heart: { name: 'Spare heart', text: '+1 heart, and a full rest', max: 6 },
    handle: { name: 'Long handle', text: 'Reach 15% further', max: 4 },
    acorn: { name: 'Lucky acorn', text: 'Every 6th hit is triple', max: 4 },
    teeth: { name: 'Beaver teeth', text: 'Chop 40% faster', max: 4 },
    jam: { name: 'Jam sandwich', text: 'A heart back every 14 ghosts', max: 4 },
    boomer: { name: 'Boomeraxe', text: 'Throws a spare axe by itself', max: 5 },
    sorry: { name: 'Sorry card', text: 'Every 5th thing you take forgives you', max: 3 },
    lamp: { name: 'Big lantern', text: 'The fire burns longer and wider', max: 3 },
    bark: { name: 'Bark vest', text: 'Safe for longer after a hit', max: 4 }
  };
  var IDS = Object.keys(GIFTS);

  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function near(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function newGame(seed) {
    var g = {
      seed: seed, rand: rng(seed), luck: rng(seed ^ 0x5bd1e995), t: 0, day: 1, night: false, clock: DAY, over: false, score: 0, nights: 0,
      p: { x: 0, y: 62, vx: 0, vy: 0, face: 0, hp: 5, max: 5, safe: 0, cool: 0, swing: 0, hits: 0, throwIn: 2 },
      wood: 0, stone: 0, berry: 0, crystal: 0, coins: 0, axe: 1, throwers: [], fire: 0.6,
      things: [], stumps: [], ghosts: [], shots: [], chests: [], rise: [], riseIn: 0, wisps: 0,
      gifts: {}, pack: [], offer: null, offers: 0, opened: 0, taken: 0, rested: 0, hurt: 0, tonight: count0(), events: [], id: 1
    };
    IDS.forEach(function (k) { g.gifts[k] = 0; });
    CHESTS.forEach(function (d, i) { place(g, d, d, g.chests, { r: 20, open: false, ring: d }, (i + g.rand() * 0.5) / CHESTS.length * TAU * 2); });
    fill(g, true);
    return g;
  }
  function count0() { return { tree: 0, rock: 0, bush: 0, crystal: 0 }; }
  function free(g, x, y, gap) {
    function clear(o) { return Math.hypot(o.x - x, o.y - y) > gap; }
    return g.things.every(clear) && g.chests.every(clear) && g.stumps.every(clear) && g.throwers.every(clear);
  }
  function place(g, from, to, list, o, angle) {
    for (var i = 0; i < 60; i++) {
      var a = angle !== undefined && i < 8 ? angle + (g.rand() - 0.5) * 0.4 : g.rand() * TAU, d = Math.sqrt(from * from + g.rand() * (to * to - from * from));
      o.x = Math.cos(a) * d; o.y = Math.sin(a) * d;
      if (free(g, o.x, o.y, i < 40 ? 66 : 50)) break;
    }
    list.push(o); return o;
  }
  // Puts back whatever is missing in each ring. Every new day the things are a little tougher.
  function fill(g, first) {
    RINGS.forEach(function (ring, n) {
      Object.keys(THINGS).forEach(function (kind) {
        var have = g.things.filter(function (o) { return o.kind === kind && o.ring === n; }).length;
        for (var i = have; i < ring[kind]; i++) {
          var hp = THINGS[kind].hp * (1 + 0.16 * (g.day - 1));
          place(g, ring.from, ring.to, g.things, { id: g.id++, kind: kind, ring: n, r: THINGS[kind].r, hp: hp, full: hp, born: first ? 1 : 0, shake: 0 }, first ? (i + g.rand()) / ring[kind] * TAU + n : undefined);
        }
      });
    });
  }

  // ---------- what things cost ----------
  function costs(g) {
    var a = g.axe, t = g.throwers.length;
    return {
      axe: a < 4 ? { wood: 2 + a * 3, stone: a * 3 } : { wood: 2 + a * 3, stone: a * 3, crystal: (a - 3) * 2 },
      fire: { wood: 3 }, pie: { berry: 4 }, thrower: { wood: 6 + t * 4, stone: 4 + t * 4 }
    };
  }
  function can(g, what) {
    var c = costs(g)[what];
    if (what === 'fire' && g.fire > 0.95 || what === 'pie' && g.p.hp >= g.p.max || what === 'thrower' && g.throwers.length >= 5) return false;
    return !g.over && Object.keys(c).every(function (k) { return g[k] >= c[k]; });
  }
  function make(g, what) {
    if (!can(g, what)) return false;
    var c = costs(g)[what]; Object.keys(c).forEach(function (k) { g[k] -= c[k]; });
    if (what === 'axe') g.axe++;
    if (what === 'fire') g.fire = Math.min(1, g.fire + 0.35);
    if (what === 'pie') g.p.hp = Math.min(g.p.max, g.p.hp + 2);
    if (what === 'thrower') g.throwers.push({ x: g.p.x, y: g.p.y + 4, r: 18, cool: 0.5, a: 0 });
    g.events.push({ type: 'make', what: what }); return true;
  }
  function damage(g) { return Math.pow(1.42, g.axe - 1); }
  function reach(g) { return 58 * (1 + 0.15 * g.gifts.handle); }
  function pace(g) { return 0.42 / (1 + 0.15 * g.gifts.hands); }
  function light(g) { return g.fire <= 0 ? 0 : (90 + 150 * g.fire) * (1 + 0.15 * g.gifts.lamp); }
  function price(g) { return 6 + 5 * g.opened; }
  // Ghosts get tougher faster and faster, so every round ends however good the axe is.
  function hard(g) { var n = g.day - 1; return Math.pow(1.34, n) * Math.pow(1.022, n * n); }

  // ---------- gifts ----------
  function deal(g, from) {
    var three = [], left = IDS.filter(function (k) { return g.gifts[k] < GIFTS[k].max; });
    if (!left.length) return;
    while (three.length < Math.min(3, left.length)) {
      if (!g.pack.length) { g.pack = IDS.slice(); for (var i = g.pack.length - 1; i > 0; i--) { var j = Math.floor(g.luck() * (i + 1)), k = g.pack[i]; g.pack[i] = g.pack[j]; g.pack[j] = k; } }
      var id = g.pack.pop();
      if (left.indexOf(id) >= 0 && three.indexOf(id) < 0) three.push(id);
    }
    g.offer = { ids: three, from: from }; g.offers++;
    g.events.push({ type: 'offer', from: from });
  }
  function choose(g, i) {
    if (!g.offer) return;
    var id = g.offer.ids[i]; g.gifts[id]++; g.offer = null;
    if (id === 'heart') { g.p.max++; g.p.hp = g.p.max; }
    g.events.push({ type: 'gift', id: id });
  }

  // ---------- taking things ----------
  // What the beaver would chop now: the closest thing within reach.
  function target(g) {
    var best = null, d0 = 1e9;
    for (var i = 0; i < g.things.length; i++) { var o = g.things[i], d = near(o, g.p) - o.r; if (d < 34 && d < d0) { d0 = d; best = o; } }
    return best;
  }
  function chop(g, o) {
    var p = g.p, T = THINGS[o.kind];
    p.cool = pace(g); p.swing = 1; p.face = Math.atan2(o.y - p.y, o.x - p.x); o.shake = 1;
    if (T.need > g.axe) { g.events.push({ type: 'clink', x: o.x, y: o.y, need: T.need }); return; }
    o.hp -= damage(g) * (1 + 0.4 * g.gifts.teeth);
    g.events.push({ type: 'chop', kind: o.kind, x: o.x, y: o.y });
    if (o.hp > 0.001) return;
    g.things.splice(g.things.indexOf(o), 1); g[T.gives] += T.n; g.taken++;
    var every = [0, 5, 3, 2][g.gifts.sorry], fine = every && g.taken % every === 0;
    g.events.push({ type: 'take', kind: o.kind, x: o.x, y: o.y, gives: T.gives, n: T.n, sorry: !!fine });
    if (fine) return;
    if (g.night) spawn(g, o.kind, o.x, o.y); else { g.tonight[o.kind]++; g.stumps.push({ kind: o.kind, x: o.x, y: o.y }); }
  }

  // ---------- ghosts ----------
  function spawn(g, kind, x, y) {
    var G = GHOSTS[kind], n = G.many || 1;
    for (var i = 0; i < n; i++) {
      var hp = G.hp * hard(g);
      g.ghosts.push({ id: g.id++, kind: kind, x: x + (i ? Math.cos(i * 2.1) * 20 : 0), y: y + (i ? Math.sin(i * 2.1) * 20 : 0), r: G.r, hp: hp, full: hp, up: 0, mode: 'walk', wait: 1.2 + g.luck() * 1.4, dx: 0, dy: 0, kx: 0, ky: 0, hot: 0, wob: g.luck() * TAU });
    }
    g.events.push({ type: 'rise', kind: kind, x: x, y: y });
  }
  function hitGhost(g, o, much, big) {
    if (o.hp <= 0) return;
    o.hp -= much; o.hot = 0.12;
    g.events.push({ type: 'hit', x: o.x, y: o.y, big: big, kind: o.kind });
    if (o.hp > 0) return;
    var G = GHOSTS[o.kind], pts = G.points * g.day, before = g.rested;
    g.score += pts; g.rested++; g.coins += G.coins;
    if (g.gifts.jam) { var each = Math.ceil(14 / g.gifts.jam); if (Math.floor(g.rested / each) > Math.floor(before / each)) g.p.hp = Math.min(g.p.max, g.p.hp + 1); }
    g.events.push({ type: 'rest', x: o.x, y: o.y, kind: o.kind, points: pts });
  }
  function hurt(g, much, x, y) {
    var p = g.p; if (p.safe > 0 || g.over) return;
    p.hp -= much; p.safe = 0.9 + 0.35 * g.gifts.bark; g.hurt++;
    var a = Math.atan2(p.y - y, p.x - x); p.kx = Math.cos(a) * 260; p.ky = Math.sin(a) * 260;
    g.events.push({ type: 'hurt' });
    if (p.hp <= 0) { p.hp = 0; g.over = true; g.events.push({ type: 'over' }); }
  }
  // Faster too: from about night 12 on nobody can just run away until morning.
  function brisk(g) { var n = g.day - 1; return 1 + 0.04 * n + 0.007 * n * n; }
  function bite(g) { return 1 + Math.floor((g.day - 1) / 5); }

  function moveGhost(g, o, dt) {
    var p = g.p, G = GHOSTS[o.kind], dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1;
    o.hot = Math.max(0, o.hot - dt); o.wob += dt * 6;
    if (o.up < 1) { o.up = Math.min(1, o.up + dt * 1.6); return; }            // climbing out of the ground
    var lit = Math.hypot(o.x, o.y) < light(g), v = G.speed * brisk(g) * (lit ? 0.55 : 1), wx = dx / d, wy = dy / d;
    o.lit = lit; o.wait -= dt;
    if (o.kind === 'rock') {
      if (o.mode === 'walk' && o.wait < 0 && d < 260) { o.mode = 'aim'; o.wait = 0.65; o.dx = wx; o.dy = wy; g.events.push({ type: 'aim', x: o.x, y: o.y }); }
      else if (o.mode === 'aim') { v = 0; if (o.wait < 0) { o.mode = 'roll'; o.wait = 0.75; } }
      else if (o.mode === 'roll') { v = 380; wx = o.dx; wy = o.dy; if (o.wait < 0) { o.mode = 'walk'; o.wait = 2.2; } }
    } else if (o.kind === 'crystal') {
      if (d < 170) { wx = -wx; wy = -wy; } else if (d < 230) v = 0;
      if (o.wait < 0 && d < 330) { o.wait = 2.6; g.shots.push({ kind: 'spark', x: o.x, y: o.y, vx: dx / d * 175, vy: dy / d * 175, life: 2.4 }); g.events.push({ type: 'spark', x: o.x, y: o.y }); }
    } else if (o.kind === 'oak') {
      if (o.mode === 'walk' && o.wait < 0 && d < STOMP - 20) { o.mode = 'aim'; o.wait = 0.95; g.events.push({ type: 'aim', x: o.x, y: o.y, big: true }); }
      else if (o.mode === 'aim') { v = 0; if (o.wait < 0) { o.mode = 'walk'; o.wait = 2.4; g.events.push({ type: 'stomp', x: o.x, y: o.y }); if (d < STOMP) hurt(g, bite(g), o.x, o.y); } }
    } else { var s = Math.sin(o.wob * 0.5) * 0.35; wx += -dy / d * s; wy += dx / d * s; }
    o.x += (wx * v + o.kx) * dt; o.y += (wy * v + o.ky) * dt; o.kx *= 1 - 7 * dt; o.ky *= 1 - 7 * dt;
    if (d < o.r + 13) hurt(g, bite(g), o.x, o.y);
  }
  function apart(g) {
    var L = g.ghosts, i, j;
    for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++) {
      var a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * 0.8;
      if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
      var d = Math.hypot(dx, dy) || 1; if (d < m) { var k = (m - d) / d * 0.25; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
    }
  }
  function closest(g, at, far) {
    var best = null; g.ghosts.forEach(function (o) { var d = near(o, at) - o.r; if (o.hp > 0 && o.up > 0.5 && d < far) { far = d; best = o; } }); return best;
  }

  // ---------- day and night ----------
  function dusk(g) {
    g.night = true; g.clock = NIGHT; g.scratch = g.hurt;
    g.rise = g.stumps.slice(); g.stumps = [];
    for (var i = g.rise.length - 1; i > 0; i--) { var j = Math.floor(g.luck() * (i + 1)), k = g.rise[i]; g.rise[i] = g.rise[j]; g.rise[j] = k; }
    for (i = 0; i < 1 + 2 * g.day; i++) g.rise.splice(Math.floor(g.luck() * (g.rise.length + 1)), 0, { kind: 'wisp' });
    if (g.day % 4 === 0) g.rise.splice(Math.floor(g.rise.length / 3), 0, { kind: 'oak' });
    g.riseIn = 1; g.gap = Math.min(1.3, 24 / g.rise.length); g.total = g.rise.length;
    g.events.push({ type: 'dusk', day: g.day, boss: g.day % 4 === 0 });
  }
  function dawn(g) {
    var clean = g.hurt === g.scratch, pts = 50 * g.day, extra = clean ? 25 * g.day : 0;
    g.ghosts.forEach(function (o) { g.events.push({ type: 'fade', x: o.x, y: o.y, kind: o.kind }); });
    g.ghosts = []; g.shots = []; g.rise = []; g.score += pts + extra; g.nights += pts + extra;
    g.events.push({ type: 'dawn', day: g.day, points: pts, extra: extra });
    g.day++; g.night = false; g.clock = DAY; g.fire = Math.max(0.25, g.fire); g.tonight = count0();
    g.p.hp = Math.min(g.p.max, g.p.hp + 1); fill(g);
    // opened chests come back at the same distance from the fire
    g.chests.filter(function (c) { return c.open; }).slice(0, 2).forEach(function (c) { g.chests.splice(g.chests.indexOf(c), 1); place(g, c.ring, c.ring, g.chests, { r: 20, open: false, ring: c.ring }); });
    deal(g, 'dawn');
  }

  // One step. ix, iy: where the player pulls, at most 1 long.
  function step(g, dt, ix, iy) {
    if (g.over || g.offer) return;
    var p = g.p, i, o, d, pull = Math.hypot(ix, iy);
    g.t += dt; g.clock -= dt; p.safe = Math.max(0, p.safe - dt); p.cool -= dt; p.swing = Math.max(0, p.swing - dt * 4);
    // walking
    var v = SPEED * (1 + 0.08 * g.gifts.boots);
    p.vx = ix * v; p.vy = iy * v; p.kx = (p.kx || 0) * (1 - 8 * dt); p.ky = (p.ky || 0) * (1 - 8 * dt);
    p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
    if (pull > 0.2) p.face = Math.atan2(iy, ix);
    var push = null;
    function solid(q, r) { var dx = p.x - q.x, dy = p.y - q.y, e = Math.hypot(dx, dy) || 1, m = r + 13; if (e < m) { p.x = q.x + dx / e * m; p.y = q.y + dy / e * m; if (pull > 0.2 && (-dx * ix - dy * iy) / e / pull > 0.6) push = q; } }
    for (i = 0; i < g.things.length; i++) { o = g.things[i]; o.born = Math.min(1, o.born + dt * 1.5); o.shake = Math.max(0, o.shake - dt * 4); solid(o, o.r * 0.8); }
    for (i = 0; i < g.chests.length; i++) solid(g.chests[i], 18);
    solid({ x: 0, y: 0 }, 24);
    d = Math.hypot(p.x, p.y); if (d > ISLAND) { p.x *= ISLAND / d; p.y *= ISLAND / d; }
    // chests open by themselves when there are coins enough
    for (i = 0; i < g.chests.length; i++) {
      o = g.chests[i]; o.near = !o.open && near(o, p) < 58;
      if (o.near && Math.floor(g.coins + 1e-6) >= price(g)) { g.coins -= price(g); g.opened++; o.open = true; o.near = false; g.events.push({ type: 'chest', x: o.x, y: o.y }); deal(g, 'chest'); return; }
    }
    // the axe swings by itself: always at ghosts, at other things only when the player stands still or walks into them
    var foe = closest(g, p, reach(g));
    if (p.cool <= 0 && foe) {
      var a = Math.atan2(foe.y - p.y, foe.x - p.x), big = false; p.face = a; p.cool = pace(g); p.swing = 1; p.hits++;
      if (g.gifts.acorn) big = p.hits % [6, 5, 4, 3][g.gifts.acorn - 1] === 0;
      g.events.push({ type: 'swing' });
      g.ghosts.slice().forEach(function (q) {
        var e = near(q, p), turn = Math.atan2(Math.sin(Math.atan2(q.y - p.y, q.x - p.x) - a), Math.cos(Math.atan2(q.y - p.y, q.x - p.x) - a));
        if (q.up < 0.5 || e - q.r > reach(g) || Math.abs(turn) > 1.25) return;
        hitGhost(g, q, damage(g) * (big ? 3 : 1), big);
        var k = q.kind === 'oak' ? 20 : q.mode === 'roll' ? 60 : 210; q.kx += (q.x - p.x) / e * k; q.ky += (q.y - p.y) / e * k;
      });
    } else if (p.cool <= 0 && !foe && (pull < 0.2 || push)) { o = push && push.kind ? push : target(g); if (o) chop(g, o); }
    if (g.gifts.boomer) {
      p.throwIn -= dt; foe = p.throwIn <= 0 && closest(g, p, 260);
      if (foe) { p.throwIn = 2.2 / (0.6 + 0.4 * g.gifts.boomer); g.shots.push({ kind: 'axe', x: p.x, y: p.y, to: foe, much: damage(g) * 1.2, life: 2, v: 430 }); g.events.push({ type: 'throw' }); }
    }
    g.throwers.forEach(function (t) {
      t.cool -= dt; if (t.cool > 0) return;
      var q = closest(g, t, 240); if (!q) return;
      t.cool = 1; t.a = Math.atan2(q.y - t.y, q.x - t.x); g.shots.push({ kind: 'cone', x: t.x, y: t.y - 14, to: q, much: damage(g) * 0.7, life: 2, v: 360 }); g.events.push({ type: 'cone', x: t.x, y: t.y });
    });
    // shots
    for (i = g.shots.length - 1; i >= 0; i--) {
      var s = g.shots[i]; s.life -= dt;
      if (s.to) {
        d = near(s, s.to) || 1;
        if (s.to.hp <= 0) s.life = 0;
        else if (d < s.v * dt + s.to.r * 0.6) { hitGhost(g, s.to, s.much); s.life = 0; }
        else { s.x += (s.to.x - s.x) / d * s.v * dt; s.y += (s.to.y - s.y) / d * s.v * dt; }
      } else { s.x += s.vx * dt; s.y += s.vy * dt; if (near(s, p) < 21) { hurt(g, 1, s.x, s.y); s.life = 0; } }
      if (s.life <= 0) g.shots.splice(i, 1);
    }
    if (g.night) {
      g.fire = Math.max(0, g.fire - dt / (46 * (1 + 0.25 * g.gifts.lamp)));
      g.riseIn -= dt;
      if (g.rise.length && g.riseIn <= 0) {
        o = g.rise.shift(); g.riseIn = g.gap;
        if (o.kind === 'wisp' || o.kind === 'oak') { var w = g.luck() * TAU, far = Math.min(ISLAND + 20, 430); spawn(g, o.kind, p.x + Math.cos(w) * far, p.y + Math.sin(w) * far); }
        else spawn(g, o.kind, o.x, o.y);
      }
      for (i = 0; i < g.ghosts.length && !g.over; i++) moveGhost(g, g.ghosts[i], dt);
      g.ghosts = g.ghosts.filter(function (q) { return q.hp > 0; }); apart(g);
      if (!g.over && (g.clock <= 0 || !g.rise.length && !g.ghosts.length)) dawn(g);
    } else if (g.clock <= 0) dusk(g);
  }

  // ---------- a computer player: the title screen and tools/bot.js ----------
  // o.greed: how many things to take per day (and night). o.dodge: 0 to 1, how often it steps out of the way.
  var LIKES = ['heart', 'hands', 'boomer', 'handle', 'jam', 'acorn', 'boots', 'bark', 'teeth', 'lamp', 'sorry'];
  function bot(g, o) {
    var p = g.p, b = g.bot || (g.bot = { day: 0 }), go = null, x = 0, y = 0, c = costs(g);
    if (g.offer) { var best = 0; g.offer.ids.forEach(function (id, i) { if (LIKES.indexOf(id) < LIKES.indexOf(g.offer.ids[best])) best = i; }); choose(g, o.pick === 'first' ? 0 : best); return [0, 0]; }
    if (b.day !== g.day) { b.day = g.day; b.start = g.taken; }
    if (p.hp <= p.max - 2) make(g, 'pie');
    if (!o.dull) { make(g, 'axe'); if (g.axe > 2) make(g, 'thrower'); if (g.night && g.fire < 0.5) make(g, 'fire'); }
    function toward(q, k) { var d = near(q, p) || 1; x += (q.x - p.x) / d * k; y += (q.y - p.y) / d * k; return d; }
    if (g.night) {
      var close = g.ghosts.filter(function (q) { return near(q, p) - q.r < 95 && q.up > 0.4; }), foe = closest(g, p, 700), careful = Math.floor(g.t * 1.4 + g.seed) % 10 < o.dodge * 10;
      if (careful) {
        close.forEach(function (q) { var d = near(q, p) - q.r; if (d < 40 || close.length > 3) toward(q, -45 / Math.max(12, d)); if (q.mode === 'aim' || q.mode === 'roll') { var s = q.kind === 'oak' ? 0 : 1.6; if (s) { x += -q.dy * s; y += q.dx * s; } else toward(q, -3); } });
        g.shots.forEach(function (s) { if (s.kind === 'spark' && near(s, p) < 100) { x += -s.vy / 175 * 1.2; y += s.vx / 175 * 1.2; } });
      }
      if (foe && near(foe, p) - foe.r > reach(g) * 0.75) toward(foe, 0.8);
      else if (!close.length && Math.hypot(p.x, p.y) > 110) toward({ x: 0, y: 0 }, 0.7);
      if (careful && Math.hypot(p.x, p.y) > 330) toward({ x: 0, y: 0 }, 0.8);
    } else {
      var chest = g.chests.filter(function (q) { return !q.open; }).sort(function (a, z) { return near(a, p) - near(z, p); })[0];
      if (chest && g.coins >= price(g)) go = chest;
      else if (g.taken - b.start < o.greed) {
        var want = p.hp < p.max - 1 && g.berry < 4 ? 'bush' : c.axe.crystal > g.crystal && g.axe >= 3 && g.clock > 15 ? 'crystal' : g.stone < c.axe.stone ? 'rock' : g.wood < c.axe.wood + 3 ? 'tree' : 'any', d0 = 1e9;
        g.things.forEach(function (q) { if (THINGS[q.kind].need > g.axe) return; var d = near(q, p) * (want === 'any' || q.kind === want ? 1 : 4); if (d < d0) { d0 = d; go = q; } });
        if (go && near(go, p) - go.r < 26) return [0, 0];
      } else if (Math.hypot(p.x, p.y) > 90) go = { x: 0, y: 0 };
      if (go) toward(go, 1);
    }
    var m = Math.hypot(x, y); return m < 0.05 ? [0, 0] : [x / Math.max(1, m), y / Math.max(1, m)];
  }

  var api = { ISLAND: ISLAND, DAY: DAY, NIGHT: NIGHT, STOMP: STOMP, THINGS: THINGS, RINGS: RINGS, GHOSTS: GHOSTS, GIFTS: GIFTS, CHESTS: CHESTS, rng: rng, newGame: newGame, step: step, target: target, costs: costs, can: can, make: make, choose: choose, deal: deal, damage: damage, reach: reach, light: light, price: price, bot: bot, spawn: spawn, dusk: dusk };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
