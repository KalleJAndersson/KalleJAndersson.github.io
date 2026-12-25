/*
 * The Lamplighter of Königsberg: towns, letters and the things you can add
 * to the town. Map space is 100 wide and 140 tall (portrait, for phones).
 *
 * A node is an island { id, x, y, r } or a river bank { kind: 'bank',
 * side: 'top' | 'bottom' }. An edge is [from, to] or [from, to, kind] where
 * kind is 'oneway' (only from -> to) or 'ferry' (optional, at most once).
 * Levels may also set:
 *   start: node id     the walk must start here
 *   end: node id       the walk must end here ('start' = back where you began)
 *   build: { count, sites: [edges] }   build `count` new bridges first
 *   close: { count }                   close `count` bridges for repairs first
 *   expect: 'possible' | 'impossible'  checked by the tests
 */
(function (root) {
  'use strict';

  var N = { id: 'n', kind: 'bank', side: 'top', name: 'North Bank' };
  var S = { id: 's', kind: 'bank', side: 'bottom', name: 'South Bank' };
  function bank(b, name) { var o = {}; for (var k in b) o[k] = b[k]; if (name) o.name = name; return o; }
  function isle(id, x, y, name, extra) {
    var o = { id: id, x: x, y: y, r: 11, name: name };
    for (var k in extra || {}) o[k] = extra[k];
    return o;
  }

  var DISTRICTS = [
    { id: 'altstadt', name: 'Altstadt', lanterns: 0, blurb: 'The old town. Learn to light a bridge with every step.' },
    { id: 'kneiphof', name: 'Kneiphof', lanterns: 8, blurb: 'The cathedral island. Some walks must end back at the inn.' },
    { id: 'builders', name: 'Builders\' Quarter', lanterns: 20, blurb: 'Carpenters ask where new bridges should go, and which to close.' },
    { id: 'canals', name: 'The Canals', lanterns: 32, blurb: 'Ferries you may take once, and one-way bridges over the locks.' },
    { id: 'market', name: 'Winter Market', lanterns: 46, blurb: 'The whole town, lit for the Christmas market.' },
    { id: 'harbour', name: 'The Harbour', lanterns: 62, blurb: 'Big towns by the sea, with more bridges, arrows and ferries than ever.' }
  ];

  // Königsberg in 1736: the Kneiphof island, the Lomse island and two banks.
  var KB_NODES = [bank(N, 'Altstadt Bank'), isle('k', 38, 70, 'Kneiphof', { r: 14 }), isle('l', 80, 70, 'Lomse', { r: 10 }), bank(S, 'Vorstadt Bank')];
  var KB_EDGES = [['n', 'k'], ['n', 'k'], ['s', 'k'], ['s', 'k'], ['n', 'l'], ['s', 'l'], ['k', 'l']];

  var LEVELS = [
    // ---------- Altstadt ----------
    {
      id: 'first-lantern', district: 'altstadt', name: 'The First Lantern',
      intro: 'Tap the North Bank to begin, then tap each bridge to cross it and light its lantern.',
      nodes: [bank(N), isle('a', 50, 70, 'Fischmarkt', { r: 13 }), bank(S)],
      edges: [['n', 'a'], ['a', 's']], expect: 'possible'
    },
    {
      id: 'twin-bridges', district: 'altstadt', name: 'Twin Bridges',
      intro: 'Every bridge exactly once. Where you start matters.',
      nodes: [bank(N), isle('a', 50, 72, 'Fischmarkt', { r: 13 }), bank(S)],
      edges: [['n', 'a'], ['n', 'a'], ['a', 's']], expect: 'possible'
    },
    {
      id: 'the-loop', district: 'altstadt', name: 'Round the Mill Pond',
      intro: 'Three little islands and the bank. Light all four lanterns.',
      nodes: [bank(N), isle('a', 50, 50, 'Mill Island'), isle('b', 26, 98, 'Tanners'), isle('c', 74, 98, 'Dyers')],
      edges: [['n', 'a'], ['a', 'b'], ['b', 'c'], ['c', 'a']], expect: 'possible'
    },
    {
      id: 'market-square', district: 'altstadt', name: 'Market Square',
      intro: 'Some towns let you begin anywhere at all.',
      nodes: [bank(N), isle('a', 27, 70, 'Fischmarkt'), isle('b', 73, 70, 'Holzwiese'), bank(S)],
      edges: [['n', 'a'], ['n', 'b'], ['a', 'b'], ['a', 'b'], ['a', 's'], ['b', 's']], expect: 'possible'
    },
    {
      id: 'crooked-lane', district: 'altstadt', name: 'Crooked Lane',
      intro: 'Careful: a bridge you cross too early can leave lanterns stranded behind you.',
      nodes: [isle('a', 24, 34, 'Rossgarten', { r: 10 }), isle('b', 76, 34, 'Tragheim', { r: 10 }), isle('c', 50, 60, 'Steindamm', { r: 10 }),
        isle('d', 50, 88, 'Laak', { r: 10 }), isle('e', 24, 114, 'Sackheim', { r: 10 }), isle('f', 76, 114, 'Haberberg', { r: 10 })],
      edges: [['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'd']], expect: 'possible'
    },

    // ---------- Kneiphof ----------
    {
      id: 'home-for-supper', district: 'kneiphof', name: 'Home for Supper',
      intro: 'Start at the inn and finish back at the inn. Supper is waiting.',
      nodes: [bank(N), isle('h', 28, 68, 'The Inn', { inn: true }), isle('g', 72, 62, 'Cathedral', { church: true }), bank(S)],
      edges: [['n', 'h'], ['n', 'g'], ['h', 'g'], ['h', 'g'], ['h', 's'], ['g', 's']],
      start: 'h', end: 'start', expect: 'possible'
    },
    {
      id: 'long-way-round', district: 'kneiphof', name: 'The Long Way Round',
      intro: 'Don\'t hurry home. The middle island has two loops.',
      nodes: [bank(N), isle('h', 18, 70, 'The Inn', { inn: true, r: 10 }), isle('m', 51, 70, 'Kneiphof', { r: 12 }), isle('c', 84, 70, 'Lomse', { r: 10 }), bank(S)],
      edges: [['h', 'n'], ['n', 'm'], ['m', 'h'], ['m', 's'], ['s', 'c'], ['c', 'm']],
      start: 'h', end: 'start', expect: 'possible'
    },
    {
      id: 'bakers-row', district: 'kneiphof', name: 'Bakers\' Row',
      intro: 'Twelve lanterns before the bread is out of the oven.',
      nodes: [bank(N), isle('h', 24, 50, 'The Inn', { inn: true, r: 10 }), isle('a', 76, 48, 'Bakehouse', { r: 10 }), isle('b', 50, 78, 'Mill', { r: 10 }),
        isle('c', 24, 106, 'Granary', { r: 10 }), isle('d', 76, 106, 'Ovens', { r: 10 }), bank(S)],
      edges: [['n', 'h'], ['n', 'a'], ['h', 'a'], ['h', 'b'], ['a', 'b'], ['b', 'c'], ['b', 'd'], ['c', 'd'], ['c', 's'], ['d', 's'], ['h', 'c'], ['a', 'd']],
      start: 'h', end: 'start', expect: 'possible'
    },
    {
      id: 'seven-bridges', district: 'kneiphof', name: 'The Seven Bridges',
      teachesClaim: true, claim: true,
      intro: 'The real Königsberg. The whole town argues whether this walk can be done. Try it, and if you are sure it cannot, write to Mr Euler.',
      nodes: KB_NODES, edges: KB_EDGES, expect: 'impossible'
    },
    {
      id: 'eulers-count', district: 'kneiphof', name: 'Euler\'s Count',
      intro: 'Count the bridges on each piece of land. Odd counts are where a walk must begin and end.',
      nodes: [bank(N), isle('a', 24, 44, 'Löbenicht', { r: 10 }), isle('b', 76, 44, 'Sackheim', { r: 10 }), isle('c', 50, 74, 'Kneiphof', { r: 11 }),
        isle('d', 24, 104, 'Haberberg', { r: 10 }), isle('e', 76, 104, 'Lomse', { r: 10 }), bank(S)],
      edges: [['n', 'a'], ['n', 'b'], ['a', 'b'], ['a', 'c'], ['b', 'c'], ['c', 'd'], ['c', 'e'], ['d', 'e'], ['d', 's'], ['e', 's'], ['a', 'd']],
      expect: 'possible'
    },
    {
      id: 'merchants-wager', district: 'kneiphof', name: 'The Merchant\'s Wager',
      intro: 'A merchant bets a barrel of herring that this walk can be done. Can it?',
      nodes: [bank(N), isle('a', 28, 50, 'Speicher', { r: 10 }), isle('b', 74, 40, 'Weidendamm', { r: 10 }), isle('c', 72, 84, 'Holländer', { r: 11 }),
        isle('d', 28, 96, 'Kai', { r: 10 }), bank(S)],
      edges: [['n', 'a'], ['n', 'b'], ['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'a'], ['a', 'c'], ['d', 's'], ['c', 's'], ['c', 's']],
      expect: 'impossible'
    },

    // ---------- Builders' Quarter ----------
    {
      id: 'mend-the-town', district: 'builders', name: 'Mend the Town',
      intro: 'The council will pay for one new bridge. Choose a site so the walk over every bridge works, then walk it.',
      nodes: KB_NODES, edges: KB_EDGES,
      build: { count: 1, sites: [['n', 'l'], ['k', 'l'], ['s', 'l']] }, expect: 'possible'
    },
    {
      id: 'come-home', district: 'builders', name: 'Come Home Again',
      intro: 'Two new bridges this time, so the walk can end right where it began.',
      nodes: KB_NODES, edges: KB_EDGES, end: 'start',
      build: { count: 2, sites: [['n', 'k'], ['s', 'k'], ['n', 'l'], ['s', 'l'], ['k', 'l']] }, expect: 'possible'
    },
    {
      id: 'inn-to-cathedral', district: 'builders', name: 'From the Inn to Vespers',
      intro: 'Leave the inn, light every bridge, and arrive at the cathedral for evening prayers. One new bridge.',
      nodes: [bank(N), isle('h', 25, 56, 'The Inn', { inn: true }), isle('g', 75, 56, 'Cathedral', { church: true }),
        isle('a', 25, 98, 'Kai'), isle('b', 75, 98, 'Laak'), bank(S)],
      edges: [['n', 'h'], ['n', 'g'], ['h', 'g'], ['h', 'a'], ['g', 'b'], ['a', 'b'], ['a', 's'], ['b', 's']],
      start: 'h', end: 'g',
      build: { count: 1, sites: [['h', 'a'], ['a', 'b'], ['g', 'b'], ['a', 's']] }, expect: 'possible'
    },
    {
      id: 'repair-season', district: 'builders', name: 'Repair Season',
      intro: 'One bridge must close for repairs. Tap a bridge to close it, then light all the others.',
      nodes: [bank(N), isle('a', 20, 54, 'Speicher', { r: 10 }), isle('b', 54, 46, 'Weidendamm', { r: 10 }), isle('c', 85, 62, 'Lastadie', { r: 9 }),
        isle('d', 38, 96, 'Kai', { r: 10 }), isle('e', 76, 100, 'Laak', { r: 10 }), bank(S)],
      edges: [['n', 'a'], ['n', 'b'], ['n', 'c'], ['a', 'b'], ['b', 'c'], ['a', 'd'], ['b', 'd'], ['d', 'e'], ['c', 'e'], ['e', 's'], ['d', 's'], ['b', 'e']],
      close: { count: 1 }, expect: 'possible'
    },
    {
      id: 'bridge-too-many', district: 'builders', name: 'Two Bridges Too Many',
      intro: 'Close two bridges so the walk can end where it started.',
      nodes: [bank(N), isle('a', 24, 44, 'Löbenicht', { r: 10 }), isle('b', 76, 44, 'Sackheim', { r: 10 }), isle('c', 50, 74, 'Kneiphof', { r: 11 }),
        isle('d', 24, 104, 'Haberberg', { r: 10 }), isle('e', 76, 104, 'Lomse', { r: 10 }), bank(S)],
      edges: [['n', 'a'], ['n', 'b'], ['a', 'b'], ['a', 'c'], ['b', 'c'], ['c', 'd'], ['c', 'e'], ['d', 'e'], ['d', 's'], ['e', 's']],
      end: 'start', close: { count: 2 }, expect: 'possible'
    },
    {
      id: 'new-quarter', district: 'builders', name: 'The New Quarter',
      intro: 'Two new bridges. Your walk starts at the inn tonight.',
      nodes: [bank(N), isle('h', 20, 50, 'The Inn', { inn: true, r: 10 }), isle('a', 56, 40, 'Rossgarten', { r: 10 }), isle('b', 86, 66, 'Tragheim', { r: 9 }),
        isle('c', 30, 92, 'Mitteltor', { r: 10 }), isle('d', 70, 100, 'Neue Gasse', { r: 10 }), bank(S)],
      edges: [['n', 'h'], ['n', 'a'], ['h', 'a'], ['a', 'b'], ['h', 'c'], ['a', 'c'], ['c', 'd'], ['b', 'd'], ['d', 's'], ['c', 's']],
      start: 'h',
      build: { count: 2, sites: [['a', 'b'], ['b', 'd'], ['a', 'd'], ['h', 'c'], ['c', 's'], ['n', 'a']] }, expect: 'possible'
    },

    // ---------- The Canals ----------
    {
      id: 'the-ferryman', district: 'canals', name: 'The Ferryman',
      intro: 'A ferry is optional, and you can take it once. Bridges you still must cross.',
      nodes: KB_NODES, edges: KB_EDGES.concat([['k', 'l', 'ferry']]), claim: true, expect: 'possible'
    },
    {
      id: 'two-ferries', district: 'canals', name: 'Two Ferrymen',
      intro: 'Two ferrymen wait with their lanterns. Take neither boat, one, or both?',
      nodes: [bank(N), isle('a', 24, 44, 'Löbenicht', { r: 10 }), isle('b', 76, 44, 'Sackheim', { r: 10 }), isle('c', 50, 74, 'Kneiphof', { r: 11 }),
        isle('d', 24, 104, 'Haberberg', { r: 10 }), isle('e', 76, 104, 'Lomse', { r: 10 }), bank(S)],
      edges: [['n', 'a'], ['n', 'b'], ['a', 'b'], ['a', 'c'], ['b', 'c'], ['c', 'd'], ['c', 'e'], ['d', 'e'], ['d', 's'], ['e', 's'], ['a', 'd', 'ferry'], ['b', 'e', 'ferry']],
      end: 'start', claim: true, expect: 'possible'
    },
    {
      id: 'against-current', district: 'canals', name: 'Against the Current',
      intro: 'Arrowed bridges cross the lock gates. You can only go the way the arrow points.',
      nodes: [bank(N), isle('a', 27, 70, 'Lock Keeper'), isle('b', 73, 70, 'Weir'), bank(S)],
      edges: [['n', 'a', 'oneway'], ['b', 'n', 'oneway'], ['a', 'b'], ['b', 'a', 'oneway'], ['a', 's', 'oneway'], ['s', 'b', 'oneway'], ['a', 'b']],
      claim: true, expect: 'possible'
    },
    {
      id: 'lock-gates', district: 'canals', name: 'Lock Gates',
      intro: 'Out from the inn and home again, with the locks open one way only.',
      nodes: [bank(N), isle('h', 24, 50, 'The Inn', { inn: true, r: 10 }), isle('a', 76, 48, 'Upper Lock', { r: 10 }), isle('b', 50, 78, 'Basin', { r: 10 }),
        isle('c', 24, 106, 'Lower Lock', { r: 10 }), isle('d', 76, 106, 'Boathouse', { r: 10 }), bank(S)],
      edges: [['n', 'h'], ['n', 'a'], ['a', 'h', 'oneway'], ['h', 'b'], ['b', 'a', 'oneway'], ['a', 'd'], ['d', 'b'], ['b', 'c'], ['c', 'd', 'oneway'],
        ['d', 's'], ['s', 'c', 'oneway'], ['c', 'h', 'oneway']],
      start: 'h', end: 'start', claim: true, expect: 'possible'
    },
    {
      id: 'frozen-weir', district: 'canals', name: 'The Frozen Weir',
      intro: 'Only two odd counts tonight, so surely it can be done? Look at the arrows before you write. Look at the arrows before you write.',
      nodes: [bank(N), isle('a', 27, 66, 'Weir'), isle('b', 73, 66, 'Sluice'), bank(S)],
      edges: [['n', 'a'], ['n', 'b'], ['a', 'b', 'oneway'], ['a', 'b', 'oneway'], ['a', 's', 'oneway'], ['s', 'b', 'oneway'], ['a', 's', 'oneway'], ['s', 'b', 'oneway']],
      claim: true, expect: 'impossible'
    },
    {
      id: 'grand-tour', district: 'canals', name: 'The Grand Tour',
      intro: 'From the inn to the cathedral, by bridge, lock and ferry.',
      nodes: [bank(N), isle('h', 20, 46, 'The Inn', { inn: true, r: 10 }), isle('a', 56, 36, 'Rossgarten', { r: 10 }), isle('b', 86, 62, 'Tragheim', { r: 9 }),
        isle('c', 30, 88, 'Kneiphof', { r: 10 }), isle('g', 70, 98, 'Cathedral', { church: true, r: 10 }), bank(S)],
      edges: [['n', 'h'], ['n', 'a'], ['h', 'a', 'oneway'], ['a', 'b'], ['h', 'c'], ['c', 'a', 'oneway'], ['c', 'g'], ['b', 'g', 'oneway'], ['g', 's'], ['s', 'c', 'oneway'],
        ['a', 'g', 'ferry']],
      start: 'h', end: 'g', claim: true, expect: 'possible'
    },

    // ---------- Winter Market ----------
    {
      id: 'christmas-market', district: 'market', name: 'The Christmas Market',
      intro: 'Two new bridges for the market, and the old ferryman is still about.',
      nodes: [bank(N, 'Castle Bank'), isle('a', 22, 42, 'Stalls', { r: 10 }), isle('b', 78, 42, 'Carousel', { r: 10 }), isle('c', 50, 70, 'Market Square', { r: 12 }),
        isle('d', 22, 100, 'Gingerbread', { r: 10 }), isle('e', 78, 100, 'Mulled Wine', { r: 10 }), bank(S, 'Harbour Bank')],
      edges: [['n', 'a'], ['n', 'b'], ['a', 'c'], ['b', 'c'], ['c', 'd'], ['c', 'e'], ['d', 'e'], ['d', 's'], ['e', 's'], ['a', 'b', 'ferry']],
      end: 'start',
      build: { count: 2, sites: [['a', 'd'], ['b', 'e'], ['a', 'b'], ['d', 'e'], ['c', 'e']] }, expect: 'possible'
    },
    {
      id: 'candlelight', district: 'market', name: 'Candlelight Procession',
      intro: 'The procession leaves the cathedral and must return there. One bridge is closed for the stalls.',
      nodes: [bank(N), isle('g', 50, 40, 'Cathedral', { church: true, r: 11 }), isle('a', 20, 66, 'Speicher', { r: 9 }), isle('b', 80, 66, 'Lastadie', { r: 9 }),
        isle('c', 34, 104, 'Kai', { r: 10 }), isle('d', 68, 104, 'Laak', { r: 10 }), bank(S)],
      edges: [['n', 'g'], ['g', 'a'], ['b', 'g', 'oneway'], ['a', 'n'], ['n', 'b'], ['a', 'c'], ['c', 'd', 'oneway'], ['d', 'b'], ['c', 's'], ['s', 'd', 'oneway'], ['g', 'd'], ['a', 'c']],
      start: 'g', end: 'start', close: { count: 1 }, expect: 'possible'
    },
    {
      id: 'whole-town', district: 'market', name: 'The Whole Town Lit',
      intro: 'Every lantern in Königsberg, one walk, home to the inn by midnight.',
      nodes: [bank(N), isle('a', 18, 36, 'Löbenicht', { r: 8 }), isle('b', 50, 32, 'Altstadt', { r: 9 }), isle('c', 82, 36, 'Sackheim', { r: 8 }),
        isle('h', 30, 70, 'The Inn', { inn: true, r: 10 }), isle('k', 70, 70, 'Kneiphof', { r: 10 }),
        isle('d', 18, 106, 'Haberberg', { r: 8 }), isle('e', 50, 108, 'Lomse', { r: 9 }), isle('f', 82, 106, 'Laak', { r: 8 }), bank(S)],
      edges: [['n', 'a'], ['n', 'a'], ['n', 'c'], ['n', 'c'], ['a', 'b'], ['b', 'c'], ['a', 'h'], ['b', 'h'], ['b', 'k'], ['c', 'k'], ['h', 'k'], ['h', 'k'],
        ['h', 'd'], ['h', 'e'], ['k', 'e'], ['k', 'f'], ['d', 'e'], ['e', 'f'], ['d', 's'], ['d', 's'], ['f', 's'], ['f', 's']],
      start: 'h', end: 'start', claim: true, expect: 'possible'
    },

    // ---------- The Harbour (bigger towns, added 25 Dec 2026) ----------
    {
      id: 'ropewalk', district: 'harbour', name: 'The Ropewalk',
      intro: 'Out from the inn, every quay lit, and home again.',
      nodes: [bank(N), isle('a', 30, 38, 'Löbenicht', { r: 9 }), isle('b', 70, 38, 'Altstadt', { r: 9 }), isle('c', 14, 71, 'Sackheim', { r: 9 }), isle('d', 50, 71, 'The Inn', { inn: true, r: 9 }),
        isle('e', 86, 71, 'Lomse', { r: 9 }), isle('f', 30, 104, 'Haberberg', { r: 9 }), isle('g', 70, 104, 'Laak', { r: 9 }), bank(S)],
      edges: [['n', 'a'], ['n', 'a'], ['n', 'b'], ['n', 'b'], ['a', 'b'], ['a', 'd'], ['b', 'd'], ['b', 'e'], ['c', 'd'], ['d', 'e'], ['c', 'f'],
        ['d', 'f'], ['d', 'g'], ['e', 'g'], ['f', 's'], ['f', 's'], ['g', 's'], ['g', 's'], ['b', 'e']],
      start: 'd', end: 'start', expect: 'possible'
    },
    {
      id: 'two-tides', district: 'harbour', name: 'Two Tides',
      intro: 'Twenty bridges and no inn tonight. Where must a walk like this begin?',
      nodes: [bank(N), isle('a', 18, 36, 'Löbenicht', { r: 8 }), isle('b', 50, 32, 'Altstadt', { r: 8 }), isle('c', 82, 36, 'Sackheim', { r: 8 }), isle('d', 30, 70, 'Kneiphof', { r: 8 }),
        isle('e', 70, 70, 'Lomse', { r: 8 }), isle('f', 18, 106, 'Haberberg', { r: 8 }), isle('g', 50, 108, 'Laak', { r: 8 }), isle('h', 82, 106, 'Speicher', { r: 8 }), bank(S)],
      edges: [['n', 'a'], ['n', 'c'], ['n', 'a'], ['n', 'c'], ['a', 'b'], ['b', 'c'], ['b', 'd'], ['b', 'e'], ['c', 'e'], ['d', 'e'], ['d', 'f'],
        ['d', 'g'], ['e', 'g'], ['e', 'h'], ['f', 'g'], ['g', 'h'], ['f', 's'], ['h', 's'], ['f', 's'], ['h', 's']],
      expect: 'possible'
    },
    {
      id: 'harbour-master', district: 'harbour', name: 'The Harbour Master',
      intro: 'He has put up new arrows and swears the round can still be done. Can it?',
      nodes: [bank(N), isle('a', 30, 38, 'Löbenicht', { r: 9 }), isle('b', 70, 38, 'Altstadt', { r: 9 }), isle('c', 14, 71, 'Sackheim', { r: 9 }), isle('d', 50, 71, 'Kneiphof', { r: 9 }),
        isle('e', 86, 71, 'Lomse', { r: 9 }), isle('f', 30, 104, 'Haberberg', { r: 9 }), isle('g', 70, 104, 'Laak', { r: 9 }), bank(S)],
      edges: [['n', 'a', 'oneway'], ['n', 'a', 'oneway'], ['n', 'b'], ['n', 'b'], ['c', 'a', 'oneway'], ['a', 'd'], ['b', 'd'], ['b', 'e'], ['c', 'd'], ['e', 'd', 'oneway'], ['c', 'f'],
        ['d', 'f', 'oneway'], ['d', 'g', 'oneway'], ['e', 'g'], ['f', 's'], ['f', 's'], ['g', 's'], ['g', 's']],
      claim: true, expect: 'impossible'
    },
    {
      id: 'shipwrights', district: 'harbour', name: 'The Shipwrights',
      intro: 'Three new bridges, and the walk must end where it began.',
      nodes: [bank(N), isle('a', 18, 36, 'Löbenicht', { r: 8 }), isle('b', 50, 34, 'Altstadt', { r: 8 }), isle('c', 82, 36, 'Sackheim', { r: 8 }), isle('d', 18, 71, 'Kneiphof', { r: 8 }),
        isle('e', 50, 71, 'Lomse', { r: 8 }), isle('f', 82, 71, 'Haberberg', { r: 8 }), isle('g', 18, 106, 'Laak', { r: 8 }), isle('h', 50, 108, 'Speicher', { r: 8 }), isle('i', 82, 106, 'Lastadie', { r: 8 }), bank(S)],
      edges: [['n', 'a'], ['n', 'b'], ['a', 'b'], ['b', 'e'], ['c', 'f'], ['a', 'e'], ['c', 'e'], ['e', 'f'], ['d', 'g'], ['f', 'i'], ['e', 'g'],
        ['e', 'i'], ['h', 'i'], ['g', 's'], ['h', 's'], ['i', 's'], ['h', 's'], ['c', 'f']],
      end: 'start', build: { count: 3, sites: [['d', 'e'], ['g', 'h'], ['d', 'g'], ['b', 'c'], ['a', 'd'], ['h', 'i'], ['n', 'a']] }, expect: 'possible'
    },
    {
      id: 'spring-repairs', district: 'harbour', name: 'Spring Repairs',
      intro: 'Close two bridges, then leave the inn and come home to it.',
      nodes: [bank(N), isle('a', 18, 36, 'Löbenicht', { r: 8 }), isle('b', 50, 32, 'Altstadt', { r: 8 }), isle('c', 82, 36, 'Sackheim', { r: 8 }), isle('d', 30, 70, 'Kneiphof', { r: 8 }),
        isle('e', 70, 70, 'The Inn', { inn: true, r: 8 }), isle('f', 18, 106, 'Haberberg', { r: 8 }), isle('g', 50, 108, 'Laak', { r: 8 }), isle('h', 82, 106, 'Speicher', { r: 8 }), bank(S)],
      edges: [['n', 'c'], ['n', 'c'], ['a', 'b'], ['b', 'c'], ['a', 'd'], ['b', 'd'], ['b', 'e'], ['c', 'e'], ['d', 'e'], ['d', 'f'], ['d', 'g'],
        ['e', 'g'], ['e', 'h'], ['f', 'g'], ['g', 'h'], ['f', 's'], ['h', 's'], ['f', 's'], ['n', 'a'], ['h', 's'], ['a', 'b'], ['b', 'c']],
      start: 'e', end: 'start', close: { count: 2 }, expect: 'possible'
    },
    {
      id: 'ebb-and-flow', district: 'harbour', name: 'Ebb and Flow',
      intro: 'The tide turns the bridges one way. Watch your way home before you use it up.',
      nodes: [bank(N), isle('a', 30, 38, 'Löbenicht', { r: 9 }), isle('b', 70, 38, 'Altstadt', { r: 9 }), isle('c', 14, 71, 'Sackheim', { r: 9 }), isle('d', 50, 71, 'The Inn', { inn: true, r: 9 }),
        isle('e', 86, 71, 'Lomse', { r: 9 }), isle('f', 30, 104, 'Haberberg', { r: 9 }), isle('g', 70, 104, 'Laak', { r: 9 }), bank(S)],
      edges: [['n', 'a'], ['n', 'b'], ['n', 'b'], ['a', 'b'], ['a', 'c'], ['d', 'a', 'oneway'], ['b', 'd'], ['e', 'b', 'oneway'], ['d', 'c', 'oneway'], ['c', 'f', 'oneway'], ['d', 'f'],
        ['d', 'g'], ['g', 'e', 'oneway'], ['s', 'f', 'oneway'], ['f', 's'], ['g', 's'], ['a', 'c'], ['n', 'a', 'oneway'], ['b', 'd', 'oneway'], ['s', 'g', 'oneway']],
      start: 'd', end: 'start', claim: true, expect: 'possible'
    },
    {
      id: 'three-ferrymen', district: 'harbour', name: 'Three Ferrymen',
      intro: 'The north bank has no bridges left, only ferries. Which boats do you need?',
      nodes: [bank(N), isle('a', 18, 36, 'Löbenicht', { r: 8 }), isle('b', 50, 34, 'Altstadt', { r: 8 }), isle('c', 82, 36, 'Sackheim', { r: 8 }), isle('d', 18, 71, 'Kneiphof', { r: 8 }),
        isle('e', 50, 71, 'The Inn', { inn: true, r: 8 }), isle('f', 82, 71, 'Haberberg', { r: 8 }), isle('g', 18, 106, 'Laak', { r: 8 }), isle('h', 50, 108, 'Speicher', { r: 8 }), isle('i', 82, 106, 'Lastadie', { r: 8 }), bank(S)],
      edges: [['a', 'b'], ['a', 'd'], ['b', 'e'], ['c', 'f'], ['a', 'e'], ['c', 'e'], ['d', 'e'], ['d', 'g'], ['f', 'i'], ['e', 'g'], ['e', 'i'],
        ['g', 'h'], ['h', 'i'], ['g', 's'], ['h', 's'], ['i', 's'], ['a', 'b'], ['a', 'd'], ['h', 's'], ['n', 'a', 'ferry'], ['n', 'b', 'ferry'], ['n', 'a', 'ferry']],
      start: 'e', end: 'start', claim: true, expect: 'possible'
    },
    {
      id: 'fog-horn', district: 'harbour', name: 'The Fog Horn',
      intro: 'Three ferries are waiting in the fog. Is there a way home to the inn?',
      nodes: [bank(N), isle('a', 18, 36, 'Löbenicht', { r: 8 }), isle('b', 50, 32, 'Altstadt', { r: 8 }), isle('c', 82, 36, 'Sackheim', { r: 8 }), isle('d', 30, 70, 'The Inn', { inn: true, r: 8 }),
        isle('e', 70, 70, 'Lomse', { r: 8 }), isle('f', 18, 106, 'Haberberg', { r: 8 }), isle('g', 50, 108, 'Laak', { r: 8 }), isle('h', 82, 106, 'Speicher', { r: 8 }), bank(S)],
      edges: [['n', 'a'], ['n', 'c'], ['n', 'a'], ['a', 'b'], ['b', 'c'], ['a', 'd'], ['b', 'd'], ['b', 'e'], ['c', 'e'], ['d', 'e'], ['d', 'g'],
        ['e', 'h'], ['f', 'g'], ['g', 'h'], ['h', 's'], ['f', 's'], ['h', 's'], ['c', 'e'], ['n', 'c'], ['e', 'h', 'ferry'], ['e', 'g', 'ferry'], ['d', 'g', 'ferry']],
      start: 'd', end: 'start', claim: true, expect: 'impossible'
    },
    {
      id: 'pilot-boat', district: 'harbour', name: 'The Pilot Boat',
      intro: 'Many arrows and one ferry, which you may leave alone.',
      nodes: [bank(N), isle('a', 18, 36, 'The Inn', { inn: true, r: 8 }), isle('b', 50, 34, 'Altstadt', { r: 8 }), isle('c', 82, 36, 'Sackheim', { r: 8 }), isle('d', 18, 71, 'Kneiphof', { r: 8 }),
        isle('e', 50, 71, 'Lomse', { r: 8 }), isle('f', 82, 71, 'Haberberg', { r: 8 }), isle('g', 18, 106, 'Laak', { r: 8 }), isle('h', 50, 108, 'Speicher', { r: 8 }), isle('i', 82, 106, 'Lastadie', { r: 8 }), bank(S)],
      edges: [['n', 'a'], ['n', 'c'], ['b', 'a', 'oneway'], ['b', 'c'], ['a', 'd', 'oneway'], ['c', 'f', 'oneway'], ['e', 'a', 'oneway'], ['c', 'e'], ['d', 'e'], ['e', 'f'], ['g', 'd', 'oneway'],
        ['e', 'h'], ['f', 'i'], ['i', 'e', 'oneway'], ['h', 'g', 'oneway'], ['h', 'i'], ['g', 's'], ['h', 's'], ['d', 'g'], ['f', 'i'], ['e', 'h', 'ferry']],
      start: 'a', end: 'start', claim: true, expect: 'possible'
    },
    {
      id: 'all-the-lights', district: 'harbour', name: 'All the Lights',
      intro: 'Twenty-six bridges, many of them one way. The longest round in Königsberg.',
      nodes: [bank(N), isle('a', 18, 36, 'Löbenicht', { r: 8 }), isle('b', 50, 34, 'Altstadt', { r: 8 }), isle('c', 82, 36, 'Sackheim', { r: 8 }), isle('d', 18, 71, 'Kneiphof', { r: 8 }),
        isle('e', 50, 71, 'The Inn', { inn: true, r: 8 }), isle('f', 82, 71, 'Haberberg', { r: 8 }), isle('g', 18, 106, 'Laak', { r: 8 }), isle('h', 50, 108, 'Speicher', { r: 8 }), isle('i', 82, 106, 'Lastadie', { r: 8 }), bank(S)],
      edges: [['n', 'a'], ['b', 'n', 'oneway'], ['n', 'c'], ['a', 'b', 'oneway'], ['b', 'c'], ['a', 'd', 'oneway'], ['e', 'b', 'oneway'], ['c', 'f'], ['a', 'e'], ['c', 'e'], ['d', 'e', 'oneway'],
        ['d', 'g'], ['f', 'i', 'oneway'], ['e', 'g'], ['i', 'e', 'oneway'], ['g', 'h'], ['h', 'i'], ['g', 's'], ['h', 's'], ['i', 's'], ['b', 'a', 'oneway'], ['b', 'c'],
        ['a', 'd'], ['n', 'c'], ['g', 'h', 'oneway'], ['s', 'g', 'oneway']],
      start: 'e', end: 'start', claim: true, expect: 'possible'
    }
  ];

  // Letters from Mr Euler in St Petersburg, opened as you go.
  var LETTERS = [
    { id: 'welcome', solved: 0, from: 'Burgomaster Ehler of Danzig', title: 'A post for you',
      text: 'Dear Lamplighter,\n\nKönigsberg needs someone to light its bridges at dusk. The pay is modest, the snow is deep, and the bakers leave pretzels on the railings for whoever does it.\n\nThe townsfolk have a riddle they argue over in every tavern: can a person walk across each bridge exactly once? I have written to a young mathematician in St Petersburg, Mr Leonhard Euler. Until he answers, light the lanterns and see for yourself.\n\nWith warm regards,\nCarl Ehler' },
    { id: 'euler-1', afterLevel: 'crooked-lane', from: 'Leonhard Euler, St Petersburg', title: 'A curious question',
      text: 'Dear friend,\n\nMr Ehler tells me you walk the bridges each night. He thinks the riddle is beneath a mathematician. Perhaps, but I find it worthy: neither geometry, nor algebra, nor the art of counting seems to settle it.\n\nHere is something I noticed. It does not matter how long a bridge is or how the streets wind. Only which lands each bridge joins. Draw the towns as dots and lines if it helps.\n\nYour servant,\nL. Euler' },
    { id: 'euler-2', afterLevel: 'seven-bridges', from: 'Leonhard Euler, St Petersburg', title: 'Count the bridges',
      text: 'Dear friend,\n\nYou were right to write. It cannot be done, and here is why.\n\nEvery time you walk onto a piece of land you must also walk off it, so the bridges on any land you only pass through come in pairs. Only the land where you start and the land where you finish may have an odd count.\n\nKönigsberg has four lands with odd counts: Kneiphof has 5, the others 3. Four is two too many.\n\nSo: no odd lands, start anywhere and come home. Two odd lands, start on one and finish on the other. More than two, write to me.\n\nI have asked Mr Ehler to give you a little book for counting. Use it whenever you like.\n\nL. Euler' },
    { id: 'euler-3', afterLevel: 'mend-the-town', from: 'Leonhard Euler, St Petersburg', title: 'On building bridges',
      text: 'Dear friend,\n\nThe council asks where to build. A new bridge adds one to the count on both of its ends, so it turns two odd lands even, or two even lands odd, or swaps them.\n\nClosing a bridge does just the same. Pair up the odd lands and you will rarely go wrong.\n\nL. Euler' },
    { id: 'euler-4', afterLevel: 'the-ferryman', from: 'Leonhard Euler, St Petersburg', title: 'Ferrymen',
      text: 'Dear friend,\n\nA ferry is a bridge you may skip. Take it, and its two shores count one more each. So a ferry can rescue a walk exactly where a new bridge would.\n\nOne-way bridges are a different animal. On every land you pass through, the ways in must match the ways out. Count arrows, not only bridges.\n\nL. Euler' },
    { id: 'euler-5', afterLevel: 'grand-tour', from: 'Leonhard Euler, St Petersburg', title: 'A gift of gingerbread',
      text: 'Dear friend,\n\nMy children send gingerbread and a drawing of you on a bridge with a lantern bigger than your head.\n\nI have written up our riddle for the Academy. Some say it will be the start of a whole new kind of mathematics, about points and the lines between them. I say it is about a lamplighter who would not give up.\n\nL. Euler' },
    { id: 'euler-6', afterLevel: 'whole-town', from: 'Leonhard Euler, St Petersburg', title: 'The whole town',
      text: 'Dear friend,\n\nMr Ehler writes that every lantern in Königsberg was lit in a single walk, and that you were home before the cathedral bells rang midnight.\n\nThere will be a new walk waiting each evening, and strollers to enjoy the light. Keep warm.\n\nWith great affection,\nLeonhard Euler' }
  ];

  // Things for the town. rate = thaler a minute from strollers, mult = times all.
  var DECOR = [
    { id: 'pretzels', name: 'Pretzel Bakery', icon: '🥨', cost: 40, rate: 1, text: 'Warm pretzels on the railings for whoever lights the bridges.' },
    { id: 'chestnuts', name: 'Chestnut Cart', icon: '🌰', cost: 100, rate: 2, text: 'Roasting chestnuts by the Green Bridge.' },
    { id: 'snowman', name: 'Snowman', icon: '⛄', cost: 180, rate: 3, needs: 6, text: 'The children built him a lantern of his own.' },
    { id: 'cat', name: 'Bridge Cat', icon: '🐈', cost: 260, rate: 3, needs: 8, text: 'Naps on a different bridge every evening. Pet it.' },
    { id: 'skating', name: 'Skating on the Pregel', icon: '⛸️', cost: 420, rate: 5, needs: 12, text: 'The river freezes by the Lomse. Lanterns on the ice.' },
    { id: 'cafe', name: 'Candlelit Café', icon: '☕', cost: 700, rate: 7, needs: 16, text: 'Cocoa, marzipan and a window seat over the water.' },
    { id: 'stalls', name: 'Market Stalls', icon: '🎪', cost: 1100, rate: 10, needs: 20, text: 'Woollen mittens, amber, carved wooden toys.' },
    { id: 'carols', name: 'Carol Singers', icon: '🎶', cost: 1700, rate: 13, needs: 26, text: 'They sing on the Kneiphof steps at dusk.' },
    { id: 'tree', name: 'Great Fir Tree', icon: '🎄', cost: 2500, mult: 1.15, needs: 30, text: 'A tall fir in the market square. Everyone lingers a little longer.' },
    { id: 'bells', name: 'Cathedral Bells', icon: '🔔', cost: 3600, rate: 20, needs: 36, text: 'They ring for every bridge you light.' },
    { id: 'icelanterns', name: 'Ice Lanterns', icon: '🏮', cost: 5200, rate: 26, needs: 42, text: 'Candles in blocks of river ice along the banks.' },
    { id: 'gingerbread', name: 'Gingerbread House', icon: '🏠', cost: 7500, rate: 34, needs: 48, text: 'Königsberg marzipan and gingerbread, by the slice.' },
    { id: 'boats', name: 'Lantern Boats', icon: '🛶', cost: 11000, rate: 44, needs: 56, text: 'Little boats drift down the canals with a candle each.' },
    { id: 'fireworks', name: 'Fireworks over the Pregel', icon: '🎆', cost: 16000, mult: 1.25, needs: 64, text: 'Every Saturday night, reflected in the ice.' },
    { id: 'walk', name: 'The Philosopher\'s Walk', icon: '🎩', cost: 24000, rate: 70, needs: 72, text: 'A professor walks it at the very same minute each day. You can set the clocks by him.' }
  ];

  var api = { DISTRICTS: DISTRICTS, LEVELS: LEVELS, LETTERS: LETTERS, DECOR: DECOR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BridgesData = api;
})(this);
