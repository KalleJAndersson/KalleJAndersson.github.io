/*
 * Pleat & Steam: game rules.
 *
 * No DOM in this file, so Node can load it for tests and balance sims
 * (see tests/rules.test.js and tools/sim.js). The browser loads it as a
 * plain <script> and gets a global `DG`.
 *
 * Angles are radians in screen space (0 = right, -PI/2 = top, y down).
 * A pinch is one angle on the wrapper's rim. A shape asks for a number of
 * pinches, and the neater (more even) they are, the better it looks and
 * the less likely it is to burst in the steamer.
 */
(function (root) {
  'use strict';

  var TAU = Math.PI * 2;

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

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function wrap(a) { a %= TAU; return a < 0 ? a + TAU : a; }

  // ---------------------------------------------------------------- content

  /*
   * closed: pinches go all the way round (gaps wrap around).
   * Open shapes (the half-moon) are folded first, so pinches sit on the top
   * arc only, from ARC_START to ARC_END, and the two fold corners count as
   * fixed ends.
   * spin: the wrapper turns and you pinch at the top in rhythm.
   */
  var SHAPES = {
    triangle: { name: 'Three-corner', closed: true, min: 3, max: 3, base: 6, unlock: 1,
      blurb: 'Pinch three corners, evenly apart.' },
    square: { name: 'Four-corner', closed: true, min: 4, max: 4, base: 8, unlock: 2,
      blurb: 'Pinch four corners into a neat square.' },
    halfmoon: { name: 'Half-moon', closed: false, min: 3, max: 6, base: 9, unlock: 3,
      blurb: 'Fold it over, then tuck pleats along the curve.' },
    purse: { name: 'Little purse', closed: true, spin: true, min: 6, max: 10, base: 11, unlock: 5,
      blurb: 'The wrapper turns. Tap to pleat it in a steady rhythm.' }
  };
  var SHAPE_ORDER = ['triangle', 'square', 'halfmoon', 'purse'];
  var ARC_START = Math.PI, ARC_END = TAU;   // left corner, over the top, to the right corner

  var FILLINGS = {
    pork: { name: 'Pork & ginger', unlock: 1 },
    veg: { name: 'Cabbage & tofu', unlock: 1 },
    shrimp: { name: 'Shrimp', unlock: 3 },
    mushroom: { name: 'Mushroom', unlock: 6 }
  };
  var FILLING_ORDER = ['pork', 'veg', 'shrimp', 'mushroom'];

  /* A spoonful grows while you hold; 1.0 is the perfect amount. */
  var FILL = { rate: 0.75, max: 1.7, band: 0.18 };

  var GRADES = [
    { id: 'perfect', name: 'Perfect!', min: 0.85, pay: 1.5 },
    { id: 'good', name: 'Good', min: 0.6, pay: 1 },
    { id: 'okay', name: 'Okay', min: 0.3, pay: 0.6 },
    { id: 'messy', name: 'Messy', min: -1, pay: 0.3 }
  ];

  var PERKS = {
    chalk: { name: 'Chalk marks', cost: 18, desc: 'Faint guide dots show where pinches go, every day.' },
    stretchy: { name: 'Stretchy dough', cost: 16, desc: 'Dumplings can hold more steam before they burst.' },
    ladle: { name: 'Slow ladle', cost: 12, desc: 'Filling pours slower, so it is easier to stop right.' },
    susan: { name: 'Lazy Susan', cost: 12, desc: 'Purses turn slower while you pleat them.' },
    tipjar: { name: 'Tip jar', cost: 22, desc: '+3 coins for every Perfect dumpling.' },
    chili: { name: 'Chili oil', cost: 28, desc: 'Every dumpling sells for 20% more.' },
    steamer: { name: 'Bigger steamer', cost: 30, desc: 'One more dumpling fits in each basket.' },
    cat: { name: 'Lucky cat', cost: 20, desc: 'The first burst each day steams out fine instead (Good).' }
  };
  var PERK_ORDER = ['chalk', 'stretchy', 'ladle', 'susan', 'tipjar', 'chili', 'steamer', 'cat'];

  var WIN_DAY = 10;
  var BURST_LIMIT = 1.3;

  // ---------------------------------------------------------------- geometry of a fold

  /** Gaps between pinches, as fractions of the ideal gap (1 = perfect). */
  function gaps(shapeKey, angles) {
    var sh = SHAPES[shapeKey], n = angles.length, out = [], ideal, i;
    if (!n) return out;
    if (sh.closed) {
      var a = angles.map(wrap).sort(function (x, y) { return x - y; });
      ideal = TAU / n;
      for (i = 0; i < n; i++) {
        var next = i + 1 < n ? a[i + 1] : a[0] + TAU;
        out.push((next - a[i]) / ideal);
      }
    } else {
      var b = angles.map(function (v) { return clampArc(v); }).sort(function (x, y) { return x - y; });
      ideal = (ARC_END - ARC_START) / (n + 1);
      var prev = ARC_START;
      for (i = 0; i < n; i++) { out.push((b[i] - prev) / ideal); prev = b[i]; }
      out.push((ARC_END - prev) / ideal);
    }
    return out;
  }

  /** Map any angle onto the half-moon arc (top half of the wrapper). */
  function clampArc(a) {
    a = wrap(a);
    if (a >= ARC_START) return a;
    // bottom half: snap to the nearer corner
    return a < Math.PI / 2 ? ARC_END : ARC_START;
  }

  /** Where the pinches should go, lined up with the first pinch if there is one. */
  function idealAngles(shapeKey, n, first) {
    var sh = SHAPES[shapeKey], out = [], i;
    if (sh.closed) {
      var start = first == null ? -Math.PI / 2 : first;
      for (i = 0; i < n; i++) out.push(wrap(start + i * TAU / n));
    } else {
      var step = (ARC_END - ARC_START) / (n + 1);
      for (i = 1; i <= n; i++) out.push(ARC_START + i * step);
    }
    return out;
  }

  // ---------------------------------------------------------------- judging one dumpling

  function has(s, perk) { return !!(s && s.perks && s.perks.indexOf(perk) >= 0); }

  function pleatBonus(order) { return order.pleats - SHAPES[order.shape].min; }
  /** Word spreads: customers pay a little more every day. */
  function dayBonus(day) { return 1 + 0.12 * Math.max(0, (day || 1) - 1); }
  function price(order, day) { return Math.round((SHAPES[order.shape].base + pleatBonus(order)) * dayBonus(day)); }

  /**
   * attempt = { filling, fill, angles }
   * Returns how neat and well-filled it was, whether it bursts, the grade and the pay.
   */
  function judge(order, attempt, s) {
    var g = gaps(order.shape, attempt.angles);
    var dev = 0, maxGap = 1;
    g.forEach(function (v) { dev += Math.abs(v - 1); if (v > maxGap) maxGap = v; });
    dev = g.length ? dev / g.length : 1;
    if (attempt.angles.length !== order.pleats) dev = Math.max(dev, 1);
    var neat = clamp01(1 - dev / 0.5);
    var fill = attempt.fill;
    var fillScore = clamp01(1 - Math.max(0, Math.abs(fill - 1) - 0.04) / 0.4);
    var pressure = fill * (1 + 0.45 * (maxGap - 1));
    var limit = BURST_LIMIT + (has(s, 'stretchy') ? 0.15 : 0);
    var burst = pressure > limit;
    var quality = 0.55 * neat + 0.45 * fillScore;
    var grade = burst ? null : GRADES.filter(function (gr) { return quality >= gr.min; })[0];
    var notes = [];
    if (fill < 0.6) notes.push('a bit flat');
    else if (fill > 1.2) notes.push('very full');
    if (maxGap > 1.5) notes.push('one fold left a big gap');
    else if (neat >= 0.85) notes.push('lovely even pleats');
    var wrong = attempt.filling !== order.filling;
    if (wrong) notes.push('wrong filling');
    return {
      neat: neat, fillScore: fillScore, pressure: pressure, limit: limit, burst: burst,
      quality: quality, grade: grade ? grade.id : 'burst', gradeName: grade ? grade.name : 'Burst!',
      wrong: wrong, notes: notes, gaps: g
    };
  }

  function payFor(order, verdict, s) {
    if (verdict.grade === 'burst') return 0;
    var gr = GRADES.filter(function (x) { return x.id === verdict.grade; })[0];
    var p = price(order, s && s.day) * gr.pay;
    if (verdict.wrong) p *= 0.5;
    if (has(s, 'chili')) p *= 1.2;
    p = Math.round(p);
    if (verdict.grade === 'perfect' && has(s, 'tipjar')) p += 3;
    return p;
  }

  // ---------------------------------------------------------------- run state

  function quota(day) {
    var q = (17 + 3 * (day - 1)) * dayBonus(day);
    if (day > WIN_DAY) q *= Math.pow(1.12, day - WIN_DAY);   // endless mode keeps climbing
    return Math.round(q);
  }

  function unlockedShapes(day) { return SHAPE_ORDER.filter(function (k) { return SHAPES[k].unlock <= day; }); }
  function unlockedFillings(day) { return FILLING_ORDER.filter(function (k) { return FILLINGS[k].unlock <= day; }); }

  function newRun(seed) {
    return {
      seed: seed, rand: rng(seed), day: 0, coins: 0, total: 0,
      perks: [], won: false, over: false,
      basket: [], order: null, dayEarned: 0, catUsed: false, offers: []
    };
  }

  function basketSize(s) {
    var n = 4;
    s.perks.forEach(function (p) { if (p === 'steamer') n++; });
    return n;
  }

  function makeOrder(s) {
    var r = s.rand, d = s.day;
    var shapes = unlockedShapes(d);
    // the newest shape shows up more often on the day it arrives
    var newest = shapes[shapes.length - 1];
    var shape = SHAPES[newest].unlock === d && r() < 0.5 ? newest : r.pick(shapes);
    var sh = SHAPES[shape];
    var span = sh.max - sh.min;
    var grow = clamp01((d - sh.unlock) / 6);
    var pleats = sh.min + Math.round(span * clamp01(grow * 0.7 + r() * 0.5));
    return { shape: shape, pleats: pleats, filling: r.pick(unlockedFillings(d)) };
  }

  function startDay(s) {
    s.day++;
    s.basket = [];
    s.dayEarned = 0;
    s.catUsed = false;
    s.order = makeOrder(s);
    return s;
  }

  function guidesOn(s) { return s.day <= 2 || has(s, 'chalk'); }
  function fillRate(s) { return FILL.rate * (has(s, 'ladle') ? 0.65 : 1); }
  function spinSpeed(s, order) {
    // one full turn takes about 0.85 s per pleat, so taps stay relaxed
    var secs = order.pleats * 0.85 * (has(s, 'susan') ? 1.4 : 1);
    return TAU / secs;
  }

  /** Put the finished dumpling in the basket. Returns the verdict (pay is decided when it steams). */
  function submit(s, attempt) {
    var v = judge(s.order, attempt, s);
    s.basket.push({ order: s.order, attempt: attempt, verdict: v });
    s.order = s.basket.length < basketSize(s) ? makeOrder(s) : null;
    return v;
  }

  function basketFull(s) { return s.basket.length >= basketSize(s); }

  /** Steam the basket: settle bursts, pay out, check the day's quota. */
  function steam(s) {
    var earned = 0;
    s.basket.forEach(function (b) {
      if (b.verdict.grade === 'burst' && has(s, 'cat') && !s.catUsed) {
        s.catUsed = true;
        b.verdict.grade = 'good'; b.verdict.gradeName = 'Good'; b.verdict.saved = true;
      }
      b.pay = payFor(b.order, b.verdict, s);
      earned += b.pay;
    });
    s.dayEarned = earned;
    s.coins += earned;
    s.total += earned;
    var need = quota(s.day);
    var passed = earned >= need;
    if (passed && s.day >= WIN_DAY) s.won = true;
    if (!passed) s.over = true;
    return { earned: earned, quota: need, passed: passed, basket: s.basket };
  }

  // ---------------------------------------------------------------- shop

  function rollOffers(s) {
    var pool = PERK_ORDER.filter(function (k) {
      if (k === 'steamer') return s.perks.filter(function (p) { return p === 'steamer'; }).length < 2;
      return s.perks.indexOf(k) < 0;
    });
    var out = [];
    while (pool.length && out.length < 3) out.push(pool.splice(s.rand.int(pool.length), 1)[0]);
    s.offers = out;
    return out;
  }

  function perkCost(s, k) {
    var c = PERKS[k].cost;
    if (k === 'steamer') c += 20 * s.perks.filter(function (p) { return p === 'steamer'; }).length;
    return c;
  }

  function buy(s, k) {
    if (s.offers.indexOf(k) < 0) return false;
    var c = perkCost(s, k);
    if (s.coins < c) return false;
    s.coins -= c;
    s.perks.push(k);
    s.offers = s.offers.filter(function (x) { return x !== k; });
    return true;
  }

  root.DG = {
    TAU: TAU, SHAPES: SHAPES, SHAPE_ORDER: SHAPE_ORDER, FILLINGS: FILLINGS, FILLING_ORDER: FILLING_ORDER,
    FILL: FILL, GRADES: GRADES, PERKS: PERKS, PERK_ORDER: PERK_ORDER, WIN_DAY: WIN_DAY,
    ARC_START: ARC_START, ARC_END: ARC_END,
    rng: rng, wrap: wrap, gaps: gaps, clampArc: clampArc, idealAngles: idealAngles,
    judge: judge, payFor: payFor, price: price, dayBonus: dayBonus, quota: quota,
    unlockedShapes: unlockedShapes, unlockedFillings: unlockedFillings,
    newRun: newRun, startDay: startDay, makeOrder: makeOrder, basketSize: basketSize,
    guidesOn: guidesOn, fillRate: fillRate, spinSpeed: spinSpeed,
    submit: submit, basketFull: basketFull, steam: steam,
    rollOffers: rollOffers, perkCost: perkCost, buy: buy, has: has
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DG;
})(typeof window !== 'undefined' ? window : this);
