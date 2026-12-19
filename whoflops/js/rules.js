/* Who Flops First: rules with no DOM (node whoflops/tests/rules.test.js).
 *
 * Every level is a race to disaster. Four people move up four lanes toward a
 * hazard. Their speed (shown as ▲ marks), the distance to the hazard, patches
 * that slow them down (glue) or speed them up (ice), and a late start (⏰) are
 * all visible, so a sharp eye can work out who flops first. Later levels ask
 * who flops LAST instead.
 *
 * Levels come from a fixed seed, so level 7 is the same for everyone.
 */
(function (root) {
  'use strict';

  var LEVELS = 30;
  var LANES = 4;
  var TRACK = 440;               // longest possible run, in stage pixels
  var BASE = 34, STEP = 22;      // px/s at speed 1, extra per speed mark
  var MULT = { slow: 0.5, fast: 2 };

  var THEMES = [
    { id: 'banana', name: 'Banana Dash', hazard: '🍌', ground: '#5d8c3a', lane: '#6fa246' },
    { id: 'ice', name: 'Thin Ice', hazard: '🕳️', ground: '#9fd3ee', lane: '#c9ecff' },
    { id: 'soap', name: 'Soapy Café', hazard: '🧼', ground: '#c9a27a', lane: '#e2c29c' },
    { id: 'rake', name: 'Garden Party', hazard: '🪵', ground: '#4f7d33', lane: '#63963f' },
    { id: 'skate', name: 'Skate Park', hazard: '🪨', ground: '#8a8f99', lane: '#a5abb5' }
  ];
  var FOLKS = ['🧑', '👵', '🧔', '👩‍🦰', '🧒', '👴', '🤵', '👩‍🍳', '🧑‍🎤', '🦸', '🧙', '🤠'];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The stretches of a lane from the start to the hazard, each with its speed multiplier.
  function pieces(lane) {
    var out = [], at = 0;
    lane.zones.slice().sort(function (a, b) { return a.from - b.from; }).forEach(function (z) {
      var from = Math.min(z.from, lane.hazardAt), to = Math.min(z.to, lane.hazardAt);
      if (from > at) out.push({ len: from - at, mult: 1 });
      if (to > from) out.push({ len: to - from, mult: MULT[z.kind] });
      at = Math.max(at, to);
    });
    if (lane.hazardAt > at) out.push({ len: lane.hazardAt - at, mult: 1 });
    return out;
  }
  function speedOf(lane) { return BASE + STEP * lane.speed; }

  // Seconds from the whistle until this person hits their hazard.
  function flopTime(lane) {
    var v = speedOf(lane);
    return lane.wait + pieces(lane).reduce(function (t, p) { return t + p.len / (v * p.mult); }, 0);
  }

  // How far along the lane the person is at time t (stops at the hazard).
  function posAt(lane, t) {
    var v = speedOf(lane), left = t - lane.wait, pos = 0;
    if (left <= 0) return 0;
    var ps = pieces(lane);
    for (var i = 0; i < ps.length; i++) {
      var need = ps[i].len / (v * ps[i].mult);
      if (left < need) return pos + left * v * ps[i].mult;
      left -= need; pos += ps[i].len;
    }
    return lane.hazardAt;
  }

  // What each level may use, by level number (1-based).
  function recipe(n) {
    return {
      mode: n >= 21 && n % 2 === 0 ? 'last' : 'first',
      slow: n >= 6, fast: n >= 11, wait: n >= 16,
      // how much later the runner-up must flop, as a ratio: easy early, tight later
      margin: Math.max(1.07, 1.4 - n * 0.012)
    };
  }

  function makeLevel(n) {
    var rand = rng(9001 + n * 7919), rc = recipe(n);
    var theme = THEMES[(n - 1) % THEMES.length];
    var folks = FOLKS.slice(), lanes, times, order, tries = 0;
    function pick(arr) { return arr.splice(Math.floor(rand() * arr.length), 1)[0]; }
    do {
      tries++;
      var pool = folks.slice();
      lanes = [];
      for (var i = 0; i < LANES; i++) {
        var hazardAt = Math.round(200 + rand() * (TRACK - 200));
        var lane = { who: pick(pool), speed: 1 + Math.floor(rand() * 4), hazardAt: hazardAt, zones: [], wait: 0 };
        var kinds = [];
        if (rc.slow && rand() < 0.55) kinds.push('slow');
        if (rc.fast && rand() < 0.5) kinds.push('fast');
        kinds.forEach(function (kind, k) {
          var len = Math.round(50 + rand() * 90);
          var from = Math.round(30 + k * (hazardAt / 2) + rand() * Math.max(0, hazardAt / 2 - len - 30));
          if (from + len < hazardAt - 10) lane.zones.push({ from: from, to: from + len, kind: kind });
        });
        if (rc.wait && rand() < 0.4) lane.wait = 1 + Math.floor(rand() * 3);
        lanes.push(lane);
      }
      times = lanes.map(flopTime);
      order = times.map(function (t, i) { return i; }).sort(function (a, b) { return times[a] - times[b]; });
      var ok = rc.mode === 'first'
        ? times[order[1]] / times[order[0]] >= rc.margin
        : times[order[3]] / times[order[2]] >= rc.margin;
      // A level that a straight "nearest hazard wins" or "fastest wins" guess solves is boring after level 3.
      if (ok && n > 3) {
        var target = rc.mode === 'first' ? order[0] : order[3];
        var near = lanes.map(function (l) { return l.hazardAt; });
        var nearest = near.indexOf(rc.mode === 'first' ? Math.min.apply(null, near) : Math.max.apply(null, near));
        if (nearest === target && rand() < 0.6) ok = false;
      }
    } while (!ok && tries < 5000);
    return {
      n: n, theme: theme, mode: rc.mode, lanes: lanes, times: times,
      answer: rc.mode === 'first' ? order[0] : order[3],
      order: order
    };
  }

  function guess(level, i) { return i === level.answer; }

  function freshSave() { return { unlocked: 1, stars: {}, plays: 0 }; }

  // Count a guess. Right on the first try earns the level's star.
  function finishLevel(save, level, right, firstTry) {
    save.plays++;
    if (right) {
      if (firstTry) save.stars[level.n] = 1;
      save.unlocked = Math.min(LEVELS, Math.max(save.unlocked, level.n + 1));
      if (level.n === LEVELS) save.done = true;
    }
    return save;
  }
  function starCount(save) { return Object.keys(save.stars).length; }

  var api = { LEVELS: LEVELS, LANES: LANES, TRACK: TRACK, THEMES: THEMES, rng: rng, makeLevel: makeLevel,
    flopTime: flopTime, posAt: posAt, pieces: pieces, recipe: recipe, guess: guess,
    freshSave: freshSave, finishLevel: finishLevel, starCount: starCount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
