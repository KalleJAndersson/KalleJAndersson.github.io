/*
 * Find Dermot 2: Star Spotting. Rules, celebrities, scene generation,
 * scoring, badges and the save. No DOM here, so Node can test it.
 *
 * Every celebrity is invented: original names, original looks, and only
 * silly, harmless mischief.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StarRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Same area either way, so a scene is as hard on a phone as on a laptop.
  var DIMS = { land: { w: 1600, h: 1000 }, tall: { w: 1000, h: 1500 } };

  // ---------- small helpers ----------
  function makeRng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function weighted(rng, table) {
    var total = 0, k;
    for (k in table) total += table[k];
    var r = rng() * total;
    for (k in table) { r -= table[k]; if (r <= 0) return k; }
    return k;
  }
  function shuffle(rng, arr) {
    arr = arr.slice();
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // ---------- what people can wear ----------
  var C = {
    black: '#1a1a1a', red: '#d63a2f', leather: '#b0302a', purple: '#9b4dca', silver: '#c9ced6',
    pink: '#ff6fb5', white: '#fbfbf5', teal: '#17a3a0', lilac: '#b79be0', snow: '#eeeeee',
    gold: '#f2c12e', orange: '#f08a24', grape: '#7b3fb5', brown: '#6b3a1f', night: '#3a2470',
    navy: '#1f2b5c', moon: '#d9d9e8', ginger: '#d0662a', mustard: '#e3b22b', lab: '#f4f6f8'
  };

  // Every value a field can take. Stripping a feature swaps one field for
  // another value from here.
  var POOL = {
    hairStyle: ['short', 'short', 'long', 'bun', 'bald', 'curly', 'quiff', 'big', 'wild', 'mohawk'],
    hair: ['#2b1d14', '#4a3020', '#7b5434', '#b89a62', '#e6cf8f', C.black, '#8a8a8a', C.snow, C.ginger, '#a33b2a', C.purple, C.orange, C.moon],
    hat: ['none', 'none', 'none', 'cap', 'beanie', 'sunhat', 'headband', 'bucket', 'chef', 'tophat', 'feather', 'backcap'],
    hatColor: ['#c0392b', '#2c3e66', '#27ae60', '#8e44ad', '#f39c12', '#ecf0f1', '#1f1f24', '#e67e22', '#d35dab', '#6d4c33', C.teal, C.red, C.night],
    glasses: ['none', 'none', 'none', 'round', 'shades', 'star', 'goggles', 'cateye'],
    facial: ['none', 'none', 'none', 'beard', 'moustache'],
    facialColor: ['#2b1d14', '#4a3020', C.black, '#8a8a8a', C.ginger, C.brown, '#e6cf8f'],
    topStyle: ['plain', 'plain', 'twotone', 'cardigan', 'jacket', 'sequin', 'chef', 'coat', 'jumpsuit', 'labcoat', 'singlet', 'tux'],
    top: ['#3b6fd6', '#2e9e57', '#8a4fc6', '#e2702b', '#d94f8a', '#3cb4d8', '#5b5b66', '#1f2b44', '#f2f2f2', '#9ccf4a',
      '#e8d9b0', '#6d3f20', C.leather, C.silver, C.white, C.lilac, C.red, C.lab, C.grape, C.black, C.mustard],
    extra: ['none', 'none', 'none', 'none', 'scarf', 'dogtags', 'boa', 'neckerchief', 'pearls', 'checker', 'bowtie', 'belt', 'cape'],
    extraColor: ['#3b6fd6', '#2e9e57', C.pink, C.red, C.gold, C.navy, '#e2702b', '#5b5b66']
  };
  var SKINS = ['#f7d7c0', '#f2c9a6', '#e0ac85', '#c68b5f', '#a06a42', '#7a4b2c', '#5a3622'];
  var PANTS = ['#2c3e66', '#1f1f24', '#6b4a2f', '#556b2f', '#8b8b8b', '#c9b48a', '#3a2a4f', '#24506b'];
  var ITEMS = ['none', 'none', 'none', 'none', 'none', 'balloon', 'bag', 'icecream', 'phone', 'mug'];

  // ---------- the stars ----------
  // Each star has four tell-tale features. Superfans copy some of them,
  // but only the real star has all four AND the evidence in hand.
  function F(label, fields) { return { label: label, fields: fields }; }
  var CELEBS = [
    {
      id: 'rex', name: 'Rex Hammerton', job: 'Action movie star',
      look: { hairStyle: 'quiff', hair: C.black, hat: 'none', glasses: 'shades', topStyle: 'jacket', top: C.leather, extra: 'dogtags', skin: '#e0ac85', pants: '#1f1f24', facial: 'none' },
      features: [F('Tall black quiff', { hairStyle: 'quiff', hair: C.black, hat: 'none' }), F('Dark shades', { glasses: 'shades' }),
        F('Red leather jacket', { topStyle: 'jacket', top: C.leather }), F('Gold dog tags', { extra: 'dogtags' })],
      item: 'fishbucket', itemName: 'a bucket of fish',
      headline: 'REX FREES THE PENGUINS!', sub: '"They wanted to be in my next film," says star.',
      crime: 'Rex Hammerton opened the penguin pool. Penguins everywhere!'
    },
    {
      id: 'pippa', name: 'Pippa Sparkle', job: 'Pop superstar',
      look: { hairStyle: 'big', hair: C.purple, hat: 'none', glasses: 'star', topStyle: 'sequin', top: C.silver, extra: 'boa', extraColor: C.pink, skin: '#c68b5f', pants: '#3a2a4f', facial: 'none' },
      features: [F('Big purple hair', { hairStyle: 'big', hair: C.purple, hat: 'none' }), F('Star sunglasses', { glasses: 'star' }),
        F('Silver sequin top', { topStyle: 'sequin', top: C.silver }), F('Pink feather boa', { extra: 'boa', extraColor: C.pink })],
      item: 'mic', itemName: 'a microphone',
      headline: 'PIPPA SINGS IN SILENT LIBRARY!', sub: 'Librarians report "a whole key change" near Romance.',
      crime: 'Pippa Sparkle is doing a surprise concert. In the library.'
    },
    {
      id: 'gustavo', name: 'Chef Gustavo Truffle', job: 'TV chef',
      look: { hairStyle: 'short', hair: C.black, hat: 'chef', glasses: 'none', topStyle: 'chef', top: C.white, extra: 'neckerchief', extraColor: C.red, facial: 'moustache', facialColor: C.black, skin: '#f2c9a6', pants: '#1f1f24' },
      features: [F('Tall chef hat', { hat: 'chef' }), F('Curly black moustache', { facial: 'moustache', facialColor: C.black }),
        F('White chef jacket', { topStyle: 'chef', top: C.white }), F('Red neckerchief', { extra: 'neckerchief', extraColor: C.red })],
      item: 'spoon', itemName: 'a giant tasting spoon',
      headline: 'CHEF TAKES A BITE OF EVERY CAKE!', sub: 'Bake-off judges: "He said he was checking."',
      crime: 'Chef Gustavo has tasted every cake at the bake-off. Before the judges.'
    },
    {
      id: 'daisy', name: 'Duchess Daisy Featherstone', job: 'Reality TV duchess',
      look: { hairStyle: 'bun', hair: C.snow, hat: 'feather', hatColor: C.teal, glasses: 'cateye', topStyle: 'coat', top: C.lilac, extra: 'pearls', skin: '#f7d7c0', pants: '#3a2a4f', facial: 'none' },
      features: [F('Teal feather hat', { hat: 'feather', hatColor: C.teal }), F('Cat-eye glasses', { glasses: 'cateye' }),
        F('Lilac coat', { topStyle: 'coat', top: C.lilac }), F('Pearl necklace', { extra: 'pearls' })],
      item: 'poodle', itemName: 'a poodle with a dinosaur bone',
      headline: 'DUCHESS\'S POODLE EATS DINOSAUR!', sub: 'Museum missing one (1) T. rex toe.',
      crime: 'Duchess Daisy let her poodle off the lead. It found the dinosaur.'
    },
    {
      id: 'max', name: 'Max Velocity', job: 'Racing driver',
      look: { hairStyle: 'short', hair: '#b89a62', hat: 'backcap', hatColor: C.red, glasses: 'goggles', topStyle: 'jumpsuit', top: C.red, extra: 'checker', skin: '#f2c9a6', pants: C.red, facial: 'none' },
      features: [F('Red backwards cap', { hat: 'backcap', hatColor: C.red }), F('Racing goggles', { glasses: 'goggles' }),
        F('Red racing suit', { topStyle: 'jumpsuit', top: C.red }), F('Chequered scarf', { extra: 'checker' })],
      item: 'trolley', itemName: 'a shopping trolley',
      headline: 'MAX DOES 90 IN AISLE 9!', sub: 'Tins of beans "everywhere", says manager.',
      crime: 'Max Velocity is racing a shopping trolley round the supermarket.'
    },
    {
      id: 'nova', name: 'Professor Nova Starling', job: 'TV science whizz',
      look: { hairStyle: 'wild', hair: C.snow, hat: 'none', glasses: 'round', topStyle: 'labcoat', top: C.lab, extra: 'bowtie', extraColor: C.gold, skin: '#a06a42', pants: '#24506b', facial: 'none' },
      features: [F('Wild white hair', { hairStyle: 'wild', hair: C.snow, hat: 'none' }), F('Round glasses', { glasses: 'round' }),
        F('Lab coat', { topStyle: 'labcoat', top: C.lab }), F('Yellow bow tie', { extra: 'bowtie', extraColor: C.gold })],
      item: 'gizmo', itemName: 'an anti-gravity gizmo',
      headline: 'PROF\'S GIZMO FLOATS ICE CREAMS!', sub: 'Fair-goers left holding empty cones.',
      crime: 'Professor Nova tested her anti-gravity gizmo at the funfair.'
    },
    {
      id: 'barry', name: 'Big Barry Boulder', job: 'Wrestling champ',
      look: { hairStyle: 'mohawk', hair: C.orange, hat: 'none', glasses: 'none', topStyle: 'singlet', top: C.grape, extra: 'belt', facial: 'beard', facialColor: C.brown, skin: '#e0ac85', pants: C.grape },
      features: [F('Orange mohawk', { hairStyle: 'mohawk', hair: C.orange, hat: 'none' }), F('Brown beard', { facial: 'beard', facialColor: C.brown }),
        F('Purple vest', { topStyle: 'singlet', top: C.grape }), F('Gold champion belt', { extra: 'belt' })],
      item: 'tray', itemName: 'a café tray (his sledge)',
      headline: 'BARRY SLEDGES ON CAFÉ TRAYS!', sub: 'Ski café: "We are serving soup in hats."',
      crime: 'Big Barry borrowed every tray from the ski café. To sledge on.'
    },
    {
      id: 'luna', name: 'Luna Moonbeam', job: 'Stage magician',
      look: { hairStyle: 'long', hair: C.moon, hat: 'tophat', hatColor: C.night, glasses: 'none', topStyle: 'tux', top: C.black, extra: 'cape', extraColor: C.navy, skin: '#7a4b2c', pants: C.black, facial: 'none' },
      features: [F('Purple top hat', { hat: 'tophat', hatColor: C.night }), F('Long silver hair', { hairStyle: 'long', hair: C.moon }),
        F('Black tuxedo', { topStyle: 'tux', top: C.black }), F('Starry cape', { extra: 'cape', extraColor: C.navy })],
      item: 'wand', itemName: 'a magic wand',
      headline: 'MAGICIAN TURNS LUGGAGE INTO RABBITS!', sub: '"Gate 4 is now mostly bunnies," confirms airport.',
      crime: 'Luna Moonbeam did a trick at baggage claim. The suitcases are rabbits now.'
    }
  ];
  var CELEB_BY_ID = {};
  CELEBS.forEach(function (c) { CELEB_BY_ID[c.id] = c; });

  // Dermot from the first game hides in every scene for a bonus.
  var DERMOT = {
    look: { hairStyle: 'short', hair: C.ginger, hat: 'bucket', hatColor: C.teal, facial: 'beard', facialColor: C.ginger,
      glasses: 'round', topStyle: 'cardigan', top: C.mustard, top2: C.white, pants: '#6b4a2f', item: 'mug', skin: '#f2c9a6', extra: 'none' },
    features: [F('Teal bucket hat', { hat: 'bucket', hatColor: C.teal }), F('Ginger beard', { facial: 'beard', facialColor: C.ginger }),
      F('Mustard cardigan', { topStyle: 'cardigan', top: C.mustard }), F('Round specs', { glasses: 'round' })]
  };

  // ---------- props ----------
  // Anchored at their base (x, y). "flat" props lie on the ground under everyone.
  var PROP_SIZES = {
    pen: { w: 210, h: 80, flat: true }, tree: { w: 70, h: 120 }, kiosk: { w: 110, h: 90 }, sign: { w: 34, h: 60 },
    shelf: { w: 150, h: 110 }, table: { w: 100, h: 40 }, plant: { w: 30, h: 52 }, rug: { w: 170, h: 70, flat: true },
    tent: { w: 190, h: 110 }, caketable: { w: 110, h: 46 }, haybale: { w: 50, h: 30 },
    dino: { w: 260, h: 170 }, statue: { w: 40, h: 92 }, frame: { w: 70, h: 84 }, rope: { w: 120, h: 26 },
    aisle: { w: 220, h: 92 }, freezer: { w: 130, h: 50 }, tinpile: { w: 40, h: 36 }, checkout: { w: 120, h: 52 },
    carousel: { w: 200, h: 150 }, icevan: { w: 140, h: 82 }, balloons: { w: 40, h: 110 }, hook: { w: 120, h: 90 },
    pine: { w: 56, h: 100 }, snowman: { w: 30, h: 48 }, hut: { w: 140, h: 100 }, pole: { w: 16, h: 150 },
    belt: { w: 300, h: 70, flat: true }, bags: { w: 50, h: 34 }, bench: { w: 120, h: 34 },
    carpet: { w: 160, h: 400, flat: true }, plinth: { w: 50, h: 60 }, spot: { w: 30, h: 80 }
  };
  // The mischief: little things near the star (and a trail leading there).
  var CRITTERS = { penguin: 1, note: 1, cake: 1, paw: 1, tin: 1, cone: 1, track: 1, rabbit: 1, crumbs: 1 };

  var PERSON_BOX = { left: -9, right: 9, top: -50, bottom: 2 };

  // ---------- levels ----------
  var LEVELS = [
    { id: 'zoo', name: 'City Zoo', celebs: ['rex'], count: 150, decoys: 5, decoyFeatures: 2, top: 170,
      hats: { none: 6, cap: 3, sunhat: 2, beanie: 1 }, props: { pen: 3, tree: 8, kiosk: 2, sign: 5 },
      critters: { type: 'penguin', near: 6, trail: 6 } },
    { id: 'library', name: 'The Grand Library', celebs: ['pippa'], count: 190, decoys: 7, decoyFeatures: 2, top: 200,
      hats: { none: 9, beanie: 1, headband: 1 }, props: { shelf: 7, table: 5, plant: 5, rug: 2 },
      critters: { type: 'note', near: 7, trail: 5 } },
    { id: 'bakeoff', name: 'Village Bake-Off', celebs: ['gustavo'], count: 220, decoys: 9, decoyFeatures: 2, top: 150,
      hats: { none: 5, sunhat: 3, cap: 2, chef: 2 }, props: { tent: 3, caketable: 7, haybale: 6 },
      critters: { type: 'cake', near: 4, trail: 7 } },
    { id: 'museum', name: 'Museum of Old Things', celebs: ['daisy'], count: 250, decoys: 11, decoyFeatures: 3, top: 190,
      hats: { none: 7, cap: 1, feather: 1, beanie: 1 }, props: { dino: 2, statue: 6, frame: 6, rope: 4 },
      critters: { type: 'paw', near: 4, trail: 10 } },
    { id: 'shop', name: 'MegaMart', celebs: ['max'], count: 260, decoys: 12, decoyFeatures: 3, top: 160,
      hats: { none: 6, cap: 2, backcap: 2, beanie: 1 }, props: { aisle: 6, freezer: 3, tinpile: 5, checkout: 2 },
      critters: { type: 'tin', near: 7, trail: 7 } },
    { id: 'funfair', name: 'Summer Funfair', celebs: ['nova'], count: 300, decoys: 14, decoyFeatures: 3, top: 210,
      hats: { none: 5, cap: 2, sunhat: 2, headband: 1, bucket: 1 }, props: { carousel: 2, icevan: 2, balloons: 5, hook: 3 },
      critters: { type: 'cone', near: 7, trail: 5 } },
    { id: 'ski', name: 'Snowy Peaks', celebs: ['barry'], count: 320, decoys: 16, decoyFeatures: 3, top: 150,
      hats: { beanie: 8, none: 2, cap: 1, bucket: 1 }, props: { pine: 12, snowman: 6, hut: 2, pole: 3 },
      critters: { type: 'track', near: 3, trail: 12 } },
    { id: 'airport', name: 'Gate 4, Airport', celebs: ['luna'], count: 360, decoys: 18, decoyFeatures: 3, top: 170,
      hats: { none: 7, cap: 2, beanie: 1, sunhat: 1, tophat: 1 }, props: { belt: 2, bags: 10, bench: 5, plant: 3 },
      critters: { type: 'rabbit', near: 6, trail: 6 } },
    { id: 'gala', name: 'The Glitter Awards', finale: true, celebs: ['rex', 'pippa', 'gustavo', 'daisy', 'max', 'nova', 'barry', 'luna'],
      count: 320, decoys: 24, decoyFeatures: 2, top: 200,
      hats: { none: 6, tophat: 2, feather: 1, sunhat: 1 }, props: { carpet: 1, plinth: 6, spot: 4 },
      critters: null }
  ];
  LEVELS.forEach(function (lv) {
    lv.score = lv.finale ? { max: 3000, perSecond: 6, min: 300 } : { max: 1000, perSecond: 8, min: 100 };
    if (!lv.finale) {
      var c = CELEB_BY_ID[lv.celebs[0]];
      lv.blurb = c.crime;
    } else {
      lv.blurb = 'Every star from this season is at the awards. And they are all pinching trophies.';
    }
  });
  var PENALTY = { wrong: 5, hint: 15 };
  var DERMOT_BONUS = 150;

  function levelById(id) { for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i]; return null; }

  // ---------- scoring ----------
  function levelScore(level, seconds, penalty) {
    var s = level.score, t = Math.max(0, (seconds || 0) + (penalty || 0));
    return Math.max(s.min, Math.round(s.max - s.perSecond * t));
  }
  // Stars from the points (Dermot bonus not counted).
  function starsFor(level, points) {
    var f = points / level.score.max;
    return f >= 0.75 ? 3 : f >= 0.45 ? 2 : 1;
  }

  // ---------- features ----------
  function hasFeature(p, f) {
    for (var k in f.fields) if (p[k] !== f.fields[k]) return false;
    return true;
  }
  function matchCount(p, features) {
    var n = 0;
    features.forEach(function (f) { if (hasFeature(p, f)) n++; });
    return n;
  }
  function giveFeature(p, f) { for (var k in f.fields) p[k] = f.fields[k]; }
  // Break a feature by swapping one of its fields for a different value.
  function breakFeature(rng, p, f) {
    var keys = Object.keys(f.fields), k = pick(rng, keys);
    var opts = POOL[k].filter(function (v) { return v !== f.fields[k]; });
    p[k] = pick(rng, opts);
  }
  // Undo features until at most `max` of them are left.
  function stripTo(rng, p, features, max) {
    var order = shuffle(rng, features);
    for (var i = 0; i < order.length && matchCount(p, features) > max; i++) {
      var guard = 0;
      while (hasFeature(p, order[i]) && guard++ < 10) breakFeature(rng, p, order[i]);
    }
  }

  function randomPerson(rng, level) {
    var hair = pick(rng, POOL.hair);
    var p = {
      skin: pick(rng, SKINS),
      hair: hair,
      hairStyle: pick(rng, POOL.hairStyle),
      hat: rng() < 0.75 ? weighted(rng, level.hats) : pick(rng, POOL.hat),
      hatColor: pick(rng, POOL.hatColor),
      glasses: pick(rng, POOL.glasses),
      facial: rng() < 0.2 ? pick(rng, ['beard', 'moustache']) : 'none',
      facialColor: rng() < 0.7 ? hair : pick(rng, POOL.facialColor),
      topStyle: rng() < 0.6 ? pick(rng, ['plain', 'plain', 'twotone', 'cardigan']) : pick(rng, POOL.topStyle),
      top: pick(rng, POOL.top),
      top2: pick(rng, POOL.top),
      extra: rng() < 0.7 ? 'none' : pick(rng, POOL.extra),
      extraColor: pick(rng, POOL.extraColor),
      pants: pick(rng, PANTS),
      item: pick(rng, ITEMS),
      itemColor: pick(rng, POOL.hatColor),
      flip: rng() < 0.5
    };
    if (p.facial !== 'none' && POOL.facialColor.indexOf(p.facialColor) < 0) p.facialColor = pick(rng, POOL.facialColor);
    return p;
  }

  // Everyone in the crowd shares at most one feature with any star (and Dermot).
  function tameCrowd(rng, p, sets) {
    sets.forEach(function (feats) { stripTo(rng, p, feats, 1); });
    // A second pass: fixing one star can re-create a feature of another.
    sets.forEach(function (feats) { stripTo(rng, p, feats, 1); });
  }

  // A superfan dressed up as a star: exactly n features, never the evidence.
  function makeFan(rng, level, celeb, n, sets) {
    var p = randomPerson(rng, level);
    tameCrowd(rng, p, sets);
    var feats = shuffle(rng, celeb.features);
    feats.slice(0, n).forEach(function (f) { giveFeature(p, f); });
    feats.slice(n).forEach(function (f) { var g = 0; while (hasFeature(p, f) && g++ < 10) breakFeature(rng, p, f); });
    // Fans of one star must not look like Dermot either.
    stripTo(rng, p, DERMOT.features, 2);
    if (p.item === 'mug') p.item = 'none';
    p.fan = celeb.id;
    return p;
  }

  // ---------- placement ----------
  function rectsOverlap(a, b, pad) {
    pad = pad || 0;
    return a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.y0 < b.y1 + pad && a.y1 > b.y0 - pad;
  }
  function propRect(pr) {
    var s = PROP_SIZES[pr.type];
    return { x0: pr.x - s.w / 2, x1: pr.x + s.w / 2, y0: pr.y - s.h, y1: pr.y };
  }
  function personRect(p) {
    return { x0: p.x + PERSON_BOX.left, x1: p.x + PERSON_BOX.right, y0: p.y + PERSON_BOX.top, y1: p.y + PERSON_BOX.bottom };
  }

  function placeProps(rng, level, dims) {
    var props = [], y0 = level.top, y1 = dims.h - 12;
    var order = Object.keys(level.props).sort(function (a, b) {
      return PROP_SIZES[b].w * PROP_SIZES[b].h - PROP_SIZES[a].w * PROP_SIZES[a].h;
    });
    order.forEach(function (type) {
      var size = PROP_SIZES[type];
      for (var n = 0; n < level.props[type]; n++) {
        for (var tries = 0; tries < 200; tries++) {
          var pr = {
            type: type,
            x: size.w / 2 + 10 + rng() * (dims.w - size.w - 20),
            y: y0 + size.h * 0.6 + rng() * (y1 - y0 - size.h * 0.6),
            seed: Math.floor(rng() * 1e9)
          };
          if (type === 'carpet') { pr.x = dims.w / 2; pr.y = dims.h - 10; pr.top = y0 - 20; }
          if (type === 'spot') pr.x = rng() < 0.5 ? 30 + rng() * 120 : dims.w - 30 - rng() * 120;
          var r = propRect(pr);
          var clash = props.some(function (o) { return rectsOverlap(r, propRect(o), 14); });
          if (!clash || type === 'carpet') { props.push(pr); break; }
        }
      }
    });
    return props;
  }

  // Build a scene. `level` is a LEVELS entry (or a daily copy of one).
  // Same level + seed + dims gives the same scene.
  function generateScene(level, seed, dims) {
    dims = dims || DIMS.land;
    var rng = makeRng(seed);
    var y0 = level.top, y1 = dims.h - 12;
    var props = placeProps(rng, level, dims);
    var tall = props.filter(function (pr) { return !PROP_SIZES[pr.type].flat; });
    var celebs = level.celebs.map(function (id) { return CELEB_BY_ID[id]; });
    var sets = celebs.map(function (c) { return c.features; }).concat([DERMOT.features]);

    function blocked(x, y) {
      var r = personRect({ x: x, y: y });
      return tall.some(function (pr) { return rectsOverlap(r, propRect(pr), 2); });
    }
    function spot(margin) {
      margin = margin || 14;
      for (var tries = 0; tries < 500; tries++) {
        var x = margin + rng() * (dims.w - margin * 2);
        var y = y0 + 50 + rng() * (y1 - y0 - 50);
        if (!blocked(x, y)) return { x: x, y: y };
      }
      return null;
    }
    function apart(s, list, d) {
      return list.every(function (o) { return Math.hypot(o.x - s.x, o.y - s.y) > d; });
    }

    // The stars first, spread out, away from the edges.
    var targets = [];
    celebs.forEach(function (c) {
      var s = null;
      for (var t = 0; t < 400; t++) {
        var cand = spot(70);
        if (cand && cand.y > y0 + 80 && apart(cand, targets, level.finale ? 160 : 0)) { s = cand; break; }
      }
      if (!s) s = spot(70);
      var p = Object.assign({ item: 'none', top2: C.white, extraColor: '#3b6fd6', hatColor: '#1f1f24', facialColor: C.black }, clone(c.look));
      p.item = c.item; p.x = s.x; p.y = s.y; p.flip = rng() < 0.5; p.star = c.id;
      targets.push(p);
    });

    // Dermot sneaks in too.
    var dermot = null;
    for (var dt = 0; dt < 400 && !dermot; dt++) {
      var ds = spot(50);
      if (ds && apart(ds, targets, 120)) dermot = Object.assign(clone(DERMOT.look), { x: ds.x, y: ds.y, flip: rng() < 0.5, dermot: true });
    }

    var people = [];
    for (var i = 0; i < level.count; i++) {
      var s1 = spot();
      if (!s1) continue;
      var p1 = randomPerson(rng, level);
      tameCrowd(rng, p1, sets);
      p1.x = s1.x; p1.y = s1.y;
      people.push(p1);
    }
    for (var d = 0; d < level.decoys; d++) {
      var s2 = spot();
      if (!s2) continue;
      var fan = makeFan(rng, level, celebs[d % celebs.length], level.decoyFeatures, sets);
      fan.x = s2.x; fan.y = s2.y;
      people.push(fan);
    }

    // Nobody stands right in front of a star's (or Dermot's) head.
    var special = targets.concat(dermot ? [dermot] : []);
    people = people.filter(function (p) {
      return special.every(function (t) {
        var ahead = p.y > t.y && p.y - t.y < 34;
        var near = Math.abs(p.x - t.x) < 16 || (Math.abs(p.x - t.x) < 24 && Math.abs(p.y - t.y) < 6);
        return !(ahead && near) && !(Math.abs(p.y - t.y) < 4 && Math.abs(p.x - t.x) < 18);
      });
    });

    // The mischief: some right next to the star, a trail leading to them.
    var critters = [];
    if (level.critters) {
      var star = targets[0], cr = level.critters;
      for (var n = 0; n < cr.near; n++) {
        var a = rng() * Math.PI * 2, r = 36 + rng() * 110;
        critters.push({ type: cr.type, x: clampX(star.x + Math.cos(a) * r), y: clampY(star.y + Math.sin(a) * r * 0.6), ph: rng() * 6.28 });
      }
      var ang = rng() * Math.PI * 2, len = 260 + rng() * 260;
      for (var m = 1; m <= cr.trail; m++) {
        var f = (m + 1) / (cr.trail + 1), wob = Math.sin(m * 1.7) * 30;
        critters.push({ type: cr.type, x: clampX(star.x + Math.cos(ang) * len * f - Math.sin(ang) * wob),
          y: clampY(star.y + Math.sin(ang) * len * f * 0.7 + Math.cos(ang) * wob), ph: rng() * 6.28, trail: true, ang: ang });
      }
    }
    function clampX(x) { return Math.max(20, Math.min(dims.w - 20, x)); }
    function clampY(y) { return Math.max(y0 + 20, Math.min(y1, y)); }

    people = people.concat(targets);
    if (dermot) people.push(dermot);
    return { level: level, seed: seed, w: dims.w, h: dims.h, props: props, people: people, targets: targets, dermot: dermot, critters: critters };
  }

  // ---------- tapping ----------
  function hitBox(p) {
    var extra = p.item === 'trolley' ? 22 : p.item === 'poodle' ? 14 : 0;
    var x0 = p.x - 13, x1 = p.x + 13;
    if (extra) { if (p.flip) x0 -= extra; else x1 += extra; }
    return { x0: x0, x1: x1, y0: p.y - 56, y1: p.y + 5 };
  }
  function inBox(b, x, y) { return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; }
  // The first not-yet-found star under the tap, or null.
  function starAt(scene, x, y, found) {
    found = found || {};
    for (var i = 0; i < scene.targets.length; i++) {
      var t = scene.targets[i];
      if (!found[t.star] && inBox(hitBox(t), x, y)) return t;
    }
    return null;
  }
  function dermotAt(scene, x, y) { return !!scene.dermot && inBox(hitBox(scene.dermot), x, y); }
  // The front-most person under a tap (for the "Who, me?" bubbles).
  function personAt(scene, x, y) {
    var best = null;
    scene.people.forEach(function (p) {
      if (x >= p.x - 9 && x <= p.x + 9 && y >= p.y - 50 && y <= p.y + 2 && (!best || p.y > best.y)) best = p;
    });
    return best;
  }
  // A hint circle that contains the target but is not centred on it.
  function hintCircle(scene, target, rng) {
    rng = rng || Math.random;
    var r = 220, ang = rng() * Math.PI * 2, off = rng() * r * 0.6;
    var cx = Math.min(scene.w - r * 0.5, Math.max(r * 0.5, target.x + Math.cos(ang) * off));
    var cy = Math.min(scene.h - r * 0.5, Math.max(r * 0.5, target.y - 24 + Math.sin(ang) * off));
    return { x: cx, y: cy, r: r };
  }

  // ---------- daily ----------
  // One star per day, same for everyone, in a busier version of their scene.
  function dailyLevel(seed) {
    var rng = makeRng(seed ^ 0x5bd1e995);
    var base = LEVELS[Math.floor(rng() * 8)];
    var lv = clone(base);
    lv.daily = true;
    lv.count = Math.round(base.count * 1.2);
    lv.decoys = Math.round(base.decoys * 1.4) + 2;
    lv.decoyFeatures = 3;
    lv.score = { max: 1000, perSecond: 8, min: 100 };
    return lv;
  }

  // ---------- save + badges ----------
  var SAVE_KEY = 'findDermot2.v1';
  function freshSave() {
    return { v: 1, levels: {}, badges: {}, dermots: {}, caught: 0, dailyDone: 0 };
  }
  function unlockedCount(save) {
    var n = 1;
    for (var i = 0; i < LEVELS.length - 1; i++) { if (save.levels[LEVELS[i].id]) n = i + 2; else break; }
    return Math.min(n, LEVELS.length);
  }
  function totalBest(save) {
    var t = 0;
    for (var k in save.levels) t += save.levels[k].best || 0;
    return t;
  }

  var BADGES = [
    { id: 'first', icon: '📸', name: 'First Scoop', desc: 'Catch your first star' },
    { id: 'quick', icon: '⚡', name: 'Quick Shutter', desc: 'Catch a star in under 10 seconds' },
    { id: 'clean', icon: '🎯', name: 'Steady Hands', desc: 'Finish a scene with no wrong taps and no hints' },
    { id: 'dermot', icon: '🫖', name: 'Hello Dermot', desc: 'Spot Dermot hiding in a scene' },
    { id: 'dermot5', icon: '🧢', name: 'Dermot\'s Pal', desc: 'Spot Dermot in 5 different scenes' },
    { id: 'season', icon: '📰', name: 'Front Page', desc: 'Catch all 8 stars' },
    { id: 'gala', icon: '🏆', name: 'Gala Night', desc: 'Catch everyone at the Glitter Awards' },
    { id: 'gold', icon: '🌟', name: 'Gold Press Pass', desc: '3 stars on every scene' },
    { id: 'daily', icon: '📅', name: 'Daily Scoop', desc: 'Finish a daily star' },
    { id: 'streak3', icon: '🔥', name: 'On a Roll', desc: '3-day daily streak' },
    { id: 'streak7', icon: '💫', name: 'Front Page Week', desc: '7-day daily streak' }
  ];

  // Apply a finished scene to the save. Returns the list of new badge ids.
  // run: { levelId, daily, points, stars, seconds, wrong, hints, dermot, streak }
  function applyRun(save, run, today) {
    var before = clone(save.badges);
    save.caught += run.daily ? 1 : (levelById(run.levelId) || { celebs: [1] }).celebs.length;
    if (run.daily) save.dailyDone++;
    else {
      var cur = save.levels[run.levelId] || { best: 0, stars: 0 };
      cur.best = Math.max(cur.best, run.points);
      cur.stars = Math.max(cur.stars, run.stars);
      save.levels[run.levelId] = cur;
    }
    if (run.dermot) save.dermots[run.daily ? 'daily' : run.levelId] = true;

    function give(id) { if (!save.badges[id]) save.badges[id] = today || 'yes'; }
    give('first');
    if (run.fastest != null && run.fastest < 10) give('quick');
    if (!run.wrong && !run.hints) give('clean');
    if (run.dermot) give('dermot');
    if (Object.keys(save.dermots).length >= 5) give('dermot5');
    var caughtAll = LEVELS.slice(0, 8).every(function (l) { return save.levels[l.id]; });
    if (caughtAll) give('season');
    if (save.levels.gala) give('gala');
    if (LEVELS.every(function (l) { return save.levels[l.id] && save.levels[l.id].stars >= 3; })) give('gold');
    if (run.daily) give('daily');
    if (run.streak >= 3) give('streak3');
    if (run.streak >= 7) give('streak7');
    return BADGES.map(function (b) { return b.id; }).filter(function (id) { return save.badges[id] && !before[id]; });
  }

  function shareLine(levelName, celebName, seconds, stars, points) {
    return '📸 Find Dermot 2: I caught ' + celebName + ' at ' + levelName + ' in ' + seconds.toFixed(1) + ' s ' +
      '⭐'.repeat(stars) + ' · ' + points + ' points';
  }

  return {
    DIMS: DIMS, C: C, POOL: POOL, CELEBS: CELEBS, CELEB_BY_ID: CELEB_BY_ID, DERMOT: DERMOT, LEVELS: LEVELS,
    PROP_SIZES: PROP_SIZES, CRITTERS: CRITTERS, PERSON_BOX: PERSON_BOX, PENALTY: PENALTY, DERMOT_BONUS: DERMOT_BONUS,
    BADGES: BADGES, SAVE_KEY: SAVE_KEY,
    makeRng: makeRng, levelById: levelById, levelScore: levelScore, starsFor: starsFor,
    hasFeature: hasFeature, matchCount: matchCount, generateScene: generateScene,
    hitBox: hitBox, starAt: starAt, dermotAt: dermotAt, personAt: personAt, hintCircle: hintCircle,
    dailyLevel: dailyLevel, freshSave: freshSave, unlockedCount: unlockedCount, totalBest: totalBest,
    applyRun: applyRun, shareLine: shareLine, propRect: propRect, personRect: personRect, rectsOverlap: rectsOverlap
  };
});
