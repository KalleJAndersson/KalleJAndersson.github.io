/* Paradice: the rules, no page. Ten empty plots on a floating island, five dice, up to three rolls a day.
 * Every day one plot is built: each plot wants its own kind of roll. What is built next to finished plots is worth a
 * quarter more for each of them. A roll that does not fit brings a goat: no points, and no help to its neighbours.
 * The dice of a round come from its seed (day, throw, die), so two players with one seed have the same luck. */
(function (root) {
  'use strict';
  var DAYS = 10, THROWS = 3, WISHES = 3, WISH = 10;
  // Plots in rows of 3, 4 and 3; x and y in steps between plots.
  var SPOTS = [[-1, 0], [0, 0], [1, 0], [-1.5, 1], [-0.5, 1], [0.5, 1], [1.5, 1], [-1, 2], [0, 2], [1, 2]].map(function (p) { return { x: p[0], y: p[1] }; });
  var NEXT = SPOTS.map(function (a, i) { return SPOTS.map(function (b, j) { return j; }).filter(function (j) { var b = SPOTS[j]; return j !== i && Math.abs(a.y - b.y) <= 1 && Math.abs(a.x - b.x) <= (a.y === b.y ? 1 : 0.5); }); });
  var KINDS = {
    any: { name: 'Any dice', build: 'Flower garden' }, low: { name: '10 or less', build: 'Duck pond' }, high: { name: '22 or more', build: 'Star tower' }, pairs: { name: '2 pairs', build: 'Twin cottages' }, three: { name: '3 alike', build: 'Orchard' },
    four: { name: '4 alike', build: 'Windmill' }, full: { name: 'Full house', build: 'Grand house' }, run4: { name: '4 in a row', build: 'Stone bridge' }, run5: { name: '5 in a row', build: 'Rainbow falls' }, five: { name: '5 alike', build: 'Dragon castle' }
  };
  var LIST = Object.keys(KINDS);

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function face(seed, day, n, die) { var r = rng((seed ^ (day * 7919 + n * 104729 + die * 1299709 + 17)) >>> 0); r(); return 1 + Math.floor(r() * 6); }

  // What five dice give on a plot of this kind, without neighbours.
  function value(kind, dice) {
    var n = [0, 0, 0, 0, 0, 0, 0], sum = 0, run = 0, best = 0, i, top, pairs = 0; dice.forEach(function (d) { n[d]++; sum += d; });
    for (i = 1; i <= 6; i++) { run = n[i] ? run + 1 : 0; best = Math.max(best, run); if (n[i] >= 2) pairs++; if (n[i] >= 4) pairs++; } top = Math.max.apply(null, n);
    if (kind === 'any') return sum;
    if (kind === 'low') return sum <= 10 ? 25 : 0;
    if (kind === 'high') return sum >= 22 ? 25 : 0;
    if (kind === 'pairs') return pairs >= 2 ? 20 : 0;
    if (kind === 'three') return top >= 3 ? 10 + sum : 0;
    if (kind === 'four') return top >= 4 ? 30 + sum : 0;
    if (kind === 'full') return (top === 3 && pairs >= 2) || top === 5 ? 35 : 0;
    if (kind === 'run4') return best >= 4 ? 30 : 0;
    if (kind === 'run5') return best >= 5 ? 45 : 0;
    return top === 5 ? 80 : 0;
  }

  function newGame(seed, players) {
    var r = rng(seed), kinds = LIST.slice(), i, j, t, g = { seed: seed, day: 1, turn: 0, players: [], over: false, throws: 0, dice: [] };
    for (i = kinds.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
    for (i = 0; i < (players || 1); i++) g.players.push({ score: 0, wishes: WISHES, goats: 0, most: 0, plots: kinds.map(function (k) { return { kind: k, built: false, goat: false, points: 0 }; }) });
    fresh(g); return g;
  }
  function me(g) { return g.players[g.turn]; }
  function fresh(g) { g.throws = 0; g.dice = [0, 1, 2, 3, 4].map(function () { return { v: 0, keep: false, n: 0 }; }); }
  // Throws the dice that are not kept. Returns which ones, or null.
  function roll(g) {
    if (g.over || g.throws >= THROWS) return null;
    var out = []; g.dice.forEach(function (d, i) { if (g.throws && d.keep) return; d.v = face(g.seed, g.day, g.throws + 1, i); d.keep = false; out.push(i); }); if (!out.length) return null;
    g.throws++; return out;
  }
  function keep(g, i) { if (!g.throws || g.over || g.throws >= THROWS) return false; g.dice[i].keep = !g.dice[i].keep; return true; }
  // A wish turns one die up by one (a six becomes a one).
  function wish(g, i) { var p = me(g); if (!g.throws || g.over || !p.wishes) return false; p.wishes--; g.dice[i].v = g.dice[i].v % 6 + 1; return true; }
  function helpers(p, i) { return NEXT[i].filter(function (j) { return p.plots[j].built; }).length; }
  function worth(p, i, dice) { return p.plots[i].built || p.plots[i].goat ? 0 : Math.round(value(p.plots[i].kind, dice) * (1 + 0.25 * helpers(p, i))); }
  function values(g) { return g.dice.map(function (d) { return d.v; }); }
  function build(g, i) {
    var p = me(g), q = p.plots[i]; if (!g.throws || g.over || q.built || q.goat) return null;
    var pts = worth(p, i, values(g)), e = { player: g.turn, plot: i, points: pts, helpers: helpers(p, i), kind: q.kind, day: g.day };
    q.points = pts; if (pts) q.built = true; else { q.goat = true; p.goats++; } p.score += pts; p.most = Math.max(p.most, pts);
    g.turn++; if (g.turn >= g.players.length) { g.turn = 0; g.day++; }
    if (g.day > DAYS) { g.over = true; g.turn = 0; g.day = DAYS; g.players.forEach(function (o) { o.bonus = o.wishes * WISH; o.score += o.bonus; }); } else fresh(g);
    return e;
  }

  // ---------- a player that thinks: the other islander, and the one that tests the balance ----------
  // All throws of five dice as sorted hands, and for each set of kept dice how likely every hand is.
  var hands = null, chance = {}, index = {};
  function prepare() {
    if (hands) return; hands = []; (function deal(l, from) { if (l.length === 5) { index[l.join('')] = hands.length; hands.push(l); return; } for (var i = from; i <= 6; i++) deal(l.concat(i), i); })([], 1);
  }
  function odds(kept) {
    var k = kept.join(''); if (chance[k]) return chance[k];
    var out = []; if (kept.length === 5) out = [[index[k], 1]]; else { var sum = {}; for (var v = 1; v <= 6; v++) odds(kept.concat(v).sort()).forEach(function (o) { sum[o[0]] = (sum[o[0]] || 0) + o[1] / 6; }); out = Object.keys(sum).map(function (i) { return [+i, sum[i]]; }); }
    return chance[k] = out;
  }
  var USUAL = { any: 21, low: 9, high: 12, pairs: 17, three: 20, four: 14, full: 15, run4: 20, run5: 14, five: 5 };       // about what a plot brings in the end
  function choice(p, dice) {
    var best = -1, top = -1e9, i; for (i = 0; i < p.plots.length; i++) { var q = p.plots[i]; if (q.built || q.goat) continue; var w = worth(p, i, dice), open = NEXT[i].filter(function (j) { return !p.plots[j].built && !p.plots[j].goat; }).length, v = w - USUAL[q.kind] * (1 + 0.25 * helpers(p, i)) * 0.9 + (w ? open * 3.2 : 0) - 0.35 * USUAL[q.kind] * open / 6; if (v > top) { top = v; best = i; } }
    return { plot: best, v: top };
  }
  function keeps(h) { var out = {}, m, l; for (m = 0; m < 32; m++) { l = h.filter(function (_, i) { return m >> i & 1; }); out[l.join('')] = l; } return Object.keys(out).map(function (k) { return out[k]; }); }
  function plan(p) {
    prepare(); var v0 = hands.map(function (h) { return choice(p, h).v; });
    function better(v) { var memo = {}; return hands.map(function (h) { var top = -1e9, best = null; keeps(h).forEach(function (l) { var k = l.join(''), e = memo[k]; if (e === undefined) { e = 0; odds(l).forEach(function (o) { e += o[1] * v[o[0]]; }); memo[k] = e; } if (e > top + 1e-9) { top = e; best = l; } }); return { v: top, keep: best }; }); }
    var one = better(v0), two = better(one.map(function (o) { return o.v; })); return { 1: two, 2: one };
  }
  // What to do now: { build: plot }, { wish: die } or { keep: [true, ...] } before the next throw.
  function think(g, sharp, rnd) {
    var p = me(g), d = values(g), h = d.slice().sort(), i; if (!g.plan || g.plan.day !== g.day || g.plan.turn !== g.turn) g.plan = { day: g.day, turn: g.turn, p: plan(p) };
    var now = choice(p, d);
    if (g.throws >= THROWS) {
      if (p.wishes) { var up = -1, gain = 13; d.forEach(function (v, k) { var e = d.slice(); e[k] = v % 6 + 1; var b = choice(p, e).v - now.v; if (b > gain) { gain = b; up = k; } }); if (up >= 0) return { wish: up }; }
      return { build: now.plot };
    }
    var o = g.plan.p[g.throws][index[h.join('')]], l = o.keep.slice(); if (l.length === 5) return { build: now.plot };
    var mask = d.map(function (v) { var k = l.indexOf(v); if (k < 0) return false; l.splice(k, 1); return true; }); if (rnd && rnd() > sharp) { i = Math.floor(rnd() * 5); mask[i] = !mask[i]; if (mask.every(Boolean)) mask[i] = false; }
    return { keep: mask };
  }

  var api = { DAYS: DAYS, THROWS: THROWS, WISHES: WISHES, WISH: WISH, SPOTS: SPOTS, NEXT: NEXT, KINDS: KINDS, LIST: LIST, rng: rng, face: face, value: value, newGame: newGame, me: me, roll: roll, keep: keep, wish: wish, helpers: helpers, worth: worth, values: values, build: build, choice: choice, think: think };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
