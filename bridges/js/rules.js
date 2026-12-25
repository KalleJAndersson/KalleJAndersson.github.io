/*
 * The Lamplighter of Königsberg: puzzle rules, solver and town economy.
 *
 * In 1736 Leonhard Euler answered a riddle from Königsberg: can you take a
 * walk that crosses each of the town's seven bridges exactly once? He showed
 * you can't, and why: count the bridges that touch each piece of land. A walk
 * that uses every bridge once can only start and end on land with an odd
 * count, so it needs zero or two such places. Königsberg had four.
 *
 * Here the lamplighter crosses bridges to light their lanterns. A walk lights
 * every bridge once. Later towns add:
 *   - circuits: end where you began (often at the inn)
 *   - fixed start / end land
 *   - building new bridges on marked sites, or closing bridges for repairs
 *   - ferries: optional crossings, at most once each
 *   - one-way bridges
 *   - impossible towns, where the right answer is to write to Euler that it
 *     can't be done
 *
 * No DOM code here, so the same rules run in the browser, in a desktop
 * wrapper (Electron / NW.js for Steam) and in Node for tests.
 */
(function (root) {
  'use strict';

  var SAVE_VERSION = 1;
  var OFFLINE_CAP_SECONDS = 12 * 60 * 60;
  var MAX_EDGES = 30; // the solver keeps used crossings in one 31-bit mask

  // ---------- graph ----------

  function nodeIndex(level) {
    var idx = {};
    level.nodes.forEach(function (n, i) { idx[n.id] = i; });
    return idx;
  }

  // choice: { built: [site index], closed: [edge index] }
  // Every crossing gets kind 'bridge' | 'oneway' | 'ferry' and a source:
  // { from: 'edge', i } or { from: 'site', i }. Required = not a ferry.
  function makeGraph(level, choice) {
    choice = choice || {};
    var closed = choice.closed || [], built = choice.built || [];
    var out = [];
    level.edges.forEach(function (e, i) {
      if (closed.indexOf(i) >= 0) return;
      out.push(crossing(e, 'edge', i));
    });
    built.forEach(function (si) {
      out.push(crossing(level.build.sites[si], 'site', si));
    });
    if (out.length > MAX_EDGES) throw new Error('too many crossings in ' + level.id);
    return { level: level, idx: nodeIndex(level), edges: out };
  }

  function crossing(e, from, i) {
    var kind = e[2] || 'bridge';
    return { a: e[0], b: e[1], kind: kind, required: kind !== 'ferry', from: from, i: i };
  }

  function requiredMask(g) {
    var m = 0;
    g.edges.forEach(function (e, i) { if (e.required) m |= (1 << i); });
    return m;
  }

  // Bridges touching each land (Euler's count). Ferries are not counted.
  function degrees(g) {
    var d = {};
    g.level.nodes.forEach(function (n) { d[n.id] = 0; });
    g.edges.forEach(function (e) {
      if (!e.required) return;
      d[e.a]++; d[e.b]++;
    });
    return d;
  }

  function oddLands(g) {
    var d = degrees(g);
    return g.level.nodes.filter(function (n) { return d[n.id] % 2 === 1; }).map(function (n) { return n.id; });
  }

  // Crossings you may take from land `at` given the used mask.
  function movesFrom(g, at, used) {
    var res = [];
    for (var i = 0; i < g.edges.length; i++) {
      if (used & (1 << i)) continue;
      var e = g.edges[i];
      if (e.a === at) res.push(i);
      else if (e.b === at && e.kind !== 'oneway') res.push(i);
    }
    return res;
  }

  function other(e, at) { return e.a === at ? e.b : e.a; }

  // ---------- solver ----------

  function starts(level) {
    return level.start ? [level.start] : level.nodes.map(function (n) { return n.id; });
  }

  function endOk(level, at, start) {
    if (level.end === 'start') return at === start;
    if (level.end) return at === level.end;
    return true;
  }

  // Euler's count on what is left, for every choice of ferries: quick to see that a walk
  // can't work. (A walk may still fail for other reasons, such as arrows.)
  function countsWork(g, start, at, used) {
    var bridges = [], ferries = [];
    g.edges.forEach(function (e, i) { if (!(used & (1 << i))) (e.required ? bridges : ferries).push(e); });
    var end = g.level.end === 'start' ? start : g.level.end;
    for (var pick = 0; pick < (1 << ferries.length); pick++) {
      var d = {}, odd = 0;
      bridges.concat(ferries.filter(function (e, i) { return pick & (1 << i); })).forEach(function (e) {
        d[e.a] = (d[e.a] || 0) + 1; d[e.b] = (d[e.b] || 0) + 1;
      });
      for (var k in d) if (d[k] % 2) odd++;
      if (!end) { if (odd === 0 || (odd === 2 && d[at] % 2)) return true; }
      else if (end === at ? odd === 0 : odd === 2 && d[at] % 2 && d[end] % 2) return true;
    }
    return false;
  }

  // Can every unlit bridge still be reached from here, arrows aside?
  function inReach(g, cur, mask, req) {
    var seen = {}, grew = true, i, e;
    seen[cur] = true;
    while (grew) {
      grew = false;
      for (i = 0; i < g.edges.length; i++) {
        if (mask & (1 << i)) continue;
        e = g.edges[i];
        if (!!seen[e.a] !== !!seen[e.b]) { seen[e.a] = seen[e.b] = true; grew = true; }
      }
    }
    for (i = 0; i < g.edges.length; i++) if ((req & ~mask) & (1 << i) && !seen[g.edges[i].a]) return false;
    return true;
  }

  // Depth-first search with a memo of dead positions. Returns the list of
  // crossing indexes (in g.edges) of one finishing walk from `at`, or null.
  function searchFrom(g, start, at, used, dead) {
    var req = requiredMask(g);
    if (!countsWork(g, start, at, used)) return null;
    function go(cur, mask) {
      if ((mask & req) === req && endOk(g.level, cur, start)) return [];
      var key = cur + '|' + mask;
      if (dead[key]) return null;
      if (!inReach(g, cur, mask, req)) { dead[key] = true; return null; }
      var ms = movesFrom(g, cur, mask);
      for (var k = 0; k < ms.length; k++) {
        var i = ms[k];
        var rest = go(other(g.edges[i], cur), mask | (1 << i));
        if (rest) { rest.unshift(i); return rest; }
      }
      dead[key] = true;
      return null;
    }
    return go(at, used);
  }

  function solve(g) {
    var list = starts(g.level);
    for (var s = 0; s < list.length; s++) {
      var path = searchFrom(g, list[s], list[s], 0, {});
      if (path) return { start: list[s], edges: path };
    }
    return null;
  }

  function combos(n, k) {
    var res = [];
    (function rec(from, pick) {
      if (pick.length === k) { res.push(pick.slice()); return; }
      for (var i = from; i < n; i++) { pick.push(i); rec(i + 1, pick); pick.pop(); }
    })(0, []);
    return res;
  }

  // Every build / close choice that leads to a finishing walk.
  function workingChoices(level) {
    var res = [];
    if (level.build) {
      combos(level.build.sites.length, level.build.count).forEach(function (c) {
        if (solve(makeGraph(level, { built: c }))) res.push({ built: c, closed: [] });
      });
    } else if (level.close) {
      combos(level.edges.length, level.close.count).forEach(function (c) {
        if (solve(makeGraph(level, { closed: c }))) res.push({ built: [], closed: c });
      });
    } else if (solve(makeGraph(level))) res.push({ built: [], closed: [] });
    return res;
  }

  function isPossible(level) { return workingChoices(level).length > 0; }

  function needsSetup(level) { return !!(level.build || level.close); }

  function setupCount(level) {
    return level.build ? level.build.count : level.close ? level.close.count : 0;
  }

  // ---------- a walk in progress ----------

  function newWalk(level, choice) {
    var g = makeGraph(level, choice);
    return { g: g, start: null, at: null, used: 0, path: [], lands: [], done: false };
  }

  function canStartAt(walk, nodeId) {
    if (walk.start !== null) return false;
    var lvl = walk.g.level;
    return !lvl.start || lvl.start === nodeId;
  }

  function startAt(walk, nodeId) {
    if (!canStartAt(walk, nodeId)) return false;
    walk.start = nodeId; walk.at = nodeId; walk.lands = [nodeId];
    checkDone(walk);
    return true;
  }

  function moves(walk) {
    if (walk.at === null || walk.done) return [];
    return movesFrom(walk.g, walk.at, walk.used);
  }

  function cross(walk, i) {
    if (moves(walk).indexOf(i) < 0) return false;
    walk.used |= (1 << i);
    walk.path.push(i);
    walk.at = other(walk.g.edges[i], walk.at);
    walk.lands.push(walk.at);
    checkDone(walk);
    return true;
  }

  function undo(walk) {
    if (walk.path.length === 0) {
      if (walk.start === null) return false;
      walk.start = null; walk.at = null; walk.lands = []; walk.done = false;
      return true;
    }
    var i = walk.path.pop();
    walk.used &= ~(1 << i);
    walk.lands.pop();
    walk.at = walk.lands[walk.lands.length - 1];
    walk.done = false;
    return true;
  }

  function lit(walk) {
    var n = 0, req = requiredMask(walk.g);
    for (var i = 0; i < walk.g.edges.length; i++) if ((walk.used & req) & (1 << i)) n++;
    return n;
  }

  function requiredCount(walk) {
    return walk.g.edges.filter(function (e) { return e.required; }).length;
  }

  function checkDone(walk) {
    var req = requiredMask(walk.g);
    walk.done = walk.at !== null && (walk.used & req) === req && endOk(walk.g.level, walk.at, walk.start);
  }

  // Stuck = nothing left to cross but not finished.
  function stuck(walk) {
    return walk.at !== null && !walk.done && moves(walk).length === 0;
  }

  // Next helpful step: { start } before starting, { cross: i } while
  // walking, or { undo: n } if the walk can no longer finish (undo n steps).
  function hint(walk) {
    var g = walk.g;
    if (walk.start === null) {
      var s = solve(g);
      return s ? { start: s.start } : null;
    }
    var dead = {};
    var path = searchFrom(g, walk.start, walk.at, walk.used, dead);
    if (path) return path.length ? { cross: path[0] } : null;
    // walk back until the walk can finish again
    var copy = { g: g, start: walk.start, at: walk.at, used: walk.used, path: walk.path.slice(), lands: walk.lands.slice(), done: false };
    var n = 0;
    while (copy.path.length) {
      undo(copy); n++;
      if (searchFrom(g, copy.start, copy.at, copy.used, dead)) return { undo: n };
    }
    return { undo: n + 1 };
  }

  // ---------- stars ----------

  // One for finishing, one for no hint, one for a clean walk (no undo,
  // no restart, no wrong letter to Euler).
  function starsFor(run) {
    return 1 + (run.hints ? 0 : 1) + (run.undos || run.restarts || run.wrongClaims ? 0 : 1);
  }

  // ---------- random towns (daily walk and evening strolls) ----------

  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // Slots on a portrait map: two banks and a 2 x 3 grid of islands.
  var SLOTS = [
    { id: 'n', kind: 'bank', side: 'top' },
    { id: 's', kind: 'bank', side: 'bottom' },
    { id: 'a', x: 28, y: 42 }, { id: 'b', x: 72, y: 42 },
    { id: 'c', x: 28, y: 72 }, { id: 'd', x: 72, y: 72 },
    { id: 'e', x: 28, y: 102 }, { id: 'f', x: 72, y: 102 }
  ];
  // Pairs that can be joined without crossing another bridge.
  var PAIRS = [['n', 'a'], ['n', 'b'], ['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd'], ['a', 'd'],
    ['c', 'e'], ['d', 'f'], ['e', 'f'], ['d', 'e'], ['e', 's'], ['f', 's']];
  var NAMES = ['Lindengarten', 'Fischmarkt', 'Holzwiese', 'Kantor Isle', 'Sackheim', 'Rossgarten',
    'Haberberg', 'Lomse', 'Tragheim', 'Steindamm', 'Kneiphof', 'Löbenicht', 'Laak', 'Vorstadt'];
  var STROLL_TITLES = ['A Quiet Evening', 'Snow on the Railings', 'The Baker\'s Shortcut', 'After Vespers',
    'Chestnut Sellers', 'The Late Ferry', 'Frost on the Pregel', 'Candles in the Windows',
    'A Walk with the Cat', 'The Night Watchman\'s Round', 'Mulled Wine Lane', 'First Snow'];

  function connected(nodes, edges) {
    if (!nodes.length) return false;
    var seen = {}, stack = [nodes[0]];
    seen[nodes[0]] = true;
    while (stack.length) {
      var at = stack.pop();
      edges.forEach(function (e) {
        var o = e[0] === at ? e[1] : e[1] === at ? e[0] : null;
        if (o && !seen[o]) { seen[o] = true; stack.push(o); }
      });
    }
    return nodes.every(function (n) { return seen[n]; });
  }

  function generate(seed, opts) {
    opts = opts || {};
    var r = rng(seed);
    for (var tries = 0; tries < 400; tries++) {
      var present = { n: r() < 0.7, s: r() < 0.7 };
      ['a', 'b', 'c', 'd', 'e', 'f'].forEach(function (k) { present[k] = true; });
      var drop = Math.floor(r() * 3); // drop up to two islands
      for (var dI = 0; dI < drop; dI++) present['abcdef'[Math.floor(r() * 6)]] = false;
      var ids = SLOTS.filter(function (s) { return present[s.id]; }).map(function (s) { return s.id; });
      var edges = [];
      PAIRS.forEach(function (p) {
        if (!present[p[0]] || !present[p[1]]) return;
        var x = r();
        var mult = x < 0.38 ? 0 : x < 0.85 ? 1 : 2;
        for (var m = 0; m < mult; m++) edges.push([p[0], p[1]]);
      });
      if (!connected(ids, edges)) continue;
      // fix parity: join pairs of odd lands that are neighbours
      var deg = function () {
        var d = {}; ids.forEach(function (i) { d[i] = 0; });
        edges.forEach(function (e) { d[e[0]]++; d[e[1]]++; });
        return d;
      };
      var guard = 0;
      while (guard++ < 20) {
        var d = deg();
        var odd = ids.filter(function (i) { return d[i] % 2; });
        if (odd.length <= 2) break;
        var cand = PAIRS.filter(function (p) { return odd.indexOf(p[0]) >= 0 && odd.indexOf(p[1]) >= 0; });
        if (!cand.length) break;
        var p = cand[Math.floor(r() * cand.length)];
        var have = edges.filter(function (e) { return e[0] === p[0] && e[1] === p[1]; }).length;
        if (have >= 2) {
          for (var q = 0; q < edges.length; q++) if (edges[q][0] === p[0] && edges[q][1] === p[1]) { edges.splice(q, 1); break; }
        } else edges.push([p[0], p[1]]);
      }
      d = deg();
      odd = ids.filter(function (i) { return d[i] % 2; });
      if (odd.length === 2 && r() < 0.45) {
        // now and then pair the last two odd lands too: a walk home again
        var last = PAIRS.filter(function (p) { return (p[0] === odd[0] && p[1] === odd[1]) || (p[0] === odd[1] && p[1] === odd[0]); })[0];
        if (last && edges.filter(function (e) { return e[0] === last[0] && e[1] === last[1]; }).length < 2) {
          edges.push([last[0], last[1]]);
          d = deg();
          odd = [];
        }
      }
      if (odd.length > 2 || !connected(ids, edges)) continue;
      if (ids.some(function (i) { return d[i] === 0; })) continue;
      var min = opts.min || 7, max = opts.max || 14;
      if (edges.length < min || edges.length > max) continue;
      var level = buildRandomLevel(r, ids, edges, odd, seed);
      if (solve(makeGraph(level))) return level;
    }
    // Fallback that is always fine: the market square.
    return {
      id: 'stroll-' + seed, name: 'A Quiet Evening', random: true,
      nodes: [{ id: 'n', kind: 'bank', side: 'top', name: 'North Bank' }, { id: 'a', x: 30, y: 70, name: 'Fischmarkt' },
        { id: 'b', x: 70, y: 70, name: 'Kantor Isle' }, { id: 's', kind: 'bank', side: 'bottom', name: 'South Bank' }],
      edges: [['n', 'a'], ['n', 'b'], ['a', 'b'], ['a', 'b'], ['a', 's'], ['b', 's']]
    };
  }

  function buildRandomLevel(r, ids, edges, odd, seed) {
    var names = NAMES.slice();
    var nodes = SLOTS.filter(function (s) { return ids.indexOf(s.id) >= 0; }).map(function (s) {
      var n = { id: s.id };
      if (s.kind === 'bank') { n.kind = 'bank'; n.side = s.side; n.name = s.side === 'top' ? 'North Bank' : 'South Bank'; }
      else {
        n.x = s.x + Math.round((r() - 0.5) * 8);
        n.y = s.y + Math.round((r() - 0.5) * 6);
        n.r = 10 + Math.round(r() * 2);
        n.name = names.splice(Math.floor(r() * names.length), 1)[0];
      }
      return n;
    });
    var level = {
      id: 'stroll-' + seed, random: true,
      name: STROLL_TITLES[Math.floor(r() * STROLL_TITLES.length)],
      nodes: nodes, edges: edges.map(function (e) { return [e[0], e[1]]; })
    };
    var islands = nodes.filter(function (n) { return n.kind !== 'bank'; });
    if (odd.length === 0 && islands.length) {
      // every count even: come home again, sometimes to a fixed inn
      level.end = 'start';
      if (r() < 0.6) {
        var inn = islands[Math.floor(r() * islands.length)];
        inn.inn = true; inn.name = 'The Inn';
        level.start = inn.id;
      }
    } else if (odd.length === 2 && r() < 0.35) {
      level.start = odd[Math.floor(r() * 2)];
    }
    // now and then a one-way bridge that still leaves a walk
    if (r() < 0.35) {
      var order = level.edges.map(function (e, i) { return i; }).sort(function () { return r() - 0.5; });
      for (var k = 0; k < order.length; k++) {
        var e = level.edges[order[k]];
        if (e[2]) continue;
        var flip = r() < 0.5;
        level.edges[order[k]] = flip ? [e[1], e[0], 'oneway'] : [e[0], e[1], 'oneway'];
        if (solve(makeGraph(level))) break;
        level.edges[order[k]] = e;
      }
    }
    return level;
  }

  function dateKey(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function dailyLevel(key) {
    var lvl = generate(hashString('daily:' + key), { min: 9, max: 15 });
    lvl.id = 'daily-' + key;
    lvl.daily = true;
    return lvl;
  }

  function strollLevel(n) {
    return generate(hashString('stroll:' + n), { min: 7, max: 13 });
  }

  function daysBetween(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }

  // ---------- the town (economy) ----------

  var STAR_RATE = 0.5;   // thaler a minute per lantern (star)
  var STROLL_RATE = 0.2; // per evening stroll walked (capped)
  var STROLL_RATE_CAP = 60;

  function newState(now) {
    return {
      v: SAVE_VERSION,
      stars: {},        // level id -> best stars
      thaler: 0,
      earned: 0,
      decor: {},        // decor id -> true
      lettersRead: {},
      strolls: 0,       // evening strolls finished
      daily: { last: null, streak: 0, best: 0 },
      lastTick: now === undefined ? Date.now() : now,
      seenIntro: false,
      catPets: 0,
      catNext: 0
    };
  }

  function totalStars(s) {
    var n = 0;
    for (var k in s.stars) if (Object.prototype.hasOwnProperty.call(s.stars, k)) n += s.stars[k];
    return n;
  }

  function solvedCount(s) {
    var n = 0;
    for (var k in s.stars) if (s.stars[k] > 0) n++;
    return n;
  }

  function decorMult(s, data) {
    var m = 1;
    data.DECOR.forEach(function (d) { if (s.decor[d.id] && d.mult) m *= d.mult; });
    return m;
  }

  // Thaler a minute from strollers who enjoy the lit town.
  function ratePerMinute(s, data) {
    var base = totalStars(s) * STAR_RATE + Math.min(STROLL_RATE_CAP, s.strolls * STROLL_RATE);
    data.DECOR.forEach(function (d) { if (s.decor[d.id] && d.rate) base += d.rate; });
    var streak = Math.min(s.daily.streak || 0, 10);
    return base * decorMult(s, data) * (1 + 0.05 * streak);
  }

  function advance(s, data, seconds) {
    if (seconds <= 0) return 0;
    var g = ratePerMinute(s, data) * seconds / 60;
    s.thaler += g; s.earned += g;
    return g;
  }

  function catchUp(s, data, now) {
    if (now === undefined) now = Date.now();
    var elapsed = Math.max(0, (now - s.lastTick) / 1000);
    var applied = Math.min(elapsed, OFFLINE_CAP_SECONDS);
    var gained = advance(s, data, applied);
    s.lastTick = now;
    return { seconds: applied, thaler: gained };
  }

  function levelById(data, id) {
    for (var i = 0; i < data.LEVELS.length; i++) if (data.LEVELS[i].id === id) return data.LEVELS[i];
    return null;
  }

  function districtLevels(data, dId) {
    return data.LEVELS.filter(function (l) { return l.district === dId; });
  }

  function districtDone(s, data, dId) {
    return districtLevels(data, dId).every(function (l) { return (s.stars[l.id] || 0) > 0; });
  }

  function districtUnlocked(s, data, dIndex) {
    if (dIndex === 0) return true;
    var d = data.DISTRICTS[dIndex], prev = data.DISTRICTS[dIndex - 1];
    return districtDone(s, data, prev.id) && totalStars(s) >= d.lanterns;
  }

  function levelUnlocked(s, data, level) {
    var di = -1;
    data.DISTRICTS.forEach(function (d, i) { if (d.id === level.district) di = i; });
    if (!districtUnlocked(s, data, di)) return false;
    var list = districtLevels(data, level.district);
    var i = list.indexOf(level);
    return i === 0 || (s.stars[list[i - 1].id] || 0) > 0;
  }

  // The letter to Euler (claim it can't be done) is learnt in Königsberg.
  function claimUnlocked(s, data) {
    return data.LEVELS.some(function (l) { return l.teachesClaim && (s.stars[l.id] || 0) > 0; }) || false;
  }
  function countToolUnlocked(s, data) { return claimUnlocked(s, data); }

  function dailyUnlocked(s, data) { return districtDone(s, data, data.DISTRICTS[0].id); }

  // Reward for finishing a level; only the stars above your best pay again.
  function finishLevel(s, data, level, stars) {
    var before = s.stars[level.id] || 0;
    var reward = 0;
    if (before === 0) reward += level.reward || 15;
    if (stars > before) {
      reward += (stars - before) * 10;
      s.stars[level.id] = stars;
    }
    s.thaler += reward; s.earned += reward;
    return { reward: reward, newStars: Math.max(0, stars - before), first: before === 0 };
  }

  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  function finishDaily(s, key) {
    if (s.daily.last === key) return { reward: 0, streak: s.daily.streak, already: true };
    var gap = s.daily.last ? daysBetween(s.daily.last, key) : 99;
    var grace = graceOk(s.daily.last, s.daily.graceAt, key);
    if (grace) s.daily.graceAt = key;
    s.daily.streak = gap === 1 || grace ? s.daily.streak + 1 : 1;
    s.daily.best = Math.max(s.daily.best || 0, s.daily.streak);
    s.daily.last = key;
    var reward = 60 + 15 * Math.min(s.daily.streak, 10);
    s.thaler += reward; s.earned += reward;
    return { reward: reward, streak: s.daily.streak, already: false };
  }

  function streakAlive(s, key) {
    if (!s.daily.last) return false;
    var gap = daysBetween(s.daily.last, key);
    return gap === 0 || gap === 1 || graceOk(s.daily.last, s.daily.graceAt, key);
  }

  function finishStroll(s) {
    s.strolls++;
    var reward = 12 + Math.min(30, s.strolls);
    s.thaler += reward; s.earned += reward;
    return { reward: reward };
  }

  function decorCost(d) { return d.cost; }

  function canBuy(s, data, id) {
    var d = data.DECOR.filter(function (x) { return x.id === id; })[0];
    if (!d || s.decor[id]) return false;
    if (d.needs && totalStars(s) < d.needs) return false;
    return s.thaler >= d.cost;
  }

  function buy(s, data, id) {
    if (!canBuy(s, data, id)) return false;
    var d = data.DECOR.filter(function (x) { return x.id === id; })[0];
    s.thaler -= d.cost;
    s.decor[id] = true;
    return true;
  }

  // The town cat naps on a bridge now and then. Pet it for a gift.
  function catGift(s, data) {
    return Math.max(8, Math.round(ratePerMinute(s, data) * 3));
  }
  function petCat(s, data, now) {
    var g = catGift(s, data);
    s.thaler += g; s.earned += g; s.catPets++;
    s.catNext = (now || Date.now()) + 1000 * (240 + Math.floor(Math.random() * 240));
    return g;
  }
  function catHere(s, now) { return (now || Date.now()) >= (s.catNext || 0); }

  // Letters from Euler unlock as you finish levels.
  function lettersAvailable(s, data) {
    var n = solvedCount(s);
    return data.LETTERS.filter(function (l) {
      if (l.afterLevel) return (s.stars[l.afterLevel] || 0) > 0;
      return n >= (l.solved || 0);
    });
  }

  function serialize(s) { return JSON.stringify(s); }

  function deserialize(text, now) {
    var fresh = newState(now);
    if (!text) return fresh;
    try {
      var o = JSON.parse(text);
      if (!o || o.v !== SAVE_VERSION) return fresh;
      for (var k in fresh) if (!(k in o)) o[k] = fresh[k];
      if (!o.daily) o.daily = fresh.daily;
      return o;
    } catch (e) { return fresh; }
  }

  var api = {
    SAVE_VERSION: SAVE_VERSION,
    OFFLINE_CAP_SECONDS: OFFLINE_CAP_SECONDS,
    MAX_EDGES: MAX_EDGES,
    makeGraph: makeGraph,
    degrees: degrees,
    oddLands: oddLands,
    solve: solve,
    workingChoices: workingChoices,
    isPossible: isPossible,
    needsSetup: needsSetup,
    setupCount: setupCount,
    newWalk: newWalk,
    canStartAt: canStartAt,
    startAt: startAt,
    moves: moves,
    cross: cross,
    undo: undo,
    lit: lit,
    requiredCount: requiredCount,
    stuck: stuck,
    hint: hint,
    other: other,
    starsFor: starsFor,
    generate: generate,
    dailyLevel: dailyLevel,
    strollLevel: strollLevel,
    dateKey: dateKey,
    daysBetween: daysBetween, graceOk: graceOk,
    newState: newState,
    totalStars: totalStars,
    solvedCount: solvedCount,
    ratePerMinute: ratePerMinute,
    advance: advance,
    catchUp: catchUp,
    levelById: levelById,
    districtLevels: districtLevels,
    districtDone: districtDone,
    districtUnlocked: districtUnlocked,
    levelUnlocked: levelUnlocked,
    claimUnlocked: claimUnlocked,
    countToolUnlocked: countToolUnlocked,
    dailyUnlocked: dailyUnlocked,
    finishLevel: finishLevel,
    finishDaily: finishDaily,
    streakAlive: streakAlive,
    finishStroll: finishStroll,
    decorCost: decorCost,
    canBuy: canBuy,
    buy: buy,
    catGift: catGift,
    petCat: petCat,
    catHere: catHere,
    lettersAvailable: lettersAvailable,
    serialize: serialize,
    deserialize: deserialize
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BridgesRules = api;
})(this);
