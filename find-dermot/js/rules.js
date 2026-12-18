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
      skin: pick(rng, SKINS),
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
    balloons: { w: 40, h: 110 }
  };

  // Person sprite footprint relative to their feet (x, y).
  var PERSON_BOX = { left: -9, right: 9, top: -48, bottom: 2 };

  var LEVELS = [
    {
      id: 'beach',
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
      id: 'market',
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
      id: 'snow',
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
      id: 'festival',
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
      id: 'park',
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
      id: 'station',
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
      id: 'zoo',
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
      id: 'harbour',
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
      id: 'rain',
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
      id: 'carnival',
      name: 'Grand Carnival',
      blurb: 'The biggest crowd of the year. Find Dermot one last time, somewhere near the carousel.',
      count: 600,
      decoys: 38,
      decoyFeatures: 3,
      walk: { y0: 190, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 2, bucket: 3, sunhat: 2, headband: 2 },
      tops: { plain: 5, twotone: 4, cardigan: 4 },
      props: { carousel: 1, balloons: 5, foodtruck: 2, stall: 3 }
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
    return { x0: p.x + PERSON_BOX.left, x1: p.x + PERSON_BOX.right, y0: p.y + PERSON_BOX.top, y1: p.y + PERSON_BOX.bottom };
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
    var tall = props.filter(function (pr) { return !PROP_SIZES[pr.type].flat; });

    function blocked(x, y) {
      var r = personRect({ x: x, y: y });
      return tall.some(function (pr) { return rectsOverlap(r, propRect(pr), 2); });
    }
    function spot() {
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
      stripFeatures(rng, p, 1);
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

    // Place Dermot away from the very edges so he is always reachable.
    var dermot = null;
    for (var t = 0; t < 1000 && !dermot; t++) {
      var dx = 60 + rng() * (WORLD.w - 120);
      var dy = level.walk.y0 + 80 + rng() * (level.walk.y1 - level.walk.y0 - 100);
      if (!blocked(dx, dy)) dermot = Object.assign({}, DERMOT_LOOK, { x: dx, y: dy, flip: rng() < 0.5, isDermot: true });
    }

    // Nobody stands directly in front of Dermot's head; his body can be partly hidden.
    people = people.filter(function (p) {
      var ahead = p.y > dermot.y && p.y - dermot.y < 32;
      return !(ahead && Math.abs(p.x - dermot.x) < 15);
    });
    people.push(dermot);

    return { level: level, levelIndex: levelIndex, seed: seed, props: props, people: people, dermot: dermot };
  }

  // Click target around Dermot (hat to feet), a little generous.
  function dermotHitBox(d) {
    return { x0: d.x - 13, x1: d.x + 13, y0: d.y - 52, y1: d.y + 4 };
  }
  function hitTest(scene, wx, wy) {
    var b = dermotHitBox(scene.dermot);
    return wx >= b.x0 && wx <= b.x1 && wy >= b.y0 && wy <= b.y1;
  }

  // A hint circle that contains Dermot but is not centred on him.
  function hintCircle(scene, rng) {
    rng = rng || Math.random;
    var r = 230;
    var ang = rng() * Math.PI * 2, off = rng() * r * 0.6;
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
    levelScore: levelScore,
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
