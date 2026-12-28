/* Who Flops First: rules with no DOM (node whoflops/tests/rules.test.js).
 *
 * Every level is a race to disaster. Four people move up four lanes toward a
 * hazard. Their speed (▲ marks), the distance to the hazard, glue patches
 * (half speed), ice (double speed), benches where they nap (💤 stop for a
 * while) and late starts (⏰) are all visible, so a sharp eye can work out who
 * flops first. Some levels ask who flops LAST instead.
 *
 * Once the race is on you get a couple of shoves: tap a runner to push them
 * forward. A shove can rescue a wrong pick, but each one used costs a star.
 *
 * Levels come from a fixed seed, so level 7 is the same for everyone.
 *
 * "Rig the race" (61-80) turns it around: the game says who must flop first (or
 * last), and you put honey, ice and chairs in the lanes to make it happen.
 */
(function (root) {
  'use strict';

  var LEVELS = 60;               // 31-60 (25 Dec 2026): fuller lanes and closer finishes; 1-30 are unchanged
  var RIGS = 20;                 // 61-80 (28 Dec 2026): rig the race yourself; they open after level 3
  var TOTAL = LEVELS + RIGS;
  var RIG_OPENS = 4;             // the level you must have reached
  var LANES = 4;
  var TRACK = 440;               // longest possible run, in stage pixels
  var BASE = 20, STEP = 14;      // px/s at speed 1, extra per speed mark
  var MULT = { slow: 0.5, fast: 2 };
  var NAP = 1.5;                 // seconds asleep on a bench
  var SHOVE = 32;                // px a shove pushes someone forward
  var SHOVES = 2;                // shoves per level
  var DT = 1 / 120;

  var THEMES = [
    { id: 'banana', name: 'Banana Dash', hazard: '🍌', ground: '#5d8c3a', lane: '#6fa246' },
    { id: 'ice', name: 'Thin Ice', hazard: '🕳️', ground: '#9fd3ee', lane: '#c9ecff' },
    { id: 'soap', name: 'Soapy Café', hazard: '🧼', ground: '#c9a27a', lane: '#e2c29c' },
    { id: 'rake', name: 'Garden Party', hazard: '🪵', ground: '#4f7d33', lane: '#63963f' },
    { id: 'skate', name: 'Skate Park', hazard: '🪨', ground: '#8a8f99', lane: '#a5abb5' }
  ];
  var FOLKS = ['🧑', '👵', '🧔', '👩‍🦰', '🧒', '👴', '🤵', '👩‍🍳', '🧑‍🎤', '🦸', '🧙', '🤠'];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function speedOf(lane) { return BASE + STEP * lane.speed; }
  function multAt(lane, pos) {
    for (var i = 0; i < lane.zones.length; i++) {
      var z = lane.zones[i];
      if (pos >= z.from && pos < z.to) return MULT[z.kind];
    }
    return 1;
  }

  // The stretches of a lane from the start to the hazard, each with its speed multiplier.
  function pieces(lane) {
    var out = [], at = 0;
    lane.zones.slice().sort(function (a, b) { return a.from - b.from; }).forEach(function (z) {
      var from = Math.min(z.from, lane.hazardAt), to = Math.min(z.to, lane.hazardAt);
      if (from > at) out.push({ len: from - at, mult: 1 });
      if (to > from) out.push({ len: to - from, mult: MULT[z.kind] });
      at = Math.max(at, to);
    });
    if (lane.hazardAt > at) out.push({ len: lane.hazardAt - at, mult: 1 });
    return out;
  }

  // Seconds from the whistle until this person hits their hazard (no shoves).
  function flopTime(lane) {
    var v = speedOf(lane);
    return lane.wait + lane.naps.length * NAP + pieces(lane).reduce(function (t, p) { return t + p.len / (v * p.mult); }, 0);
  }

  // What each level may use, by level number (1-based).
  function recipe(n) {
    return {
      mode: n >= 15 && n % 3 === 0 ? 'last' : 'first',
      slow: n >= 3, fast: n >= 5, nap: n >= 9, wait: n >= 12,
      // how much later the runner-up must flop, as a ratio: tight from early on
      margin: Math.max(n > 45 ? 1.03 : n > 30 ? 1.04 : 1.03, 1.16 - n * 0.006),
      // how much wider the gap may be: from level 31 it is always close, from 46 closer still
      room: n > 45 ? 0.04 : n > 30 ? 0.06 : 0.2,
      full: n > 30
    };
  }

  function makeLevel(n) {
    if (n > LEVELS) return makeRig(n);
    var rand = rng(4242 + n * 7919), rc = recipe(n);
    var theme = THEMES[(n - 1) % THEMES.length];
    var lanes, times, order, tries = 0, ok;
    function pick(arr) { return arr.splice(Math.floor(rand() * arr.length), 1)[0]; }
    do {
      tries++;
      var pool = FOLKS.slice();
      lanes = [];
      for (var i = 0; i < LANES; i++) {
        var hazardAt = Math.round(260 + rand() * (TRACK - 260));
        var lane = { who: pick(pool), speed: 1 + Math.floor(rand() * 4), hazardAt: hazardAt, zones: [], naps: [], wait: 0 };
        var kinds = [];
        if (rc.slow && rand() < (rc.full ? 0.8 : 0.6)) kinds.push('slow');
        if (rc.fast && rand() < (rc.full ? 0.75 : 0.55)) kinds.push('fast');
        if (rc.slow && n >= 7 && rand() < 0.35) kinds.push(rand() < 0.5 ? 'slow' : 'fast');
        var slot = hazardAt / Math.max(1, kinds.length);
        kinds.forEach(function (kind, k) {
          var len = Math.round(40 + rand() * Math.max(0, Math.min(90, slot - 60)));
          var from = Math.round(20 + k * slot + rand() * Math.max(0, slot - len - 30));
          if (from + len < hazardAt - 16) lane.zones.push({ from: from, to: from + len, kind: kind });
        });
        if (rc.nap && rand() < (rc.full ? 0.6 : 0.4)) {
          var at = Math.round(60 + rand() * (hazardAt - 120));
          if (multAt(lane, at) === 1) lane.naps.push(at);
        }
        if (rc.wait && rand() < (rc.full ? 0.5 : 0.35)) lane.wait = 1 + Math.floor(rand() * 2);
        lanes.push(lane);
      }
      times = lanes.map(flopTime);
      order = times.map(function (t, k) { return k; }).sort(function (a, b) { return times[a] - times[b]; });
      var gap = rc.mode === 'first' ? times[order[1]] / times[order[0]] : times[order[3]] / times[order[2]];
      ok = gap >= rc.margin && gap < rc.margin + rc.room && !(rc.full && times[order[0]] < 3.5);
      // No giveaways: the answer is never simply the nearest hazard or the fastest runner.
      if (ok && n > 1) {
        var target = rc.mode === 'first' ? order[0] : order[3];
        var dist = lanes.map(function (l) { return l.hazardAt; }), spd = lanes.map(function (l) { return l.speed; });
        var near = rc.mode === 'first' ? Math.min.apply(null, dist) : Math.max.apply(null, dist);
        var fast = rc.mode === 'first' ? Math.max.apply(null, spd) : Math.min.apply(null, spd);
        if (dist[target] === near || spd[target] === fast) ok = false;
      }
    } while (!ok && tries < 20000);
    // Shuffle the lanes so the answer can sit in any of them.
    for (var j = lanes.length - 1; j > 0; j--) { var k = Math.floor(rand() * (j + 1)), tmp = lanes[j]; lanes[j] = lanes[k]; lanes[k] = tmp; }
    times = lanes.map(flopTime);
    order = times.map(function (t, k) { return k; }).sort(function (a, b) { return times[a] - times[b]; });
    return {
      n: n, theme: theme, mode: rc.mode, lanes: lanes, times: times,
      answer: rc.mode === 'first' ? order[0] : order[3]
    };
  }

  // ---------- rig the race ----------
  var SPOT = 70;                 // px of lane that a placed thing takes up
  // The first free stretch of a lane where something can be put, or -1.
  function spotIn(lane) {
    var taken = lane.zones.concat(lane.naps.map(function (at) { return { from: at - 22, to: at + 22 }; }));
    for (var from = 60; from + SPOT < lane.hazardAt - 30; from += 5) {
      if (taken.every(function (z) { return from + SPOT + 6 <= z.from || from - 6 >= z.to; })) return from;
    }
    return -1;
  }
  // The lanes with things put in them. placed[k] is the lane of thing k, or -1.
  function rigged(base, things, placed) {
    return base.map(function (l, i) {
      var c = { who: l.who, speed: l.speed, hazardAt: l.hazardAt, wait: l.wait, spot: l.spot, zones: l.zones.slice(), naps: l.naps.slice() };
      things.forEach(function (kind, k) {
        if (placed[k] !== i) return;
        if (kind === 'nap') c.naps.push(l.spot + SPOT / 2); else c.zones.push({ from: l.spot, to: l.spot + SPOT, kind: kind });
      });
      return c;
    });
  }
  // Every way to put the things in the lanes, one per lane at most, some left out.
  function placings(n) {
    var out = [];
    (function next(p) {
      if (p.length === n) { out.push(p); return; }
      for (var l = -1; l < LANES; l++) if (l < 0 || p.indexOf(l) < 0) next(p.concat(l));
    })([]);
    return out;
  }
  // Who flops first (or last), and by how much, as a ratio to the runner-up.
  function verdict(lanes, mode) {
    var t = lanes.map(flopTime), o = t.map(function (x, k) { return k; }).sort(function (a, b) { return t[a] - t[b]; });
    return mode === 'first' ? { who: o[0], gap: t[o[1]] / t[o[0]] } : { who: o[3], gap: t[o[3]] / t[o[2]] };
  }
  function rigRecipe(k) {
    return {
      things: k < 3 ? 1 : k < 9 ? 2 : 3, mode: k >= 6 && k % 3 === 0 ? 'last' : 'first',
      kinds: k < 4 ? ['slow', 'fast'] : ['slow', 'fast', 'nap'],
      zones: k < 5 ? 0 : k < 11 ? 0.35 : 0.6, nap: k < 13 ? 0 : 0.3, wait: k < 8 ? 0 : 0.35,
      most: k < 9 ? 2 : k < 15 ? 3 : 2           // ways that work, at most
    };
  }
  function makeRig(n) {
    var k = n - LEVELS, rand = rng(90210 + k * 6101), rc = rigRecipe(k), ways = placings(rc.things);
    for (var tries = 0; tries < 60000; tries++) {
      var pool = FOLKS.slice(), base = [], things = [], i;
      for (i = 0; i < LANES; i++) {
        var hazardAt = Math.round(250 + rand() * 135);
        var lane = { who: pool.splice(Math.floor(rand() * pool.length), 1)[0], speed: 1 + Math.floor(rand() * 4), hazardAt: hazardAt, zones: [], naps: [], wait: 0 };
        if (rand() < rc.zones) { var len = Math.round(40 + rand() * 50), from = Math.round(24 + rand() * (hazardAt - len - 60)); lane.zones.push({ from: from, to: from + len, kind: rand() < 0.5 ? 'slow' : 'fast' }); }
        if (rand() < rc.nap) { var at = Math.round(60 + rand() * (hazardAt - 120)); if (multAt(lane, at) === 1) lane.naps.push(at); }
        if (rand() < rc.wait) lane.wait = 1 + Math.floor(rand() * 2);
        lane.spot = spotIn(lane);
        base.push(lane);
      }
      for (i = 0; i < rc.things; i++) things.push(rc.kinds[Math.floor(rand() * rc.kinds.length)]);
      var target = Math.floor(rand() * LANES);
      if (base.some(function (l) { return l.spot < 0; }) || Math.min.apply(null, base.map(flopTime)) < 3.5) continue;
      var good = ways.filter(function (p) { return verdict(rigged(base, things, p), rc.mode).who === target; });
      // Every thing is needed, only a few ways work, and at least one of them is a clear win.
      if (!good.length || good.length > rc.most || good.some(function (p) { return p.indexOf(-1) >= 0; })) continue;
      var clear = good.filter(function (p) { return verdict(rigged(base, things, p), rc.mode).gap >= 1.03; });
      if (!clear.length) continue;
      return { n: n, rig: true, theme: THEMES[(n - 1) % THEMES.length], mode: rc.mode, base: base, things: things, target: target, answer: target,
        lanes: rigged(base, things, things.map(function () { return -1; })), solution: clear[0] };
    }
    throw new Error('no rig level ' + n);
  }

  // ---------- the race, step by step (shoves change it) ----------
  function newRace(level) {
    return {
      level: level, t: 0, acc: 0, shoves: SHOVES, used: 0, flops: [],
      runners: level.lanes.map(function () { return { pos: 0, napUntil: -1, napped: [], flopT: -1, started: false }; })
    };
  }
  function stepRace(race) {
    race.t += DT;
    race.level.lanes.forEach(function (l, i) {
      var r = race.runners[i];
      if (r.flopT >= 0 || (race.t < l.wait && !r.started) || race.t < r.napUntil) return;
      var next = r.pos + speedOf(l) * multAt(l, r.pos) * DT;
      for (var k = 0; k < l.naps.length; k++) {
        if (r.napped.indexOf(k) < 0 && r.pos < l.naps[k] && next >= l.naps[k]) {
          r.napped.push(k); next = l.naps[k]; r.napUntil = race.t + NAP;
        }
      }
      r.pos = next;
      if (r.pos >= l.hazardAt) { r.pos = l.hazardAt; r.flopT = race.t; race.flops.push(i); }
    });
  }
  function over(race) { return race.flops.length === LANES; }
  function tick(race, dt) {
    race.acc += dt;
    // The clock goes on when everyone has flopped: the last flop plays out, then the result shows.
    while (race.acc >= DT) { if (over(race)) race.t += DT; else stepRace(race); race.acc -= DT; }
    return race;
  }
  // The level's answer as the race actually went (-1 while not known yet).
  function outcome(race) {
    if (race.level.mode === 'first') return race.flops.length ? race.flops[0] : -1;
    return over(race) ? race.flops[LANES - 1] : -1;
  }
  // Push someone forward. A shove wakes a napper and gets a late starter going.
  function shove(race, i) {
    var r = race.runners[i], l = race.level.lanes[i];
    if (!r || r.flopT >= 0 || race.shoves <= 0 || over(race)) return false;
    race.shoves--; race.used++;
    r.pos = Math.min(l.hazardAt, r.pos + SHOVE);
    r.napUntil = -1; r.started = true;
    if (r.pos >= l.hazardAt) { r.flopT = race.t; race.flops.push(i); }
    return true;
  }

  // In "rig the race" every race that went wrong costs a star, just like a shove.
  function starsFor(right, used) { return right ? Math.max(1, 3 - used) : 0; }

  function freshSave() { return { unlocked: 1, stars: {}, plays: 0, rig: LEVELS + 1 }; }
  function rigOpen(save) { return save.unlocked >= RIG_OPENS; }
  // A save from when there were fewer levels: whoever had passed the last one can go on.
  function grow(save) {
    while (save.unlocked < LEVELS && save.stars[save.unlocked]) save.unlocked++;
    save.done = !!save.stars[LEVELS];
    save.rig = save.rig || LEVELS + 1;
    return save;
  }
  function finishLevel(save, level, right, used) {
    save.plays++;
    if (right) {
      save.stars[level.n] = Math.max(save.stars[level.n] || 0, starsFor(true, used));
      if (level.rig) save.rig = Math.min(TOTAL, Math.max(save.rig || 0, level.n + 1));
      else save.unlocked = Math.min(LEVELS, Math.max(save.unlocked, level.n + 1));
      if (level.n === LEVELS) save.done = true;
    }
    return save;
  }
  function starCount(save) { return Object.keys(save.stars).reduce(function (a, k) { return a + save.stars[k]; }, 0); }

  var api = { LEVELS: LEVELS, RIGS: RIGS, TOTAL: TOTAL, RIG_OPENS: RIG_OPENS, SPOT: SPOT, rigged: rigged, placings: placings, verdict: verdict, rigOpen: rigOpen, LANES: LANES, TRACK: TRACK, THEMES: THEMES, NAP: NAP, SHOVE: SHOVE, SHOVES: SHOVES, DT: DT,
    rng: rng, makeLevel: makeLevel, flopTime: flopTime, pieces: pieces, recipe: recipe, multAt: multAt,
    newRace: newRace, tick: tick, over: over, outcome: outcome, shove: shove, starsFor: starsFor,
    freshSave: freshSave, grow: grow, finishLevel: finishLevel, starCount: starCount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
