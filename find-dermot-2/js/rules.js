/*
 * Find Dermot: Hide & Seek Party. Rules, looks, scenes and scoring.
 * One player dresses Dermot up and hides him; everyone else hunts for him
 * on their own phone. No DOM here, so Node can test it.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PartyRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // One size for every screen, so the host and all phones see the same scene.
  var DIMS = { w: 1300, h: 1200 };
  var LIMIT = 90;            // seconds to find him
  var WRONG_PENALTY = 5;     // seconds added per wrong tap
  var MAX_PLAYERS = 8;

  // ---------- helpers ----------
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

  // ---------- the wardrobe ----------
  // What the hider can choose. [value, label] pairs; colours are plain values.
  var WARDROBE = {
    hat: [['none', 'No hat'], ['cap', 'Cap'], ['backcap', 'Cap backwards'], ['beanie', 'Beanie'], ['bucket', 'Bucket hat'],
      ['sunhat', 'Sun hat'], ['tophat', 'Top hat'], ['chef', 'Chef hat'], ['feather', 'Feather hat'], ['headband', 'Headband']],
    hairStyle: [['short', 'Short'], ['long', 'Long'], ['bun', 'Bun'], ['curly', 'Curly'], ['bald', 'Bald'], ['quiff', 'Quiff'],
      ['big', 'Big'], ['wild', 'Wild'], ['mohawk', 'Mohawk']],
    facial: [['none', 'Clean'], ['beard', 'Beard'], ['moustache', 'Moustache']],
    glasses: [['none', 'None'], ['round', 'Round specs'], ['shades', 'Shades'], ['star', 'Star specs'], ['goggles', 'Goggles'], ['cateye', 'Cat-eye']],
    topStyle: [['plain', 'T-shirt'], ['twotone', 'Stripe'], ['cardigan', 'Cardigan'], ['jacket', 'Jacket'], ['coat', 'Long coat'],
      ['sequin', 'Sparkly'], ['jumpsuit', 'Overall'], ['labcoat', 'Lab coat'], ['singlet', 'Vest'], ['tux', 'Tuxedo'], ['chef', 'Chef']],
    extra: [['none', 'Nothing'], ['scarf', 'Scarf'], ['bowtie', 'Bow tie'], ['neckerchief', 'Hanky'], ['boa', 'Boa'], ['pearls', 'Pearls'],
      ['checker', 'Racing scarf'], ['dogtags', 'Chain'], ['belt', 'Big belt'], ['cape', 'Cape']],
    item: [['none', 'Empty hands'], ['mug', 'Mug'], ['balloon', 'Balloon'], ['bag', 'Bag'], ['icecream', 'Ice cream'], ['phone', 'Phone'],
      ['fishbucket', 'Fish bucket'], ['spoon', 'Big spoon'], ['wand', 'Wand'], ['mic', 'Microphone'], ['tray', 'Tray'], ['poodle', 'Poodle'], ['trolley', 'Trolley']]
  };
  var PALETTE = {
    hatColor: ['#c0392b', '#2c3e66', '#27ae60', '#8e44ad', '#f39c12', '#ecf0f1', '#1f1f24', '#e67e22', '#d35dab', '#6d4c33', '#17a3a0', '#3a2470'],
    hair: ['#2b1d14', '#4a3020', '#7b5434', '#b89a62', '#e6cf8f', '#1a1a1a', '#8a8a8a', '#eeeeee', '#d0662a', '#a33b2a', '#9b4dca', '#f08a24'],
    top: ['#3b6fd6', '#2e9e57', '#8a4fc6', '#e2702b', '#d94f8a', '#3cb4d8', '#5b5b66', '#1f2b44', '#f2f2f2', '#9ccf4a',
      '#e8d9b0', '#6d3f20', '#b0302a', '#c9ced6', '#e3b22b', '#1a1a1a'],
    pants: ['#2c3e66', '#1f1f24', '#6b4a2f', '#556b2f', '#8b8b8b', '#c9b48a', '#3a2a4f', '#24506b', '#b0302a'],
    extraColor: ['#3b6fd6', '#2e9e57', '#ff6fb5', '#d63a2f', '#f2c12e', '#1f2b5c', '#e2702b', '#5b5b66'],
    skin: ['#f7d7c0', '#f2c9a6', '#e0ac85', '#c68b5f', '#a06a42', '#7a4b2c', '#5a3622']
  };
  var CROWD_ITEMS = ['none', 'none', 'none', 'none', 'none', 'balloon', 'bag', 'icecream', 'phone', 'mug'];

  // Classic Dermot from the first game: the hider starts from this.
  var CLASSIC = {
    skin: '#f2c9a6', hairStyle: 'short', hair: '#d0662a', hat: 'bucket', hatColor: '#17a3a0', facial: 'beard', facialColor: '#d0662a',
    glasses: 'round', topStyle: 'cardigan', top: '#e3b22b', top2: '#fbfbf5', pants: '#6b4a2f', extra: 'none', extraColor: '#3b6fd6', item: 'mug', itemColor: '#b23a2e'
  };
  var LOOK_KEYS = ['hat', 'hairStyle', 'facial', 'glasses', 'topStyle', 'extra', 'item'];
  var COLOR_KEYS = ['hatColor', 'hair', 'top', 'pants', 'extraColor', 'skin'];

  function values(list) { return list.map(function (o) { return o[0]; }); }
  // Make a received look safe: only known values, everything filled in.
  function cleanLook(l) {
    l = l || {};
    var out = {};
    LOOK_KEYS.forEach(function (k) { out[k] = values(WARDROBE[k]).indexOf(l[k]) >= 0 ? l[k] : CLASSIC[k]; });
    COLOR_KEYS.forEach(function (k) { out[k] = PALETTE[k].indexOf(l[k]) >= 0 ? l[k] : CLASSIC[k]; });
    out.facialColor = out.hair;
    out.top2 = '#fbfbf5';
    out.itemColor = '#b23a2e';
    return out;
  }
  function randomLook(rng) {
    var l = {};
    LOOK_KEYS.forEach(function (k) { l[k] = pick(rng, WARDROBE[k])[0]; });
    COLOR_KEYS.forEach(function (k) { l[k] = pick(rng, PALETTE[k]); });
    return cleanLook(l);
  }

  // The things you can tell people apart by. A crowd member must differ
  // from the hidden Dermot in at least two of these, so there is always
  // exactly one right answer, even if the hider picks a very plain look.
  var ATTRS = {
    hat: function (p) { return p.hat === 'none' ? 'none' : p.hat + p.hatColor; },
    hair: function (p) { return p.hairStyle + p.hair; },
    face: function (p) { return p.facial === 'none' ? 'none' : p.facial + p.facialColor; },
    glasses: function (p) { return p.glasses; },
    top: function (p) { return p.topStyle + p.top; },
    extra: function (p) { return p.extra === 'none' ? 'none' : p.extra + p.extraColor; },
    pants: function (p) { return p.topStyle === 'jumpsuit' ? 'suit' : p.pants; },
    item: function (p) { return p.item; },
    skin: function (p) { return p.skin; }
  };
  var ATTR_KEYS = Object.keys(ATTRS);
  var MIN_DIFF = 2;
  function sameCount(a, b) {
    var n = 0;
    ATTR_KEYS.forEach(function (k) { if (ATTRS[k](a) === ATTRS[k](b)) n++; });
    return n;
  }
  function reroll(rng, p, key) {
    if (key === 'hat') { p.hat = pick(rng, values(WARDROBE.hat)); p.hatColor = pick(rng, PALETTE.hatColor); }
    else if (key === 'hair') { p.hairStyle = pick(rng, values(WARDROBE.hairStyle)); p.hair = pick(rng, PALETTE.hair); }
    else if (key === 'face') { p.facial = pick(rng, ['none', 'none', 'beard', 'moustache']); p.facialColor = pick(rng, PALETTE.hair); }
    else if (key === 'glasses') p.glasses = pick(rng, values(WARDROBE.glasses));
    else if (key === 'top') { p.topStyle = pick(rng, values(WARDROBE.topStyle)); p.top = pick(rng, PALETTE.top); }
    else if (key === 'extra') { p.extra = pick(rng, values(WARDROBE.extra)); p.extraColor = pick(rng, PALETTE.extraColor); }
    else if (key === 'pants') { if (p.topStyle === 'jumpsuit') p.topStyle = 'plain'; p.pants = pick(rng, PALETTE.pants); }
    else if (key === 'item') p.item = pick(rng, CROWD_ITEMS);
    else if (key === 'skin') p.skin = pick(rng, PALETTE.skin);
  }
  // Change matching things until the person differs in at least MIN_DIFF ways.
  function makeDifferent(rng, p, look) {
    var guard = 0;
    while (sameCount(p, look) > ATTR_KEYS.length - MIN_DIFF && guard++ < 60) {
      var same = ATTR_KEYS.filter(function (k) { return ATTRS[k](p) === ATTRS[k](look); });
      reroll(rng, p, pick(rng, same));
    }
  }

  // ---------- places ----------
  var PROP_SIZES = {
    pen: { w: 210, h: 80, flat: true }, tree: { w: 70, h: 120 }, kiosk: { w: 110, h: 90 }, sign: { w: 34, h: 60 },
    shelf: { w: 150, h: 110 }, table: { w: 100, h: 40 }, plant: { w: 30, h: 52 }, rug: { w: 170, h: 70, flat: true },
    tent: { w: 190, h: 110 }, caketable: { w: 110, h: 46 }, haybale: { w: 50, h: 30 },
    dino: { w: 260, h: 170 }, statue: { w: 40, h: 92 }, frame: { w: 70, h: 84 }, rope: { w: 120, h: 26 },
    aisle: { w: 220, h: 92 }, freezer: { w: 130, h: 50 }, tinpile: { w: 40, h: 36 }, checkout: { w: 120, h: 52 },
    carousel: { w: 200, h: 150 }, icevan: { w: 140, h: 82 }, balloons: { w: 40, h: 110 }, hook: { w: 120, h: 90 },
    pine: { w: 56, h: 100 }, snowman: { w: 30, h: 48 }, hut: { w: 140, h: 100 }, pole: { w: 16, h: 150 },
    belt: { w: 300, h: 70, flat: true }, bags: { w: 50, h: 34 }, bench: { w: 120, h: 34 }
  };
  var PERSON_BOX = { left: -9, right: 9, top: -50, bottom: 2 };

  var PLACES = [
    { id: 'zoo', name: 'City Zoo', icon: '🐧', top: 170, count: 210, hats: { none: 6, cap: 3, sunhat: 2, beanie: 1 }, props: { pen: 3, tree: 7, kiosk: 2, sign: 4 } },
    { id: 'library', name: 'Library', icon: '📚', top: 200, count: 220, hats: { none: 9, beanie: 1, headband: 1 }, props: { shelf: 6, table: 4, plant: 4, rug: 2 } },
    { id: 'bakeoff', name: 'Bake-Off', icon: '🎂', top: 150, count: 230, hats: { none: 5, sunhat: 3, cap: 2, chef: 2 }, props: { tent: 3, caketable: 6, haybale: 5 } },
    { id: 'museum', name: 'Museum', icon: '🦖', top: 190, count: 230, hats: { none: 7, cap: 1, feather: 1, beanie: 1 }, props: { dino: 2, statue: 5, frame: 5, rope: 3 } },
    { id: 'shop', name: 'Supermarket', icon: '🛒', top: 160, count: 240, hats: { none: 6, cap: 2, backcap: 2, beanie: 1 }, props: { aisle: 5, freezer: 2, tinpile: 4, checkout: 2 } },
    { id: 'funfair', name: 'Funfair', icon: '🎡', top: 210, count: 250, hats: { none: 5, cap: 2, sunhat: 2, headband: 1, bucket: 1 }, props: { carousel: 2, icevan: 2, balloons: 4, hook: 2 } },
    { id: 'ski', name: 'Ski Slope', icon: '⛷️', top: 150, count: 250, hats: { beanie: 8, none: 2, cap: 1, bucket: 1 }, props: { pine: 10, snowman: 5, hut: 2, pole: 2 } },
    { id: 'airport', name: 'Airport', icon: '✈️', top: 170, count: 260, hats: { none: 7, cap: 2, beanie: 1, sunhat: 1, tophat: 1 }, props: { belt: 2, bags: 8, bench: 4, plant: 3 } }
  ];
  function placeById(id) { for (var i = 0; i < PLACES.length; i++) if (PLACES[i].id === id) return PLACES[i]; return PLACES[0]; }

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

  function placeProps(rng, place) {
    var props = [], y0 = place.top, y1 = DIMS.h - 12;
    var order = Object.keys(place.props).sort(function (a, b) {
      return PROP_SIZES[b].w * PROP_SIZES[b].h - PROP_SIZES[a].w * PROP_SIZES[a].h;
    });
    order.forEach(function (type) {
      var size = PROP_SIZES[type];
      for (var n = 0; n < place.props[type]; n++) {
        for (var tries = 0; tries < 200; tries++) {
          var pr = { type: type, x: size.w / 2 + 10 + rng() * (DIMS.w - size.w - 20),
            y: y0 + size.h * 0.6 + rng() * (y1 - y0 - size.h * 0.6), seed: Math.floor(rng() * 1e9) };
          var r = propRect(pr);
          if (!props.some(function (o) { return rectsOverlap(r, propRect(o), 14); })) { props.push(pr); break; }
        }
      }
    });
    return props;
  }

  function randomPerson(rng, place) {
    var hair = pick(rng, PALETTE.hair);
    return {
      skin: pick(rng, PALETTE.skin), hair: hair, hairStyle: pick(rng, values(WARDROBE.hairStyle)),
      hat: rng() < 0.75 ? weighted(rng, place.hats) : pick(rng, values(WARDROBE.hat)), hatColor: pick(rng, PALETTE.hatColor),
      glasses: rng() < 0.55 ? 'none' : pick(rng, values(WARDROBE.glasses)),
      facial: rng() < 0.2 ? pick(rng, ['beard', 'moustache']) : 'none', facialColor: rng() < 0.7 ? hair : pick(rng, PALETTE.hair),
      topStyle: rng() < 0.6 ? pick(rng, ['plain', 'plain', 'twotone', 'cardigan']) : pick(rng, values(WARDROBE.topStyle)),
      top: pick(rng, PALETTE.top), top2: pick(rng, PALETTE.top),
      extra: rng() < 0.7 ? 'none' : pick(rng, values(WARDROBE.extra)), extraColor: pick(rng, PALETTE.extraColor),
      pants: pick(rng, PALETTE.pants), item: pick(rng, CROWD_ITEMS), itemColor: pick(rng, PALETTE.hatColor),
      flip: rng() < 0.5
    };
  }

  // Is this a spot where Dermot can stand (inside the scene, not inside a stall)?
  function spotOk(scene, x, y) {
    if (x < 16 || x > DIMS.w - 16 || y < scene.place.top + 50 || y > DIMS.h - 10) return false;
    var r = personRect({ x: x, y: y });
    return !scene.props.some(function (pr) { return !PROP_SIZES[pr.type].flat && rectsOverlap(r, propRect(pr), 2); });
  }
  // Nearest good spot to (x, y), or null.
  function nearestSpot(scene, x, y) {
    if (spotOk(scene, x, y)) return { x: x, y: y };
    for (var r = 6; r < 200; r += 6) {
      for (var a = 0; a < 16; a++) {
        var nx = x + Math.cos(a * Math.PI / 8) * r, ny = y + Math.sin(a * Math.PI / 8) * r;
        if (spotOk(scene, nx, ny)) return { x: nx, y: ny };
      }
    }
    return null;
  }

  function randomSpot(rng, scene) {
    for (var tries = 0; tries < 300; tries++) {
      var x = 14 + rng() * (DIMS.w - 28), y = scene.place.top + 50 + rng() * (DIMS.h - 62 - scene.place.top);
      if (spotOk(scene, x, y)) return { x: x, y: y };
    }
    return null;
  }
  // Someone in Dermot's clothes with only two or three things changed.
  function lookalike(rng, look) {
    var p = Object.assign({}, look), left = ATTR_KEYS.slice(), n = 2 + Math.floor(rng() * 2);
    while (n-- > 0) reroll(rng, p, left.splice(Math.floor(rng() * left.length), 1)[0]);
    makeDifferent(rng, p, look);
    return p;
  }

  // ---------- playing alone ----------
  // One round in each of the 8 places, in a new order every time, with more and more lookalikes.
  var SOLO_DOUBLES = [0, 1, 2, 4, 6, 8, 10, 12];
  function soloRounds(seed) {
    var rng = makeRng(seed), left = PLACES.slice();
    return SOLO_DOUBLES.map(function (doubles) {
      var place = left.splice(Math.floor(rng() * left.length), 1)[0];
      var r = { place: place.id, seed: Math.floor(rng() * 2147483647), look: randomLook(rng), doubles: doubles };
      var pos = randomSpot(rng, generateScene(r.place, r.seed, r.look, null));
      r.pos = { x: pos.x, y: pos.y, flip: rng() < 0.5 };
      return r;
    });
  }

  // The crowd for a place. Same place + seed + look gives the same crowd on
  // every device. With pos given, Dermot stands there and nobody covers his head.
  // doubles (playing alone): that many people who wear almost the same as he does.
  function generateScene(placeId, seed, look, pos, doubles) {
    var place = placeById(placeId);
    look = cleanLook(look);
    var rng = makeRng(seed);
    var props = placeProps(rng, place);
    var scene = { place: place, seed: seed, w: DIMS.w, h: DIMS.h, props: props, people: [], dermot: null, critters: [] };
    var y0 = place.top, y1 = DIMS.h - 12;
    for (var i = 0; i < place.count; i++) {
      var s = null;
      for (var tries = 0; tries < 300 && !s; tries++) {
        var x = 14 + rng() * (DIMS.w - 28), y = y0 + 50 + rng() * (y1 - y0 - 50);
        if (spotOk(scene, x, y)) s = { x: x, y: y };
      }
      if (!s) continue;
      var p = randomPerson(rng, place);
      makeDifferent(rng, p, look);
      p.x = s.x; p.y = s.y;
      scene.people.push(p);
    }
    for (var n = 0; n < (doubles || 0); n++) {
      var at = randomSpot(rng, scene);
      if (at) scene.people.push(Object.assign(lookalike(rng, look), at, { flip: rng() < 0.5 }));
    }
    if (pos) {
      var d = Object.assign({}, look, { x: pos.x, y: pos.y, flip: !!pos.flip, dermot: true });
      scene.people = scene.people.filter(function (q) {
        var ahead = q.y > d.y && q.y - d.y < 34 && Math.abs(q.x - d.x) < 16;
        var level = Math.abs(q.y - d.y) < 4 && Math.abs(q.x - d.x) < 18;
        return !ahead && !level;
      });
      scene.people.push(d);
      scene.dermot = d;
    }
    return scene;
  }

  function hitBox(p) {
    var extra = p.item === 'trolley' ? 22 : p.item === 'poodle' ? 14 : 0;
    var x0 = p.x - 13, x1 = p.x + 13;
    if (extra) { if (p.flip) x0 -= extra; else x1 += extra; }
    return { x0: x0, x1: x1, y0: p.y - 58, y1: p.y + 5 };
  }
  function isHit(scene, x, y) {
    var b = hitBox(scene.dermot);
    return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
  }
  function personAt(scene, x, y) {
    var best = null;
    scene.people.forEach(function (p) {
      if (x >= p.x - 9 && x <= p.x + 9 && y >= p.y - 50 && y <= p.y + 2 && (!best || p.y > best.y)) best = p;
    });
    return best;
  }

  // ---------- scoring ----------
  // Finders: 1000 for an instant find, 10 less per second (wrong taps add
  // seconds), at least 100. Not found: 0.
  function seekPoints(seconds) {
    if (seconds == null || seconds > LIMIT) return 0;
    return Math.max(100, Math.round(1000 - 10 * seconds));
  }
  // Hider: up to 500 per finder, more the longer they took; 500 for each
  // one who never found him.
  function hidePoints(times) {
    var t = 0;
    times.forEach(function (s) { t += s == null || s > LIMIT ? 500 : Math.round(500 * Math.min(1, s / LIMIT)); });
    return t;
  }
  // Points for one round. found: { pid: seconds or null }.
  function scoreRound(hiderPid, seekerPids, found) {
    var out = { hider: hiderPid, seek: {}, hide: 0 };
    var times = seekerPids.map(function (pid) {
      var s = found[pid];
      out.seek[pid] = seekPoints(s);
      return s;
    });
    out.hide = hidePoints(times);
    return out;
  }

  // Turn order: everyone hides `laps` times, in a shuffled order.
  function turnOrder(pids, laps, seed) {
    var rng = makeRng(seed), order = [];
    for (var l = 0; l < laps; l++) {
      var lap = pids.slice();
      for (var i = lap.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = lap[i]; lap[i] = lap[j]; lap[j] = t; }
      if (order.length && lap[0] === order[order.length - 1] && lap.length > 1) { var s = lap[0]; lap[0] = lap[1]; lap[1] = s; }
      order = order.concat(lap);
    }
    return order;
  }

  // Final standings with awards. players: [{ pid, name, hide, seek }]
  function standings(players) {
    var list = players.map(function (p) { return Object.assign({}, p, { total: (p.hide || 0) + (p.seek || 0) }); });
    list.sort(function (a, b) { return b.total - a.total || b.seek - a.seek; });
    function top(key) {
      var best = null;
      list.forEach(function (p) { if (p[key] > 0 && (!best || p[key] > best[key])) best = p; });
      return best ? best.pid : null;
    }
    return { list: list, bestHider: top('hide'), bestSeeker: top('seek') };
  }

  // Room codes: 4 letters, no look-alike letters.
  var CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  function roomCode(rng) {
    rng = rng || Math.random;
    var c = '';
    for (var i = 0; i < 4; i++) c += CODE_LETTERS[Math.floor(rng() * CODE_LETTERS.length)];
    return c;
  }
  function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }
  function cleanName(s) { return String(s || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); }

  return {
    DIMS: DIMS, LIMIT: LIMIT, WRONG_PENALTY: WRONG_PENALTY, MAX_PLAYERS: MAX_PLAYERS,
    WARDROBE: WARDROBE, PALETTE: PALETTE, CLASSIC: CLASSIC, PLACES: PLACES, PROP_SIZES: PROP_SIZES, PERSON_BOX: PERSON_BOX,
    ATTRS: ATTRS, MIN_DIFF: MIN_DIFF, LOOK_KEYS: LOOK_KEYS, COLOR_KEYS: COLOR_KEYS,
    makeRng: makeRng, cleanLook: cleanLook, randomLook: randomLook, sameCount: sameCount, placeById: placeById,
    soloRounds: soloRounds, generateScene: generateScene, spotOk: spotOk, nearestSpot: nearestSpot, hitBox: hitBox, isHit: isHit, personAt: personAt,
    seekPoints: seekPoints, hidePoints: hidePoints, scoreRound: scoreRound, turnOrder: turnOrder, standings: standings,
    roomCode: roomCode, cleanCode: cleanCode, cleanName: cleanName, propRect: propRect, rectsOverlap: rectsOverlap
  };
});
