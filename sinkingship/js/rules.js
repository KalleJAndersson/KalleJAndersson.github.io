/* Meridian: Abandon Ship. Game rules with no DOM, so Node can run tests and balance sims.
   Run the tests with: node sinkingship/tests/rules.test.js
   Run the balance bots with: node sinkingship/tools/sim.js

   The ship is a side cut of 10 watertight compartments (columns 0 = bow .. 9 = stern).
   Heights are in "deck units" measured up from the keel:
     row 3 = lowest deck   (floor 0, ceiling 1)
     row 2 = middle deck   (floor 1, ceiling 2)  <- bulkheads stop at height 2
     row 1 = upper deck    (floor 2, ceiling 3)  <- open corridor above the bulkheads
     row 0 = boat deck     (floor 3)
   Water in a compartment is one level h[c]. The sea outside rises as the ship takes on water
   (sinkage) and tips toward the heavier end (trim), so water that spills over a bulkhead
   floods the next compartment, which sinks the ship further: the classic cascade. */
(function (root) {
  'use strict';

  var NC = 10, DECK = 3, BULKHEAD = 2, DRAFT = 1.0;
  var SUB = 0.1;                     // fixed simulation step, seconds
  var K_OVER = 0.6, K_DOOR = 0.35, K_LEAK = 0.005, K_DECK = 0.5;
  var PUMP_RATE = 0.028, PUMP_MOVE = 5;
  var WALK = 1.15, CLIMB = 1.5, STAIR_GAP = 0.3, BOARD_GAP = 0.35, LOWER_TIME = 7;
  var BRIDGE = 3;
  var BLOCK_AT = 0.65, DROWN_AT = 0.95;

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function floorOf(r) { return DECK - r; }

  /* ---------- scenarios ----------
     breaches: {col, size}. Inflow per second = size * sqrt(head of sea above the water inside).
     vf: water volume at which the ship founders. rescueAt: seconds until the rescue ship arrives. */
  var LEVELS = [
    { id: 'calm', name: 'A Calm Night', seed: 11,
      blurb: 'Glass-flat sea, one gash in the bow. Plenty of boats. Learn the ropes before the rescue ship arrives.',
      passengers: 90, rescueAt: 260, vf: 15, engine: 5, pumps: 2, stewards: 3, autoAlert: 0.0012,
      stairs: [1, 4, 6, 9],
      breaches: [{ col: 0, size: 0.036 }, { col: 1, size: 0.03 }],
      boats: [[1, 16], [2, 16], [3, 16], [6, 16], [7, 16], [8, 16]] },
    { id: 'ice', name: 'Ice Along the Bow', seed: 23,
      blurb: 'The ice opened three compartments. Boats for most, but not all. Every door you close buys time.',
      passengers: 140, rescueAt: 300, vf: 14, engine: 5, pumps: 2, stewards: 3, autoAlert: 0.001,
      stairs: [1, 4, 6, 9],
      breaches: [{ col: 0, size: 0.043 }, { col: 1, size: 0.043 }, { col: 2, size: 0.036 }],
      boats: [[1, 18], [2, 18], [3, 18], [5, 18], [6, 18], [7, 18], [8, 18]] },
    { id: 'engine', name: 'Engine Room', seed: 37,
      blurb: 'Hit amidships, right by the engines. If the generator floods, the pumps stop and the lights go out.',
      passengers: 150, rescueAt: 300, vf: 15, engine: 5, pumps: 3, stewards: 3, autoAlert: 0.001,
      stairs: [0, 3, 6, 9],
      breaches: [{ col: 4, size: 0.042 }, { col: 6, size: 0.03 }],
      boats: [[1, 18], [2, 18], [3, 18], [4, 18], [7, 18], [8, 18], [9, 18]] },
    { id: 'stern', name: 'Stern First', seed: 41,
      blurb: 'The propeller shaft tore loose. The stern goes down first and the boats there go with it.',
      passengers: 160, rescueAt: 320, vf: 14, engine: 4, pumps: 2, stewards: 4, autoAlert: 0.0008,
      stairs: [0, 3, 5, 8],
      breaches: [{ col: 9, size: 0.059 }, { col: 8, size: 0.059 }, { col: 7, size: 0.034 }],
      boats: [[1, 20], [2, 20], [3, 20], [4, 20], [6, 20], [7, 20], [8, 20]] },
    { id: 'longnight', name: 'The Long Night', seed: 59,
      blurb: 'Four compartments open, the nearest ship is far away and there are not seats for everyone. Do what you can.',
      passengers: 200, rescueAt: 380, vf: 15, engine: 5, pumps: 3, stewards: 4, autoAlert: 0.0008,
      stairs: [1, 4, 7, 9],
      breaches: [{ col: 0, size: 0.043 }, { col: 1, size: 0.05 }, { col: 2, size: 0.043 }, { col: 3, size: 0.029 }],
      boats: [[1, 20], [2, 20], [3, 20], [5, 20], [6, 20], [7, 20], [8, 20], [9, 20]] }
  ];

  /* ---------- setup ---------- */
  function newGame(levelIndex, overrides) {
    var L = LEVELS[levelIndex];
    if (overrides) { L = Object.assign({}, L, overrides); }
    var rand = rng(L.seed);
    var s = {
      level: L, levelIndex: levelIndex, t: 0, acc: 0, rand: rand,
      h: [], doors: { 2: [], 3: [] }, doorMove: { 2: [], 3: [] },
      sink: 0, trim: 0, volume: 0, power: true,
      pumps: [], stewards: [], pax: [], boats: [], stairNext: {},
      events: [], over: false, result: null, foundered: false, rescued: false, warned: {}
    };
    var c, i;
    for (c = 0; c < NC; c++) s.h.push(0);
    for (i = 0; i < NC - 1; i++) { s.doors[2].push(true); s.doors[3].push(true); s.doorMove[2].push(0); s.doorMove[3].push(0); }
    for (i = 0; i < L.pumps; i++) s.pumps.push({ col: -1, readyAt: 0 });
    for (i = 0; i < L.stewards; i++) s.stewards.push({ busyUntil: 0, col: -1, arriveAt: 0 });
    for (i = 0; i < L.boats.length; i++) {
      s.boats.push({ col: L.boats[i][0], cap: L.boats[i][1], load: 0, state: 'loading', doneAt: 0, nextBoard: 0, side: i % 2 });
    }
    // passengers in cabins: more on the upper decks, none in the engine room's lower decks
    for (i = 0; i < L.passengers; i++) {
      var r, roll = rand();
      r = roll < 0.4 ? 1 : roll < 0.75 ? 2 : 3;
      c = Math.floor(rand() * NC);
      if (r > 1 && c === L.engine) c = (c + 1 + Math.floor(rand() * (NC - 1))) % NC;
      s.pax.push({ id: i, r: r, c: c, state: 'cabin', to: null, prog: 0, dur: 0, boat: -1, jitter: rand(), trapped: false });
    }
    computeHull(s);
    return s;
  }

  /* ---------- hydrostatics ---------- */
  function seaAt(s, c) {
    // sea level outside, in hull units, at the middle of column c
    return DRAFT + s.sink + s.trim * (NC / 2 - (c + 0.5)) / (NC / 2);
  }

  function computeHull(s) {
    var V = 0, M = 0;
    for (var c = 0; c < NC; c++) { V += s.h[c]; M += s.h[c] * (NC / 2 - (c + 0.5)) / (NC / 2); }
    s.volume = V;
    s.sink = 1.9 * V / s.level.vf;
    s.trim = 1.5 * M / s.level.vf;
  }

  function move(s, a, b, q) {
    // move q units of water from a to b, never past equal levels
    var max = (s.h[a] - s.h[b]) / 2;
    if (q > max) q = max;
    if (q <= 0) return;
    s.h[a] -= q; s.h[b] += q;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function stepWater(s, dt) {
    var L = s.level, c, i, r;
    // breaches
    for (i = 0; i < L.breaches.length; i++) {
      var b = L.breaches[i], head = seaAt(s, b.col) - Math.max(s.h[b.col], 0.2);
      if (head > 0) s.h[b.col] += b.size * Math.sqrt(head) * dt;
    }
    // sea pours over the deck once the deck edge is under
    for (c = 0; c < NC; c++) {
      var over = seaAt(s, c) - DECK;
      if (over > 0 && s.h[c] < seaAt(s, c)) s.h[c] += K_DECK * over * dt;
    }
    // compartment to compartment
    for (i = 0; i < NC - 1; i++) {
      var a = i, bb = i + 1;
      var hi = s.h[a] >= s.h[bb] ? a : bb, lo = hi === a ? bb : a;
      // over the top of the bulkhead
      if (s.h[hi] > BULKHEAD) move(s, hi, lo, K_OVER * (s.h[hi] - Math.max(s.h[lo], BULKHEAD)) * dt);
      for (r = 2; r <= 3; r++) {
        var f = floorOf(r);
        var wa = clamp(s.h[hi], f, f + 1) - f, wb = clamp(s.h[lo], f, f + 1) - f;
        if (wa - wb <= 0) continue;
        var k = s.doors[r][i] ? K_DOOR : K_LEAK;
        move(s, hi, lo, k * (wa - wb) * dt);
      }
    }
    // pumps
    if (s.power) {
      for (i = 0; i < s.pumps.length; i++) {
        var p = s.pumps[i];
        if (p.col >= 0 && s.t >= p.readyAt) s.h[p.col] = Math.max(0, s.h[p.col] - PUMP_RATE * dt);
      }
    }
    for (c = 0; c < NC; c++) if (s.h[c] > DECK + 0.6) s.h[c] = DECK + 0.6;
    computeHull(s);
    if (s.power && s.h[L.engine] > 1.1) {
      s.power = false;
      event(s, 'power', 'The engine room is flooded. Power is out and the pumps have stopped.');
    }
  }

  /* ---------- people ---------- */
  function nodeBlocked(s, r, c) {
    if (r === 0) return seaAt(s, c) > DECK + 0.25;
    return s.h[c] > floorOf(r) + BLOCK_AT;
  }

  function neighbours(s, r, c) {
    var out = [], L = s.level;
    if (c > 0 && (r <= 1 || s.doors[r][c - 1])) out.push([r, c - 1, WALK]);
    if (c < NC - 1 && (r <= 1 || s.doors[r][c])) out.push([r, c + 1, WALK]);
    if (L.stairs.indexOf(c) >= 0) {
      if (r > 0) out.push([r - 1, c, CLIMB]);
      if (r < 3) out.push([r + 1, c, CLIMB]);
    }
    return out;
  }

  // distance (in steps) from every node to the boat deck, avoiding flooded spaces
  function distances(s) {
    var d = [], q = [], r, c;
    for (r = 0; r < 4; r++) { d.push([]); for (c = 0; c < NC; c++) d[r].push(Infinity); }
    for (c = 0; c < NC; c++) if (!nodeBlocked(s, 0, c)) { d[0][c] = 0; q.push([0, c]); }
    while (q.length) {
      var n = q.shift(), nb = neighbours(s, n[0], n[1]);
      for (var i = 0; i < nb.length; i++) {
        var rr = nb[i][0], cc = nb[i][1];
        if (d[rr][cc] !== Infinity || nodeBlocked(s, rr, cc)) continue;
        d[rr][cc] = d[n[0]][n[1]] + 1;
        q.push([rr, cc]);
      }
    }
    return d;
  }

  function alertPax(p) { if (p.state === 'cabin') p.state = 'move'; }

  function pickBoat(s, c) {
    var best = -1, bestD = Infinity;
    for (var i = 0; i < s.boats.length; i++) {
      var b = s.boats[i];
      if (b.state !== 'loading' || b.load + (b.reserved || 0) >= b.cap) continue;
      if (seaAt(s, b.col) > DECK + 0.1) continue;
      var d = Math.abs(b.col - c);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function stepPeople(s, dt) {
    var L = s.level, i, p, d = distances(s);
    s.dist = d;
    var alertRate = L.autoAlert * (1 + s.t / 90) * (s.power ? 1 : 0.6);
    for (i = 0; i < s.boats.length; i++) s.boats[i].reserved = 0;
    for (i = 0; i < s.pax.length; i++) {
      p = s.pax[i];
      if (p.state === 'deck' && p.boat >= 0) s.boats[p.boat].reserved++;
    }
    for (i = 0; i < s.pax.length; i++) {
      p = s.pax[i];
      if (p.state === 'boat' || p.state === 'lost' || p.state === 'saved' || p.state === 'water') continue;
      // water in your space
      if (p.r > 0 && p.to === null && s.h[p.c] > floorOf(p.r) + DROWN_AT) {
        p.state = 'lost'; event(s, 'lost', null); continue;
      }
      if (p.state === 'cabin') {
        if ((p.r > 0 && s.h[p.c] > floorOf(p.r) + 0.08) || s.rand() < alertRate * dt) alertPax(p);
        continue;
      }
      if (p.to) {
        p.prog += dt;
        if (p.prog >= p.dur) { p.r = p.to[0]; p.c = p.to[1]; p.to = null; p.prog = 0; }
        continue;
      }
      if (p.state === 'move') {
        if (p.r === 0) { p.state = 'deck'; p.boat = -1; continue; }
        var here = d[p.r][p.c], nb = neighbours(s, p.r, p.c), choice = null;
        p.trapped = here === Infinity;
        if (p.trapped) continue;
        for (var k = 0; k < nb.length; k++) {
          var n = nb[k];
          if (d[n[0]][n[1]] !== here - 1) continue;
          if (!choice || n[0] < choice[0]) choice = n;
        }
        if (!choice) continue;
        if (choice[0] !== p.r) {
          var key = Math.min(choice[0], p.r) + ',' + p.c;
          if ((s.stairNext[key] || 0) > s.t) continue;
          s.stairNext[key] = s.t + STAIR_GAP;
        }
        p.to = [choice[0], choice[1]]; p.dur = choice[2] * (0.85 + 0.3 * p.jitter); p.prog = 0;
        continue;
      }
      if (p.state === 'deck') {
        var b = p.boat >= 0 ? s.boats[p.boat] : null;
        if (!b || b.state !== 'loading' || b.load >= b.cap) {
          if (b) b.reserved--;
          p.boat = pickBoat(s, p.c);
          if (p.boat < 0) continue;
          b = s.boats[p.boat]; b.reserved++;
        }
        if (b.col !== p.c) {
          if (nodeBlocked(s, 0, p.c + (b.col > p.c ? 1 : -1))) { p.boat = -1; continue; }
          p.to = [0, p.c + (b.col > p.c ? 1 : -1)]; p.dur = WALK * (0.85 + 0.3 * p.jitter); p.prog = 0;
          continue;
        }
        if (s.t >= b.nextBoard) {
          b.nextBoard = s.t + BOARD_GAP; b.load++; b.reserved--;
          p.state = 'boat';
          if (b.load >= b.cap) event(s, 'full', 'Boat ' + (p.boat + 1) + ' is full. Lower it away!');
        }
      }
    }
  }

  function stepCrew(s) {
    for (var i = 0; i < s.stewards.length; i++) {
      var w = s.stewards[i];
      if (w.col >= 0 && s.t >= w.arriveAt) {
        for (var j = 0; j < s.pax.length; j++) if (s.pax[j].c === w.col) alertPax(s.pax[j]);
        w.col = -1;
      }
    }
    for (var r = 2; r <= 3; r++) {
      for (var k = 0; k < NC - 1; k++) {
        if (s.doorMove[r][k] && s.t >= s.doorMove[r][k]) { s.doors[r][k] = false; s.doorMove[r][k] = 0; }
      }
    }
  }

  function stepBoats(s) {
    for (var i = 0; i < s.boats.length; i++) {
      var b = s.boats[i];
      if (b.state === 'lowering' && s.t >= b.doneAt) { b.state = 'away'; event(s, 'away', 'Boat ' + (i + 1) + ' is away with ' + b.load + ' aboard.'); }
      if ((b.state === 'loading' || b.state === 'lowering') && seaAt(s, b.col) > DECK + 0.1) {
        event(s, 'swamped', 'Boat ' + (i + 1) + ' was swamped before it got away.');
        b.state = 'swamped';
        b.lostLoad = b.load; b.load = 0;
      }
      if (b.state === 'loading' && !s.warned['deck' + i] && seaAt(s, b.col) > DECK - 0.35) {
        s.warned['deck' + i] = true;
        event(s, 'warn', 'Water is nearly at boat ' + (i + 1) + '. Launch it now.');
      }
    }
  }

  function event(s, type, text) { s.events.push({ t: s.t, type: type, text: text }); }

  /* ---------- player actions ---------- */
  function toggleDoor(s, r, i) {
    if (s.over || (r !== 2 && r !== 3) || i < 0 || i >= NC - 1) return false;
    if (s.doors[r][i]) {
      if (s.doorMove[r][i]) { s.doorMove[r][i] = 0; return true; }   // cancel a closing door
      s.doorMove[r][i] = s.t + 2;                                   // doors take two seconds to close
    } else {
      s.doors[r][i] = true;
    }
    return true;
  }

  function sendSteward(s, col) {
    if (s.over || col < 0 || col >= NC) return false;
    for (var i = 0; i < s.stewards.length; i++) {
      var w = s.stewards[i];
      if (w.col === col) return false;
    }
    for (i = 0; i < s.stewards.length; i++) {
      w = s.stewards[i];
      if (s.t >= w.busyUntil) {
        var travel = 3 + 0.6 * Math.abs(col - BRIDGE);
        w.col = col; w.arriveAt = s.t + travel; w.busyUntil = s.t + travel * 2;
        return true;
      }
    }
    return false;
  }

  function setPump(s, i, col) {
    if (s.over || i < 0 || i >= s.pumps.length) return false;
    var p = s.pumps[i];
    if (p.col === col) return false;
    p.col = col; p.readyAt = s.t + PUMP_MOVE;
    return true;
  }

  function launchBoat(s, i) {
    var b = s.boats[i];
    if (s.over || !b || b.state !== 'loading' || b.load === 0) return false;
    b.state = 'lowering'; b.doneAt = s.t + LOWER_TIME;
    for (var j = 0; j < s.pax.length; j++) if (s.pax[j].boat === i && s.pax[j].state === 'deck') s.pax[j].boat = -1;
    return true;
  }

  /* ---------- time ---------- */
  function step(s, dt) {
    if (s.over) return;
    s.acc += dt;
    while (s.acc >= SUB && !s.over) {
      s.acc -= SUB;
      s.t += SUB;
      stepCrew(s);
      stepWater(s, SUB);
      stepPeople(s, SUB);
      stepBoats(s);
      checkEnd(s);
    }
  }

  function aboard(s) {
    var n = 0;
    for (var i = 0; i < s.pax.length; i++) {
      var st = s.pax[i].state;
      if (st === 'cabin' || st === 'move' || st === 'deck') n++;
    }
    return n;
  }

  function checkEnd(s) {
    var L = s.level;
    if (s.volume >= L.vf) { s.foundered = true; finish(s); return; }
    if (s.t >= L.rescueAt) { s.rescued = true; finish(s); return; }
    var waiting = 0;
    for (var i = 0; i < s.boats.length; i++) if (s.boats[i].state === 'lowering' || (s.boats[i].state === 'loading' && s.boats[i].load > 0)) waiting++;
    if (aboard(s) === 0 && waiting === 0) finish(s);
  }

  function counts(s) {
    var c = { cabin: 0, move: 0, deck: 0, boat: 0, lost: 0, saved: 0, water: 0, trapped: 0, total: s.pax.length };
    for (var i = 0; i < s.pax.length; i++) { c[s.pax[i].state]++; if (s.pax[i].trapped && s.pax[i].state === 'move') c.trapped++; }
    c.away = 0; c.inBoats = 0; c.lostBoats = 0;
    for (i = 0; i < s.boats.length; i++) {
      var b = s.boats[i];
      if (b.state === 'away') c.away += b.load; else c.inBoats += b.load;
      if (b.state === 'swamped') c.lostBoats += b.lostLoad;
    }
    return c;
  }

  function finish(s) {
    var i, b, saved = 0, picked = 0, inWater = 0, drowned = 0;
    for (i = 0; i < s.pax.length; i++) if (s.pax[i].state === 'lost') drowned++;
    var still = aboard(s);
    var boatSaved = 0, freeSeats = 0, swamped = 0;
    for (i = 0; i < s.boats.length; i++) {
      b = s.boats[i];
      if (b.state === 'away' || b.state === 'lowering') { boatSaved += b.load; freeSeats += b.cap - b.load; }
      else if (b.state === 'swamped') swamped += b.lostLoad;
      else if (s.rescued) boatSaved += b.load;     // still on deck when help arrives: fine
      else inWater += b.load;                     // never launched
    }
    if (s.rescued) {
      saved = boatSaved + still;
    } else {
      inWater += still + swamped;
      // boats with room row back and pull people out of the water
      picked = Math.min(inWater, Math.floor(freeSeats * 0.35));
      saved = boatSaved + picked;
    }
    var total = s.pax.length, lost = total - saved;
    s.over = true;
    s.result = {
      saved: saved, lost: lost, total: total, picked: picked, boatSaved: boatSaved, drowned: drowned,
      rescued: s.rescued, foundered: s.foundered, time: s.t,
      stars: stars(saved / total)
    };
    event(s, 'end', null);
  }

  function stars(frac) { return frac >= 0.95 ? 3 : frac >= 0.8 ? 2 : frac >= 0.6 ? 1 : 0; }

  // seconds until the ship founders if the water keeps coming in at the current rate (rough forecast)
  function forecast(s) {
    if (!s._lastV) { s._lastV = s.volume; s._lastT = s.t; s._rate = 0; }
    if (s.t - s._lastT >= 2) { s._rate = (s.volume - s._lastV) / (s.t - s._lastT); s._lastV = s.volume; s._lastT = s.t; }
    if (s._rate <= 0.0005) return Infinity;
    return (s.level.vf - s.volume) / s._rate;
  }

  var api = {
    NC: NC, DECK: DECK, BULKHEAD: BULKHEAD, DRAFT: DRAFT, BRIDGE: BRIDGE, LEVELS: LEVELS, LOWER_TIME: LOWER_TIME,
    newGame: newGame, step: step, seaAt: seaAt, floorOf: floorOf, toggleDoor: toggleDoor, sendSteward: sendSteward,
    setPump: setPump, launchBoat: launchBoat, counts: counts, aboard: aboard, stars: stars, forecast: forecast,
    nodeBlocked: nodeBlocked, distances: distances, rng: rng
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SR = api;
})(this);
