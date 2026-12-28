/* The Odd Machine rules, no DOM.
 *
 * Each level is one hidden rule. Something goes in, something else comes out.
 * The player feeds it a few things to find out (newRun with feeding), and then predicts
 * RIGHT_TO_WIN results. The last question often goes backwards: what went in (askBack)?
 *
 * Things that go in:
 *   { k: 'thing', s: shape 0-2, c: colour 0-2, n: how many, b: big 0/1 }
 *   { k: 'row', a: [colour, colour, colour, colour] }
 *   { k: 'num', v: number }
 *
 * A level: make(rand) gives a random input, run(x, prev, turn) the output (prev
 * is the input before, null on the first turn; turn counts from 0), seen(x, prev,
 * turn) names the case that must already be on the tape before it is asked about,
 * and tell explains the rule afterwards.
 */
(function (root) {
  'use strict';

  var RIGHT_TO_WIN = 3, MISSES = 3, TAPE = 6;

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function int(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }

  function things(maxN, minN) {
    return function (r) { return { k: 'thing', s: int(r, 0, 2), c: int(r, 0, 2), n: int(r, minN || 1, maxN), b: int(r, 0, 1) }; };
  }
  function nums(lo, hi) { return function (r) { return { k: 'num', v: int(r, lo, hi) }; }; }
  function twoDigits(r) { // two different digits, no zero
    var a = int(r, 1, 9), b = int(r, 1, 8);
    return { k: 'num', v: a * 10 + (b >= a ? b + 1 : b) };
  }
  function row(r) {
    var a;
    do { a = [0, 0, 0, 0].map(function () { return int(r, 0, 2); }); } while (new Set(a).size < 3);
    return { k: 'row', a: a };
  }
  function set(x, o) { return Object.assign({}, x, o); }
  function num(v) { return { k: 'num', v: v }; }
  function line(a) { return { k: 'row', a: a }; }
  function next(i) { return (i + 1) % 3; }
  function always() { return ''; }
  function digits(v) { return String(v).split('').map(Number); }

  // Colours: 0 red, 1 blue, 2 yellow. Shapes: 0 circle, 1 square, 2 triangle.
  var LEVELS = [
    { ex: 3, make: things(3), run: function (x) { return set(x, { n: x.n + 1 }); }, seen: always, tell: 'One more comes out every time.' },
    { ex: 3, make: things(3), run: function (x) { return set(x, { c: 1 }); }, seen: always, tell: 'Everything gets painted blue.' },
    { ex: 3, make: things(3), run: function (x) { return set(x, { b: 1 - x.b }); }, seen: function (x) { return x.b; }, tell: 'Big ones shrink and small ones grow.' },
    { ex: 3, make: nums(1, 12), run: function (x) { return num(x.v + 3); }, seen: always, tell: 'It adds 3.' },
    { ex: 3, make: things(3), run: function (x) { return set(x, { c: next(x.c) }); }, seen: function (x) { return x.c; }, tell: 'Red turns blue, blue turns yellow, yellow turns red.' },
    { ex: 3, make: row, run: function (x) { return line(x.a.slice().reverse()); }, seen: always, tell: 'The row comes out backwards.' },
    { ex: 3, make: things(3), run: function (x) { return set(x, { n: x.n * 2 }); }, seen: always, tell: 'It doubles how many there are.' },
    { ex: 3, make: things(3), run: function (x) { return set(x, { s: next(x.s) }); }, seen: function (x) { return x.s; }, tell: 'Circles turn square, squares turn into triangles, triangles turn round.' },
    { ex: 3, make: nums(2, 15), run: function (x) { return num(x.v * 2); }, seen: always, tell: 'It doubles the number.' },
    { ex: 3, make: things(3), run: function (x) { return set(x, { c: next(x.c), n: x.n + 1 }); }, seen: function (x) { return x.c; }, tell: 'The colour moves on one step, and one more is added.' },
    { ex: 3, make: row, run: function (x) { return line(x.a.slice(1).concat(x.a[0])); }, seen: always, tell: 'The first ball goes to the back.' },
    { ex: 4, make: things(3), run: function (x) { return set(x, { c: x.b ? 1 : 2 }); }, seen: function (x) { return x.b; }, tell: 'Big ones turn blue, small ones turn yellow.' },
    { ex: 3, make: nums(1, 12), run: function (x) { return num(x.v * 2 + 1); }, seen: always, tell: 'Double it, then add 1.' },
    { ex: 4, make: things(3), run: function (x) { return set(x, { n: x.c === 0 ? x.n * 2 : x.n }); }, seen: function (x) { return x.c; }, tell: 'Red ones are doubled. The rest stay the same.' },
    { ex: 3, make: row, run: function (x) { return line([x.a[3], x.a[1], x.a[2], x.a[0]]); }, seen: always, tell: 'The two balls at the ends swap places.' },
    { ex: 4, make: nums(2, 20), run: function (x) { return num(x.v % 2 ? x.v + 1 : x.v / 2); }, seen: function (x) { return x.v % 2; }, tell: 'Even numbers are halved. Odd numbers get 1 more.' },
    { ex: 4, make: things(3), run: function (x) { return set(x, { s: x.n - 1 }); }, seen: function (x) { return x.n; }, tell: 'How many there are decides the shape: 1 circle, 2 square, 3 triangle.' },
    { ex: 4, make: things(3), run: function (x) { return set(x, { s: next(x.s), b: 1 - x.b }); }, seen: function (x) { return x.s; }, tell: 'The shape moves on one step, and big and small swap.' },
    { ex: 4, make: nums(11, 59), run: function (x) { return num(digits(x.v)[0] + digits(x.v)[1]); }, seen: always, tell: 'It adds the two digits together.' },
    { ex: 4, make: row, run: function (x) { return line(x.a.map(next)); }, seen: always, tell: 'Every ball turns: red to blue, blue to yellow, yellow to red.' },
    { ex: 4, order: true, make: things(3), run: function (x, p) { return p ? set(x, { c: p.c }) : x; }, seen: always, tell: 'It uses the colour of the thing that went in before.' },
    { ex: 4, make: twoDigits, run: function (x) { return num(+digits(x.v).reverse().join('')); }, seen: always, tell: 'The two digits swap places.' },
    { ex: 4, make: things(3), run: function (x) { return set(x, { s: x.c, c: x.s }); }, seen: function (x) { return x.s + '' + x.c; }, free: true, tell: 'Shape and colour trade: round gives red, square gives blue, triangle gives yellow, and back again.' },
    { ex: 4, order: true, make: things(4, 2), run: function (x, p, t) { return set(x, { n: t % 2 ? x.n - 1 : x.n + 1 }); }, seen: function (x, p, t) { return t % 2; }, tell: 'It takes turns: one more, one less, one more, one less.' },
    { ex: 4, order: true, make: nums(1, 15), run: function (x, p) { return num(x.v + (p ? p.v : 0)); }, seen: always, tell: 'It adds the number that went in before.' },
    { ex: 4, make: row, run: function (x) { return line(x.a.slice().reverse().map(next)); }, seen: always, tell: 'Backwards, and every ball changes colour one step.' },
    { ex: 4, make: nums(2, 12), run: function (x) { return num(x.v * x.v); }, seen: always, tell: 'The number times itself.' },
    { ex: 4, order: true, make: things(3), run: function (x, p) { return p ? set(x, { s: p.s, n: x.n + 1 }) : set(x, { n: x.n + 1 }); }, seen: always, tell: 'One more, in the shape of the thing that went in before.' },
    { ex: 4, order: true, make: row, run: function (x, p) { return p ? line([p.a[3]].concat(x.a.slice(0, 3))) : x; }, seen: always, tell: 'The last ball stays inside and comes out first next time.' },
    { ex: 5, order: true, make: nums(1, 30), run: function (x, p) { return num(p ? Math.abs(x.v - p.v) : x.v); }, seen: always, tell: 'The difference between this number and the one before.' }
  ];

  // Only in expert mode, numbered on from LEVELS: five right in a row, no misses. Append new ones at the end.
  var EXTRA = [
    { ex: 4, make: nums(1, 12), run: function (x) { return num(x.v * 3 - 2); }, seen: always, tell: 'Three times the number, then take away 2.' },
    { ex: 5, make: things(3), run: function (x) { return set(x, { s: next(x.s), c: next(x.c) }); }, seen: always, free: true, tell: 'Shape and colour both move on one step.' },
    { ex: 4, make: row, run: function (x) { return line([x.a[3], x.a[1], x.a[2], x.a[0]].map(next)); }, seen: always, tell: 'The two ends swap places, and every ball changes colour one step.' },
    { ex: 5, order: true, make: nums(1, 30), run: function (x, p) { return num(p ? Math.max(x.v, p.v) : x.v); }, seen: function (x, p) { return !!p && p.v > x.v; }, tell: 'The bigger one of this number and the one before.' },
    { ex: 5, order: true, make: things(3), run: function (x, p) { return set(x, { s: p ? p.s : x.s, c: next(x.c) }); }, seen: function (x) { return x.c; }, tell: 'The shape of the thing before, and the colour moves on one step.' },
    { ex: 5, order: true, make: row, run: function (x, p) { return p ? line(p.a.slice().reverse()) : x; }, seen: always, tell: 'It is always one turn behind: the row before comes out, backwards.' }
  ];

  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  // ---- Is the question fair? ------------------------------------------------
  // What would a sensible player guess from the tape? If a simpler rule also
  // fits everything seen so far but gives another answer, the question is unfair.

  function guessThing(tape, x, prev) {
    var guess = {}, unfair = false;
    ['s', 'c', 'n', 'b'].forEach(function (k) {
      var tiers = [
        [function (e) { return e.x[k]; }],
        [function () { return tape[0].y[k]; }],
        k === 'n' ? [function (e) { return e.x.n + tape[0].y.n - tape[0].x.n; }, function (e) { return e.x.n * tape[0].y.n / tape[0].x.n; }] : [],
        [table(k, function (e) { return e.x[k]; })],
        ['s', 'c', 'n', 'b'].filter(function (o) { return o !== k; }).map(function (o) { return table(k, function (e) { return e.x[o]; }); })
      ];
      guess[k] = [];
      for (var t = 0; t < tiers.length && !guess[k].length; t++) {
        tiers[t].forEach(function (f) {
          if (!tape.every(function (e) { return f(e) === e.y[k]; })) return;
          var v = f({ x: x, p: prev });
          if (v !== undefined && guess[k].indexOf(v) < 0) guess[k].push(v);
        });
      }
      if (guess[k].length > 1) unfair = true;
    });
    return unfair ? null : guess;

    // "This value in always gave that value out". Undefined for values not seen yet.
    function table(k, by) {
      var m = {}, clash = false;
      tape.forEach(function (e) { var i = by(e); if (i in m && m[i] !== e.y[k]) clash = true; m[i] = e.y[k]; });
      return function (e) { return clash ? null : m[by(e)]; };
    }
  }
  function guessNums(tape, x) {
    var out = [], a = tape[0], b = tape.filter(function (e) { return e.x.v !== a.x.v; })[0];
    if (!b) return [NaN];
    var m = (b.y.v - a.y.v) / (b.x.v - a.x.v);
    [function (v) { return a.y.v + m * (v - a.x.v); }].forEach(function (f) {
      if (tape.every(function (e) { return Math.abs(f(e.x.v) - e.y.v) < 1e-9; })) out.push(Math.round(f(x.v) * 1e6) / 1e6);
    });
    return out;
  }
  var ORDERS = [];
  (function go(p) { if (p.length === 4) ORDERS.push(p); else [0, 1, 2, 3].forEach(function (i) { if (p.indexOf(i) < 0) go(p.concat(i)); }); })([]);
  function guessRows(tape, x) {
    var out = [];
    ORDERS.forEach(function (o) {
      [0, 1, 2].forEach(function (d) {
        function f(a) { return o.map(function (i) { return (a[i] + d) % 3; }); }
        if (tape.every(function (e) { return same(f(e.x.a), e.y.a); })) out.push(f(x.a));
      });
    });
    return out;
  }
  function fair(level, tape, x, prev, turn) {
    var y = level.run(x, prev, turn), key = level.seen(x, prev, turn);
    if (level.free) { // both halves of the trade must have been seen
      if (!tape.some(function (e) { return e.x.s === x.s; }) || !tape.some(function (e) { return e.x.c === x.c; })) return false;
    } else if (!tape.some(function (e) { return level.seen(e.x, e.p, e.turn) === key; })) return false;
    if (tape.some(function (e) { return same(e.x, x); })) return false;
    if (x.k === 'num') return guessNums(tape, x).every(function (v) { return v === y.v; });
    if (x.k === 'row') return !same(x, y) && guessRows(tape, x).every(function (a) { return same(a, y.a); });
    var g = guessThing(tape, x, prev);
    return !!g && ['s', 'c', 'n', 'b'].every(function (k) { return !g[k].length || g[k][0] === y[k]; });
  }

  // ---- Playing ---------------------------------------------------------------
  function entry(run, x) {
    var p = run.all.length ? run.all[run.all.length - 1].x : null, turn = run.all.length;
    return { x: x, p: p, turn: turn, y: run.level.run(x, p, turn) };
  }
  // The part of the tape that is on screen.
  function tape(run) { return run.all.slice(-TAPE); }

  function newRun(i, seed) {
    var r = rng(seed), level = LEVELS.concat(EXTRA)[i], expert = i >= LEVELS.length;
    for (;;) {
      var run = { level: level, rand: r, all: [], right: 0, misses: 0, over: false, need: expert ? 5 : RIGHT_TO_WIN, lives: expert ? 1 : MISSES };
      while (run.all.length < level.ex) {
        var e = entry(run, level.make(r));
        if (!run.all.some(function (o) { return same(o.x, e.x); })) run.all.push(e);
      }
      if (settled(run) && ask(run)) return run;
    }
  }
  // Do the examples pin the rule down for most new inputs?
  function settled(run) {
    var level = run.level, r = run.rand;
    for (var n = 0, good = 0; n < 60; n++) {
      var t = entry(run, level.make(r));
      // Later questions follow other inputs, so try the rule after any of them.
      if (fair(level, run.all, t.x, level.order ? level.make(r) : t.p, t.turn)) good++;
    }
    return good >= (level.order ? 45 : 15);
  }

  // ---- Feeding ----
  // One example is on the tape, and the player picks what else to try: run.menu has three things to
  // choose from and run.left says how many bites are left. More bites come if those did not settle the rule.
  function newFeed(i, seed) {
    var run = newRun(i, seed);
    run.spare = run.all.slice(1); run.all = run.all.slice(0, 1); run.q = null; run.options = [];
    run.left = run.level.ex - 1; run.bites = 0; run.feeding = true;
    menu(run);
    return run;
  }
  function menu(run) {
    var out = [], keys = run.all.map(function (e) { return run.level.seen(e.x, e.p, e.turn); });
    function add(x) { if (!out.concat(run.all.map(function (e) { return e.x; })).some(function (o) { return same(o, x); })) out.push(x); }
    // one that shows something new, when there is one
    for (var n = 0; n < 60 && !out.length; n++) { var e = entry(run, run.level.make(run.rand)); if (keys.indexOf(run.level.seen(e.x, e.p, e.turn)) < 0) add(e.x); }
    for (n = 0; n < 200 && out.length < 3; n++) add(run.level.make(run.rand));
    run.menu = shuffle(out, run.rand);
  }
  // The machine eats run.menu[k]. Returns the new line on the tape. When run.feeding is false, run.q is ready.
  function feed(run, k) {
    if (!run.feeding || !run.menu[k]) return null;
    var e = entry(run, run.menu[k]);
    run.all.push(e); run.left--; run.bites++;
    if (run.left <= 0) {
      if (settled(run) && ask(run)) run.feeding = false;
      else if (run.bites < run.level.ex + 1) run.left = 1;
      else { // still open to doubt: the machine helps itself to things that do settle it
        run.spare.forEach(function (o) { if (!run.all.some(function (a) { return same(a.x, o.x); })) run.all.push(entry(run, o.x)); });
        run.feeding = false;
        if (!ask(run)) { var other = newRun(LEVELS.concat(EXTRA).indexOf(run.level), Math.floor(run.rand() * 1e9)); run.all = other.all; run.q = other.q; run.options = other.options; }
      }
    }
    if (run.feeding) menu(run); else run.menu = [];
    return e;
  }

  // The other way round: the result is there, which of four things went in? Never where order matters.
  function askBack(run) {
    var level = run.level;
    if (level.order || !run.q || run.q.x.k !== run.q.y.k) return false;
    var x = run.q.x, y = run.q.y, out = [];
    for (var n = 0; n < 500 && out.length < 24; n++) {
      var o = level.make(run.rand), e = entry(run, o);
      if (same(o, x) || same(e.y, y) || out.some(function (q) { return same(q, o); }) || !fair(level, run.all, o, e.p, e.turn)) continue;
      out.push(o);
    }
    if (out.length < 3) return false;
    function far(o) { return o.k === 'num' ? Math.abs(o.v - x.v) : o.k === 'row' ? o.a.filter(function (c, i) { return c !== x.a[i]; }).length : (o.s !== x.s) + (o.c !== x.c) + (o.n !== x.n) + (o.b !== x.b); }
    out.sort(function (a, b) { return far(a) - far(b); });
    run.back = true;
    run.options = shuffle([x].concat(out.slice(0, 3)), run.rand);
    return true;
  }
  function truth(run) { return run.back ? run.q.x : run.q.y; }
  // Pick the next question. False if no fair one turned up. If the part on
  // screen is too short to settle it, the whole tape counts.
  function ask(run) {
    for (var n = 0; n < 600; n++) {
      var x = run.level.make(run.rand), e = entry(run, x);
      if (!fair(run.level, n < 300 ? tape(run) : run.all, x, e.p, e.turn)) continue;
      run.q = e; run.back = false;
      run.options = options(run);
      return true;
    }
    return false;
  }
  // The right answer and three that look tempting, shuffled.
  function options(run) {
    var x = run.q.x, y = run.q.y, last = run.all[run.all.length - 1], c = [x];
    if (y.k === 'num') {
      c.push(num(x.v + last.y.v - last.x.v), num(y.v + 1), num(y.v - 1), num(y.v + 2), num(y.v + 10), num(y.v - 2), num(x.v * 2));
    } else if (y.k === 'row') {
      var a = x.a, b = y.a;
      c.push(line(a.slice().reverse()), line(a.slice(1).concat(a[0])), line([a[3]].concat(a.slice(0, 3))), line(b.map(next)),
        line([b[1], b[0], b[2], b[3]]), line([b[0], b[1], b[3], b[2]]), line([b[3], b[1], b[2], b[0]]));
    } else {
      c.push(set(y, { c: next(y.c) }), set(y, { c: next(next(y.c)) }), set(y, { s: next(y.s) }), set(y, { s: next(next(y.s)) }),
        set(y, { n: y.n + 1 }), set(y, { b: 1 - y.b }));
      if (y.n > 1) c.push(set(y, { n: y.n - 1 }));
    }
    var first = c.shift();
    shuffle(c, run.rand);
    c.unshift(first);
    var out = [y];
    c.forEach(function (o) {
      if (out.length > 3 || (o.k === 'num' && o.v < 0) || (o.k === 'thing' && o.n > 6)) return;
      if (!out.some(function (q) { return same(q, o); })) out.push(o);
    });
    return shuffle(out, run.rand);
  }
  function shuffle(l, r) { for (var i = l.length - 1; i > 0; i--) { var j = int(r, 0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }

  // Answer with option i. The true result goes on the tape either way.
  function answer(run, i) {
    if (run.over) return false;
    var ok = same(run.options[i], truth(run));
    if (ok) run.right++; else run.misses++;
    run.all.push(run.q);
    run.over = run.right >= run.need || run.misses >= run.lives;
    return ok;
  }
  function stars(run) { return Math.max(0, MISSES - run.misses); }

  var api = { LEVELS: LEVELS, EXTRA: EXTRA, RIGHT_TO_WIN: RIGHT_TO_WIN, MISSES: MISSES, TAPE: TAPE, same: same, tape: tape, newRun: newRun, newFeed: newFeed, feed: feed, askBack: askBack, truth: truth, ask: ask, answer: answer, stars: stars };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
