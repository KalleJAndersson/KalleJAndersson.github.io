/*
 * Sock Line: game rules.
 *
 * No DOM in this file, so Node can load it for tests and the balance bot
 * (tests/rules.test.js, tools/sim.js). The browser loads it as a plain
 * <script> and gets a global `SL`.
 *
 * A day: socks lie rolled up in the basket (face down, like memory cards).
 * Unroll two. A matching pair gets pegged on the line. Get every pair on the
 * line before the rain cloud arrives. One sock each day has no partner: it is
 * the odd sock, and clearing the day adds it to your Lost Sock Collection.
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
    r.int = function (n) { return Math.floor(r() * n); };
    r.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    r.shuffle = function (arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    };
    return r;
  }

  // ---------------------------------------------------------------- socks

  var COLORS = [
    { id: 'red', hex: '#e8605f' }, { id: 'orange', hex: '#f39a4b' },
    { id: 'yellow', hex: '#f5d45e' }, { id: 'green', hex: '#71c46b' },
    { id: 'teal', hex: '#3fb8ad' }, { id: 'blue', hex: '#5b8def' },
    { id: 'purple', hex: '#9d72d8' }, { id: 'pink', hex: '#f28fc1' },
    { id: 'grey', hex: '#a3abb5' }, { id: 'navy', hex: '#3a4d82' }
  ];
  var ACCENTS = [
    { id: 'white', hex: '#fbfaf5' }, { id: 'charcoal', hex: '#363645' }, { id: 'mustard', hex: '#e2b53e' }
  ];
  var PATTERNS = ['plain', 'stripes', 'dots', 'zigzag', 'hearts', 'argyle'];
  var LENGTHS = ['ankle', 'crew', 'knee'];
  var ATTRS = { color: COLORS.map(function (c) { return c.id; }), accent: ACCENTS.map(function (a) { return a.id; }), pattern: PATTERNS, length: LENGTHS };

  function lookKey(l) { return l.color + '|' + l.accent + '|' + l.pattern + '|' + l.length; }

  function randomLook(r) {
    return { color: r.pick(ATTRS.color), accent: r.pick(ATTRS.accent), pattern: r.pick(PATTERNS), length: r.pick(LENGTHS) };
  }

  /** A sock that differs from `base` in exactly one thing. */
  function lookalike(base, r) {
    var keys = ['color', 'accent', 'pattern', 'length'];
    var k = r.pick(keys);
    var opts = ATTRS[k].filter(function (v) { return v !== base[k]; });
    var l = { color: base.color, accent: base.accent, pattern: base.pattern, length: base.length };
    l[k] = r.pick(opts);
    return l;
  }

  // ---------------------------------------------------------------- the week

  var DAYS = [
    { name: 'Monday', pairs: 5, odd: 1, note: 'A gentle breeze. Easy does it.' },
    { name: 'Tuesday', pairs: 6, odd: 1, note: 'A few socks look alike. Look closely.' },
    { name: 'Wednesday', pairs: 7, odd: 1, note: 'Windy! Gusts roll socks around the basket.' },
    { name: 'Thursday', pairs: 8, odd: 1, note: 'Lots of near-twins today.' },
    { name: 'Friday', pairs: 9, odd: 1, note: 'Big load before the weekend.' },
    { name: 'Saturday', pairs: 10, odd: 2, note: 'Two odd socks are hiding in there.' },
    { name: 'Sunday', pairs: 11, odd: 1, note: 'The whole family washed their socks.' }
  ];

  // 20 Dec (Kalle: "more levels, and more things happening when you answer wrong, like the
  // socks swapping places"). Every week is a season with its own mischief after a wrong pair:
  //   kitten: bats two rolled-up socks into each other's places
  //   magpie: a row of rolled-up socks hops one place along
  //   thunder: the rain cloud jumps 2 seconds closer
  // Baskets also grow a pair a week (one extra pair from week 2, the basket holds 25).
  var SEASONS = [
    { name: 'Spring wash', icon: '🌸', mischief: [], note: 'From Thursday a kitten pounces on your slips.' },
    { name: 'Kitten week', icon: '🐈', mischief: ['kitten'], note: 'Every wrong pair, the kitten swaps two socks.' },
    { name: 'Magpie week', icon: '🐦', mischief: ['magpie'], note: 'Every wrong pair, the magpie hops a row along.' },
    { name: 'Storm week', icon: '⛈️', mischief: ['thunder', 'kitten'], note: 'Wrong pairs bring thunder (and the kitten).' },
    { name: 'Chaos week', icon: '🌀', mischief: ['kitten', 'magpie', 'thunder'], note: 'Anything can happen after a wrong pair.' }
  ];
  function season(week) { return SEASONS[Math.min(week, SEASONS.length) - 1]; }

  function dayInfo(week, day) {
    var d = DAYS[day];
    var hard = week - 1;                          // 0 in week 1
    var se = season(week);
    return {
      name: d.name, note: d.note,
      season: se.name, seasonIcon: se.icon, seasonNote: se.note,
      // week 1: only slips (memory mistakes) from Thursday, and only the kitten
      mischief: week === 1 ? (day >= 3 ? ['kitten'] : []) : se.mischief,
      mischiefOnSlipOnly: week === 1,
      pairs: d.pairs + Math.min(1, hard), odd: d.odd,
      lookalike: Math.min(0.85, [0, 0.25, 0.35, 0.5, 0.5, 0.55, 0.6][day] + 0.15 * hard),
      gusts: day >= 2 || hard > 0,
      gustEvery: Math.max(7, 14 - day - 2 * hard),
      rainTime: Math.round((25 + 7 * (d.pairs + Math.min(1, hard))) * Math.max(0.7, Math.pow(0.92, hard)))
    };
  }

  function gridCols(n) { return n <= 12 ? 3 : n <= 16 ? 4 : 5; }

  /** Build the socks for one day. Pairs share a `pair` number, odd socks have pair -1. */
  function makeSocks(info, r) {
    var used = {}, looks = [];
    function fresh(l) { var k = lookKey(l); if (used[k]) return false; used[k] = true; looks.push(l); return true; }
    var guard = 0;
    while (looks.length < info.pairs && guard++ < 1000) {
      var l = looks.length && r() < info.lookalike ? lookalike(r.pick(looks), r) : randomLook(r);
      fresh(l);
    }
    var socks = [], id = 0;
    looks.forEach(function (l, i) {
      socks.push({ id: id++, look: l, pair: i });
      socks.push({ id: id++, look: l, pair: i });
    });
    // Odd socks: from Tuesday on, the odd sock is a sneaky near-twin of a real pair.
    for (var o = 0; o < info.odd; o++) {
      var ol, g = 0;
      do {
        ol = info.lookalike > 0 ? lookalike(r.pick(looks), r) : randomLook(r);
      } while (used[lookKey(ol)] && g++ < 200);
      used[lookKey(ol)] = true;
      socks.push({ id: id++, look: ol, pair: -1 });
    }
    return socks;
  }

  // ---------------------------------------------------------------- one day

  // expert (22 Dec): the rain comes sooner, more near-twins, double points
  function newDay(week, day, seed, expert) {
    var r = rng(seed);
    var info = dayInfo(week, day);
    if (expert) {
      info.rainTime = Math.round(info.rainTime * 0.8);
      info.lookalike = Math.min(0.9, info.lookalike + 0.3);
    }
    var socks = makeSocks(info, r);
    var cells = r.shuffle(socks.map(function (s) { return s.id; }));
    return {
      week: week, day: day, info: info, seed: seed, expert: !!expert,
      socks: socks,          // by id
      cells: cells,          // cell index -> sock id
      up: [],                // sock ids currently face up (0, 1 or 2)
      seen: {},              // sock id -> true once it has been face up
      pegged: [],            // pair numbers in the order they went on the line
      done: {},              // sock id -> true when pegged
      time: 0, rainTime: info.rainTime,
      nextGust: info.gusts ? info.gustEvery : Infinity,
      streak: 0, bestStreak: 0, score: 0,
      flips: 0, slips: 0, misses: 0,
      over: false, cleared: false,
      r: r
    };
  }

  function partnerOf(s, id) {
    var me = s.socks[id];
    if (me.pair < 0) return null;
    for (var i = 0; i < s.socks.length; i++) if (s.socks[i].pair === me.pair && i !== id) return i;
    return null;
  }

  function matchPoints(streak) { return 10 * Math.min(5, 1 + streak); }

  /**
   * Tap a basket cell. Returns what happened:
   *  { type: 'ignored' } | { type: 'first', id } |
   *  { type: 'match', ids, pair, points } | { type: 'mismatch', ids, slip }
   * After a mismatch the two socks stay up until `rollBack` is called.
   */
  function flip(s, cell) {
    if (s.over) return { type: 'ignored' };
    var id = s.cells[cell];
    if (id == null || s.done[id] || s.up.indexOf(id) >= 0 || s.up.length >= 2) return { type: 'ignored' };
    s.up.push(id);
    s.flips++;
    if (s.up.length === 1) { s.seen[id] = true; return { type: 'first', id: id }; }

    var a = s.up[0], b = id;
    s.seen[b] = true;
    if (s.socks[a].pair >= 0 && s.socks[a].pair === s.socks[b].pair) {
      s.done[a] = s.done[b] = true;
      s.up = [];
      s.pegged.push(s.socks[a].pair);
      var pts = matchPoints(s.streak);
      s.score += pts;
      s.streak++;
      if (s.streak > s.bestStreak) s.bestStreak = s.streak;
      var ev = { type: 'match', ids: [a, b], pair: s.socks[a].pair, points: pts, streak: s.streak };
      if (pairsLeft(s) === 0) { ev.cleared = true; endDay(s, true); }
      return ev;
    }
    // A slip is a memory mistake: you had already seen where the first sock's
    // partner was, and turned something else. Discovering new socks is never a slip.
    var pa = partnerOf(s, a);
    var slip = pa != null && pa !== b && seenAtStart(s, pa, b);
    s.misses++;
    if (slip) { s.slips++; s.streak = 0; }
    var ev2 = { type: 'mismatch', ids: [a, b], slip: slip };
    if (s.info.mischief.length && (slip || !s.info.mischiefOnSlipOnly)) ev2.mischief = mischief(s, [a, b]);
    return ev2;
  }

  /** Something naughty happens after a wrong pair (see SEASONS). Changes s.cells / s.rainTime. */
  function mischief(s, upIds) {
    var kinds = s.info.mischief, kind = kinds[s.r.int(kinds.length)];
    var free = [];
    for (var c = 0; c < s.cells.length; c++) {
      var id = s.cells[c];
      if (!s.done[id] && upIds.indexOf(id) < 0) free.push(c);
    }
    if (kind === 'thunder') { s.rainTime = Math.max(s.time + 5, s.rainTime - 2); return { type: 'thunder', secs: 2 }; }
    if (kind === 'magpie') {
      // the row with the most rolled-up socks hops one place to the right (the last one wraps round)
      var cols = gridCols(s.cells.length), rows = {}, best = null;
      free.forEach(function (c) { var r = Math.floor(c / cols); (rows[r] = rows[r] || []).push(c); });
      Object.keys(rows).forEach(function (r) { if (rows[r].length >= 2 && (!best || rows[r].length > best.length)) best = rows[r]; });
      if (best) {
        var ids = best.map(function (c) { return s.cells[c]; });
        var moves = [];
        best.forEach(function (c, k) { var to = best[(k + 1) % best.length]; s.cells[to] = ids[k]; moves.push([c, to]); });
        return { type: 'magpie', moves: moves };
      }
      kind = 'kitten';
    }
    if (free.length < 2) return null;
    var i = s.r.int(free.length), j = s.r.int(free.length - 1);
    if (j >= i) j++;
    var a = free[i], b = free[j], t = s.cells[a];
    s.cells[a] = s.cells[b]; s.cells[b] = t;
    return { type: 'kitten', moves: [[a, b], [b, a]] };
  }

  function seenAtStart(s, id, justTurned) { return id !== justTurned && !!s.seen[id]; }

  function rollBack(s) { s.up = []; }

  function pairsLeft(s) { return s.info.pairs - s.pegged.length; }

  /** Advance the clock. Returns a list of events: 'gust' (with cells) and 'rain'. */
  function tick(s, dt) {
    var evs = [];
    if (s.over) return evs;
    s.time += dt;
    if (s.time >= s.nextGust) {
      s.nextGust = s.time + s.info.gustEvery;
      var g = gust(s);
      if (g) evs.push({ type: 'gust', cells: g });
    }
    if (s.time >= s.rainTime) { endDay(s, false); evs.push({ type: 'rain' }); }
    return evs;
  }

  /** Wind rolls two face-down socks into each other's places. Returns [cellA, cellB] or null. */
  function gust(s) {
    var free = [];
    for (var c = 0; c < s.cells.length; c++) {
      var id = s.cells[c];
      if (!s.done[id] && s.up.indexOf(id) < 0) free.push(c);
    }
    if (free.length < 3) return null;
    var i = s.r.int(free.length), j = s.r.int(free.length - 1);
    if (j >= i) j++;
    var a = free[i], b = free[j], t = s.cells[a];
    s.cells[a] = s.cells[b]; s.cells[b] = t;
    return [a, b];
  }

  // ---------------------------------------------------------------- powers

  var POWERS = {
    sun: { name: 'Sunny spell', price: 4, desc: 'Pushes the rain back 12 seconds.' },
    peek: { name: 'Peek', price: 5, desc: 'Every sock in the basket unrolls for a moment.' },
    dog: { name: 'Sock dog', price: 7, desc: 'Rex sniffs out a pair and brings it to the line.' }
  };
  var MAX_POWER = 3;

  /** Use a power in a day. Returns an event or null if it can't be used now. */
  function usePower(s, kind) {
    if (s.over) return null;
    if (kind === 'sun') { s.rainTime += 12; return { type: 'sun' }; }
    if (kind === 'peek') {
      if (s.up.length) return null;
      var shown = [];
      s.socks.forEach(function (k) { if (!s.done[k.id]) { s.seen[k.id] = true; shown.push(k.id); } });
      return { type: 'peek', ids: shown };
    }
    if (kind === 'dog') {
      if (s.up.length) return null;
      // Prefer a pair you have not found yet: that's the helpful one.
      var best = null;
      for (var p = 0; p < s.info.pairs; p++) {
        if (s.pegged.indexOf(p) >= 0) continue;
        var ids = s.socks.filter(function (k) { return k.pair === p; }).map(function (k) { return k.id; });
        var known = (s.seen[ids[0]] ? 1 : 0) + (s.seen[ids[1]] ? 1 : 0);
        if (!best || known < best.known) best = { ids: ids, known: known, pair: p };
      }
      if (!best) return null;
      s.done[best.ids[0]] = s.done[best.ids[1]] = true;
      s.pegged.push(best.pair);
      s.score += 10;
      var ev = { type: 'dog', ids: best.ids, pair: best.pair, points: 10 };
      if (pairsLeft(s) === 0) { ev.cleared = true; endDay(s, true); }
      return ev;
    }
    return null;
  }

  // ---------------------------------------------------------------- end of day

  function endDay(s, cleared) {
    if (s.over) return;
    s.over = true;
    s.cleared = cleared;
    s.up = [];
  }

  /**
   * Stars: (1) every pair on the line before the rain, (2) at most one slip,
   * (3) done with at least a third of the time to spare. 2 and 3 need 1.
   */
  function dayResult(s) {
    var left = Math.max(0, s.rainTime - s.time);
    var goals = [
      { text: 'Every pair on the line', ok: s.cleared },
      { text: 'At most 1 slip', ok: s.cleared && s.slips <= 1 },
      { text: 'Done with a third of the time left', ok: s.cleared && left >= s.rainTime / 3 }
    ];
    var stars = goals.filter(function (g) { return g.ok; }).length;
    var timeBonus = s.cleared ? Math.round(left) * 2 : 0;
    var pins = s.pegged.length + 2 * stars;
    return {
      stars: stars, goals: goals, timeLeft: left,
      matchPoints: s.score, timeBonus: timeBonus, starBonus: 25 * stars,
      total: (s.score + timeBonus + 25 * stars) * (s.expert ? 2 : 1),
      pins: pins,
      oddSocks: s.socks.filter(function (k) { return k.pair < 0; }).map(function (k) { return k.look; })
    };
  }

  // ---------------------------------------------------------------- lost sock collection

  var LOST_SOCKS = [
    'Lefty, Last Seen in 2019', 'The Argyle That Got Away', 'Sir Toe-Hole the Brave',
    'The Dryer’s Favourite', 'Half of a Christmas Present', 'Grandpa’s Lucky Sock',
    'The One Under the Bed', 'Mrs. Static Cling', 'The Sock That Went to Sea',
    'Captain Bobble', 'The Mysterious Third Sock', 'Odd Todd',
    'The Hand Puppet Candidate', 'Sole Survivor', 'The Wandering Heel',
    'Leftover Larry', 'Monday’s Only Sock', 'The Sock Drawer Hermit',
    'Pocket Fluff’s Best Friend', 'The Duvet Cover Stowaway', 'Saint Mismatch',
    'The Dog’s Secret Treasure', 'Sock Formerly Known as Pair', 'The Very Last Sock'
  ];

  /** Add odd socks found today. Returns the new entries (name + look). */
  function collect(collection, looks) {
    var added = [];
    looks.forEach(function (look) {
      if (collection.length >= LOST_SOCKS.length) return;
      var entry = { name: LOST_SOCKS[collection.length], look: look };
      collection.push(entry);
      added.push(entry);
    });
    return added;
  }

  // ---------------------------------------------------------------- run (a week, then harder weeks)

  function newRun(seed) {
    return {
      seed: (seed >>> 0) || 1, week: 1, day: 0,
      pins: 0, powers: { sun: 0, peek: 1, dog: 0 },
      score: 0, stars: [], weekStars: 0
    };
  }

  // `tries` changes the basket every time a day is (re)started, so reloading
  // the page mid-day doesn't hand you a basket you already know.
  function daySeed(run) { return (run.seed * 7919 + run.week * 101 + run.day * 13 + (run.tries || 0) * 7717) >>> 0; }

  function startDay(run) { var s = newDay(run.week, run.day, daySeed(run), run.expert); run.tries = (run.tries || 0) + 1; return s; }

  /** Book a finished day into the run. Returns { result, weekDone }. */
  function finishDay(run, s) {
    var res = dayResult(s);
    run.score += res.total;
    run.pins += res.pins;
    run.stars[run.day] = res.stars;
    run.weekStars += res.stars;
    var weekDone = run.day === DAYS.length - 1;
    return { result: res, weekDone: weekDone };
  }

  function nextDay(run) {
    if (run.day === DAYS.length - 1) { run.week++; run.day = 0; run.stars = []; run.weekStars = 0; }
    else run.day++;
  }

  function canBuy(run, kind) { return run.pins >= POWERS[kind].price && run.powers[kind] < MAX_POWER; }
  function buy(run, kind) {
    if (!canBuy(run, kind)) return false;
    run.pins -= POWERS[kind].price;
    run.powers[kind]++;
    return true;
  }

  var SL = {
    rng: rng, COLORS: COLORS, ACCENTS: ACCENTS, PATTERNS: PATTERNS, LENGTHS: LENGTHS,
    DAYS: DAYS, SEASONS: SEASONS, season: season, mischief: mischief, POWERS: POWERS, MAX_POWER: MAX_POWER, LOST_SOCKS: LOST_SOCKS,
    lookKey: lookKey, lookalike: lookalike, dayInfo: dayInfo, gridCols: gridCols, makeSocks: makeSocks,
    newDay: newDay, flip: flip, rollBack: rollBack, tick: tick, gust: gust, partnerOf: partnerOf,
    pairsLeft: pairsLeft, usePower: usePower, dayResult: dayResult, matchPoints: matchPoints,
    collect: collect, newRun: newRun, startDay: startDay, finishDay: finishDay, nextDay: nextDay,
    canBuy: canBuy, buy: buy
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SL;
  else root.SL = SL;
})(this);
