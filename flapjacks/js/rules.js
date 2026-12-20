/*
 * Flapjack Weather: game rules.
 *
 * No DOM in this file, so Node can load it for tests and balance sims
 * (see tests/rules.test.js and tools/sim.js). The browser loads it as a
 * plain <script> and gets a global `FJ`.
 *
 * World units: x is centred on the plate (0), y points UP. Each pancake is
 * PANCAKE_H tall. A pan swings left and right above the stack; tapping flips
 * the pancake out of the pan and it falls straight down while the wind
 * pushes it sideways. Time runs in fixed ticks so the landing prediction
 * (the "shadow") is exactly where the pancake will land.
 */
(function (root) {
  'use strict';

  var TICK = 1 / 120;
  var PANCAKE_H = 6;
  var PANCAKE_W = 30;
  var PLATE_W = 40;
  var DROP_H = 42;        // how far above the stack top the pan sits
  var GRAVITY = 84;       // a fall takes almost exactly 1 s
  var PAN_AMP = 38;
  var RELOAD = 0.3;       // seconds before the next pancake is in the pan
  var PERFECT = 0.07;     // perfect window as a share of pancake width
  var DAYS_TO_WIN = 10;
  var PERK_SLOTS = 4;
  var POWER_SLOTS = 2;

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
    r.range = function (a, b) { return a + r() * (b - a); };
    r.int = function (n) { return Math.floor(r() * n); };
    r.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    return r;
  }

  // ---------------------------------------------------------------- weather

  /*
   * wind: the strongest gust (sideways pull, units/s²).
   * change: seconds between gust changes [min, max].
   * calm: chance that a gust is a lull (almost no wind).
   */
  var WEATHER = {
    sunny:   { name: 'Sunny',      icon: '☀️', wind: 10,  change: [3, 5],     calm: 0.4,  desc: 'A light breeze. Perfect pancake weather.' },
    breezy:  { name: 'Breezy',     icon: '🍃', wind: 32, change: [2.5, 4.5], calm: 0.2,  desc: 'A steady wind that changes slowly.' },
    gusty:   { name: 'Gusty',      icon: '💨', wind: 40, change: [1.2, 2.5], calm: 0.25, desc: 'Gusts come and go quickly.' },
    drizzle: { name: 'Drizzle',    icon: '🌧️', wind: 26, change: [2, 4],     calm: 0.3,  desc: 'Wet pancakes slide a little further, and perfects are harder.', slide: 1.2, perfect: 0.6 },
    snow:    { name: 'Snowy',      icon: '❄️', wind: 30, change: [1.5, 3],   calm: 0.3,  desc: 'Cold hands: the pan swings slower, but flurries swirl.', pan: 0.8 },
    storm:   { name: 'Squall',     icon: '⛈️', wind: 50, change: [1.5, 3],   calm: 0.15, desc: 'Big order, big wind. Aim into the gusts!', boss: true }
  };

  function weatherFor(day, r) {
    if (day === 1) return 'sunny';
    if (day === 2) return 'breezy';
    if (day % 4 === 0) return 'storm';
    return r.pick(['breezy', 'gusty', 'drizzle', 'snow', 'sunny', 'gusty']);
  }

  /** Wind knots: [{t, a}], smoothly blended (cosine) between knots. */
  function makeGusts(weather, r, windMul, lengthSec) {
    var w = WEATHER[weather];
    var knots = [{ t: 0, a: 0 }];
    var t = 0, side = r() < 0.5 ? -1 : 1;
    while (t < lengthSec) {
      t += r.range(w.change[0], w.change[1]);
      var a;
      if (r() < w.calm) a = r.range(-0.15, 0.15) * w.wind;
      else {
        // mostly swap sides so the player has to aim both ways
        if (r() < 0.65) side = -side;
        a = side * r.range(0.35, 1) * w.wind;
      }
      knots.push({ t: t, a: a * windMul });
    }
    return knots;
  }

  function gustAt(knots, t) {
    if (t <= 0) return knots[0].a;
    var lo = 0, hi = knots.length - 1;
    if (t >= knots[hi].t) return knots[hi].a;
    while (hi - lo > 1) {
      var mid = (lo + hi) >> 1;
      if (knots[mid].t <= t) lo = mid; else hi = mid;
    }
    var k0 = knots[lo], k1 = knots[hi];
    var f = (t - k0.t) / (k1.t - k0.t);
    f = (1 - Math.cos(f * Math.PI)) / 2;
    return k0.a + (k1.a - k0.a) * f;
  }

  function windAt(rd, t) {
    if (t < rd.calmUntil) return 0;
    return gustAt(rd.gusts, t);
  }

  // ---------------------------------------------------------------- shop

  var PERKS = {
    bigladle:   { name: 'Big Ladle',     cost: 6, max: 2, desc: 'Pancakes are 15% wider (and so is the plate).' },
    castiron:   { name: 'Cast Iron Pan', cost: 5, max: 2, desc: 'The pan swings 20% slower.' },
    weathervane:{ name: 'Weathervane',   cost: 7, max: 1, desc: 'Always shows where the pancake will land.' },
    butter:     { name: 'Butter Pat',    cost: 4, max: 3, desc: '+2 batter every breakfast.' },
    maple:      { name: 'Maple Syrup',   cost: 5, max: 2, desc: 'Perfect window is 50% bigger.' },
    blueberry:  { name: 'Blueberries',   cost: 4, max: 2, desc: '+1 coin for every perfect.' },
    honey:      { name: 'Honey Glaze',   cost: 7, max: 1, desc: 'Near-perfect landings are glued to the pancake below, so they never topple.' },
    windbreak:  { name: 'Hedge Windbreak', cost: 6, max: 2, desc: 'Wind is 25% weaker.' }
  };

  var POWERS = {
    spatula: { name: 'Spatula Nudge', cost: 3, desc: 'Slide the top pancake straight over the one below.' },
    calm:    { name: 'Still Air',     cost: 3, desc: 'No wind for 6 seconds.' },
    syrup:   { name: 'Syrup Drizzle', cost: 2, desc: 'The next pancake that lands is glued in place.' },
    batter:  { name: 'Extra Batter',  cost: 2, desc: '+3 batter right now.' }
  };

  function perkCount(s, id) {
    var n = 0;
    for (var i = 0; i < s.perks.length; i++) if (s.perks[i] === id) n++;
    return n;
  }

  // ---------------------------------------------------------------- run

  function newRun(seed) {
    var s = {
      seed: seed >>> 0,
      r: rng(seed),
      day: 0,
      hearts: 3,
      coins: 0,
      score: 0,
      perks: [],
      powers: [],
      phase: 'title',
      won: false,
      offers: [],
      rerollCost: 2,
      nextWeather: 'sunny',
      round: null,
      history: []
    };
    return s;
  }

  function orderSize(day) { return Math.min(4 + day, 22); }

  function panSpeed(s, weather) {
    var w = 1.5 + 0.07 * (s.day - 1);
    if (w > 2.4) w = 2.4;
    w *= Math.pow(0.8, perkCount(s, 'castiron'));
    if (WEATHER[weather].pan) w *= WEATHER[weather].pan;
    return w;
  }

  function startRound(s) {
    s.day++;
    var weather = s.day === 1 ? 'sunny' : s.nextWeather;
    var endless = Math.max(0, s.day - DAYS_TO_WIN);
    var windMul = Math.pow(0.75, perkCount(s, 'windbreak')) * (1 + 0.06 * endless);
    var target = orderSize(s.day) + (WEATHER[weather].boss ? 2 : 0);
    var width = PANCAKE_W * Math.pow(1.15, perkCount(s, 'bigladle'));
    var pw = PERFECT * Math.pow(1.5, perkCount(s, 'maple')) * (WEATHER[weather].perfect || 1);
    s.round = {
      weather: weather,
      target: target,
      batter: target + 3 + 2 * perkCount(s, 'butter'),
      width: width,
      plateW: PLATE_W * Math.pow(1.15, perkCount(s, 'bigladle')),
      perfectW: pw * width,
      slide: WEATHER[weather].slide || 1,
      panW: panSpeed(s, weather),
      panPhase: s.r.range(0, Math.PI * 2),
      gusts: makeGusts(weather, s.r, windMul, 900),
      calmUntil: -1,
      t: 0,
      acc: 0,
      stack: [],
      falling: null,
      reload: 0,
      landed: 0, perfects: 0, streak: 0, bestStreak: 0, lost: 0, toppled: 0, maxLean: 0,
      glueNext: false,
      ended: null,
      events: []
    };
    s.phase = 'play';
    return s.round;
  }

  function panX(rd) { return PAN_AMP * Math.sin(rd.panPhase); }

  /** Height of the stack top surface. */
  function topY(rd) { return rd.stack.length * PANCAKE_H; }

  /** What the next pancake would land on: the top pancake or the plate. */
  function support(rd) {
    var n = rd.stack.length;
    return n ? { x: rd.stack[n - 1].x, w: rd.stack[n - 1].w } : { x: 0, w: rd.plateW };
  }

  function canDrop(s) {
    var rd = s.round;
    return s.phase === 'play' && !rd.ended && !rd.falling && rd.reload <= 0 && rd.batter > 0;
  }

  function drop(s) {
    if (!canDrop(s)) return false;
    var rd = s.round;
    rd.batter--;
    rd.falling = { x: panX(rd), y: topY(rd) + DROP_H, vx: 0, vy: 0, w: rd.width, age: 0 };
    rd.events.push({ type: 'flip' });
    return true;
  }

  /** One fixed step of a falling pancake. Returns true when it reaches the top. */
  function fallTick(f, wind, floorY) {
    f.vx += wind * TICK;
    f.vy -= GRAVITY * TICK;
    f.x += f.vx * TICK;
    f.y += f.vy * TICK;
    f.age += TICK;
    return f.y <= floorY;
  }

  /**
   * Where the pancake would land if it were dropped now (or where the one in
   * the air will land). Uses the same ticks as the real game, so it is exact.
   */
  function predict(s) {
    var rd = s.round;
    var f = rd.falling
      ? { x: rd.falling.x, y: rd.falling.y, vx: rd.falling.vx, vy: rd.falling.vy, age: rd.falling.age }
      : { x: panX(rd), y: topY(rd) + DROP_H, vx: 0, vy: 0, age: 0 };
    var floor = topY(rd), t = rd.t, guard = 0;
    while (guard++ < 2000) {
      t += TICK;
      if (fallTick(f, windAt(rd, t), floor)) break;
    }
    return f.x;
  }

  /**
   * Stability: going down from the top, the centre of mass of every pancake
   * above a layer must sit over that layer (or the plate). A pancake glued to
   * the one below moves with it, so that joint never breaks.
   * Returns the index of the lowest pancake that slides off (everything from
   * there up falls), or -1 when the stack stands.
   */
  function findTopple(rd) {
    var st = rd.stack, n = st.length;
    var sum = 0, cnt = 0, fall = -1;
    for (var i = n - 1; i >= 0; i--) {
      sum += st[i].x; cnt++;
      var com = sum / cnt;
      var below = i > 0 ? st[i - 1] : { x: 0, w: rd.plateW };
      if (st[i].glued && i > 0) continue;
      if (Math.abs(com - below.x) > below.w / 2) fall = i;
    }
    return fall;
  }

  /** How close the stack is to toppling, 0 (steady) .. 1 (about to go). */
  function wobble(rd) {
    var st = rd.stack, n = st.length, sum = 0, cnt = 0, worst = 0;
    for (var i = n - 1; i >= 0; i--) {
      sum += st[i].x; cnt++;
      if (st[i].glued && i > 0) continue;
      var below = i > 0 ? st[i - 1] : { x: 0, w: rd.plateW };
      var v = Math.abs(sum / cnt - below.x) / (below.w / 2);
      if (v > worst) worst = v;
    }
    return Math.min(1, worst);
  }

  function land(s) {
    var rd = s.round, f = rd.falling;
    rd.falling = null;
    rd.reload = RELOAD;
    var sup = support(rd);
    var off = f.x - sup.x;
    var honey = perkCount(s, 'honey') > 0;
    if (Math.abs(off) <= rd.perfectW) {
      rd.stack.push({ x: sup.x, w: f.w, glued: rd.stack.length > 0, perfect: true });
      rd.glueNext = false;
      rd.landed++; rd.perfects++; rd.streak++;
      if (rd.streak > rd.bestStreak) rd.bestStreak = rd.streak;
      // taller towers pay more: every layer adds to what a flip is worth
      var pts = 25 * Math.min(rd.streak, 5) + heightBonus(rd.stack.length);
      s.score += pts;
      rd.events.push({ type: 'perfect', x: sup.x, streak: rd.streak, pts: pts });
      if (rd.streak % 3 === 0) {
        rd.batter++;
        rd.events.push({ type: 'bonus', text: '+1 batter' });
      }
    } else {
      off *= rd.slide;
      if (Math.abs(off) > sup.w / 2) {
        rd.lost++; rd.streak = 0;
        rd.events.push({ type: 'miss', x: sup.x + off, dir: off < 0 ? -1 : 1 });
      } else {
        var glued = rd.stack.length > 0 && (rd.glueNext || (honey && Math.abs(off) <= rd.perfectW * 2.5));
        rd.glueNext = false;
        rd.stack.push({ x: sup.x + off, w: f.w, glued: glued, perfect: false });
        rd.landed++; rd.streak = 0;
        var lp = 10 + heightBonus(rd.stack.length);
        s.score += lp;
        var lean = wobble(rd);
        rd.events.push({ type: 'land', x: sup.x + off, glued: glued, pts: lp });
        var k = findTopple(rd);
        if (k < 0 && lean > rd.maxLean) rd.maxLean = lean;
        if (k >= 0) {
          var gone = rd.stack.splice(k);
          rd.toppled += gone.length;
          rd.events.push({ type: 'topple', from: k, pancakes: gone });
        }
      }
    }
    checkEnd(s);
  }

  /** Extra points for each layer above the 4th: 5 per layer, so a 20-high tower's top flip is worth +80. */
  function heightBonus(h) { return Math.max(0, h - 4) * 5; }

  /**
   * Style points for a served tower, shown on the order card.
   * Clean stack (nothing spilled or toppled), all-syrup tower (every pancake a perfect),
   * daredevil lean (stood while leaning past 70% of the tipping point), long perfect streak.
   */
  function towerBonuses(s, rd) {
    var b = [], h = rd.stack.length;
    if (!rd.lost && !rd.toppled) b.push(['Clean tower', 20 * h]);
    if (rd.perfects >= h && h > 0) b.push(['All-syrup tower', 40 * h]);
    if (rd.maxLean >= 0.7) b.push(['Daredevil lean', Math.round(300 * rd.maxLean)]);
    if (rd.bestStreak >= 6) b.push(['Streak of ' + rd.bestStreak, 25 * rd.bestStreak]);
    return b;
  }

  function checkEnd(s) {
    var rd = s.round;
    if (rd.ended) return;
    if (rd.stack.length >= rd.target) endRound(s, 'served');
    else if (rd.batter <= 0 && !rd.falling) endRound(s, 'short');
  }

  function endRound(s, how) {
    var rd = s.round;
    rd.ended = how;
    var blue = perkCount(s, 'blueberry');
    var pay = [];
    if (how === 'served') {
      pay.push(['Order served', 3]);
      if (WEATHER[rd.weather].boss) pay.push(['Squall bonus', 3]);
      if (rd.batter > 0) pay.push(['Spare batter ×' + rd.batter, rd.batter]);
      s.score += 50 * s.day;
      rd.bonuses = towerBonuses(s, rd);
      rd.bonuses.forEach(function (b) { s.score += b[1]; });
    } else {
      rd.bonuses = [];
      s.hearts--;
      pay.push(['Short stack (tip anyway)', 1]);
    }
    if (rd.perfects) pay.push(['Perfects ×' + rd.perfects, rd.perfects * (1 + blue)]);
    var total = 0;
    pay.forEach(function (p) { total += p[1]; });
    s.coins += total;
    rd.payout = pay;
    rd.coinsEarned = total;
    s.history.push({ day: s.day, weather: rd.weather, served: how === 'served', perfects: rd.perfects, lost: rd.lost, toppled: rd.toppled });
    rd.events.push({ type: how });
    if (how === 'served' && s.day === DAYS_TO_WIN) s.won = true;
    s.nextWeather = weatherFor(s.day + 1, s.r);
    if (s.hearts <= 0) s.phase = 'over';
    else { s.phase = 'shop'; s.rerollCost = 2; rollOffers(s); }
  }

  /** Advance the game by dt seconds (any size; runs fixed ticks inside). */
  function step(s, dt) {
    var rd = s.round;
    if (!rd || rd.ended) return;
    rd.acc += Math.min(dt, 0.25);
    while (rd.acc >= TICK && !rd.ended) {
      rd.acc -= TICK;
      rd.t += TICK;
      rd.panPhase += rd.panW * TICK;
      if (rd.reload > 0) rd.reload -= TICK;
      if (rd.falling && fallTick(rd.falling, windAt(rd, rd.t), topY(rd))) land(s);
    }
  }

  function takeEvents(s) {
    if (!s.round) return [];
    var e = s.round.events;
    s.round.events = [];
    return e;
  }

  // ---------------------------------------------------------------- shop

  function rollOffers(s) {
    var pool = [];
    Object.keys(PERKS).forEach(function (id) {
      if (perkCount(s, id) < PERKS[id].max) pool.push({ kind: 'perk', id: id });
    });
    Object.keys(POWERS).forEach(function (id) { pool.push({ kind: 'power', id: id }); });
    var offers = [];
    while (offers.length < 3 && pool.length) {
      var i = s.r.int(pool.length);
      offers.push(pool.splice(i, 1)[0]);
    }
    // always at least one perk if one is left
    if (!offers.some(function (o) { return o.kind === 'perk'; })) {
      var perks = pool.filter(function (o) { return o.kind === 'perk'; });
      if (perks.length) offers[0] = s.r.pick(perks);
    }
    offers.forEach(function (o) { o.cost = (o.kind === 'perk' ? PERKS : POWERS)[o.id].cost; o.sold = false; });
    s.offers = offers;
  }

  function canBuy(s, i) {
    var o = s.offers[i];
    if (!o || o.sold || s.phase !== 'shop' || s.coins < o.cost) return false;
    if (o.kind === 'perk') return s.perks.length < PERK_SLOTS && perkCount(s, o.id) < PERKS[o.id].max;
    return s.powers.length < POWER_SLOTS;
  }

  function buy(s, i) {
    if (!canBuy(s, i)) return false;
    var o = s.offers[i];
    s.coins -= o.cost;
    o.sold = true;
    (o.kind === 'perk' ? s.perks : s.powers).push(o.id);
    return true;
  }

  function sellPerk(s, i) {
    if (s.phase !== 'shop' || i < 0 || i >= s.perks.length) return false;
    var id = s.perks.splice(i, 1)[0];
    s.coins += Math.floor(PERKS[id].cost / 2);
    return true;
  }

  function reroll(s) {
    if (s.phase !== 'shop' || s.coins < s.rerollCost) return false;
    s.coins -= s.rerollCost;
    s.rerollCost++;
    rollOffers(s);
    return true;
  }

  function usePower(s, i) {
    var rd = s.round;
    if (s.phase !== 'play' || !rd || rd.ended || i < 0 || i >= s.powers.length) return false;
    var id = s.powers[i];
    if (id === 'spatula') {
      var n = rd.stack.length;
      if (!n) return false;
      rd.stack[n - 1].x = n > 1 ? rd.stack[n - 2].x : 0;
    } else if (id === 'calm') {
      rd.calmUntil = rd.t + 6;
    } else if (id === 'syrup') {
      rd.glueNext = true;
    } else if (id === 'batter') {
      rd.batter += 3;
    }
    s.powers.splice(i, 1);
    rd.events.push({ type: 'power', id: id });
    return true;
  }

  /** Should the landing shadow be shown? First two breakfasts, or with the Weathervane. */
  function showsShadow(s) {
    return s.day <= 2 || perkCount(s, 'weathervane') > 0;
  }

  var FJ = {
    TICK: TICK, PANCAKE_H: PANCAKE_H, PANCAKE_W: PANCAKE_W, PLATE_W: PLATE_W, DROP_H: DROP_H,
    PAN_AMP: PAN_AMP, DAYS_TO_WIN: DAYS_TO_WIN, PERK_SLOTS: PERK_SLOTS, POWER_SLOTS: POWER_SLOTS,
    WEATHER: WEATHER, PERKS: PERKS, POWERS: POWERS,
    rng: rng, weatherFor: weatherFor, makeGusts: makeGusts, gustAt: gustAt, windAt: windAt,
    newRun: newRun, startRound: startRound, orderSize: orderSize, panX: panX, topY: topY, support: support,
    canDrop: canDrop, drop: drop, predict: predict, step: step, takeEvents: takeEvents,
    findTopple: findTopple, wobble: wobble, heightBonus: heightBonus, towerBonuses: towerBonuses, perkCount: perkCount,
    rollOffers: rollOffers, canBuy: canBuy, buy: buy, sellPerk: sellPerk, reroll: reroll, usePower: usePower,
    showsShadow: showsShadow
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = FJ;
  else root.FJ = FJ;
})(this);
