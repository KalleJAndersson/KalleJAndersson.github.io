/* Lamplight Point: game rules with no DOM, so Node can test and balance them.
   Run the tests with:   node lighthouse/tests/rules.test.js
   Run the balance bot:  node lighthouse/tools/sim.js */
(function (root) {
  'use strict';

  var W = 960, H = 600;
  var LIGHT = { x: 480, y: 520 };           // the lamp room
  var TAU = Math.PI * 2;

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrapAngle(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }

  /* ---------- the coast ----------
     Land is everything below coastY(x). The lighthouse stands on a headland in the middle,
     and each harbour is a cove that cuts into the land. */
  var HARBOURS = [
    { id: 'west', x: 120, y: 590 },
    { id: 'east', x: 842, y: 590 }
  ];
  var COVE_HALF = 38;  // half width of a harbour mouth
  function coastY(x) {
    var y = 552 - 62 * Math.exp(-Math.pow((x - LIGHT.x) / 72, 2));
    for (var i = 0; i < HARBOURS.length; i++) {
      var d = (x - HARBOURS[i].x) / COVE_HALF;
      y += 52 * Math.exp(-d * d * 1.6);
    }
    return y;
  }
  function inMouth(x, harbours) {
    for (var i = 0; i < harbours.length; i++) if (Math.abs(x - HARBOURS[harbours[i]].x) < COVE_HALF) return harbours[i];
    return -1;
  }

  /* ---------- ships ---------- */
  var SHIPS = {
    dinghy:   { r: 6,  speed: 24, toll: 3, turn: 2.2, name: { en: 'fishing boat', sv: 'fiskebåt' } },
    schooner: { r: 8,  speed: 30, toll: 5, turn: 1.7, name: { en: 'schooner', sv: 'skonare' } },
    steamer:  { r: 10, speed: 38, toll: 8, turn: 1.25, name: { en: 'steamer', sv: 'ångare' } }
  };

  /* ---------- the keeper's upgrades ---------- */
  var UPGRADES = [
    { id: 'tank',  max: 3, cost: [12, 22, 36], name: { en: 'Bigger oil tank', sv: 'Större oljetank' },
      info: { en: '+30% lamp oil each night.', sv: '+30 % lampolja varje natt.' } },
    { id: 'gears', max: 3, cost: [10, 20, 34], name: { en: 'Oiled gears', sv: 'Smorda kugghjul' },
      info: { en: 'The lens turns faster.', sv: 'Linsen vrider sig snabbare.' } },
    { id: 'lens',  max: 3, cost: [14, 26, 40], name: { en: 'Polished lens', sv: 'Polerad lins' },
      info: { en: 'The beam reaches further.', sv: 'Strålen når längre.' } },
    { id: 'horn',  max: 2, cost: [12, 26], name: { en: 'Brass foghorn', sv: 'Mässingsmistlur' },
      info: { en: 'The foghorn is ready sooner and carries further.', sv: 'Mistluren laddar snabbare och hörs längre.' } },
    { id: 'wick',  max: 2, cost: [16, 30], name: { en: 'Double wick', sv: 'Dubbel veke' },
      info: { en: 'Ships find their bearings faster in the light.', sv: 'Skeppen hittar rätt snabbare i ljuset.' } }
  ];
  function upgradeCost(id, level) {
    for (var i = 0; i < UPGRADES.length; i++) if (UPGRADES[i].id === id) return level < UPGRADES[i].max ? UPGRADES[i].cost[level] : null;
    return null;
  }

  /* ---------- nights ---------- */
  var NIGHTS = [
    { name: { en: 'A gentle squall', sv: 'En mild by' },       ships: 5,  gap: 10,  wind: 7,  rocks: 6,  fog: 0, flash: [22, 34], harbours: [0], mix: [1, 0, 0] },
    { name: { en: 'Rain on the glass', sv: 'Regn mot rutan' },  ships: 7,  gap: 8.0, wind: 10, rocks: 8,  fog: 0, flash: [20, 32], harbours: [0], mix: [0.6, 0.4, 0] },
    { name: { en: 'Sea fog', sv: 'Havsdimma' },                 ships: 8,  gap: 7.0, wind: 12, rocks: 10, fog: 2, flash: [26, 40], harbours: [0], mix: [0.5, 0.5, 0] },
    { name: { en: 'Two harbours', sv: 'Två hamnar' },           ships: 9,  gap: 6.5, wind: 15, rocks: 12, fog: 1, flash: [20, 30], harbours: [0, 1], mix: [0.4, 0.4, 0.2] },
    { name: { en: 'The autumn gale', sv: 'Höststormen' },       ships: 10, gap: 6.0, wind: 19, rocks: 13, fog: 1, flash: [14, 24], harbours: [0, 1], mix: [0.3, 0.4, 0.3] },
    { name: { en: 'Fog and freighters', sv: 'Dimma och lastfartyg' }, ships: 11, gap: 5.6, wind: 17, rocks: 13, fog: 3, flash: [22, 34], harbours: [0, 1], mix: [0.2, 0.4, 0.4] },
    { name: { en: 'The long dark', sv: 'Det långa mörkret' },   ships: 12, gap: 5.2, wind: 21, rocks: 15, fog: 2, flash: [30, 46], harbours: [0, 1], mix: [0.3, 0.3, 0.4] },
    { name: { en: 'The great storm', sv: 'Den stora stormen' }, ships: 14, gap: 4.8, wind: 24, rocks: 16, fog: 3, flash: [12, 20], harbours: [0, 1], mix: [0.3, 0.35, 0.35] }
  ];
  function nightConfig(n) {
    if (n < NIGHTS.length) return NIGHTS[n];
    var k = n - NIGHTS.length + 1, last = NIGHTS[NIGHTS.length - 1];
    return {
      name: { en: 'Winter storm ' + k, sv: 'Vinterstorm ' + k }, endless: true,
      ships: last.ships + k, gap: Math.max(3.6, last.gap - 0.15 * k), wind: Math.min(30, last.wind + k),
      rocks: Math.min(20, last.rocks + Math.ceil(k / 2)), fog: Math.min(4, last.fog + (k % 2)),
      flash: [14, 26], harbours: [0, 1], mix: [0.25, 0.35, 0.4]
    };
  }

  /* ---------- tuning ---------- */
  var T = {
    oil: 100, oilPerTank: 30,
    burn: 0.55, focusBurn: 2.2,             // oil per second
    turn: 1.5, turnPerGear: 0.55,           // radians per second
    range: 360, rangePerLens: 45, halfWidth: 0.2,
    focusRange: 1.35, focusWidth: 0.55, focusPower: 1.45, emptyRange: 0.45,
    hornCooldown: 12, hornPerLevel: 3, hornRange: 420, hornRangePerLevel: 80, hornBoost: 0.3,
    drain: 0.085, fogDrain: 2.2,            // bearings lost per second in the dark
    refill: 0.95, refillPerWick: 0.3,       // bearings gained per second in full light
    see: 150,                               // how far a lit ship's lookout can see rocks
    flashBoost: 0.2,
    raftTime: 11, raftNeed: 1.5,            // seconds a raft lasts, seconds of light to rescue it
    startBearings: 0.55
  };

  /* ---------- building a night ---------- */
  function placeRocks(r, count, harbours) {
    var rocks = [], tries = 0;
    while (rocks.length < count && tries < 4000) {
      tries++;
      var rad = 9 + r() * 15;
      var x = 50 + r() * (W - 100), y = 100 + r() * 360;
      if (y + rad > coastY(x) - 46) continue;
      if (Math.hypot(x - LIGHT.x, y - LIGHT.y) < 110 + rad) continue;
      var bad = false, i;
      for (i = 0; i < harbours.length; i++) {
        var h = HARBOURS[harbours[i]];
        if (Math.hypot(x - h.x, (y - coastY(h.x) + 20) * 1.4) < 90 + rad) bad = true;
      }
      for (i = 0; i < rocks.length && !bad; i++) {
        // leave a channel wide enough for the biggest ship between any two rocks
        if (Math.hypot(x - rocks[i].x, y - rocks[i].y) < rad + rocks[i].r + 54) bad = true;
      }
      if (bad) continue;
      var shape = [];
      for (i = 0; i < 9; i++) shape.push(0.75 + r() * 0.45);
      rocks.push({ x: x, y: y, r: rad, shape: shape, lit: 0 });
    }
    return rocks;
  }

  function createNight(n, upgrades, seed) {
    upgrades = upgrades || {};
    var cfg = nightConfig(n);
    var r = rng(seed === undefined ? (n + 1) * 7919 : seed);
    var lv = function (id) { return upgrades[id] || 0; };
    var windSide = r() < 0.5 ? -1 : 1;
    var s = {
      n: n, cfg: cfg, r: r, t: 0, done: false,
      oilMax: T.oil + T.oilPerTank * lv('tank'),
      turn: T.turn + T.turnPerGear * lv('gears'),
      range: T.range + T.rangePerLens * lv('lens'),
      hornCooldown: T.hornCooldown - T.hornPerLevel * lv('horn'),
      hornRange: T.hornRange + T.hornRangePerLevel * lv('horn'),
      refill: T.refill + T.refillPerWick * lv('wick'),
      beam: { a: -Math.PI / 2, focus: false, oil: 0 },
      horn: 0,
      wind: { x: windSide * cfg.wind * 0.55, y: cfg.wind * 0.85, gust: 1 },
      rocks: placeRocks(r, cfg.rocks, cfg.harbours),
      fogs: [], ships: [], rafts: [], events: [],
      spawnLeft: cfg.ships, spawnAt: 2.5,
      flashAt: cfg.flash[0] + r() * (cfg.flash[1] - cfg.flash[0]), flash: 0,
      saved: 0, wrecked: 0, rescued: 0, lostRafts: 0, coins: 0, nextId: 1
    };
    s.beam.oil = s.oilMax;
    for (var i = 0; i < cfg.fog; i++) {
      s.fogs.push({ x: r() * W, y: 140 + r() * 260, r: 80 + r() * 50, density: 0.55 + r() * 0.2, seed: r() * 100 });
    }
    return s;
  }

  function pickType(r, mix) {
    var x = r(), keys = ['dinghy', 'schooner', 'steamer'];
    for (var i = 0; i < 3; i++) { x -= mix[i]; if (x <= 0) return keys[i]; }
    return 'dinghy';
  }

  function spawnShip(s) {
    var r = s.r, type = pickType(r, s.cfg.mix), x, y;
    var edge = r();
    if (edge < 0.6) { x = 60 + r() * (W - 120); y = -14; }
    else if (edge < 0.8) { x = -14; y = 40 + r() * 200; }
    else { x = W + 14; y = 40 + r() * 200; }
    var hs = s.cfg.harbours, harbour = hs[0];
    if (hs.length > 1) {
      // usually the nearer harbour, sometimes the far one
      var near = Math.abs(x - HARBOURS[hs[0]].x) < Math.abs(x - HARBOURS[hs[1]].x) ? hs[0] : hs[1];
      harbour = r() < 0.75 ? near : (near === hs[0] ? hs[1] : hs[0]);
    }
    var h = HARBOURS[harbour];
    var ship = {
      id: s.nextId++, type: type, x: x, y: y, r: SHIPS[type].r,
      heading: Math.atan2(h.y - y, h.x - x), harbour: harbour,
      bearings: T.startBearings, known: {}, light: 0, lost: false, wobble: 0, age: 0, trail: []
    };
    s.ships.push(ship);
    s.events.push({ type: 'spawn', x: ship.x, y: ship.y, ship: ship });
    return ship;
  }

  /* ---------- light ---------- */
  function fogAt(s, x, y) {
    var f = 0;
    for (var i = 0; i < s.fogs.length; i++) {
      var g = s.fogs[i], d = Math.hypot(x - g.x, y - g.y) / g.r;
      if (d < 1) f = Math.max(f, g.density * (1 - d * d));
    }
    return f;
  }
  function beamShape(s) {
    var b = s.beam, range = s.range, half = T.halfWidth, power = 1;
    if (b.focus && b.oil > 0) { range *= T.focusRange; half *= T.focusWidth; power = T.focusPower; }
    if (b.oil <= 0) range *= T.emptyRange;
    return { range: range, half: half, power: power };
  }
  // how strongly the lamp lights a point, 0..~1.4
  function lightAt(s, x, y, shape) {
    shape = shape || beamShape(s);
    var dx = x - LIGHT.x, dy = y - LIGHT.y, d = Math.hypot(dx, dy);
    var glow = d < 70 ? 1 - d / 70 : 0;
    if (d > shape.range) return glow;
    var da = Math.abs(wrapAngle(Math.atan2(dy, dx) - s.beam.a));
    if (da > shape.half) return glow;
    var v = Math.pow(1 - da / shape.half, 0.6) * Math.pow(1 - d / shape.range, 0.45) * shape.power;
    // fog soaks up light along the ray
    if (s.fogs.length) {
      var through = 0;
      for (var k = 1; k <= 8; k++) through += fogAt(s, LIGHT.x + dx * k / 8, LIGHT.y + dy * k / 8);
      v *= Math.max(0, 1 - through / 8 * 1.6);
    }
    return Math.max(v, glow);
  }

  /* ---------- the night, step by step ----------
     input: { aim: radians or null, turn: -1..1 (keyboard), focus: bool, horn: bool } */
  function step(s, dt, input) {
    if (s.done) return s;
    input = input || {};
    s.t += dt;
    var i, j, ship, rock;

    // lens
    var b = s.beam, want = b.a;
    if (typeof input.aim === 'number') want = input.aim;
    if (input.turn) want = b.a + input.turn;
    want = wrapAngle(want);
    if (want > Math.PI / 2) want -= TAU;          // down and to the left counts as "past west"
    want = clamp(want, -Math.PI - 0.25, 0.25);
    var diff = want - b.a, maxTurn = s.turn * dt;
    b.a += clamp(diff, -maxTurn, maxTurn);
    b.focus = !!input.focus && b.oil > 0;
    if (b.oil > 0) b.oil = Math.max(0, b.oil - (b.focus ? T.focusBurn : T.burn) * dt);
    if (b.oil <= 0 && !b.empty) { b.empty = true; s.events.push({ type: 'empty' }); }

    // weather
    s.wind.gust = 0.75 + 0.35 * Math.sin(s.t * 0.37) + 0.2 * Math.sin(s.t * 1.13 + 1.7);
    var wx = s.wind.x * s.wind.gust, wy = s.wind.y * s.wind.gust;
    for (i = 0; i < s.fogs.length; i++) {
      var g = s.fogs[i];
      g.x += (wx * 0.25 + 4) * dt;
      g.y += Math.sin(s.t * 0.1 + g.seed) * 3 * dt;
      if (g.x - g.r > W + 20) g.x = -g.r - 10;
      if (g.x + g.r < -20) g.x = W + g.r + 10;
    }
    s.flash = Math.max(0, s.flash - dt);
    var flashing = false;
    if (s.t >= s.flashAt) {
      s.flash = 0.6; flashing = true;
      s.flashAt = s.t + s.cfg.flash[0] + s.r() * (s.cfg.flash[1] - s.cfg.flash[0]);
      s.events.push({ type: 'flash' });
    }

    // foghorn
    s.horn = Math.max(0, s.horn - dt);
    if (input.horn && s.horn <= 0) {
      s.horn = s.hornCooldown;
      var helped = 0;
      for (i = 0; i < s.ships.length; i++) {
        ship = s.ships[i];
        if (Math.hypot(ship.x - LIGHT.x, ship.y - LIGHT.y) < s.hornRange) {
          ship.bearings = Math.min(1, ship.bearings + T.hornBoost * (1 + fogAt(s, ship.x, ship.y)));
          ship.lost = false; helped++;
        }
      }
      s.events.push({ type: 'horn', helped: helped });
    }

    // new ships
    if (s.spawnLeft > 0 && s.t >= s.spawnAt) {
      spawnShip(s); s.spawnLeft--;
      s.spawnAt = s.t + s.cfg.gap * (0.75 + s.r() * 0.5);
    }

    // rocks fade after the beam passes
    var shape = beamShape(s);
    for (j = 0; j < s.rocks.length; j++) {
      rock = s.rocks[j];
      rock.lit = Math.max(rock.lit - dt * 0.8, flashing ? 1 : 0, Math.min(1, lightAt(s, rock.x, rock.y, shape)));
    }

    // ships
    for (i = s.ships.length - 1; i >= 0; i--) {
      ship = s.ships[i];
      var def = SHIPS[ship.type];
      ship.age += dt;
      var lit = lightAt(s, ship.x, ship.y, shape);
      ship.light = lit;
      var fog = fogAt(s, ship.x, ship.y);
      if (lit > 0.2 || flashing) {
        // the lookout sees the rocks around the ship
        var see = T.see * (flashing ? 1.2 : 0.6 + 0.4 * Math.min(1, lit));
        for (j = 0; j < s.rocks.length; j++) {
          rock = s.rocks[j];
          if (!ship.known[j] && Math.hypot(rock.x - ship.x, rock.y - ship.y) < see + rock.r) {
            ship.known[j] = true;
          }
        }
      }
      if (flashing) ship.bearings = Math.min(1, ship.bearings + T.flashBoost);
      if (lit > 0.2) {
        ship.bearings = Math.min(1, ship.bearings + s.refill * Math.min(1, lit) * dt);
      } else if (Math.hypot(ship.x - LIGHT.x, ship.y - LIGHT.y) < s.range + 40 || fog > 0) {
        // out on the open sea a crew is fine; near the reef, in the dark, they start to doubt
        ship.bearings = Math.max(0, ship.bearings - T.drain * (1 + fog * (T.fogDrain - 1) / 0.7) * dt);
      }
      var wasLost = ship.lost;
      ship.lost = ship.bearings <= 0;
      if (ship.lost && !wasLost) s.events.push({ type: 'lost', x: ship.x, y: ship.y, ship: ship });

      // steering
      var h = HARBOURS[ship.harbour];
      var tx = h.x - ship.x, ty = (coastY(h.x) + 18) - ship.y;
      var td = Math.hypot(tx, ty) || 1;
      var dx = tx / td, dy = ty / td;
      var hx = Math.cos(ship.heading), hy = Math.sin(ship.heading);
      if (!ship.lost) {
        for (j = 0; j < s.rocks.length; j++) {
          if (!ship.known[j]) continue;
          rock = s.rocks[j];
          var rx = rock.x - ship.x, ry = rock.y - ship.y, rd = Math.hypot(rx, ry) || 1;
          var gap = rd - rock.r - ship.r;
          var ahead = (rx * hx + ry * hy) / rd;
          if (gap < 75 && ahead > -0.2) {
            var side = (hx * ry - hy * rx) > 0 ? -1 : 1;         // steer away from the side the rock is on
            var w = Math.pow(1 - Math.max(0, gap) / 75, 1.5) * 3 * (0.4 + Math.max(0, ahead));
            dx += -hy * side * w; dy += hx * side * w;
            if (gap < 22) { dx -= rx / rd * w; dy -= ry / rd * w; }
          }
        }
        // keep off the shore except at the harbour mouth
        var shoreGap = coastY(ship.x) - ship.y - ship.r;
        if (shoreGap < 60 && Math.abs(ship.x - h.x) > COVE_HALF * 0.7) {
          dy -= (1 - shoreGap / 60) * 2.5;
          dx += (h.x > ship.x ? 1 : -1) * 0.6;
        }
        var dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        var want2 = Math.atan2(dy, dx);
        if (ship.bearings < 0.25) {
          // unsure of their position: the helmsman starts to guess
          ship.wobble += (s.r() - 0.5) * 3 * dt;
          ship.wobble *= 0.98;
          want2 += ship.wobble * (1 - ship.bearings / 0.25) * 2;
        }
        var turn = wrapAngle(want2 - ship.heading);
        ship.heading += clamp(turn, -def.turn * dt, def.turn * dt);
      } else {
        ship.heading += (s.r() - 0.5) * 1.6 * dt;   // adrift
      }
      // a rock the crew has not seen lies ahead: the game shows a warning so the keeper can react
      ship.danger = false;
      var chx = Math.cos(ship.heading), chy = Math.sin(ship.heading);
      for (j = 0; j < s.rocks.length && !ship.danger; j++) {
        if (ship.known[j]) continue;
        rock = s.rocks[j];
        var ex = rock.x - ship.x, ey = rock.y - ship.y, el = Math.hypot(ex, ey) || 1;
        if (el - rock.r < 90 && (ex * chx + ey * chy) / el > 0.35) ship.danger = true;
      }
      var conf = Math.min(1, ship.bearings / 0.4);
      var sp = def.speed * (0.45 + 0.55 * conf);
      var drift = 0.22 + 0.78 * (1 - conf);
      ship.x += (Math.cos(ship.heading) * sp + wx * drift) * dt;
      ship.y += (Math.sin(ship.heading) * sp + wy * drift) * dt;
      if (ship.y < -30) ship.y = -30;
      ship.x = clamp(ship.x, -30, W + 30);
      ship.trail.push(ship.x, ship.y);
      if (ship.trail.length > 40) ship.trail.splice(0, 2);

      // harbour, rocks, shore
      var result = null;
      var mouth = inMouth(ship.x, s.cfg.harbours);
      if (mouth >= 0 && ship.y > coastY(HARBOURS[mouth].x) - 14) result = 'saved';
      if (!result) {
        for (j = 0; j < s.rocks.length; j++) {
          rock = s.rocks[j];
          if (Math.hypot(rock.x - ship.x, rock.y - ship.y) < rock.r * 0.9 + ship.r) { result = 'wreck'; break; }
        }
      }
      if (!result && mouth < 0 && ship.y + ship.r * 0.6 > coastY(ship.x)) result = 'wreck';
      if (result === 'saved') {
        s.saved++; s.coins += def.toll;
        s.events.push({ type: 'saved', x: ship.x, y: ship.y, ship: ship, toll: def.toll });
        s.ships.splice(i, 1);
      } else if (result === 'wreck') {
        s.wrecked++;
        s.events.push({ type: 'wreck', x: ship.x, y: ship.y, ship: ship });
        s.rafts.push({ x: ship.x, y: Math.min(ship.y, coastY(ship.x) - 8), time: T.raftTime, got: 0, type: ship.type });
        s.ships.splice(i, 1);
      }
    }

    // survivors in the water: keep them in the light long enough and the lifeboat finds them
    for (i = s.rafts.length - 1; i >= 0; i--) {
      var raft = s.rafts[i];
      raft.time -= dt;
      raft.x += wx * 0.15 * dt;
      raft.y = Math.min(raft.y + wy * 0.15 * dt, coastY(raft.x) - 6);
      var rl = lightAt(s, raft.x, raft.y, shape);
      if (rl > 0.25 || flashing) raft.got += dt * (flashing ? 3 : 1);
      raft.light = rl;
      if (raft.got >= T.raftNeed) {
        s.rescued++; s.coins += 2;
        s.events.push({ type: 'rescued', x: raft.x, y: raft.y });
        s.rafts.splice(i, 1);
      } else if (raft.time <= 0) {
        s.lostRafts++;
        s.events.push({ type: 'raftLost', x: raft.x, y: raft.y });
        s.rafts.splice(i, 1);
      }
    }

    if (s.spawnLeft === 0 && s.ships.length === 0 && s.rafts.length === 0) {
      s.done = true;
      s.events.push({ type: 'done' });
    }
    return s;
  }

  function score(s) {
    var total = s.cfg.ships;
    var value = s.saved + 0.5 * s.rescued;
    var ratio = total ? value / total : 0;
    var stars = ratio >= 0.95 ? 3 : ratio >= 0.75 ? 2 : ratio >= 0.5 ? 1 : 0;
    return { total: total, saved: s.saved, wrecked: s.wrecked, rescued: s.rescued, ratio: ratio, stars: stars,
             passed: stars > 0, coins: s.coins + (stars === 3 ? 6 : 0), bonus: stars === 3 ? 6 : 0 };
  }

  var API = {
    W: W, H: H, LIGHT: LIGHT, HARBOURS: HARBOURS, COVE_HALF: COVE_HALF, SHIPS: SHIPS, UPGRADES: UPGRADES, NIGHTS: NIGHTS, T: T,
    rng: rng, coastY: coastY, nightConfig: nightConfig, createNight: createNight, step: step, lightAt: lightAt,
    beamShape: beamShape, fogAt: fogAt, score: score, upgradeCost: upgradeCost, spawnShip: spawnShip, wrapAngle: wrapAngle
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.LP = API;
})(this);
