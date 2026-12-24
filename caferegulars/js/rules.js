/* Café Regulars rules, no DOM (node caferegulars/tests/rules.test.js).
 * A day is a list of steps the player watches, and the order each guest ends up with:
 *   { t: 'order', who, dish }   says it out loud
 *   { t: 'meet', who, dish }    a new regular shows their usual, for good
 *   { t: 'usual', who }         a regular only says "the usual"
 *   { t: 'same', who, as }      wants what another guest is having
 *   { t: 'change', who, dish }  changes their mind
 *   { t: 'papers' }             everybody hides behind a newspaper
 *   { t: 'swap', a, b }         two guests swap seats
 */
(function (root) {
  'use strict';
  var LEVELS = 24;
  // Only in expert mode, numbered on from LEVELS: more swaps, and quicker orders. Append new ones at the end.
  var EXTRA = [
    { swaps: 3, changes: 2, same: true, papers: false, show: 620, swapTime: 400 },
    { swaps: 4, changes: 2, same: false, papers: true, show: 620, swapTime: 400 },
    { swaps: 4, changes: 3, same: false, papers: false, show: 600, swapTime: 390 },
    { swaps: 4, changes: 2, same: true, papers: true, show: 600, swapTime: 380 },
    { swaps: 5, changes: 3, same: false, papers: false, show: 580, swapTime: 370 },
    { swaps: 5, changes: 3, same: true, papers: true, show: 560, swapTime: 360 }
  ];
  var DISHES = [
    { id: 'coffee', pic: '☕' }, { id: 'cake', pic: '🍰' }, { id: 'croissant', pic: '🥐' }, { id: 'ice cream', pic: '🍦' },
    { id: 'pretzel', pic: '🥨' }, { id: 'tea', pic: '🫖' }, { id: 'sandwich', pic: '🥪' }, { id: 'doughnut', pic: '🍩' },
    { id: 'apple', pic: '🍎' }, { id: 'pancakes', pic: '🥞' }, { id: 'cupcake', pic: '🧁' }, { id: 'salad', pic: '🥗' }
  ];
  // Regulars always have the same thing. `day` is when you meet them.
  var REGULARS = [
    { face: '👵', name: 'Vera', dish: 'tea', day: 4 },
    { face: '🧔', name: 'Otto', dish: 'pretzel', day: 7 },
    { face: '👩‍🦰', name: 'Ruby', dish: 'cupcake', day: 11 },
    { face: '🧑‍🚀', name: 'Neil', dish: 'apple', day: 15 },
    { face: '🧙', name: 'Merle', dish: 'pancakes', day: 19 }
  ];
  var GUESTS = ['👦', '👩‍🦱', '👨‍🦳', '🧕', '👨‍🌾', '👷', '👩‍🎤', '👮', '👱‍♀️', '👨‍🎨', '🤶', '👩‍🚒'];

  // Where the tables stand, in % of the room, for 3 to 6 guests.
  var SPOTS = {
    3: [[50, 27], [25, 71], [75, 71]],
    4: [[27, 27], [73, 27], [27, 74], [73, 74]],
    5: [[27, 27], [73, 27], [17, 74], [50, 74], [83, 74]],
    6: [[17, 27], [50, 27], [83, 27], [17, 74], [50, 74], [83, 74]]
  };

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
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  function config(n) {
    var x = EXTRA[n - LEVELS - 1];
    if (x) return { guests: 6, menu: DISHES.length, swaps: x.swaps, changes: x.changes, same: x.same, papers: x.papers, usuals: 2, show: x.show, swapTime: x.swapTime };
    var guests = n < 3 ? 3 : n < 10 ? 4 : n < 18 ? 5 : 6;
    return {
      guests: guests,
      menu: Math.min(DISHES.length, guests + 1 + Math.floor(n / 4)),
      swaps: n < 3 ? 0 : n < 10 ? 1 + (n % 2) : n < 18 ? 2 : 3,
      changes: n < 5 ? 0 : n < 14 ? 1 : 2,
      same: n >= 8 && n % 2 === 0,
      papers: n >= 9 && n % 3 === 0,
      usuals: n < 5 ? 0 : Math.min(3, 1 + Math.floor(n / 9)),
      show: Math.max(1000, 1750 - n * 35),   // ms an order stays up
      swapTime: Math.max(620, 1100 - n * 20)
    };
  }
  function met(n) { return REGULARS.filter(function (r) { return r.day < n; }); }
  function meeting(n) { return REGULARS.filter(function (r) { return r.day === n; })[0] || null; }

  // reached: the day the player has come to. The extra days can open before every regular
  // has been introduced, and nobody may order "the usual" before that.
  function newDay(n, seed, reached) {
    var rand = rng(seed), c = config(n), fresh = meeting(n);
    // Yesterday's new regular always comes back the day after.
    var known = shuffle(met(n > LEVELS && reached ? Math.min(n, reached) : n), rand).sort(function (a, b) { return (b.day === n - 1) - (a.day === n - 1); }).slice(0, c.usuals);
    var people = known.map(function (r) { return { face: r.face, name: r.name, usual: r.dish }; });
    if (fresh) people.push({ face: fresh.face, name: fresh.name, usual: fresh.dish, fresh: true });
    shuffle(GUESTS, rand).slice(0, c.guests - people.length).forEach(function (f) { people.push({ face: f }); });
    people = shuffle(people, rand);

    var musts = people.filter(function (p) { return p.usual; }).map(function (p) { return p.usual; });
    var ids = shuffle(DISHES.map(function (d) { return d.id; }).filter(function (d) { return musts.indexOf(d) < 0; }), rand);
    var menu = shuffle(musts.concat(ids).slice(0, c.menu), rand);
    var pickDish = function (not) { var d; do { d = menu[Math.floor(rand() * menu.length)]; } while (d === not); return d; };

    var steps = [], order = [], pinned = {}, turn = shuffle(range(c.guests), rand);
    // Whoever says "same as them" goes last, and points at someone who has ordered.
    var copier = -1;
    if (c.same) {
      turn.sort(function (a, b) { return (people[a].usual ? 0 : 1) - (people[b].usual ? 0 : 1); });
      if (!people[turn[turn.length - 1]].usual) copier = turn[turn.length - 1];
    }
    var used = [];
    turn.forEach(function (w) {
      var p = people[w];
      if (w === copier) {
        var as = turn[Math.floor(rand() * (turn.length - 1))];
        pinned[as] = pinned[w] = true;   // nobody in this pair changes their mind: "same" stays clear
        order[w] = order[as];
        steps.push({ t: 'same', who: w, as: as });
      } else if (p.usual) {
        pinned[w] = true;
        order[w] = p.usual;
        steps.push(p.fresh ? { t: 'meet', who: w, dish: p.usual } : { t: 'usual', who: w });
      } else {
        // Mostly different dishes, so there is something to remember.
        var tries = 0;
        do { order[w] = pickDish(); } while (used.indexOf(order[w]) >= 0 && tries++ < 6);
        steps.push({ t: 'order', who: w, dish: order[w] });
      }
      used.push(order[w]);
    });

    var seat = range(c.guests), later = [];      // seat[w] = where guest w sits
    shuffle(range(c.guests).filter(function (w) { return !pinned[w]; }), rand).slice(0, c.changes).forEach(function (w) {
      later.push({ t: 'change', who: w });
    });
    var swaps = [], last = '';
    while (swaps.length < c.swaps) {
      var ab = shuffle(range(c.guests), rand).slice(0, 2).sort(), key = ab.join();
      if (key !== last) { swaps.push({ t: 'swap', a: ab[0], b: ab[1] }); last = key; }
    }
    if (c.papers) later = later.concat([{ t: 'papers' }], swaps);   // follow the newspapers!
    else later = shuffle(later.concat(swaps), rand);
    later.forEach(function (s) {
      if (s.t === 'change') { s.dish = pickDish(order[s.who]); order[s.who] = s.dish; }
      if (s.t === 'swap') { var t = seat[s.a]; seat[s.a] = seat[s.b]; seat[s.b] = t; }
    });
    return { level: n, cfg: c, people: people, menu: menu, steps: steps.concat(later), order: order, seat: seat,
      queue: shuffle(range(c.guests), rand), served: [], done: false };
  }

  function serve(day, who, dish) {
    if (day.done || day.served.indexOf(who) >= 0) return 'again';
    if (day.order[who] !== dish) return 'wrong';
    day.served.push(who);
    day.done = day.served.length === day.people.length;
    return 'right';
  }
  // The guest who rings next.
  function next(day) { return day.queue.filter(function (w) { return day.served.indexOf(w) < 0; })[0]; }

  var api = { LEVELS: LEVELS, EXTRA: EXTRA, DISHES: DISHES, REGULARS: REGULARS, GUESTS: GUESTS, SPOTS: SPOTS, rng: rng, shuffle: shuffle, config: config, met: met, meeting: meeting,
    newDay: newDay, serve: serve, next: next };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
