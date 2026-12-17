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
  // What the resident is up to. Drawn in its own corner of the room (STORY_REGION),
  // guessed after the resident for a bonus that is bigger the less glass you wiped.
  var STORIES = [
    { id: 'cake', text: 'Sneaking cake', emoji: '🍰' },
    { id: 'piano', text: 'A cat on the piano', emoji: '🎹' },
    { id: 'knit', text: 'Knitting a giant scarf', emoji: '🧶' },
    { id: 'paint', text: 'Painting a masterpiece', emoji: '🎨' },
    { id: 'disco', text: 'Disco for one', emoji: '🪩' },
    { id: 'books', text: 'Building a book tower', emoji: '📚' },
    { id: 'teddy', text: 'Tea party for teddies', emoji: '🧸' },
    { id: 'present', text: 'Wrapping a secret present', emoji: '🎁' },
    { id: 'tomato', text: 'Talking to the tomatoes', emoji: '🍅' },
    { id: 'tuba', text: 'Tuba practice', emoji: '🎺' }
  ];
  var STORY_REGION = [0.70, 0.74, 0.99, 1.24];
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

  // Hazards: pigeons = how many drop a splat of mud, rain = cells of fog that creep
  // back per second, rival = share of the wave clock after which the window cleaner
  // across the street has peeked first (beat them for a bonus).
  var STREETS = [
    { name: 'Maple Lane', windows: 4, wave: 18, strokes: 7, diff: 2, mud: 0, night: false },
    { name: 'Puddle Row', windows: 5, wave: 17, strokes: 7, diff: 2, mud: 0.1, night: false, pigeons: 1 },
    { name: 'Kettle Court', windows: 5, wave: 16, strokes: 7, diff: 2, mud: 0.2, night: false, rain: 2 },
    { name: 'Biscuit Hill', windows: 5, wave: 15, strokes: 6, diff: 1, mud: 0.3, night: false, rival: 0.6 },
    { name: 'Lantern Way', windows: 6, wave: 14, strokes: 6, diff: 1, mud: 0.35, night: true, pigeons: 1 },
    { name: 'Gull Harbour', windows: 6, wave: 13, strokes: 5, diff: 1, mud: 0.4, night: false, pigeons: 2, rain: 3 },
    { name: 'Clocktower Square', windows: 6, wave: 12, strokes: 5, diff: 1, mud: 0.45, night: false, rain: 3, rival: 0.55 },
    { name: 'Moonbeam Mews', windows: 7, wave: 12, strokes: 5, diff: 1, mud: 0.5, night: true, pigeons: 1, rain: 3, rival: 0.55 }
  ];
  function streetDef(i) {
    if (i < STREETS.length) return STREETS[i];
    var extra = i - STREETS.length + 1;       // endless: a little harder each time
    return {
      name: 'Endless Avenue No. ' + extra, windows: 7, wave: Math.max(8, 12 - extra * 0.5),
      strokes: 5, diff: 1, mud: Math.min(0.7, 0.5 + extra * 0.04), night: extra % 2 === 1, endless: true,
      pigeons: 1 + (extra % 2), rain: Math.min(6, 3 + extra * 0.5), rival: 0.55
    };
  }

  // ---------------------------------------------------------------- tower climbs

  // Ride the gondola up, one window per floor. Miss or get waved at and you lose
  // a rope; lose all three and you slide back down. The top floor is a boss window
  // with four look-alikes and every hazard at once.
  var TOWERS = [
    { name: 'Gull Tower', floors: 8 },
    { name: 'Clockwork Heights', floors: 10 },
    { name: 'Moonrise Spire', floors: 12, night: true }
  ];
  var ROPES = 3;
  function towerDef(n) {
    var t = TOWERS[Math.min(n, TOWERS.length - 1)];
    return { name: t.name, windows: t.floors, tower: n, night: !!t.night, wave: 16, strokes: 6, diff: 1, mud: 0.3 };
  }
  function towerFloor(n, f) {
    var t = TOWERS[Math.min(n, TOWERS.length - 1)], last = t.floors - 1, p = f / last;
    if (f === last) {
      return { name: 'The Penthouse', boss: true, cards: 4, windows: t.floors, tower: n, night: !!t.night,
        wave: 22, strokes: 7, diff: 1, mud: 0.5 + 0.08 * n, pigeons: 2, rain: 3, rival: 0.65 };
    }
    return {
      name: 'Floor ' + (f + 1), windows: t.floors, tower: n, night: !!t.night,
      wave: Math.round(17 - 4 * p - n), strokes: p < 0.5 ? 7 : 6, diff: 1, mud: Math.min(0.6, 0.15 + 0.35 * p + 0.08 * n),
      pigeons: p > 0.25 ? 1 + (n > 1 ? 1 : 0) : 0, rain: p > 0.5 ? 2 + n : 0, rival: p > 0.35 ? 0.6 : 0
    };
  }

  // ---------------------------------------------------------------- daily window

  // One window a day, the same for everyone. Only your first try counts.
  function dailyDef(seed) {
    var r = rng(seed * 31 + 7);
    return { name: 'Daily window', windows: 1, daily: true, wave: 16, strokes: 7, diff: 1,
      mud: Math.round((0.2 + 0.25 * r()) * 100) / 100, night: r() < 0.25,
      pigeons: r() < 0.6 ? 1 : 0, rain: r() < 0.5 ? 2 : 0, rival: 0.6 };
  }
  var DAILY_MAX_SWIPES = 9;
  // Leaderboard score: fewest swipes first, then the quickest guess. 0 = wrong.
  function dailyScore(done) {
    if (!done || done.result !== 'right') return 0;
    return (DAILY_MAX_SWIPES + 1 - done.used) * 1000 + Math.min(999, Math.round((done.timeLeft || 0) * 10));
  }
  function dailyFromScore(score) {
    if (!score) return null;
    return { used: DAILY_MAX_SWIPES + 1 - Math.floor(score / 1000), secs: (score % 1000) / 10 };
  }

  // ---------------------------------------------------------------- party window

  // Party: one window, no clock of its own (the host runs the round timer), no hazards,
  // so the cleaner's phone and the big screen stay in step from the same swipes.
  function partyDef() {
    return { name: 'Party', windows: 1, party: true, wave: 9999, strokes: 8, diff: 1, mud: 0.25, night: false };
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

  function startStreet(s, defOverride) {
    var def = defOverride || (s.tower ? towerDef(s.tower.n) : streetDef(s.street));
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

  function windowDef(s) {
    var def = s.st.def;
    return def.tower !== undefined ? towerFloor(def.tower, s.st.index) : def;
  }

  function startWindow(s) {
    var st = s.st, def = windowDef(s), r = st.r, nCards = def.cards || 3;
    var target = makeResident(r);
    var avoid = [], looks = [target];
    for (var d = 1; d < nCards; d++) {
      var dec = makeDecoy(r, target, def.diff, avoid);
      avoid = avoid.concat(diffKeys(target, dec));
      looks.push(dec);
    }
    // different names, then shuffle the order of the cards
    var names = [];
    while (names.length < nCards) {
      var n = r.pick(NAMES_A) + ' ' + r.pick(NAMES_B);
      if (names.indexOf(n) < 0) names.push(n);
    }
    var cards = looks.map(function (f, i) { return { look: f, name: names[i], real: i === 0 }; });
    for (var i = cards.length - 1; i > 0; i--) {
      var j = r.int(i + 1), t = cards[i]; cards[i] = cards[j]; cards[j] = t;
    }
    var grime = makeGrime(r, def.mud);
    // the story, and two others to choose from
    var story = r.int(STORIES.length), choices = [story];
    while (choices.length < 3) { var c = r.int(STORIES.length); if (choices.indexOf(c) < 0) choices.push(c); }
    for (var k = 2; k > 0; k--) { var m = r.int(k + 1), tt = choices[k]; choices[k] = choices[m]; choices[m] = tt; }
    var wave = def.wave + 3 * level(s, 'snooze');
    var hr = rng(r.int(2147483647) + 1);    // hazards get their own dice, so timing never shifts later windows
    var pig = [];
    for (var p = 0; p < (def.pigeons || 0); p++) pig.push(wave * hr.range(0.22, 0.7));
    pig.sort(function (a, b) { return a - b; });
    s.win = {
      def: def,
      cards: cards,
      answer: cards.findIndex(function (c) { return c.real; }),
      grime: grime,
      story: story,
      storyChoices: choices,
      strokes: (def.strokes || 6) + level(s, 'sponge'),
      used: 0,
      wave: wave,
      time: 0,
      swiping: false,
      swipeLeft: 0,
      gossipUsed: false,
      touched: {},           // cell -> swipe number that last wiped it
      ver: 0,                // bumps whenever the grime changes (for redraws)
      hr: hr,
      pigeonAt: pig,
      rain: def.rain || 0, rainAcc: 0,
      rivalAt: def.rival ? def.rival * wave : 0, rivalDone: false,
      combo: 0, bestCombo: 0, swFresh: 0, swWaste: 0,
      events: [],            // pigeon / rival / refog, drained by the screen
      done: null              // null | { result: 'right' | 'wrong' | 'waved', points, coins, guess, ... }
    };
  }

  function timeLeft(s) { return Math.max(0, s.win.wave - s.win.time); }

  // Advance the wave clock and the hazards. Returns true when the resident just waved.
  function tick(s, dt) {
    var w = s.win;
    if (!w || w.done) return false;
    w.time += dt;
    while (w.pigeonAt.length && w.pigeonAt[0] <= w.time) { w.pigeonAt.shift(); pigeonDrop(s); }
    if (w.rain) {
      w.rainAcc += dt * w.rain;
      while (w.rainAcc >= 1) { w.rainAcc -= 1; refog(s); }
    }
    if (w.rivalAt && !w.rivalDone && w.time >= w.rivalAt) {
      w.rivalDone = true;
      w.events.push({ type: 'rival' });
    }
    if (w.time >= w.wave) {
      finish(s, 'waved', -1);
      return true;
    }
    return false;
  }

  // A pigeon drops a splat of mud, preferably on a telling spot you already cleaned.
  function pigeonDrop(s) {
    var w = s.win, hr = w.hr, keys = telling(s);
    var cleaned = keys.filter(function (k) { return regionClean(s, k) > 0.3; });
    var key = (cleaned.length ? cleaned : keys)[hr.int((cleaned.length ? cleaned : keys).length)];
    var rg = REGIONS[key], cx = hr.range(rg[0], rg[2]) / CELL, cy = hr.range(rg[1], rg[3]) / CELL, rad = 2.4;
    for (var y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++) {
      for (var x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++) {
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
        var dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= rad * rad) w.grime[y * COLS + x] = 2;
      }
    }
    w.ver++;
    w.events.push({ type: 'pigeon', key: key, x: cx * CELL, y: cy * CELL });
    return key;
  }

  // Rain: fog creeps back onto one clean cell that borders grime.
  function refog(s) {
    var w = s.win, g = w.grime, hr = w.hr;
    for (var tries = 0; tries < 12; tries++) {
      var i = hr.int(g.length);
      if (g[i]) continue;
      var x = i % COLS, y = (i - x) / COLS;
      if ((x > 0 && g[i - 1]) || (x < COLS - 1 && g[i + 1]) || (y > 0 && g[i - COLS]) || (y < ROWS - 1 && g[i + COLS])) {
        g[i] = 1; w.ver++;
        return i;
      }
    }
    return -1;
  }

  // ---------------------------------------------------------------- wiping

  function beginSwipe(s) {
    var w = s.win;
    if (!w || w.done || w.swiping || w.used >= w.strokes) return false;
    w.swiping = true;
    w.used++;
    w.swipeLeft = swipeLength(s);
    w.swFresh = 0; w.swWaste = 0;
    return true;
  }

  // A long swipe that mostly clears new grime keeps the combo going; scrubbing
  // over clean glass breaks it. Returns { good, combo } (null if not swiping).
  function endSwipe(s) {
    var w = s.win;
    if (!w || !w.swiping) return null;
    w.swiping = false;
    var ran = swipeLength(s) - w.swipeLeft, all = w.swFresh + w.swWaste;
    var good = ran >= COMBO_MIN_RUN && all > 0 && w.swFresh / all >= COMBO_FRESH;
    w.combo = good ? w.combo + 1 : 0;
    w.bestCombo = Math.max(w.bestCombo, w.combo);
    return { good: good, combo: w.combo };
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
          if (before) w.swFresh++; else w.swWaste++;
          w.grime[i] = Math.max(0, before - pow);
          cleared += before - w.grime[i];
        }
      }
    }
    if (cleared) w.ver++;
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
  var COMBO_POINTS = 25, COMBO_MIN_RUN = 0.45, COMBO_FRESH = 0.7, RIVAL_BONUS = 60;
  var STORY_MAX = 150, STORY_MIN = 20;

  function guess(s, i) {
    var w = s.win;
    if (!w || w.done || i < 0 || i >= w.cards.length) return null;
    return finish(s, i === w.answer ? 'right' : 'wrong', i);
  }

  function finish(s, result, guessIdx) {
    var w = s.win, spare = w.strokes - w.used, points = 0, coins = 0, combo = 0, rival = false;
    endSwipe(s);
    if (result === 'right') {
      combo = w.bestCombo;
      rival = !!w.rivalAt && !w.rivalDone;
      points = BASE_POINTS + POINTS_PER_SWIPE * spare + Math.round(POINTS_PER_SECOND * timeLeft(s)) +
        COMBO_POINTS * combo + (rival ? RIVAL_BONUS : 0);
      coins = 2 + spare + (rival ? 1 : 0);
    }
    w.done = { result: result, points: points, coins: coins, guess: guessIdx, spare: spare, used: w.used,
      timeLeft: timeLeft(s), clean: cleanShare(s), combo: combo, rivalBeat: rival, story: null };
    s.score += points;
    s.coins += coins;
    s.st.results.push(w.done);
    if (s.tower && result !== 'right') s.tower.ropes = Math.max(0, s.tower.ropes - 1);
    return w.done;
  }

  // After the resident: what's going on in there? Pays more the less glass you wiped.
  function storyBonus(clean) { return Math.max(STORY_MIN, Math.round(STORY_MAX * (1 - clean))); }
  function guessStory(s, i) {
    var w = s.win;
    if (!w || !w.done || w.done.result === 'waved' || w.done.story || i < 0 || i > 2) return null;
    var right = w.storyChoices[i] === w.story, bonus = right ? storyBonus(w.done.clean) : 0;
    w.done.story = { right: right, bonus: bonus, guess: i };
    w.done.points += bonus;
    s.score += bonus;
    if (right) { w.done.coins += 1; s.coins += 1; }
    return w.done.story;
  }

  // Tower: true once every rope is gone.
  function towerFailed(s) { return !!s.tower && s.tower.ropes <= 0; }
  function newTower(seed, n) {
    var s = newRun(seed);
    s.tower = { n: n, ropes: ROPES };
    return s;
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
    STORIES: STORIES, STORY_REGION: STORY_REGION, TOWERS: TOWERS, ROPES: ROPES,
    BASE_POINTS: BASE_POINTS, POINTS_PER_SWIPE: POINTS_PER_SWIPE, COMBO_POINTS: COMBO_POINTS, RIVAL_BONUS: RIVAL_BONUS,
    STORY_MAX: STORY_MAX, DAILY_MAX_SWIPES: DAILY_MAX_SWIPES,
    towerDef: towerDef, towerFloor: towerFloor, newTower: newTower, towerFailed: towerFailed, windowDef: windowDef,
    dailyDef: dailyDef, dailyScore: dailyScore, dailyFromScore: dailyFromScore, partyDef: partyDef,
    pigeonDrop: pigeonDrop, refog: refog, guessStory: guessStory, storyBonus: storyBonus,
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
