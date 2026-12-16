/*
 * Squeaky Peek: game rules.
 *
 * No DOM in this file, so Node can load it for tests (tests/rules.test.js).
 * The browser loads it as a plain <script> and gets a global `SP`.
 *
 * Window coordinates: the glass is 1 wide and 4/3 tall, (0, 0) is its top-left
 * corner, y points down. The grime is a grid of square cells over the glass;
 * each cell holds how many wipes it still needs (fog 1, mud 2, 0 = clean).
 */
(function (root) {
  'use strict';

  var GW = 1, GH = 4 / 3, COLS = 30, ROWS = 40, CELL = GW / COLS;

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

  // ---------------------------------------------------------------- residents

  // Every resident is one option per feature. Each feature lives in one part of
  // the window (REGIONS), so clearing that part is how you learn it.
  var FEATURES = {
    hat: ['none', 'beanie', 'tophat', 'cap', 'flowers', 'bow'],
    hair: ['#3b2a20', '#d9a23b', '#b8461f', '#c9c9c9', '#7a4fb3'],
    glasses: ['none', 'round', 'square', 'shades'],
    mouth: ['smile', 'mustache', 'beard', 'grin'],
    shirt: ['#e4572e', '#2e86ab', '#76b041', '#f2c14e', '#a663cc', '#f78fb3'],
    pet: ['none', 'cat', 'dog', 'fish', 'plant', 'parrot'],
    wall: ['none', 'frame', 'clock', 'pennant', 'mirror']
  };
  var FEATURE_KEYS = Object.keys(FEATURES);
  var REGIONS = {                 // [x0, y0, x1, y1] in glass units
    hat: [0.34, 0.28, 0.66, 0.44],
    hair: [0.30, 0.42, 0.70, 0.56],
    glasses: [0.37, 0.50, 0.63, 0.58],
    mouth: [0.40, 0.60, 0.60, 0.68],
    shirt: [0.30, 0.82, 0.70, 1.06],
    pet: [0.04, 0.96, 0.30, 1.26],
    wall: [0.70, 0.10, 0.94, 0.34]
  };
  var NAMES_A = ['Mrs', 'Mr', 'Nana', 'Grandpa', 'Auntie', 'Uncle', 'Dr', 'Captain', 'Little', 'Madame', 'Sir', 'Miss'];
  var NAMES_B = ['Pickle', 'Bramble', 'Waffle', 'Fig', 'Teacup', 'Crumpet', 'Noodle', 'Puddle', 'Marmalade',
    'Biscuit', 'Thimble', 'Pebble', 'Muffin', 'Clover', 'Dumpling', 'Sprout', 'Button', 'Toffee', 'Wiggles', 'Plum'];

  function makeResident(r) {
    var f = {};
    FEATURE_KEYS.forEach(function (k) { f[k] = r.pick(FEATURES[k]); });
    f.room = r.int(5);
    f.skin = r.int(5);         // room and skin are shared with the decoys
    return f;
  }
  function sameLook(a, b) {
    return FEATURE_KEYS.every(function (k) { return a[k] === b[k]; });
  }
  function diffKeys(a, b) {
    return FEATURE_KEYS.filter(function (k) { return a[k] !== b[k]; });
  }
  // A decoy changes `n` features of the target. The two decoys never change
  // the same feature, so telling all three apart needs a peek at each one.
  function makeDecoy(r, target, n, avoid) {
    var d = {}, k;
    for (k in target) d[k] = target[k];
    var keys = FEATURE_KEYS.filter(function (x) { return avoid.indexOf(x) < 0; });
    for (var i = 0; i < n && keys.length; i++) {
      k = keys.splice(r.int(keys.length), 1)[0];
      var opts = FEATURES[k].filter(function (v) { return v !== target[k]; });
      d[k] = r.pick(opts);
    }
    return d;
  }

  // ---------------------------------------------------------------- streets

  var STREETS = [
    { name: 'Maple Lane', windows: 4, wave: 18, strokes: 7, diff: 2, mud: 0, night: false },
    { name: 'Puddle Row', windows: 5, wave: 17, strokes: 7, diff: 2, mud: 0.1, night: false },
    { name: 'Kettle Court', windows: 5, wave: 16, strokes: 7, diff: 2, mud: 0.2, night: false },
    { name: 'Biscuit Hill', windows: 5, wave: 15, strokes: 6, diff: 1, mud: 0.3, night: false },
    { name: 'Lantern Way', windows: 6, wave: 14, strokes: 6, diff: 1, mud: 0.35, night: true },
    { name: 'Gull Harbour', windows: 6, wave: 13, strokes: 5, diff: 1, mud: 0.4, night: false },
    { name: 'Clocktower Square', windows: 6, wave: 12, strokes: 5, diff: 1, mud: 0.45, night: false },
    { name: 'Moonbeam Mews', windows: 7, wave: 12, strokes: 5, diff: 1, mud: 0.5, night: true }
  ];
  function streetDef(i) {
    if (i < STREETS.length) return STREETS[i];
    var extra = i - STREETS.length + 1;       // endless: a little harder each time
    return {
      name: 'Endless Avenue No. ' + extra, windows: 7, wave: Math.max(8, 12 - extra * 0.5),
      strokes: 5, diff: 1, mud: Math.min(0.7, 0.5 + extra * 0.04), night: extra % 2 === 1, endless: true
    };
  }

  // ---------------------------------------------------------------- shop

  var UPGRADES = {
    blade: { name: 'Wider blade', desc: 'Each swipe clears a wider path.', costs: [8, 14, 24] },
    soap: { name: 'Lemon soap', desc: 'Mud comes off in one swipe.', costs: [16] },
    sponge: { name: 'Spare sponge', desc: '+1 swipe on every window.', costs: [12, 22] },
    bucket: { name: 'Bigger bucket', desc: 'Each swipe can run longer.', costs: [6, 12, 20] },
    snooze: { name: 'Sleepy mornings', desc: 'Residents wave 3 s later.', costs: [6, 12, 20] },
    gossip: { name: 'Nosy neighbour', desc: 'Tap the ear once per window to hear where to look.', costs: [18] }
  };

  function level(s, id) { return s.up[id] || 0; }
  function bladeRadius(s) { return 0.075 * (1 + 0.18 * level(s, 'blade')); }
  function swipeLength(s) { return 1.5 * (1 + 0.25 * level(s, 'bucket')); }
  function wipePower(s) { return level(s, 'soap') ? 2 : 1; }
  function upgradeCost(s, id) {
    var c = UPGRADES[id].costs;
    return level(s, id) < c.length ? c[level(s, id)] : null;
  }
  function canBuy(s, id) {
    var c = upgradeCost(s, id);
    return c !== null && s.coins >= c;
  }
  function buy(s, id) {
    if (!canBuy(s, id)) return false;
    s.coins -= upgradeCost(s, id);
    s.up[id] = level(s, id) + 1;
    return true;
  }

  // ---------------------------------------------------------------- run / street / window

  function newRun(seed) {
    return { seed: seed >>> 0, street: 0, coins: 0, score: 0, up: {}, stars: [], st: null, win: null };
  }

  function startStreet(s) {
    var def = streetDef(s.street);
    s.st = { def: def, index: 0, results: [], r: rng(s.seed * 7919 + s.street * 104729 + 1) };
    startWindow(s);
  }

  function makeGrime(r, mud) {
    var g = new Array(COLS * ROWS);
    for (var i = 0; i < g.length; i++) g[i] = 1;
    // mud comes in blobs
    var blobs = Math.round(mud * 14);
    for (var b = 0; b < blobs; b++) {
      var cx = r.range(0, COLS), cy = r.range(0, ROWS), rad = r.range(3, 7);
      for (var y = 0; y < ROWS; y++) {
        for (var x = 0; x < COLS; x++) {
          var dx = x + 0.5 - cx, dy = y + 0.5 - cy;
          if (dx * dx + dy * dy < rad * rad * r.range(0.7, 1.1)) g[y * COLS + x] = 2;
        }
      }
    }
    return g;
  }

  function startWindow(s) {
    var st = s.st, def = st.def, r = st.r;
    var target = makeResident(r);
    var avoid = [];
    var d1 = makeDecoy(r, target, def.diff, avoid);
    avoid = avoid.concat(diffKeys(target, d1));
    var d2 = makeDecoy(r, target, def.diff, avoid);
    var looks = [target, d1, d2];
    // three different names, then shuffle the order of the cards
    var names = [];
    while (names.length < 3) {
      var n = r.pick(NAMES_A) + ' ' + r.pick(NAMES_B);
      if (names.indexOf(n) < 0) names.push(n);
    }
    var cards = looks.map(function (f, i) { return { look: f, name: names[i], real: i === 0 }; });
    for (var i = cards.length - 1; i > 0; i--) {
      var j = r.int(i + 1), t = cards[i]; cards[i] = cards[j]; cards[j] = t;
    }
    s.win = {
      cards: cards,
      answer: cards.findIndex(function (c) { return c.real; }),
      grime: makeGrime(r, def.mud),
      strokes: def.strokes + level(s, 'sponge'),
      used: 0,
      wave: def.wave + 3 * level(s, 'snooze'),
      time: 0,
      swiping: false,
      swipeLeft: 0,
      gossipUsed: false,
      touched: {},           // cell -> swipe number that last wiped it
      done: null              // null | { result: 'right' | 'wrong' | 'waved', points, coins, guess }
    };
  }

  function timeLeft(s) { return Math.max(0, s.win.wave - s.win.time); }

  // Advance the wave clock. Returns true when the resident just waved.
  function tick(s, dt) {
    var w = s.win;
    if (!w || w.done) return false;
    w.time += dt;
    if (w.time >= w.wave) {
      finish(s, 'waved', -1);
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- wiping

  function beginSwipe(s) {
    var w = s.win;
    if (!w || w.done || w.swiping || w.used >= w.strokes) return false;
    w.swiping = true;
    w.used++;
    w.swipeLeft = swipeLength(s);
    return true;
  }

  function endSwipe(s) {
    if (s.win) s.win.swiping = false;
  }

  // Wipe from (x0, y0) to (x1, y1). Only the length the swipe still has gets wiped.
  // Returns how many grime levels were cleared (for sounds and drips).
  function wipe(s, x0, y0, x1, y1) {
    var w = s.win;
    if (!w || w.done || !w.swiping || w.swipeLeft <= 0) return 0;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len > w.swipeLeft) {
      var k = w.swipeLeft / len;
      x1 = x0 + dx * k; y1 = y0 + dy * k; dx *= k; dy *= k; len = w.swipeLeft;
    }
    w.swipeLeft -= len;
    var rad = bladeRadius(s), pow = wipePower(s), cleared = 0;
    var cx0 = Math.max(0, Math.floor((Math.min(x0, x1) - rad) / CELL)),
      cx1 = Math.min(COLS - 1, Math.floor((Math.max(x0, x1) + rad) / CELL)),
      cy0 = Math.max(0, Math.floor((Math.min(y0, y1) - rad) / CELL)),
      cy1 = Math.min(ROWS - 1, Math.floor((Math.max(y0, y1) + rad) / CELL));
    for (var cy = cy0; cy <= cy1; cy++) {
      for (var cx = cx0; cx <= cx1; cx++) {
        var px = (cx + 0.5) * CELL, py = (cy + 0.5) * CELL;
        var t = len > 0 ? ((px - x0) * dx + (py - y0) * dy) / (len * len) : 0;
        t = Math.max(0, Math.min(1, t));
        var ex = x0 + dx * t - px, ey = y0 + dy * t - py;
        if (ex * ex + ey * ey <= rad * rad) {
          var i = cy * COLS + cx;
          // a cell is only wiped once per swipe, however long you scrub over it
          if (w.touched[i] === w.used) continue;
          w.touched[i] = w.used;
          var before = w.grime[i];
          w.grime[i] = Math.max(0, before - pow);
          cleared += before - w.grime[i];
        }
      }
    }
    return cleared;
  }

  // Share of the cells in a feature's region that are clean (0..1).
  function regionClean(s, key) {
    var g = s.win.grime, rg = REGIONS[key], n = 0, clean = 0;
    for (var cy = 0; cy < ROWS; cy++) {
      for (var cx = 0; cx < COLS; cx++) {
        var px = (cx + 0.5) * CELL, py = (cy + 0.5) * CELL;
        if (px >= rg[0] && px <= rg[2] && py >= rg[1] && py <= rg[3]) {
          n++;
          if (g[cy * COLS + cx] === 0) clean++;
        }
      }
    }
    return n ? clean / n : 0;
  }
  function cleanShare(s) {
    var g = s.win.grime, c = 0;
    for (var i = 0; i < g.length; i++) if (g[i] === 0) c++;
    return c / g.length;
  }

  // Features that tell the real resident apart from the decoys.
  function telling(s) {
    var w = s.win, real = w.cards[w.answer].look, keys = [];
    w.cards.forEach(function (c) {
      if (c.real) return;
      diffKeys(real, c.look).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
    });
    return keys;
  }

  // Nosy neighbour: names one telling feature the player has not uncovered yet.
  function gossip(s) {
    var w = s.win;
    if (!w || w.done || w.gossipUsed || !level(s, 'gossip')) return null;
    w.gossipUsed = true;
    var keys = telling(s).sort(function (a, b) { return regionClean(s, a) - regionClean(s, b); });
    return keys[0];
  }

  // ---------------------------------------------------------------- guessing / scoring

  var BASE_POINTS = 100, POINTS_PER_SWIPE = 40, POINTS_PER_SECOND = 5;

  function guess(s, i) {
    var w = s.win;
    if (!w || w.done || i < 0 || i > 2) return null;
    return finish(s, i === w.answer ? 'right' : 'wrong', i);
  }

  function finish(s, result, guessIdx) {
    var w = s.win, spare = w.strokes - w.used, points = 0, coins = 0;
    if (result === 'right') {
      points = BASE_POINTS + POINTS_PER_SWIPE * spare + Math.round(POINTS_PER_SECOND * timeLeft(s));
      coins = 2 + spare;
    }
    w.swiping = false;
    w.done = { result: result, points: points, coins: coins, guess: guessIdx, spare: spare, used: w.used };
    s.score += points;
    s.coins += coins;
    s.st.results.push(w.done);
    return w.done;
  }

  // Move on. Returns 'window' when there is another window on this street, else 'street'.
  function nextWindow(s) {
    var st = s.st;
    st.index++;
    if (st.index < st.def.windows) { startWindow(s); return 'window'; }
    s.win = null;
    return 'street';
  }

  // Stars for a finished street: 1 = half right, 2 = all right, 3 = all right using at most 3 swipes on average.
  function streetStars(st) {
    var right = st.results.filter(function (r) { return r.result === 'right'; }).length;
    var used = st.results.reduce(function (a, r) { return a + r.used; }, 0) / Math.max(1, st.results.length);
    if (right === st.def.windows && used <= 3) return 3;
    if (right === st.def.windows) return 2;
    if (right * 2 >= st.def.windows) return 1;
    return 0;
  }

  // Close the street, pay a street bonus by stars and move the run on.
  function endStreet(s) {
    var stars = streetStars(s.st), bonus = [0, 3, 6, 10][stars];
    s.coins += bonus;
    s.stars[s.street] = Math.max(s.stars[s.street] || 0, stars);
    var out = { stars: stars, bonus: bonus, results: s.st.results, def: s.st.def };
    s.street++;
    s.st = null;
    return out;
  }

  var SP = {
    GW: GW, GH: GH, COLS: COLS, ROWS: ROWS, CELL: CELL,
    FEATURES: FEATURES, FEATURE_KEYS: FEATURE_KEYS, REGIONS: REGIONS, STREETS: STREETS, UPGRADES: UPGRADES,
    BASE_POINTS: BASE_POINTS, POINTS_PER_SWIPE: POINTS_PER_SWIPE,
    rng: rng, makeResident: makeResident, makeDecoy: makeDecoy, sameLook: sameLook, diffKeys: diffKeys,
    streetDef: streetDef, newRun: newRun, startStreet: startStreet, startWindow: startWindow,
    tick: tick, timeLeft: timeLeft, beginSwipe: beginSwipe, endSwipe: endSwipe, wipe: wipe,
    regionClean: regionClean, cleanShare: cleanShare, telling: telling, gossip: gossip,
    guess: guess, nextWindow: nextWindow, streetStars: streetStars, endStreet: endStreet,
    level: level, bladeRadius: bladeRadius, swipeLength: swipeLength, wipePower: wipePower,
    upgradeCost: upgradeCost, canBuy: canBuy, buy: buy
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
  else root.SP = SP;
})(this);
