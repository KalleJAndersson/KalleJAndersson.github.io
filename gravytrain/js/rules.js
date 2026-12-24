/* The Gravy Train: the rules, no DOM. A restaurant on a train. Cook, plate up and serve before anyone gives up.
 * The clock is the journey: stations bring a crowd, curves slide the plates one place along the counter (the one at
 * the edge falls), tunnels hide the orders, and a cow on the line gives everyone a breather. */
(function (root) {
  'use strict';
  var SLOTS = 4, HEARTS = 3, SWEETS = 5;      // SWEETS: quick servings that fill the gravy boat
  // cook: seconds until done; keep: seconds from done to burnt
  var MAINS = { sausage: { cook: 4.5, keep: 8 }, egg: { cook: 2.6, keep: 5 }, pie: { cook: 7, keep: 12 }, fish: { cook: 3.8, keep: 6 } };
  var SIDES = ['mash', 'peas', 'carrots'], TEA = 3.2, CUPS = 3, GUESTS = 10;
  var BRAKE = 3, STOP = 1.6, START = 2, COW = 5;

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function plan(n, extra, daily) {
    var region = daily ? 0 : extra ? 4 : Math.floor((n - 1) / 6), k = daily ? 18 : extra ? 28 + extra * 2.4 : n;
    return {
      mains: daily ? ['sausage', 'egg', 'fish'] : extra ? [['sausage', 'egg', 'pie'], ['egg', 'fish', 'pie']][extra % 2] : [['sausage'], ['sausage', 'egg'], ['sausage', 'pie'], ['egg', 'fish'], ['fish', 'pie', 'sausage']][region].slice(0, region === 1 && n < 8 ? 1 : 3),
      sides: SIDES.slice(0, n && n < 3 ? 1 : k < 10 ? 2 : 3), tea: k > 12, seats: n && n < 2 ? 2 : k < 6 ? 3 : 4, pans: k < 4 ? 2 : k < 16 ? 3 : 4,
      guests: Math.round(n && n < 3 ? 3 + n * 2 : 8 + k * 0.42), gap: Math.max(2.9, 6.8 - k * 0.122), wait: Math.max(21, 33 - k * 0.4),
      stations: n && n < 3 ? 0 : k < 14 ? 1 : k < 26 ? 2 : 3, curves: n && n < 5 ? 0 : k < 12 ? 2 : k < 24 ? 3 : 4, tunnels: n && n < 11 ? 0 : k < 22 ? 1 : 2, cows: k > 14 && Math.round(k) % 3 !== 0 ? 1 : 0
    };
  }
  // o: { n, extra, daily, seed }
  function create(o) {
    var p = plan(o.n, o.extra, o.daily), rand = rng(o.seed), i, j, t = 1.2, line = [], guests = [], last = [];
    // who comes, and when: one by one, and a crowd at each station
    var crowd = p.stations ? Math.min(3, p.seats - 1) : 0, single = p.guests - crowd * p.stations, part = Math.ceil(single / (p.stations + 1)), left = single;
    function guest(at) {
      var who; do { who = Math.floor(rand() * GUESTS); } while (last.indexOf(who) >= 0); last = last.slice(-3).concat(who);
      var main = p.mains[Math.floor(rand() * p.mains.length)], pool = p.sides.slice(), sides = [], m = Math.min(pool.length, o.n === 1 ? 1 : 1 + (rand() < 0.45 ? 1 : 0) + (rand() < 0.12 ? 1 : 0));
      if (rand() < 0.1 && o.n > 6) m = 0;
      for (var q = 0; q < m; q++) sides.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
      var tea = p.tea && rand() < 0.42;
      guests.push({ at: at, who: who, main: main, sides: sides.sort(), plate: true, tea: tea, hadTea: false, wait: p.wait + (tea ? 3 : 0) + (sides.length > 1 ? 2 : 0), max: 0 });
    }
    for (i = 0; i <= p.stations; i++) {
      for (j = 0; j < part && left > 0; j++, left--) { guest(t); t += p.gap * (0.75 + rand() * 0.5); }
      if (i < p.stations) { t += BRAKE; line.push({ k: 'station', at: t, end: t + STOP }); for (j = 0; j < crowd; j++) guest(t + 0.4 + j * 0.4); t += STOP + START + p.gap * 1.4; }
    }
    var end = t + 4;
    // the rest of the line goes where there is room, never on top of each other
    function spot(len, from) {
      for (var tries = 0; tries < 300; tries++) {
        var a = from + rand() * (end - from - len - 4), ok = line.every(function (e) { var pad = tries > 200 ? 1 : 2.4, brake = e.k === 'station' || e.k === 'cow' ? BRAKE : 0; return a + len + pad < e.at - brake || a > e.end + START + pad; });
        if (ok) return a;
      }
      return -1;
    }
    function put(k, len, more) { var a = spot(len + (k === 'cow' ? BRAKE : 0), 7); if (a < 0) return; if (k === 'cow') a += BRAKE; line.push({ k: k, at: a, end: a + len, dir: more }); }
    for (i = 0; i < p.cows; i++) put('cow', COW);
    for (i = 0; i < p.tunnels; i++) put('tunnel', 5.5);
    for (i = 0; i < p.curves; i++) put('curve', 1.6, (i + o.seed) % 2 ? 1 : -1);
    line.sort(function (a, b) { return a.at - b.at; });
    var g = { plan: p, line: line, end: end, t: 0, clock: 0, coming: guests, door: [], seats: [], pans: [], plates: [], cups: p.tea ? 1 : 0, brew: 0, gravy: 0, pours: 0, hearts: HEARTS, total: guests.length, served: 0, points: 0, broken: 0, quick: 0, over: false, won: false, ev: [], id: 1 };
    for (i = 0; i < p.seats; i++) g.seats.push(null); for (i = 0; i < p.pans; i++) g.pans.push(null); for (i = 0; i < SLOTS; i++) g.plates.push(null);
    return g;
  }

  // ---------- the journey ----------
  function now(g, k) { for (var i = 0; i < g.line.length; i++) { var e = g.line[i]; if (e.k === k && g.t >= e.at && g.t < e.end) return e; } return null; }
  function speed(g) {      // 0 to 1
    for (var i = 0; i < g.line.length; i++) {
      var e = g.line[i]; if (e.k !== 'station' && e.k !== 'cow') continue;
      if (g.t >= e.at - BRAKE && g.t < e.at) return (e.at - g.t) / BRAKE;
      if (g.t >= e.at && g.t < e.end) return 0;
      if (g.t >= e.end && g.t < e.end + START) return (g.t - e.end) / START;
    }
    return 1;
  }
  // How far the middle of something that is at the window at e.at still has to go, in seconds at full speed.
  function away(g, e) { var d; if (g.t < e.at) { d = e.at - g.t; return d < BRAKE ? d * d / (2 * BRAKE) : BRAKE / 2 + (d - BRAKE); } if (g.t < e.end) return 0; d = g.t - e.end; return d < START ? -d * d / (2 * START) : -(START / 2 + d - START); }
  function idle(g) { return !g.door.length && !g.seats.some(Boolean); }

  function tick(g, dt) {
    if (g.over) return;
    g.clock += dt;
    var was = g.t, cow = now(g, 'cow'), rush = idle(g) && g.served + (HEARTS - g.hearts) > 0; g.t += dt * (rush ? 4 : 1);
    g.line.forEach(function (e) {
      if (was < e.at && g.t >= e.at) { g.ev.push({ e: e.k, dir: e.dir }); if (e.k === 'curve') slide(g, e.dir); }
      if (e.k === 'curve' && was < e.at - 3 && g.t >= e.at - 3) g.ev.push({ e: 'warn', dir: e.dir });
    });
    while (g.coming.length && g.coming[0].at <= g.t) g.door.push(g.coming.shift());
    g.seats.forEach(function (s, i) {
      if (s && s.gone > 0) { s.gone -= dt; if (s.gone <= 0) g.seats[i] = null; return; }
      if (!s && g.door.length) { var q = g.door.shift(); q.max = q.wait; q.id = g.id++; q.sat = 0; g.seats[i] = q; g.ev.push({ e: 'sit', seat: i }); return; }
      if (!s) return;
      s.sat += dt;
      if (cow) return;                      // everyone looks at the cow
      s.wait -= dt;
      if (s.wait <= 0) { g.hearts--; s.gone = 0.8; s.angry = true; g.ev.push({ e: 'left', seat: i }); if (g.hearts <= 0) { g.over = true; g.ev.push({ e: 'lost' }); } }
    });
    g.pans.forEach(function (q, i) { if (!q) return; var m = MAINS[q.k], b = q.t; q.t += dt; if (b < m.cook && q.t >= m.cook) g.ev.push({ e: 'done', pan: i }); if (b < m.cook + m.keep && q.t >= m.cook + m.keep) g.ev.push({ e: 'burnt', pan: i }); });
    if (g.plan.tea && g.cups < CUPS) { g.brew += dt; if (g.brew >= TEA) { g.brew = 0; g.cups++; g.ev.push({ e: 'tea' }); } }
    if (!g.over && !g.coming.length && !g.door.length && !g.seats.some(Boolean)) { g.over = true; g.won = true; g.points += 200 * g.hearts; g.ev.push({ e: 'won' }); }
  }
  function slide(g, dir) {
    var out = [null, null, null, null];
    g.plates.forEach(function (p, i) { if (!p) return; var to = i + dir; if (to < 0 || to >= SLOTS) { g.broken++; g.ev.push({ e: 'crash', plate: p, slot: i, dir: dir }); } else out[to] = p; });
    g.plates = out;
  }

  // ---------- orders ----------
  function here(s) { return s && !(s.gone > 0); }
  function fits(p, s) { return here(s) && s.plate && (!p.main || p.main === s.main) && p.sides.every(function (x) { return s.sides.indexOf(x) >= 0; }); }
  function matches(p, s) { return !!p && fits(p, s) && p.main === s.main && p.sides.length === s.sides.length; }
  // How well a set of plates covers the orders: as many plates as possible that somebody is waiting for.
  function cover(plates, seats) {
    var best = 0;
    (function next(i, used, sum) {
      if (i === plates.length) { best = Math.max(best, sum); return; }
      next(i + 1, used, sum); if (!plates[i]) return;
      seats.forEach(function (s, j) { if (!(used & 1 << j) && fits(plates[i], s)) next(i + 1, used | 1 << j, sum + 100 + plates[i].sides.length * 4 + (plates[i].main ? 6 : 0) + (1 - s.wait / s.max) * 3); });
    })(0, 0, 0);
    return best;
  }
  function room(g) { var o = [1, 2, 0, 3]; for (var i = 0; i < 4; i++) if (!g.plates[o[i]]) return o[i]; return -1; }
  // Puts a main or a side where it helps the most: on a plate someone waits for, else on a new plate. Returns the slot or -1.
  function plateUp(g, main, side) {
    var base = cover(g.plates, g.seats), best = -1, score = -1, i;
    for (i = 0; i < SLOTS; i++) {
      var p = g.plates[i]; if (!p || (main && p.main) || (side && p.sides.indexOf(side) >= 0)) continue;
      var q = { main: main || p.main, sides: side ? p.sides.concat(side) : p.sides }, all = g.plates.slice(); all[i] = q;
      var c = cover(all, g.seats); if (c >= base && c > score) { score = c; best = i; }
    }
    var to = room(g);
    if (to >= 0) { var plus = g.plates.slice(); plus[to] = { main: main || '', sides: side ? [side] : [] }; var d = cover(plus, g.seats); if (d > score + 50 || (best < 0 && d >= base)) { score = d; best = to; } }
    if (best < 0) return -1;
    var at = g.plates[best] || (g.plates[best] = { main: '', sides: [], id: g.id++ });
    if (main) at.main = main; if (side) { at.sides.push(side); at.sides.sort(); }
    return best;
  }

  // ---------- what the cook can do ----------
  function cook(g, k) { if (g.over) return -1; for (var i = 0; i < g.pans.length; i++) if (!g.pans[i]) { g.pans[i] = { k: k, t: 0, id: g.id++ }; return i; } return -1; }
  function heat(q) { var m = MAINS[q.k]; return q.t < m.cook ? 'raw' : q.t < m.cook + m.keep ? 'done' : 'burnt'; }
  // Returns { bin: true }, { slot } or null (not ready, or no room on the counter).
  function lift(g, i) {
    var q = g.pans[i]; if (g.over || !q || heat(q) === 'raw') return null;
    if (heat(q) === 'burnt') { g.pans[i] = null; return { bin: true }; }
    var to = plateUp(g, q.k, ''); if (to < 0) return null;
    g.pans[i] = null; return { slot: to };
  }
  function side(g, k) { return g.over ? -1 : plateUp(g, '', k); }
  function pay(g, i) {
    var s = g.seats[i], left = s.wait / s.max;
    if (s.plate || (s.tea && !s.hadTea)) return false;
    g.served++; g.points += 100 + Math.round(100 * left); s.gone = 1; s.glad = left;
    if (left >= 0.5) { g.quick++; if (g.gravy < SWEETS) { g.gravy++; if (g.gravy === SWEETS) g.ev.push({ e: 'gravy' }); } }
    g.ev.push({ e: 'fed', seat: i, left: left }); return true;
  }
  function neediest(g, ok) { var best = -1; g.seats.forEach(function (s, i) { if (here(s) && ok(s) && (best < 0 || s.wait < g.seats[best].wait)) best = i; }); return best; }
  // Returns the seat it went to; -2 when the plate was thrown away; -1 when it is not ready yet.
  function serve(g, slot, seat) {
    var p = g.plates[slot]; if (g.over || !p) return -1;
    var to = seat >= 0 ? (matches(p, g.seats[seat]) ? seat : -1) : neediest(g, function (s) { return matches(p, s); });
    if (to >= 0) { g.plates[slot] = null; g.seats[to].plate = false; pay(g, to); return to; }
    if (seat >= 0) return -1;
    if (!g.seats.some(function (s) { return fits(p, s); })) { g.plates[slot] = null; return -2; }
    return -1;
  }
  function tea(g, seat) {
    if (g.over || g.cups < 1) return -1;
    var to = seat >= 0 ? (here(g.seats[seat]) && g.seats[seat].tea && !g.seats[seat].hadTea ? seat : -1) : neediest(g, function (s) { return s.tea && !s.hadTea; });
    if (to < 0) return -1;
    g.cups--; g.seats[to].hadTea = true; g.seats[to].wait = Math.min(g.seats[to].max, g.seats[to].wait + 2); pay(g, to); return to;
  }
  // The gravy boat: everybody's mood back up.
  function pour(g) { if (g.over || g.gravy < SWEETS) return false; g.gravy = 0; g.pours++; g.seats.forEach(function (s) { if (here(s)) s.wait = Math.min(s.max, s.wait + s.max * 0.6); }); return true; }
  function swap(g, a, b) { var t = g.plates[a]; g.plates[a] = g.plates[b]; g.plates[b] = t; }
  // A tap on a guest: whatever is ready for them.
  function give(g, seat) { var s = g.seats[seat]; if (!here(s)) return ''; for (var i = 0; i < SLOTS; i++) if (s.plate && matches(g.plates[i], s)) { serve(g, i, seat); return 'plate' + i; } return tea(g, seat) >= 0 ? 'tea' : ''; }

  var api = { SLOTS: SLOTS, HEARTS: HEARTS, SWEETS: SWEETS, MAINS: MAINS, SIDES: SIDES, CUPS: CUPS, GUESTS: GUESTS, BRAKE: BRAKE, rng: rng, plan: plan, create: create, now: now, speed: speed, away: away, idle: idle, tick: tick,
    here: here, fits: fits, matches: matches, cook: cook, heat: heat, lift: lift, side: side, serve: serve, tea: tea, pour: pour, swap: swap, slide: slide, give: give, room: room };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
