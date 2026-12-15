/* Rewild: game rules with no DOM, so Node can test and solve the levels.
   Run the tests with: node rewilding/tests/rules.test.js */
(function (root) {
  'use strict';

  /* ---------- terrain ---------- */
  // one character per tile in a level map
  var TERRAIN = {
    '.': { id: 'meadow', name: 'Meadow' },
    'f': { id: 'forest', name: 'Forest' },
    'w': { id: 'wetland', name: 'Wetland' },
    '~': { id: 'water', name: 'Water' },
    '#': { id: 'rock', name: 'Rock' },
    ' ': { id: 'void', name: '' }
  };

  /* ---------- species ----------
     level: trophic level, used to sort the tray and by the solver.
     on:    terrain the species can live on.
     needs: what must be next to it (the 4 tiles that share a side),
            except the wolf, which hunts within 2 tiles in every direction. */
  var SPECIES = {
    flower:   { name: 'Wildflowers', icon: '🌼', level: 0, kind: 'plant',  on: ['meadow'],
                rule: 'Grows on meadow.' },
    oak:      { name: 'Oak',         icon: '🌳', level: 0, kind: 'plant',  on: ['forest'],
                rule: 'Grows in forest.' },
    reeds:    { name: 'Reeds',       icon: '🌾', level: 0, kind: 'plant',  on: ['wetland'],
                rule: 'Grows in wetland.' },
    bee:      { name: 'Wild bee',    icon: '🐝', level: 1, kind: 'insect', on: ['meadow', 'forest'],
                rule: 'Needs healthy wildflowers next to it.' },
    beetle:   { name: 'Stag beetle', icon: '🪲', level: 1, kind: 'insect', on: ['forest'],
                rule: 'Lives in forest. Needs a healthy oak next to it.' },
    fish:     { name: 'Trout',       icon: '🐟', level: 1, kind: 'fish',   on: ['water'],
                rule: 'Lives in water. Needs healthy reeds next to it.' },
    songbird: { name: 'Songbird',    icon: '🐦', level: 2, kind: 'bird',   on: ['meadow', 'forest'],
                rule: 'Needs 2 healthy insects next to it.' },
    heron:    { name: 'Heron',       icon: '🦩', level: 2, kind: 'bird',   on: ['wetland'],
                rule: 'Stands in wetland. Needs a healthy trout next to it.' },
    deer:     { name: 'Red deer',    icon: '🦌', level: 3, kind: 'grazer', on: ['meadow', 'forest'],
                rule: 'Needs 2 plants next to it. Without a wolf within 2 tiles it overgrazes the plants next to it.' },
    wolf:     { name: 'Wolf',        icon: '🐺', level: 4, kind: 'predator', on: ['forest', 'rock'],
                rule: 'Dens in forest or on rock. Needs a deer within 2 tiles, and no other wolf within 2 tiles.' }
  };
  var ORDER = ['flower', 'oak', 'reeds', 'bee', 'beetle', 'fish', 'songbird', 'heron', 'deer', 'wolf'];
  var WOLF_RANGE = 2;

  function isPlant(s) { return !!s && SPECIES[s].kind === 'plant'; }
  function isInsect(s) { return !!s && SPECIES[s].kind === 'insect'; }

  /* ---------- board ---------- */
  function makeBoard(level) {
    var H = level.map.length, W = 0, y, x;
    for (y = 0; y < H; y++) W = Math.max(W, level.map[y].length);
    var terrain = [], species = [], locked = [];
    for (y = 0; y < H; y++) {
      for (x = 0; x < W; x++) {
        var ch = level.map[y][x] || ' ';
        if (!TERRAIN[ch]) throw new Error('Unknown terrain "' + ch + '" in ' + level.id);
        terrain.push(TERRAIN[ch].id);
        species.push(null);
        locked.push(false);
      }
    }
    var b = { W: W, H: H, terrain: terrain, species: species, locked: locked };
    (level.givens || []).forEach(function (g) {
      var i = g[1] * W + g[0];
      b.species[i] = g[2];
      b.locked[i] = true;
    });
    return b;
  }

  function cloneBoard(b) {
    return { W: b.W, H: b.H, terrain: b.terrain, species: b.species.slice(), locked: b.locked.slice() };
  }

  function neighbours(b, i) {
    var x = i % b.W, y = (i / b.W) | 0, out = [];
    if (y > 0) out.push(i - b.W);
    if (x < b.W - 1) out.push(i + 1);
    if (y < b.H - 1) out.push(i + b.W);
    if (x > 0) out.push(i - 1);
    return out;
  }

  function within(b, i, r) {
    var x = i % b.W, y = (i / b.W) | 0, out = [];
    for (var yy = Math.max(0, y - r); yy <= Math.min(b.H - 1, y + r); yy++)
      for (var xx = Math.max(0, x - r); xx <= Math.min(b.W - 1, x + r); xx++)
        if (xx !== x || yy !== y) out.push(yy * b.W + xx);
    return out;
  }

  function count(list, b, test) {
    var n = 0;
    for (var k = 0; k < list.length; k++) if (test(b.species[list[k]], list[k])) n++;
    return n;
  }

  /* ---------- the food web ----------
     Evaluated bottom-up, so there are no loops:
       1. a deer is fed when 2 plants are next to it (grazed or not)
       2. a wolf is fed when a fed deer is within 2 tiles, and has no rival wolf within 2 tiles
       3. a deer is kept in check when a fed wolf is within 2 tiles
       4. a plant is healthy unless an unchecked deer is next to it (overgrazing)
       5. insects need healthy plants, birds need healthy insects or fish  */
  function evaluate(b) {
    var n = b.species.length, st = new Array(n), i, s;
    var deerFed = {}, wolfFed = {}, deerChecked = {}, healthy = {};

    for (i = 0; i < n; i++) if (b.species[i] === 'deer')
      deerFed[i] = count(neighbours(b, i), b, isPlant) >= 2;

    for (i = 0; i < n; i++) if (b.species[i] === 'wolf') {
      var near = within(b, i, WOLF_RANGE);
      var prey = count(near, b, function (t, j) { return t === 'deer' && deerFed[j]; });
      var rivals = count(near, b, function (t) { return t === 'wolf'; });
      wolfFed[i] = prey >= 1 && rivals === 0;
      st[i] = wolfFed[i] ? ok() :
        rivals ? bad('Another wolf is too close. Wolves need their own territory.') :
        bad('No deer to hunt within 2 tiles.');
    }

    for (i = 0; i < n; i++) if (b.species[i] === 'deer') {
      deerChecked[i] = count(within(b, i, WOLF_RANGE), b, function (t, j) { return t === 'wolf' && wolfFed[j]; }) > 0;
      st[i] = !deerFed[i] ? bad('Needs 2 plants next to it.') :
        !deerChecked[i] ? bad('Overgrazing! No wolf within 2 tiles keeps the herd moving.', 'overgrazing') : ok();
    }

    function terrainOk(j) { return SPECIES[b.species[j]].on.indexOf(b.terrain[j]) >= 0; }

    for (i = 0; i < n; i++) if (isPlant(b.species[i])) {
      var grazed = count(neighbours(b, i), b, function (t, j) { return t === 'deer' && !deerChecked[j]; }) > 0;
      healthy[i] = terrainOk(i) && !grazed;
      st[i] = !terrainOk(i) ? bad('Wrong terrain.') : grazed ? bad('Overgrazed by deer.', 'grazed') : ok();
    }

    function feeds(i, want, min, msg) {
      var got = count(neighbours(b, i), b, function (t, j) { return want(t) && healthy[j]; });
      healthy[i] = got >= min;
      st[i] = healthy[i] ? ok() : bad(msg);
    }
    for (i = 0; i < n; i++) {
      s = b.species[i];
      if (s === 'bee') feeds(i, function (t) { return t === 'flower'; }, 1, 'Needs healthy wildflowers next to it.');
      if (s === 'beetle') feeds(i, function (t) { return t === 'oak'; }, 1, 'Needs a healthy oak next to it.');
      if (s === 'fish') feeds(i, function (t) { return t === 'reeds'; }, 1, 'Needs healthy reeds next to it.');
    }
    for (i = 0; i < n; i++) {
      s = b.species[i];
      if (s === 'songbird') feeds(i, isInsect, 2, 'Needs 2 healthy insects next to it.');
      if (s === 'heron') feeds(i, function (t) { return t === 'fish'; }, 1, 'Needs a healthy trout next to it.');
    }
    // animals on the wrong terrain are never fine (only possible through bad level data)
    for (i = 0; i < n; i++) if (b.species[i] && !terrainOk(i)) st[i] = bad('Wrong terrain.');
    return st;

    function ok() { return { ok: true }; }
    function bad(why, tag) { return { ok: false, why: why, tag: tag || 'hungry' }; }
  }

  /* Can species s be released on tile i right now?
     Plants only need the right terrain. Animals also need their food to be
     there and healthy at the moment they arrive, so the order you rewild in matters. */
  function canPlace(b, i, s) {
    if (b.terrain[i] === 'void') return { ok: false, why: 'There is no land here.' };
    if (b.species[i]) return { ok: false, why: 'This tile is taken.' };
    var sp = SPECIES[s];
    if (sp.on.indexOf(b.terrain[i]) < 0) {
      var names = sp.on.map(function (t) { return t; }).join(' or ');
      return { ok: false, why: sp.name + ' can only live on ' + names + '.' };
    }
    if (sp.kind === 'plant') return { ok: true };
    var trial = cloneBoard(b);
    trial.species[i] = s;
    var st = evaluate(trial)[i];
    if (st.ok || st.tag === 'overgrazing') return { ok: true };
    return { ok: false, why: sp.name + ': ' + st.why };
  }

  /* ---------- a game in progress ---------- */
  function newGame(level) {
    var b = makeBoard(level), tray = {};
    ORDER.forEach(function (s) { if (level.tray[s]) tray[s] = level.tray[s]; });
    return { level: level, board: b, tray: tray, moves: 0, removals: 0, won: false, history: [] };
  }

  function place(g, i, s) {
    if (g.won) return { ok: false, why: 'Already rewilded!' };
    if (!g.tray[s]) return { ok: false, why: 'None left to release.' };
    var c = canPlace(g.board, i, s);
    if (!c.ok) return c;
    g.board.species[i] = s;
    g.tray[s]--;
    g.moves++;
    g.history.push(['place', i, s]);
    g.won = isWon(g);
    return { ok: true, won: g.won };
  }

  function remove(g, i) {
    if (g.won) return { ok: false, why: 'Already rewilded!' };
    var s = g.board.species[i];
    if (!s) return { ok: false, why: 'Nothing here.' };
    if (g.board.locked[i]) return { ok: false, why: 'This one was already living here. Work around it.' };
    g.board.species[i] = null;
    g.tray[s] = (g.tray[s] || 0) + 1;
    g.moves++;
    g.removals++;
    g.history.push(['remove', i, s]);
    return { ok: true, species: s };
  }

  function trayLeft(g) {
    var n = 0;
    for (var s in g.tray) n += g.tray[s];
    return n;
  }

  function allHealthy(b) {
    var st = evaluate(b);
    for (var i = 0; i < st.length; i++) if (b.species[i] && !st[i].ok) return false;
    return true;
  }

  function isWon(g) { return trayLeft(g) === 0 && allHealthy(g.board); }

  // 3 stars: no species ever taken back. 2: up to 3 taken back. 1: rewilded.
  function stars(g) { return g.removals === 0 ? 3 : g.removals <= 3 ? 2 : 1; }

  /* ---------- solver ----------
     Counts the finished boards (every species placed, everything healthy).
     Species go down in trophic order and identical tokens in increasing tile order,
     with early pruning on needs that only lower levels can meet. */
  function solve(level, limit) {
    limit = limit || 2;
    var b = makeBoard(level), tokens = [];
    ORDER.forEach(function (s) { for (var k = 0; k < (level.tray[s] || 0); k++) tokens.push(s); });
    var solutions = [], nodes = 0;

    function partialOk(i, s) {
      var nb = neighbours(b, i);
      if (s === 'bee') return count(nb, b, function (t) { return t === 'flower'; }) > 0;
      if (s === 'beetle') return count(nb, b, function (t) { return t === 'oak'; }) > 0;
      if (s === 'fish') return count(nb, b, function (t) { return t === 'reeds'; }) > 0;
      if (s === 'songbird') return count(nb, b, isInsect) >= 2;
      if (s === 'heron') return count(nb, b, function (t) { return t === 'fish'; }) > 0;
      if (s === 'deer') return count(nb, b, isPlant) >= 2;
      if (s === 'wolf') {
        var near = within(b, i, WOLF_RANGE);
        return count(near, b, function (t) { return t === 'deer'; }) > 0 &&
               count(near, b, function (t) { return t === 'wolf'; }) === 0;
      }
      return true;
    }

    function rec(k, from) {
      if (solutions.length >= limit) return;
      nodes++;
      if (k === tokens.length) {
        if (allHealthy(b)) solutions.push(b.species.slice());
        return;
      }
      var s = tokens[k], start = k > 0 && tokens[k - 1] === s ? from : 0;
      for (var i = start; i < b.species.length; i++) {
        if (b.species[i] || SPECIES[s].on.indexOf(b.terrain[i]) < 0) continue;
        if (!partialOk(i, s)) continue;
        b.species[i] = s;
        rec(k + 1, i + 1);
        b.species[i] = null;
        if (solutions.length >= limit) return;
      }
    }
    rec(0, 0);
    return { count: solutions.length, solutions: solutions, nodes: nodes };
  }

  /* An order that rewilds a finished board one species at a time, each placement legal.
     Greedy: release whatever can be released now, lowest trophic level first. */
  function orderFor(level, solution) {
    var g = newGame(level), steps = [], guard = 0;
    while (trayLeft(g) && guard++ < 500) {
      var done = false;
      for (var k = 0; k < ORDER.length && !done; k++) {
        var s = ORDER[k];
        if (!g.tray[s]) continue;
        for (var i = 0; i < solution.length && !done; i++) {
          if (solution[i] === s && !g.board.species[i] && place(g, i, s).ok) { steps.push([i, s]); done = true; }
        }
      }
      if (!done) return null;
    }
    return g.won ? steps : null;
  }


  /* ---------- generator ----------
     Grows a healthy ecosystem by local search, derives terrain from it, then adds
     givens (species already living there) until only one finished board fits.
     opts: { W, H, pool: [species, repeat to weight], rock: share of empty tiles, seed,
           givens: [[x,y,s]] to force, noGive: [species to avoid pre-placing],
           strictNoGive: fail rather than pre-place them, minKinds: distinct species needed,
           maxGivens: give up (null) past this many givens, maxPlantShare: cap on plants } */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var CH = { meadow: '.', forest: 'f', wetland: 'w', water: '~', rock: '#' };

  function grow(o, rnd) {
    var W = o.W, H = o.H, n = W * H, sp = [], i;
    var rock = o.rock === undefined ? 0.15 : o.rock;
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function roll() { return rnd() < rock ? null : pick(o.pool); }
    for (i = 0; i < n; i++) sp.push(roll());
    function bad() {
      var ter = sp.map(function (s) { return s ? SPECIES[s].on[0] : 'rock'; });
      var b = { W: W, H: H, terrain: ter, species: sp, locked: [] }, st = evaluate(b), k = 0;
      for (var j = 0; j < n; j++) if (sp[j] && !st[j].ok) k++;
      return k;
    }
    var cur = bad();
    for (var it = 0; it < 8000 && cur > 0; it++) {
      i = Math.floor(rnd() * n);
      var old = sp[i];
      sp[i] = roll();
      var nb = bad();
      if (nb <= cur || rnd() < 0.02) cur = nb; else sp[i] = old;
    }
    if (cur) return null;
    var kinds = {}, need = {};
    o.pool.forEach(function (s) { need[s] = 1; });
    sp.forEach(function (s) { if (s) kinds[s] = 1; });
    if (Object.keys(kinds).length < (o.minKinds || Object.keys(need).length)) return null;
    if (o.maxPlantShare) {
      var plants = 0, all = 0;
      sp.forEach(function (s) { if (s) { all++; if (isPlant(s)) plants++; } });
      if (plants > all * o.maxPlantShare) return null;
    }
    var map = [];
    for (var y = 0; y < H; y++) {
      var row = '';
      for (var x = 0; x < W; x++) { var s = sp[y * W + x]; row += s ? CH[pick(SPECIES[s].on)] : '#'; }
      map.push(row);
    }
    var tray = {};
    sp.forEach(function (s) { if (s) tray[s] = (tray[s] || 0) + 1; });
    return { map: map, tray: tray, solution: sp.slice() };
  }

  function generate(o) {
    var rnd = rng(o.seed || 1), g = null;
    for (var t = 0; t < 60 && !g; t++) g = grow(o, rnd);
    if (!g) return null;
    var W = o.W, target = g.solution;
    var level = { id: o.id || 'wild-' + (o.seed || 1), map: g.map, tray: g.tray, givens: [] };
    (o.givens || []).forEach(function (q) {
      var i = q[1] * W + q[0];
      if (target[i] === q[2]) { level.givens.push(q); level.tray[q[2]]--; }
    });
    var res = solve(level, 300);
    // aim for a board the solver can see, so each given cuts the search space down
    if (res.count) target = res.solutions[Math.floor(rnd() * res.count)];
    var strict = false;
    // givens always agree with target, so once one solution is left it is target
    while (res.count > 1) {
      var best = -1, bestN = 1e9;
      for (var i = 0; i < target.length; i++) {
        if (!target[i] || level.givens.some(function (q) { return q[1] * W + q[0] === i; })) continue;
        if (o.noGive && o.noGive.indexOf(target[i]) >= 0 && !strict) continue;
        var nn = res.solutions.filter(function (s) { return s[i] === target[i]; }).length + rnd() * 0.5;
        if (nn < bestN) { bestN = nn; best = i; }
      }
      if (best < 0) {
        // only the protected species are left to pin down: allow them, unless the caller insists
        if (strict || o.strictNoGive) return null;
        strict = true;
        continue;
      }
      level.givens.push([best % W, (best / W) | 0, target[best]]);
      level.tray[target[best]]--;
      if (o.maxGivens && level.givens.length > o.maxGivens) return null;
      res = solve(level, 300);
    }
    for (var s in level.tray) if (!level.tray[s]) delete level.tray[s];
    level.solution = target;
    return level;
  }

  /* Keeps trying seeds until a level needs few givens (a real puzzle, not a filled-in board). */
  function generateGood(o, tries) {
    var base = o.seed || 1;
    for (var k = 0; k < (tries || 40); k++) {
      var copy = {}, key;
      for (key in o) copy[key] = o[key];
      copy.seed = base + k * 7919;
      var lv = generate(copy);
      if (lv) { lv.id = o.id || lv.id; return lv; }
    }
    return null;
  }

  var api = {
    TERRAIN: TERRAIN, SPECIES: SPECIES, ORDER: ORDER, WOLF_RANGE: WOLF_RANGE,
    makeBoard: makeBoard, neighbours: neighbours, within: within, evaluate: evaluate, canPlace: canPlace,
    newGame: newGame, place: place, remove: remove, trayLeft: trayLeft, allHealthy: allHealthy,
    isWon: isWon, stars: stars, solve: solve, orderFor: orderFor, generate: generate, generateGood: generateGood, rng: rng
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RewildRules = api;
})(this);
