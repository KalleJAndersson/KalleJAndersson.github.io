/* Echo Crossing: rules only, no DOM, so Node can test and simulate it.
 *
 * Pip crosses the same plank bridge again and again (there and back). Every
 * step wears the plank Pip lands on. Between crossings you can fix planks
 * (costs coins) and swap planks around (free, a few per pause), so the worn
 * ones end up where Pip will not step next time. Every crossing pays a toll.
 * Global: EC. */
(function (root) {
  'use strict';

  var TYPES = {
    wood:  { max: 3, cost: 1, name: 'Wood' },
    stone: { max: 5, cost: 2, fixed: true, name: 'Stone' }, // heavy: cannot be moved
    vine:  { max: 2, cost: 1, heal: 1, name: 'Vine' }       // grows back 1 every pause
  };
  // How Pip walks. Steps are counted from the side Pip starts on.
  var GAITS = {
    walk: { icon: '🚶', name: 'Walk', offsets: 1 },  // every plank
    hop:  { icon: '🐇', name: 'Hop', offsets: 2 },   // every 2nd plank
    skip: { icon: '💃', name: 'Skip', offsets: 3 },  // two steps, miss one
    leap: { icon: '🦘', name: 'Leap', offsets: 3 }   // every 3rd plank
  };

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Plank indexes Pip lands on, in walking order.
  function steps(n, c) {
    var out = [];
    for (var k = 0; k < n; k++) {
      var keep = c.g === 'walk' ||
        (c.g === 'hop' && k % 2 === c.o) ||
        (c.g === 'leap' && k % 3 === c.o) ||
        (c.g === 'skip' && k % 3 !== c.o);
      if (keep) out.push(c.dir > 0 ? k : n - 1 - k);
    }
    return out;
  }
  // Crossing j always goes there (left to right) on even j and back on odd j.
  function crossing(g, o, j, w) { return { g: g, o: o || 0, dir: j % 2 === 0 ? 1 : -1, w: w || 1 }; }

  function plank(t, hp) { return { t: t, hp: hp == null ? TYPES[t].max : hp }; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  // A game in progress. lv is a level object (see LEVELS / gen).
  function start(lv) {
    return {
      planks: clone(lv.planks), cross: 0, coins: lv.coins, swapsLeft: lv.swaps,
      falls: 0, fixes: 0, swaps: 0, trail: lv.planks.map(function () { return 0; }), won: false
    };
  }
  function canFix(s, i) {
    var p = s.planks[i], T = TYPES[p.t];
    return !s.won && p.hp < T.max && s.coins >= T.cost;
  }
  function fix(s, i) {
    if (!canFix(s, i)) return false;
    var p = s.planks[i];
    p.hp++; s.coins -= TYPES[p.t].cost; s.fixes++;
    return true;
  }
  function canSwap(s, i, j) {
    return !s.won && i !== j && s.swapsLeft > 0 && i >= 0 && j >= 0 && i < s.planks.length && j < s.planks.length &&
      !TYPES[s.planks[i].t].fixed && !TYPES[s.planks[j].t].fixed;
  }
  function swap(s, i, j) {
    if (!canSwap(s, i, j)) return false;
    var t = s.planks[i]; s.planks[i] = s.planks[j]; s.planks[j] = t;
    s.swapsLeft--; s.swaps++;
    return true;
  }
  function next(lv, s) { return lv.cross[s.cross]; }
  // Planks Pip will step on next and would break (hp too low).
  function danger(lv, s) {
    var c = next(lv, s); if (!c) return [];
    return steps(lv.n, c).filter(function (i) { return s.planks[i].hp < c.w; });
  }
  // Send Pip across. Changes s. Returns { ok, steps, at } where `at` is the
  // index into steps of the plank that broke (on a fall nothing is paid).
  function go(lv, s) {
    var c = next(lv, s), st = steps(lv.n, c);
    for (var k = 0; k < st.length; k++) {
      var p = s.planks[st[k]];
      if (p.hp < c.w) { s.falls++; return { ok: false, steps: st, at: k }; }
      p.hp -= c.w; s.trail[st[k]]++;
    }
    s.cross++;
    s.coins += lv.toll;
    s.swapsLeft = lv.swaps;
    s.planks.forEach(function (p) { var T = TYPES[p.t]; if (T.heal) p.hp = Math.min(T.max, p.hp + T.heal); });
    if (s.cross >= lv.cross.length) s.won = true;
    return { ok: true, steps: st };
  }
  function hpSum(s) { return s.planks.reduce(function (a, p) { return a + p.hp; }, 0); }
  function starsFor(lv, s) {
    if (!s.won) return 0;
    if (s.falls) return 1;
    return s.coins >= lv.par ? 3 : 2;
  }
  function score(lv, s) {
    return Math.max(10, 100 + s.coins * 10 + hpSum(s) * 2 - s.falls * 25);
  }

  // ---------- the helper bot (used to build levels and set par) ----------
  // One pause: swap the weakest planks Pip will step on with the strongest
  // ones Pip will skip, then fix whatever is still too weak.
  function botPause(lv, s, debt) {
    var c = next(lv, s), st = steps(lv.n, c), on = {};
    st.forEach(function (i) { on[i] = true; });
    while (s.swapsLeft > 0) {
      var worst = -1, best = -1;
      for (var i = 0; i < lv.n; i++) {
        var p = s.planks[i]; if (TYPES[p.t].fixed) continue;
        if (on[i]) { if (worst < 0 || p.hp < s.planks[worst].hp) worst = i; }
        else if (best < 0 || p.hp > s.planks[best].hp) best = i;
      }
      if (worst < 0 || best < 0 || s.planks[best].hp <= s.planks[worst].hp) break;
      swap(s, worst, best);
    }
    for (var k = 0; k < st.length; k++) {
      var q = s.planks[st[k]];
      while (q.hp < c.w) {
        if (debt) { q.hp++; s.coins -= TYPES[q.t].cost; s.fixes++; }
        else if (!fix(s, st[k])) return false;
      }
    }
    return true;
  }
  // Plays a whole level. debt=true lets coins go below zero to measure need.
  function botRun(lv, coins, debt) {
    var L = clone(lv); L.coins = coins;
    var s = start(L), low = coins;
    while (!s.won) {
      if (!botPause(L, s, debt)) return { won: false, coins: s.coins, low: low };
      low = Math.min(low, s.coins);
      if (!go(L, s).ok) return { won: false, coins: s.coins, low: low };
    }
    return { won: true, coins: s.coins, low: low, fixes: s.fixes, swaps: s.swaps };
  }
  // Sets coins (what the bot needs + slack) and par (bot's coins left).
  function finish(lv, slack) {
    var need = Math.max(0, -botRun(lv, 0, true).low);
    lv.coins = need + slack;
    lv.par = botRun(lv, lv.coins, false).coins;
    return lv;
  }

  // ---------- levels ----------
  // A seeded level. d is difficulty 0..1.
  function gen(seed, d, attempt, best) {
    var r = rng(seed * 7919 + (attempt || 0) * 104729 + 13);
    function ri(k) { return Math.floor(r() * k); }
    var n = Math.max(5, Math.min(9, 5 + Math.round(d * 4 + r() - 0.5)));
    var m = 3 + Math.round(d * 4);
    var pool = ['walk', 'hop'];
    if (d > 0.1) pool.push('skip');
    if (d > 0.3) pool.push('leap');
    var cross = [];
    for (var j = 0; j < m; j++) {
      var g = pool[ri(pool.length)];
      var o = g === 'walk' ? 0 : ri(GAITS[g].offsets);
      var w = d > 0.35 && r() < 0.12 + d * 0.25 ? 2 : 1;
      cross.push(crossing(g, o, j, w));
    }
    var planks = [];
    for (var i = 0; i < n; i++) {
      var x = r(), t = 'wood';
      if (d > 0.25 && x < 0.16) t = 'stone';
      else if (d > 0.5 && x < 0.32) t = 'vine';
      var max = TYPES[t].max;
      planks.push(plank(t, Math.max(0, max - ri(2 + Math.round(d * 2)) - (d < 0.3 ? Math.floor((attempt || 0) / 10) : 0))));
    }
    var lv = { n: n, planks: planks, cross: cross, swaps: d < 0.4 ? 1 : 2, toll: 1, coins: 0 };
    var need = -botRun(lv, 0, true).low;
    var want = 1 + Math.floor(d * 4), most = Math.floor(6 + d * 8);
    var miss = need < want ? want - need : need > most ? need - most : 0;
    if (!best || miss < best.miss) best = { lv: lv, miss: miss };
    if (miss && (attempt || 0) < 40) return gen(seed, d, (attempt || 0) + 1, best);
    return finish(best.lv, d < 0.3 ? 2 : d < 0.7 ? 1 : 0);
  }

  var LEVELS = [];
  // 1: fix a broken plank (tap).
  LEVELS.push(finish({ n: 5, swaps: 0, toll: 1,
    planks: [plank('wood'), plank('wood', 0), plank('wood'), plank('wood'), plank('wood')],
    cross: [crossing('walk', 0, 0), crossing('walk', 0, 1)] }, 1));
  // 2: swap a worn plank to where Pip hops over it (drag).
  LEVELS.push(finish({ n: 6, swaps: 1, toll: 1,
    planks: [plank('wood'), plank('wood'), plank('wood', 0), plank('wood'), plank('wood'), plank('wood')],
    cross: [crossing('hop', 0, 0), crossing('hop', 1, 1), crossing('hop', 0, 2)] }, 0));
  // 3: both.
  LEVELS.push(finish({ n: 6, swaps: 1, toll: 1,
    planks: [plank('wood', 2), plank('wood', 1), plank('wood', 3), plank('wood', 1), plank('wood', 2), plank('wood', 3)],
    cross: [crossing('walk', 0, 0), crossing('hop', 1, 1), crossing('walk', 0, 2), crossing('hop', 0, 3)] }, 1));
  var COUNT = 24;
  for (var L = 4; L <= COUNT; L++) LEVELS.push(gen(1000 + L, (L - 4) / (COUNT - 4)));

  function daily(seed) { return gen(seed, 0.55); }

  var api = { TYPES: TYPES, GAITS: GAITS, LEVELS: LEVELS, rng: rng, steps: steps, crossing: crossing, plank: plank,
    clone: clone, start: start, canFix: canFix, fix: fix, canSwap: canSwap, swap: swap, next: next, danger: danger,
    go: go, hpSum: hpSum, starsFor: starsFor, score: score, botPause: botPause, botRun: botRun, gen: gen, daily: daily };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EC = api;
})(this);
