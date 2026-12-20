/*
 * Cotton Candy Toss: game rules.
 *
 * No DOM in this file, so Node can load it for tests and balance sims
 * (see tests/rules.test.js and tools/sim.js). The browser loads it as a
 * plain <script> and gets a global `CC`.
 *
 * World coordinates: the bin hole is centred on (0, 0), y points down.
 * The candy is a cloud of overlapping "puffs" (circles) in its own local
 * frame, placed in the world at (candy.x, candy.y) rotated by candy.angle.
 */
(function (root) {
  'use strict';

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

  // ---------------------------------------------------------------- geometry

  function polyArea(p) {
    var a = 0;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j].x * p[i].y - p[i].x * p[j].y;
    return a / 2;
  }

  function centroid(p) {
    var a = polyArea(p), cx = 0, cy = 0;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
      var f = p[j].x * p[i].y - p[i].x * p[j].y;
      cx += (p[j].x + p[i].x) * f;
      cy += (p[j].y + p[i].y) * f;
    }
    return { x: cx / (6 * a), y: cy / (6 * a) };
  }

  /** Centre on the centroid and scale so the area is exactly 1. */
  function normalise(p) {
    var c = centroid(p);
    var k = 1 / Math.sqrt(Math.abs(polyArea(p)));
    return p.map(function (q) { return { x: (q.x - c.x) * k, y: (q.y - c.y) * k }; });
  }

  function pointInPoly(x, y, p) {
    var inside = false;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
      var xi = p[i].x, yi = p[i].y, xj = p[j].x, yj = p[j].y;
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  /** Signed distance from a point to the polygon edge: positive inside. */
  function signedDist(x, y, p) {
    var best = Infinity;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
      var ax = p[j].x, ay = p[j].y, bx = p[i].x, by = p[i].y;
      var dx = bx - ax, dy = by - ay;
      var t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      var ex = ax + dx * t - x, ey = ay + dy * t - y;
      var d = ex * ex + ey * ey;
      if (d < best) best = d;
    }
    best = Math.sqrt(best);
    return pointInPoly(x, y, p) ? best : -best;
  }

  function arc(cx, cy, r, a0, a1, n) {
    var out = [];
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n;
      out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return out;
  }

  // ---------------------------------------------------------------- hole shapes
  // Every shape is returned with area 1, centred on its centroid.

  var SHAPES = {
    circle: { label: 'Circle', make: function () { return arc(0, 0, 1, 0, Math.PI * 2 * 39 / 40, 39); } },
    square: { label: 'Square', make: function () { return [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }]; } },
    triangle: {
      label: 'Triangle',
      make: function () { return [0, 1, 2].map(function (i) { var a = -Math.PI / 2 + i * Math.PI * 2 / 3; return { x: Math.cos(a), y: Math.sin(a) }; }); }
    },
    diamond: { label: 'Diamond', make: function () { return [{ x: 0, y: -1.4 }, { x: 0.9, y: 0 }, { x: 0, y: 1.4 }, { x: -0.9, y: 0 }]; } },
    hexagon: {
      label: 'Hexagon',
      make: function () { return [0, 1, 2, 3, 4, 5].map(function (i) { var a = i * Math.PI / 3; return { x: Math.cos(a), y: Math.sin(a) }; }); }
    },
    star: {
      label: 'Star',
      make: function () {
        var out = [];
        for (var i = 0; i < 10; i++) {
          var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.55 : 1;
          out.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
        }
        return out;
      }
    },
    cross: {
      label: 'Plus',
      make: function () {
        var a = 0.36, b = 1;
        return [{ x: -a, y: -b }, { x: a, y: -b }, { x: a, y: -a }, { x: b, y: -a }, { x: b, y: a }, { x: a, y: a },
          { x: a, y: b }, { x: -a, y: b }, { x: -a, y: a }, { x: -b, y: a }, { x: -b, y: -a }, { x: -a, y: -a }];
      }
    },
    heart: {
      label: 'Heart',
      make: function () {
        var out = [];
        for (var i = 0; i < 48; i++) {
          var t = i / 48 * Math.PI * 2;
          out.push({
            x: 16 * Math.pow(Math.sin(t), 3),
            y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
          });
        }
        return out;
      }
    },
    slot: {
      label: 'Slot',
      make: function () {
        // stadium: 2 half circles joined by straight sides, about 2.6 : 1
        return arc(0.8, 0, 0.5, -Math.PI / 2, Math.PI / 2, 12).concat(arc(-0.8, 0, 0.5, Math.PI / 2, Math.PI * 1.5, 12));
      }
    },
    ell: {
      label: 'L-shape',
      make: function () {
        return [{ x: 0, y: 0 }, { x: 0.45, y: 0 }, { x: 0.45, y: 0.6 }, { x: 1, y: 0.6 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
      }
    },
    keyhole: {
      label: 'Keyhole',
      make: function () {
        var y1 = -0.5 + Math.sqrt(0.36 - 0.0625);
        var a0 = Math.atan2(y1 + 0.5, -0.25), a1 = Math.atan2(y1 + 0.5, 0.25) + Math.PI * 2;
        var top = arc(0, -0.5, 0.6, a0, a1, 30);
        return top.concat([{ x: 0.5, y: 1.1 }, { x: -0.5, y: 1.1 }]);
      }
    },
    cloud: {
      label: 'Cloud',
      make: function () {
        var out = [];
        for (var i = 0; i < 60; i++) {
          var a = i / 60 * Math.PI * 2, r = 1 + 0.16 * Math.abs(Math.sin(a * 3));
          out.push({ x: Math.cos(a) * r * 1.2, y: Math.sin(a) * r * 0.85 });
        }
        return out;
      }
    },
    crescent: {
      label: 'Crescent Moon',
      make: function () {
        // outer circle r 1, bite taken by a circle r 0.8 centred 0.62 to the right
        var R = 1, r = 0.8, d = 0.62;
        var xi = (R * R - r * r + d * d) / (2 * d), yi = Math.sqrt(R * R - xi * xi);
        var aO = Math.atan2(yi, xi), aI = Math.atan2(yi, xi - d);
        var outer = arc(0, 0, R, aO, Math.PI * 2 - aO, 36);
        var inner = arc(d, 0, r, Math.PI * 2 - aI, aI, 30).slice(1, -1);
        return outer.concat(inner);
      }
    },
    arrow: {
      label: 'Arrow',
      make: function () {
        return [{ x: -1.3, y: -0.28 }, { x: 0.25, y: -0.28 }, { x: 0.25, y: -0.75 }, { x: 1.3, y: 0 },
          { x: 0.25, y: 0.75 }, { x: 0.25, y: 0.28 }, { x: -1.3, y: 0.28 }];
      }
    },
    bone: {
      label: 'Dog Bone',
      make: function () {
        // a bar (half height 0.18) with two round knobs (r 0.36) at each end, traced around the outside
        var r = 0.36, kx = 1.05, ky = 0.32, deg = Math.PI / 180;
        return [].concat(
          arc(kx, -ky, r, 157.2 * deg, 422.7 * deg, 14),
          arc(kx, ky, r, -62.7 * deg, 202.8 * deg, 14),
          arc(-kx, ky, r, -22.8 * deg, 242.7 * deg, 14),
          arc(-kx, -ky, r, 117.3 * deg, 382.8 * deg, 14)
        );
      }
    },
    bolt: {
      label: 'Lightning Bolt',
      make: function () {
        return [{ x: 0.15, y: -1.3 }, { x: 0.75, y: -1.3 }, { x: 0.3, y: -0.25 }, { x: 0.8, y: -0.25 },
          { x: -0.35, y: 1.4 }, { x: -0.05, y: 0.25 }, { x: -0.6, y: 0.25 }];
      }
    },
    house: {
      label: 'Gingerbread House',
      make: function () {
        return [{ x: 0, y: -1.05 }, { x: 0.95, y: -0.2 }, { x: 0.72, y: -0.2 }, { x: 0.72, y: 0.85 },
          { x: -0.72, y: 0.85 }, { x: -0.72, y: -0.2 }, { x: -0.95, y: -0.2 }];
      }
    },
    drop: {
      label: 'Raindrop',
      make: function () {
        // round bottom with a pointy tip on top
        var base = arc(0, 0.25, 0.75, -Math.PI * 0.2, Math.PI * 1.2, 30);
        return base.concat([{ x: 0, y: -1.35 }]);
      }
    },
    fish: {
      label: 'Fish',
      make: function () {
        // almond body from the nose (right) to the tail joint, then a forked tail
        var out = [], i, t;
        for (i = 0; i <= 18; i++) { t = i / 20; out.push({ x: 1.1 - t * 2, y: -Math.sin(t * Math.PI) * 0.62 }); }
        out.push({ x: -1.3, y: -0.6 }, { x: -1.05, y: 0 }, { x: -1.3, y: 0.6 });
        for (i = 18; i >= 1; i--) { t = i / 20; out.push({ x: 1.1 - t * 2, y: Math.sin(t * Math.PI) * 0.62 }); }
        return out;
      }
    },
    mushroom: {
      label: 'Mushroom',
      make: function () {
        var cap = arc(0, 0, 1.05, Math.PI, Math.PI * 2, 26);
        return cap.concat([{ x: 0.35, y: 0 }, { x: 0.4, y: 0.9 }, { x: -0.4, y: 0.9 }, { x: -0.35, y: 0 }]);
      }
    },
    bowtie: {
      label: 'Bow Tie',
      make: function () {
        return [{ x: -1.25, y: -0.75 }, { x: -0.18, y: -0.2 }, { x: 0.18, y: -0.2 }, { x: 1.25, y: -0.75 },
          { x: 1.25, y: 0.75 }, { x: 0.18, y: 0.2 }, { x: -0.18, y: 0.2 }, { x: -1.25, y: 0.75 }];
      }
    },
    zigzag: {
      label: 'Zigzag',
      make: function () {
        // an S made of three blocks, like a fallen-over staircase
        var a = 0.5;
        return [{ x: -1.5 * a, y: -a }, { x: 0.5 * a, y: -a }, { x: 0.5 * a, y: 0 }, { x: 1.5 * a, y: 0 }, { x: 1.5 * a, y: a },
          { x: -0.5 * a, y: a }, { x: -0.5 * a, y: 0 }, { x: -1.5 * a, y: 0 }];
      }
    }
  };
  Object.keys(SHAPES).forEach(function (k) {
    var raw = SHAPES[k].make();
    if (polyArea(raw) < 0) raw.reverse();
    SHAPES[k].unit = normalise(raw);
  });

  // Which shapes can appear from which round; harder shapes come later.
  var SHAPE_UNLOCK = {
    circle: 1, square: 1, hexagon: 1, cloud: 1, diamond: 2, triangle: 2, slot: 3, heart: 3,
    star: 4, cross: 5, keyhole: 5, ell: 6,
    // the Night Fair (rounds 13-22) brings one new shape per round
    crescent: 13, arrow: 14, bone: 15, bolt: 16, house: 17, drop: 18, fish: 19, mushroom: 20, bowtie: 21, zigzag: 22
  };

  // The Night Fair: 10 named rounds after the Sugar Fair. Each opens with its new hole shape.
  var NIGHT_FAIR = {
    13: { name: 'Moonrise', shape: 'crescent' },
    14: { name: 'Archery Booth', shape: 'arrow' },
    15: { name: 'Dog Show', shape: 'bone' },
    16: { name: 'Storm Tent', shape: 'bolt', boss: 'wind' },
    17: { name: 'Gingerbread Lane', shape: 'house' },
    18: { name: 'Rain Dance', shape: 'drop' },
    19: { name: 'Hook-a-Fish', shape: 'fish' },
    20: { name: 'Toadstool Grove', shape: 'mushroom', boss: 'shrink' },
    21: { name: 'Midnight Ball', shape: 'bowtie' },
    22: { name: 'Grand Finale', shape: 'zigzag', boss: 'finale' }
  };

  // ---------------------------------------------------------------- tuning

  var T = {
    candyRadius: 150,      // nominal blob radius (world units)
    puffSpacing: 24,
    puffMin: 16,
    puffMax: 24,
    squish: 0.42,          // a puff may stick out this share of its radius and still squeeze through
    melt: 0.0055,          // candy size loss per second
    baseThrows: 3,
    goldChance: 0.035,
    sourChance: 0.03,
    goldValue: 4,
    sourValue: -3,
    snugMax: 2,            // multiplier = 1 + snugMax * coverage^2
    swishCoverage: 0.88,   // coverage for a SWISH (bonus coin)
    pluckRadius: 12,
    puffsPerCoin: 40,      // plucked puffs turn into sugar coins at round end
    baseRoundCoins: 3,
    spareThrowCoins: 2,
    holeAreaStart: 0.62,   // hole area as a share of the candy's area
    holeAreaStep: 0.018,
    holeAreaMin: 0.34,
    shrinkRate: 0.018,     // Tightening Bin: hole area lost per second (eases off near the floor)
    shrinkMin: 0.72,
    fairRound: 12,         // beating this round clears the Sugar Fair and opens the Night Fair
    lastRound: 22          // beating this round wins the run; you can keep going
  };

  function holeShare(round) {
    return Math.max(T.holeAreaMin, T.holeAreaStart - T.holeAreaStep * (round - 1));
  }

  var NIGHT_STEP = 15;

  /** Points needed to clear a round. Tuned with tools/sim.js. boss: true or a boss id. */
  function quota(round, boss) {
    // Holes shrink each round, so a flat-ish quota still gets harder:
    // a perfect bot with no perks needs ~53% of its 3-throw best in round 1
    // and ~115% by round 12, so later rounds need perks, powers or a 4th throw.
    // The Night Fair (13-22) keeps climbing slowly; by then a run has perks to lean on.
    var q = 1200 + 15 * (Math.min(round, T.fairRound) - 1);
    if (round > T.fairRound) q += NIGHT_STEP * (Math.min(round, T.lastRound) - T.fairRound);
    if (round > T.lastRound) q *= Math.pow(1.2, round - T.lastRound);
    // boss may be true or a boss id; the shrinking bins eat a lot of fluff, so they ask for less
    if (boss === 'shrink' || boss === 'finale') q *= 0.72;
    else if (boss) q *= 0.85;
    return Math.round(q / 10) * 10;
  }

  // ---------------------------------------------------------------- shop items

  var PERKS = {
    squishy: { name: 'Extra Squishy', cost: 6, desc: 'Puffs can stick out a lot further and still squeeze through.' },
    wideBins: { name: 'Wide Bins', cost: 6, desc: 'Every hole is 12% bigger.' },
    jumbo: { name: 'Jumbo Spinner', cost: 5, desc: 'Candy is spun 20% bigger. More fluff, more points, more plucking.' },
    sweetTooth: { name: 'Sweet Tooth', cost: 4, desc: 'Plucked fluff turns into coins twice as fast.' },
    sprinkles: { name: 'Gold Sprinkles', cost: 5, desc: 'Gold puffs (worth 4x) show up three times as often.' },
    dryAir: { name: 'Dry Air', cost: 4, desc: 'Candy melts 60% slower.' },
    snugHug: { name: 'Snug Hug', cost: 7, desc: 'Snug multiplier gets +0.5.' },
    scraper: { name: 'Rim Scraper', cost: 7, desc: 'Bits that stick out get scraped off at the rim instead of splatting. That throw scores 60%.' },
    piggy: { name: 'Piggy Bank', cost: 5, desc: 'Earn 1 coin for every 5 you hold at round end (max 5).' },
    streak: { name: 'Hot Streak', cost: 6, desc: '+0.25 multiplier for every clean throw in a row. Resets on a splat.' },
    bigFingers: { name: 'Big Fingers', cost: 3, desc: 'Each click plucks a wider pinch.' },
    sourPower: { name: 'Sour Power', cost: 4, desc: 'Sour puffs are worth +3 instead of -3.' },
    extraArm: { name: 'Extra Arm', cost: 8, desc: '+1 throw every round.' },
    sugarSense: { name: 'Sugar Sense', cost: 9, desc: 'Always highlight the bits that will not fit.' },
    fortune: { name: 'Fortune Cookie', cost: 3, desc: 'See the next hole shape before you throw.' }
  };

  var POWERS = {
    comb: { name: 'Sugar Comb', cost: 4, desc: 'Plucks exactly the bits that would not fit. Nothing more.' },
    newBin: { name: 'New Bin', cost: 2, desc: 'Swap this hole for a different shape.' },
    shoehorn: { name: 'Shoehorn', cost: 3, desc: 'This hole is 25% bigger.' },
    freezer: { name: 'Freezer', cost: 2, desc: 'No melting for this throw.' },
    pump: { name: 'Fluff Pump', cost: 3, desc: 'Puff up the candy by 12%. More points, tighter fit.' },
    doubleDip: { name: 'Double Dip', cost: 5, desc: 'This throw scores double.' },
    midas: { name: 'Midas Touch', cost: 4, desc: 'Turn 10 random puffs gold.' },
    peek: { name: 'Peek', cost: 1, desc: 'Highlight the bits that will not fit, this throw only.' }
  };

  var BOSSES = {
    spin: { name: 'Spinning Bin', desc: 'The hole slowly turns while you pluck.' },
    humid: { name: 'Humid Night', desc: 'Candy melts 2.5 times as fast.' },
    sour: { name: 'Sour Batch', desc: 'Lots of sour puffs (-3 each). Pluck them!' },
    blind: { name: 'Blackout', desc: 'The hole outline flickers. Trust your eye.' },
    // Night Fair bosses (round 16, 20 and the finale); the first two also turn up in endless mode
    wind: { name: 'Gusty Night', desc: 'The wind keeps pushing the candy off the hole. Drag it back.' },
    shrink: { name: 'Tightening Bin', desc: 'The hole slowly shrinks while you pluck. Be quick!' },
    finale: { name: 'Grand Finale', desc: 'The hole spins AND shrinks. Last round of the fair!' }
  };
  var CLASSIC_BOSSES = ['spin', 'humid', 'sour', 'blind'];
  var ENDLESS_BOSSES = CLASSIC_BOSSES.concat(['wind', 'shrink']);

  function isBossRound(round) {
    return round % 4 === 0 || !!(NIGHT_FAIR[round] && NIGHT_FAIR[round].boss);
  }

  /** The boss a round will have if it is already known (Night Fair), else true/false. For the shop preview. */
  function bossPreview(round) {
    if (NIGHT_FAIR[round] && NIGHT_FAIR[round].boss) return NIGHT_FAIR[round].boss;
    return isBossRound(round);
  }

  function pickBoss(round, r) {
    if (!isBossRound(round)) return null;
    if (NIGHT_FAIR[round] && NIGHT_FAIR[round].boss) return NIGHT_FAIR[round].boss;
    return r.pick(round > T.lastRound ? ENDLESS_BOSSES : CLASSIC_BOSSES);
  }

  var MAX_PERKS = 5, MAX_POWERS = 3;

  // ---------------------------------------------------------------- candy

  function has(state, perk) { return state && state.perks.indexOf(perk) >= 0; }

  function makeCandy(r, opts) {
    opts = opts || {};
    var R = T.candyRadius * (opts.jumbo ? Math.sqrt(1.2) : 1);
    var aspect = r.range(1, 1.45), sa = Math.sqrt(aspect);
    var p1 = r.range(0, 6.28), p2 = r.range(0, 6.28), w1 = r.range(0.06, 0.14), w2 = r.range(0.03, 0.09);
    function edge(a) { return R * (1 + w1 * Math.sin(3 * a + p1) + w2 * Math.sin(5 * a + p2)); }

    var s = T.puffSpacing, puffs = [];
    var rows = Math.ceil(R * 1.6 / (s * 0.866));
    for (var j = -rows; j <= rows; j++) {
      for (var i = -rows; i <= rows; i++) {
        var x = (i + (j & 1) * 0.5) * s + r.range(-4, 4);
        var y = j * s * 0.866 + r.range(-4, 4);
        var nx = x / sa, ny = y * sa;            // undo the stretch to test against the round edge
        var d = Math.sqrt(nx * nx + ny * ny), e = edge(Math.atan2(ny, nx));
        if (d > e) continue;
        var rimness = d / e;                     // 0 centre, 1 rim
        var rad = r.range(T.puffMin, T.puffMax) * (rimness > 0.85 ? 0.85 : 1);
        var type = 'plain', roll = r();
        if (roll < (opts.goldChance || 0)) type = 'gold';
        else if (roll < (opts.goldChance || 0) + (opts.sourChance || 0)) type = 'sour';
        puffs.push({ x: x, y: y, r: rad, type: type, alive: true, hue: r.range(-1, 1) });
      }
    }
    // draw order: rim first so the middle sits on top and looks fuller
    puffs.sort(function (a, b) { return (b.x * b.x + b.y * b.y) - (a.x * a.x + a.y * a.y); });
    return { puffs: puffs, x: 0, y: 0, angle: r.range(0, Math.PI * 2), size: 1, area: Math.PI * R * R, startCount: puffs.length };
  }

  function puffWorld(candy, p) {
    var c = Math.cos(candy.angle), s = Math.sin(candy.angle);
    return { x: candy.x + p.x * c - p.y * s, y: candy.y + p.x * s + p.y * c, r: p.r * candy.size };
  }

  function worldToCandy(candy, wx, wy) {
    var dx = wx - candy.x, dy = wy - candy.y, c = Math.cos(-candy.angle), s = Math.sin(-candy.angle);
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  }

  // ---------------------------------------------------------------- hole

  function makeHole(r, round, opts) {
    opts = opts || {};
    var names = Object.keys(SHAPE_UNLOCK).filter(function (k) { return SHAPE_UNLOCK[k] <= round; });
    if (opts.not && names.length > 1) names = names.filter(function (k) { return k !== opts.not; });
    var name = opts.shape || r.pick(names);
    return buildHole(name, r.range(0, Math.PI * 2), opts.area);
  }

  function buildHole(name, angle, area) {
    var unit = SHAPES[name].unit;
    var hole = { shape: name, label: SHAPES[name].label, angle: angle, area: area, scale: 1, local: unit };
    hole.samples = [];
    // sample points inside the unit shape for measuring how snugly the candy fills it
    var step = 0.06;
    for (var y = -1.6; y <= 1.6; y += step) {
      for (var x = -1.6; x <= 1.6; x += step) if (pointInPoly(x, y, unit)) hole.samples.push({ x: x, y: y });
    }
    return hole;
  }

  /** The hole polygon in world coordinates for the given extra scale (power-ups). */
  function holeWorld(hole, extraScale) {
    var k = Math.sqrt(hole.area * (extraScale || 1)), c = Math.cos(hole.angle), s = Math.sin(hole.angle);
    return hole.local.map(function (p) { return { x: (p.x * c - p.y * s) * k, y: (p.x * s + p.y * c) * k }; });
  }

  // ---------------------------------------------------------------- evaluating a throw

  function puffValue(p, size, state) {
    var v = (p.r * size / 10) * (p.r * size / 10);
    if (p.type === 'gold') return v * T.goldValue;
    if (p.type === 'sour') return v * (has(state, 'sourPower') ? -T.sourValue : T.sourValue) / 1;
    return v;
  }

  function holeScale(state) {
    var k = 1;
    if (has(state, 'wideBins')) k *= 1.12;
    if (state && state.fx && state.fx.shoehorn) k *= 1.25;
    return k;
  }

  /**
   * Check the candy against the hole.
   * Returns which puffs stick out too far, the fluff that would go in,
   * how snugly it fills the hole, and the resulting points.
   */
  function evaluate(state, candy, hole, opts) {
    opts = opts || {};
    candy = candy || state.candy;
    hole = hole || state.hole;
    var poly = holeWorld(hole, holeScale(state));
    var squish = T.squish + (has(state, 'squishy') ? 0.3 : 0);
    var alive = [], offenders = [], fluff = 0;
    for (var i = 0; i < candy.puffs.length; i++) {
      var p = candy.puffs[i];
      if (!p.alive) continue;
      var w = puffWorld(candy, p);
      var d = signedDist(w.x, w.y, poly);
      var out = w.r - d;
      w.puff = p;
      alive.push(w);
      if (out > squish * w.r) offenders.push(p);
      else fluff += puffValue(p, candy.size, state);
    }
    // snugness: share of the hole that candy fills
    var coverage = 0;
    if (!opts.skipCoverage && alive.length) {
      var k = Math.sqrt(hole.area * holeScale(state)), c = Math.cos(hole.angle), s = Math.sin(hole.angle);
      var hit = 0;
      for (var j = 0; j < hole.samples.length; j++) {
        var q = hole.samples[j];
        var sx = (q.x * c - q.y * s) * k, sy = (q.x * s + q.y * c) * k;
        for (var m = 0; m < alive.length; m++) {
          var a = alive[m], dx = a.x - sx, dy = a.y - sy;
          if (dx * dx + dy * dy < a.r * a.r) { hit++; break; }
        }
      }
      coverage = hit / hole.samples.length;
    }
    var mult = 1 + T.snugMax * coverage * coverage + (has(state, 'snugHug') ? 0.5 : 0);
    if (has(state, 'streak') && state) mult += 0.25 * state.streak;
    var fits = offenders.length === 0;
    var score = Math.max(0, fluff) * mult;
    if (!fits) score = has(state, 'scraper') ? score * 0.6 : 0;
    if (state && state.fx && state.fx.doubleDip) score *= 2;
    if (state && state.boss === 'sour') score *= 1.25;
    return {
      fits: fits, offenders: offenders, fluff: fluff, coverage: coverage, mult: mult,
      score: Math.round(score), swish: fits && coverage >= T.swishCoverage, poly: poly
    };
  }

  // ---------------------------------------------------------------- run state

  function newRun(seed) {
    var state = {
      seed: seed >>> 0, round: 0, coins: 4, perks: [], powers: [], streak: 0,
      total: 0, bestThrow: 0, phase: 'title', history: [], won: false
    };
    state.rng = rng(state.seed);
    return state;
  }

  function startRound(state) {
    var r = state.rng;
    state.round++;
    state.roundScore = 0;
    state.throwsPerRound = T.baseThrows + (has(state, 'extraArm') ? 1 : 0);
    state.throwsLeft = state.throwsPerRound;
    state.plucked = 0;
    state.swishes = 0;
    state.boss = pickBoss(state.round, r);
    state.level = NIGHT_FAIR[state.round] || null;
    state.quota = quota(state.round, state.boss);
    state.nextHole = null;
    state.phase = 'aim';
    newThrow(state);
    return state;
  }

  function candyOpts(state) {
    var gold = T.goldChance * (has(state, 'sprinkles') ? 3 : 1);
    var sour = state.round >= 3 ? T.sourChance : 0;
    if (state.boss === 'sour') sour = 0.14;
    return { jumbo: has(state, 'jumbo'), goldChance: gold, sourChance: sour };
  }

  function newThrow(state) {
    var r = state.rng;
    var c = makeCandy(r, candyOpts(state));
    var area = c.area * holeShare(state.round);
    var firstOfLevel = state.level && state.throwsLeft === state.throwsPerRound;
    var hole = firstOfLevel ? makeHole(r, state.round, { area: area, shape: state.level.shape })
      : state.nextHole ? buildHole(state.nextHole.shape, state.nextHole.angle, area) : makeHole(r, state.round, { area: area });
    state.candy = c;
    state.hole = hole;
    var nh = makeHole(r, state.round, { area: area, not: hole.shape });
    state.nextHole = { shape: nh.shape, angle: nh.angle, label: nh.label };
    state.fx = {};
    state.time = 0;
    return state;
  }

  function meltRate(state) {
    var m = T.melt;
    if (has(state, 'dryAir')) m *= 0.4;
    if (state.boss === 'humid') m *= 2.5;
    if (state.fx && state.fx.freezer) m = 0;
    return m;
  }

  /** Wind push (world units per second) at a moment of the throw: slow swells plus quicker gusts. */
  function windAt(t) {
    return { x: 34 * Math.sin(t * 0.55) + 16 * Math.sin(t * 1.7 + 1), y: 14 * Math.sin(t * 0.4 + 2) };
  }

  function tick(state, dt) {
    if (state.phase !== 'aim') return;
    state.time += dt;
    state.candy.size *= Math.exp(-meltRate(state) * dt);
    if (state.boss === 'spin') state.hole.angle += 0.22 * dt;
    if (state.boss === 'finale') state.hole.angle += 0.14 * dt;
    if (state.boss === 'shrink' || state.boss === 'finale') {
      var h = state.hole;
      if (!h.baseArea) { h.baseArea = h.area; h.age = 0; }
      h.age += dt;
      h.area = h.baseArea * Math.max(T.shrinkMin, Math.exp(-T.shrinkRate * h.age));
    }
    if (state.boss === 'wind' && !state.holdCandy) {
      var w = windAt(state.time);
      moveCandy(state, state.candy.x + w.x * dt, state.candy.y + w.y * dt);
    }
  }

  function pluckRadius(state) {
    return T.pluckRadius * (has(state, 'bigFingers') ? 1.9 : 1);
  }

  /** Pluck at a world point. Removes the puff under the cursor plus any whose centre is within the pinch. */
  function pluck(state, wx, wy) {
    var candy = state.candy, removed = [];
    var l = worldToCandy(candy, wx, wy), pr = pluckRadius(state);
    var top = null;
    // the visually top puff under the cursor (last drawn wins)
    for (var i = candy.puffs.length - 1; i >= 0; i--) {
      var p = candy.puffs[i];
      if (!p.alive) continue;
      var dx = p.x - l.x, dy = p.y - l.y, rr = p.r * candy.size;
      if (dx * dx + dy * dy <= rr * rr) { top = p; break; }
    }
    if (!top) return removed;
    for (var j = 0; j < candy.puffs.length; j++) {
      var q = candy.puffs[j];
      if (!q.alive) continue;
      var ex = q.x - l.x, ey = q.y - l.y;
      if (q === top || ex * ex + ey * ey <= pr * pr) { q.alive = false; removed.push(q); }
    }
    state.plucked += removed.length;
    return removed;
  }

  function moveCandy(state, x, y) {
    var lim = 140;
    state.candy.x = Math.max(-lim, Math.min(lim, x));
    state.candy.y = Math.max(-lim, Math.min(lim, y));
  }

  function rotateCandy(state, da) { state.candy.angle += da; }

  function usePower(state, index) {
    var id = state.powers[index];
    if (!id || state.phase !== 'aim') return null;
    state.powers.splice(index, 1);
    var c = state.candy;
    if (id === 'comb') {
      evaluate(state, null, null, { skipCoverage: true }).offenders.forEach(function (p) { p.alive = false; state.plucked++; });
    } else if (id === 'newBin') {
      var h = makeHole(state.rng, state.round, { area: state.hole.area, not: state.hole.shape });
      state.hole = h;
    } else if (id === 'midas') {
      var plain = c.puffs.filter(function (p) { return p.alive && p.type !== 'gold'; });
      for (var i = 0; i < 10 && plain.length; i++) plain.splice(state.rng.int(plain.length), 1)[0].type = 'gold';
    } else if (id === 'pump') {
      c.size *= 1.12;
    } else {
      state.fx[id] = true; // shoehorn, freezer, doubleDip, peek
    }
    return id;
  }

  function showsHints(state) {
    return state.round === 1 || has(state, 'sugarSense') || !!(state.fx && state.fx.peek);
  }

  /** Throw the candy. Updates the round and returns what happened. */
  function doThrow(state) {
    if (state.phase !== 'aim') return null;
    var ev = evaluate(state);
    var res = { fits: ev.fits, score: ev.score, swish: ev.swish, coverage: ev.coverage, mult: ev.mult, fluff: ev.fluff, offenders: ev.offenders, scraped: false };
    if (ev.fits) state.streak++;
    else {
      state.streak = 0;
      if (has(state, 'scraper')) { res.scraped = true; ev.offenders.forEach(function (p) { p.alive = false; }); }
    }
    if (ev.swish) state.swishes++;
    state.roundScore += ev.score;
    state.total += ev.score;
    state.bestThrow = Math.max(state.bestThrow, ev.score);
    state.throwsLeft--;
    state.history.push({ round: state.round, shape: state.hole.shape, score: ev.score, fits: ev.fits });
    if (state.path) {
      // Candy Path levels always play every throw: more points, more stars
      if (state.throwsLeft > 0) newThrow(state);
      else state.phase = state.roundScore >= state.quota ? 'roundWon' : 'gameOver';
    } else if (state.roundScore >= state.quota) state.phase = 'roundWon';
    else if (state.throwsLeft <= 0) state.phase = 'gameOver';
    else newThrow(state);
    return res;
  }

  /** Coins for a cleared round. Call once when phase is roundWon. */
  function payout(state) {
    var lines = [];
    lines.push(['Round cleared', T.baseRoundCoins]);
    if (state.throwsLeft > 0) lines.push(['Spare throws x' + state.throwsLeft, state.throwsLeft * T.spareThrowCoins]);
    var per = T.puffsPerCoin / (has(state, 'sweetTooth') ? 2 : 1);
    var sugar = Math.floor(state.plucked / per);
    if (sugar > 0) lines.push(['Sugar from ' + state.plucked + ' plucked bits', sugar]);
    if (state.swishes) lines.push(['Swish bonus x' + state.swishes, state.swishes]);
    if (has(state, 'piggy')) {
      var interest = Math.min(5, Math.floor(state.coins / 5));
      if (interest) lines.push(['Piggy Bank', interest]);
    }
    var total = lines.reduce(function (s, l) { return s + l[1]; }, 0);
    state.coins += total;
    if (state.round >= T.fairRound && !state.fairCleared) { state.fairCleared = true; state.justFair = true; }
    if (state.round >= T.lastRound && !state.won) { state.won = true; state.justWon = true; }
    state.phase = 'shop';
    rollShop(state);
    return { lines: lines, total: total };
  }

  function rollShop(state) {
    var r = state.rng;
    var perks = Object.keys(PERKS).filter(function (k) { return !has(state, k); });
    var shop = [];
    for (var i = 0; i < 3 && perks.length; i++) shop.push({ kind: 'perk', id: perks.splice(r.int(perks.length), 1)[0], sold: false });
    var powers = Object.keys(POWERS);
    for (var j = 0; j < 2; j++) shop.push({ kind: 'power', id: powers.splice(r.int(powers.length), 1)[0], sold: false });
    state.shop = shop;
    state.rerollCost = state.rerollCost || 2;
    return shop;
  }

  function itemDef(item) { return item.kind === 'perk' ? PERKS[item.id] : POWERS[item.id]; }

  function canBuy(state, i) {
    var it = state.shop[i];
    if (!it || it.sold) return 'sold';
    if (state.coins < itemDef(it).cost) return 'coins';
    if (it.kind === 'perk' && state.perks.length >= MAX_PERKS) return 'full';
    if (it.kind === 'power' && state.powers.length >= MAX_POWERS) return 'full';
    return 'ok';
  }

  function buy(state, i) {
    if (canBuy(state, i) !== 'ok') return false;
    var it = state.shop[i];
    state.coins -= itemDef(it).cost;
    it.sold = true;
    if (it.kind === 'perk') state.perks.push(it.id); else state.powers.push(it.id);
    return true;
  }

  function sellPerk(state, id) {
    var i = state.perks.indexOf(id);
    if (i < 0) return false;
    state.perks.splice(i, 1);
    state.coins += Math.floor(PERKS[id].cost / 2);
    return true;
  }

  function reroll(state) {
    if (state.coins < state.rerollCost) return false;
    state.coins -= state.rerollCost;
    state.rerollCost++;
    rollShop(state);
    return true;
  }

  function leaveShop(state) {
    state.rerollCost = 2;
    state.justWon = false;
    state.justFair = false;
    return startRound(state);
  }

  var CC = {
    T: T, SHAPES: SHAPES, SHAPE_UNLOCK: SHAPE_UNLOCK, NIGHT_FAIR: NIGHT_FAIR, isBossRound: isBossRound, bossPreview: bossPreview, windAt: windAt, PERKS: PERKS, POWERS: POWERS, BOSSES: BOSSES, MAX_PERKS: MAX_PERKS, MAX_POWERS: MAX_POWERS,
    rng: rng, polyArea: polyArea, pointInPoly: pointInPoly, signedDist: signedDist,
    makeCandy: makeCandy, makeHole: makeHole, buildHole: buildHole, holeWorld: holeWorld, holeScale: holeScale,
    puffWorld: puffWorld, worldToCandy: worldToCandy, evaluate: evaluate, quota: quota, holeShare: holeShare,
    newRun: newRun, startRound: startRound, newThrow: newThrow, tick: tick, pluck: pluck, pluckRadius: pluckRadius,
    moveCandy: moveCandy, rotateCandy: rotateCandy, usePower: usePower, showsHints: showsHints,
    doThrow: doThrow, payout: payout, rollShop: rollShop, canBuy: canBuy, buy: buy, sellPerk: sellPerk,
    reroll: reroll, leaveShop: leaveShop, itemDef: itemDef, has: has
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CC;
  else root.CC = CC;
})(this);
