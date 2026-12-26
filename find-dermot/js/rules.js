/*
 * Find Dermot: game rules, scoring and scene generation.
 * No DOM access here, so Node can load this file for tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DermotRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var WORLD = { w: 1600, h: 1000 };

  // Points for a level: start at MAX and lose PER_SECOND every second.
  // Wrong clicks and hints add penalty seconds. Never drops below MIN.
  var SCORE = {
    max: 1000,
    perSecond: 8,
    min: 100,
    wrongClickPenalty: 5,
    hintPenalty: 15
  };

  function levelScore(seconds, penaltySeconds) {
    var t = Math.max(0, (seconds || 0) + (penaltySeconds || 0));
    return Math.max(SCORE.min, Math.round(SCORE.max - SCORE.perSecond * t));
  }

  // Everything won: the best points per place. old: a total for the first `first` places from before places were saved one by one.
  function totalOf(pts, old, first) {
    var a = 0, b = 0;
    LEVELS.forEach(function (l, i) { if (i < first) a += pts[l.id] || 0; else b += pts[l.id] || 0; });
    return Math.max(a, old || 0) + b;
  }

  // Small deterministic RNG (mulberry32) so scenes can be reproduced from a seed.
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

  var COLORS = {
    teal: '#17a3a0',
    ginger: '#d0662a',
    mustard: '#e3b22b'
  };

  // Dermot Clemenger's look: teal bucket hat, bushy ginger beard,
  // round specs, mustard cardigan over a white tee, and a mug of tea.
  var DERMOT_LOOK = {
    skin: '#f2c9a6',
    hair: COLORS.ginger,
    hat: 'bucket',
    hatColor: COLORS.teal,
    beard: true,
    beardColor: COLORS.ginger,
    glasses: 'round',
    topStyle: 'cardigan',
    top: COLORS.mustard,
    top2: '#fbfbf5',
    pants: '#6b4a2f',
    item: 'mug',
    flip: false
  };

  var SKINS = ['#f7d7c0', '#f2c9a6', '#e0ac85', '#c68b5f', '#a06a42', '#7a4b2c', '#5a3622'];
  var HAIRS = ['#2b1d14', '#4a3020', '#7b5434', '#b89a62', '#e6cf8f', '#1a1a1a', '#8a8a8a', '#e8e8e8', COLORS.ginger, '#a33b2a'];
  var TOPS = ['#3b6fd6', '#2e9e57', '#8a4fc6', '#e2702b', '#d94f8a', '#3cb4d8', '#5b5b66', '#1f2b44', '#f2f2f2', '#9ccf4a', '#b0413e', '#e8d9b0', '#6d3f20', COLORS.mustard, COLORS.teal];
  var PANTS = ['#2c3e66', '#1f1f24', '#6b4a2f', '#556b2f', '#8b8b8b', '#c9b48a', '#3a2a4f', '#24506b'];
  var HAT_COLORS = ['#c0392b', '#2c3e66', '#27ae60', '#8e44ad', '#f39c12', '#ecf0f1', '#1f1f24', '#e67e22', '#d35dab', '#6d4c33', COLORS.teal];
  var ITEMS = ['none', 'none', 'none', 'none', 'balloon', 'bag', 'mug', 'icecream', 'phone'];

  // The four tell-tale features. Dermot has all four.
  function dermotFeatures(p) {
    return {
      hat: p.hat === 'bucket' && p.hatColor === COLORS.teal,
      beard: !!p.beard && p.beardColor === COLORS.ginger,
      top: p.topStyle === 'cardigan' && p.top === COLORS.mustard,
      glasses: p.glasses === 'round'
    };
  }
  function featureCount(p) {
    var f = dermotFeatures(p), n = 0;
    for (var k in f) if (f[k]) n++;
    return n;
  }

  // The same four as they look in an old photograph, where every colour is gone.
  function shapeCount(p) { return (p.hat === 'bucket') + !!p.beard + (p.topStyle === 'cardigan') + (p.glasses === 'round'); }

  // Undo features (in random order) until the person has at most maxFeatures.
  function stripFeatures(rng, p, maxFeatures) {
    var fixes = {
      hat: function () { p.hat = pick(rng, ['cap', 'beanie', 'sunhat', 'none']); },
      beard: function () { p.beard = false; },
      top: function () { p.topStyle = 'plain'; },
      glasses: function () { p.glasses = rng() < 0.5 ? 'none' : 'shades'; }
    };
    var keys = ['hat', 'beard', 'top', 'glasses'].sort(function () { return rng() - 0.5; });
    for (var i = 0; i < keys.length && featureCount(p) > maxFeatures; i++) {
      if (dermotFeatures(p)[keys[i]]) fixes[keys[i]]();
    }
  }

  function randomPerson(rng, level) {
    var hat = weighted(rng, level.hats);
    var beard = rng() < 0.18;
    var hair = pick(rng, HAIRS);
    return {
      skin: pick(rng, level.skins || SKINS),
      hair: hair,
      hairStyle: pick(rng, ['short', 'short', 'long', 'bun', 'bald', 'curly']),
      hat: hat,
      hatColor: pick(rng, HAT_COLORS),
      beard: beard,
      beardColor: rng() < 0.7 ? hair : pick(rng, HAIRS),
      glasses: rng() < 0.15 ? 'round' : rng() < 0.2 ? 'shades' : 'none',
      topStyle: weighted(rng, level.tops),
      top: pick(rng, level.topColors || TOPS),
      top2: pick(rng, TOPS),
      pants: pick(rng, PANTS),
      item: pick(rng, ITEMS),
      itemColor: pick(rng, HAT_COLORS),
      flip: rng() < 0.5
    };
  }

  // A crowd that likes his clothes: each of his things turns up as often as level.dress says.
  function dressUp(rng, p, dress) {
    if (rng() < (dress.hat || 0)) { p.hat = 'bucket'; p.hatColor = COLORS.teal; }
    if (rng() < (dress.beard || 0)) { p.beard = true; p.beardColor = p.hair = COLORS.ginger; }
    if (rng() < (dress.top || 0)) { p.topStyle = 'cardigan'; p.top = COLORS.mustard; }
    if (rng() < (dress.glasses || 0)) p.glasses = 'round';
  }

  // Lookalikes share exactly `n` of Dermot's four features.
  function makeDecoy(rng, level, n) {
    var p = randomPerson(rng, level);
    var keys = ['hat', 'beard', 'top', 'glasses'].sort(function () { return rng() - 0.5; });
    var give = keys.slice(0, n);
    give.forEach(function (k) {
      if (k === 'hat') { p.hat = 'bucket'; p.hatColor = COLORS.teal; }
      if (k === 'beard') { p.beard = true; p.beardColor = COLORS.ginger; p.hair = COLORS.ginger; }
      if (k === 'top') { p.topStyle = 'cardigan'; p.top = COLORS.mustard; }
      if (k === 'glasses') { p.glasses = 'round'; }
    });
    keys.slice(n).forEach(function (k) {
      var f = dermotFeatures(p);
      if (level.photo) {      // no colours to go by: the thing that is wrong has the wrong shape
        if (k === 'hat') p.hat = pick(rng, ['cap', 'beanie', 'sunhat', 'none']);
        if (k === 'beard') p.beard = false;
        if (k === 'top') p.topStyle = pick(rng, ['plain', 'twotone']);
        if (k === 'glasses') p.glasses = rng() < 0.5 ? 'none' : 'shades';
        return;
      }
      if (!f[k]) return;
      if (k === 'hat') p.hatColor = '#c0392b';
      if (k === 'beard') p.beard = false;
      if (k === 'top') p.top = '#3b6fd6';
      if (k === 'glasses') p.glasses = 'none';
    });
    p.decoy = true;
    return p;
  }

  // Sizes of props in world units. Props are anchored at their base (x, y).
  // "flat" props lie on the ground and are drawn under everyone.
  var PROP_SIZES = {
    umbrella: { w: 70, h: 78 },
    towel: { w: 46, h: 24, flat: true },
    sandcastle: { w: 40, h: 30 },
    palm: { w: 70, h: 130 },
    stall: { w: 130, h: 96 },
    crates: { w: 40, h: 30 },
    fountain: { w: 150, h: 70 },
    lamp: { w: 16, h: 90 },
    pine: { w: 56, h: 100 },
    snowman: { w: 30, h: 48 },
    rink: { w: 380, h: 170, flat: true },
    cocoa: { w: 90, h: 80 },
    speaker: { w: 56, h: 120 },
    tower: { w: 40, h: 160 },
    foodtruck: { w: 140, h: 80 },
    oak: { w: 90, h: 120 },
    bench: { w: 60, h: 26 },
    blanket: { w: 56, h: 30, flat: true },
    pond: { w: 260, h: 110, flat: true },
    pillar: { w: 28, h: 140 },
    board: { w: 110, h: 120 },
    kiosk: { w: 70, h: 80 },
    enclosure: { w: 210, h: 90 },
    bollard: { w: 16, h: 18 },
    nets: { w: 50, h: 26 },
    puddle: { w: 70, h: 22, flat: true },
    phonebox: { w: 30, h: 80 },
    carousel: { w: 190, h: 150 },
    balloons: { w: 40, h: 110 },
    pool: { w: 470, h: 200, flat: true },
    lounger: { w: 60, h: 26, flat: true },
    slide: { w: 120, h: 150 },
    checkin: { w: 170, h: 74 },
    luggage: { w: 46, h: 34 },
    seats: { w: 110, h: 34 },
    sign: { w: 90, h: 120 },
    skis: { w: 26, h: 52 },
    cabin: { w: 130, h: 104 },
    flag: { w: 22, h: 50 },
    dino: { w: 300, h: 150 },
    statue: { w: 44, h: 110 },
    vase: { w: 30, h: 56 },
    tractor: { w: 130, h: 92 },
    hay: { w: 54, h: 38 },
    pumpkins: { w: 48, h: 26 },
    scarecrow: { w: 50, h: 84 },
    tent: { w: 120, h: 110 },
    barrels: { w: 52, h: 40 },
    banner: { w: 26, h: 110 },
    shields: { w: 80, h: 50 },
    funnel: { w: 90, h: 130 },
    lifeboat: { w: 110, h: 44 },
    ring: { w: 26, h: 40 },
    rack: { w: 110, h: 60 },
    till: { w: 90, h: 50 },
    mannequin: { w: 26, h: 62 },
    crater: { w: 130, h: 50, flat: true },
    rocket: { w: 80, h: 180 },
    rover: { w: 96, h: 56 },
    dome: { w: 170, h: 96 },
    teapot: { w: 130, h: 104 },
    teatable: { w: 80, h: 50 },
    poster: { w: 70, h: 100 },
    tank: { w: 170, h: 100 },
    jelly: { w: 60, h: 130 },
    coral: { w: 60, h: 44 },
    foam: { w: 64, h: 52 },
    arch: { w: 220, h: 140 },
    drinks: { w: 110, h: 50 },
    shelf: { w: 150, h: 110 },
    desk: { w: 100, h: 50 },
    globe: { w: 38, h: 58 },
    greenhouse: { w: 140, h: 92 },
    cabbages: { w: 90, h: 34, flat: true },
    shed: { w: 80, h: 90 },
    barrow: { w: 58, h: 36 },
    booth: { w: 140, h: 74 },
    bar: { w: 150, h: 60 },
    chair: { w: 46, h: 62 },
    pole: { w: 20, h: 92 },
    podium: { w: 132, h: 62 },
    camel: { w: 96, h: 84 },
    cactus: { w: 42, h: 80 },
    oldcar: { w: 130, h: 76 },
    bicycle: { w: 66, h: 44 },
    camera: { w: 42, h: 72 },
    fern: { w: 84, h: 54 },
    jungletree: { w: 96, h: 150 },
    totem: { w: 46, h: 112 },
    pod: { w: 110, h: 92 },
    panel: { w: 150, h: 70 },
    planter: { w: 34, h: 82 },
    house: { w: 62, h: 52 },
    treetop: { w: 30, h: 38 },
    hotair: { w: 110, h: 150 },
    crystal: { w: 52, h: 60 },
    rock: { w: 40, h: 72 },
    minecart: { w: 72, h: 48 },
    chart: { w: 62, h: 112 },
    specs: { w: 120, h: 64 },
    sofa: { w: 104, h: 44 },
    taxi: { w: 110, h: 48 },
    lights: { w: 22, h: 100 },
    igloo: { w: 112, h: 66 },
    sled: { w: 84, h: 40 },
    penguins: { w: 54, h: 34 },
    hatstand: { w: 46, h: 92 },
    bighat: { w: 150, h: 92 },
    hatboxes: { w: 52, h: 48 },
    longtable: { w: 184, h: 52 },
    cake: { w: 52, h: 62 },
    familytree: { w: 100, h: 124 },
    conveyor: { w: 220, h: 62 },
    robotarm: { w: 84, h: 122 },
    boiler: { w: 64, h: 104 }
  };

  var TURN_AT = 24;      // people who float are turned round a point this far above their feet
  // Person sprite footprint relative to their feet (x, y).
  var PERSON_BOX = { left: -9, right: 9, top: -48, bottom: 2 };

  var LEVELS = [
    {
      id: 'beach', icon: '🏖️',
      name: 'Sunny Beach',
      blurb: 'Dermot is on holiday. Somewhere between the umbrellas he is sipping tea in the sun.',
      count: 150,
      decoys: 5,
      decoyFeatures: 2,
      walk: { y0: 230, y1: 985 },
      hats: { none: 5, sunhat: 3, cap: 3, bucket: 1, headband: 1 },
      tops: { plain: 7, twotone: 3, cardigan: 1 },
      props: { umbrella: 12, towel: 22, sandcastle: 6, palm: 4 }
    },
    {
      id: 'market', icon: '🧺',
      name: 'Market Day',
      blurb: 'Saturday market in the old square. Dermot is hunting for the perfect teabag.',
      count: 230,
      decoys: 9,
      decoyFeatures: 2,
      walk: { y0: 120, y1: 985 },
      hats: { none: 6, cap: 3, beanie: 2, bucket: 1, sunhat: 1, headband: 1 },
      tops: { plain: 6, twotone: 3, cardigan: 2 },
      props: { stall: 9, crates: 10, fountain: 1, lamp: 6 }
    },
    {
      id: 'snow', icon: '⛄',
      name: 'Winter Fair',
      blurb: 'Hats everywhere. Dermot refuses to swap his bucket hat for a beanie.',
      count: 300,
      decoys: 14,
      decoyFeatures: 3,
      walk: { y0: 110, y1: 985 },
      hats: { beanie: 8, none: 2, cap: 1, bucket: 2, headband: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { pine: 14, snowman: 6, rink: 1, cocoa: 3 }
    },
    {
      id: 'festival', icon: '🎸',
      name: 'Festival Night',
      blurb: 'The headline act is on. Dermot is somewhere in the crowd with a very full mug.',
      count: 400,
      decoys: 20,
      decoyFeatures: 3,
      walk: { y0: 270, y1: 985 },
      hats: { none: 6, cap: 3, beanie: 2, bucket: 2, sunhat: 1, headband: 2 },
      tops: { plain: 5, twotone: 4, cardigan: 3 },
      props: { speaker: 4, tower: 3, foodtruck: 3 }
    },
    {
      id: 'park', icon: '🌳',
      name: 'Picnic in the Park',
      blurb: 'Sunday in the park. Dermot brought a flask, a blanket and absolutely no sandwiches.',
      count: 430,
      decoys: 22,
      decoyFeatures: 3,
      walk: { y0: 150, y1: 985 },
      hats: { none: 6, sunhat: 3, cap: 3, bucket: 2, headband: 1 },
      tops: { plain: 6, twotone: 3, cardigan: 3 },
      props: { pond: 1, oak: 9, bench: 8, blanket: 14 }
    },
    {
      id: 'station', icon: '🚉',
      name: 'Rush Hour Station',
      blurb: 'The 8:15 is late again. Dermot is calmly waiting with a cup of tea while everyone rushes past.',
      count: 460,
      decoys: 24,
      decoyFeatures: 3,
      walk: { y0: 200, y1: 985 },
      hats: { none: 8, cap: 2, beanie: 2, bucket: 2, headband: 1 },
      tops: { plain: 6, twotone: 3, cardigan: 3 },
      props: { pillar: 8, board: 2, bench: 6, kiosk: 2 }
    },
    {
      id: 'zoo', icon: '🐧',
      name: 'Day at the Zoo',
      blurb: 'Dermot wants to see the penguins. Everyone else wants to see the penguins too.',
      count: 480,
      decoys: 26,
      decoyFeatures: 3,
      walk: { y0: 130, y1: 985 },
      hats: { none: 5, sunhat: 3, cap: 4, bucket: 2, headband: 1 },
      tops: { plain: 6, twotone: 3, cardigan: 3 },
      props: { enclosure: 4, oak: 5, kiosk: 2, balloons: 3 }
    },
    {
      id: 'harbour', icon: '⚓',
      name: 'Harbour Walk',
      blurb: 'Fish and chips by the water. Dermot only came for the tea stand at the end of the pier.',
      count: 500,
      decoys: 28,
      decoyFeatures: 3,
      walk: { y0: 250, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 3, bucket: 3, sunhat: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { nets: 8, bollard: 14, crates: 6, lamp: 6 }
    },
    {
      id: 'rain', icon: '☔',
      name: 'Rainy High Street',
      blurb: 'Bucket hats are suddenly very popular. Dermot was wearing his long before it rained.',
      count: 540,
      decoys: 32,
      decoyFeatures: 3,
      walk: { y0: 140, y1: 985 },
      hats: { bucket: 6, none: 3, beanie: 3, cap: 2 },
      tops: { plain: 5, twotone: 3, cardigan: 4 },
      props: { puddle: 18, phonebox: 4, lamp: 8 }
    },
    {
      id: 'carnival', icon: '🎠',
      name: 'Grand Carnival',
      blurb: 'The biggest crowd of the year. Find Dermot one last time, somewhere near the carousel.',
      count: 600,
      decoys: 38,
      decoyFeatures: 3,
      walk: { y0: 190, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 2, bucket: 3, sunhat: 2, headband: 2 },
      tops: { plain: 5, twotone: 4, cardigan: 4 },
      props: { carousel: 1, balloons: 5, foodtruck: 2, stall: 3 }
    },
    // 26 Dec 2026: twelve more places. rows: people sit in seats; dark: you search with a torch;
    // skins: other skin colours; dress: how often the crowd wears one of his things; crowdFeatures: how many of them at most.
    {
      id: 'pool', icon: '🏊',
      name: 'Splash Pool',
      blurb: 'Everybody in! Dermot does not take his hat off to swim. Or put down his tea.',
      count: 440,
      decoys: 30,
      decoyFeatures: 3,
      walk: { y0: 150, y1: 985 },
      hats: { none: 6, cap: 2, sunhat: 3, bucket: 3, headband: 2 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { pool: 3, lounger: 12, umbrella: 5, slide: 1, palm: 3 }
    },
    {
      id: 'stadium', icon: '🏟️',
      name: 'Cup Final',
      blurb: 'Ninety minutes, extra time and penalties. Dermot is only here for the half-time tea.',
      count: 560,
      decoys: 34,
      decoyFeatures: 3,
      walk: { y0: 330, y1: 985 },
      hats: { none: 5, cap: 5, beanie: 3, bucket: 3 },
      tops: { plain: 4, twotone: 6, cardigan: 3 },
      props: {},
      rows: { x: 27, y: 46, aisles: [300, 800, 1300] }
    },
    {
      id: 'dark', icon: '🔦',
      name: 'Power Cut',
      blurb: 'All the lights went out at the night market. Good thing you brought a torch.',
      count: 260,
      decoys: 16,
      decoyFeatures: 3,
      walk: { y0: 130, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 1, bucket: 3, sunhat: 2, headband: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { stall: 6, lamp: 9, crates: 8 },
      dark: true
    },
    {
      id: 'airport', icon: '✈️',
      name: 'Gate 22',
      blurb: 'The flight is delayed. Dermot has made himself comfortable, but where?',
      count: 500,
      decoys: 36,
      decoyFeatures: 3,
      walk: { y0: 250, y1: 985 },
      hats: { none: 6, cap: 4, beanie: 2, bucket: 3, sunhat: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { checkin: 3, luggage: 16, seats: 9, sign: 3 }
    },
    {
      id: 'ski', icon: '⛷️',
      name: 'Ski Slope',
      blurb: 'Fresh snow, fast skis and one man walking slowly downhill with a full mug.',
      count: 480,
      decoys: 38,
      decoyFeatures: 3,
      walk: { y0: 170, y1: 985 },
      hats: { beanie: 8, none: 2, bucket: 4, headband: 3 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { pine: 16, skis: 14, cabin: 2, flag: 10 }
    },
    {
      id: 'museum', icon: '🦕',
      name: 'Museum Monday',
      blurb: 'Free entry today! Dermot says the dinosaur reminds him of an old friend.',
      count: 500,
      decoys: 40,
      decoyFeatures: 3,
      walk: { y0: 210, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 1, bucket: 3, sunhat: 2, headband: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { dino: 2, statue: 6, vase: 9, bench: 5 }
    },
    {
      id: 'farm', icon: '🎃',
      name: 'Harvest Festival',
      blurb: 'Pumpkins, hay and a very big tractor. Dermot is comparing scarecrows.',
      count: 520,
      decoys: 42,
      decoyFeatures: 3,
      walk: { y0: 160, y1: 985 },
      hats: { none: 4, sunhat: 6, cap: 3, bucket: 4 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { tractor: 2, hay: 12, pumpkins: 14, scarecrow: 5 }
    },
    {
      id: 'castle', icon: '🏰',
      name: 'Castle Fair',
      blurb: 'A thousand years ago, everybody drank ale. Dermot asked if they had any tea.',
      count: 540,
      decoys: 46,
      decoyFeatures: 3,
      walk: { y0: 230, y1: 985 },
      hats: { none: 5, cap: 1, beanie: 3, bucket: 4, headband: 4 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { tent: 6, barrels: 9, banner: 8, shields: 5 }
    },
    {
      id: 'ferry', icon: '⛴️',
      name: 'Ferry to the Islands',
      blurb: 'Two hours on deck, with waves on both sides. The tea is staying in the mug. So far.',
      count: 520,
      decoys: 48,
      decoyFeatures: 3,
      walk: { y0: 210, y1: 850 },
      hats: { none: 5, cap: 3, beanie: 4, bucket: 4, sunhat: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { funnel: 2, lifeboat: 5, bench: 9, ring: 8 }
    },
    {
      id: 'sale', icon: '🧥',
      name: 'The Cardigan Sale',
      blurb: 'Mustard cardigans, half price, today only. This will not make it easier.',
      count: 540,
      decoys: 54,
      decoyFeatures: 3,
      walk: { y0: 200, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 1, bucket: 3, sunhat: 2, headband: 1 },
      tops: { cardigan: 7, plain: 2, twotone: 1 },
      props: { rack: 10, till: 3, mannequin: 7 },
      dress: { top: 0.45 }
    },
    {
      id: 'moon', icon: '🌙',
      name: 'Moon Base',
      blurb: 'The kettle takes for ever up here. The locals are friendly, and rather green.',
      count: 560,
      decoys: 58,
      decoyFeatures: 3,
      walk: { y0: 160, y1: 985 },
      hats: { none: 5, cap: 2, beanie: 2, bucket: 4, headband: 3 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { crater: 9, rocket: 2, rover: 3, dome: 3 },
      skins: ['#8fd46a', '#6fc48a', '#a8e07a', '#7ab8e0', '#b39ae6', '#f2c9a6', '#5fae7a']
    },
    {
      id: 'fanclub', icon: '🫖',
      name: 'The Dermot Fan Club',
      blurb: 'They love him so much that they all came dressed as him. Only one is the real one.',
      count: 520,
      decoys: 95,
      decoyFeatures: 3,
      walk: { y0: 190, y1: 985 },
      hats: { bucket: 6, none: 3, cap: 1, beanie: 1 },
      tops: { cardigan: 5, plain: 3, twotone: 2 },
      props: { teapot: 3, teatable: 9, poster: 4, balloons: 5 },
      dress: { hat: 0.35, beard: 0.3, top: 0.3, glasses: 0.3 },
      crowdFeatures: 2
    },
    // Later on 26 Dec 2026: twenty more, harder and with new twists (art in places2.js). waist: up to the waist in balls;
    // move: everybody walks, this fast, and props stand above y = back; fog, snow, lights (spotlights that wander, night: how
    // dark it is between them, lit: what is always lit); photo: no colours; float: people hang every way up; size: small people; torch: a smaller
    // torch; copies: robots with all four of his things but no tea.
    {
      id: 'aquarium', icon: '🐠', name: 'The Aquarium',
      blurb: 'Sharks, jellyfish and a very slow turtle. Dermot is waving at a fish that looks like his uncle.',
      decoyFeatures: 3, count: 500, decoys: 60, walk: { y0: 230, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 4, beanie: 2, bucket: 4, sunhat: 1 },
      props: { tank: 5, jelly: 5, coral: 12, bench: 5 }
    },
    {
      id: 'ballpit', icon: '🔴', name: 'The Ball Pit',
      blurb: 'Grown-ups welcome! Everybody is in up to the waist. The tea stays above the balls.',
      decoyFeatures: 3, count: 540, decoys: 62, walk: { y0: 170, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 6, cap: 4, headband: 3, bucket: 4 },
      props: { slide: 3, foam: 10 }, waist: true
    },
    {
      id: 'marathon', icon: '🏃', name: 'City Marathon',
      blurb: 'The whole crowd is moving, and so is Dermot. He says he is not running, only late for tea.',
      decoyFeatures: 3, count: 420, decoys: 56, walk: { y0: 190, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 5, headband: 5, bucket: 4 },
      props: { arch: 2, drinks: 4, banner: 4 }, back: 330, move: 30
    },
    {
      id: 'library', icon: '📚', name: 'The Quiet Library',
      blurb: 'Shhh! Forty thousand books and one man who slurps.',
      decoyFeatures: 3, count: 520, decoys: 66, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 7, beanie: 3, cap: 2, bucket: 4 },
      props: { shelf: 11, desk: 7, globe: 6 }, dress: { glasses: 0.35 }
    },
    {
      id: 'fog', icon: '🌫️', name: 'Foggy Allotment',
      blurb: 'The fog rolls in and out between the cabbages. Wait for a gap, or look faster.',
      decoyFeatures: 3, count: 480, decoys: 62, walk: { y0: 170, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 4, cap: 3, beanie: 3, bucket: 5, sunhat: 2 },
      props: { greenhouse: 3, shed: 4, barrow: 8, cabbages: 12 }, fog: 14
    },
    {
      id: 'disco', icon: '🪩', name: 'Disco Night',
      blurb: 'Only the spotlights show who is on the floor. Dermot is doing the teapot.',
      decoyFeatures: 3, count: 460, decoys: 60, walk: { y0: 210, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 3, headband: 4, bucket: 4 },
      props: { booth: 1, bar: 3, speaker: 6 }, lights: 8, night: 0.9, lit: [[660, 100, 150], [800, 100, 150], [940, 100, 150]]
    },
    {
      id: 'beards', icon: '🧔', name: 'Beard of the Year',
      blurb: 'Every ginger beard in the country is here today. Dermot came third in 2009.',
      decoyFeatures: 3, count: 540, decoys: 74, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 6, cap: 3, beanie: 2, bucket: 4 },
      props: { chair: 10, pole: 9, podium: 2, shields: 3 }, dress: { beard: 0.6 }
    },
    {
      id: 'desert', icon: '🐫', name: 'Desert Caravan',
      blurb: 'Forty degrees in the shade, and there is no shade. Dermot ordered his tea extra hot.',
      decoyFeatures: 3, count: 580, decoys: 78, walk: { y0: 220, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { sunhat: 5, bucket: 6, none: 2, cap: 3, headband: 3 },
      props: { camel: 9, cactus: 12, tent: 4 }
    },
    {
      id: 'photo', icon: '📷', name: 'The Old Photograph',
      blurb: "Found in grandpa's attic, and all the colours are gone. Look at the shapes: hat, beard, specs, cardigan.",
      decoyFeatures: 3, count: 440, decoys: 58, walk: { y0: 190, y1: 985 }, hats: { none: 4, cap: 4, beanie: 2, bucket: 5, sunhat: 3 },
      tops: { plain: 5, twotone: 3, cardigan: 5 },
      props: { oldcar: 4, bicycle: 7, camera: 5, lamp: 7 }, photo: true
    },
    {
      id: 'jungle', icon: '🦜', name: 'Jungle Trail',
      blurb: 'The guide says stay together. Nobody stayed together.',
      decoyFeatures: 3, count: 560, decoys: 82, walk: { y0: 180, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { sunhat: 4, bucket: 7, none: 2, cap: 3, headband: 2 },
      props: { jungletree: 9, totem: 4, fern: 20 }, topColors: ['#3f7a3a', '#6d8f3a', '#8a7a3a', '#c9a13a', '#e3b22b', '#a05a2c', '#4f6b52']
    },
    {
      id: 'orbit', icon: '🛰️', name: 'Zero Gravity',
      blurb: 'No up, no down. The tea floats too, but Dermot has a firm grip on the mug.',
      decoyFeatures: 3, count: 420, decoys: 70, walk: { y0: 170, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 4, cap: 4, beanie: 3, bucket: 5, headband: 2 },
      props: { pod: 5, panel: 5, planter: 7 }, float: true
    },
    {
      id: 'balloon', icon: '🎈', name: 'From the Balloon',
      blurb: 'You are high above the village fair, and everybody is tiny. Zoom in!',
      decoyFeatures: 3, count: 900, decoys: 90, walk: { y0: 150, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 3, sunhat: 3, bucket: 4 },
      props: { hotair: 3, house: 16, treetop: 34 }, size: 0.62
    },
    {
      id: 'cave', icon: '🦇', name: 'Crystal Cave',
      blurb: 'It is dark down here, and this torch is smaller than the last one.',
      decoyFeatures: 3, count: 380, decoys: 56, walk: { y0: 150, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 4, cap: 5, beanie: 2, bucket: 5 },
      props: { crystal: 14, rock: 14, minecart: 5, lamp: 4 }, dark: true, torch: 0.8
    },
    {
      id: 'optician', icon: '👓', name: "Opticians' Ball",
      blurb: 'Everybody here wears round specs. They can all see him. Can you?',
      decoyFeatures: 3, count: 580, decoys: 92, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 3, beanie: 2, bucket: 5 },
      props: { chart: 8, specs: 5, sofa: 7 }, dress: { glasses: 0.8, beard: 0.25 }, crowdFeatures: 2
    },
    {
      id: 'crossing', icon: '🚦', name: 'Rush Hour Crossing',
      blurb: 'Green light! Everybody walks, in every direction, at the same time.',
      decoyFeatures: 3, count: 480, decoys: 78, walk: { y0: 190, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 4, beanie: 3, bucket: 5, headband: 1 },
      props: { taxi: 5, lights: 6, kiosk: 3 }, back: 320, move: 52
    },
    {
      id: 'pole', icon: '❄️', name: 'Storm at the Pole',
      blurb: 'The snow blows sideways. Dermot has asked the penguins for directions.',
      decoyFeatures: 3, count: 540, decoys: 84, walk: { y0: 190, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { beanie: 6, bucket: 6, none: 1, headband: 2 },
      props: { igloo: 5, sled: 7, penguins: 14, flag: 9 }, snow: true, fog: 9, topColors: ['#ffffff', '#e8f1f8', '#cfe0ee', '#f2f2f2', '#e3b22b', '#d8cfa8', '#9fb8cc']
    },
    {
      id: 'hats', icon: '🎩', name: 'Teal Hat Day',
      blurb: 'A free teal bucket hat for every visitor. Dermot already had one.',
      decoyFeatures: 3, count: 600, decoys: 100, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { bucket: 6, none: 3, cap: 1 },
      props: { hatstand: 12, bighat: 3, hatboxes: 12 }, dress: { hat: 0.75, top: 0.2 }, crowdFeatures: 2
    },
    {
      id: 'opera', icon: '🎭', name: 'Night at the Opera',
      blurb: 'The lights go down, the lady sings, and somewhere in the stalls somebody is stirring his tea.',
      decoyFeatures: 3, count: 520, decoys: 86, walk: { y0: 330, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 2, bucket: 5, beanie: 1, headband: 1 },
      props: {}, rows: { x: 27, y: 46, aisles: [420, 1180] }, lights: 5, night: 0.9, lit: [[640, 140, 190], [800, 140, 200], [960, 140, 190]]
    },
    {
      id: 'family', icon: '🎂', name: 'The Clemengers',
      blurb: 'Cousins, uncles and a grandpa, all with the family looks. Only one of them is Dermot.',
      decoyFeatures: 3, count: 600, decoys: 125, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { bucket: 6, none: 3, cap: 2, beanie: 1 },
      props: { longtable: 5, cake: 5, familytree: 3, balloons: 6 }, dress: { hat: 0.45, beard: 0.55, top: 0.4, glasses: 0.45 }, crowdFeatures: 2
    },
    {
      id: 'factory', icon: '🤖', name: 'The Dermot Factory',
      blurb: "Forty robots, exactly like him: hat, beard, specs, cardigan. But robots don't drink tea!",
      decoyFeatures: 3, count: 460, decoys: 90, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 4, cap: 4, beanie: 2, bucket: 5 },
      props: { conveyor: 4, robotarm: 5, boiler: 5, crates: 7 }, copies: 40
    }
  ];

  function rectsOverlap(a, b, pad) {
    pad = pad || 0;
    return a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.y0 < b.y1 + pad && a.y1 > b.y0 - pad;
  }
  function propRect(pr) {
    var s = PROP_SIZES[pr.type];
    return { x0: pr.x - s.w / 2, x1: pr.x + s.w / 2, y0: pr.y - s.h, y1: pr.y };
  }
  function personRect(p) {
    var k = p.size || 1;
    return { x0: p.x + PERSON_BOX.left * k, x1: p.x + PERSON_BOX.right * k, y0: p.y + PERSON_BOX.top * k, y1: p.y + PERSON_BOX.bottom * k };
  }

  function placeProps(rng, level) {
    var props = [];
    var order = Object.keys(level.props).sort(function (a, b) {
      return PROP_SIZES[b].w * PROP_SIZES[b].h - PROP_SIZES[a].w * PROP_SIZES[a].h;
    });
    order.forEach(function (type) {
      var size = PROP_SIZES[type];
      for (var n = 0; n < level.props[type]; n++) {
        for (var tries = 0; tries < 200; tries++) {
          var pr = {
            type: type,
            x: size.w / 2 + 10 + rng() * (WORLD.w - size.w - 20),
            y: level.walk.y0 + size.h * 0.7 + rng() * (level.walk.y1 - level.walk.y0 - size.h * 0.7),
            seed: Math.floor(rng() * 1e9)
          };
          if (type === 'speaker' || type === 'tower') {
            // Keep sound gear towards the sides / back of the crowd.
            pr.x = rng() < 0.5 ? 40 + rng() * 260 : WORLD.w - 40 - rng() * 260;
          }
          if (level.back) pr.y = Math.max(level.walk.y0 + 20, size.h) + rng() * (level.back - Math.max(level.walk.y0 + 20, size.h));
          pr.y = Math.min(pr.y, level.walk.y1);
          var r = propRect(pr);
          var clash = props.some(function (o) { return rectsOverlap(r, propRect(o), 12); });
          if (!clash) { props.push(pr); break; }
        }
      }
    });
    return props;
  }

  // Build a full scene for a level. Same seed, same scene.
  function generateScene(levelIndex, seed) {
    var level = LEVELS[levelIndex];
    var rng = makeRng(seed);
    var props = placeProps(rng, level);
    var size = level.size || 1;
    var tall = props.filter(function (pr) { return !PROP_SIZES[pr.type].flat; });

    function blocked(x, y) {
      var r = personRect({ x: x, y: y, size: size });
      return tall.some(function (pr) { return rectsOverlap(r, propRect(pr), 2); });
    }
    // Seats in rows: every seat is used once.
    var seats = [];
    if (level.rows) {
      for (var sy = level.walk.y0 + 50; sy <= level.walk.y1; sy += level.rows.y) for (var sx = 22; sx < WORLD.w - 16; sx += level.rows.x) {
        if (!level.rows.aisles.some(function (a) { return Math.abs(sx - a) < 24; })) seats.push({ x: sx, y: sy });
      }
    }
    function spot() {
      if (level.rows) return seats.length ? seats.splice(Math.floor(rng() * seats.length), 1)[0] : null;
      for (var tries = 0; tries < 400; tries++) {
        var x = 14 + rng() * (WORLD.w - 28);
        var y = level.walk.y0 + 48 + rng() * (level.walk.y1 - level.walk.y0 - 48);
        if (!blocked(x, y)) return { x: x, y: y };
      }
      return null;
    }

    var people = [];
    for (var i = 0; i < level.count; i++) {
      var s = spot();
      if (!s) continue;
      var p = randomPerson(rng, level);
      if (level.dress) dressUp(rng, p, level.dress);
      stripFeatures(rng, p, level.crowdFeatures || 1);
      if (level.photo && shapeCount(p) > 2) { p.beard = false; p.glasses = 'none'; }
      p.x = s.x; p.y = s.y;
      people.push(p);
    }
    for (var d = 0; d < level.decoys; d++) {
      var ds = spot();
      if (!ds) continue;
      var dp = makeDecoy(rng, level, level.decoyFeatures);
      dp.x = ds.x; dp.y = ds.y;
      people.push(dp);
    }

    for (var m = 0; m < (level.copies || 0); m++) {
      var ms = spot();
      if (ms) people.push(Object.assign({}, DERMOT_LOOK, { x: ms.x, y: ms.y, flip: rng() < 0.5, item: 'none', copy: true }));
    }

    // Place Dermot away from the very edges so he is always reachable.
    var dermot = null;
    if (level.rows) {
      var free = seats.filter(function (s) { return s.x > 60 && s.x < WORLD.w - 60 && s.y > level.walk.y0 + 80; }), seat = free[Math.floor(rng() * free.length)];
      dermot = Object.assign({}, DERMOT_LOOK, { x: seat.x, y: seat.y, flip: rng() < 0.5, isDermot: true });
    }
    for (var t = 0; t < 1000 && !dermot; t++) {
      var dx = 60 + rng() * (WORLD.w - 120);
      var top = level.back || level.walk.y0;      // where everybody walks, no prop may ever hide him
      var dy = top + 80 + rng() * (level.walk.y1 - top - 100);
      if (!blocked(dx, dy)) dermot = Object.assign({}, DERMOT_LOOK, { x: dx, y: dy, flip: rng() < 0.5, isDermot: true });
    }

    // Nobody stands directly in front of Dermot's head; his body can be partly hidden.
    people = people.filter(function (p) {
      if (level.float) return !(p.y > dermot.y && Math.hypot(p.x - dermot.x, p.y - dermot.y) < 34);
      var ahead = p.y > dermot.y && p.y - dermot.y < 32 * size;
      return !(ahead && Math.abs(p.x - dermot.x) < (level.copies ? 24 : 15) * size);      // among the robots his mug must show
    });
    people.push(dermot);
    people.forEach(function (p) {
      if (level.size) p.size = size;
      if (level.waist) p.balls = 1 + Math.floor(rng() * 99);
      if (level.float) p.turn = rng() * Math.PI * 2;
      if (level.move) { p.x0 = p.x; p.speed = level.move * (0.6 + rng() * 0.8) * (rng() < 0.5 ? -1 : 1); }
    });
    // Whoever stands in a pool is in the water up to the waist.
    props.forEach(function (pr) {
      if (pr.type !== 'pool') return;
      var r = propRect(pr);
      people.forEach(function (p) { if (Math.pow((p.x - pr.x) / 215, 2) < 1 && p.y > r.y0 + 26 && p.y < r.y1 - 2) p.swim = true; });
    });

    return { level: level, levelIndex: levelIndex, seed: seed, props: props, people: people, dermot: dermot };
  }

  // Where everybody has walked to after t seconds: from side to side, turning round at the edge of the map.
  var EDGE = 30;
  function stroll(scene, t) {
    if (!scene.level.move) return;
    var span = WORLD.w - 2 * EDGE;
    scene.people.forEach(function (p) {
      var from = Math.max(0, Math.min(span, p.x0 - EDGE)), u = ((from + p.speed * t) % (2 * span) + 2 * span) % (2 * span), back = u > span;
      p.x = EDGE + (back ? 2 * span - u : u);
      p.flip = back ? p.speed > 0 : p.speed < 0;
    });
  }

  // Click target around Dermot (hat to feet), a little generous.
  function dermotHitBox(d) {
    var k = d.size || 1, extra = d.speed ? 4 : d.size ? 5 : 0;
    return { x0: d.x - 13 * k - extra, x1: d.x + 13 * k + extra, y0: d.y - 52 * k - extra, y1: d.y + 4 * k + extra };
  }
  function hitTest(scene, wx, wy) {
    var d = scene.dermot, b = dermotHitBox(d);
    if (d.turn) {       // he hangs at an angle: turn the tap back round his middle
      var x = wx - d.x, y = wy - d.y + TURN_AT, c = Math.cos(-d.turn), s = Math.sin(-d.turn);
      wx = d.x + x * c - y * s; wy = d.y - TURN_AT + x * s + y * c;
    }
    return wx >= b.x0 && wx <= b.x1 && wy >= b.y0 && wy <= b.y1;
  }

  // A hint circle that contains Dermot but is not centred on him.
  function hintCircle(scene, rng) {
    rng = rng || Math.random;
    var r = 230;
    var ang = rng() * Math.PI * 2, off = rng() * r * (scene.level.move ? 0.3 : 0.6);      // where people walk he may not leave it at once
    var cx = Math.min(WORLD.w - r * 0.5, Math.max(r * 0.5, scene.dermot.x + Math.cos(ang) * off));
    var cy = Math.min(WORLD.h - r * 0.5, Math.max(r * 0.5, scene.dermot.y - 24 + Math.sin(ang) * off));
    return { x: cx, y: cy, r: r };
  }

  return {
    WORLD: WORLD,
    SCORE: SCORE,
    LEVELS: LEVELS,
    COLORS: COLORS,
    DERMOT_LOOK: DERMOT_LOOK,
    PROP_SIZES: PROP_SIZES,
    PERSON_BOX: PERSON_BOX,
    TURN_AT: TURN_AT,
    shapeCount: shapeCount,
    stroll: stroll,
    levelScore: levelScore,
    totalOf: totalOf,
    makeRng: makeRng,
    featureCount: featureCount,
    dermotFeatures: dermotFeatures,
    generateScene: generateScene,
    hitTest: hitTest,
    dermotHitBox: dermotHitBox,
    hintCircle: hintCircle,
    propRect: propRect,
    personRect: personRect,
    rectsOverlap: rectsOverlap
  };
});
