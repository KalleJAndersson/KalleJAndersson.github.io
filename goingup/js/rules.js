/* Going Up? The rules: a solitaire where the lift goes one floor at a time. No page or canvas here.
 * A card is a number 0..51: floor (0 = A .. 12 = K) + 13 * suit. A card can be served when nothing lies on it
 * and it is one floor above or below the lift. No jump from K to A: the house has a roof and a cellar. */
(function (root) {
  'use strict';
  var FLOORS = 13, KEYS = 3, CHAIN = 5;       // every fifth guest in a row gives a key
  // Rows of cards; each letter is half a card wide and marks the left edge. A card lies on those half under it in the row above.
  // o card, b card with a suitcase (must be served twice)
  var LEVELS = [
    { name: 'Lobby',        deck: 14, rows: ['    o     o', '   o o   o o', '  o o o o o o'] },
    { name: 'Reception',    deck: 14, rows: ['  o o o o', ' o       o', '  o o o o', '   o o o'] },
    { name: 'Two towers',   deck: 14, rows: ['  o       o', ' o o     o o', 'o o o o o o o'] },
    { name: 'Palm court',   deck: 14, rows: ['     o o', '   o o o o', ' o o o o o o', '  o o   o o'] },
    { name: 'Luggage room', deck: 14, rows: ['  b   b   b', ' o o o o o o', '  o o o o o'] },
    { name: 'The bridge',   deck: 13, rows: ['o o       o o', ' o o     o o', '  o o o o o', '   o o o o'] },
    { name: 'Pyramid',      deck: 15, rows: ['      o', '     o o', '    o o o', '   o o o o', '  o o o o o'] },
    { name: 'Laundry',      deck: 13, rows: ['o   o   o   o', 'o   o   o   o', 'o   o   o   o', 'o   o   o   o', '  o   o   o'] },
    { name: 'Ballroom',     deck: 14, rows: ['  o o o o o', ' b o o o o b', '  o o o o o', '   o     o'] },
    { name: 'Wine cellar',  deck: 13, rows: ['   o     o', '  o o   o o', ' o o o o o o', 'o   o   o   o'] },
    { name: 'Diamond',      deck: 16, rows: ['      o', '     o o', '    o o o', '   o o o o', '    o o o', '     o o', '      o'] },
    { name: 'Conference',   deck: 14, rows: ['b o o o o o b', ' o o o o o o', '  o   o   o'] },
    { name: 'Hourglass',    deck: 14, rows: [' o o o o o o', '   o o o o', '     o o', '   o o o o', ' o o o o o o'] },
    { name: 'Four pillars', deck: 13, rows: ['o   o   o   o', 'o   o   o   o', 'o   b   b   o', 'o   o   o   o', 'o   o   o   o', '  o   o   o'] },
    { name: 'Kitchen',      deck: 14, rows: ['  o o   o o', ' o   o o   o', 'o o   o   o o', ' o o     o o', '  o       o'] },
    { name: 'Big suite',    deck: 14, rows: ['  b   o   b', ' o o o o o o', '  o o o o o', ' o o o o o o'] },
    { name: 'The crown',    deck: 15, rows: ['o     o     o', 'o   o   o   o', 'o o o o o o o', 'o o o o o o o'] },
    { name: 'Spiral',       deck: 14, rows: ['o o o o o', 'o       o o', 'o   b   o', 'o o   o o o', '  o o o o'] },
    { name: 'Penthouse',    deck: 15, rows: ['    b   b', '   o o o o', '  o o o o o', ' o o o o o o', 'o   o   o   o'] },
    { name: 'The roof',     deck: 15, rows: ['     o o', '   b o o b', ' o o o o o o', 'o o o o o o o', '  o o   o o'] }
  ];

  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function floor(card) { return card % 13; }
  function places(level) {
    var out = [];
    LEVELS[level - 1].rows.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (row[x] !== ' ') out.push({ x: x, y: y, bag: row[x] === 'b' ? 1 : 0, on: [] }); });
    // who lies on whom
    out.forEach(function (a, i) { out.forEach(function (b, j) { if (b.y === a.y + 1 && Math.abs(a.x - b.x) < 2) a.on.push(j); }); });
    return out;
  }
  function deal(level, seed) {
    var r = rng(level * 1009 + seed * 7919), deck = [], i, j, t;
    for (i = 0; i < 52; i++) deck[i] = i;
    for (i = 51; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    var cards = places(level).map(function (p) { p.card = deck.pop(); p.gone = false; return p; });
    var g = { level: level, seed: seed, cards: cards, left: cards.length, lift: deck.pop(), deck: deck.slice(0, LEVELS[level - 1].deck), keys: 0, chain: 0, dir: 0, ride: 0, score: 0, best: 0, past: [], undone: 0, last: null };
    return g;
  }
  function open(g, i) { var c = g.cards[i]; if (c.gone) return false; for (var k = 0; k < c.on.length; k++) if (!g.cards[c.on[k]].gone) return false; return true; }
  function fits(g, i) { return open(g, i) && Math.abs(floor(g.cards[i].card) - floor(g.lift)) === 1; }
  function moves(g) { var out = []; for (var i = 0; i < g.cards.length; i++) if (fits(g, i)) out.push(i); return out; }
  function keep(g) { g.past.push({ gone: g.cards.map(function (c) { return c.gone; }), bags: g.cards.map(function (c) { return c.bag; }), left: g.left, lift: g.lift, deck: g.deck.slice(), keys: g.keys, chain: g.chain, dir: g.dir, ride: g.ride, score: g.score }); }

  // Serve a guest. Points grow with the number in a row; going on in the same direction is an express ride and counts double.
  function serve(g, i, withKey) {
    if (withKey ? !(g.keys > 0 && open(g, i)) : !fits(g, i)) return null;
    keep(g);
    var c = g.cards[i], d = floor(c.card) - floor(g.lift), dir = d > 0 ? 1 : d < 0 ? -1 : g.dir;
    if (withKey) { g.keys--; g.ride = 1; } else g.ride = dir === g.dir ? g.ride + 1 : 1;
    g.dir = dir; g.chain++; g.best = Math.max(g.best, g.chain);
    var express = g.ride >= 3, pts = 10 * Math.min(g.chain, 12) * (express ? 2 : 1), key = false, bag = c.bag > 0;
    if (g.chain % CHAIN === 0 && g.keys < KEYS) { g.keys++; key = true; }
    g.lift = c.card; g.score += pts;
    if (bag) c.bag = 0; else { c.gone = true; g.left--; }
    return (g.last = { points: pts, express: express, key: key, bag: bag, dir: dir, won: g.left === 0 });
  }
  function draw(g) { if (!g.deck.length) return false; keep(g); g.lift = g.deck.pop(); g.chain = 0; g.ride = 0; g.dir = 0; return true; }
  var UNDO = 3;
  function undo(g) {
    if (!g.past.length || g.undone >= UNDO) return false;
    var p = g.past.pop(); g.cards.forEach(function (c, i) { c.gone = p.gone[i]; c.bag = p.bags[i]; });
    ['left', 'lift', 'deck', 'keys', 'chain', 'dir', 'ride', 'score'].forEach(function (k) { g[k] = p[k]; }); g.undone++; return true;
  }
  function stuck(g) { return g.left > 0 && !g.deck.length && !g.keys && !moves(g).length; }
  // Cards left in the deck and keys decide the stars, and are worth points too.
  function spare(g) { return g.deck.length + g.keys * 2; }
  function stars(g) { return g.left ? 0 : spare(g) >= 5 ? 3 : spare(g) >= 2 ? 2 : 1; }
  function finalScore(g) { return g.score + spare(g) * 50; }

  // A player that looks for the longest run it can see. good 0..1: how often it bothers to look.
  function bot(g, good, r) {
    var ms = moves(g);
    if (ms.length) {
      if (r() > good) return { serve: ms[Math.floor(r() * ms.length)] };
      var best = ms[0], top = -1; ms.forEach(function (m) { var v = run(g, m, 7) + r() * 0.3; if (v > top) { top = v; best = m; } }); return { serve: best };
    }
    if (g.keys && (g.deck.length < 5 || g.keys === KEYS || g.left < 4)) {
      var o = [], k; for (k = 0; k < g.cards.length; k++) if (open(g, k)) o.push(k);
      var b = o[0], t = -1; o.forEach(function (m) { var v = run(g, m, 6) + r() * 0.3; if (v > t) { t = v; b = m; } }); return { key: b };
    }
    return g.deck.length ? { draw: 1 } : null;
  }
  function run(g, i, deep) {
    var c = g.cards[i], lift = g.lift, bag = c.bag, n = 0, best = 0, j; g.lift = c.card; if (bag) c.bag = 0; else c.gone = true;
    if (deep > 1) for (j = 0; j < g.cards.length && best < deep - 1; j++) if (fits(g, j)) { n = run(g, j, deep - 1); if (n > best) best = n; }
    c.gone = false; c.bag = bag; g.lift = lift; return 1 + best;
  }
  function play(level, seed, good, r) {
    var g = deal(level, seed), m;
    while (g.left && (m = bot(g, good, r))) { if ('serve' in m) serve(g, m.serve); else if ('key' in m) serve(g, m.key, true); else draw(g); g.past.length = 0; }
    return g;
  }

  var api = { FLOORS: FLOORS, KEYS: KEYS, CHAIN: CHAIN, UNDO: UNDO, LEVELS: LEVELS, rng: rng, floor: floor, deal: deal, open: open, fits: fits, moves: moves, serve: serve, draw: draw, undo: undo, stuck: stuck, spare: spare, stars: stars, finalScore: finalScore, play: play };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
