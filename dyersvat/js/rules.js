/*
 * The Dyer's Vat: game rules and state. No DOM, so Node can run tests and the
 * balance bot (tools/sim.js).
 *
 *  - Puzzle: pour parts of dye into the vat and dye a bolt of wool. The right
 *    mix (and the right proportions: two madder and one weld is not one and
 *    one) teaches you a named shade. A wrong mix gives a muddy rag and the dye
 *    is gone. The pattern book shows a riddle for every shade whose dyes you
 *    already know.
 *  - Idle: fields grow the five dyestuffs, hired dyers mix the shades you know
 *    from your shelf, and the market sells marked bolts.
 */
(function (root) {
  'use strict';

  var SAVE_VERSION = 1;
  var OFFLINE_CAP = 8 * 60 * 60;
  var BASE = ['woad', 'madder', 'weld', 'gall', 'alum'];

  // rgb is the colour the dye pours as; recipes list their parts.
  var ITEMS = [
    { id: 'woad', name: 'Woad', rgb: [47, 95, 168], note: 'blue leaves' },
    { id: 'madder', name: 'Madder', rgb: [192, 57, 43], note: 'red root' },
    { id: 'weld', name: 'Weld', rgb: [232, 197, 58], note: 'yellow flower' },
    { id: 'gall', name: 'Oak gall', rgb: [43, 38, 34], note: 'black ink' },
    { id: 'alum', name: 'Alum', rgb: [242, 239, 230], note: 'white salt' },

    { id: 'purple', name: 'Purple', rgb: [110, 58, 130], from: ['woad', 'madder'],
      riddle: 'The sky and the root, in equal measure. Kings sleep under it.' },
    { id: 'green', name: 'Green', rgb: [70, 140, 70], from: ['woad', 'weld'],
      riddle: 'Blue leaves and a yellow flower make the colour of all leaves.' },
    { id: 'orange', name: 'Orange', rgb: [228, 122, 40], from: ['madder', 'weld'],
      riddle: 'Half root, half flower: a fruit that names its own colour.' },
    { id: 'pink', name: 'Pink', rgb: [232, 150, 160], from: ['madder', 'alum'],
      riddle: 'Red, softened with salt until it blushes.' },
    { id: 'sky', name: 'Sky Blue', rgb: [140, 185, 225], from: ['woad', 'alum'],
      riddle: 'The blue leaf, washed pale by a white salt. Look up on a clear day.' },
    { id: 'cream', name: 'Cream', rgb: [244, 228, 170], from: ['weld', 'alum'],
      riddle: 'A yellow flower whitened, like the top of the milk.' },
    { id: 'grey', name: 'Grey', rgb: [140, 138, 134], from: ['gall', 'alum'],
      riddle: 'Black ink and white salt, neither winning.' },
    { id: 'navy', name: 'Navy', rgb: [32, 46, 92], from: ['woad', 'gall'],
      riddle: 'Darken the blue leaf with ink and dress a sailor.' },
    { id: 'russet', name: 'Russet', rgb: [128, 54, 36], from: ['madder', 'gall'],
      riddle: 'The red root, dulled with ink: an autumn apple.' },
    { id: 'olive', name: 'Olive', rgb: [118, 112, 40], from: ['weld', 'gall'],
      riddle: 'The yellow flower, saddened with ink, like a fruit in a jar.' },
    { id: 'sable', name: 'Sable', rgb: [22, 20, 20], from: ['gall', 'gall'],
      riddle: 'Ink upon ink. A mourner\'s cloak.' },

    { id: 'scarlet', name: 'Scarlet', rgb: [214, 40, 40], from: ['madder', 'madder', 'weld'],
      riddle: 'Two parts root to one of flower: a soldier\'s coat, hotter than plain red.' },
    { id: 'saffron', name: 'Saffron', rgb: [240, 170, 30], from: ['weld', 'weld', 'madder'],
      riddle: 'Two parts flower to one of root. Rarer than gold, in a spice tin.' },
    { id: 'teal', name: 'Teal', rgb: [30, 120, 125], from: ['woad', 'woad', 'weld'],
      riddle: 'A duck\'s wing: two parts blue leaf, one of yellow flower.' },
    { id: 'lime', name: 'Lime', rgb: [170, 205, 60], from: ['weld', 'weld', 'woad'],
      riddle: 'Two parts flower, one of leaf. Sour enough to make you squint.' },
    { id: 'violet', name: 'Violet', rgb: [90, 60, 160], from: ['woad', 'woad', 'madder'],
      riddle: 'A purple that leans to the sky: two of leaf, one of root.' },
    { id: 'magenta', name: 'Magenta', rgb: [190, 40, 120], from: ['madder', 'madder', 'woad'],
      riddle: 'A purple that leans to the root: two of root, one of leaf.' },
    { id: 'lavender', name: 'Lavender', rgb: [180, 160, 210], from: ['purple', 'alum'],
      riddle: 'The kings\' colour, salted pale. It smells of a summer drawer.' },
    { id: 'mint', name: 'Mint', rgb: [160, 215, 170], from: ['green', 'alum'],
      riddle: 'Leaf colour, whitened. Cool on the tongue.' },
    { id: 'peach', name: 'Peach', rgb: [248, 190, 150], from: ['orange', 'alum'],
      riddle: 'The fruit colour softened with salt until it is fuzzy.' },
    { id: 'forest', name: 'Forest', rgb: [30, 70, 40], from: ['green', 'gall'],
      riddle: 'Leaf colour in the shade of many trees.' },
    { id: 'chestnut', name: 'Chestnut', rgb: [120, 70, 30], from: ['orange', 'gall'],
      riddle: 'The fruit colour, darkened. It falls in its prickly coat in October.' },
    { id: 'slate', name: 'Slate', rgb: [90, 105, 125], from: ['grey', 'woad'],
      riddle: 'Neither-winning, with a little blue leaf: a rainy roof.' },
    { id: 'rose', name: 'Rose', rgb: [215, 80, 110], from: ['pink', 'madder'],
      riddle: 'A blush with more root in it. Every garden\'s pride.' },

    { id: 'gold', name: 'Cloth of Gold', rgb: [212, 170, 50], from: ['saffron', 'saffron', 'weld', 'alum'], big: true,
      riddle: 'Two of the spice-tin colour, one more flower and a pinch of salt to make it shine.' },
    { id: 'tyrian', name: 'Tyrian Purple', rgb: [102, 2, 60], from: ['magenta', 'magenta', 'violet', 'gall'], big: true,
      riddle: 'Twice the root-leaning purple, once the sky-leaning one, and a drop of ink. Emperors wore it.' },
    { id: 'heraldic', name: 'Heraldic Azure', rgb: [30, 80, 180], from: ['navy', 'sky', 'woad', 'woad'], big: true,
      riddle: 'The sailor, the clear day, and the plain blue leaf twice over, on one shield.' },
    { id: 'banner', name: 'The King\'s Banner', rgb: [160, 30, 50], from: ['tyrian', 'gold', 'heraldic', 'scarlet'], big: true, goal: true,
      riddle: 'The emperor\'s purple, the shining gold, the shield\'s blue and the soldier\'s coat, four in one vat.' }
  ];

  var ITEM = {};
  ITEMS.forEach(function (it, i) { it.order = i; ITEM[it.id] = it; });
  var RECIPES = ITEMS.filter(function (it) { return it.from; });

  function keyOf(list) { return list.slice().sort().join('+'); }
  var BY_KEY = {};
  RECIPES.forEach(function (r) { BY_KEY[keyOf(r.from)] = r; });

  // Price of one bolt: base dyes sell cheap, every mixing step adds value.
  function priceOf(id) {
    var it = ITEM[id];
    if (it.price) return it.price;
    if (!it.from) it.price = 1;
    else {
      var sum = it.from.reduce(function (a, f) { return a + priceOf(f); }, 0);
      it.price = Math.round((sum * 1.5 + 3 * it.from.length) * (it.big ? 1.6 : 1));
    }
    return it.price;
  }
  ITEMS.forEach(function (it) { priceOf(it.id); });

  var FIELDS = [
    { id: 'woad', name: 'Woad field', base: 15 },
    { id: 'madder', name: 'Madder patch', base: 15 },
    { id: 'weld', name: 'Weld meadow', base: 15 },
    { id: 'gall', name: 'Oak grove', base: 40 },
    { id: 'alum', name: 'Alum pit', base: 40 }
  ];
  var FIELD_RATE = 0.4; // dye per second per level

  var UPGRADES = [
    { id: 'basket', name: 'Bigger baskets', desc: 'Each tap gathers +2 more.', costs: [40, 600, 6000] },
    { id: 'sickle', name: 'Sharp sickles', desc: 'Fields grow 50% faster.', costs: [300, 3000, 25000, 150000] },
    { id: 'paddle', name: 'Long paddles', desc: 'Dyers finish a batch 25% faster.', costs: [500, 5000, 40000] },
    { id: 'charm', name: 'Merchant\'s charm', desc: 'Every bolt sells for 25% more.', costs: [800, 8000, 60000] },
    { id: 'lens', name: 'Pattern lens', desc: 'Warns before repeating a failed mix, halves hint prices.', costs: [120] },
    { id: 'bigvat', name: 'The great vat', desc: 'A fourth pour, needed for the finest cloths.', costs: [60000] }
  ];
  var UPGRADE = {};
  UPGRADES.forEach(function (u) { UPGRADE[u.id] = u; });

  var DYER_TIME = 6;          // seconds per batch
  var TREND_TIME = 180;       // the market's favourite colour changes this often
  var TREND_MULT = 2;

  function newState() {
    var s = {
      v: SAVE_VERSION, gold: 0, time: 0,
      stock: {}, known: {}, fields: {}, upgrades: {},
      dyers: [], auto: {}, failed: {}, hints: {},
      vat: [], won: false, trend: null, trendLeft: TREND_TIME,
      stats: { tries: 0, rags: 0, sold: 0, earned: 0 },
      last: Date.now()
    };
    ITEMS.forEach(function (it) { s.stock[it.id] = 0; });
    FIELDS.forEach(function (f) { s.fields[f.id] = 0; });
    UPGRADES.forEach(function (u) { s.upgrades[u.id] = 0; });
    BASE.forEach(function (b) { s.stock[b] = 3; });
    return s;
  }

  function isKnown(s, id) { return BASE.indexOf(id) >= 0 || !!s.known[id]; }
  function vatSize(s) { return s.upgrades.bigvat ? 4 : 3; }
  function tapAmount(s) { return 1 + 2 * s.upgrades.basket; }
  function fieldRate(s) { return FIELD_RATE * Math.pow(1.5, s.upgrades.sickle); }
  function dyerTime(s) { return DYER_TIME * Math.pow(0.75, s.upgrades.paddle); }
  function priceMult(s, id) {
    return Math.pow(1.25, s.upgrades.charm) * (s.trend === id ? TREND_MULT : 1);
  }
  function sellPrice(s, id) { return Math.max(1, Math.round(ITEM[id].price * priceMult(s, id))); }

  function fieldCost(s, id) {
    var f = FIELDS.filter(function (x) { return x.id === id; })[0];
    return Math.round(f.base * Math.pow(1.25, s.fields[id]));
  }
  function dyerCost(s) { return Math.round(25 * Math.pow(1.7, s.dyers.length)); }
  function upgradeCost(s, id) {
    var u = UPGRADE[id];
    var n = s.upgrades[id];
    return n < u.costs.length ? u.costs[n] : null;
  }

  // Shades whose every ingredient you already know but you haven't found yet.
  function reachable(s) {
    return RECIPES.filter(function (r) {
      if (s.known[r.id]) return false;
      if (r.from.length > vatSize(s)) return false;
      return r.from.every(function (f) { return isKnown(s, f); });
    });
  }

  function gather(s, id) {
    if (BASE.indexOf(id) < 0) return 0;
    var n = tapAmount(s);
    s.stock[id] += n;
    return n;
  }

  function pour(s, id) {
    if (s.vat.length >= vatSize(s)) return { ok: false, why: 'full' };
    var used = s.vat.filter(function (x) { return x === id; }).length;
    if (s.stock[id] - used < 1) return { ok: false, why: 'empty' };
    s.vat.push(id);
    return { ok: true };
  }
  function unpour(s, index) { if (index >= 0 && index < s.vat.length) s.vat.splice(index, 1); }
  function emptyVat(s) { s.vat = []; }

  function wasTried(s) { return s.vat.length > 1 && !!s.failed[keyOf(s.vat)]; }

  // Dye a bolt with what's in the vat.
  function dye(s) {
    if (s.vat.length < 2) return { ok: false, why: 'few' };
    var k = keyOf(s.vat);
    s.vat.forEach(function (id) { s.stock[id] -= 1; });
    var parts = s.vat.slice();
    s.vat = [];
    s.stats.tries++;
    var r = BY_KEY[k];
    if (!r) {
      s.failed[k] = true;
      s.stats.rags++;
      return { ok: true, rag: true, parts: parts };
    }
    var fresh = !s.known[r.id];
    s.known[r.id] = true;
    s.stock[r.id] += 1;
    if (r.goal) s.won = true;
    if (!s.trend) s.trend = r.id;
    return { ok: true, item: r.id, fresh: fresh, parts: parts };
  }

  function hintCost(s, id) {
    var base = Math.round(10 + ITEM[id].price * 2);
    return s.upgrades.lens ? Math.round(base / 2) : base;
  }
  // A hint reveals one more ingredient, but never the last one.
  function buyHint(s, id) {
    var r = ITEM[id];
    var have = s.hints[id] || 0;
    if (!r.from || s.known[id] || have >= r.from.length - 1) return false;
    var c = hintCost(s, id);
    if (s.gold < c) return false;
    s.gold -= c;
    s.hints[id] = have + 1;
    return true;
  }
  function hintedParts(s, id) { return ITEM[id].from.slice(0, s.hints[id] || 0); }

  function buyField(s, id) {
    var c = fieldCost(s, id);
    if (s.gold < c) return false;
    s.gold -= c; s.fields[id]++;
    return true;
  }
  function hireDyer(s) {
    var c = dyerCost(s);
    if (s.gold < c) return false;
    s.gold -= c;
    s.dyers.push({ recipe: null, t: 0 });
    return true;
  }
  function assignDyer(s, i, id) {
    if (!s.dyers[i]) return false;
    if (id && !s.known[id]) return false;
    s.dyers[i].recipe = id || null;
    s.dyers[i].t = 0;
    return true;
  }
  function buyUpgrade(s, id) {
    var c = upgradeCost(s, id);
    if (c === null || s.gold < c) return false;
    s.gold -= c; s.upgrades[id]++;
    return true;
  }

  function sell(s, id, n) {
    n = Math.min(n, Math.floor(s.stock[id]));
    if (n <= 0) return 0;
    var g = n * sellPrice(s, id);
    s.stock[id] -= n; s.gold += g;
    s.stats.sold += n; s.stats.earned += g;
    return g;
  }

  function knownList(s) { return RECIPES.filter(function (r) { return s.known[r.id]; }).map(function (r) { return r.id; }); }

  function newTrend(s) {
    var k = knownList(s).filter(function (id) { return id !== s.trend; });
    if (k.length) s.trend = k[Math.floor(Math.random() * k.length)];
  }

  // Advance dt seconds.
  function tick(s, dt) {
    s.time += dt;
    var rate = fieldRate(s);
    FIELDS.forEach(function (f) { s.stock[f.id] += s.fields[f.id] * rate * dt; });
    var T = dyerTime(s);
    s.dyers.forEach(function (d) {
      if (!d.recipe) return;
      d.t += dt;
      while (d.t >= T) {
        var r = ITEM[d.recipe];
        var need = {};
        r.from.forEach(function (f) { need[f] = (need[f] || 0) + 1; });
        var ok = Object.keys(need).every(function (f) { return s.stock[f] >= need[f]; });
        if (!ok) { d.t = T; d.waiting = true; break; }
        d.waiting = false;
        Object.keys(need).forEach(function (f) { s.stock[f] -= need[f]; });
        s.stock[r.id] += 1;
        d.t -= T;
      }
    });
    Object.keys(s.auto).forEach(function (id) {
      if (s.auto[id] && s.stock[id] >= 1) sell(s, id, Math.floor(s.stock[id]));
    });
    s.trendLeft -= dt;
    if (s.trendLeft <= 0) { s.trendLeft = TREND_TIME; newTrend(s); }
  }

  function catchUp(s, now) {
    var gap = Math.min(OFFLINE_CAP, Math.max(0, (now - s.last) / 1000));
    var before = s.gold;
    var left = gap;
    while (left > 0) { var step = Math.min(1, left); tick(s, step); left -= step; }
    s.last = now;
    return { seconds: gap, gold: s.gold - before };
  }

  function save(s) { return JSON.stringify(s); }
  function load(text) {
    try {
      var d = JSON.parse(text);
      if (!d || d.v !== SAVE_VERSION) return null;
      var s = newState();
      Object.keys(s).forEach(function (k) { if (d[k] !== undefined) s[k] = d[k]; });
      ITEMS.forEach(function (it) { if (typeof s.stock[it.id] !== 'number') s.stock[it.id] = 0; });
      return s;
    } catch (e) { return null; }
  }

  // Mix colours the way dyes do (darker together): a geometric mean of the parts.
  function mixRgb(ids) {
    if (!ids.length) return null;
    var out = [0, 0, 0];
    for (var c = 0; c < 3; c++) {
      var l = 0;
      ids.forEach(function (id) { l += Math.log(Math.max(8, ITEM[id].rgb[c]) / 255); });
      out[c] = Math.round(255 * Math.exp(l / ids.length));
    }
    return out;
  }

  var api = {
    BASE: BASE, ITEMS: ITEMS, ITEM: ITEM, RECIPES: RECIPES, FIELDS: FIELDS, UPGRADES: UPGRADES,
    UPGRADE: UPGRADE, TREND_TIME: TREND_TIME, TREND_MULT: TREND_MULT,
    keyOf: keyOf, newState: newState, isKnown: isKnown, vatSize: vatSize, tapAmount: tapAmount,
    fieldRate: fieldRate, dyerTime: dyerTime, sellPrice: sellPrice, fieldCost: fieldCost,
    dyerCost: dyerCost, upgradeCost: upgradeCost, reachable: reachable, gather: gather,
    pour: pour, unpour: unpour, emptyVat: emptyVat, wasTried: wasTried, dye: dye,
    hintCost: hintCost, buyHint: buyHint, hintedParts: hintedParts, buyField: buyField,
    hireDyer: hireDyer, assignDyer: assignDyer, buyUpgrade: buyUpgrade, sell: sell,
    knownList: knownList, tick: tick, catchUp: catchUp, save: save, load: load, mixRgb: mixRgb
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Dye = api;
})(this);
