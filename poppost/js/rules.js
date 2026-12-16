/*
 * Pop Post: game rules.
 *
 * No DOM in this file, so Node can load it for tests (tests/rules.test.js).
 * The browser loads it as a plain <script> and gets a global `PP`.
 *
 * A "shift" is one day at the post office: 5 parcels roll past on the belt.
 * Each parcel is wrapped in a 3 x 4 sheet of bubble wrap. On the belt's
 * bumps (the beat) a bubble lights up, and you pop it right on the bump to
 * soak up the jolt. Misses crack the fragile thing inside.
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

  // ---------------------------------------------------------------- constants

  var COLS = 3, ROWS = 4, CELLS = COLS * ROWS;
  var COUNT_IN = 4;            // beats of belt before the first bubble
  var PARCELS_PER_SHIFT = 5;
  var INTACT_TO_PASS = 3;      // parcels that must arrive whole to clear the day
  var BASE_HEARTS = 3;         // misses a parcel can take; the 3rd one breaks it
  var LAST_STORY_DAY = 7;

  // Timing windows in milliseconds either side of the bump.
  var PERFECT_MS = 75, GOOD_MS = 150;

  var ITEMS = [
    { id: 'teapot', name: 'Granny’s teapot', icon: '🫖' },
    { id: 'eggs', name: 'Six fresh eggs', icon: '🥚' },
    { id: 'globe', name: 'A snow globe', icon: '🔮' },
    { id: 'vase', name: 'An old vase', icon: '🏺' },
    { id: 'bulb', name: 'A light bulb', icon: '💡' },
    { id: 'cake', name: 'A birthday cake', icon: '🎂' },
    { id: 'glass', name: 'Fancy glasses', icon: '🍷' },
    { id: 'plant', name: 'A potted cactus', icon: '🌵' },
    { id: 'fish', name: 'A goldfish (in a bag)', icon: '🐠' },
    { id: 'lamp', name: 'A paper lantern', icon: '🏮' },
    { id: 'trophy', name: 'A glass trophy', icon: '🏆' },
    { id: 'record', name: 'A vinyl record', icon: '💿' }
  ];

  var PERKS = [
    { id: 'softHands', name: 'Soft Hands', cost: 6, desc: 'Timing is 30% more forgiving.' },
    { id: 'doubleWrap', name: 'Double Wrap', cost: 8, desc: 'Each parcel can take one more miss.' },
    { id: 'slowBelt', name: 'Slow Belt', cost: 6, desc: 'The belt runs 10% slower.' },
    { id: 'golden', name: 'Golden Bubbles', cost: 5, desc: 'One gold bubble per parcel: triple points and +1 stamp.' },
    { id: 'comboTape', name: 'Combo Tape', cost: 7, desc: 'Your combo bonus climbs twice as fast.' },
    { id: 'luckySticker', name: 'Lucky Sticker', cost: 5, desc: 'The first miss on each parcel keeps your combo.' }
  ];

  function perkById(id) {
    for (var i = 0; i < PERKS.length; i++) if (PERKS[i].id === id) return PERKS[i];
    return null;
  }

  // ---------------------------------------------------------------- days

  /**
   * How a day plays. Notes are placed on a grid of half beats.
   *   gaps: the spacings (in beats) the chart picks from.
   *   doubles: chance that a note is paired with a second bubble on the same bump.
   */
  function dayConfig(day) {
    var table = [
      null,
      { bpm: 80, notes: 7, gaps: [2, 1, 1], doubles: 0 },
      { bpm: 86, notes: 8, gaps: [1, 1, 2], doubles: 0 },
      { bpm: 92, notes: 9, gaps: [1, 1, 1, 2, 0.5], doubles: 0 },
      { bpm: 96, notes: 10, gaps: [1, 1, 0.5, 2], doubles: 0.12 },
      { bpm: 102, notes: 10, gaps: [1, 0.5, 1, 1.5], doubles: 0.15 },
      { bpm: 108, notes: 11, gaps: [1, 0.5, 0.5, 1, 2], doubles: 0.18 },
      { bpm: 114, notes: 12, gaps: [1, 0.5, 0.5, 1, 1.5], doubles: 0.2 }
    ];
    if (day <= LAST_STORY_DAY) return table[Math.max(1, day)];
    // Endless: a little faster and busier every day, capped so it stays casual.
    var extra = day - LAST_STORY_DAY;
    return { bpm: Math.min(120, 114 + extra * 2), notes: 12, gaps: [1, 0.5, 0.5, 1, 1.5], doubles: Math.min(0.35, 0.2 + extra * 0.03) };
  }

  function bpmFor(day, perks) {
    var b = dayConfig(day).bpm;
    if (perks && perks.slowBelt) b = Math.round(b * 0.9);
    return b;
  }

  function windows(perks) {
    var k = perks && perks.softHands ? 1.3 : 1;
    return { perfect: PERFECT_MS * k, good: GOOD_MS * k };
  }

  // ---------------------------------------------------------------- charts

  function cellXY(c) { return { x: c % COLS, y: Math.floor(c / COLS) }; }

  function cellDist(a, b) {
    var p = cellXY(a), q = cellXY(b);
    return Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
  }

  /**
   * Build the bubble pattern for one parcel. Every bubble pops at most once.
   * Quick notes (half a beat apart) go to a neighbouring bubble, so a thumb
   * can reach them; slow notes can jump anywhere.
   * Returns notes sorted by beat: [{ beat, cell, golden }].
   */
  function makeChart(r, cfg, perks) {
    var free = [];
    for (var i = 0; i < CELLS; i++) free.push(i);
    function take(pred) {
      var ok = free.filter(pred);
      if (!ok.length) ok = free.slice();
      var c = r.pick(ok);
      free.splice(free.indexOf(c), 1);
      return c;
    }
    var notes = [];
    var beat = COUNT_IN, prev = -1, count = Math.min(cfg.notes, CELLS);
    while (notes.length < count) {
      var gap = notes.length ? r.pick(cfg.gaps) : 0;
      // Keep every note on a half beat; quick gaps only after a full-beat note
      // so the pattern never turns into a drum roll.
      if (gap < 1 && notes.length && notes[notes.length - 1].beat % 1 !== 0) gap = 1;
      beat += gap;
      var quick = gap < 1;
      var cell = take(function (c) { return prev < 0 || (quick ? cellDist(c, prev) === 1 : cellDist(c, prev) >= 1); });
      notes.push({ beat: beat, cell: cell, golden: false });
      prev = cell;
      if (notes.length < count && cfg.doubles && !quick && r() < cfg.doubles) {
        // A second bubble on the same bump, on the other side of the sheet.
        var p = cellXY(cell);
        var other = take(function (c) { return cellXY(c).x !== p.x && cellDist(c, cell) <= 3; });
        notes.push({ beat: beat, cell: other, golden: false });
        beat += 1; // breathing room after a double
      }
    }
    if (perks && perks.golden) notes[r.int(notes.length)].golden = true;
    return notes;
  }

  /** Beat at which the parcel is done and slides off the belt. */
  function chartEnd(notes) {
    return notes[notes.length - 1].beat + 2;
  }

  // ---------------------------------------------------------------- judging

  /** dt = tap time minus bump time, in ms. Returns 'perfect', 'good' or null. */
  function judge(dt, win) {
    var a = Math.abs(dt);
    if (a <= win.perfect) return 'perfect';
    if (a <= win.good) return 'good';
    return null;
  }

  /** Score multiplier for the current combo: x1, x1.5, x2 ... capped at x3. */
  function comboMult(combo, perks) {
    var step = perks && perks.comboTape ? 4 : 8;
    return Math.min(3, 1 + Math.floor(combo / step) * 0.5);
  }

  // ---------------------------------------------------------------- run state

  function newRun(seed) {
    return {
      seed: (seed >>> 0) || 1,
      day: 1,
      stamps: 0,
      perks: {},
      best: 0,
      totalScore: 0,
      bestDay: 1,
      shift: null
    };
  }

  function startShift(run) {
    var r = rng(run.seed * 7919 + run.day * 104729 + (run.totalScore % 9973));
    var cfg = dayConfig(run.day);
    var items = ITEMS.slice();
    var parcels = [];
    for (var i = 0; i < PARCELS_PER_SHIFT; i++) {
      var item = items.splice(r.int(items.length), 1)[0];
      parcels.push(newParcel(item, makeChart(r, cfg, run.perks), run.perks));
    }
    run.shift = {
      day: run.day,
      bpm: bpmFor(run.day, run.perks),
      parcels: parcels,
      index: 0,
      score: 0,
      done: false
    };
    return run.shift;
  }

  function newParcel(item, notes, perks) {
    return {
      item: item,
      notes: notes.map(function (n) { return { beat: n.beat, cell: n.cell, golden: n.golden, grade: null }; }),
      hearts: BASE_HEARTS + (perks && perks.doubleWrap ? 1 : 0),
      combo: 0,
      maxCombo: 0,
      score: 0,
      misses: 0,
      perfects: 0,
      goods: 0,
      golds: 0,
      broken: false,
      finished: false
    };
  }

  /** Pop a note. grade is 'perfect' or 'good'. Returns the points earned. */
  function hit(parcel, idx, grade, perks) {
    var n = parcel.notes[idx];
    if (!n || n.grade) return 0;
    n.grade = grade;
    parcel.combo++;
    if (parcel.combo > parcel.maxCombo) parcel.maxCombo = parcel.combo;
    var base = grade === 'perfect' ? 100 : 50;
    if (grade === 'perfect') parcel.perfects++; else parcel.goods++;
    if (n.golden) { base *= 3; parcel.golds++; }
    var pts = Math.round(base * comboMult(parcel.combo, perks));
    parcel.score += pts;
    return pts;
  }

  /** A bump went by without its pop. Returns true if this miss broke the item. */
  function miss(parcel, idx, perks) {
    var n = parcel.notes[idx];
    if (!n || n.grade) return false;
    n.grade = 'miss';
    parcel.misses++;
    var lucky = perks && perks.luckySticker && parcel.misses === 1;
    if (!lucky) parcel.combo = 0;
    if (parcel.broken) return false;
    parcel.hearts--;
    if (parcel.hearts <= 0) { parcel.hearts = 0; parcel.broken = true; return true; }
    return false;
  }

  /**
   * Stars for a parcel: 0 if broken, 1 if it got there, 2 with no misses,
   * 3 with no misses and at least 80% perfect pops.
   * Stamps (shop money): stars, +1 per gold bubble popped.
   */
  function parcelResult(parcel) {
    var total = parcel.notes.length;
    var stars = 0;
    if (!parcel.broken) {
      stars = 1;
      if (parcel.misses === 0) {
        stars = 2;
        if (parcel.perfects >= Math.ceil(total * 0.8)) stars = 3;
      }
    }
    var accuracy = total ? (parcel.perfects + parcel.goods * 0.5) / total : 0;
    return {
      item: parcel.item,
      intact: !parcel.broken,
      stars: stars,
      stamps: stars + parcel.golds,
      accuracy: accuracy,
      score: parcel.score
    };
  }

  /** Close the current parcel and move on. Returns its result. */
  function finishParcel(run) {
    var sh = run.shift, p = sh.parcels[sh.index];
    // Anything not popped by now counts as a miss.
    for (var i = 0; i < p.notes.length; i++) if (!p.notes[i].grade) miss(p, i, run.perks);
    p.finished = true;
    var res = parcelResult(p);
    sh.score += res.score;
    sh.index++;
    if (sh.index >= sh.parcels.length) sh.done = true;
    return res;
  }

  function shiftSummary(run) {
    var sh = run.shift;
    var results = sh.parcels.map(parcelResult);
    var intact = results.filter(function (r) { return r.intact; }).length;
    var stars = results.reduce(function (a, r) { return a + r.stars; }, 0);
    var stamps = results.reduce(function (a, r) { return a + r.stamps; }, 0);
    var passed = intact >= INTACT_TO_PASS;
    var bonus = passed ? 2 + (stars === sh.parcels.length * 3 ? 3 : 0) : 0;
    return { results: results, intact: intact, stars: stars, stamps: stamps + bonus, bonus: bonus, passed: passed, score: sh.score };
  }

  /**
   * Apply the end of a shift to the run: bank stamps and score, and move to
   * the next day if enough parcels arrived whole. A failed day is simply
   * played again; there is no game over.
   */
  function endShift(run) {
    var sum = shiftSummary(run);
    run.stamps += sum.stamps;
    run.totalScore += sum.score;
    if (sum.score > run.best) run.best = sum.score;
    if (sum.passed) run.day++;
    if (run.day > run.bestDay) run.bestDay = run.day;
    run.shift = null;
    return sum;
  }

  // ---------------------------------------------------------------- shop

  function canBuy(run, id) {
    var p = perkById(id);
    return !!p && !run.perks[id] && run.stamps >= p.cost;
  }

  function buy(run, id) {
    if (!canBuy(run, id)) return false;
    run.stamps -= perkById(id).cost;
    run.perks[id] = true;
    return true;
  }

  // ---------------------------------------------------------------- export

  var PP = {
    COLS: COLS, ROWS: ROWS, CELLS: CELLS, COUNT_IN: COUNT_IN,
    PARCELS_PER_SHIFT: PARCELS_PER_SHIFT, INTACT_TO_PASS: INTACT_TO_PASS,
    BASE_HEARTS: BASE_HEARTS, LAST_STORY_DAY: LAST_STORY_DAY,
    ITEMS: ITEMS, PERKS: PERKS, perkById: perkById,
    rng: rng, dayConfig: dayConfig, bpmFor: bpmFor, windows: windows,
    cellXY: cellXY, cellDist: cellDist, makeChart: makeChart, chartEnd: chartEnd,
    judge: judge, comboMult: comboMult,
    newRun: newRun, startShift: startShift, newParcel: newParcel,
    hit: hit, miss: miss, parcelResult: parcelResult, finishParcel: finishParcel,
    shiftSummary: shiftSummary, endShift: endShift, canBuy: canBuy, buy: buy
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PP;
  else root.PP = PP;
})(this);
