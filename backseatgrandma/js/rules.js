/* Backseat Grandma: the rules, no DOM (node backseatgrandma/tests/rules.test.js).
 *
 * The car drives itself round a loop; the player only picks where on the road it is (x, -1..1).
 * r.f is how far round the lap we are, 0..1.
 *
 * GHOSTS  Every finished lap stays on the road and drives the other way, towards the player.
 *         A ghost with place p is at 2p - f, so it meets the player at f = p and p + 0.5 on every
 *         lap, however fast the lap is. SLOTS holds the places, all away from the gates.
 * GATES   Two arches, one of them blocked. Grandma shouts which one is free, while holding one
 *         of four things. One of the four (r.bad, secret) makes her mix up left and right; from lap
 *         SECOND on there are two. On the laps in OPEN_LAPS every arch is open to view and she holds
 *         all four things once, so the player can work out who to trust. */
(function (root) {
  'use strict';
  var LEN = 270;                                  // length of a lap in road units
  var GATES = [0.17, 0.42, 0.67, 0.92];
  var CALL = 0.125, REVEAL = 0.024;               // she shouts / the blocked arch shows, this long before
  var SLOTS = [0.281, 0.086, 0.337, 0.03, 0.225, 0.114, 0.309, 0.058, 0.365, 0.253];
  var PROPS = ['🍵', '🧶', '🐈', '🍬'];
  var BLOCKS = ['🐄', '🧺', '🚧', '🛁', '🐑'];
  var SECOND = 5, OPEN_LAPS = [1, SECOND];
  var HEARTS = 3, HEART_COST = 10;
  var HIT = 0.4;                                  // closer than this sideways is a crash
  var SIDE = 5.5;                                 // sideways speed
  var EDGE = 0.8;

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, rand) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function mod1(v) { return ((v % 1) + 1) % 1; }
  function lapTime(lap) { return Math.max(8, 14.5 - 0.65 * (lap - 1)); }

  function newRun(seed) {
    var r = { rand: rng(seed), t: 0, lap: 1, f: 0, x: 0, vx: 0, hearts: HEARTS, cookies: 0, ghosts: [], rec: [],
      safe: 0, slow: 0, over: false, events: [], crashes: 0, call: null, bad: [] };
    r.secrets = shuffle([0, 1, 2, 3], r.rand).slice(0, 2);
    startLap(r);
    return r;
  }

  function isOpen(r) { return OPEN_LAPS.indexOf(r.lap) >= 0; }
  function startLap(r) {
    r.bad = r.secrets.slice(0, r.lap >= SECOND ? 2 : 1);
    var good = [0, 1, 2, 3].filter(function (p) { return r.bad.indexOf(p) < 0; });
    var all = shuffle([0, 1, 2, 3], r.rand);
    r.gates = GATES.map(function (f, i) {
      var free = r.rand() < 0.5 ? -1 : 1;
      var from = r.rand() < 0.45 ? r.bad : good;
      var prop = isOpen(r) ? all[i] : from[Math.floor(r.rand() * from.length)];
      var mixed = r.bad.indexOf(prop) >= 0;
      return { f: f, free: free, prop: prop, mixed: mixed, says: mixed ? -free : free,
        block: BLOCKS[Math.floor(r.rand() * BLOCKS.length)], called: false, done: false };
    });
    r.sweets = [];
    GATES.forEach(function (g, i) {               // two rows of cookies between the gates
      [0.075, 0.105].forEach(function (d) {
        r.sweets.push({ f: mod1(g + d), x: [-0.6, 0, 0.6][Math.floor(r.rand() * 3)], got: false });
      });
    });
    r.rec = [];
  }

  function ghostAt(g, f) { return mod1(2 * g.p - f); }
  function ghostX(g, f) { return g.rec[Math.min(LEN - 1, Math.floor(ghostAt(g, f) * LEN))]; }

  function hit(r, ev) {
    if (r.safe > 0) return;
    r.hearts--; r.crashes++; r.safe = 1.6; r.slow = 0.7;
    r.events.push(ev);
    if (r.hearts <= 0) { r.over = true; r.events.push({ type: 'over' }); }
  }

  // Move on by dt seconds, steering towards x = want.
  function step(r, dt, want) {
    if (r.over) return;
    var old = r.f, ox = r.x;
    r.t += dt; r.safe = Math.max(0, r.safe - dt); r.slow = Math.max(0, r.slow - dt);
    want = Math.max(-EDGE, Math.min(EDGE, want));
    r.x += Math.max(-SIDE * dt, Math.min(SIDE * dt, (want - r.x) * Math.min(1, dt * 20)));
    r.f += dt / lapTime(r.lap) * (r.slow > 0 ? 0.55 : 1);

    r.gates.forEach(function (g) {
      if (!g.called && r.f >= g.f - CALL) { g.called = true; r.call = g; r.events.push({ type: 'call', gate: g }); }
      // the hedge between the arches: the car is always led into one of them
      if (Math.abs(r.f - g.f) < 0.012 && Math.abs(r.x) < 0.32) r.x = r.x < 0 || (r.x === 0 && ox < 0) ? -0.32 : 0.32;
      if (!g.done && r.f >= g.f) {
        g.done = true; r.call = null;
        var ok = (r.x < 0 ? -1 : 1) === g.free;
        r.events.push({ type: 'gate', gate: g, ok: ok });
        if (!ok) hit(r, { type: 'crash', what: 'gate', gate: g });
      }
    });
    for (var i = Math.floor(old * LEN); i <= Math.min(LEN - 1, Math.floor(r.f * LEN)); i++) r.rec[i] = r.x;
    r.ghosts.forEach(function (g) {
      [g.p, g.p + 0.5].forEach(function (m) {
        if (old < m && r.f >= m) {
          if (Math.abs(ghostX(g, m) - r.x) < HIT) hit(r, { type: 'crash', what: 'ghost', ghost: g });
          else r.events.push({ type: 'pass', ghost: g });
        }
      });
    });
    r.sweets.forEach(function (c) {
      if (!c.got && old < c.f && r.f >= c.f && Math.abs(c.x - r.x) < 0.38) {
        c.got = true; r.cookies++; r.events.push({ type: 'cookie' });
        if (r.cookies >= HEART_COST && r.hearts < HEARTS) { r.cookies -= HEART_COST; r.hearts++; r.events.push({ type: 'heart' }); }
        r.cookies = Math.min(r.cookies, HEART_COST);
      }
    });
    if (r.over) return;
    if (r.f >= 1) {
      var k = (r.lap - 1) % SLOTS.length;
      if (r.ghosts.length === SLOTS.length) r.ghosts.shift();   // the oldest lap gives its place to the new one
      r.ghosts.push({ p: SLOTS[k], lap: r.lap, rec: r.rec });
      r.f -= 1; r.lap++;
      startLap(r);
      r.events.push({ type: 'lap', lap: r.lap, open: isOpen(r) });
    }
  }
  function lapsDone(r) { return r.lap - 1; }

  // Is the blocked arch in view?
  function shown(r, g) { return isOpen(r) || r.f >= g.f - REVEAL; }

  var api = { LEN: LEN, GATES: GATES, CALL: CALL, SLOTS: SLOTS, PROPS: PROPS, HEARTS: HEARTS, HEART_COST: HEART_COST, HIT: HIT, SECOND: SECOND,
    newRun: newRun, step: step, lapTime: lapTime, ghostAt: ghostAt, ghostX: ghostX, lapsDone: lapsDone, shown: shown, isOpen: isOpen, mod1: mod1 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
