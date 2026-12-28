/* Sleepwalk Inn: the rules, without any page. Guests walk in their sleep, straight on, through a hotel seen from
 * the side. Props put in their way lead each of them to the bed with their own colour, without waking them.
 *
 * A level: { w, h, rows, walls, lifts, beds, guests, props }
 *   rows    from the top floor down, one letter per room: '#' floor, '.' hole in the floor, 's' squeaky board, 'r' revolving door
 *   walls   ['x,y', ...] a wall on the right side of that room      lifts  [[x, y1, y2], ...]
 *   beds    [[x, y], ...] one per guest, in the same order          guests [[x, y, dir, delay], ...]     y = 0 is the ground floor
 *   props   'LLM': L ladder, M mattress, P ironing board, T folding screen, U umbrella, R rug
 * Time is counted in steps: one room takes one step. */
(function (root) {
  'use strict';
  var NIGHT = 130, SHORT = 60, TURN = 0.45, CLIMB = 1.5, WAKE = 2;
  var KINDS = 'LMPTUR';

  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function at(L, x, y) { return x < 0 || y < 0 || x >= L.w || y >= L.h ? '' : L.rows[L.h - 1 - y][x]; }
  function bedAt(L, x, y) { for (var i = 0; i < L.beds.length; i++) if (L.beds[i][0] === x && L.beds[i][1] === y) return i; return -1; }
  function liftAt(L, x, y) { for (var i = 0; i < L.lifts.length; i++) { var l = L.lifts[i]; if (l[0] === x && (l[1] === y || l[2] === y)) return i; } return -1; }
  function wall(L, x, y, dir) { var a = dir > 0 ? x : x - 1; return a < 0 || a >= L.w - 1 || L.walls.indexOf(a + ',' + y) >= 0; }
  // May this prop stand here? props: what stands in the hotel already.
  function legal(L, props, kind, x, y) {
    var c = at(L, x, y); if (!c || props[x + ',' + y] || bedAt(L, x, y) >= 0 || liftAt(L, x, y) >= 0) return false;
    if (kind === 'P') return c === '.';
    if (kind === 'R') return c === 's';
    if (c !== '#') return false;
    return kind !== 'L' || y + 1 < L.h;
  }

  // One night. props: { 'x,y': kind }, may change while the guests walk.
  function night(L, props) {
    return {
      L: L, props: props, t: 0, ev: [], taken: {}, doors: {}, seen: {}, over: false,
      guests: L.guests.map(function (g, i) { return { i: i, x: g[0], y: g[1], fx: g[0], fy: g[1], dir: g[2], st: 'wait', t0: 0, t1: 1 + g[3], stir: 0, umb: false, float: false, top: false }; })
    };
  }
  function tell(n, e, g, more) { n.ev.push({ e: e, i: g.i, x: g.x, y: g.y, n: more || 0 }); }
  function act(n, g, st, secs, x, y) { g.st = st; g.t0 = g.t1; g.t1 += secs; g.fx = g.x; g.fy = g.y; g.x = x; g.y = y; }
  function stir(n, g, much, why) { g.stir += much; g.why = why; tell(n, g.stir >= WAKE ? 'woke' : 'stir', g, much); if (g.stir >= WAKE) { g.st = 'gone'; g.t0 = g.t1; g.t1 = Infinity; g.fx = g.x; g.fy = g.y; } return g.stir >= WAKE; }
  function held(n, x, y) { var c = at(n.L, x, y); return c !== '.' || n.props[x + ',' + y] === 'P'; }

  // The guest has just come to the room x, y: what happens there, and where to next?
  function arrive(n, g) {
    var L = n.L, k = g.x + ',' + g.y, p, was = g.st, top = was === 'climb' || was === 'lift';
    if (was === 'turn') return go(n, g);
    n.seen[k] = 1;
    if (was === 'fall') {
      var far = g.fy - g.y, bed = bedAt(L, g.x, g.y) >= 0;
      if (n.props[k] === 'M' || bed) tell(n, 'soft', g, far); else { tell(n, 'bump', g, far); if (stir(n, g, far > 1 ? 2 : 1, 'fall')) return; }
    }
    if (bedAt(L, g.x, g.y) === g.i) { g.st = 'sleep'; g.t0 = g.t1; g.t1 = Infinity; g.fx = g.x; g.fy = g.y; g.umb = false; tell(n, 'sleep', g); return; }
    if (!held(n, g.x, g.y)) {
      if (top) return go(n, g);                                    // steps off the ladder
      if (g.umb) { if (!g.float) tell(n, 'float', g); g.float = true; return go(n, g); }
      var y = g.y - 1; while (!held(n, g.x, y)) { n.seen[g.x + ',' + y] = 1; y--; }
      tell(n, 'fall', g, g.y - y); return act(n, g, 'fall', 0.35 + 0.3 * (g.y - y), g.x, y);
    }
    if (g.float) { g.float = g.umb = false; tell(n, 'closed', g); }
    var c = at(L, g.x, g.y); p = n.props[k];
    if (c === 's' && p !== 'R') { tell(n, 'squeak', g); if (stir(n, g, 1, 'squeak')) return; }
    if (c === 'r') { n.doors[k] = (n.doors[k] || 0) + 1; tell(n, 'door', g, n.doors[k]); if (n.doors[k] % 2 === 0) g.dir = -g.dir; }
    if (p === 'T') { g.dir = -g.dir; tell(n, 'screen', g); }
    if (p === 'U' && !n.taken[k] && !g.umb) { n.taken[k] = g.i + 1; g.umb = true; tell(n, 'umbrella', g); }
    if (p === 'L') { tell(n, 'climb', g); return act(n, g, 'climb', CLIMB, g.x, g.y + 1); }
    var l = liftAt(L, g.x, g.y);
    if (l >= 0 && was !== 'lift') { var to = L.lifts[l][1] === g.y ? L.lifts[l][2] : L.lifts[l][1]; tell(n, 'lift', g); return act(n, g, 'lift', 0.9 + 0.5 * Math.abs(to - g.y), g.x, to); }
    go(n, g);
  }
  function go(n, g) {
    if (wall(n.L, g.x, g.y, g.dir)) { g.dir = -g.dir; if (g.st !== 'turn') tell(n, 'turn', g); return act(n, g, 'turn', TURN, g.x, g.y); }
    act(n, g, 'walk', 1, g.x + g.dir, g.y);
  }
  // Lets time pass up to the moment `to` (in steps).
  function advance(n, to) {
    while (!n.over) {
      var best = null; n.guests.forEach(function (g) { if (g.t1 < Infinity && (!best || g.t1 < best.t1 - 1e-9)) best = g; });
      if (!best) { n.over = true; break; }
      if (Math.min(best.t1, to) >= NIGHT) { n.guests.forEach(function (g) { if (g.st !== 'sleep' && g.st !== 'gone') { n.t = NIGHT; g.x = Math.round(where(g, NIGHT).x); g.st = 'gone'; g.t0 = NIGHT; g.t1 = Infinity; g.fx = g.x; g.fy = g.y; g.stir = WAKE; g.why = 'morning'; tell(n, 'woke', g, 0); } }); n.over = true; break; }
      if (best.t1 > to) break;
      n.t = best.t1; arrive(n, best);
    }
    n.t = Math.min(to, NIGHT); return n;
  }
  function where(g, t) { var k = g.t1 === Infinity || g.t1 <= g.t0 ? 1 : Math.max(0, Math.min(1, (t - g.t0) / (g.t1 - g.t0))); return { k: k, x: g.fx + (g.x - g.fx) * k, y: g.fy + (g.y - g.fy) * k }; }
  function result(n) {
    var home = 0, stirred = 0; n.guests.forEach(function (g) { if (g.st === 'sleep') { home++; if (g.stir) stirred++; } });
    var all = n.guests.length, stars = home === all ? stirred ? 2 : 3 : home && home >= Math.ceil(all / 2) ? 1 : 0;
    return { home: home, all: all, stirred: stirred, stars: stars };
  }
  // A whole night at once, up to SHORT: an answer has to work well before the morning.
  function play(L, props) { return advance(night(L, props), SHORT); }
  function points(n, secs) { var r = result(n); return (r.home * 300 + (r.home - r.stirred) * 200) + (r.stars === 3 ? Math.max(0, 600 - Math.round(secs) * 2) : 0); }

  // Every way to get three stars with at most the level's props. Only rooms that somebody comes to matter,
  // so props are tried there and nowhere else. Stops after `limit` tries.
  function solve(L, limit) {
    var tried = {}, found = [], count = 0, least = 99, all = L.props.split('').sort().join('');
    (function look(props, left, used) {
      var key = Object.keys(props).sort().map(function (k) { return k + props[k]; }).join(' '); if (tried[key] || count > limit) return; tried[key] = 1; count++;
      var n = play(L, props), r = result(n);
      if (r.stars === 3) { found.push(props); least = Math.min(least, used); return; }
      if (!left) return;
      var cells = Object.keys(n.seen), kinds = left.split('').filter(function (k, i, a) { return a.indexOf(k) === i; });
      kinds.forEach(function (kind) {
        var rest = left.replace(kind, '');
        cells.forEach(function (c) { var q = c.split(','); if (!legal(L, props, kind, +q[0], +q[1])) return; var more = {}; for (var k in props) more[k] = props[k]; more[c] = kind; look(more, rest, used + 1); });
      });
    })({}, all, 0);
    return { found: found, tries: count, least: least, full: count <= limit };
  }

  // A hotel that can be solved: put props out first, see where the guests end up, and put their beds there.
  // o: { w, h, guests, props: 'letters to pick from', count, holes, walls, squeaks, doors, lifts, must: 'kinds that must be there', long }
  function make(o, rand) {
    function int(n) { return Math.floor(rand() * n); }
    for (var guard = 0; guard < 4000; guard++) {
      var L = { w: o.w, h: o.h, rows: [], walls: [], lifts: [], beds: [], guests: [], props: '' }, grid = [], x, y, i;
      for (y = 0; y < o.h; y++) { grid.push([]); for (x = 0; x < o.w; x++) grid[y].push(y > 0 && rand() < o.holes ? '.' : '#'); }
      function any(c) { for (var t = 0; t < 30; t++) { var a = int(o.w), b = int(o.h); if (grid[b][a] === c) return [a, b]; } return null; }
      for (i = 0; i < (o.squeaks || 0); i++) { x = any('#'); if (x) grid[x[1]][x[0]] = 's'; }
      for (i = 0; i < (o.doors || 0); i++) { x = any('#'); if (x) grid[x[1]][x[0]] = 'r'; }
      for (y = 0; y < o.h; y++) L.rows.unshift(grid[y].join(''));
      for (y = 0; y < o.h; y++) for (x = 0; x < o.w - 1; x++) if (rand() < o.walls) L.walls.push(x + ',' + y);
      for (i = 0; i < (o.lifts || 0); i++) { x = int(o.w); y = int(o.h - 1); var up = y + 1 + int(Math.min(2, o.h - y - 1)); if (at(L, x, y) === '#' && at(L, x, up) === '#' && liftAt(L, x, y) < 0 && liftAt(L, x, up) < 0) { var clear = true; for (var m = y + 1; m < up; m++) if (at(L, x, m) !== '#') clear = false; if (clear) L.lifts.push([x, y, up]); } }
      // one or two groups of guests, one behind the other
      var groups = o.guests > 2 && rand() < 0.6 ? 2 : 1, spots = [];
      while (spots.length < groups) { x = any('#'); if (!x) break; if (liftAt(L, x[0], x[1]) < 0 && !spots.some(function (s) { return s[0] === x[0] && s[1] === x[1]; })) spots.push([x[0], x[1], rand() < 0.5 ? 1 : -1]); else if (rand() < 0.05) break; }
      if (spots.length < groups) continue;
      for (i = 0; i < o.guests; i++) { var s = spots[i % groups]; L.guests.push([s[0], s[1], s[2], Math.floor(i / groups) * 2]); L.beds.push([-9, -9]); }
      var props = {}, letters = '', n = null, fail = false;
      for (i = 0; i < o.count && !fail; i++) {
        n = play(L, props); var cells = Object.keys(n.seen), kind = (o.must || '')[i] || o.props[int(o.props.length)], done = false;
        for (var t = 0; t < 25 && !done; t++) { var q = cells[int(cells.length)].split(','); x = +q[0]; y = +q[1]; if (legal(L, props, kind, x, y) && !spots.some(function (s) { return s[0] === x && s[1] === y; })) { props[x + ',' + y] = kind; letters += kind; done = true; } }
        fail = !done;
      }
      if (fail) continue;
      // where does each guest walk, calm, the longest?
      var ok = true;
      for (i = 0; i < o.guests && ok; i++) {
        var path = track(L, props, i); if (path.length < o.long) { ok = false; break; }
        var pick = path[Math.min(path.length - 1, o.long - 1 + int(Math.max(1, path.length - o.long)))];
        L.beds[i] = [pick[0], pick[1]];
      }
      if (!ok) continue;
      L.props = letters.split('').sort().join('');
      if (result(play(L, props)).stars !== 3) continue;
      // nothing may be there for show: without any one of the props it must fail
      ok = Object.keys(props).every(function (k) { var less = {}; for (var j in props) if (j !== k) less[j] = props[j]; return result(play(L, less)).stars < 3; });
      if (!ok) continue;
      L.answer = props; return L;
    }
    return null;
  }
  // New rooms a guest comes to while still sound asleep, where a bed could stand.
  function track(L, props, i) {
    var n = night(L, props), g = n.guests[i], out = [], had = {}, last = '', guard = 0;
    while (g.t1 < Infinity && n.t < 45 && guard++ < 900) {
      var next = Infinity; n.guests.forEach(function (q) { next = Math.min(next, q.t1); }); advance(n, next + 1e-6); if (g.stir || g.t1 === Infinity) break;
      var k = g.fx + ',' + g.fy; if (k === last || had[k]) continue; last = k; had[k] = 1;
      if (at(L, g.fx, g.fy) === '#' && !props[k] && liftAt(L, g.fx, g.fy) < 0 && bedAt(L, g.fx, g.fy) < 0 && !L.guests.some(function (s) { return s[0] === g.fx && s[1] === g.fy; })) out.push([g.fx, g.fy]);
    }
    return out;
  }

  var api = { NIGHT: NIGHT, KINDS: KINDS, rng: rng, at: at, bedAt: bedAt, liftAt: liftAt, wall: wall, legal: legal, held: held, night: night, advance: advance, where: where, result: result, play: play, points: points, solve: solve, make: make };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof self !== 'undefined' ? self : this);
