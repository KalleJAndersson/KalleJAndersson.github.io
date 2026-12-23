/* Royal Flush. The rules: 25 cards on the bathroom wall. Draw a line through 1 to 5 neighbours to make a poker hand and
 * flush them. Every flush lets more water in; a good hand takes water out. No page or canvas here.
 * A card is 0..51: rank (0 = 2 .. 12 = A) + 13 * suit. JOKER is wild (a plunger); DUCK blocks and floats off when you flush next to it. */
(function (root) {
  'use strict';
  var W = 5, H = 5, JOKER = 100, DUCK = 101, FULL = 100, MAX = 5;
  // points, and how much water it takes away
  var HANDS = [
    { id: 'none',     name: 'Nothing',         points: 5,    drain: 0 },
    { id: 'pair',     name: 'Pair',            points: 20,   drain: 5 },
    { id: 'two',      name: 'Two pairs',       points: 60,   drain: 13 },
    { id: 'three',    name: 'Three of a kind', points: 80,   drain: 15 },
    { id: 'straight', name: 'Straight',        points: 200,  drain: 26 },
    { id: 'flush',    name: 'Flush',           points: 220,  drain: 26 },
    { id: 'house',    name: 'Full house',      points: 300,  drain: 29 },
    { id: 'four',     name: 'Four of a kind',  points: 450,  drain: 35 },
    { id: 'sflush',   name: 'Straight flush',  points: 1200, drain: 65 },
    { id: 'royal',    name: 'Royal flush!',    points: 3000, drain: 100 }
  ];
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  var cnt = new Int8Array(13);
  function plain(cards) {        // no jokers
    var n = cards.length, i, max = 0, pairs = 0, same = true, lo = 99, hi = -1, r;
    cnt.fill(0);
    for (i = 0; i < n; i++) { r = cards[i] % 13; cnt[r]++; if (r < lo) lo = r; if (r > hi) hi = r; if (((cards[i] / 13) | 0) !== ((cards[0] / 13) | 0)) same = false; }
    for (i = 0; i < 13; i++) { if (cnt[i] > max) max = cnt[i]; if (cnt[i] === 2) pairs++; }
    if (n === 5) {
      var run = max === 1 && (hi - lo === 4 || (cnt[12] && cnt[0] && cnt[1] && cnt[2] && cnt[3]));
      if (run && same) return lo === 8 ? 9 : 8;
      if (max >= 4) return 7; if (max === 3 && pairs) return 6; if (same) return 5; if (run) return 4;
    }
    return max >= 4 ? 7 : max === 3 ? 3 : pairs >= 2 ? 2 : max === 2 ? 1 : 0;
  }
  function rank(cards) {         // the best hand; a joker stands for any card (trying the suit of the others is enough)
    var j = cards.indexOf(JOKER); if (j < 0) return cards.length ? plain(cards) : 0;
    var c = cards.slice(), best = 0, v, one = cards.filter(function (k) { return k !== JOKER; })[0], suit = one === undefined ? 0 : ((one / 13) | 0) * 13;
    for (var k = 0; k < 13 && best < 9; k++) { c[j] = suit + k; v = rank(c); if (v > best) best = v; } return best;
  }

  function newGame(seed) {
    var g = { r: rng(seed), deck: [], grid: [], water: 28, score: 0, flushes: 0, over: false, best: 0, tally: HANDS.map(function () { return 0; }), id: 0, ids: [] };
    for (var i = 0; i < W * H; i++) { g.grid[i] = card(g, true); g.ids[i] = ++g.id; }
    return g;
  }
  function card(g, clean) {
    if (!clean && g.r() < 0.022) return JOKER;
    if (!clean && level(g) > 1 && g.r() < Math.min(0.07, 0.02 + 0.01 * level(g)) && g.grid.filter(function (c) { return c === DUCK; }).length < 4) return DUCK;
    if (!g.deck.length) { for (var i = 0; i < 52; i++) g.deck[i] = i; for (i = 51; i > 0; i--) { var j = Math.floor(g.r() * (i + 1)), t = g.deck[i]; g.deck[i] = g.deck[j]; g.deck[j] = t; } }
    return g.deck.pop();
  }
  // Every ten flushes a tap more is open: more water, and everything is worth more.
  function level(g) { return 1 + Math.floor(g.flushes / 10); }
  function rise(g) { return 7.5 + (level(g) - 1) * 3; }
  function next(i, j) { return i !== j && Math.abs(i % W - j % W) <= 1 && Math.abs(((i / W) | 0) - ((j / W) | 0)) <= 1; }
  function can(g, path, i) { return !g.over && g.grid[i] !== DUCK && path.length < MAX && path.indexOf(i) < 0 && (!path.length || next(path[path.length - 1], i)); }
  function hand(g, path) { return rank(path.map(function (i) { return g.grid[i]; })); }

  function flush(g, path) {
    if (g.over || !path.length || path.length > MAX) return null;
    for (var i = 0; i < path.length; i++) if (g.grid[path[i]] === DUCK || path.indexOf(path[i]) !== i || (i && !next(path[i - 1], path[i]))) return null;
    var h = hand(g, path), L = level(g), up = rise(g), ducks = [], was = g.water, res;
    g.grid.forEach(function (c, i) { if (c === DUCK && path.some(function (p) { return next(p, i); })) ducks.push(i); });
    var points = (HANDS[h].points + ducks.length * 25) * L; g.score += points; g.flushes++; g.tally[h]++; g.best = Math.max(g.best, h);
    g.water = Math.max(0, g.water - HANDS[h].drain - ducks.length * 3) + up;
    if (h === 9) g.water = 0;
    res = { hand: h, points: points, gone: path.concat(ducks), ducks: ducks, level: L, up: level(g) > L, from: was, falls: [] };
    // what is left falls down, new cards come from above
    for (var x = 0; x < W; x++) {
      var y = H - 1, k;
      for (k = H - 1; k >= 0; k--) { i = k * W + x; if (res.gone.indexOf(i) >= 0) continue; if (y !== k) { g.grid[y * W + x] = g.grid[i]; g.ids[y * W + x] = g.ids[i]; res.falls.push({ to: y * W + x, by: y - k }); } y--; }
      for (k = y; k >= 0; k--) { g.grid[k * W + x] = card(g); g.ids[k * W + x] = ++g.id; res.falls.push({ to: k * W + x, by: y + 1, fresh: true }); }
    }
    if (g.water >= FULL) { g.water = FULL; g.over = true; }
    res.over = g.over; return res;
  }
  // The best line on the board (for the hint, and for testing). deep: how many cards it may use.
  function best(g, deep) {
    var top = null;
    function go(path, cards) {
      var h = path.length > 1 ? rank(cards) : 0; if (h && (!top || h > top.hand || (h === top.hand && path.length < top.path.length))) top = { hand: h, path: path.slice() };
      if (path.length >= (deep || MAX)) return;
      var i = path[path.length - 1], x = i % W, y = (i / W) | 0;
      for (var b = Math.max(0, y - 1); b <= Math.min(H - 1, y + 1); b++) for (var a = Math.max(0, x - 1); a <= Math.min(W - 1, x + 1); a++) { var j = b * W + a; if (g.grid[j] !== DUCK && path.indexOf(j) < 0) { path.push(j); cards.push(g.grid[j]); go(path, cards); path.pop(); cards.pop(); } }
    }
    for (var i = 0; i < W * H; i++) if (g.grid[i] !== DUCK) go([i], [g.grid[i]]);
    return top || { hand: 0, path: [g.grid.findIndex(function (c) { return c !== DUCK; })] };
  }
  var api = { W: W, H: H, JOKER: JOKER, DUCK: DUCK, FULL: FULL, MAX: MAX, HANDS: HANDS, rng: rng, rank: rank, newGame: newGame, level: level, rise: rise, next: next, can: can, hand: hand, flush: flush, best: best };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
