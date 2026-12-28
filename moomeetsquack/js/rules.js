/* Moo Meets Quack: rules with no DOM (node moomeetsquack/tests/rules.test.js).
 *
 * Two animals of the same size make one that is a size bigger: the head comes from the one you
 * move, the body from the one it lands on. Customers want a certain head on a certain body.
 * Every baby you take from a nest is one turn, and every turn the customers get less patient.
 *
 * Every mixed animal has a voice, and the head decides which: tap it on the field and it helps you
 * (speak). After that the same kind of head is hoarse for REST turns. */
(function (root) {
  'use strict';
  var KINDS = ['cow', 'duck', 'pig', 'cat', 'sheep', 'frog', 'elephant', 'bee'];
  var HEAD = { cow: 'Moo', duck: 'Quack', pig: 'Oink', cat: 'Meow', sheep: 'Baa', frog: 'Ribbit', elephant: 'Toot', bee: 'Buzz' };
  var BODY = { cow: 'cow', duck: 'duck', pig: 'pig', cat: 'cat', sheep: 'lamb', frog: 'frog', elephant: 'phant', bee: 'bee' };
  var CELLS = 16, NESTS = 3, ORDERS = 3, TOP = 4, HEARTS = 3, WORTH = { 2: 20, 3: 60, 4: 180 }, NEW = 25, REST = 12, CALM = 2, DOZE = 3;
  // What the voices do, for the toast and the book.
  var VOICE = {
    cow: 'Everybody waits 2 turns longer', duck: 'New babies that somebody wants', pig: 'Digs up a baby for free', cat: 'The crossest customer is happy again',
    sheep: 'Customers doze off for 3 babies', frog: 'Its head and body trade places', elephant: 'Grows one size', bee: 'The next customer pays double'
  };

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function name(a) { return HEAD[a.head] + BODY[a.body]; }
  function kinds(g) { return KINDS.slice(0, Math.min(KINDS.length, 3 + Math.floor(g.served / 4))); }

  // book: names of the mixes the player already knows
  function newGame(seed, book) {
    var g = { rand: rng(seed), board: [], nests: [], orders: [], hearts: HEARTS, score: 0, served: 0, turn: 0, id: 0, over: false, book: (book || []).slice(), found: 0, guest: 0, rest: {}, doze: 0, honey: false, voices: 0 }, i;
    for (i = 0; i < CELLS; i++) g.board.push(null);
    for (i = 0; i < ORDERS; i++) g.orders.push(order(g, i));
    for (i = 0; i < NESTS; i++) g.nests.push(baby(g));
    return g;
  }
  function any(g, list) { return list[Math.floor(g.rand() * list.length)]; }
  function order(g, slot) {
    var ks = kinds(g), n = g.served, size = 2, x = g.rand(), head, body, tries = 0;
    if (n >= 14) size = x < 0.2 ? 2 : x < 0.75 ? 3 : 4; else if (n >= 7) size = x < 0.4 ? 2 : x < 0.95 ? 3 : 4; else if (n >= 2) size = x < 0.65 ? 2 : 3;
    do { head = any(g, ks); body = any(g, ks); } while (tries++ < 30 && ((head === body && g.rand() < 0.85) || g.orders.some(function (o) { return o && o.head === head && o.body === body; })));
    var time = Math.round(Math.pow(2, size - 1) * Math.max(1.1, 2.7 - n * 0.055) + Math.max(3, 10 - n * 0.22) + (slot || 0) * (n ? 0 : 3));
    return { id: ++g.id, head: head, body: body, size: size, left: time, time: time, guest: g.guest++ };
  }
  // Babies: more often one that somebody is waiting for and that is not on the field yet.
  function baby(g, sure) {
    var ks = kinds(g), want = [];
    g.orders.forEach(function (o) { if (!o) return; [['head', o.head], ['body', o.body]].forEach(function (w) { if (!has(g, w[0], w[1])) want.push(w[1]); }); });
    var k = want.length && (sure || g.rand() < 0.6) ? any(g, want) : any(g, ks);
    return { id: ++g.id, head: k, body: k, size: 1 };
  }
  function has(g, part, kind) { return g.board.concat(g.nests).some(function (a) { return a && a[part] === kind; }); }

  function fits(a, b) { return !!a && !!b && a !== b && a.size === b.size && a.size < TOP; }
  function mix(a, b) { return { head: a.head, body: b.body, size: a.size + 1 }; }
  function wants(o, a) { return !!o && !!a && o.head === a.head && o.body === a.body && a.size >= o.size; }

  // from: { nest: i } or { cell: i }. to: { cell: i }, { order: i } or { gate: true }.
  // Returns what happened, or null when the move is not allowed.
  function move(g, from, to) {
    if (g.over) return null;
    var a = from.nest !== undefined ? g.nests[from.nest] : g.board[from.cell], out = null, i;
    if (!a) return null;
    if (to.cell !== undefined) {
      var b = g.board[to.cell];
      if (b === a) return null;
      if (!b) { lift(g, from); g.board[to.cell] = a; out = { type: 'put', a: a }; }
      else if (fits(a, b)) {
        var m = mix(a, b), n = { id: ++g.id, head: m.head, body: m.body, size: m.size };
        lift(g, from); g.board[to.cell] = n; out = { type: 'mix', a: n, name: name(n), fresh: false }; known(g, n, out);
      } else if (from.cell !== undefined) { g.board[from.cell] = b; g.board[to.cell] = a; out = { type: 'swap', a: a }; }
      else return null;
    } else if (to.order !== undefined) {
      var o = g.orders[to.order];
      if (!wants(o, a)) return null;
      lift(g, from);
      var pts = (WORTH[o.size] + o.left * 2) * (g.honey ? 2 : 1); g.honey = false; g.score += pts; g.served++;
      out = { type: 'served', a: a, points: pts, order: to.order, guest: o.guest }; g.orders[to.order] = null; g.orders[to.order] = order(g);
    } else if (to.gate) { if (from.cell === undefined) return null; lift(g, from); return { type: 'bye', a: a }; }
    else return null;
    if (from.nest !== undefined) {         // a baby taken: one turn
      g.turn++; out.left = [];
      if (g.doze > 0) { g.doze--; out.dozed = true; }
      else for (i = 0; i < ORDERS; i++) {
        if (out.type === 'served' && i === to.order) continue;
        if (--g.orders[i].left <= 0) { g.hearts--; out.left.push({ order: i, guest: g.orders[i].guest }); g.orders[i] = null; g.orders[i] = order(g); }
      }
      if (g.hearts <= 0) { g.hearts = 0; g.over = true; }
      g.nests[from.nest] = baby(g);
    }
    return out;
  }
  function known(g, a, out) { if (g.book.indexOf(name(a)) < 0) { g.book.push(name(a)); g.found++; g.score += NEW; out.fresh = true; out.points = NEW; } }

  // ---- voices ----
  // Turns until this kind of head can be heard again, 0 when it can.
  function hoarse(g, kind) { return Math.max(0, (g.rest[kind] || 0) - g.turn); }
  // Would it do anything right now?
  function canSpeak(g, cell) {
    var a = g.board[cell];
    if (g.over || !a || a.size < 2 || hoarse(g, a.head)) return false;
    if (a.head === 'cow' || a.head === 'cat') return g.orders.some(function (o) { return o.left < o.time; });
    if (a.head === 'pig') return g.board.indexOf(null) >= 0;
    if (a.head === 'sheep') return !g.doze;
    if (a.head === 'frog') return a.head !== a.body;
    if (a.head === 'elephant') return a.size < TOP;
    if (a.head === 'bee') return !g.honey;
    return true;
  }
  function speak(g, cell) {
    if (!canSpeak(g, cell)) return null;
    var a = g.board[cell], k = a.head, out = { type: 'voice', kind: k, a: a, cell: cell, says: VOICE[k], orders: [] }, i;
    g.rest[k] = g.turn + REST; g.voices++;
    if (k === 'cow') g.orders.forEach(function (o, n) { if (o.left < o.time) { o.left = Math.min(o.time, o.left + CALM); out.orders.push(n); } });
    if (k === 'cat') { var m = 0; g.orders.forEach(function (o, n) { if (o.time > o.left && (g.orders[m].left >= g.orders[m].time || o.left < g.orders[m].left)) m = n; }); g.orders[m].left = g.orders[m].time; out.orders.push(m); }
    if (k === 'duck') { for (i = 0; i < NESTS; i++) g.nests[i] = null; for (i = 0; i < NESTS; i++) g.nests[i] = baby(g, true); }
    if (k === 'pig') { var free = []; g.board.forEach(function (b, n) { if (!b) free.push(n); }); out.to = any(g, free); g.board[out.to] = baby(g, true); }
    if (k === 'sheep') g.doze = DOZE;
    if (k === 'bee') g.honey = true;
    if (k === 'elephant') a.size++;
    if (k === 'frog') { a.head = a.body; a.body = 'frog'; known(g, a, out); }
    return out;
  }
  function lift(g, from) { if (from.nest !== undefined) g.nests[from.nest] = null; else g.board[from.cell] = null; }

  // For somebody's very first round: what the first customer wants is waiting in the nests.
  function easyStart(g) { [g.orders[0].body, g.orders[0].head].forEach(function (k, i) { g.nests[i] = { id: ++g.id, head: k, body: k, size: 1 }; }); }

  var api = { VOICE: VOICE, REST: REST, hoarse: hoarse, canSpeak: canSpeak, speak: speak, easyStart: easyStart, KINDS: KINDS, CELLS: CELLS, NESTS: NESTS, ORDERS: ORDERS, TOP: TOP, HEARTS: HEARTS, name: name, kinds: kinds, newGame: newGame, fits: fits, mix: mix, wants: wants, move: move };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
