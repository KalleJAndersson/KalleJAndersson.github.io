/*
 * Two Scoops, Please! : game rules.
 *
 * No DOM in this file, so Node can load it for tests and balance sims
 * (see tests/rules.test.js and tools/sim.js). The browser loads it as a
 * plain <script> and gets a global `SC`.
 *
 * Units: one scoop radius = 1. A stack is a list of scoops, bottom first,
 * each with a sideways offset x (0 = straight above the cone tip).
 * The scooper swings above the stack; tapping a tub drops a scoop of that
 * flavour wherever the scooper is right now.
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- random

  function rng(seed) {
    var s = (seed >>> 0) || 1;
    var r = function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = function (n) { return Math.floor(r() * n); };
    r.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    return r;
  }

  // ---------------------------------------------------------------- data

  var FLAVORS = [
    { id: 'vanilla',    name: 'Vanilla',    color: '#fff1a8', dark: '#e8c84a', day: 1 },
    { id: 'strawberry', name: 'Strawberry', color: '#ff6fa8', dark: '#e03d7d', day: 1 },
    { id: 'chocolate',  name: 'Chocolate',  color: '#9a5530', dark: '#6a3418', day: 1 },
    { id: 'mint',       name: 'Mint',       color: '#45e3b0', dark: '#1fb184', day: 2 },
    { id: 'blueberry',  name: 'Blueberry',  color: '#6f8bff', dark: '#3f5ae0', day: 4 },
    { id: 'mango',      name: 'Mango',      color: '#ffab1f', dark: '#f07c00', day: 6 }
  ];
  var FLAVOR = {};
  FLAVORS.forEach(function (f) { FLAVOR[f.id] = f; });

  var UPGRADES = [
    { id: 'waffle', name: 'Waffle cone',    desc: 'Wider cone, so the bottom scoop can sit further off centre.', cost: [8, 16, 28] },
    { id: 'steady', name: 'Steady scooper', desc: 'The scooper swings less.',                                    cost: [10, 20, 34] },
    { id: 'fan',    name: 'Freezer fan',    desc: 'Scoops melt and slide more slowly.',                          cost: [8, 16, 28] },
    { id: 'bench',  name: 'Shady bench',    desc: 'Customers wait longer.',                                      cost: [6, 12, 22] },
    { id: 'sprinkles', name: 'Sprinkles',   desc: '+2 coins for every perfect cone.',                            cost: [12, 22, 36] },
    { id: 'sign',   name: 'Painted sign',   desc: 'Each right scoop pays 1 coin more.',                          cost: [14, 26, 42] }
  ];
  var UPGRADE = {};
  UPGRADES.forEach(function (u) { UPGRADE[u.id] = u; });

  var TUNING = {
    coneHalf: 0.55,        // how far the bottom scoop can sit off the cone tip
    coneHalfPer: 0.14,     // per waffle level
    slip: 0.62,            // how far the scoops above may lean off the one below
    swingAmp: 1.3,        // scooper swing at an empty cone
    swingAmpPer: 0.1,     // extra swing per scoop on the stack
    steadyCut: 0.16,       // swing cut per steady level
    swingSpeed: 2.2,       // radians per second on day 1
    swingSpeedPerDay: 0.12,
    meltRate: 0.045,       // melt per second (1 = puddle)
    slide: 0.55,           // how fast a leaning scoop leans further (per second)
    fanCut: 0.2,           // melt and slide cut per fan level
    patienceBase: 10,      // seconds per customer
    patiencePerScoop: 4,
    benchBoost: 0.18,
    scoopPrice: 2,
    perfectNeat: 0.75,
    weekDays: 7
  };

  // ---------------------------------------------------------------- run / day

  function newRun(seed) {
    return {
      seed: (seed >>> 0) || 1,
      day: 1,
      coins: 0,
      upgrades: { waffle: 0, steady: 0, fan: 0, bench: 0, sprinkles: 0, sign: 0 },
      stars: [],          // stars per finished day
      totalServed: 0,
      bestCone: 0
    };
  }

  function flavorsForDay(day) {
    return FLAVORS.filter(function (f) { return f.day <= day; }).map(function (f) { return f.id; });
  }

  function customersForDay(day) { return Math.min(4 + day, 12); }

  function maxScoopsForDay(day) { return day <= 1 ? 2 : day <= 3 ? 3 : day <= 5 ? 4 : 5; }

  function makeOrder(r, day) {
    var flv = flavorsForDay(day);
    var max = maxScoopsForDay(day);
    var min = day <= 2 ? 1 : 2;
    var n = min + r.int(max - min + 1);
    var o = [];
    for (var i = 0; i < n; i++) o.push(r.pick(flv));
    return o;
  }

  function patienceFor(run, order) {
    return (TUNING.patienceBase + TUNING.patiencePerScoop * order.length) *
      (1 + TUNING.benchBoost * run.upgrades.bench);
  }

  var NAMES = ['Ada', 'Bo', 'Cleo', 'Dino', 'Elsa', 'Finn', 'Greta', 'Hugo', 'Ivy', 'Jonas', 'Kim', 'Lina',
    'Milo', 'Nora', 'Otto', 'Pia', 'Rut', 'Sam', 'Tove', 'Ulf', 'Vera', 'Wilma', 'Yusuf', 'Zelda'];

  function newDay(run) {
    var r = rng(run.seed * 7919 + run.day * 104729);
    var n = customersForDay(run.day);
    var queue = [];
    for (var i = 0; i < n; i++) {
      var order = makeOrder(r, run.day);
      queue.push({ name: r.pick(NAMES), look: r.int(6), order: order, patience: patienceFor(run, order) });
    }
    // 3 stars = every cone right and fairly neat, served at a decent pace
    var price = TUNING.scoopPrice + run.upgrades.sign;
    var target = queue.reduce(function (s, c) { return s + c.order.length * price + Math.ceil(c.order.length * 0.6); }, 0);
    var day = {
      day: run.day,
      queue: queue,
      idx: 0,
      earned: 0,
      served: 0,
      perfect: 0,
      left: 0,
      target: target,           // coins for 3 stars
      log: [],
      t: 0
    };
    startCustomer(run, day);
    return day;
  }

  function startCustomer(run, day) {
    var c = day.queue[day.idx];
    day.cone = { stack: [], fallen: [], phase: 0 };
    if (c) { day.waitLeft = c.patience; day.waitMax = c.patience; }
  }

  function current(day) { return day.queue[day.idx] || null; }

  function dayOver(day) { return day.idx >= day.queue.length; }

  // ---------------------------------------------------------------- physics

  function coneHalf(run) { return TUNING.coneHalf + TUNING.coneHalfPer * run.upgrades.waffle; }

  function swingAmp(run, stackLen) {
    return (TUNING.swingAmp + TUNING.swingAmpPer * stackLen) * (1 - TUNING.steadyCut * run.upgrades.steady);
  }

  function swingSpeed(run) { return TUNING.swingSpeed + TUNING.swingSpeedPerDay * (run.day - 1); }

  /** Where the scooper is right now, as a sideways offset. */
  function scooperX(run, day) {
    return swingAmp(run, day.cone.stack.length) * Math.sin(day.cone.phase);
  }

  /**
   * Find the lowest level that would tip. For each level i, the scoops from
   * i up must have their centre of mass within the support under them: the
   * cone tip for i = 0, the scoop below for the rest. Returns -1 if stable.
   */
  function tipLevel(run, stack) {
    var n = stack.length;
    var sum = 0;
    var com = new Array(n);
    for (var i = n - 1; i >= 0; i--) { sum += stack[i].x; com[i] = sum / (n - i); }
    for (i = 0; i < n; i++) {
      var under = i === 0 ? 0 : stack[i - 1].x;
      var lim = i === 0 ? coneHalf(run) : TUNING.slip;
      if (Math.abs(com[i] - under) > lim) return i;
    }
    return -1;
  }

  /** Knock off everything from the tipping level up. Returns how many fell. */
  function settle(run, day) {
    var st = day.cone.stack;
    var lvl = tipLevel(run, st);
    if (lvl < 0) return 0;
    var fell = st.splice(lvl);
    var dir = 0;
    fell.forEach(function (s) { dir += s.x; });
    fell.forEach(function (s) { s.dir = dir >= 0 ? 1 : -1; day.cone.fallen.push(s); });
    return fell.length;
  }

  /** Drop a scoop of `flavor` at the scooper's current spot. */
  function drop(run, day, flavor) {
    if (dayOver(day)) return { ok: false };
    var x = scooperX(run, day);
    var st = day.cone.stack;
    st.push({ flavor: flavor, x: x, melt: 0 });
    var fell = settle(run, day);
    return { ok: true, x: x, fell: fell, height: st.length };
  }

  /**
   * Advance time. Melting scoops slowly lean further the way they already
   * lean, so a neat stack stays put and a wonky one creeps until it tips.
   * Returns events: { fell, left } for the UI to react to.
   */
  function step(run, day, dt) {
    var ev = { fell: 0, left: false };
    if (dayOver(day)) return ev;
    day.t += dt;
    day.cone.phase += swingSpeed(run) * dt;
    var fan = 1 - TUNING.fanCut * run.upgrades.fan;
    var st = day.cone.stack;
    for (var i = 0; i < st.length; i++) {
      var s = st[i];
      s.melt = Math.min(1, s.melt + TUNING.meltRate * fan * dt);
      var under = i === 0 ? 0 : st[i - 1].x;
      var lean = s.x - under;
      var move = lean * TUNING.slide * fan * (0.3 + s.melt) * dt;
      // the scoops above ride along on this one
      for (var j = i; j < st.length; j++) st[j].x += move;
    }
    ev.fell = settle(run, day);
    day.waitLeft -= dt;
    if (day.waitLeft <= 0) {
      ev.left = true;
      var c = current(day);
      day.left++;
      day.log.push({ name: c.name, pay: 0, left: true });
      nextCustomer(run, day);
    }
    return ev;
  }

  // ---------------------------------------------------------------- serving

  /** Score the cone on the stand against the order, without changing state. */
  function grade(run, day) {
    var c = current(day);
    var st = day.cone.stack;
    var order = c.order;
    var right = 0;
    for (var i = 0; i < Math.min(st.length, order.length); i++) if (st[i].flavor === order[i]) right++;
    var exact = right === order.length && st.length === order.length;
    var lean = 0, melt = 0;
    for (i = 0; i < st.length; i++) {
      lean += Math.abs(st[i].x - (i === 0 ? 0 : st[i - 1].x));
      melt += st[i].melt;
    }
    var neat = st.length ? Math.max(0, 1 - (lean / st.length) / TUNING.slip) : 0;
    melt = st.length ? melt / st.length : 0;
    var price = TUNING.scoopPrice + run.upgrades.sign;
    var pay = right * price * (0.6 + 0.4 * neat) * (1 - 0.4 * melt);
    var tip = 0, perfect = false;
    if (exact) {
      var hurry = day.waitLeft / day.waitMax;
      tip = Math.ceil(order.length * hurry * 1.5);
      if (neat >= TUNING.perfectNeat) { perfect = true; tip += 2 * run.upgrades.sprinkles + 1; }
    }
    pay = Math.round(pay) + tip;
    var mood = exact ? (perfect ? 'delighted' : 'happy') : right > 0 ? 'meh' : 'grumpy';
    return { right: right, exact: exact, neat: neat, melt: melt, tip: tip, pay: pay, perfect: perfect, mood: mood };
  }

  function serve(run, day) {
    if (dayOver(day) || !day.cone.stack.length) return null;
    var g = grade(run, day);
    var c = current(day);
    day.earned += g.pay;
    run.coins += g.pay;
    day.served++;
    run.totalServed++;
    if (g.perfect) day.perfect++;
    if (g.pay > run.bestCone) run.bestCone = g.pay;
    day.log.push({ name: c.name, pay: g.pay, mood: g.mood });
    nextCustomer(run, day);
    return g;
  }

  /** Throw the cone away and start over (costs time, not coins). */
  function bin(run, day) {
    day.cone.fallen = day.cone.fallen.concat(day.cone.stack.map(function (s) { s.dir = 0; return s; }));
    day.cone.stack = [];
  }

  function nextCustomer(run, day) {
    day.idx++;
    startCustomer(run, day);
  }

  function starsFor(day) {
    var f = day.earned / day.target;
    return f >= 1 ? 3 : f >= 0.75 ? 2 : f >= 0.45 ? 1 : 0;
  }

  /** Close the stand for the day and move the run on. */
  function endDay(run, day) {
    var s = starsFor(day);
    run.stars.push(s);
    var bonus = s * 3;
    run.coins += bonus;
    run.day++;
    return { stars: s, bonus: bonus, weekDone: run.day - 1 === TUNING.weekDays };
  }

  // ---------------------------------------------------------------- shop

  function upgradeCost(run, id) {
    var lvl = run.upgrades[id];
    var c = UPGRADE[id].cost;
    return lvl >= c.length ? null : c[lvl];
  }

  function buy(run, id) {
    var cost = upgradeCost(run, id);
    if (cost === null || run.coins < cost) return false;
    run.coins -= cost;
    run.upgrades[id]++;
    return true;
  }

  var api = {
    rng: rng, FLAVORS: FLAVORS, FLAVOR: FLAVOR, UPGRADES: UPGRADES, UPGRADE: UPGRADE, TUNING: TUNING,
    newRun: newRun, newDay: newDay, flavorsForDay: flavorsForDay, customersForDay: customersForDay,
    maxScoopsForDay: maxScoopsForDay, current: current, dayOver: dayOver,
    coneHalf: coneHalf, swingAmp: swingAmp, swingSpeed: swingSpeed, scooperX: scooperX,
    tipLevel: tipLevel, drop: drop, step: step, grade: grade, serve: serve, bin: bin,
    starsFor: starsFor, endDay: endDay, upgradeCost: upgradeCost, buy: buy
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SC = api;
})(this);
