/* Night Bus rules, no DOM (node nightbus/tests/rules.test.js).
 * A rider is { id, animal, scarf }. A ride is a list of stops { off: [ids], on: [ids] };
 * ride.answer is what the player has to tap once the lights are out. */
(function (root) {
  'use strict';
  var LEVELS = 24, SEATS = 8;
  // Only in expert mode, numbered on from LEVELS: busier than the last ordinary night, and
  // everyone moves faster. Append new ones at the end.
  var EXTRA = [
    { ask: 'on', left: 8, stops: 7, hop: 420 },
    { ask: 'off', left: 6, stops: 7, hop: 410 },
    { ask: 'order', left: 6, stops: 7, hop: 400 },
    { ask: 'on', left: 8, stops: 8, hop: 380 },
    { ask: 'off', left: 6, stops: 8, hop: 370 },
    { ask: 'order', left: 7, stops: 8, hop: 360 }
  ];
  var ANIMALS = ['🐻', '🦊', '🐸', '🐰', '🐷', '🐼', '🐯', '🐔', '🐮', '🐵', '🐨', '🦁', '🐶', '🐱', '🐭', '🦉'];
  var SCARVES = ['', 'red', 'blue'];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // ask: 'on' = who is still on board, 'off' = who went home, 'order' = on board, first on first.
  // The party game picks the question itself (want).
  function config(n, want) {
    var x = EXTRA[n - LEVELS - 1];
    if (x) return { ask: x.ask, stops: x.stops, left: x.left, see: false, scarves: x.ask !== 'order', back: x.ask === 'on', hop: x.hop, tray: 14 };
    var ask = 'on';
    if (n >= 9 && n % 5 === 4) ask = 'off';
    if (n >= 11 && n % 5 === 1) ask = 'order';
    if (want) ask = want;
    var left = Math.min(SEATS, 3 + Math.floor(n / 4));
    return {
      ask: ask,
      stops: Math.min(7, 2 + Math.floor((n + 1) / 4)),
      left: ask === 'order' ? Math.max(3, left - 3) : ask === 'off' ? Math.max(3, left - 2) : left,
      see: n <= 2,                 // windows show who sits there until the lights go out
      scarves: n >= 7 && ask !== 'order',
      back: n >= 12 && ask === 'on',   // someone who got off may come back (only where that is unambiguous)
      hop: Math.max(620, 1000 - n * 18),   // ms per animal
      tray: n < 4 ? 6 : n < 9 ? 8 : 12
    };
  }

  function build(n, rand, want) {
    var c = config(n, want), people = [];
    shuffle(ANIMALS, rand).forEach(function (a, i) {
      if (!c.scarves) people.push({ id: a, animal: a, scarf: '' });
      else if (i < 7) shuffle(SCARVES, rand).slice(0, 2).forEach(function (s) { people.push({ id: a + s, animal: a, scarf: s }); });
    });
    // Look-alikes should meet, so keep them close together in the queue.
    var queue = [];
    while (people.length) queue.push(people.splice(Math.floor(rand() * Math.min(people.length, c.scarves ? 4 : 99)), 1)[0]);
    var byId = {}, seen = [], aboard = [], home = [], stops = [];
    queue.forEach(function (p) { byId[p.id] = p; });

    for (var i = 0; i < c.stops; i++) {
      var final = i === c.stops - 1, off = [], on = [];
      var maxOff = i === 0 ? 0 : Math.min(aboard.length - 1, 1 + (n >= 8 ? 1 : 0));
      var minOff = n > 1 && i > 0 ? 1 : 0;
      var offs = Math.max(0, Math.min(maxOff, minOff + Math.floor(rand() * 2)));
      // Aim for a steady climb to the number who are left at the end.
      var goal = final ? c.left : Math.max(2, Math.round(c.left * (i + 1) / c.stops) + (rand() < 0.4 ? 1 : 0));
      goal = Math.min(goal, SEATS);
      offs = Math.max(offs, aboard.length - goal);
      off = shuffle(aboard, rand).slice(0, offs);
      aboard = aboard.filter(function (x) { return off.indexOf(x) < 0; });
      while (aboard.length < goal) {
        var id, returning = c.back && home.length > 2 && rand() < 0.3;
        if (returning) id = home.splice(Math.floor(rand() * home.length), 1)[0];
        else { if (!queue.length) return null; id = queue.shift().id; seen.push(id); }
        aboard.push(id); on.push(id);
      }
      home = home.concat(off);
      stops.push({ off: off, on: on });
    }
    var answer = c.ask === 'off' ? home.slice() : aboard.slice();
    if (c.ask === 'off' && answer.length < 2) return null;
    // The tray: everyone who must be tapped, then others seen, then strangers.
    var others = shuffle(seen.filter(function (x) { return answer.indexOf(x) < 0; }), rand)
      .concat(queue.map(function (p) { return p.id; }));
    var size = Math.max(c.tray, answer.length + 2);
    if (answer.length + others.length < size) size = answer.length + others.length;
    var tray = shuffle(answer.concat(others.slice(0, size - answer.length)), rand);
    return { level: n, cfg: c, riders: byId, stops: stops, aboard: aboard, answer: answer, tray: tray, found: [] };
  }
  function newRide(n, seed, want) {
    var rand = rng(seed), r = null;
    while (!r) r = build(n, rand, want);
    return r;
  }

  // Returns 'right', 'wrong' or 'again' (already found). ride.done when all are found.
  function tap(ride, id) {
    if (ride.done || ride.found.indexOf(id) >= 0) return 'again';
    var ok = ride.cfg.ask === 'order' ? ride.answer[ride.found.length] === id : ride.answer.indexOf(id) >= 0;
    if (!ok) return 'wrong';
    ride.found.push(id);
    ride.done = ride.found.length === ride.answer.length;
    return 'right';
  }

  var api = { LEVELS: LEVELS, EXTRA: EXTRA, SEATS: SEATS, ANIMALS: ANIMALS, rng: rng, shuffle: shuffle, config: config, newRide: newRide, tap: tap };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
