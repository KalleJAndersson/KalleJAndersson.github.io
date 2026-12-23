/* Catch Jack! rules, with no DOM (node catchjack/tests/rules.test.js).
 *
 * Leah rides up a gravel road after her big brother Jack. Everything is in
 * metres and seconds. Leah pedals by herself; the player only steers her left
 * and right. Candy gives a burst of speed; rocks, holes, squirrels and rabbits slow
 * her down for a moment (nobody falls). Catch Jack before he reaches the
 * finish. The bell makes Jack look back and wobble for a moment.
 */
(function (root) {
  'use strict';

  var SEG = 2;            // metres per road segment
  var ROAD = 3;           // half width of the road
  var EDGE = 2.4;         // furthest Leah can steer from the middle
  var LANES = [-1.7, 0, 1.7];
  var HIT = 0.95;         // sideways reach for catching candy / hitting things
  var BASE = 9;           // Leah's own speed, m/s
  var BOOST = 4.5;          // extra speed while a candy boost lasts
  var BOOST_T = 1.2;      // seconds one candy adds
  var BOOST_MAX = 3;    // boost time can stack up to this
  var SLOW = 0.55;        // speed factor while slowed
  var SLOW_T = 0.8;
  var STEER = 7;          // m/s sideways
  var CATCH = 1.6;        // metres behind Jack that count as caught
  var BELL_CD = 8;        // seconds between bell rings
  var BELL_T = 1.3;       // seconds Jack wobbles after the bell
  var BELL_RANGE = 28;    // Jack only hears the bell this close

  var CANDY = ['plopp', 'kex', 'bilar', 'pimpim', 'tutti'];
  var CANDY_NAME = { plopp: 'Plopp', kex: 'Kexchoklad', bilar: 'Ahlgrens bilar', pimpim: 'Pim Pim', tutti: 'Tutti Frutti' };
  var BUMPS = ['rock', 'hole', 'squirrel', 'rabbit'];

  // theme: look of the ride (game.js); bumps: which obstacles; obst: obstacles per 100 m
  var LEVELS = [
    { name: 'Skogsvägen', theme: 'spruce', len: 700, gap: 35, jack: 10.2, obst: 1.2, candy: 4.6, bumps: ['rock'], curve: 0.012, hill: 3, stars: [0.28, 0.56] },
    { name: 'Björkallén', theme: 'autumn', len: 740, gap: 38, jack: 10.3, obst: 1.6, candy: 4.5, bumps: ['rock', 'hole'], curve: 0.016, hill: 4, stars: [0.28, 0.56] },
    { name: 'Stenängen', theme: 'clearing', len: 780, gap: 40, jack: 10.4, obst: 2, candy: 4.4, bumps: ['rock', 'hole', 'rabbit'], curve: 0.018, hill: 4, stars: [0.28, 0.56] },
    { name: 'Mossiga skogen', theme: 'sunray', len: 820, gap: 42, jack: 10.5, obst: 2.3, candy: 4.3, bumps: ['squirrel', 'rock', 'hole'], curve: 0.02, hill: 5, stars: [0.27, 0.54] },
    { name: 'Vid sjön', theme: 'lake', len: 840, gap: 44, jack: 10.55, obst: 2.5, candy: 4.2, bumps: ['rabbit', 'hole', 'rock', 'squirrel'], curve: 0.02, hill: 3, stars: [0.25, 0.51] },
    { name: 'Svampskogen', theme: 'mushroom', len: 860, gap: 46, jack: 10.6, obst: 2.7, candy: 4.2, bumps: ['squirrel', 'rabbit', 'hole', 'rock'], curve: 0.022, hill: 5, stars: [0.27, 0.54] },
    { name: 'Kvällssol', theme: 'sunset', len: 880, gap: 48, jack: 10.7, obst: 2.9, candy: 4.1, bumps: ['rabbit', 'hole', 'rock', 'squirrel'], curve: 0.022, hill: 5, stars: [0.25, 0.51] },
    { name: 'Första snön', theme: 'frost', len: 900, gap: 50, jack: 10.75, obst: 3, candy: 4.1, bumps: ['rabbit', 'rock', 'hole', 'squirrel'], curve: 0.024, hill: 5, stars: [0.19, 0.39] },
    { name: 'Stora backen', theme: 'autumn', len: 920, gap: 52, jack: 10.8, obst: 3.1, candy: 4, bumps: ['squirrel', 'rock', 'hole', 'rabbit'], curve: 0.02, hill: 10, stars: [0.25, 0.5] },
    { name: 'Hem till röda huset', theme: 'home', len: 960, gap: 54, jack: 10.85, obst: 3.2, candy: 4, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.024, hill: 5, stars: [0.19, 0.38] },
    // 11-20: harder rides that open after ride 10
    { name: 'Tallmon', theme: 'spruce', len: 980, gap: 56, jack: 10.95, obst: 3.4, candy: 3.95, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.024, hill: 5, stars: [0.22, 0.44] },
    { name: 'Lövskogen', theme: 'autumn', len: 1000, gap: 57, jack: 11.0, obst: 3.5, candy: 3.9, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.026, hill: 6, stars: [0.18, 0.37] },
    { name: 'Myrstigen', theme: 'clearing', len: 1020, gap: 58, jack: 11.05, obst: 3.6, candy: 3.9, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.026, hill: 5, stars: [0.24, 0.49] },
    { name: 'Solstrålarna', theme: 'sunray', len: 1040, gap: 59, jack: 10.9, obst: 3.7, candy: 3.85, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.028, hill: 6, stars: [0.17, 0.34] },
    { name: 'Runt sjön', theme: 'lake', len: 1060, gap: 60, jack: 11.15, obst: 3.8, candy: 3.85, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.028, hill: 4, stars: [0.21, 0.43] },
    { name: 'Trollskogen', theme: 'mushroom', len: 1080, gap: 61, jack: 11.05, obst: 3.9, candy: 3.8, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.03, hill: 6, stars: [0.14, 0.29] },
    { name: 'Solnedgången', theme: 'sunset', len: 1100, gap: 62, jack: 11.15, obst: 4.0, candy: 3.8, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.03, hill: 6, stars: [0.17, 0.35] },
    { name: 'Snöstormen', theme: 'frost', len: 1120, gap: 63, jack: 11.2, obst: 4.1, candy: 3.75, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.03, hill: 6, stars: [0.13, 0.27] },
    { name: 'Berg och dal', theme: 'autumn', len: 1140, gap: 64, jack: 11.1, obst: 4.1, candy: 3.75, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.026, hill: 12, stars: [0.14, 0.28] },
    { name: 'Julafton hemma', theme: 'home', len: 1160, gap: 65, jack: 11.2, obst: 4.2, candy: 3.7, bumps: ['squirrel', 'rabbit', 'rock', 'hole'], curve: 0.03, hill: 6, stars: [0.17, 0.35] }
  ];
  // Animals run across the road as Leah comes near. They reach x (their
  // lane) just as Leah gets there; RUN is metres sideways per metre she rides.
  var RUN = { squirrel: 0.2, rabbit: 0.13 };
  function itemX(it, leahZ) {
    if (!RUN[it.kind]) return it.x;
    var d = it.z - leahZ;
    return it.x - it.dir * RUN[it.kind] * d;
  }

  // Small fast seeded random numbers (mulberry32). Same seed = same numbers.
  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The road: per segment a curve (sideways bend) and a height. Each level is
  // always the same road, so kids can learn it.
  function makeTrack(li) {
    var L = LEVELS[li], rand = rng(li * 7919 + 17);
    var n = Math.ceil((L.len + 400) / SEG), segs = [];
    var i = 0;
    // a calm straight start
    while (i < 30) segs[i++] = { curve: 0, y: 0 };
    while (i < n) {
      var len = 30 + Math.floor(rand() * 50);
      var c = rand() < 0.3 ? 0 : (rand() * 2 - 1) * L.curve;
      for (var k = 0; k < len && i < n; k++, i++) {
        var ease = Math.sin(Math.PI * k / len); // bends come and go smoothly
        segs[i] = { curve: c * ease, y: 0 };
      }
    }
    var p1 = rand() * 6, p2 = rand() * 6;
    for (i = 0; i < n; i++) {
      var z = i * SEG, fade = Math.min(1, i / 60);
      segs[i].y = fade * L.hill * (Math.sin(z / 90 + p1) * 0.7 + Math.sin(z / 37 + p2) * 0.3);
    }

    // candy and bumps
    var items = [], z0 = 40;
    var candyEvery = 100 / L.candy, obstEvery = 100 / L.obst;
    var nextC = z0, nextO = z0 + obstEvery * 0.8, ci = 0;
    while (nextC < L.len - 10 || nextO < L.len - 10) {
      if (nextC <= nextO) {
        var pat = rand(), lane = Math.floor(rand() * 3);
        var kind = CANDY[ci++ % CANDY.length];
        if (pat < 0.45) items.push({ z: nextC, x: LANES[lane], type: 'candy', kind: kind });
        else if (pat < 0.8) { // a little row of the same candy in one lane
          for (var r = 0; r < 3; r++) items.push({ z: nextC + r * 5, x: LANES[lane], type: 'candy', kind: kind });
        } else { // a zig-zag across
          var dir = lane === 2 ? -1 : 1, l2 = lane;
          for (var q = 0; q < 3; q++) {
            items.push({ z: nextC + q * 6, x: LANES[l2], type: 'candy', kind: kind });
            if (l2 + dir < 0 || l2 + dir > 2) dir = -dir;
            l2 += dir;
          }
        }
        nextC += candyEvery * (0.7 + rand() * 0.6) + (pat < 0.45 ? 0 : 12);
      } else {
        if (nextO < L.len - 20) {
          var bump = L.bumps[Math.floor(rand() * L.bumps.length)];
          items.push({ z: nextO, x: LANES[Math.floor(rand() * 3)], type: 'bump', kind: bump, dir: rand() < 0.5 ? -1 : 1 });
        }
        nextO += obstEvery * (0.7 + rand() * 0.6);
      }
    }
    // candy never sits on a bump
    items = items.filter(function (it) {
      if (it.type !== 'candy') return true;
      return !items.some(function (b) { return b.type === 'bump' && Math.abs(b.z - it.z) < 4 && Math.abs(b.x - it.x) < 1; });
    });
    items.sort(function (a, b) { return a.z - b.z; });
    return { len: L.len, segs: segs, items: items };
  }

  function newRun(li) {
    var L = LEVELS[li];
    return {
      level: li, track: makeTrack(li), t: 0,
      z: 0, x: 0, targetX: 0, speed: BASE, boost: 0, slow: 0,
      jz: L.gap, jspeed: L.jack, wobble: 0, bellCd: 0,
      next: 0, candies: 0, bag: {}, bumps: 0,
      over: false, won: false, stars: 0, events: []
    };
  }

  function steer(r, x) { r.targetX = Math.max(-EDGE, Math.min(EDGE, x)); }

  function bell(r) {
    if (r.over || r.bellCd > 0) return false;
    r.bellCd = BELL_CD;
    var heard = r.jz - r.z < BELL_RANGE;
    if (heard) r.wobble = BELL_T;
    r.events.push({ type: 'bell', heard: heard });
    return heard;
  }

  function jackSpeed(r) {
    var L = LEVELS[r.level];
    var s = L.jack + 0.5 * Math.sin(r.t * 0.6 + r.level);
    if (r.wobble > 0) s *= 0.7;
    return s;
  }
  function leahTarget(r) {
    return BASE * (r.slow > 0 ? SLOW : 1) + (r.boost > 0 ? BOOST : 0);
  }

  // Move the world on by dt seconds.
  function tick(r, dt) {
    if (r.over) return r;
    r.t += dt;
    var want = leahTarget(r);
    r.speed += (want - r.speed) * Math.min(1, dt * (want > r.speed ? 5 : 8));
    var z0 = r.z;
    r.z += r.speed * dt;
    var dx = r.targetX - r.x, step = STEER * dt;
    r.x += Math.abs(dx) < step ? dx : Math.sign(dx) * step;
    r.boost = Math.max(0, r.boost - dt);
    r.slow = Math.max(0, r.slow - dt);
    r.bellCd = Math.max(0, r.bellCd - dt);
    r.wobble = Math.max(0, r.wobble - dt);
    r.jspeed = jackSpeed(r);
    r.jz += r.jspeed * dt;

    // what Leah rode over this tick
    var items = r.track.items;
    while (r.next < items.length && items[r.next].z <= r.z) {
      var it = items[r.next++];
      if (it.z < z0 - 1 || Math.abs(it.x - r.x) > HIT) continue;
      it.hit = true;
      if (it.type === 'candy') {
        r.candies++;
        r.bag[it.kind] = (r.bag[it.kind] || 0) + 1;
        r.boost = Math.min(BOOST_MAX, r.boost + BOOST_T);
        r.slow = 0;
        r.events.push({ type: 'candy', kind: it.kind, z: it.z, x: it.x });
      } else if (r.boost <= 0) { // with a boost she rides right over it
        r.bumps++;
        r.slow = SLOW_T;
        r.events.push({ type: 'bump', kind: it.kind });
      }
    }

    if (r.jz - r.z <= CATCH) {
      r.over = true; r.won = true;
      var left = 1 - r.z / r.track.len, st = LEVELS[r.level].stars;
      r.stars = left >= st[1] ? 3 : left >= st[0] ? 2 : 1;
      r.events.push({ type: 'caught' });
    } else if (r.jz >= r.track.len) {
      r.jz = r.track.len;
      r.over = true;
      r.events.push({ type: 'home' });
    }
    return r;
  }

  function gap(r) { return Math.max(0, r.jz - r.z); }

  // Save: best stars per level and how much candy was ever caught.
  function freshSave() { return { stars: [], plays: 0, candy: 0, best: 0 }; }
  function unlocked(save, li) { return li === 0 || (save.stars[li - 1] || 0) > 0; }
  function finishRun(save, r) {
    save.plays++;
    save.candy += r.candies;
    var before = save.stars[r.level] || 0;
    if (r.won && r.stars > before) save.stars[r.level] = r.stars;
    save.best = save.stars.reduce(function (a, b) { return a + (b || 0); }, 0);
    return { newStars: Math.max(0, (save.stars[r.level] || 0) - before), unlockedNext: r.won && before === 0 && r.level + 1 < LEVELS.length };
  }

  var api = {
    SEG: SEG, ROAD: ROAD, EDGE: EDGE, LANES: LANES, LEVELS: LEVELS, CANDY: CANDY, CANDY_NAME: CANDY_NAME, BUMPS: BUMPS,
    BELL_CD: BELL_CD, CATCH: CATCH,
    itemX: itemX, rng: rng, makeTrack: makeTrack, newRun: newRun, steer: steer, bell: bell, tick: tick, gap: gap,
    freshSave: freshSave, unlocked: unlocked, finishRun: finishRun
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
