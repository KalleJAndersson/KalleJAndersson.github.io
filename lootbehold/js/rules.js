/* Loot & Behold: the rules, no DOM. A pile of loot and a monster in the way. Take things from the pile into the belt
 * (seven pouches); three alike and they are used: a sword strikes, a shield blocks, a potion heals, a boot is thrown.
 * The monster does its next trick after so many picks, and shows which one. Hearts left are the stars. */
(function (root) {
  'use strict';
  var W = 360, H = 400, HEARTS = 3, BELT = 7;
  // hurt: damage; the rest of what a thing does is in use()
  var KINDS = [
    { id: 'sword', hurt: 12 }, { id: 'bow', hurt: 8 }, { id: 'hammer', hurt: 10 }, { id: 'fire', hurt: 8 }, { id: 'ice', hurt: 6 }, { id: 'bomb', hurt: 17 },
    { id: 'shield', hurt: 0 }, { id: 'potion', hurt: 0 }, { id: 'boot', hurt: 5 }, { id: 'mug', hurt: 5 }, { id: 'bone', hurt: 5 }, { id: 'cheese', hurt: 5 }
  ];
  var SWORD = 0, BOW = 1, HAMMER = 2, FIRE = 3, ICE = 4, BOMB = 5, SHIELD = 6, POTION = 7;
  // moves: hit (a heart), steal (your newest thing goes back on the pile), lock (some things can't be taken for a while), heal, mix (everything on top changes places)
  var MONSTERS = {
    slime: { hp: 26, every: 8, moves: ['hit'], weak: FIRE }, bat: { hp: 24, every: 6, moves: ['steal', 'hit'], weak: BOW }, shroom: { hp: 32, every: 7, moves: ['lock', 'hit'], weak: SWORD, lock: 'spore' },
    goblin: { hp: 34, every: 6, moves: ['steal', 'hit'], weak: SWORD }, troll: { hp: 74, every: 7, moves: ['hit', 'heal'], weak: FIRE, boss: true },
    bones: { hp: 40, every: 7, moves: ['hit', 'mix'], weak: HAMMER, strong: BOW }, spider: { hp: 36, every: 6, moves: ['lock', 'hit'], weak: FIRE, lock: 'web' }, armour: { hp: 80, every: 7, moves: ['hit', 'mix'], weak: HAMMER, strong: SWORD, plate: true, boss: true },
    yeti: { hp: 46, every: 7, moves: ['lock', 'hit'], weak: FIRE, strong: ICE, lock: 'frost' }, golem: { hp: 84, every: 8, moves: ['hit', 'lock'], weak: HAMMER, strong: BOW, lock: 'frost', plate: true, boss: true },
    imp: { hp: 38, every: 6, moves: ['lock', 'hit'], weak: ICE, strong: FIRE, lock: 'flame' }, mimic: { hp: 48, every: 6, moves: ['steal', 'hit'], weak: BOMB },
    dragon: { hp: 104, every: 7, moves: ['lock', 'hit', 'mix'], weak: ICE, strong: FIRE, lock: 'flame', boss: true }
  };
  var ZONES = [['slime', 'shroom', 'bat', 'goblin', 'troll'], ['bones', 'bat', 'spider', 'mimic', 'armour'], ['yeti', 'bat', 'bones', 'goblin', 'golem'], ['imp', 'spider', 'mimic', 'shroom', 'troll'], ['imp', 'mimic', 'yeti', 'bones', 'dragon']];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function zoneOf(n, extra, daily, seed) { return daily ? seed % 5 : extra ? (extra - 1) % 5 : Math.floor((n - 1) / 6); }
  // n: things in a pile; kinds; who comes, in order; tough: how much of their health they have
  function plan(n, extra, daily, seed) {
    var z = zoneOf(n, extra, daily, seed), Z = ZONES[z], i = (n - 1) % 6, foes;
    if (daily) return { n: 60, kinds: 10, size: 66, layers: 4, room: 5, foes: [Z[seed % 3], Z[3], Z[4]], tough: 0.95, zone: z };
    if (extra) return { n: 72, kinds: 12, size: 62, layers: 5, room: 6, foes: extra === 6 ? ['golem', 'armour', 'dragon'] : [Z[1], ZONES[(z + 2) % 5][2], Z[4]], tough: 1.16 + extra * 0.04, zone: extra === 6 ? 4 : z };
    if (n <= 2) return { n: [18, 27][n - 1], kinds: [3, 4][n - 1], size: 82 - n * 3, layers: n + 1, room: 4, foes: [Z[n - 1]], tough: [1, 0.85][n - 1], zone: 0 };
    foes = [[Z[0]], [Z[1]], [Z[0], Z[2]], [Z[3]], [Z[2], Z[3]], [Z[4]]][i]; if (n > 12 && i % 2 === 1 && i < 5) foes = [Z[0]].concat(foes); if (n > 18 && i === 5) foes = [Z[1]].concat(foes); if (n > 24 && i < 5) foes = foes.concat(Z.slice(0, 4).filter(function (f) { return foes.indexOf(f) < 0; })[i % 2]);
    return { n: 36 + 3 * Math.floor(n / 3), kinds: Math.min(12, 5 + Math.floor(n / 3.4)), size: Math.max(61, 75 - Math.floor(n / 2)), layers: Math.min(5, 3 + Math.floor(n / 11)), room: n < 12 ? 5 : 6, foes: foes, tough: 0.8 + n * 0.012, zone: z };
  }
  // The kinds in a level: always a way to hurt, a shield, and what the monsters are weak to.
  function kindsFor(p, rand) {
    var out = [SWORD, SHIELD], pool = [], i;
    if (p.kinds < 4) return [SWORD, SHIELD, 8].slice(0, p.kinds);
    p.foes.forEach(function (f) { if (out.indexOf(MONSTERS[f].weak) < 0 && out.length < p.kinds - 1) out.push(MONSTERS[f].weak); });
    if (p.kinds > 4 && out.length < p.kinds) out.push(POTION); if (out.length < p.kinds) out.push(8);
    for (i = 0; i < KINDS.length; i++) if (out.indexOf(i) < 0) pool.push(i);
    while (out.length < p.kinds && pool.length) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    return out;
  }
  var SHAPES = [
    function (x, y) { return x * x + y * y < 1; }, function (x, y) { return Math.abs(x) + Math.abs(y) * 0.85 < 1.12; }, function (x, y) { return y > -0.95 && Math.abs(x) < 0.34 + (y + 0.95) * 0.4 && y < 0.95; },
    function (x, y) { return Math.abs(x) < 0.98 && Math.abs(y) < 0.8; }, function (x, y) { return (Math.abs(x) < 0.4 && Math.abs(y) < 0.98) || (Math.abs(y) < 0.42 && Math.abs(x) < 0.98); }, function (x, y) { var r = x * x + y * y; return r < 1.02 && r > 0.09; }
  ];
  function layout(p, n, rand, shape) {
    var out = [], sx = W / 2 - p.size * 0.5, sy = H / 2 - p.size * 0.5, inside = SHAPES[shape];
    for (var l = 0; out.length < n && l < 14; l++) {
      var step = p.size * 0.93, ox = (l % 2) * step / 2 + (rand() - 0.5) * 8, oy = (l % 3) * step / 3 + (rand() - 0.5) * 8, k = 1 - Math.min(0.42, l * 0.075), spots = [];
      for (var gy = -5; gy <= 5; gy++) for (var gx = -5; gx <= 5; gx++) {
        var x = gx * step + ox + (gy % 2 ? step / 2 : 0), y = gy * step * 0.9 + oy;
        if (inside(x / sx / k, y / sy / k) && Math.abs(x) <= sx && Math.abs(y) <= sy) spots.push([x + (rand() - 0.5) * p.size * 0.3, y + (rand() - 0.5) * p.size * 0.3]);
      }
      var want = Math.min(spots.length, Math.ceil((n - out.length) / Math.max(1, p.layers - l)));
      while (want-- > 0) { var s = spots.splice(Math.floor(rand() * spots.length), 1)[0]; out.push({ x: Math.max(-sx, Math.min(sx, s[0])) + W / 2, y: Math.max(-sy, Math.min(sy, s[1])) + H / 2, rot: (rand() - 0.5) * 0.9 }); }
    }
    return out.slice(0, n);
  }
  function covers(g, a, b) { var dx = a.x - b.x, dy = a.y - b.y, d = g.size * 0.7; return dx * dx + dy * dy < d * d; }

  // A new pile, made backwards from one way to take it apart, so it never has to fill the belt.
  function deal(g, n) {
    var p = g.plan, rand = g.rand, base = g.things.length, i, j, t;
    var fresh = layout(p, n, rand, g.piles++ % SHAPES.length).map(function (s, k) { return { id: base + k, z: g.top++, x: s.x, y: s.y, rot: s.rot, kind: -1, lock: 0, gone: false }; });
    n = fresh.length;
    var kinds = g.kinds.slice(); for (i = kinds.length - 1; i > 0; i--) { j = Math.floor(rand() * (i + 1)); t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
    var hold = {}, held = 0, left = Math.floor(n / 3), turn = 0;
    for (var step = 0; step < n; step++) {
      var free = fresh.filter(function (q) { return q.kind < 0 && !fresh.some(function (r) { return r.kind < 0 && r.z > q.z && covers(g, r, q); }); });
      var q = free[Math.floor(rand() * free.length)], open = Object.keys(hold), use;
      if (left && (!open.length || (held < p.room - 1 && rand() < 0.62))) { var pool = kinds.filter(function (k) { return hold[k] === undefined; }); use = pool.length ? pool[turn++ % pool.length] : +open[0]; if (pool.length) { hold[use] = 0; left--; } } else use = +open[Math.floor(rand() * open.length)];
      q.kind = use; hold[use]++; held++; if (hold[use] === 3) { delete hold[use]; held -= 3; }
    }
    g.things = g.things.concat(fresh); g.left += n;
  }
  function meet(g) {
    var id = g.plan.foes[g.met++], m = MONSTERS[id], hp = Math.round(m.hp * g.plan.tough * g.hard);
    g.foe = { id: id, hp: hp, max: hp, every: m.every, wait: m.every + 1, move: 0, moves: m.moves, weak: m.weak, strong: m.strong === undefined ? -1 : m.strong, plate: !!m.plate, burn: 0, froze: 0, lock: m.lock, boss: !!m.boss };
  }
  // o: { n, extra, daily, seed, hard }
  function create(o) {
    var p = plan(o.n, o.extra, o.daily, o.seed), rand = rng(o.seed);
    var g = { plan: p, size: p.size, rand: rand, things: [], belt: [], hearts: HEARTS, shield: 0, left: 0, piles: (o.extra || o.n || Math.floor(rand() * 6)) % SHAPES.length, top: 0, met: 0, foe: null, hard: o.hard || 1, kinds: kindsFor(p, rand), picks: 0, since: 0, combo: 0, best: 0, matches: 0, blocked: 0, biggest: 0, points: 0, over: false, won: false };
    if (p.n < 30) g.piles = 0; deal(g, p.n); meet(g);
    return g;
  }

  function covered(g, q) { return g.things.some(function (r) { return !r.gone && r.z > q.z && r !== q && covers(g, r, q); }); }
  function why(g, q) { return q.gone || g.over ? 'gone' : covered(g, q) ? 'covered' : q.lock > 0 ? 'lock' : ''; }      // '' when it can be taken
  function free(g) { return g.things.filter(function (q) { return !why(g, q); }); }

  function hurt(g, kind, much, ev) {
    var f = g.foe, k = kind === f.weak ? 2 : kind === f.strong ? 0.5 : 1; if (f.plate && kind !== HAMMER) k *= 0.6;
    much = Math.max(1, Math.round(much * k)); f.hp = Math.max(0, f.hp - much); g.biggest = Math.max(g.biggest, much); g.points += much * 5;
    ev.push({ e: 'hurt', much: much, weak: k > 1, kind: kind, hp: f.hp });
  }
  function lose(g, ev) {      // the monster lands a hit
    if (g.shield) { g.shield--; g.blocked++; ev.push({ e: 'block' }); return; }
    g.hearts--; ev.push({ e: 'ouch', hearts: g.hearts }); if (g.hearts <= 0) { g.over = true; ev.push({ e: 'lost' }); }
  }
  function use(g, kind, ev) {
    var f = g.foe, k = KINDS[kind]; g.combo = g.since <= 4 && g.matches ? g.combo + 1 : 1; g.since = 0; g.matches++; g.best = Math.max(g.best, g.combo);
    if (kind === SHIELD) { g.shield = Math.min(2, g.shield + 1); ev.push({ e: 'shield' }); return; }
    if (kind === POTION) { var full = g.hearts >= HEARTS; if (full) g.points += 50; else g.hearts++; ev.push({ e: 'heal', full: full }); return; }
    if (kind === HAMMER && f.plate) { f.plate = false; ev.push({ e: 'crack' }); }
    hurt(g, kind, k.hurt * (1 + 0.2 * Math.min(5, g.combo - 1)), ev);
    if (kind === BOW) f.wait += 1; if (kind === FIRE) f.burn = 5; if (kind === ICE) f.froze = Math.max(f.froze, 4);
  }
  function trick(g, ev) {      // the monster's turn
    var f = g.foe, m = f.moves[f.move % f.moves.length]; f.move++; f.wait = f.every;
    if (m === 'steal' && !g.belt.length) m = 'hit';
    ev.push({ e: 'trick', move: m });
    if (m === 'hit') lose(g, ev);
    if (m === 'heal') { f.hp = Math.min(f.max, f.hp + Math.round(f.max * 0.14)); }
    if (m === 'steal') { var q = g.belt.pop(); back(g, [q]); ev.push({ e: 'back', ids: [q.id] }); }
    if (m === 'lock') { var list = free(g), n = Math.min(3, list.length - 4), ids = []; while (n-- > 0) { var r = list.splice(Math.floor(g.rand() * list.length), 1)[0]; r.lock = 6; r.how = f.lock; ids.push(r.id); } ev.push({ e: 'lock', ids: ids, how: f.lock }); }
    if (m === 'mix') { var on = free(g), ks = on.map(function (q) { return q.kind; }); for (var i = ks.length - 1; i > 0; i--) { var j = Math.floor(g.rand() * (i + 1)), t = ks[i]; ks[i] = ks[j]; ks[j] = t; } on.forEach(function (q, i) { q.kind = ks[i]; }); ev.push({ e: 'mix', ids: on.map(function (q) { return q.id; }) }); }
  }
  function back(g, list) { list.forEach(function (r, i) { r.gone = false; r.lock = 0; r.z = g.top++; r.x = W / 2 + (i - (list.length - 1) / 2) * g.size * 0.98; r.y = H * 0.5 + (i % 2 ? -12 : 10); r.rot = (g.rand() - 0.5) * 0.6; g.left++; }); }

  // Take thing id. Returns what happened, in order, or null when it cannot be taken.
  function pick(g, id) {
    var q = g.things[id], ev = [], f = g.foe;
    if (!q || why(g, q)) return null;
    q.gone = true; g.left--; g.picks++; g.since++;
    var at = -1; g.belt.forEach(function (r, i) { if (r.kind === q.kind) at = i; }); if (at < 0) g.belt.push(q); else g.belt.splice(at + 1, 0, q);
    ev.push({ e: 'hold', id: id });
    g.things.forEach(function (r) { if (r.lock > 0) r.lock--; });
    var three = g.belt.filter(function (r) { return r.kind === q.kind; });
    if (three.length === 3) { g.belt = g.belt.filter(function (r) { return r.kind !== q.kind; }); ev.push({ e: 'match', ids: three.map(function (r) { return r.id; }), kind: q.kind }); use(g, q.kind, ev); }
    else if (g.belt.length >= BELT) {      // the belt is full: the last three fall out, and the monster takes its chance
      var out = g.belt.splice(BELT - 3, 3); back(g, out); g.combo = 0; ev.push({ e: 'spill', ids: out.map(function (r) { return r.id; }) }); lose(g, ev); if (g.over) return ev;
    }
    if (f.hp > 0 && f.burn > 0) { f.burn--; f.hp = Math.max(0, f.hp - 2); ev.push({ e: 'burn', much: 2, hp: f.hp }); }
    if (f.hp <= 0) {
      g.points += 200; ev.push({ e: 'down', id: f.id });
      if (g.met >= g.plan.foes.length) { g.over = g.won = true; g.points += 500 * g.hearts; ev.push({ e: 'won' }); return ev; }
      meet(g); ev.push({ e: 'meet', id: g.foe.id });
    } else if (f.froze > 0) { f.froze--; } else if (--f.wait <= 0) { trick(g, ev); if (g.over) return ev; }
    if (!g.left) { deal(g, Math.min(g.plan.n, 36)); ev.push({ e: 'deal' }); }
    if (!free(g).length) g.things.forEach(function (r) { r.lock = 0; });
    return ev;
  }

  var api = { W: W, H: H, HEARTS: HEARTS, BELT: BELT, KINDS: KINDS, MONSTERS: MONSTERS, rng: rng, plan: plan, create: create, covers: covers, covered: covered, why: why, free: free, pick: pick,
    SWORD: SWORD, BOW: BOW, HAMMER: HAMMER, FIRE: FIRE, ICE: ICE, BOMB: BOMB, SHIELD: SHIELD, POTION: POTION };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
