/*
 * Sixty-Four Golden Discs: game rules and state.
 *
 * The legend: in a great temple, monks move 64 golden discs between three
 * diamond needles, one disc at a time, never a bigger disc on a smaller one.
 * The fewest moves that finish the tower is 2^64 - 1. When the last disc
 * settles, the old world ends and a new one begins.
 *
 * No DOM code here, so the same rules run in the browser, in a desktop
 * wrapper (Electron / NW.js for Steam) and in Node for tests and balance sims.
 */
(function (root) {
  'use strict';

  var DISCS = 64;
  var TOTAL_MOVES = Math.pow(2, DISCS) - 1; // 18,446,744,073,709,551,615 (a double rounds it to 2^64)
  var TOTAL_MOVES_TEXT = '18,446,744,073,709,551,615';
  var SAVE_VERSION = 1;
  var OFFLINE_CAP_SECONDS = 8 * 60 * 60;
  var COST_GROWTH = 1.15;

  // Helpers who move discs. Every move also earns one merit to spend.
  var HELPERS = [
    { id: 'novice',   name: 'Novice',             icon: '🧒', rate: 0.5,    cost: 15, text: 'Small hands, very careful with the little discs.' },
    { id: 'monk',     name: 'Monk',               icon: '🧘', rate: 4,      cost: 230, text: 'Moves a disc on every slow breath.' },
    { id: 'elder',    name: 'Elder Monk',         icon: '👴', rate: 32,     cost: 4.2e3, text: 'Has moved discs since before you were born.' },
    { id: 'elephant', name: 'Temple Elephant',    icon: '🐘', rate: 260,    cost: 8e4, text: 'Lifts the heavy discs. Loves bananas.' },
    { id: 'choir',    name: 'Bell Choir',         icon: '🔔', rate: 2.2e3,  cost: 1.8e6, text: 'One chime, one move. They chime a lot.' },
    { id: 'monastery',name: 'Monastery',          icon: '🏯', rate: 2e4,    cost: 4.5e7, text: 'A whole house of monks, taking shifts.' },
    { id: 'mountain', name: 'Mountain Temple',    icon: '⛰️', rate: 2e5,    cost: 1.4e9, text: 'Monks above the clouds, moving in step.' },
    { id: 'road',     name: 'Pilgrim Road',       icon: '🛤️', rate: 2.4e6,  cost: 5e10, text: 'Every traveller moves one disc on the way in.' },
    { id: 'river',    name: 'River Ashram',       icon: '🌊', rate: 3e7,    cost: 2.5e12, text: 'The river turns a wheel, the wheel turns the discs.' },
    { id: 'cloud',    name: 'Cloud Temple',       icon: '☁️', rate: 4e8,    cost: 1.5e14, text: 'Nobody is sure how they got up there.' },
    { id: 'star',     name: 'Star Monks',         icon: '✨', rate: 6e9,    cost: 1.2e16, text: 'Each star in the sky moves a disc.' },
    { id: 'hands',    name: 'Hands of Brahma',    icon: '🙏', rate: 1e11,   cost: 1.2e18, text: 'The hands that placed the discs at the start.' }
  ];

  // Doubling milestones for owning many of one helper.
  var CROWD_STEPS = [10, 25, 50, 100, 150, 200, 300, 400, 500];

  // Temple grounds, built with golden leaves (one leaf per disc that moves).
  // kind: 'helpers' multiplies listed helpers, 'all' multiplies everything.
  var GROUNDS = [
    { id: 'teahouse', name: 'Tea House',       icon: '🍵', leaves: 1,  kind: 'helpers', ids: ['novice', 'monk'],        mult: 3,   text: 'Warm tea, steady hands. Novices and Monks ×3.' },
    { id: 'lanterns', name: 'Lantern Path',    icon: '🏮', leaves: 2,  kind: 'all',     mult: 1.5, text: 'The monks can work through the night. Everything ×1.5.' },
    { id: 'koi',      name: 'Koi Pond',        icon: '🐟', leaves: 3,  kind: 'pilgrims', text: 'Pilgrims stop to feed the fish. They visit twice as often.' },
    { id: 'garden',   name: 'Rock Garden',     icon: '🪨', leaves: 4,  kind: 'helpers', ids: ['elder', 'elephant'],      mult: 3,   text: 'Raked gravel, calm minds. Elders and Elephants ×3.' },
    { id: 'bell',     name: 'Great Bell',      icon: '🛕', leaves: 5,  kind: 'all',     mult: 2,   text: 'One deep note keeps every hand in time. Everything ×2.' },
    { id: 'spring',   name: 'Hot Spring',      icon: '♨️', leaves: 5,  kind: 'cat',     text: 'The temple cat naps here. Purring lasts three times as long.' },
    { id: 'flags',    name: 'Prayer Flags',    icon: '🎏', leaves: 6,  kind: 'awe',     text: 'Wind carries the count. Each disc that moves adds more wonder.' },
    { id: 'library',  name: 'Library',         icon: '📚', leaves: 7,  kind: 'discount', text: 'Old scrolls on better ways to move. Helpers cost 25% less.' },
    { id: 'orchard',  name: 'Plum Orchard',    icon: '🌸', leaves: 8,  kind: 'helpers', ids: ['choir', 'monastery', 'mountain'], mult: 3, text: 'Blossom in spring, jam in winter. Choirs, Monasteries and Mountain Temples ×3.' },
    { id: 'pagoda',   name: 'Nine-Roof Pagoda',icon: '🗼', leaves: 9,  kind: 'helpers', ids: ['road', 'river', 'cloud'], mult: 3, text: 'You can see every road from the top. Roads, Ashrams and Cloud Temples ×3.' },
    { id: 'gate',     name: 'Moon Gate',       icon: '⛩️', leaves: 10, kind: 'all',     mult: 3,   text: 'A round gate that frames the moon. Everything ×3.' }
  ];

  var AWE_BASE = 1.06;       // everything × AWE^disc
  var AWE_FLAGS = 1.09;
  var CAT_MULT = 2;
  var CAT_SECONDS = 30;
  var CAT_COOLDOWN = 120;    // from the moment you pet
  var PILGRIM_GAP = [90, 180];
  var PILGRIM_STAY = 20;
  var PILGRIM_GIFT_SECONDS = 60;

  // ----- small seeded random, kept in the state so saves replay the same -----

  function rand(s) {
    // mulberry32
    var t = (s.seed = (s.seed + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function newState(kalpa, seed) {
    var s = {
      version: SAVE_VERSION,
      moves: 0,          // progress toward 2^64 - 1
      merit: 0,          // spendable, one per move
      leaves: 0,         // golden leaves for temple grounds
      disc: 0,           // largest disc that has moved so far (0 = none yet)
      kalpa: kalpa || 0, // finished worlds
      taps: 0,
      owned: {},
      built: {},
      time: 0,           // game seconds played (drives cat and pilgrims)
      catUntil: 0,
      catReadyAt: 20,
      pilgrimAt: 40,     // first pilgrim comes early so the player meets one
      pilgrimLeaves: 0,
      seed: (seed === undefined ? (Date.now() & 0x7fffffff) : seed) | 0,
      log: [],
      startedAt: Date.now(),
      lastTick: Date.now(),
      finished: false,
      finishedAfter: 0
    };
    HELPERS.forEach(function (h) { s.owned[h.id] = 0; });
    GROUNDS.forEach(function (g) { s.built[g.id] = false; });
    return s;
  }

  // ----- multipliers and rates -----

  function kalpaMult(s) { return Math.pow(2, s.kalpa); }

  function aweMult(s) { return Math.pow(s.built.flags ? AWE_FLAGS : AWE_BASE, s.disc); }

  function crowdMult(owned) {
    var m = 1;
    for (var i = 0; i < CROWD_STEPS.length; i++) if (owned >= CROWD_STEPS[i]) m *= 2;
    return m;
  }

  function nextCrowdStep(owned) {
    for (var i = 0; i < CROWD_STEPS.length; i++) if (owned < CROWD_STEPS[i]) return CROWD_STEPS[i];
    return null;
  }

  function groundsMultFor(s, helperId) {
    var m = 1;
    GROUNDS.forEach(function (g) {
      if (!s.built[g.id]) return;
      if (g.kind === 'all') m *= g.mult;
      else if (g.kind === 'helpers' && g.ids.indexOf(helperId) >= 0) m *= g.mult;
    });
    return m;
  }

  function catActive(s) { return s.time < s.catUntil; }

  function globalMult(s) {
    return kalpaMult(s) * aweMult(s) * (catActive(s) ? CAT_MULT : 1);
  }

  // Moves per second from one kind of helper (all of them together).
  function helperRate(s, id) {
    var h = findHelper(id);
    var n = s.owned[id];
    if (!h || !n) return 0;
    return h.rate * n * crowdMult(n) * groundsMultFor(s, id) * globalMult(s);
  }

  function movesPerSecond(s) {
    var total = 0;
    HELPERS.forEach(function (h) { total += helperRate(s, h.id); });
    return total;
  }

  // Moving a disc by hand is always worth a little of the temple's pace.
  function movesPerTap(s) {
    return Math.max(1, 0.1 * movesPerSecond(s));
  }

  function findHelper(id) {
    for (var i = 0; i < HELPERS.length; i++) if (HELPERS[i].id === id) return HELPERS[i];
    return null;
  }

  function findGround(id) {
    for (var i = 0; i < GROUNDS.length; i++) if (GROUNDS[i].id === id) return GROUNDS[i];
    return null;
  }

  function helperCost(s, id, owned) {
    var h = findHelper(id);
    var n = owned === undefined ? s.owned[id] : owned;
    var c = h.cost * Math.pow(COST_GROWTH, n);
    if (s.built.library) c *= 0.75;
    return Math.ceil(c);
  }

  // Cost of buying `count` more (or as many as affordable when count = 'max').
  function bulkCost(s, id, count) {
    var total = 0, n = s.owned[id], k = 0;
    while (true) {
      if (count !== 'max' && k >= count) break;
      var c = helperCost(s, id, n + k);
      if (count === 'max' && total + c > s.merit) break;
      total += c; k++;
      if (k > 10000) break;
    }
    return { count: k, cost: total };
  }

  // ----- the real puzzle state -----

  // How many discs have moved at least once after m moves: the bit length of m.
  function discsMovedAfter(m) {
    if (m < 1) return 0;
    var d = Math.floor(Math.log2(m)) + 1;
    // guard float edge cases around exact powers of two
    if (Math.pow(2, d - 1) > m) d--;
    if (Math.pow(2, d) <= m) d++;
    return Math.min(DISCS, d);
  }

  // Moves needed before disc k (1 = smallest) moves for the first time.
  function firstMoveOf(k) { return Math.pow(2, k - 1); }

  // Needle (0, 1, 2) that disc k sits on after m moves of the shortest
  // solution that carries all 64 discs from needle 0 to needle 2.
  // Disc k moves every 2^k moves, first at move 2^(k-1). Discs with the same
  // parity as the tower size step 0 -> 2 -> 1, the others step 0 -> 1 -> 2.
  function needleOf(k, m, n) {
    n = n || DISCS;
    var times = Math.floor((m + Math.pow(2, k - 1)) / Math.pow(2, k));
    var dir = ((n - k) % 2 === 0) ? 2 : 1;
    return (dir * times) % 3;
  }

  // ----- actions -----

  // Records discs that just moved for the first time. Returns their numbers.
  function checkDiscs(s) {
    var now = discsMovedAfter(s.moves);
    var fresh = [];
    while (s.disc < now) {
      s.disc += 1;
      s.leaves += 1;
      fresh.push(s.disc);
    }
    if (!s.finished && s.moves >= TOTAL_MOVES) {
      s.moves = TOTAL_MOVES;
      s.finished = true;
      s.finishedAfter = s.time;
    }
    return fresh;
  }

  function addMoves(s, m) {
    if (s.finished) { s.merit += m; return; }
    s.moves = Math.min(TOTAL_MOVES, s.moves + m);
    s.merit += m;
  }

  function tap(s) {
    var m = movesPerTap(s);
    addMoves(s, m);
    s.taps += 1;
    return { moves: m, discs: checkDiscs(s) };
  }

  function buyHelper(s, id, count) {
    var b = bulkCost(s, id, count || 1);
    if (b.count === 0 || b.cost > s.merit) return 0;
    s.merit -= b.cost;
    s.owned[id] += b.count;
    return b.count;
  }

  function canBuild(s, id) {
    var g = findGround(id);
    return !!g && !s.built[id] && s.leaves >= g.leaves;
  }

  function build(s, id) {
    if (!canBuild(s, id)) return false;
    s.leaves -= findGround(id).leaves;
    s.built[id] = true;
    return true;
  }

  // The temple cat. Petting makes everyone work twice as fast for a while.
  function catReady(s) { return s.time >= s.catReadyAt && !catActive(s); }

  function petCat(s) {
    if (!catReady(s)) return false;
    var secs = CAT_SECONDS * (s.built.spring ? 3 : 1);
    s.catUntil = s.time + secs;
    s.catReadyAt = s.time + Math.max(CAT_COOLDOWN, secs + 30);
    return true;
  }

  // Pilgrims stop by with an offering. Greet one to receive it.
  function pilgrimHere(s) { return s.time >= s.pilgrimAt && s.time < s.pilgrimAt + PILGRIM_STAY; }

  function schedulePilgrim(s) {
    var gap = PILGRIM_GAP[0] + rand(s) * (PILGRIM_GAP[1] - PILGRIM_GAP[0]);
    if (s.built.koi) gap /= 2;
    s.pilgrimAt = s.time + gap;
  }

  function pilgrimGift(s) {
    return Math.max(20, movesPerSecond(s) * PILGRIM_GIFT_SECONDS);
  }

  function greetPilgrim(s) {
    if (!pilgrimHere(s)) return null;
    var gift = pilgrimGift(s);
    addMoves(s, gift);
    // Now and then a pilgrim brings a golden leaf from home.
    var leaf = rand(s) < 0.25;
    if (leaf) { s.leaves += 1; s.pilgrimLeaves += 1; }
    schedulePilgrim(s);
    return { moves: gift, leaf: leaf, discs: checkDiscs(s) };
  }

  // ----- time -----

  // Runs `seconds` of temple time. The cat boost ends part way if needed.
  function advance(s, seconds) {
    if (seconds <= 0) return [];
    var left = seconds;
    while (left > 1e-9) {
      var step = left;
      if (catActive(s) && s.time + step > s.catUntil) step = s.catUntil - s.time;
      addMoves(s, movesPerSecond(s) * step);
      s.time += step;
      left -= step;
    }
    if (s.time >= s.pilgrimAt + PILGRIM_STAY) schedulePilgrim(s);
    return checkDiscs(s);
  }

  // Applies time that passed while the game was closed. Returns seconds applied.
  function catchUp(s, now) {
    var elapsed = Math.max(0, ((now || Date.now()) - s.lastTick) / 1000);
    var applied = Math.min(elapsed, OFFLINE_CAP_SECONDS);
    var before = s.disc;
    advance(s, applied);
    s.lastTick = now || Date.now();
    return { seconds: applied, discs: s.disc - before };
  }

  // Seconds until the tower is done at the current pace.
  function secondsLeft(s) {
    var r = movesPerSecond(s);
    if (s.finished) return 0;
    if (r <= 0) return Infinity;
    return (TOTAL_MOVES - s.moves) / r;
  }

  // ----- shop helpers -----

  function isRevealed(s, index) {
    var h = HELPERS[index];
    if (s.owned[h.id] > 0 || index === 0) return true;
    var prev = HELPERS[index - 1];
    return s.owned[prev.id] > 0 || s.merit >= h.cost * 0.5;
  }

  // ----- a new world -----

  function newKalpa(s) {
    var next = newState(s.kalpa + 1, s.seed);
    next.log = s.log.slice(0, 20);
    return next;
  }

  // ----- saving -----

  function serialize(s) {
    s.lastTick = Date.now();
    return JSON.stringify(s);
  }

  function deserialize(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { return null; }
    if (!data || data.version !== SAVE_VERSION) return null;
    var s = newState(data.kalpa, data.seed);
    Object.keys(s).forEach(function (k) {
      if (k === 'owned' || k === 'built') return;
      if (data[k] !== undefined) s[k] = data[k];
    });
    Object.keys(s.owned).forEach(function (id) {
      if (data.owned && typeof data.owned[id] === 'number') s.owned[id] = data.owned[id];
    });
    Object.keys(s.built).forEach(function (id) {
      if (data.built) s.built[id] = !!data.built[id];
    });
    return s;
  }

  var api = {
    DISCS: DISCS,
    TOTAL_MOVES: TOTAL_MOVES,
    TOTAL_MOVES_TEXT: TOTAL_MOVES_TEXT,
    HELPERS: HELPERS,
    GROUNDS: GROUNDS,
    CROWD_STEPS: CROWD_STEPS,
    CAT_SECONDS: CAT_SECONDS,
    PILGRIM_STAY: PILGRIM_STAY,
    OFFLINE_CAP_SECONDS: OFFLINE_CAP_SECONDS,
    newState: newState,
    kalpaMult: kalpaMult,
    aweMult: aweMult,
    crowdMult: crowdMult,
    nextCrowdStep: nextCrowdStep,
    globalMult: globalMult,
    helperRate: helperRate,
    movesPerSecond: movesPerSecond,
    movesPerTap: movesPerTap,
    findHelper: findHelper,
    findGround: findGround,
    helperCost: helperCost,
    bulkCost: bulkCost,
    discsMovedAfter: discsMovedAfter,
    firstMoveOf: firstMoveOf,
    needleOf: needleOf,
    checkDiscs: checkDiscs,
    tap: tap,
    buyHelper: buyHelper,
    canBuild: canBuild,
    build: build,
    catActive: catActive,
    catReady: catReady,
    petCat: petCat,
    pilgrimHere: pilgrimHere,
    pilgrimGift: pilgrimGift,
    greetPilgrim: greetPilgrim,
    advance: advance,
    catchUp: catchUp,
    secondsLeft: secondsLeft,
    isRevealed: isRevealed,
    newKalpa: newKalpa,
    serialize: serialize,
    deserialize: deserialize
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HanoiRules = api;
})(this);
