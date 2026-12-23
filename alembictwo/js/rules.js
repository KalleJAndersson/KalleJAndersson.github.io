/*
 * The Alembic Works: game rules and state.
 *
 * No DOM code here, so the same rules run in the browser, in a desktop
 * wrapper (Electron / NW.js for Steam) and in Node for tests and balance sims.
 *
 * Two halves:
 *  - Puzzle: combine ingredients in the cauldron to discover recipes. Every
 *    try uses up the ingredients, so guessing costs you. The grimoire gives a
 *    riddle for each recipe whose ingredients you already know.
 *  - Idle: springs, braziers, quarries and bellows gather the four elements.
 *    Apprentices brew the recipes you know, and the shop sells what you mark.
 */
(function (root) {
  'use strict';

  var SAVE_VERSION = 1;
  var OFFLINE_CAP_SECONDS = 8 * 60 * 60;

  var BASE = ['fire', 'water', 'earth', 'air'];

  // Every item. Base elements have no recipe.
  var ITEMS = [
    { id: 'fire',  name: 'Fire',  icon: '🔥', color: '#e8643a' },
    { id: 'water', name: 'Water', icon: '💧', color: '#3a8de8' },
    { id: 'earth', name: 'Earth', icon: '🟫', color: '#8a6a3c' },
    { id: 'air',   name: 'Air',   icon: '🌬️', color: '#a8c8d8' },

    { id: 'steam', name: 'Steam', icon: '♨️', color: '#c9d3dc', from: ['fire', 'water'],
      riddle: 'What the kettle sings when flame meets the well.' },
    { id: 'mud',   name: 'Mud',   icon: '🟤', color: '#6b4f2e', from: ['earth', 'water'],
      riddle: 'Soak the ground and your boots will know it.' },
    { id: 'lava',  name: 'Lava',  icon: '🌋', color: '#d9381e', from: ['earth', 'fire'],
      riddle: 'Heat the ground until it runs.' },
    { id: 'dust',  name: 'Dust',  icon: '💨', color: '#c8b89a', from: ['earth', 'air'],
      riddle: 'The ground, carried off by a breeze.' },
    { id: 'smoke', name: 'Smoke', icon: '🌫️', color: '#7d7d7d', from: ['fire', 'air'],
      riddle: 'A flame that feeds on the wind leaves this rising.' },
    { id: 'mist',  name: 'Mist',  icon: '🌁', color: '#d6e4ea', from: ['water', 'air'],
      riddle: 'Water so light the air can hold it.' },
    { id: 'sea',   name: 'Sea',   icon: '🌊', color: '#1f5f9a', from: ['water', 'water'],
      riddle: 'Water upon water, wider than the eye can see.' },

    { id: 'stone', name: 'Stone', icon: '🪨', color: '#8d8d8d', from: ['lava', 'water'],
      riddle: 'Quench the mountain\'s blood and it sets hard.' },
    { id: 'brick', name: 'Brick', icon: '🧱', color: '#b5502e', from: ['mud', 'fire'],
      riddle: 'Bake the riverbank and you can build a house.' },
    { id: 'cloud', name: 'Cloud', icon: '☁️', color: '#eef2f5', from: ['steam', 'air'],
      riddle: 'The kettle\'s breath, lifted high by the wind.' },
    { id: 'ash',   name: 'Ash',   icon: '⚱️', color: '#9a9590', from: ['smoke', 'earth'],
      riddle: 'Smoke that falls back to the ground, grey and soft.' },
    { id: 'salt',  name: 'Salt',  icon: '🧂', color: '#f4f1ea', from: ['sea', 'fire'],
      riddle: 'Boil the ocean dry. What stays behind?' },
    { id: 'sand',  name: 'Sand',  icon: '⏳', color: '#e3c98a', from: ['stone', 'air'],
      riddle: 'The wind gnaws a boulder down to grains.' },
    { id: 'rain',  name: 'Rain',  icon: '🌧️', color: '#7fa6c9', from: ['cloud', 'water'],
      riddle: 'A cloud that has drunk too much.' },
    { id: 'storm', name: 'Storm', icon: '⛈️', color: '#4b5a78', from: ['cloud', 'air'],
      riddle: 'A cloud whipped into a fury by the wind.' },
    { id: 'metal', name: 'Metal', icon: '⚙️', color: '#9aa4ad', from: ['stone', 'fire'],
      riddle: 'Roast the rock until it bleeds something bright.' },
    { id: 'moss',  name: 'Moss',  icon: '🌿', color: '#5d8a3a', from: ['stone', 'mist'],
      riddle: 'Keep a rock damp long enough and it grows a green coat.' },
    { id: 'herb',  name: 'Herb',  icon: '🌱', color: '#4caf50', from: ['rain', 'earth'],
      riddle: 'Rain on soil wakes something green.' },
    { id: 'glass', name: 'Glass', icon: '🔍', color: '#bfe3e8', from: ['sand', 'fire'],
      riddle: 'Melt the beach until you can see through it.' },
    { id: 'mercury', name: 'Mercury', icon: '🪩', color: '#c0c6cc', from: ['metal', 'water'],
      riddle: 'A metal that pours like water. The first principle.' },
    { id: 'sulfur', name: 'Sulfur', icon: '🟡', color: '#e6d33c', from: ['ash', 'lava'],
      riddle: 'The volcano\'s yellow stink: its ash and its blood. The second principle.' },
    { id: 'vial',  name: 'Vial',  icon: '🧪', color: '#d7eef2', from: ['glass', 'air'],
      riddle: 'Blow a breath into molten clarity and you have something to pour into.' },

    { id: 'healing', name: 'Healing Draught', icon: '❤️', color: '#e04a5f', from: ['vial', 'herb'],
      riddle: 'Bottle the green that rain woke up.' },
    { id: 'sleep', name: 'Sleeping Tonic', icon: '💤', color: '#8f7fd1', from: ['vial', 'mist'],
      riddle: 'Bottle the fog and dreams follow.' },
    { id: 'dragon', name: 'Dragon\'s Breath', icon: '🐉', color: '#ff7a1a', from: ['vial', 'lava'],
      riddle: 'Bottle the mountain\'s blood. Do not drink it quickly.' },
    { id: 'tide',  name: 'Tide Philter', icon: '🐚', color: '#2a9d8f', from: ['vial', 'sea'],
      riddle: 'Bottle the deep. Sailors pay well for it.' },
    { id: 'thunder', name: 'Bottled Thunder', icon: '⚡', color: '#f2c94c', from: ['vial', 'storm'],
      riddle: 'Catch the tempest and cork it.' },
    { id: 'gold',  name: 'Gold',  icon: '🪙', color: '#e3b23c', from: ['mercury', 'sulfur'],
      riddle: 'Wed the pouring metal to the yellow stink. Every alchemist\'s dream.' },

    { id: 'golem', name: 'Golem', icon: '🗿', color: '#8b6f47', from: ['brick', 'stone', 'thunder'], triple: true,
      riddle: 'A body of baked mud, a heart of rock, and a jolt from a bottle.' },
    { id: 'elixir', name: 'Elixir of Youth', icon: '✨', color: '#ff9ad5', from: ['healing', 'gold', 'sleep'], triple: true,
      riddle: 'Mend the body, gild the blood, and let it sleep a hundred years.' },
    { id: 'stone_ph', name: 'Philosopher\'s Stone', icon: '🔴', color: '#b0122b', from: ['mercury', 'sulfur', 'salt'], triple: true,
      riddle: 'The three principles, united at last: the pouring metal, the yellow stink and what the boiled sea leaves.' }
  ];

  var ITEM = {};
  ITEMS.forEach(function (it, i) { it.order = i; ITEM[it.id] = it; });

  function keyOf(ids) { return ids.slice().sort().join('+'); }

  var RECIPES = ITEMS.filter(function (it) { return it.from; });
  var BY_KEY = {};
  RECIPES.forEach(function (r) { BY_KEY[keyOf(r.from)] = r.id; });

  // Value: base elements are worth 1. Each brewing step multiplies the
  // inputs' worth, so deeper recipes pay more per element spent.
  var STEP_MULT = 1.5;
  var TRIPLE_MULT = 4;
  var VALUE = {};
  function computeValue(id) {
    if (VALUE[id] != null) return VALUE[id];
    var it = ITEM[id];
    if (!it.from) { VALUE[id] = 1; return 1; }
    var sum = 0;
    it.from.forEach(function (f) { sum += computeValue(f); });
    var v = Math.ceil(sum * STEP_MULT * (it.triple ? TRIPLE_MULT : 1));
    VALUE[id] = v;
    return v;
  }
  ITEMS.forEach(function (it) { computeValue(it.id); });
  VALUE.gold = Math.ceil(VALUE.gold * 2);  // gold is gold
  VALUE.stone_ph = Math.ceil(VALUE.stone_ph * 5);

  var GATHERERS = {
    fire:  { name: 'Brazier', icon: '🔥', cost: 10 },
    water: { name: 'Spring',  icon: '⛲', cost: 10 },
    earth: { name: 'Quarry', many: 'Quarries', icon: '⛏️', cost: 10 },
    air:   { name: 'Bellows', many: 'Bellows', icon: '🪗', cost: 10 }
  };
  var GATHER_GROWTH = 1.15;
  var GATHER_RATE = 0.5;        // elements per second per gatherer (before upgrades)

  var APPRENTICE_COST = 40;
  var APPRENTICE_GROWTH = 1.22;
  var BREW_SECONDS = 5;         // one batch per apprentice per this many seconds

  var UPGRADES = [
    { id: 'hands', name: 'Bigger buckets', icon: '🪣', cost: 25, growth: 3, max: 6,
      text: 'Each click on an element gathers one more.' },
    { id: 'gather', name: 'Better tools', icon: '🛠️', cost: 150, growth: 4, max: 8,
      text: 'All gatherers work 50% faster.' },
    { id: 'stir', name: 'Quicker stirring', icon: '🥄', cost: 300, growth: 4, max: 8,
      text: 'Apprentices brew 35% faster.' },
    { id: 'charm', name: 'Merchant\'s charm', icon: '🎩', cost: 500, growth: 5, max: 8,
      text: 'Everything sells for 25% more.' },
    { id: 'lens', name: 'Scholar\'s lens', icon: '🔎', cost: 200, growth: 1, max: 1,
      text: 'The cauldron warns you before you repeat a failed try, and hints cost half.' },
    { id: 'alembic', name: 'Triple alembic', icon: '⚗️', cost: 75000, growth: 1, max: 1,
      text: 'A third cauldron slot. Some recipes need three ingredients.' }
  ];
  var UPGRADE = {};
  UPGRADES.forEach(function (u) { UPGRADE[u.id] = u; });

  function newState() {
    var s = {
      v: SAVE_VERSION,
      gold: 0,
      earned: 0,
      time: 0,
      stock: {},
      known: {},
      discoveredAt: {},
      tried: {},
      fails: 0,
      gatherers: {},
      apprentices: {},
      hired: 0,
      brewProg: {},
      stalled: {},
      upgrades: {},
      autoSell: {},
      hints: {},
      won: false,
      wonAt: null,
      lastSeen: null
    };
    ITEMS.forEach(function (it) { s.stock[it.id] = 0; });
    // One of each gatherer to start, so the lab never stands completely still.
    BASE.forEach(function (b) { s.known[b] = true; s.gatherers[b] = 1; s.stock[b] = 5; });
    UPGRADES.forEach(function (u) { s.upgrades[u.id] = 0; });
    return s;
  }

  // ---- derived numbers -------------------------------------------------

  function value(s, id) { return VALUE[id] * Math.pow(1.25, s.upgrades.charm || 0); }
  function gatherRate(s, base) {
    return s.gatherers[base] * GATHER_RATE * Math.pow(1.5, s.upgrades.gather || 0);
  }
  function clickAmount(s) { return 1 + (s.upgrades.hands || 0); }
  function brewSeconds(s) { return BREW_SECONDS / Math.pow(1.35, s.upgrades.stir || 0); }
  function gathererCost(s, base) {
    return Math.ceil(GATHERERS[base].cost * Math.pow(GATHER_GROWTH, s.gatherers[base]));
  }
  function apprenticeCost(s) { return Math.ceil(APPRENTICE_COST * Math.pow(APPRENTICE_GROWTH, s.hired)); }
  function upgradeCost(s, id) {
    var u = UPGRADE[id];
    return Math.ceil(u.cost * Math.pow(u.growth, s.upgrades[id] || 0));
  }
  function upgradeMaxed(s, id) { return (s.upgrades[id] || 0) >= UPGRADE[id].max; }
  function slots(s) { return s.upgrades.alembic ? 3 : 2; }
  function idleApprentices(s) {
    var busy = 0;
    for (var k in s.apprentices) busy += s.apprentices[k];
    return s.hired - busy;
  }
  function hintCost(s, id) {
    var c = Math.ceil(20 + VALUE[id] * 4);
    return s.upgrades.lens ? Math.ceil(c / 2) : c;
  }

  // ---- grimoire --------------------------------------------------------

  // A recipe is "within reach" when you know every ingredient but not the result.
  function reachable(s) {
    return RECIPES.filter(function (r) {
      if (s.known[r.id]) return false;
      if (r.triple && !s.upgrades.alembic) return false;
      return r.from.every(function (f) { return s.known[f]; });
    });
  }
  function discoveredCount(s) {
    var n = 0;
    RECIPES.forEach(function (r) { if (s.known[r.id]) n++; });
    return n;
  }
  function hintedIngredients(s, id) {
    var n = s.hints[id] || 0;
    return ITEM[id].from.slice().sort().slice(0, n);
  }

  // ---- actions ---------------------------------------------------------

  function gather(s, base) {
    if (BASE.indexOf(base) < 0) return 0;
    var n = clickAmount(s);
    s.stock[base] += n;
    return n;
  }

  function need(ids) {
    var c = {};
    ids.forEach(function (id) { c[id] = (c[id] || 0) + 1; });
    return c;
  }
  function have(s, counts, times) {
    for (var id in counts) if (s.stock[id] < counts[id] * (times || 1)) return false;
    return true;
  }

  // Try a combination in the cauldron. Returns
  // { ok, reason?, result?, discovered?, repeat? }.
  function brew(s, ids) {
    ids = ids.filter(Boolean);
    if (ids.length < 2) return { ok: false, reason: 'empty' };
    if (ids.length > slots(s)) return { ok: false, reason: 'slots' };
    for (var i = 0; i < ids.length; i++) {
      if (!ITEM[ids[i]] || !s.known[ids[i]]) return { ok: false, reason: 'unknown' };
    }
    var counts = need(ids);
    if (!have(s, counts)) return { ok: false, reason: 'stock' };
    var key = keyOf(ids);
    for (var id in counts) s.stock[id] -= counts[id];
    var out = BY_KEY[key];
    if (!out) {
      var repeat = !!s.tried[key];
      s.tried[key] = true;
      s.fails++;
      return { ok: true, result: null, repeat: repeat };
    }
    s.stock[out] += 1;
    var discovered = !s.known[out];
    if (discovered) {
      s.known[out] = true;
      s.discoveredAt[out] = s.time;
      if (out === 'stone_ph' && !s.won) { s.won = true; s.wonAt = s.time; }
    }
    return { ok: true, result: out, discovered: discovered };
  }

  function alreadyFailed(s, ids) {
    ids = ids.filter(Boolean);
    return ids.length >= 2 && !!s.tried[keyOf(ids)];
  }

  function spend(s, amount) {
    if (s.gold < amount) return false;
    s.gold -= amount;
    return true;
  }

  function buyGatherer(s, base) {
    if (!GATHERERS[base]) return false;
    if (!spend(s, gathererCost(s, base))) return false;
    s.gatherers[base]++;
    return true;
  }

  function hireApprentice(s) {
    if (!spend(s, apprenticeCost(s))) return false;
    s.hired++;
    return true;
  }

  function assign(s, id, delta) {
    var r = ITEM[id];
    if (!r || !r.from || !s.known[id]) return false;
    if (r.triple && !s.upgrades.alembic) return false;
    var cur = s.apprentices[id] || 0;
    if (delta > 0 && idleApprentices(s) < delta) return false;
    if (cur + delta < 0) return false;
    s.apprentices[id] = cur + delta;
    if (!s.apprentices[id]) { delete s.apprentices[id]; delete s.brewProg[id]; delete s.stalled[id]; }
    return true;
  }

  function buyUpgrade(s, id) {
    if (!UPGRADE[id] || upgradeMaxed(s, id)) return false;
    if (!spend(s, upgradeCost(s, id))) return false;
    s.upgrades[id] = (s.upgrades[id] || 0) + 1;
    return true;
  }

  function buyHint(s, id) {
    var r = ITEM[id];
    if (!r || !r.from || s.known[id]) return false;
    if ((s.hints[id] || 0) >= r.from.length - 1) return false; // never give the whole answer
    if (!spend(s, hintCost(s, id))) return false;
    s.hints[id] = (s.hints[id] || 0) + 1;
    return true;
  }

  function sell(s, id, amount) {
    var n = Math.floor(Math.min(s.stock[id], amount == null ? s.stock[id] : amount));
    if (n <= 0) return 0;
    var g = n * value(s, id);
    s.stock[id] -= n;
    s.gold += g;
    s.earned += g;
    return g;
  }

  function setAutoSell(s, id, on) {
    if (!ITEM[id] || !s.known[id]) return false;
    if (on) s.autoSell[id] = true; else delete s.autoSell[id];
    return true;
  }

  // ---- time ------------------------------------------------------------

  // Brew order: deepest recipes first, so a chain feeds downstream within
  // one tick only from stock that existed before it (keeps things stable).
  var BREW_ORDER = RECIPES.slice().sort(function (a, b) { return b.order - a.order; });

  function tick(s, dt) {
    if (!(dt > 0)) return;
    s.time += dt;
    BASE.forEach(function (b) { s.stock[b] += gatherRate(s, b) * dt; });

    var cycle = brewSeconds(s);
    BREW_ORDER.forEach(function (r) {
      var n = s.apprentices[r.id];
      if (!n) return;
      var counts = need(r.from);
      var prog = (s.brewProg[r.id] || 0) + n * dt / cycle;
      var batches = Math.floor(prog);
      var made = 0;
      while (made < batches && have(s, counts)) {
        for (var id in counts) s.stock[id] -= counts[id];
        made++;
      }
      s.stock[r.id] += made;
      s.stalled[r.id] = made < batches;
      prog -= made;
      // Stalled apprentices wait with at most one batch ready to go.
      s.brewProg[r.id] = Math.min(prog, Math.max(1, n));
    });

    for (var id in s.autoSell) {
      if (s.autoSell[id] && s.stock[id] >= 1) sell(s, id);
    }
  }

  function catchUp(s, seconds) {
    seconds = Math.min(Math.max(0, seconds), OFFLINE_CAP_SECONDS);
    var before = s.earned;
    var step = 1;
    var left = seconds;
    while (left > 0) {
      var d = Math.min(step, left);
      tick(s, d);
      left -= d;
    }
    return { seconds: seconds, earned: s.earned - before };
  }

  // ---- saving ----------------------------------------------------------

  function serialize(s) { return JSON.stringify(s); }
  function deserialize(text) {
    var base = newState();
    if (!text) return base;
    var d;
    try { d = JSON.parse(text); } catch (e) { return base; }
    if (!d || d.v !== SAVE_VERSION) return base;
    for (var k in base) {
      if (d[k] == null) continue;
      if (typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k])) {
        for (var j in d[k]) base[k][j] = d[k][j];
      } else {
        base[k] = d[k];
      }
    }
    return base;
  }

  var api = {
    SAVE_VERSION: SAVE_VERSION,
    OFFLINE_CAP_SECONDS: OFFLINE_CAP_SECONDS,
    BASE: BASE, ITEMS: ITEMS, ITEM: ITEM, RECIPES: RECIPES, VALUE: VALUE,
    GATHERERS: GATHERERS, UPGRADES: UPGRADES, UPGRADE: UPGRADE,
    keyOf: keyOf, recipeFor: function (ids) { return BY_KEY[keyOf(ids.filter(Boolean))] || null; },
    newState: newState,
    value: value, gatherRate: gatherRate, clickAmount: clickAmount, brewSeconds: brewSeconds,
    gathererCost: gathererCost, apprenticeCost: apprenticeCost, upgradeCost: upgradeCost,
    upgradeMaxed: upgradeMaxed, slots: slots, idleApprentices: idleApprentices, hintCost: hintCost,
    reachable: reachable, discoveredCount: discoveredCount, hintedIngredients: hintedIngredients,
    gather: gather, brew: brew, alreadyFailed: alreadyFailed, buyGatherer: buyGatherer,
    hireApprentice: hireApprentice, assign: assign, buyUpgrade: buyUpgrade, buyHint: buyHint,
    sell: sell, setAutoSell: setAutoSell, tick: tick, catchUp: catchUp,
    serialize: serialize, deserialize: deserialize
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Alchemy = api;
})(this);
