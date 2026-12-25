/* Doors & Snores: the rules, without any drawing (also run by tests/ and tools/bot.js).
 *
 * A troll sleeps while a small guest sneaks out through its house. Every room has a locked door, and the way to open it
 * is somewhere in the room. An open door lets the troll sink deeper into sleep, a mistake makes a noise. When the troll
 * has slept enough the round is over. There is always another door.
 *
 * A room is 100 wide and 140 high; things have their middle at x, y. tap(g, id) does everything: targets(g) lists what can
 * be tapped and where, answer(g) gives the next right tap. */
(function (root) {
  'use strict';
  var FULL = 50, START = 42, NOISE = 4;
  var DOOR = { x: 28, y: 36, w: 44, h: 71 }, PANEL = { x: 31.5, y: 50, w: 37, h: 46 };
  var SPOTS = [{ x: 14, y: 50, w: 19, h: 20, on: 'wall' }, { x: 86, y: 50, w: 19, h: 20, on: 'wall' }, { x: 14, y: 92, w: 22, h: 30, on: 'floor' }, { x: 86, y: 92, w: 22, h: 30, on: 'floor' }, { x: 19, y: 124, w: 22, h: 18, on: 'front' }, { x: 50, y: 126, w: 30, h: 14, on: 'front' }, { x: 81, y: 124, w: 22, h: 18, on: 'front' }];
  var KINDS = { wall: ['painting', 'mirror', 'antlers'], floor: ['barrel', 'armour', 'vase', 'plant'], front: ['chest', 'boots', 'pumpkin', 'basket'] };
  var CRITTERS = ['moth', 'spider', 'frog', 'snail'], HOLES = [[8, 17], [24, 13], [40, 9], [60, 9], [76, 13], [92, 17], [8, 71], [24.5, 69], [75.5, 69], [92, 71], [36, 114], [64, 114], [7, 137], [93, 137], [34, 137], [66, 137]];
  var SHAPES = ['heart', 'star', 'moon', 'drop', 'clover', 'crown'], COLORS = ['red', 'yellow', 'green', 'blue', 'purple'], ITEMS = ['cat', 'duck', 'rabbit', 'teapot', 'snail', 'mushroom', 'fish', 'bear'];

  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mix(g, l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(g.r() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function one(g, l) { return l[Math.floor(g.r() * l.length)]; }

  function newGame(seed) { var g = { r: rng(seed), t: 0, sleep: START, score: 0, doors: 0, clean: 0, most: 0, noises: 0, fast: 99, twos: 0, n: 0, over: false, events: [], room: null, inRoom: 0, walk: 0, deck: [] }; enter(g); return g; }
  function mult(g) { return Math.min(5, 1 + Math.floor(g.clean / 3)); }
  function drain(g) { return 1 + Math.min(1.4, g.doors * 0.022); }      // seconds of sleep per second
  function gift(g) { return Math.max(3.2, 9.5 - g.doors * 0.17); }      // what an open door gives back

  // ---------- rooms ----------
  function enter(g) {
    var n = ++g.n, first = ['key', 'match', 'order', 'count', 'dark', 'shadow'], big, other, r; r = g.room = { n: n, locks: [], at: 0, spots: [], critters: [], dark: false, tone: (n - 1) % 6, open: false };
    if (n <= first.length) big = first[n - 1]; else { if (!g.deck.length) g.deck = mix(g, first); big = g.deck.pop(); }
    r.locks.push(big); if (n > 8 && g.r() < Math.min(0.75, 0.22 + n * 0.014)) { other = big === 'key' || big === 'count' ? one(g, ['match', 'order', 'dark', 'shadow']) : one(g, ['key', 'count']); r.locks.push(other); if (g.r() < 0.5) r.locks.reverse(); }
    var kinds = r.locks.slice(), shelf = kinds.indexOf('match') >= 0 || kinds.indexOf('order') >= 0, wall = kinds.indexOf('dark') >= 0, lamp = kinds.indexOf('shadow') >= 0;
    SPOTS.forEach(function (s, i) { if (s.on === 'wall' && (wall || (lamp && i === 0))) return; r.spots.push({ id: 'spot' + i, x: s.x, y: s.y, w: s.w, h: s.h, on: s.on, kind: s.on === 'front' && i === 5 ? 'rug' : one(g, KINDS[s.on]), open: false }); });
    r.shelf = shelf; r.locks = kinds.map(function (k) { return MAKE[k](g, r, n); }); g.inRoom = 0; g.walk = 0; g.events.push({ type: 'room', n: n });
  }
  var MAKE = {
    // the key lies behind one of the things; that one glints now and then
    key: function (g, r) { var s = one(g, r.spots); return { type: 'key', at: s.id }; },
    // the keyhole has a shape
    match: function (g, r, n) { var k = mix(g, SHAPES).slice(0, n > 14 ? 5 : 4); return { type: 'match', keys: k, shape: one(g, k), tones: mix(g, COLORS) }; },
    // press the colours in the order of the shelf: from the left, from the right (an arrow says so), or from small to large
    order: function (g, r, n) {
      var len = n < 9 ? 3 : n < 20 ? 4 : 5, c = mix(g, COLORS).slice(0, Math.max(4, len)), row = mix(g, c).slice(0, len), how = n < 7 ? 'right' : one(g, ['right', 'left', 'size']), sizes = mix(g, [0, 1, 2, 3, 4].slice(0, len)), seq = row.slice();
      if (how === 'left') seq.reverse(); if (how === 'size') seq = row.map(function (x, i) { return [sizes[i], x]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
      return { type: 'order', buttons: c, row: row, how: how, sizes: how === 'size' ? sizes : null, len: len, seq: seq, done: 0 };
    },
    // count the small guests
    count: function (g, r, n) {
      var kinds = mix(g, CRITTERS), dials = n < 14 ? 2 : 3, holes = mix(g, HOLES.filter(function (h) { return !r.shelf || h[1] > 30; })), need = [], i, k, max = n < 9 ? 4 : 5; kinds.length = dials + (n > 10 ? 1 : 0);
      kinds.forEach(function (what, q) { k = 1 + Math.floor(g.r() * max); if (q === 0 && k < 2) k = 2; k = Math.min(k, holes.length); if (q < dials) need.push(k); for (i = 0; i < k; i++) { var h = holes.pop(); r.critters.push({ kind: what, x: h[0], y: h[1] }); } });
      return { type: 'count', what: kinds.slice(0, dials), need: need, set: need.map(function () { return 0; }) };
    },
    // the answer only glows in the dark
    dark: function (g, r, n) { var b = mix(g, SHAPES), k = b.slice(0, n < 12 ? 2 : 3), at = mix(g, [[14, 48], [86, 48], [16, 18], [84, 18]]); return { type: 'dark', buttons: mix(g, b), need: k, lit: [], marks: k.map(function (s, i) { return { shape: s, x: at[i][0], y: at[i][1] }; }) }; },
    // who throws that shadow?
    shadow: function (g, r, n) { var l = mix(g, ITEMS).slice(0, n < 14 ? 4 : 6); return { type: 'shadow', items: l, need: one(g, l), turn: n < 9 ? 0 : one(g, [0, 1, 2, 3]) }; }
  };
  function lock(g) { return g.room.locks[g.room.at]; }

  // ---------- what can be tapped ----------
  function pads(n, cols) { var rows = Math.ceil(n / cols), w = PANEL.w / cols, h = PANEL.h / rows, l = []; for (var i = 0; i < n; i++) { var r = Math.floor(i / cols), left = n - r * cols < cols ? (cols - (n - r * cols)) * w / 2 : 0; l.push({ x: PANEL.x + left + (i % cols + 0.5) * w, y: PANEL.y + (r + 0.5) * h, w: w - 1.6, h: h - 1.6 }); } return l; }
  function named(l, name) { l.forEach(function (p, i) { p.id = name + i; }); return l; }
  function targets(g) {
    var r = g.room, k = lock(g), l = [], n; if (r.open || g.over || !k) return l;
    if (k.type === 'match') k.keys.forEach(function (s, i) { n = k.keys.length; l.push({ id: 'hook' + i, x: 50 + (i - (n - 1) / 2) * 76 / n, y: 20, w: 76 / n - 0.5, h: 21 }); });
    if (k.type === 'order') l = named(pads(k.buttons.length, 2), 'btn');
    if (k.type === 'dark') { l = named(pads(6, 2), 'btn'); l.push({ id: 'lamp', x: 50, y: 17, w: 24, h: 30 }); }
    if (k.type === 'shadow') l = named(pads(k.items.length, 2), 'btn');
    if (k.type === 'count') { n = k.what.length; l = k.what.map(function (w, i) { var h = (PANEL.h - 12) / n; return { id: 'dial' + i, x: 50, y: PANEL.y + (i + 0.5) * h, w: PANEL.w, h: h - 1 }; }); l.push({ id: 'ok', x: 50, y: PANEL.y + PANEL.h - 5.5, w: PANEL.w, h: 11 }); }
    if (k.type === 'key') r.spots.forEach(function (s) { if (!s.open) l.push({ id: s.id, x: s.x, y: s.y, w: s.w, h: s.h }); });
    return l;
  }
  // The next right tap.
  function answer(g) {
    var k = lock(g), i; if (g.room.open || g.over) return null;
    if (k.type === 'key') return k.at; if (k.type === 'match') return 'hook' + k.keys.indexOf(k.shape); if (k.type === 'shadow') return 'btn' + k.items.indexOf(k.need); if (k.type === 'order') return 'btn' + k.buttons.indexOf(k.seq[k.done]);
    if (k.type === 'count') { for (i = 0; i < k.need.length; i++) if (k.set[i] !== k.need[i]) return 'dial' + i; return 'ok'; }
    if (!g.room.dark) return 'lamp'; for (i = 0; i < k.need.length; i++) if (k.lit.indexOf(k.need[i]) < 0) return 'btn' + k.buttons.indexOf(k.need[i]); return null;
  }

  // ---------- a tap ----------
  function noise(g, id, small) { g.sleep -= small ? 1 : NOISE; if (!small) { g.clean = 0; g.noises++; g.room.noisy = true; } g.events.push({ type: small ? 'empty' : 'noise', id: id }); return false; }
  function tap(g, id) {
    var r = g.room, k = lock(g), i = +id.slice(-1), s; if (g.over || r.open || !k || !targets(g).some(function (t) { return t.id === id; })) return false;
    if (k.type === 'key') { s = r.spots.filter(function (q) { return q.id === id; })[0]; s.open = true; if (k.at !== id) return noise(g, id, true); g.events.push({ type: 'found', id: id }); return solved(g); }
    if (k.type === 'match') return k.keys[i] === k.shape ? solved(g, i) : noise(g, id);
    if (k.type === 'shadow') return k.items[i] === k.need ? solved(g) : noise(g, id);
    if (k.type === 'order') { if (k.buttons[i] !== k.seq[k.done]) { k.done = 0; return noise(g, id); } k.done++; g.events.push({ type: 'press', id: id, n: k.done }); return k.done === k.len ? solved(g) : true; }
    if (id === 'lamp') { r.dark = !r.dark; g.events.push({ type: 'lamp', on: !r.dark }); return true; }
    if (k.type === 'dark') { s = k.buttons[i]; if (k.lit.indexOf(s) >= 0) return false; if (k.need.indexOf(s) < 0) { k.lit = []; return noise(g, id); } k.lit.push(s); g.events.push({ type: 'press', id: id, n: k.lit.length }); return k.lit.length === k.need.length ? solved(g) : true; }
    if (id === 'ok') { return k.set.every(function (v, q) { return v === k.need[q]; }) ? solved(g) : noise(g, id); }
    k.set[i] = (k.set[i] + 1) % 7; g.events.push({ type: 'dial', id: id, n: k.set[i] }); return true;
  }
  function solved(g) {
    var r = g.room, p, quick; r.at++; if (r.at < r.locks.length) { g.events.push({ type: 'half' }); return true; }
    r.open = true; r.dark = false; g.doors++; g.clean++; if (r.noisy) g.clean = 0; g.most = Math.max(g.most, g.clean); g.fast = Math.min(g.fast, g.inRoom); if (r.locks.length > 1) g.twos++;
    quick = Math.max(0, 1 - g.inRoom / (6 + r.locks.length * 6)); p = Math.round((100 * r.locks.length + 100 * quick) * mult(g) / 5) * 5; g.score += p; g.sleep = Math.min(FULL, g.sleep + gift(g) * (r.locks.length > 1 ? 1.5 : 1)); g.walk = 1.05; g.events.push({ type: 'open', points: p, quick: quick, mult: mult(g) }); return true;
  }
  function step(g, dt) {
    if (g.over) return; g.t += dt; if (g.walk > 0) { g.walk -= dt; if (g.walk <= 0) enter(g); return; }
    g.inRoom += dt; g.sleep -= dt * drain(g); if (g.sleep <= 0) { g.sleep = 0; g.over = true; g.events.push({ type: 'over' }); }
  }
  var R = { FULL: FULL, START: START, DOOR: DOOR, PANEL: PANEL, SHAPES: SHAPES, COLORS: COLORS, ITEMS: ITEMS, CRITTERS: CRITTERS, KINDS: KINDS, rng: rng, newGame: newGame, step: step, tap: tap, targets: targets, answer: answer, lock: lock, mult: mult };
  if (typeof module === 'object' && module.exports) module.exports = R; else root.Rules = R;
})(typeof window === 'undefined' ? this : window);
