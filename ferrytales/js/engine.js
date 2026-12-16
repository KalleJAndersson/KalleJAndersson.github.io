/*
 * Ferry Tales: the river-crossing engine.
 *
 * A puzzle is a cast of passengers on two banks (0 = near bank, 1 = far
 * bank) and one small boat. A crossing takes a group from the boat's bank
 * to the other bank. The group must fit in the boat (seats, and sometimes a
 * weight limit) and someone in it must be able to row. When the boat lands,
 * both banks are checked against the puzzle's rules:
 *
 *   eats      a and b may not be on a bank together unless a keeper is there
 *   outnumber if a bank has any b, it may not have more a than b
 *   lonely    a may not be left on a bank with nobody else
 *   shy       the k-th b may not be with any a unless the k-th a (its own
 *             mother) is there too (the old "jealous husbands" riddle)
 *
 * As in the old riddles, the people in the boat count as standing on the
 * bank they land on. Every crossing can be undone by rowing the same group
 * back, so a puzzle that can be solved can always still be solved: the player
 * can never get stuck, only take the long way round.
 *
 * No DOM code here, so the same file runs in the browser and in Node.
 */
(function (root) {
  'use strict';

  // w = weight in "cart" units, only used when a boat has a weight limit.
  var KINDS = {
    farmer:  { e: '🧑‍🌾', name: 'Farmer',   rows: true, keeper: true, w: 2 },
    wolf:    { e: '🐺', name: 'Wolf',     w: 2 },
    goat:    { e: '🐐', name: 'Goat',     w: 1 },
    cabbage: { e: '🥬', name: 'Cabbage',  w: 1 },
    dog:     { e: '🐕', name: 'Rufus',      w: 1 },
    cat:     { e: '🐈', name: 'Cat',      w: 1 },
    mouse:   { e: '🐭', name: 'Mouse',    w: 1 },
    cheese:  { e: '🧀', name: 'Cheese',   w: 1 },
    fox:     { e: '🦊', name: 'Fox',      w: 1 },
    hen:     { e: '🐔', name: 'Hen',      w: 1 },
    corn:    { e: '🌽', name: 'Corn',     w: 1 },
    rabbit:  { e: '🐇', name: 'Rabbit',   w: 1 },
    carrot:  { e: '🥕', name: 'Carrots',  w: 1 },
    bear:    { e: '🐻', name: 'Bear',     w: 2 },
    honey:   { e: '🍯', name: 'Honey',    w: 1 },
    owl:     { e: '🦉', name: 'Owl',      w: 1 },
    hedgehog:{ e: '🦔', name: 'Hedgehog', w: 1 },
    grandpa: { e: '👴', name: 'Grandpa',  rows: true, keeper: true, w: 2 },
    granny:  { e: '👵', name: 'Granny',   rows: true, keeper: true, w: 2 },
    girl:    { e: '👧', name: 'Girl',     rows: true, w: 1 },
    boy:     { e: '👦', name: 'Boy',      rows: true, w: 1 },
    puppy:   { e: '🐶', name: 'Puppy',    w: 1 },
    mother:  { e: '🐔', name: 'Mother hen', w: 1 },
    chick:   { e: '🐤', name: 'Chick',    w: 1 }
  };

  // ---------- puzzle setup ----------

  /* Turns a puzzle definition into the form the engine uses. */
  function prepare(def) {
    var n = def.cast.length;
    var rowerKinds = def.rowers || null;
    var p = {
      def: def,
      n: n,
      cast: def.cast.slice(),
      seats: def.seats || 2,
      maxWeight: def.maxWeight || 0,
      rules: (def.rules || []).slice(),
      rows: [], keeper: [], weight: [],
      startMask: 0, goalMask: 0,
      boatStart: def.boatStart || 0,
      boatGoal: def.boatGoal === undefined ? -1 : def.boatGoal
    };
    for (var i = 0; i < n; i++) {
      var k = KINDS[def.cast[i]];
      if (!k) throw new Error('Unknown passenger: ' + def.cast[i]);
      p.rows[i] = rowerKinds ? rowerKinds.indexOf(def.cast[i]) >= 0 : !!k.rows;
      p.keeper[i] = !!k.keeper;
      p.weight[i] = k.w;
      var start = def.start ? def.start[i] : 0;
      var goal = def.goal ? def.goal[i] : 1;
      if (start) p.startMask |= 1 << i;
      if (goal) p.goalMask |= 1 << i;
    }
    p.moves = buildMoves(p);
    return p;
  }

  /* Every group that could share the boat, as bitmasks. */
  function buildMoves(p) {
    var out = [];
    var all = 1 << p.n;
    for (var m = 1; m < all; m++) {
      var c = 0, w = 0, rower = false;
      for (var i = 0; i < p.n; i++) {
        if (m & (1 << i)) { c++; w += p.weight[i]; if (p.rows[i]) rower = true; }
      }
      if (c > p.seats || !rower) continue;
      if (p.maxWeight && w > p.maxWeight) continue;
      out.push(m);
    }
    return out;
  }

  // ---------- state ----------
  // A state is (mask, boat): bit i of mask is passenger i's bank.

  function startState(p) { return { mask: p.startMask, boat: p.boatStart }; }

  function key(s) { return s.mask * 2 + s.boat; }

  function onBank(p, mask, side) {
    var list = [];
    for (var i = 0; i < p.n; i++) if (((mask >> i) & 1) === side) list.push(i);
    return list;
  }

  /* Checks one bank. Returns null when all is calm, else what goes wrong. */
  function bankTrouble(p, mask, side) {
    var here = onBank(p, mask, side);
    if (!here.length) return null;
    var kinds = {}, keeper = false;
    here.forEach(function (i) { kinds[p.cast[i]] = (kinds[p.cast[i]] || 0) + 1; if (p.keeper[i]) keeper = true; });
    for (var r = 0; r < p.rules.length; r++) {
      var rule = p.rules[r];
      if (rule.t === 'eats') {
        if (!kinds[rule.a] || !kinds[rule.b]) continue;
        var guarded = rule.unless ? rule.unless.some(function (k) { return kinds[k]; }) : keeper;
        if (!guarded) return { rule: r, side: side, a: rule.a, b: rule.b, t: 'eats' };
      } else if (rule.t === 'outnumber') {
        var a = kinds[rule.a] || 0, b = kinds[rule.b] || 0;
        if (b > 0 && a > b) return { rule: r, side: side, a: rule.a, b: rule.b, t: 'outnumber' };
      } else if (rule.t === 'shy') {
        var shy = shyTrouble(p, here, rule);
        if (shy) return { rule: r, side: side, a: rule.a, b: rule.b, t: 'shy', who: shy.who, stranger: shy.stranger };
      } else if (rule.t === 'lonely') {
        if (here.length === 1 && p.cast[here[0]] === rule.a) return { rule: r, side: side, a: rule.a, t: 'lonely' };
      }
    }
    return null;
  }

  /* Pairs are matched by order: the first b belongs to the first a, and so on. */
  function pairOf(p, i) {
    var kind = p.cast[i], k = 0;
    for (var j = 0; j < i; j++) if (p.cast[j] === kind) k++;
    return k;
  }

  function shyTrouble(p, here, rule) {
    var mothers = {}, anyMother = [];
    here.forEach(function (i) { if (p.cast[i] === rule.a) { mothers[pairOf(p, i)] = true; anyMother.push(i); } });
    if (!anyMother.length) return null;
    for (var x = 0; x < here.length; x++) {
      var i = here[x];
      if (p.cast[i] !== rule.b) continue;
      if (!mothers[pairOf(p, i)]) return { who: i, stranger: anyMother[0] };
    }
    return null;
  }

  function stateTrouble(p, mask) {
    return bankTrouble(p, mask, 0) || bankTrouble(p, mask, 1);
  }

  /*
   * Tries to row `group` (a bitmask) across from state s.
   * Returns { ok, state, reason } where reason explains a refusal.
   */
  function cross(p, s, group) {
    if (!group) return { ok: false, reason: { t: 'empty' } };
    var count = 0, w = 0, rower = false;
    for (var i = 0; i < p.n; i++) {
      if (!(group & (1 << i))) continue;
      if (((s.mask >> i) & 1) !== s.boat) return { ok: false, reason: { t: 'notHere', who: i } };
      count++; w += p.weight[i]; if (p.rows[i]) rower = true;
    }
    if (count > p.seats) return { ok: false, reason: { t: 'seats' } };
    if (p.maxWeight && w > p.maxWeight) return { ok: false, reason: { t: 'weight', weight: w } };
    if (!rower) return { ok: false, reason: { t: 'rower' } };
    var next = { mask: s.mask ^ group, boat: 1 - s.boat };
    var trouble = stateTrouble(p, next.mask);
    if (trouble) return { ok: false, reason: trouble, state: next };
    return { ok: true, state: next };
  }

  function isGoal(p, s) {
    return s.mask === p.goalMask && (p.boatGoal < 0 || s.boat === p.boatGoal);
  }

  // ---------- solver ----------

  /*
   * Breadth-first search from s. Returns the shortest list of groups that
   * solves the puzzle, or null if there is none.
   */
  function solve(p, s) {
    s = s || startState(p);
    if (stateTrouble(p, s.mask)) return null;
    if (isGoal(p, s)) return [];
    var seen = {}, prev = {};
    var k0 = key(s);
    seen[k0] = true;
    var queue = [s], head = 0;
    while (head < queue.length) {
      var cur = queue[head++];
      for (var m = 0; m < p.moves.length; m++) {
        var g = p.moves[m];
        // every passenger in g must be on the boat's bank
        var side = cur.boat ? cur.mask : ~cur.mask;
        if ((side & g) !== g) continue;
        var next = { mask: cur.mask ^ g, boat: 1 - cur.boat };
        var k = key(next);
        if (seen[k]) continue;
        if (stateTrouble(p, next.mask)) continue;
        seen[k] = true;
        prev[k] = { from: key(cur), g: g };
        if (isGoal(p, next)) {
          var path = [];
          while (k !== k0) { path.unshift(prev[k].g); k = prev[k].from; }
          return path;
        }
        queue.push(next);
      }
    }
    return null;
  }

  /* Number of distinct shortest solutions, capped, to judge how forgiving a puzzle is. */
  function countStates(p) {
    var s = startState(p), seen = {}, queue = [s], head = 0;
    seen[key(s)] = true;
    while (head < queue.length) {
      var cur = queue[head++];
      for (var m = 0; m < p.moves.length; m++) {
        var g = p.moves[m];
        var side = cur.boat ? cur.mask : ~cur.mask;
        if ((side & g) !== g) continue;
        var next = { mask: cur.mask ^ g, boat: 1 - cur.boat };
        var k = key(next);
        if (seen[k] || stateTrouble(p, next.mask)) continue;
        seen[k] = true; queue.push(next);
      }
    }
    return head;
  }

  /* Plays a list of groups from the start. Returns the final state or null if any crossing is refused. */
  function play(p, groups) {
    var s = startState(p);
    for (var i = 0; i < groups.length; i++) {
      var r = cross(p, s, groups[i]);
      if (!r.ok) return null;
      s = r.state;
    }
    return s;
  }

  // ---------- stars ----------

  /*
   * 1 star for getting everyone across, 2 for doing it within par + slack,
   * 3 for matching par without asking for a hint.
   */
  function starsFor(par, crossings, usedHint) {
    var stars = 1;
    if (crossings <= par + slack(par)) stars = 2;
    if (crossings <= par && !usedHint) stars = 3;
    return stars;
  }
  function slack(par) { return Math.max(2, Math.ceil(par * 0.3)); }

  // ---------- describing rules for people ----------

  function nameOf(kind) { return KINDS[kind].name; }
  function emojiOf(kind) { return KINDS[kind].e; }

  root.FerryEngine = {
    KINDS: KINDS, prepare: prepare, startState: startState, cross: cross, isGoal: isGoal,
    solve: solve, play: play, countStates: countStates, stateTrouble: stateTrouble,
    starsFor: starsFor, pairOf: pairOf, slack: slack, onBank: onBank, nameOf: nameOf, emojiOf: emojiOf
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.FerryEngine;
})(typeof window !== 'undefined' ? window : this);
