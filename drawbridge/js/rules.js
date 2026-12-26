/* Drawbridge Rush: the rules. No DOM, so Node can test and simulate it.
 *
 * Top-down river running down the phone. Railway lines cross it on moving
 * bridges. Ships sail down the river and need a bridge fully open; trains
 * need it closed AND locked. Tap a bridge to open or close it. After it
 * closes, the deck settles for a moment: tap again while the lock ring is
 * green for a Perfect lock (bonus), or wait for the slow auto lock. Fold
 * bridges never lock by themselves.
 *
 * Distances are in logical pixels on a 360 x 640 board, time in seconds. */
(function (root) {
  'use strict';

  var W = 360, H = 640, RIVER_L = 130, RIVER_R = 230, MID = 180;
  var DT = 1 / 60;
  var STOP = RIVER_L - 14;           // trains stop with their nose here (same in both directions)
  var TRAIN_SPAWN = -250;            // off screen, about 2.6 s before it shows up
  var SHIP_SPAWN = -30;
  var LOCK_WIN = [0.2, 0.55];        // seconds after settling: the green part of the lock ring

  var TYPES = {
    lift:  { name: 'Lift bridge',  icon: '⬆️', open: 1.4, close: 1.4, autoLock: 1.0 },
    swing: { name: 'Swing bridge', icon: '↪️', open: 2.1, close: 2.1, autoLock: 1.4 },
    fold:  { name: 'Fold bridge',  icon: '🪗', open: 0.9, close: 0.9, autoLock: Infinity },
    // 26 Dec: goes down into the water at once, but is slow to come up again
    sink:  { name: 'Sinking bridge', icon: '🫧', open: 0.8, close: 2.5, autoLock: 0.9 }
  };
  var TRAIN = { len: 84, speed: 95, acc: 150, patience: 8, smooth: 100, waited: 40 };
  // 20 Dec (Kalle: "needs something more"): golden express trains are faster, less patient and pay much more,
  // and the last RUSH seconds of every shift are Rush hour: every crossing pays double.
  var EXPRESS = { len: 84, speed: 128, acc: 190, patience: 5, smooth: 260, waited: 60 };
  var RUSH = 20, GUST = 6;            // GUST: seconds a gust lasts
  // 26 Dec: a freight train is twice as long, so it keeps the bridge busy for a good while.
  var FREIGHT = { len: 172, speed: 84, acc: 120, patience: 9, smooth: 160, waited: 60 };
  function trainK(tr) { return tr.express ? EXPRESS : tr.freight ? FREIGHT : TRAIN; }
  var SHIPS = {
    sail:  { len: 50, speed: 36, acc: 32, patience: 10, smooth: 150, waited: 60, tall: true },
    barge: { len: 78, speed: 27, acc: 22, patience: 11, smooth: 200, waited: 80, tall: true },
    race:  { len: 32, speed: 44, acc: 42, patience: 9, smooth: 70, waited: 30, tall: true },   // comes in a fleet
    canoe: { len: 22, speed: 44, acc: 40, patience: 99, smooth: 0, waited: 0, tall: false },
    ducks: { len: 30, speed: 30, acc: 30, patience: 99, smooth: 0, waited: 0, tall: false }
  };

  // The shifts, three to a town. three: the share of par for three stars, lower where 0.95 is out of reach. trains: seconds between trains on each line; ships: seconds between ships.
  var LEVELS = [
    { name: 'Millpond',      bridges: ['lift'],                  time: 60, trains: [9, 13],  ships: [11, 15], barge: 0,   express: 0, low: 0.25, hint: true },
    { name: 'Millpond',      bridges: ['lift'],                  time: 70, trains: [6, 10],  ships: [8, 12],  barge: 0,   express: 0, low: 0.2,  hint: true },
    { name: 'Millpond',      bridges: ['lift'],                  time: 80, trains: [4.5, 8], ships: [7, 10],  barge: 0.25, express: 0.15, three: 0.85, low: 0.2 },
    { name: 'Swan Reach',    bridges: ['swing'],                 time: 75, trains: [7, 11],  ships: [9, 13],  barge: 0.2, express: 0.1, low: 0.2,  hint: true },
    { name: 'Swan Reach',    bridges: ['lift', 'swing'],         time: 80, trains: [9, 14],  ships: [10, 14], barge: 0.2, express: 0.15, low: 0.2 },
    { name: 'Swan Reach',    bridges: ['swing', 'lift'],         time: 90, trains: [7, 11],  ships: [8, 12],  barge: 0.3, express: 0.2, three: 0.85, low: 0.2 },
    { name: 'Clockwork Bay', bridges: ['fold'],                  time: 75, trains: [5, 9],   ships: [8, 12],  barge: 0.2, express: 0.2, low: 0.2,  hint: true },
    { name: 'Clockwork Bay', bridges: ['fold', 'lift'],          time: 90, trains: [8, 12],  ships: [9, 13],  barge: 0.3, express: 0.2, low: 0.2 },
    { name: 'Clockwork Bay', bridges: ['lift', 'swing', 'fold'], time: 90, trains: [11, 16], ships: [11, 15], barge: 0.3, express: 0.25, low: 0.15 },
    { name: 'Lantern Delta', bridges: ['swing', 'fold', 'lift'], time: 100, trains: [9, 14], ships: [10, 13], barge: 0.35, express: 0.25, low: 0.15, night: true },
    { name: 'Lantern Delta', bridges: ['fold', 'lift', 'fold'],  time: 100, trains: [8, 13], ships: [9, 12],  barge: 0.4, express: 0.3, low: 0.15, night: true },
    { name: 'Lantern Delta', bridges: ['lift', 'swing', 'fold'], time: 120, trains: [9, 14], ships: [9, 12],  barge: 0.4, express: 0.3, low: 0.15, night: true },
    // 26 Dec: six more towns down to the sea, each with something new.
    // fog: only lights show far from the bridges; freight: share of long trains; fleet: share of sailing races;
    // gust: seconds between gusts, when every bridge moves at half speed.
    { name: 'Misty Fen',     theme: 'mist',  bridges: ['lift'],                  time: 80,  trains: [5, 7.5],   ships: [7.5, 10.5],  barge: 0.3,  express: 0.2,  three: 0.85, low: 0.15, fog: true, news: '🌫️ Fog: look for the lights' },
    { name: 'Misty Fen',     theme: 'mist',  bridges: ['swing', 'fold'],         time: 90,  trains: [7.5, 10.5],  ships: [8, 11.5], barge: 0.3,  express: 0.2,  three: 0.85, low: 0.2,  fog: true },
    { name: 'Misty Fen',     theme: 'mist',  bridges: ['lift', 'fold', 'swing'], time: 100, trains: [9.5, 13.5], ships: [9.5, 13], barge: 0.35, express: 0.25, low: 0.2,  fog: true },
    { name: 'Coral Canal',   theme: 'coral', bridges: ['sink'],                  time: 80,  trains: [7, 11],  ships: [9, 13],  barge: 0.2,  express: 0.15, low: 0.25, hint: true, news: '🫧 Sinking bridge: fast down, slow up' },
    { name: 'Coral Canal',   theme: 'coral', bridges: ['sink', 'lift'],          time: 90,  trains: [7, 11.5],  ships: [8, 11.5],  barge: 0.3,  express: 0.2,  low: 0.25 },
    { name: 'Coral Canal',   theme: 'coral', bridges: ['fold', 'sink', 'lift'],  time: 105, trains: [9, 13], ships: [9, 11.5], barge: 0.35, express: 0.25, low: 0.2 },
    { name: 'Ironworks',     theme: 'iron',  bridges: ['lift'],                  time: 85,  trains: [7, 10.5],  ships: [9, 12.5], barge: 0.4,  express: 0.15, low: 0.15, freight: 0.5, news: '🚃 Long freight trains' },
    { name: 'Ironworks',     theme: 'iron',  bridges: ['fold', 'swing'],         time: 95,  trains: [8.5, 12], ships: [9.5, 13], barge: 0.4,  express: 0.2,  low: 0.15, freight: 0.4 },
    { name: 'Ironworks',     theme: 'iron',  bridges: ['lift', 'sink', 'fold'],  time: 110, trains: [10, 14.5], ships: [10, 12.5], barge: 0.4,  express: 0.25, low: 0.15, freight: 0.35 },
    { name: 'Regatta Bay',   theme: 'bay',   bridges: ['lift'],                  time: 85,  trains: [7, 11],  ships: [11, 14.5], barge: 0.2,  express: 0.2,  low: 0.2,  fleet: 0.6, news: '⛵⛵⛵ Sailing race: keep it open' },
    { name: 'Regatta Bay',   theme: 'bay',   bridges: ['sink', 'fold'],          time: 95,  trains: [8.5, 12.5], ships: [11, 14.5], barge: 0.25, express: 0.25, low: 0.2,  fleet: 0.5 },
    { name: 'Regatta Bay',   theme: 'bay',   bridges: ['lift', 'swing', 'lift'], time: 110, trains: [11, 15.5], ships: [12, 15.5], barge: 0.3,  express: 0.25, low: 0.2,  fleet: 0.5 },
    { name: 'Storm Sound',   theme: 'storm', bridges: ['swing'],                 time: 85,  trains: [7, 11],  ships: [9, 13],  barge: 0.3,  express: 0.2,  three: 0.85, low: 0.1,  gust: [13, 18], news: '💨 In a gust, bridges move slowly' },
    { name: 'Storm Sound',   theme: 'storm', bridges: ['lift', 'sink'],          time: 100, trains: [8.5, 12],  ships: [9, 13], barge: 0.35, express: 0.25, three: 0.85, low: 0.1,  gust: [13, 18], freight: 0.2 },
    { name: 'Storm Sound',   theme: 'storm', bridges: ['fold', 'lift', 'swing'], time: 115, trains: [11.5, 15], ships: [11.5, 14], barge: 0.35, express: 0.25, three: 0.85, low: 0.1,  gust: [12, 17], freight: 0.2 },
    { name: 'World\'s End',  theme: 'snow',  bridges: ['lift', 'fold', 'lift', 'fold'], time: 110, trains: [15, 21], ships: [13, 17], barge: 0.3, express: 0.25, low: 0.2, news: '❄️ Four bridges!' },
    { name: 'World\'s End',  theme: 'snow',  bridges: ['sink', 'lift', 'swing', 'fold'], time: 120, trains: [14, 19.5], ships: [12, 15.5], barge: 0.35, express: 0.3, low: 0.15, freight: 0.2, fleet: 0.2 },
    { name: 'World\'s End',  theme: 'snow',  bridges: ['lift', 'swing', 'sink', 'fold'], time: 130, trains: [14, 19], ships: [12.5, 15], barge: 0.35, express: 0.3, low: 0.15, freight: 0.2, fleet: 0.25, gust: [20, 28], fog: true, night: true }
  ];

  var BADGES = [
    { id: 'first',   icon: '🌉', name: 'First shift',     text: 'Finish any shift' },
    { id: 'perfect', icon: '🔒', name: 'Click!',          text: 'A Perfect lock' },
    { id: 'lock25',  icon: '🗝️', name: 'Locksmith',       text: '25 Perfect locks in all' },
    { id: 'calm',    icon: '😌', name: 'Nobody grumbled', text: 'Finish a shift with all 3 hearts' },
    { id: 'combo15', icon: '⚡', name: 'Smooth sailing',  text: '15 smooth crossings in a row' },
    { id: 'three',   icon: '🛤️', name: 'Three at once', text: 'Win a shift with 3 bridges' },
    { id: 'stars',   icon: '⭐', name: 'Bridge master',   text: '3 stars on 6 shifts' },
    { id: 'all',     icon: '🏅', name: 'Whole river',     text: 'Win the first 12 shifts' },
    { id: 'four',    icon: '❄️', name: 'Four hands needed', text: 'Win a shift with 4 bridges' },
    { id: 'storm',   icon: '💨', name: 'Storm keeper',    text: 'Win a stormy shift with all 3 hearts' },
    { id: 'sea',     icon: '🗺️', name: 'All the way to the sea', text: 'Win all 30 shifts' },
    { id: 'express', icon: '🚄', name: 'On the dot',      text: '5 golden express trains through without stopping' },
    { id: 'rush',    icon: '⏰', name: 'Rush hour hero',  text: 'Get through Rush hour with no grumbles' },
    { id: 'daily',   icon: '📅', name: 'Today\'s shift',  text: 'Finish a daily shift' },
    { id: 'streak3', icon: '🔥', name: 'Three days',      text: '3-day daily streak' },
    { id: 'streak7', icon: '🏆', name: 'Week keeper',     text: '7-day daily streak' }
  ];

  // ---------- random ----------
  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) || 1;
  }

  function bridgeYs(n) { return n === 1 ? [340] : n === 2 ? [250, 460] : n === 3 ? [180, 350, 520] : [150, 286, 422, 558]; }

  // The daily shift: same for everyone, picked from the seed.
  function dailyLevel(seed) {
    var r = rng(seed), kinds = ['lift', 'swing', 'fold'], n = r() < 0.45 ? 2 : 3, b = [];
    for (var i = 0; i < n; i++) b.push(kinds[Math.floor(r() * 3)]);
    var slow = n === 3 ? 3 : 0;
    return { name: 'Today\'s shift', bridges: b, time: 90, daily: true,
      trains: [8 + slow, 12 + slow], ships: [9 + slow / 2, 13], barge: 0.3, express: 0.25, low: 0.2, night: r() < 0.3 };
  }

  // ---------- a new shift ----------
  function newShift(cfg, seed) {
    var r = rng(seed || 1), ys = bridgeYs(cfg.bridges.length);
    var st = {
      cfg: cfg, t: 0, time: cfg.time, over: false, won: false,
      bridges: cfg.bridges.map(function (type, i) {
        return { type: type, y: ys[i], pos: 0, mode: 'locked', lockT: 0, pending: false, wobble: 0 };
      }),
      trains: [], ships: [], spawns: [], nextId: 1,
      score: 0, combo: 0, bestCombo: 0, hearts: 3, perfect: 0, locks: 0, expressSmooth: 0, rushGrumps: 0,
      crossed: { train: 0, ship: 0, smooth: 0 }, log: [], events: [], par: 0,
      gusts: [], lost: 0      // lost: seconds that trains and tall ships were held up, all together
    };
    var cut = cfg.time - 10, i, t, rx = rng(((seed || 1) * 31 + 7) >>> 0), rn = rng(((seed || 1) * 53 + 11) >>> 0);
    for (i = 0; i < st.bridges.length; i++) {
      t = 2 + r() * 4 + i * 1.7;
      while (t < cut) {
        var one = { at: t, kind: 'train', b: i, dir: r() < 0.5 ? 1 : -1, express: t > 8 && rx() < (cfg.express || 0) };
        if (cfg.freight && !one.express && rn() < cfg.freight) { one.freight = true; t += 2; }
        st.spawns.push(one);
        t += cfg.trains[0] + r() * (cfg.trains[1] - cfg.trains[0]);
      }
    }
    t = 1 + r() * 2;
    while (t < cut) {
      var low = r() < cfg.low;
      var kind = low ? (r() < 0.5 ? 'canoe' : 'ducks') : (r() < cfg.barge ? 'barge' : 'sail');
      if (cfg.fleet && !low && rn() < cfg.fleet) {
        for (i = 0; i < 4; i++) st.spawns.push({ at: t + i * 1.05, kind: 'race' });
        t += 4;
      } else st.spawns.push({ at: t, kind: kind });
      t += low ? 2 + r() * 3 : cfg.ships[0] + r() * (cfg.ships[1] - cfg.ships[0]);
    }
    if (cfg.gust) for (t = 9 + rn() * 5; t < cfg.time - 8; t += GUST + cfg.gust[0] + rn() * (cfg.gust[1] - cfg.gust[0])) st.gusts.push(t);
    st.spawns.sort(function (a, b) { return a.at - b.at; });
    st.par = parOf(st);
    return st;
  }

  // Points for every crossing that could finish in time with no waiting at all.
  function parOf(st) {
    var p = 0;
    st.spawns.forEach(function (s) {
      if (s.kind === 'train') {
        var TK = trainK(s), done = s.at + (RIVER_R + TK.len - TRAIN_SPAWN) / TK.speed;
        if (done < st.time) p += TK.smooth * (done >= st.time - RUSH ? 2 : 1);
        return;
      }
      var k = SHIPS[s.kind];
      if (!k.tall) return;
      st.bridges.forEach(function (b) {
        var at = s.at + (b.y + 20 + k.len - SHIP_SPAWN) / k.speed;
        if (at < st.time) p += k.smooth * (at >= st.time - RUSH ? 2 : 1);
      });
    });
    return p;
  }

  // ---------- helpers ----------
  function windy(st) { return st.gusts.some(function (g) { return st.t >= g && st.t < g + GUST; }); }
  function gustSoon(st) { return st.gusts.some(function (g) { return st.t >= g - 2.5 && st.t < g; }); }
  function brake(v, acc) { return v * v / (2 * acc); }
  function shipStop(b) { return b.y - 24; }
  function shipClear(b) { return b.y + 20; }
  function trainCommitted(st, i) {
    for (var k = 0; k < st.trains.length; k++) {
      var tr = st.trains[k];
      if (tr.b === i && tr.s + brake(tr.v, trainK(tr).acc) > STOP + 0.5 && tr.s - trainK(tr).len < RIVER_R + 4) return true;
    }
    return false;
  }
  function shipCommitted(st, i) {
    var b = st.bridges[i];
    for (var k = 0; k < st.ships.length; k++) {
      var sh = st.ships[k], K = SHIPS[sh.kind];
      if (K.tall && sh.s + brake(sh.v, K.acc) > shipStop(b) + 0.5 && sh.s - K.len < shipClear(b) + 2) return true;
    }
    return false;
  }
  function emit(st, e) { st.events.push(e); }

  function lock(st, b, i, perfect) {
    b.mode = 'locked'; b.pos = 0; b.lockT = 0;
    st.locks++;
    if (perfect) {
      st.perfect++;
      st.score += 50;
      emit(st, { type: 'lock', perfect: true, b: i, pts: 50 });
    } else emit(st, { type: 'lock', perfect: false, b: i });
  }

  // ---------- the one input: tap a bridge ----------
  function tap(st, i) {
    var b = st.bridges[i];
    if (!b || st.over) return;
    switch (b.mode) {
      case 'locked':
        if (trainCommitted(st, i)) { b.pending = !b.pending; emit(st, { type: 'wait', b: i, on: b.pending }); }
        else { b.mode = 'opening'; b.pending = false; emit(st, { type: 'move', b: i, open: true }); }
        break;
      case 'opening': b.mode = 'closing'; emit(st, { type: 'move', b: i, open: false }); break;
      case 'closing': b.mode = 'opening'; emit(st, { type: 'move', b: i, open: true }); break;
      case 'open':
        if (shipCommitted(st, i)) { b.pending = !b.pending; emit(st, { type: 'wait', b: i, on: b.pending }); }
        else { b.mode = 'closing'; b.pending = false; emit(st, { type: 'move', b: i, open: false }); }
        break;
      case 'settling':
        lock(st, b, i, b.lockT >= LOCK_WIN[0] && b.lockT <= LOCK_WIN[1]);
        break;
    }
  }

  function rushHour(st) { return st.t >= st.time - RUSH; }

  function crossing(st, kind, smooth, base, waitedPts, x, y, express) {
    var pts;
    if (smooth) {
      st.combo++;
      st.bestCombo = Math.max(st.bestCombo, st.combo);
      pts = Math.round(base * (1 + 0.05 * Math.min(st.combo - 1, 20)));
      st.crossed.smooth++;
    } else { st.combo = 0; pts = waitedPts; }
    var rush = rushHour(st);
    if (rush) pts *= 2;
    st.crossed[kind]++;
    if (express && smooth) st.expressSmooth = (st.expressSmooth || 0) + 1;
    st.score += pts;
    st.log.push((kind === 'train' ? 'T' : 'S') + (smooth ? '+' : '-'));
    emit(st, { type: 'cross', kind: kind, smooth: smooth, pts: pts, x: x, y: y, combo: st.combo, rush: rush, express: !!express });
  }

  function grump(st, who, x, y) {
    st.hearts--;
    if (rushHour(st)) st.rushGrumps = (st.rushGrumps || 0) + 1;
    st.combo = 0;
    emit(st, { type: 'grump', who: who, x: x, y: y });
    if (st.hearts <= 0) { st.over = true; st.won = false; emit(st, { type: 'over', won: false }); }
  }

  // ---------- time ----------
  function step(st, dt) {
    if (st.over) return;
    dt = dt || DT;
    var wasRush = rushHour(st);
    st.t += dt;
    var i, k;
    if (!wasRush && rushHour(st)) emit(st, { type: 'rush' });

    // spawn (wait if the previous vehicle is still in the way at the start)
    while (st.spawns.length && st.spawns[0].at <= st.t) {
      var sp = st.spawns[0], blocked = false;
      if (sp.kind === 'train') {
        st.trains.forEach(function (o) { if (o.b === sp.b && o.dir === sp.dir && o.s - trainK(o).len < TRAIN_SPAWN + 20) blocked = true; });
        if (blocked) { sp.at = st.t + 0.5; st.spawns.sort(function (a, b) { return a.at - b.at; }); break; }
        st.trains.push({ id: st.nextId++, b: sp.b, dir: sp.dir, s: TRAIN_SPAWN, v: trainK(sp).speed, express: !!sp.express, freight: !!sp.freight, waited: false, waitT: 0, grumped: false, warned: false });
      } else {
        var K0 = SHIPS[sp.kind];
        st.ships.forEach(function (o) { if (SHIPS[o.kind].tall === K0.tall && o.s - SHIPS[o.kind].len < SHIP_SPAWN + 14) blocked = true; });
        if (blocked) { sp.at = st.t + 0.5; st.spawns.sort(function (a, b) { return a.at - b.at; }); break; }
        st.ships.push({ id: st.nextId++, kind: sp.kind, s: SHIP_SPAWN, v: K0.speed, passed: 0, waited: false, waitT: 0, grumped: false });
        if (K0.tall) emit(st, { type: 'ship', kind: sp.kind });
      }
      st.spawns.shift();
    }

    // bridges (a gust holds them back)
    var wind = windy(st), move1 = wind ? dt * 0.5 : dt;
    if (wind !== !!st.wind) { st.wind = wind; emit(st, { type: 'gust', on: wind }); }
    for (i = 0; i < st.bridges.length; i++) {
      var b = st.bridges[i], T = TYPES[b.type];
      if (b.mode === 'opening') { b.pos = Math.min(1, b.pos + move1 / T.open); if (b.pos >= 1) { b.mode = 'open'; emit(st, { type: 'opened', b: i }); } }
      else if (b.mode === 'closing') { b.pos = Math.max(0, b.pos - move1 / T.close); if (b.pos <= 0) { b.mode = 'settling'; b.lockT = 0; emit(st, { type: 'settle', b: i }); } }
      else if (b.mode === 'settling') { b.lockT += dt; if (b.lockT >= T.autoLock) lock(st, b, i, false); }
      if (b.pending) {
        if (b.mode === 'locked' && !trainCommitted(st, i)) { b.pending = false; b.mode = 'opening'; emit(st, { type: 'move', b: i, open: true }); }
        else if (b.mode === 'open' && !shipCommitted(st, i)) { b.pending = false; b.mode = 'closing'; emit(st, { type: 'move', b: i, open: false }); }
      }
    }

    // trains (ordered nose first, per line and direction)
    st.trains.sort(function (a, b) { return b.s - a.s; });
    var lead = {};
    for (k = 0; k < st.trains.length; k++) {
      var tr = st.trains[k], key = tr.b + ':' + tr.dir, bb = st.bridges[tr.b], TK = trainK(tr);
      var limit = Infinity;
      var clear = bb.mode === 'locked';
      var committed = tr.s + brake(tr.v, TK.acc) > STOP + 2.5;
      if (!clear && !committed && tr.s <= STOP + 0.5) limit = STOP - tr.s;
      if (lead[key] !== undefined) limit = Math.min(limit, lead[key] - 14 - tr.s);
      var vmax = limit === Infinity ? TK.speed : Math.sqrt(2 * TK.acc * Math.max(0, limit));
      tr.v = Math.min(TK.speed, tr.v + TK.acc * dt, vmax);
      var move = tr.v * dt;
      if (limit !== Infinity) move = Math.min(move, Math.max(0, limit));
      tr.s += move;
      if (!tr.done) st.lost += dt * (1 - tr.v / TK.speed);
      if (tr.v < TK.speed * 0.35) tr.waited = true;
      if (tr.v < TK.speed * 0.12) {
        tr.waitT += dt;
        if (tr.waitT > TK.patience && !tr.grumped) { tr.grumped = true; grump(st, 'train', tr.dir > 0 ? STOP : W - STOP, bb.y); }
      }
      if (!tr.warned && tr.s > -80) { tr.warned = true; emit(st, { type: 'bell', b: tr.b, express: tr.express }); }
      if (!tr.done && tr.s - TK.len > RIVER_R) {
        tr.done = true;
        crossing(st, 'train', !tr.waited, TK.smooth, TK.waited, tr.dir > 0 ? RIVER_R : RIVER_L, bb.y, tr.express);
      }
      lead[key] = tr.s - TK.len;
    }
    st.trains = st.trains.filter(function (t2) { return t2.s - trainK(t2).len < W + 10; });

    // ships (tall ones queue in the middle lane, small ones slip by the bank)
    st.ships.sort(function (a, b) { return b.s - a.s; });
    var tallLead;
    for (k = 0; k < st.ships.length; k++) {
      var sh = st.ships[k], K = SHIPS[sh.kind], lim = Infinity;
      if (K.tall) {
        var nb = st.bridges[sh.passed];
        if (nb) {
          var stop = shipStop(nb);
          var com = sh.s + brake(sh.v, K.acc) > stop + 2.5;
          if (nb.mode !== 'open' && !com && sh.s <= stop + 0.5) lim = stop - sh.s;
        }
        if (tallLead !== undefined) lim = Math.min(lim, tallLead - 12 - sh.s);
      }
      var vm = lim === Infinity ? K.speed : Math.sqrt(2 * K.acc * Math.max(0, lim));
      sh.v = Math.min(K.speed, sh.v + K.acc * dt, vm);
      var mv = sh.v * dt;
      if (lim !== Infinity) mv = Math.min(mv, Math.max(0, lim));
      sh.s += mv;
      if (K.tall && sh.passed < st.bridges.length) st.lost += dt * (1 - sh.v / K.speed);
      if (K.tall) {
        if (sh.v < K.speed * 0.35) sh.waited = true;
        if (sh.v < K.speed * 0.12) {
          sh.waitT += dt;
          if (sh.waitT > K.patience && !sh.grumped) { sh.grumped = true; grump(st, 'ship', MID, sh.s); }
        }
        var pb = st.bridges[sh.passed];
        if (pb && sh.s - K.len > shipClear(pb)) {
          crossing(st, 'ship', !sh.waited, K.smooth, K.waited, MID, pb.y);
          sh.passed++; sh.waited = false; sh.waitT = 0; sh.grumped = false;
        }
        tallLead = sh.s - K.len;
      }
      if (st.over) return;
    }
    st.ships = st.ships.filter(function (s2) { return s2.s - SHIPS[s2.kind].len < H + 10; });

    if (st.t >= st.time && !st.over) { st.over = true; st.won = st.hearts > 0; emit(st, { type: 'over', won: st.won }); }
  }

  function stars(st) {
    if (!st.won) return 0;
    if (st.score >= st.par * (st.cfg.three || 0.95)) return 3;
    if (st.score >= st.par * 0.65) return 2;
    return 1;
  }

  // Equal stars go to the one who kept everybody waiting the least (starTimes in shared/leaderboard.js):
  // old and the result are { s: stars, t: seconds }; the old one is given back when it was better.
  function leastWait(old, had, stars, secs) {
    secs = Math.min(600, Math.max(0.1, Math.round(secs * 10) / 10));
    if (!stars || stars < Math.max(had || 0, old ? old.s : 0)) return old;
    return !old || old.s < stars || secs < old.t ? { s: stars, t: secs } : old;
  }

  // ---------- the helper hand (and the demo / balance bot) ----------
  // Returns the bridge that wants a tap right now, or -1.
  function suggest(st) {
    var k = windy(st) || gustSoon(st) ? 1.8 : 1;
    for (var i = 0; i < st.bridges.length; i++) {
      var b = st.bridges[i], T = TYPES[b.type];
      if (b.pending) continue;
      if (b.mode === 'settling') { if (b.lockT >= LOCK_WIN[0] + 0.05 && b.lockT <= LOCK_WIN[1] - 0.05) return i; continue; }
      var trainEta = Infinity, shipEta = Infinity, shipWait = 0;
      st.trains.forEach(function (tr) {
        if (tr.b !== i || tr.s - trainK(tr).len > RIVER_R) return;
        var d = STOP - tr.s;
        trainEta = Math.min(trainEta, d <= 0 ? 0 : d / trainK(tr).speed);
      });
      st.ships.forEach(function (sh) {
        var K = SHIPS[sh.kind];
        if (!K.tall || sh.passed !== i) return;
        var d = shipStop(b) - sh.s;
        shipEta = Math.min(shipEta, d <= 0 ? 0 : d / K.speed);
        shipWait = Math.max(shipWait, sh.waitT);
      });
      var crossT = 3.4;
      if (b.mode === 'locked') {
        if (trainCommitted(st, i)) continue;
        var urgent = shipWait > 3.5;
        if (shipEta <= T.open * k + 0.9 && (trainEta > T.open * k + crossT + T.close * k || urgent)) return i;
      } else if (b.mode === 'open') {
        if (shipCommitted(st, i)) continue;
        if (shipEta > T.close * k + 2.5 || (trainEta < T.close * k + 1.6 && shipEta > 0.6)) return i;
        if (shipEta === Infinity) return i;
      }
    }
    return -1;
  }

  function shareText(st, title, extra) {
    var s = stars(st), row = st.log.slice(0, 14).map(function (l) {
      return (l[0] === 'T' ? '🚂' : '⛵') + (l[1] === '+' ? '' : '·');
    }).join('');
    return '🌉 Drawbridge Rush · ' + title + '\n' +
      (s ? '⭐'.repeat(s) + '☆'.repeat(3 - s) : '💔') + ' ' + st.score.toLocaleString('en') + ' pts' +
      (extra || '') + '\n' + row + (st.log.length > 14 ? '…' : '') + '\n' +
      'Smooth ' + st.crossed.smooth + '/' + (st.crossed.train + st.crossed.ship) + ' · 🔒' + st.perfect + '\n' +
      'kallejandersson.github.io/drawbridge/';
  }

  // Which badges a finished shift earns. save: the player's save, updated by the caller.
  function newBadges(save, st, dailyStreak) {
    var got = [], have = save.badges || {};
    function give(id, ok) { if (ok && !have[id]) got.push(id); }
    var three = 0, wins = 0, first12 = 0;
    Object.keys(save.stars || {}).forEach(function (k) { if (save.stars[k] >= 3) three++; if (save.stars[k] >= 1) { wins++; if (+k <= 12) first12++; } });
    give('first', st.won);
    give('perfect', st.perfect > 0);
    give('lock25', (save.perfectLocks || 0) >= 25);
    give('calm', st.won && st.hearts === 3);
    give('combo15', st.bestCombo >= 15);
    give('three', st.won && st.bridges.length === 3);
    give('stars', three >= 6);
    give('all', first12 >= 12);
    give('four', st.won && st.bridges.length === 4);
    give('storm', st.won && !!st.cfg.gust && st.hearts === 3);
    give('sea', wins >= LEVELS.length);
    give('express', (save.expressSmooth || 0) >= 5);
    give('rush', st.won && st.rushGrumps === 0);
    give('daily', st.cfg.daily && st.won);
    give('streak3', (dailyStreak || 0) >= 3);
    give('streak7', (dailyStreak || 0) >= 7);
    return got;
  }

  var api = {
    W: W, H: H, RIVER_L: RIVER_L, RIVER_R: RIVER_R, MID: MID, DT: DT, STOP: STOP, LOCK_WIN: LOCK_WIN,
    TYPES: TYPES, TRAIN: TRAIN, EXPRESS: EXPRESS, FREIGHT: FREIGHT, GUST: GUST, windy: windy, gustSoon: gustSoon, leastWait: leastWait, RUSH: RUSH, trainK: trainK, rushHour: rushHour, SHIPS: SHIPS, LEVELS: LEVELS, BADGES: BADGES,
    rng: rng, hash: hash, bridgeYs: bridgeYs, dailyLevel: dailyLevel, newShift: newShift, step: step, tap: tap,
    stars: stars, suggest: suggest, shareText: shareText, newBadges: newBadges,
    trainCommitted: trainCommitted, shipCommitted: shipCommitted, shipStop: shipStop
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DR = api;
})(this);
