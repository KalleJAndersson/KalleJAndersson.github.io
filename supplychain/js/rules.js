/* Cargo Knots: rules, simulation and solver. No DOM, so Node can run tests and tools.
 *
 * The world is a graph of ports, junctions and inland depots joined by lanes.
 * Every lane has a travel time in days and a capacity: how many ships (or trains) may
 * ENTER it per day, both directions shared. Canals and straits are the knots: low capacity.
 * Events (a ship wedged in a canal, a storm, low water) block a lane or lower its capacity
 * for a span of days. Most are in the forecast from day 0; "breaking news" events are hidden
 * until their reveal day, when the voyage pauses so the player can reroute.
 *
 * Each day: ships in transit advance (ships inside a blocked canal are held), arrivals happen,
 * then waiting ships try to leave, oldest-waiting first, as long as their next lane is open and
 * has capacity left today. A ship can arrive and leave a node on the same day.
 */
(function (root) {
  'use strict';

  var KINDS = {
    sea:    { cap: 9, perDay: 10, toll: 0,  label: 'Open sea' },
    strait: { cap: 2, perDay: 10, toll: 0,  label: 'Strait' },
    canal:  { cap: 1, perDay: 10, toll: 25, label: 'Canal' },
    rail:   { cap: 1, perDay: 14, toll: 0,  label: 'Rail' }
  };
  var WAIT_COST = 3;    // per ship per day spent waiting or held
  var LATE_COST = 60;   // per ship per day late
  var MAX_DAY = 90;

  function key(a, b) { return a < b ? a + '|' + b : b + '|' + a; }

  // turn a level definition into a ready-to-use graph
  function build(def) {
    var L = { id: def.id, name: def.name, brief: def.brief, tip: def.tip, nodes: {}, nodeList: [], edges: [], edgeIndex: {}, adj: {},
      ships: [], events: [], par: def.par, land: def.land || [] };
    def.nodes.forEach(function (n) {
      var node = { id: n[0], name: n[1], x: n[2], y: n[3], type: n[4] || 'junction' };
      L.nodes[node.id] = node; L.nodeList.push(node); L.adj[node.id] = [];
    });
    def.edges.forEach(function (e, i) {
      var k = KINDS[e[3] || 'sea'], o = e[4] || {};
      if (!L.nodes[e[0]] || !L.nodes[e[1]]) throw new Error(def.id + ': bad edge ' + e[0] + '-' + e[1]);
      var edge = { i: i, a: e[0], b: e[1], days: e[2], kind: e[3] || 'sea', cap: o.cap != null ? o.cap : k.cap,
        toll: o.toll != null ? o.toll : k.toll, name: o.name || '' };
      edge.cost = edge.days * k.perDay + edge.toll;
      L.edges.push(edge); L.edgeIndex[key(edge.a, edge.b)] = i;
      L.adj[edge.a].push(edge.b); L.adj[edge.b].push(edge.a);
    });
    def.ships.forEach(function (s, i) {
      L.ships.push({ i: i, cargo: s[0], from: s[1], to: s[2], deadline: s[3], start: s[4] || 0 });
    });
    (def.events || []).forEach(function (ev) {
      var e = edgeOf(L, ev.at[0], ev.at[1]);
      if (e < 0) throw new Error(def.id + ': event on missing lane ' + ev.at);
      L.events.push({ edge: e, type: ev.type, cap: ev.cap, from: ev.from, to: ev.to, reveal: ev.reveal || 0, title: ev.title || '', text: ev.text || '' });
    });
    return L;
  }

  function edgeOf(L, a, b) { var i = L.edgeIndex[key(a, b)]; return i == null ? -1 : i; }

  // events the player knows about on a given day (forecast + news already broken)
  function visibleEvents(L, day) { return L.events.filter(function (ev) { return ev.reveal <= day; }); }
  function revealDays(L) {
    var d = [];
    L.events.forEach(function (ev) { if (ev.reveal > 0 && d.indexOf(ev.reveal) < 0) d.push(ev.reveal); });
    return d.sort(function (a, b) { return a - b; });
  }

  function laneState(L, e, day, events) {
    var st = { blocked: false, cap: L.edges[e].cap };
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (ev.edge !== e || day < ev.from || day > ev.to) continue;
      if (ev.type === 'block') st.blocked = true;
      else if (ev.type === 'cap') st.cap = Math.min(st.cap, ev.cap);
    }
    if (st.cap <= 0) st.blocked = true;
    return st;
  }

  function checkRoute(L, ship, route) {
    if (!route || route.length < 2) return 'Route is empty';
    if (route[0] !== ship.from) return 'Route must start at ' + L.nodes[ship.from].name;
    for (var i = 1; i < route.length; i++) if (edgeOf(L, route[i - 1], route[i]) < 0) return 'Broken route';
    if (route[route.length - 1] !== ship.to) return 'Route must end at ' + L.nodes[ship.to].name;
    return null;
  }

  function newState(L, routes) {
    return { day: 0, ships: L.ships.map(function (s, i) {
      return { i: i, route: routes[i].slice(), idx: 0, at: s.from, mode: 'wait', edge: -1, departDay: 0, arriveDay: 0,
        readySince: s.start, waited: 0, held: 0, cost: 0, delivered: -1 };
    }), log: [] };
  }

  function cloneState(st) {
    return { day: st.day, log: st.log.slice(), ships: st.ships.map(function (s) {
      var c = {}; for (var k in s) c[k] = s[k]; c.route = s.route.slice(); return c;
    }) };
  }

  // advance one day using the given event list (all events for the real voyage, visible ones for a forecast)
  function step(L, st, events) {
    var t = st.day, ships = st.ships, used = {}, i, s;
    for (i = 0; i < ships.length; i++) {
      s = ships[i];
      if (s.mode !== 'sail') continue;
      var edge = L.edges[s.edge];
      if (edge.kind === 'canal' && t < s.arriveDay && laneState(L, s.edge, t, events).blocked) {
        s.arriveDay++; s.held++; s.cost += WAIT_COST;
      }
      if (s.arriveDay <= t) {
        s.idx++; s.at = s.route[s.idx];
        if (s.at === L.ships[i].to) { s.mode = 'done'; s.delivered = t; st.log.push({ day: t, ship: i, what: 'deliver' }); }
        else { s.mode = 'wait'; s.readySince = t; }
      }
    }
    var waiting = [];
    for (i = 0; i < ships.length; i++) if (ships[i].mode === 'wait' && L.ships[i].start <= t) waiting.push(ships[i]);
    waiting.sort(function (a, b) { return a.readySince - b.readySince || a.i - b.i; });
    for (i = 0; i < waiting.length; i++) {
      s = waiting[i];
      var next = s.route[s.idx + 1], e = edgeOf(L, s.at, next);
      if (e < 0) { s.waited++; s.cost += WAIT_COST; continue; }   // broken route: stuck
      var ls = laneState(L, e, t, events);
      if (!ls.blocked && (used[e] || 0) < ls.cap) {
        used[e] = (used[e] || 0) + 1;
        s.mode = 'sail'; s.edge = e; s.departDay = t; s.arriveDay = t + L.edges[e].days; s.cost += L.edges[e].cost;
      } else { s.waited++; s.cost += WAIT_COST; }
    }
    st.day = t + 1;
    return st;
  }

  function finished(st) { for (var i = 0; i < st.ships.length; i++) if (st.ships[i].mode !== 'done') return false; return true; }

  function score(L, st) {
    var r = { cost: 0, late: 0, lateShips: 0, lost: 0, onTime: true, ships: [], day: 0 };
    st.ships.forEach(function (s, i) {
      var ship = L.ships[i], late = 0, eta = s.delivered;
      if (s.mode !== 'done') { r.lost++; r.onTime = false; eta = -1; }
      else { late = Math.max(0, s.delivered - ship.deadline); r.day = Math.max(r.day, s.delivered); }
      if (late > 0) { r.lateShips++; r.onTime = false; }
      r.late += late;
      var c = s.cost + late * LATE_COST;
      r.cost += c;
      r.ships.push({ eta: eta, late: late, cost: c, waited: s.waited + s.held });
    });
    if (r.lost) r.cost += r.lost * 1000;
    return r;
  }

  function runToEnd(L, st, events) {
    while (!finished(st) && st.day <= MAX_DAY) step(L, st, events);
    return st;
  }

  function simulate(L, routes, events) {
    return score(L, runToEnd(L, newState(L, routes), events || L.events));
  }

  // forecast from a live state using only what is known on that day
  function forecast(L, st) { return score(L, runToEnd(L, cloneState(st), visibleEvents(L, st.day))); }

  // where a ship's route may still be changed from: the node it is at or sailing towards
  function anchorIndex(s) {
    if (s.mode === 'done') return -1;
    return s.mode === 'sail' ? s.idx + 1 : s.idx;
  }

  function reroute(st, shipIdx, suffix) {
    var s = st.ships[shipIdx], a = anchorIndex(s);
    if (a < 0 || suffix[0] !== s.route[a]) return false;
    s.route = s.route.slice(0, a).concat(suffix);
    return true;
  }

  function stars(L, res) {
    if (!res.onTime) return 0;
    if (L.par != null && res.cost <= L.par) return 3;
    if (L.par != null && res.cost <= Math.round(L.par * 1.15)) return 2;
    return 1;
  }

  // ---------- routing helpers ----------
  function shortestRoute(L, from, to) {     // fewest days, ignoring all events
    var dist = {}, prev = {}, done = {}, q = [from];
    L.nodeList.forEach(function (n) { dist[n.id] = Infinity; });
    dist[from] = 0;
    while (true) {
      var u = null;
      for (var id in dist) if (!done[id] && dist[id] < Infinity && (u === null || dist[id] < dist[u])) u = id;
      if (u === null || u === to) break;
      done[u] = true;
      L.adj[u].forEach(function (v) {
        var e = L.edges[edgeOf(L, u, v)], d = dist[u] + e.days + e.cost / 1000;
        if (d < dist[v]) { dist[v] = d; prev[v] = u; }
      });
    }
    if (dist[to] === Infinity) return null;
    var path = [to];
    while (path[0] !== from) path.unshift(prev[path[0]]);
    return path;
  }

  // all simple paths, cheapest-in-days first, capped at k
  function paths(L, from, to, k, slack) {
    var out = [], best = shortestRoute(L, from, to);
    if (!best) return out;
    var bestDays = routeDays(L, best), limit = bestDays + (slack == null ? 14 : slack);
    (function dfs(path, days, seen) {
      var u = path[path.length - 1];
      if (u === to) { out.push(path.slice()); return; }
      L.adj[u].forEach(function (v) {
        if (seen[v]) return;
        var e = L.edges[edgeOf(L, u, v)];
        if (days + e.days > limit) return;
        if (L.nodes[v].type === 'depot' && v !== to) return;   // depots are dead ends
        seen[v] = true; path.push(v); dfs(path, days + e.days, seen); path.pop(); seen[v] = false;
      });
    })([from], 0, (function () { var s = {}; s[from] = true; return s; })());
    out.sort(function (a, b) { return routeDays(L, a) - routeDays(L, b) || routeCost(L, a) - routeCost(L, b); });
    return out.slice(0, k || 8);
  }

  function routeDays(L, r) { var d = 0; for (var i = 1; i < r.length; i++) d += L.edges[edgeOf(L, r[i - 1], r[i])].days; return d; }
  function routeCost(L, r) { var c = 0; for (var i = 1; i < r.length; i++) c += L.edges[edgeOf(L, r[i - 1], r[i])].cost; return c; }

  function better(a, b) {
    if (!b) return true;
    if (a.onTime !== b.onTime) return a.onTime;
    if (!a.onTime && a.lateShips !== b.lateShips) return a.lateShips < b.lateShips;
    return a.cost < b.cost;
  }

  // brute force the best set of route choices. base: a live state (reroute) or null (fresh plan)
  function solve(L, events, base, k) {
    k = k || 6;
    var st0 = base || newState(L, L.ships.map(function (s) { return [s.from, s.to]; }));
    var free = [], opts = [];
    st0.ships.forEach(function (s, i) {
      var a = anchorIndex(s);
      if (a < 0) return;
      var p = paths(L, s.route[a], L.ships[i].to, k);
      if (!p.length) return;
      free.push(i); opts.push(p);
    });
    var pick = free.map(function () { return 0; }), best = null, bestPick = null, n = 0;
    while (true) {
      var st = cloneState(st0);
      for (var j = 0; j < free.length; j++) reroute(st, free[j], opts[j][pick[j]]);
      var r = score(L, runToEnd(L, st, events));
      n++;
      if (better(r, best)) { best = r; bestPick = pick.slice(); }
      var c = 0;
      while (c < pick.length && ++pick[c] >= opts[c].length) { pick[c] = 0; c++; }
      if (c >= pick.length) break;
    }
    var routes = st0.ships.map(function (s) { return s.route.slice(); });
    free.forEach(function (i, j) {
      var a = anchorIndex(st0.ships[i]);
      routes[i] = st0.ships[i].route.slice(0, a).concat(opts[j][bestPick[j]]);
    });
    return { result: best, routes: routes, tried: n };
  }

  // the benchmark player: plans well on what is known, and replans well each time news breaks
  function parRun(L, k) {
    var plan = solve(L, visibleEvents(L, 0), null, k);
    var st = newState(L, plan.routes), reveals = revealDays(L);
    reveals.forEach(function (d) {
      while (st.day < d && !finished(st)) step(L, st, L.events);
      if (finished(st)) return;
      var re = solve(L, visibleEvents(L, d), st, k);
      st.ships.forEach(function (s, i) { s.route = re.routes[i].slice(); });
    });
    return { result: score(L, runToEnd(L, st, L.events)), plan: plan.routes };
  }

  var api = { KINDS: KINDS, WAIT_COST: WAIT_COST, LATE_COST: LATE_COST, MAX_DAY: MAX_DAY,
    build: build, edgeOf: edgeOf, laneState: laneState, visibleEvents: visibleEvents, revealDays: revealDays,
    checkRoute: checkRoute, newState: newState, cloneState: cloneState, step: step, finished: finished, score: score,
    runToEnd: runToEnd, simulate: simulate, forecast: forecast, anchorIndex: anchorIndex, reroute: reroute, stars: stars,
    shortestRoute: shortestRoute, paths: paths, routeDays: routeDays, routeCost: routeCost, solve: solve, parRun: parRun };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CK = api;
})(this);
