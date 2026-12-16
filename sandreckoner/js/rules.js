/*
 * The Sand Reckoner: game rules and state.
 *
 * In the 200s BC Archimedes wrote a letter to King Gelon of Syracuse. People
 * said the grains of sand could not be counted. Archimedes showed that even a
 * universe packed with sand holds fewer than 10^63 grains, and he invented
 * names ("orders") for numbers that large to prove it.
 *
 * This file has no DOM code, so the same rules run in the browser and in Node
 * for the tests and the balance bot (tools/sim.js).
 */
(function (root) {
  'use strict';

  var SAVE_VERSION = 1;
  var OFFLINE_CAP_SECONDS = 8 * 60 * 60;
  var COST_GROWTH = 1.15;
  var GOAL = 1e63;
  var MAX_ORDER = 8;
  var EDITION_MULT = 3;

  // Archimedes' own ladder of spheres. Each sphere is 100 times wider than the
  // last, so it holds a million times more sand. Filling one teaches your
  // helpers to count in a bigger unit, which multiplies all counting.
  var SPHERES = [
    { id: 'poppy',    grains: 1e4,  mult: 50,   name: 'A poppy seed',
      place: 'a single poppy seed', unit: 'poppy seeds',
      text: 'A poppy seed holds no more than a myriad grains of sand. Now your helpers count in poppy seeds.' },
    { id: 'finger',   grains: 1e9,  mult: 2e4,  name: 'A finger-breadth',
      place: 'a ball as wide as a finger', unit: 'finger-balls',
      text: 'Forty poppy seeds side by side make a finger-breadth. A ball that wide holds about ten units of the second order.' },
    { id: 'castle',   grains: 1e15, mult: 2.5e4,  name: 'A hundred fingers',
      place: 'a sand ball as tall as you', unit: 'sand balls',
      text: 'A ball a hundred fingers wide, as tall as a grown man. The children build a sandcastle around it.' },
    { id: 'beach',    grains: 1e21, mult: 2.5e4,  name: 'A stadion',
      place: 'a sphere as wide as the racetrack', unit: 'stadia',
      text: 'A myriad fingers is a stadion, the length of the Olympic footrace. The whole beach would fit inside.' },
    { id: 'syracuse', grains: 1e27, mult: 2.5e4,  name: 'A hundred stadia',
      place: 'a sphere around Syracuse', unit: 'city-spheres',
      text: 'A hundred stadia wide: the city, the harbour, the temples and every fishing boat.' },
    { id: 'sicily',   grains: 1e33, mult: 4e4,  name: 'A myriad stadia',
      place: 'a sphere around all of Sicily', unit: 'island-spheres',
      text: 'A myriad stadia: Sicily, Mount Etna and the wine-dark sea around it.' },
    { id: 'earth',    grains: 1e39, mult: 2.5e4,  name: 'The whole Earth',
      place: 'a sphere around the whole Earth', unit: 'Earths',
      text: 'Some say the Earth is three hundred myriad stadia around. Archimedes takes ten times that, to be safe.' },
    { id: 'moon',     grains: 1e45, mult: 5e3,  name: 'The Moon\'s road',
      place: 'a sphere reaching past the Moon', unit: 'Moon-spheres',
      text: 'A myriad myriad stadia wide. The Moon swims inside it like a pearl.' },
    { id: 'cosmos',   grains: 1e51, mult: 4e4,  name: 'The cosmos of the astronomers',
      place: 'the cosmos, out to the Sun', unit: 'cosmoi',
      text: 'The cosmos as most astronomers draw it, with the Sun on its rim. Less than a thousand units of the seventh order.' },
    { id: 'halfway',  grains: 1e57, mult: 5e5,  name: 'A hundred cosmoi',
      place: 'a sphere a hundred times wider than the cosmos', unit: 'hundred-cosmoi',
      text: 'Out past the wandering planets, into the dark between the stars. Archimedes is not worried. He has names for these numbers.' },
    { id: 'stars',    grains: 1e63, mult: 1,    name: 'The sphere of the fixed stars',
      place: 'Aristarchus\' cosmos, out to the stars', unit: 'universes',
      text: 'Aristarchus says the stars are so far away that our whole cosmos is a dot beside them. Even that much sand is less than a thousand myriad units of the eighth order.' }
  ];

  // Helpers count sand. Paid in grains (they need buckets, glass and bread).
  // `need` = number of spheres that must be filled before they show up.
  var HELPERS = [
    { id: 'child',     icon: '🐚', name: 'Child with a seashell', rate: 1,     cost: 10,     need: 0, text: 'Counts very carefully. Gets distracted by crabs.' },
    { id: 'sieve',     icon: '🧺', name: 'Fisherman\'s sieve',    rate: 8,     cost: 100,    need: 0, text: 'Old nets, new purpose. Grains fall through in neat rows.' },
    { id: 'hourglass', icon: '⏳', name: 'Hourglass maker',       rate: 70,    cost: 1.5e3,  need: 1, text: 'Knows exactly how many grains fall in one breath.' },
    { id: 'abax',      icon: '🪵', name: 'Pupils at sand tables', rate: 600,   cost: 3e4,    need: 1, text: 'Each draws pebbles on a board of sand and carries the myriads.' },
    { id: 'donkey',    icon: '🫏', name: 'Donkey with saddlebags',rate: 5e3,   cost: 5e5,    need: 2, text: 'Brings sand from the dunes. Expects a fig at every trip.' },
    { id: 'screw',     icon: '🌀', name: 'Archimedes\' screw',    rate: 5e4,   cost: 1e7,    need: 3, text: 'A turning spiral lifts sand up from the shore all day.' },
    { id: 'glass',     icon: '🏺', name: 'Glassblower',           rate: 6e5,   cost: 3e8,    need: 4, text: 'Sand becomes glass. Glass becomes measuring flasks.' },
    { id: 'mirror',    icon: '🪞', name: 'Bronze mirror workshop',rate: 8e6,   cost: 1e10,   need: 5, text: 'Catches sunlight on the dunes so you can count at noon.' },
    { id: 'orrery',    icon: '🌐', name: 'Bronze star globe',     rate: 1.2e8, cost: 5e11,   need: 6, text: 'A turning sky in miniature. Counts the heavens by gears.' },
    { id: 'library',   icon: '📚', name: 'Copyists of Alexandria',rate: 2e9,   cost: 3e13,   need: 7, text: 'A hundred scribes copy your tables onto papyrus.' },
    { id: 'muses',     icon: '🎶', name: 'The nine Muses',        rate: 4e10,  cost: 2e15,   need: 8, text: 'They hum the count as they walk the sky. Urania keeps the beat.' },
    { id: 'pebbles',   icon: '✨', name: 'Star pebbles',          rate: 8e11,  cost: 1.5e17, need: 9, text: 'Every star a counting pebble on the great sand table of the sky.' }
  ];

  // Thinkers make insight, which names bigger numbers and buys discoveries.
  var THINKERS = [
    { id: 'walk',      icon: '🌅', name: 'A walk along the shore', rate: 0.4,  cost: 40,     need: 0, text: 'The waves keep time. Ideas arrive with them.' },
    { id: 'figtree',   icon: '🌳', name: 'Nap under the fig tree', rate: 3,    cost: 800,    need: 1, text: 'Some of the best sums are done with the eyes closed.' },
    { id: 'bath',      icon: '🛁', name: 'A long warm bath',       rate: 25,   cost: 3e4,    need: 2, text: 'Watch the water rise. Something will occur to you.' },
    { id: 'conon',     icon: '✉️', name: 'Letters from Conon',     rate: 220,  cost: 2e6,    need: 3, text: 'Your old friend on Samos sends puzzles by every ship.' },
    { id: 'eratos',    icon: '📜', name: 'Eratosthenes in Alexandria', rate: 2e3, cost: 3e8, need: 5, text: 'He measured the whole Earth with a stick and a shadow.' },
    { id: 'aristarch', icon: '🔭', name: 'Aristarchus\' book',     rate: 2e4,  cost: 1e11,   need: 7, text: 'A daring idea: the Earth goes round the Sun.' }
  ];

  // One-off discoveries, bought with insight. Mostly real things Archimedes did.
  var DISCOVERIES = [
    { id: 'eureka',    icon: '💧', name: 'Eureka!',                 cost: 25,    need: 0, effect: { scoop: 3 },   text: 'A body in water pushes up as much as the water it moves. Scooping ×3.' },
    { id: 'lever',     icon: '⚖️', name: 'The law of the lever',    cost: 150,   need: 1, effect: { helpers: 2 }, text: '"Give me a place to stand and I will move the Earth." Helpers ×2.' },
    { id: 'circle',    icon: '⭕', name: 'Measuring the circle',    cost: 600,   need: 1, effect: { insight: 2 }, text: 'Pi lies between 3 10/71 and 3 1/7. Insight ×2.' },
    { id: 'stomach',   icon: '🧩', name: 'The Stomachion puzzle',   cost: 3e3,   need: 2, effect: { ponder: 4 },  text: 'Fourteen pieces, one square, many ways. Pondering ×4.' },
    { id: 'screwidea', icon: '🌀', name: 'The water screw',         cost: 1.5e4, need: 2, effect: { helpers: 3 }, text: 'A spiral in a tube lifts water and sand uphill. Helpers ×3.' },
    { id: 'exhaust',   icon: '🔺', name: 'Method of exhaustion',    cost: 8e4,   need: 3, effect: { insight: 3 }, text: 'Squeeze a curve between shapes until no gap is left. Insight ×3.' },
    { id: 'parabola',  icon: '🏹', name: 'Squaring the parabola',   cost: 5e5,   need: 4, effect: { helpers: 3 }, text: 'Add up triangles forever and get exactly four thirds. Helpers ×3.' },
    { id: 'sphere',    icon: '🫙', name: 'Sphere and cylinder',     cost: 3e6,   need: 5, effect: { all: 3 },     text: 'A sphere is two thirds of its cylinder. His favorite. Everything ×3.' },
    { id: 'spiral',    icon: '🐌', name: 'On spirals',              cost: 2e7,   need: 6, effect: { insight: 3 }, text: 'A point walks out along a turning line. Insight ×3.' },
    { id: 'cattle',    icon: '🐂', name: 'The cattle of the Sun',   cost: 1.5e8, need: 7, effect: { helpers: 5 }, text: 'A riddle whose answer has 206,545 digits. Helpers ×5.' },
    { id: 'planetar',  icon: '🪐', name: 'The planetarium',         cost: 1e9,   need: 8, effect: { all: 5 },     text: 'A bronze sky that moves like the real one. Everything ×5.' }
  ];

  // Insight needed to name order n (index = n). Order 1 is known from the start.
  var ORDER_COST = [0, 0, 150, 6e4, 4e6, 3e8, 2e10, 1e12, 5e13];
  var ORDER_NAMES = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];

  var SCOOP_FRAC = 0.12;   // a scoop is worth this many seconds of helper work
  var PONDER_FRAC = 0.2;   // a ponder is worth this many seconds of thinking

  function newState(edition) {
    var s = {
      version: SAVE_VERSION,
      edition: edition || 0,
      grains: 0,
      counted: 0,
      insight: 0,
      orders: 1,
      spheres: 0,
      scoops: 0,
      ponders: 0,
      owned: {},
      found: {},
      seen: {},
      log: [],
      startedAt: Date.now(),
      lastTick: Date.now(),
      playSeconds: 0,
      finished: false,
      finishedAt: 0,
      events: []
    };
    HELPERS.concat(THINKERS).forEach(function (it) { s.owned[it.id] = 0; });
    return s;
  }

  // ----- multipliers -----

  function editionMult(s) { return Math.pow(EDITION_MULT, s.edition); }

  function discMult(s, kind) {
    var m = 1;
    DISCOVERIES.forEach(function (d) {
      if (!s.found[d.id]) return;
      if (d.effect[kind]) m *= d.effect[kind];
      if (d.effect.all && (kind === 'helpers' || kind === 'insight')) m *= d.effect.all;
    });
    return m;
  }

  // Counting in bigger units: the product of every filled sphere's multiplier.
  function unitMult(s) {
    var m = 1;
    for (var i = 0; i < s.spheres; i++) m *= SPHERES[i].mult;
    return m;
  }

  function cap(s) { return Math.pow(10, 8 * s.orders); }

  function grainsPerSecond(s) {
    var base = 0;
    HELPERS.forEach(function (h) { base += h.rate * s.owned[h.id]; });
    return base * unitMult(s) * discMult(s, 'helpers') * editionMult(s);
  }

  function grainsPerScoop(s) {
    return Math.max(1, SCOOP_FRAC * grainsPerSecond(s)) * discMult(s, 'scoop') * editionMult(s);
  }

  function insightPerSecond(s) {
    var base = 0;
    THINKERS.forEach(function (t) { base += t.rate * s.owned[t.id]; });
    return base * (1 + s.spheres) * discMult(s, 'insight') * editionMult(s);
  }

  function insightPerPonder(s) {
    return Math.max(1, PONDER_FRAC * insightPerSecond(s)) * discMult(s, 'ponder') * editionMult(s);
  }

  // ----- shop -----

  function findItem(id) {
    var all = HELPERS.concat(THINKERS);
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  function findDiscovery(id) {
    for (var i = 0; i < DISCOVERIES.length; i++) if (DISCOVERIES[i].id === id) return DISCOVERIES[i];
    return null;
  }

  function itemCost(item, owned) { return Math.ceil(item.cost * Math.pow(COST_GROWTH, owned)); }

  // Cost of the next `count` of an item.
  function bulkCost(item, owned, count) {
    var first = item.cost * Math.pow(COST_GROWTH, owned);
    return Math.ceil(first * (Math.pow(COST_GROWTH, count) - 1) / (COST_GROWTH - 1));
  }

  // How many of an item the player can afford right now.
  function maxAffordable(s, id) {
    var item = findItem(id);
    if (!item) return 0;
    var first = item.cost * Math.pow(COST_GROWTH, s.owned[id]);
    if (s.grains < first) return 0;
    var n = Math.floor(Math.log(s.grains * (COST_GROWTH - 1) / first + 1) / Math.log(COST_GROWTH));
    while (n > 0 && bulkCost(item, s.owned[id], n) > s.grains) n--;
    return n;
  }

  function isUnlocked(s, item) { return s.spheres >= item.need; }

  function buy(s, id, count) {
    count = count || 1;
    var item = findItem(id);
    if (!item || !isUnlocked(s, item) || count < 1) return false;
    var cost = bulkCost(item, s.owned[id], count);
    if (s.grains < cost) return false;
    s.grains -= cost;
    s.owned[id] += count;
    return true;
  }

  function canDiscover(s, id) {
    var d = findDiscovery(id);
    return !!d && !s.found[id] && s.spheres >= d.need && s.insight >= d.cost;
  }

  function discover(s, id) {
    if (!canDiscover(s, id)) return false;
    var d = findDiscovery(id);
    s.insight -= d.cost;
    s.found[id] = true;
    return true;
  }

  function nextOrderCost(s) { return s.orders >= MAX_ORDER ? Infinity : ORDER_COST[s.orders + 1]; }

  function canNameOrder(s) { return s.orders < MAX_ORDER && s.insight >= nextOrderCost(s); }

  function nameOrder(s) {
    if (!canNameOrder(s)) return false;
    s.insight -= nextOrderCost(s);
    s.orders += 1;
    s.events.push({ type: 'order', order: s.orders });
    return true;
  }

  // ----- counting -----

  function atCap(s) { return s.counted >= cap(s); }

  function nextSphere(s) { return s.spheres < SPHERES.length ? SPHERES[s.spheres] : null; }

  // Adds counted sand, stopping at the largest number Archimedes can name.
  function addGrains(s, g) {
    if (s.finished || g <= 0) return 0;
    var room = Math.max(0, Math.min(cap(s), GOAL) - s.counted);
    if (g > room) g = room;
    s.grains += g;
    s.counted += g;
    var sp = nextSphere(s);
    while (sp && s.counted >= sp.grains) {
      s.spheres += 1;
      s.events.push({ type: 'sphere', index: s.spheres - 1 });
      if (sp.grains >= GOAL) {
        s.finished = true;
        s.finishedAt = s.playSeconds;
        s.events.push({ type: 'finish' });
      }
      sp = nextSphere(s);
    }
    return g;
  }

  function scoop(s) {
    s.scoops += 1;
    return addGrains(s, grainsPerScoop(s));
  }

  function ponder(s) {
    var i = insightPerPonder(s);
    s.ponders += 1;
    s.insight += i;
    return i;
  }

  function advance(s, seconds) {
    if (seconds <= 0) return;
    s.playSeconds += seconds;
    addGrains(s, grainsPerSecond(s) * seconds);
    s.insight += insightPerSecond(s) * seconds;
  }

  // ----- prestige -----

  function newEdition(s) {
    if (!s.finished) return null;
    var next = newState(s.edition + 1);
    next.log = s.log.slice(0, 20);
    return next;
  }

  // ----- numbers, Archimedes style -----

  function ordinal(n) {
    return ORDER_NAMES[n] || (n + 'th');
  }

  // Writes a number the way Archimedes would: units of an order, in myriads.
  // 3.2e27 -> "32 myriad units of the fourth order".
  function greek(n) {
    if (!isFinite(n)) return 'beyond all orders';
    n = Math.floor(n);
    if (n < 1e4) return n.toLocaleString('en-US');
    var k = Math.floor(Math.log10(n) / 8 + 1e-9);
    var unit = Math.pow(10, 8 * k);
    var m = n / unit;
    var text;
    if (m >= 1e4) {
      var my = m / 1e4;
      text = trim(my) + ' myriad';
    } else {
      text = trim(m);
    }
    if (k === 0) return text;
    return text + (m < 2 && m >= 1 ? ' unit' : ' units') + ' of the ' + ordinal(k + 1) + ' order';
  }

  function trim(x) {
    if (x >= 1000) return Math.floor(x).toLocaleString('en-US');
    if (x >= 100) return String(Math.floor(x));
    if (x >= 10) return (Math.floor(x * 10) / 10).toString();
    return (Math.floor(x * 100) / 100).toString();
  }

  // ----- saving -----

  function serialize(s) {
    s.lastTick = Date.now();
    var copy = {};
    Object.keys(s).forEach(function (k) { if (k !== 'events') copy[k] = s[k]; });
    return JSON.stringify(copy);
  }

  function deserialize(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { return null; }
    if (!data || data.version !== SAVE_VERSION) return null;
    var s = newState(data.edition);
    Object.keys(s).forEach(function (k) {
      if (k === 'owned' || k === 'found' || k === 'seen' || k === 'events') return;
      if (data[k] !== undefined && typeof data[k] === typeof s[k]) s[k] = data[k];
    });
    Object.keys(s.owned).forEach(function (id) {
      if (data.owned && typeof data.owned[id] === 'number') s.owned[id] = data.owned[id];
    });
    DISCOVERIES.forEach(function (d) { if (data.found && data.found[d.id]) s.found[d.id] = true; });
    if (data.seen && typeof data.seen === 'object') s.seen = data.seen;
    return s;
  }

  // Applies time that passed while the game was closed. Returns seconds applied.
  function catchUp(s, now) {
    now = now || Date.now();
    var elapsed = Math.max(0, (now - s.lastTick) / 1000);
    var applied = Math.min(elapsed, OFFLINE_CAP_SECONDS);
    var steps = 100;
    for (var i = 0; i < steps; i++) advance(s, applied / steps);
    s.lastTick = now;
    return applied;
  }

  var api = {
    GOAL: GOAL,
    MAX_ORDER: MAX_ORDER,
    EDITION_MULT: EDITION_MULT,
    SPHERES: SPHERES,
    HELPERS: HELPERS,
    THINKERS: THINKERS,
    DISCOVERIES: DISCOVERIES,
    ORDER_COST: ORDER_COST,
    newState: newState,
    cap: cap,
    atCap: atCap,
    unitMult: unitMult,
    discMult: discMult,
    grainsPerSecond: grainsPerSecond,
    grainsPerScoop: grainsPerScoop,
    insightPerSecond: insightPerSecond,
    insightPerPonder: insightPerPonder,
    findItem: findItem,
    findDiscovery: findDiscovery,
    itemCost: itemCost,
    bulkCost: bulkCost,
    maxAffordable: maxAffordable,
    isUnlocked: isUnlocked,
    buy: buy,
    canDiscover: canDiscover,
    discover: discover,
    nextOrderCost: nextOrderCost,
    canNameOrder: canNameOrder,
    nameOrder: nameOrder,
    nextSphere: nextSphere,
    addGrains: addGrains,
    scoop: scoop,
    ponder: ponder,
    advance: advance,
    newEdition: newEdition,
    ordinal: ordinal,
    greek: greek,
    serialize: serialize,
    deserialize: deserialize,
    catchUp: catchUp
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SandRules = api;
})(this);
