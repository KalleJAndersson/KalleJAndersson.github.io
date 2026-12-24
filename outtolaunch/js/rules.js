/* Out to Launch: the rules, no DOM. A burger bar on a space station. Guests show a burger; stack it from the bottom up.
 * step(g, dt) moves time, the rest are the player's taps. Both return what happened, in order. Hearts left are the stars. */
(function (root) {
  'use strict';
  var HEARTS = 3, SLOTS = 3, COOK = 4, BURN = 7.5, FILL = 3.2, WARP = 7, NEED = 4, WARN = 4, BEAM = 4.2;
  // the layers of a burger. BUN is the bottom half, TOP the other; both come out of the same bin
  var BUN = 0, TOP = 1, PATTY = 2, CHEESE = 3, LEAF = 4, TOMATO = 5, RINGS = 6, SLIME = 7, EGG = 8;
  var FILLINGS = [CHEESE, LEAF, TOMATO, RINGS, SLIME, EGG], TYPES = 9, SHIFTER = 9;

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // what a shift brings. pace: how fast guests come and lose patience, 1 is calm (levels.js, from tools/bot.js)
  function plan(n, extra, daily, seed) {
    var z = Math.floor((n - 1) / 6), i = (n - 1) % 6;
    if (daily) return { zone: seed % 5, guests: 20, seats: 4, kinds: 6, big: 3, zero: 21, ufo: 26, shakes: 2, shift: 0.15 };
    if (extra) return { zone: extra === 6 ? 4 : (extra - 1) % 5, guests: 20 + extra, seats: 4, kinds: 6, big: 4, zero: [0, 14, 26, 20, 17, 13][extra - 1], ufo: [13, 0, 15, 19, 20, 14][extra - 1], shakes: extra === 2 ? 0 : 2, shift: extra === 5 ? 0.6 : 0.2 };
    return {
      zone: z, guests: [5, 7, 8, 10, 11, 13][i] + Math.min(7, z * 2), seats: n < 3 ? 2 : n < 11 ? 3 : n < 15 ? 3 + i % 2 : 4, kinds: Math.min(6, 1 + Math.floor(n / 2.4) + (n > 1 ? 1 : 0)), big: n < 3 ? 1 : n < 9 ? 2 : n < 22 ? 3 : 4,
      zero: n < 7 ? 0 : z === 1 ? 20 : z === 2 ? (i % 2 ? 27 : 0) : z === 3 ? (i % 2 ? 0 : 25) : 18, ufo: n < 13 ? 0 : z === 2 ? 17 : z === 3 ? (i % 2 ? 24 : 0) : i % 2 ? 23 : 0,
      shakes: z < 3 ? 0 : i < 2 && z === 3 ? 1 : 2, shift: n < 25 ? 0 : 0.35
    };
  }
  function burger(p, rand, first) {
    var out = [BUN], n = first ? 1 : 1 + Math.floor(rand() * p.big + 0.35), last = -1, k, two = p.big > 2 && rand() < 0.22;
    out.push(PATTY);
    while (n-- > 0) { do k = FILLINGS[Math.floor(rand() * p.kinds)]; while (k === last && p.kinds > 1); if (k !== last) out.push(k); last = k; }
    if (two) out.push(PATTY); else if (rand() < 0.3 && out.length > 2) { k = out[1]; out[1] = out[2]; out[2] = k; }
    out.push(TOP); return out;
  }
  // o: { n, extra, daily, seed, pace }
  function create(o) {
    var p = plan(o.n, o.extra, o.daily, o.seed), rand = rng(o.seed), pace = o.pace || 1, list = [], i, last = -1, t;
    for (i = 0; i < p.guests; i++) {
      do t = Math.floor(rand() * TYPES); while (t === last); last = t; var shift = rand() < p.shift && i > 0, order = burger(p, rand, o.n <= 1 && !o.daily && i < 2);
      list.push({ id: i, type: shift ? SHIFTER : t, order: order, next: shift ? burger(p, rand) : null, shake: p.shakes && rand() < 0.42 ? Math.floor(rand() * p.shakes) : -1, at: 0, got: false, burger: false, beam: 0 });
    }
    list.forEach(function (q) { q.max = q.left = (17 + q.order.length * 2.6 + (q.shake >= 0 ? 3 : 0) + (q.next ? 4 : 0)) / pace * (o.n <= 2 && !o.daily ? 1.6 : 1); });
    var events = [], add = function (what, every) { if (every) for (var at = every * 0.62; at < 400; at += every * (0.85 + rand() * 0.3)) events.push({ e: what, at: at, seat: Math.floor(rand() * 97) }); };
    add('zero', p.zero); add('ufo', p.ufo); events.sort(function (a, b) { return a.at - b.at; });
    return { plan: p, pace: pace, rand: rand, list: list, came: 0, nextAt: 0.4, gap: (p.seats > 3 ? 5.4 : p.seats > 2 ? 6.4 : 8.5) / pace, seats: new Array(p.seats).fill(null), sel: -1, grill: new Array(SLOTS).fill(null), cups: new Array(p.shakes).fill(null),
      floats: [], fid: 0, zero: 0, warn: 0, ufo: null, events: events, time: 0, hearts: HEARTS, served: 0, lost: 0, points: 0, combo: 0, best: 0, charge: 0, warp: 0, warps: 0, slips: 0, caught: 0, shooed: 0, burnt: 0, quick: 0, over: false, won: false };
  }

  function want(q) { return q && !q.burger ? q.order[q.at] : -1; }       // the layer this guest's burger needs next
  function urgent(g, test) { var best = -1; g.seats.forEach(function (q, i) { if (q && (!test || test(q)) && (best < 0 || q.left < g.seats[best].left)) best = i; }); return best; }
  function choose(g) { if (g.sel < 0 || !g.seats[g.sel] || g.seats[g.sel].burger) g.sel = urgent(g, function (q) { return !q.burger; }); }
  function done(g, i, ev) {
    var q = g.seats[i]; if (!q.burger || (q.shake >= 0 && !q.got)) return;
    var part = q.left / q.max, quick = part > 0.5; g.seats[i] = null; if (g.ufo && g.ufo.seat === i) g.ufo.away = true;
    g.served++; g.combo++; g.best = Math.max(g.best, g.combo); var tip = 40 + q.order.length * 10 + Math.round(part * 60) + Math.min(10, g.combo) * 5; g.points += tip;
    if (quick) { g.quick++; if (g.charge < NEED && !g.warp) { g.charge++; if (g.charge === NEED) ev.push({ e: 'charged' }); } }
    ev.push({ e: 'served', seat: i, guest: q, tip: tip, quick: quick }); choose(g);
    if (g.came >= g.list.length && !g.seats.some(Boolean)) { g.over = g.won = true; g.points += 200 * g.hearts; ev.push({ e: 'won' }); }
  }
  function leave(g, i, ev) {
    var q = g.seats[i]; g.seats[i] = null; g.combo = 0; g.lost++; g.hearts--; g.floats = g.floats.filter(function (f) { return f.guest !== q.id; }); ev.push({ e: 'left', seat: i, guest: q });
    if (g.ufo && g.ufo.seat === i) g.ufo.away = true;
    if (g.hearts <= 0) { g.over = true; ev.push({ e: 'lost' }); } else { choose(g); if (g.came >= g.list.length && !g.seats.some(Boolean)) { g.over = g.won = true; g.points += 200 * g.hearts; ev.push({ e: 'won' }); } }
  }
  function put(g, i, k, ev) {
    var q = g.seats[i]; q.at++; ev.push({ e: 'put', seat: i, k: k });
    if (q.next && q.at === 2) { var rest = q.next; q.order = q.order.slice(0, 2).concat(rest.slice(rest.indexOf(PATTY) >= 0 && q.order.slice(0, 2).indexOf(PATTY) >= 0 ? 2 : 1)); q.next = null; ev.push({ e: 'shift', seat: i }); }
    if (q.at >= q.order.length) { q.burger = true; ev.push({ e: 'burger', seat: i }); done(g, i, ev); choose(g); }
  }

  function step(g, dt) {
    var ev = [], slow = g.warp > 0 ? 0.3 : 1, i, q; if (g.over) return ev;
    if (g.warp > 0) { g.warp -= dt; if (g.warp <= 0) { g.warp = 0; ev.push({ e: 'warpoff' }); } }
    dt *= slow; g.time += dt;
    // what the clock brings
    while (g.events.length && g.events[0].at - (g.events[0].e === 'zero' ? WARN : 0) <= g.time) {
      var o = g.events.shift();
      if (o.e === 'zero') { if (!g.zero && !g.warn) { g.warn = WARN; ev.push({ e: 'warn' }); } }
      else if (!g.ufo) { var at = g.seats.map(function (r, j) { return r && !r.burger && r.at > 1 ? j : -1; }).filter(function (j) { return j >= 0; }); if (at.length) { g.ufo = { seat: at[o.seat % at.length], t: 0, away: false }; ev.push({ e: 'ufo', seat: g.ufo.seat }); } else { o.at = g.time + 1.5; g.events.push(o); g.events.sort(function (a, b) { return a.at - b.at; }); } }
    }
    if (g.warn > 0) { g.warn -= dt; if (g.warn <= 0) { g.warn = 0; g.zero = 6.5; g.pull = 0.5; ev.push({ e: 'zero' }); } }
    else if (g.zero > 0) {
      g.zero -= dt; g.pull -= dt;
      if (g.pull <= 0) { g.pull = 1.5; g.seats.forEach(function (r, j) { if (r && !r.burger && r.at > 1 && !(g.ufo && g.ufo.seat === j)) { r.at--; g.floats.push({ id: g.fid++, seat: j, guest: r.id, k: r.order[r.at], left: 5 }); ev.push({ e: 'float', seat: j, k: r.order[r.at] }); } }); }
      if (g.zero <= 0) { g.zero = 0; g.floats = []; ev.push({ e: 'down' }); }
    }
    for (i = g.floats.length - 1; i >= 0; i--) { g.floats[i].left -= dt; if (g.floats[i].left <= 0) g.floats.splice(i, 1); }
    if (g.ufo) {
      g.ufo.t += dt; q = g.seats[g.ufo.seat];
      if (g.ufo.away || !q || q.burger) { g.ufo = null; ev.push({ e: 'ufogone' }); }
      else if (g.ufo.t >= BEAM) { q.at = 0; ev.push({ e: 'stolen', seat: g.ufo.seat }); g.ufo = null; }
    }
    // the grill and the cups; nothing cooks while it floats
    if (!g.zero) g.grill.forEach(function (p, j) { if (!p) return; var was = p.t; p.t += dt; if (was < COOK && p.t >= COOK) ev.push({ e: 'ready', slot: j }); if (was < COOK + BURN && p.t >= COOK + BURN) { g.burnt++; ev.push({ e: 'burnt', slot: j }); } });
    g.cups.forEach(function (p, j) { if (p === null || p >= FILL) return; g.cups[j] = p + dt; if (g.cups[j] >= FILL) ev.push({ e: 'full', cup: j }); });
    // patience, which waits while everything floats
    if (!g.zero) for (i = 0; i < g.seats.length && !g.over; i++) { q = g.seats[i]; if (!q) continue; q.left -= dt; if (q.left <= 0) leave(g, i, ev); }
    if (g.over) return ev;
    g.nextAt -= dt; if (!g.seats.some(Boolean)) g.nextAt = Math.min(g.nextAt, 0.5);
    if (g.nextAt <= 0 && g.came < g.list.length) { i = g.seats.indexOf(null); if (i >= 0) { g.seats[i] = g.list[g.came++]; g.nextAt = g.gap; ev.push({ e: 'came', seat: i }); choose(g); } }
    return ev;
  }

  // ---------- taps ----------
  function select(g, i) { if (!g.seats[i] || g.over) return []; g.sel = i; return [{ e: 'select', seat: i }]; }
  function slip(g, k) { g.combo = 0; g.slips++; var q = g.seats[g.sel]; if (q) q.left = Math.max(0.5, q.left - 1); return [{ e: 'no', k: k, seat: g.sel }]; }
  function add(g, k) {      // a layer from a bin; k is BUN for both halves of the bun
    if (g.over) return []; choose(g); var q = g.seats[g.sel], ev = [], w = want(q); if (w < 0) return [{ e: 'idle', k: k }];
    if (k === BUN && w === TOP) k = TOP; if (w !== k) return slip(g, k);
    put(g, g.sel, k, ev); return ev;
  }
  function raw(g) { var i = g.grill.indexOf(null); if (g.over) return []; if (i < 0) return [{ e: 'fullgrill' }]; g.grill[i] = { t: 0 }; return [{ e: 'raw', slot: i }]; }
  function flip(g, i) {      // a tap on the grill: burnt goes in the bin, done goes on the burger
    var p = g.grill[i], ev = []; if (!p || g.over) return []; if (p.t >= COOK + BURN) { g.grill[i] = null; return [{ e: 'binned', slot: i }]; } if (p.t < COOK) return [{ e: 'pink', slot: i }];
    choose(g); var s = want(g.seats[g.sel]) === PATTY ? g.sel : urgent(g, function (q) { return want(q) === PATTY; }); if (s < 0) return [{ e: 'nobody', slot: i }];
    g.grill[i] = null; ev.push({ e: 'patty', slot: i, seat: s }); put(g, s, PATTY, ev); return ev;
  }
  function cup(g, c) {
    var ev = []; if (g.over || c >= g.cups.length) return []; if (g.cups[c] === null) { g.cups[c] = 0; return [{ e: 'pour', cup: c }]; } if (g.cups[c] < FILL) return [];
    var s = urgent(g, function (q) { return q.shake === c && !q.got; }); if (s < 0) return [{ e: 'nobody', cup: c }];
    g.cups[c] = null; g.seats[s].got = true; ev.push({ e: 'shake', seat: s, cup: c }); done(g, s, ev); return ev;
  }
  function grab(g, id) {      // a layer in the air: back where it came from, if that is still what is missing
    var f = g.floats.filter(function (r) { return r.id === id; })[0], ev = []; if (!f || g.over) return []; g.floats.splice(g.floats.indexOf(f), 1); var q = g.seats[f.seat];
    if (!q || q.id !== f.guest || want(q) !== f.k) return [{ e: 'missed', id: id, k: f.k }]; g.caught++; ev.push({ e: 'caught', id: id, seat: f.seat, k: f.k }); put(g, f.seat, f.k, ev); return ev;
  }
  function shoo(g) { if (!g.ufo || g.over) return []; var s = g.ufo.seat; g.ufo = null; g.shooed++; g.points += 20; return [{ e: 'shoo', seat: s }]; }
  function warp(g) { if (g.over || g.charge < NEED || g.warp) return []; g.charge = 0; g.warp = WARP; g.warps++; return [{ e: 'warp' }]; }

  var api = { HEARTS: HEARTS, SLOTS: SLOTS, COOK: COOK, BURN: BURN, FILL: FILL, WARP: WARP, NEED: NEED, WARN: WARN, BEAM: BEAM, BUN: BUN, TOP: TOP, PATTY: PATTY, CHEESE: CHEESE, LEAF: LEAF, TOMATO: TOMATO, RINGS: RINGS, SLIME: SLIME, EGG: EGG, FILLINGS: FILLINGS, SHIFTER: SHIFTER,
    plan: plan, create: create, step: step, want: want, urgent: urgent, select: select, add: add, raw: raw, flip: flip, cup: cup, grab: grab, shoo: shoo, warp: warp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
