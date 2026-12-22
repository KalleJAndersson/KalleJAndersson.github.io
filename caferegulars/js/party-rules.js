/* Café Regulars party: the whole co-op game as a state machine, no DOM (node caferegulars/tests/party.test.js).
 *
 * Everyone works in the same café. A guest whispers the order to one player (the "ear"), but the
 * dish is on somebody else's tray, so the crew has to talk. Hearts are shared: a wrong dish or a
 * guest who gives up costs one. How many days does the café stay open?
 *
 * One device (the host) runs Party.create(). Everyone's taps come in through act(pid, msg), and
 * each player gets view(pid): only what that player may know. An order is only ever in its ear's view.
 *
 * All times are on the café's own clock, which stands still while the game is paused, while nobody
 * is connected and while the host device was asleep. */
(function (root) {
  'use strict';
  var R = typeof module !== 'undefined' && module.exports ? require('./rules.js') : root.Rules;

  var MIN_PLAYERS = 2, MAX_PLAYERS = 8, HEARTS = 5;
  // Eight players need two dishes each.
  var DISHES = R.DISHES.concat([{ id: 'juice', pic: '🧃' }, { id: 'cookie', pic: '🍪' }, { id: 'strawberries', pic: '🍓' }, { id: 'waffle', pic: '🧇' }]);
  var MEET_DAY = [2, 3, 5, 7, 9];               // when each of R.REGULARS first drops in
  var SIT_MS = 700, EAT_MS = 2600, HUFF_MS = 1700, PAPERS_MS = 6500, LATE_MS = 1500, AGAIN_COST = 0.2;
  var NEWS_KEPT = 5;

  function config(day, crew) {
    var per = Math.min(6, Math.floor(DISHES.length / crew), (crew === 2 ? 3 : 2) + Math.floor((day - 1) / 3));
    return {
      per: per,                                              // dishes on each tray
      tables: Math.min(6, 3 + Math.floor(day / 2) + (crew > 4 ? 1 : 0)),
      guests: Math.min(20, 5 + day + (crew > 4 ? 2 : 0)),
      gap: Math.max(2, 8.6 - 0.7 * day) * (crew === 2 ? 1.1 : crew < 5 ? 1 : 0.95) * 1000,
      patience: Math.max(10, 29 - 1.7 * day) * 1000,
      show: Math.max(1500, 3200 - 170 * day),                // how long a whisper stays up
      chaos: day < 2 ? 0 : Math.max(3.5, 11 - 0.8 * day) * 1000,
      change: day >= 3,
      elsewhere: day >= 6,                                   // a new wish may go to another player
      pair: day < 4 ? 0 : Math.min(0.5, 0.1 + 0.05 * day),   // chance of two dishes
      same: day < 5 ? 0 : 0.18,
      papers: day >= 6,
      usuals: Math.min(3, 1 + Math.floor(day / 4))
    };
  }
  // What the card before the day tells about.
  function twist(day) { return { 1: 'whisper', 2: 'swap', 3: 'change', 4: 'pair', 5: 'same', 6: 'papers' }[day] || null; }

  function cleanName(s) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); }

  function create(opt) {
    var now = opt.now || Date.now, rand = opt.rand || Math.random;
    var players = Object.create(null), order = [], clock = 0, last = now(), ids = 0, newsNo = 0;
    var S = { phase: 'lobby', until: 0, dur: 0, day: 0, hearts: HEARTS, happy: 0, paused: null };
    var D = null;                                            // today
    var known = [];                                          // regulars whose usual has been served, oldest first

    function pick(a) { return a[Math.floor(rand() * a.length)]; }
    function list() { return order.map(function (p) { return players[p]; }); }
    function staff() { return list().filter(function (p) { return !p.screen; }); }
    function online() { return staff().filter(function (p) { return p.online; }); }
    // The host runs the game; when a shared screen is the host, the first player's phone can too.
    function canRun(pid) {
      if (pid === opt.host) return true;
      var h = players[opt.host], first = online()[0];
      return !!(h && h.screen && first && first.pid === pid);
    }
    function phase(name, ms) { S.phase = name; S.dur = ms || 0; S.until = ms ? clock + ms : 0; }
    function problem() { return online().length < MIN_PLAYERS ? 'Waiting for one more player' : ''; }
    function news(kind, x) {
      x = x || {}; x.n = ++newsNo; x.kind = kind;
      D.news.push(x);
      if (D.news.length > NEWS_KEPT) D.news.shift();
    }

    // ---------- who has what ----------
    function crew() { return D.crew.filter(function (p) { return players[p] && players[p].online; }); }
    // Somebody who drops out leaves the dishes to the others, and gets them back on return.
    function holder(dish) {
      var home = D.home[dish], c = crew();
      return c.indexOf(home) >= 0 || !c.length ? home : c[D.menu.indexOf(dish) % c.length];
    }
    function tray(pid) { return D ? D.menu.filter(function (d) { return holder(d) === pid; }) : []; }

    function startDay() {
      var c, today = online().map(function (p) { return p.pid; });
      S.day++;
      c = config(S.day, today.length);
      // Regulars: yesterday's new face always comes back, and one new one at a time.
      var fresh = R.REGULARS.filter(function (r, i) { return known.indexOf(r) < 0 && S.day >= MEET_DAY[i]; })[0];
      var back = known.slice(-1).concat(R.shuffle(known.slice(0, -1), rand)).slice(0, c.usuals);
      var regs = back.concat(fresh || []);
      var musts = regs.map(function (r) { return r.dish; });
      var rest = R.shuffle(DISHES.map(function (d) { return d.id; }).filter(function (d) { return musts.indexOf(d) < 0; }), rand);
      var menu = R.shuffle(musts.concat(rest).slice(0, c.per * today.length), rand), home = {};
      menu.forEach(function (d, i) { home[d] = today[i % today.length]; });
      // null = somebody passing by
      var line = [];
      while (line.length < c.guests - regs.length) line.push(null);
      regs.forEach(function (r) { line.splice(1 + Math.floor(rand() * line.length), 0, r); });
      D = { cfg: c, crew: today, menu: menu, home: home, line: line, guests: [], next: 0, chaos: 0, papers: 0, moves: [],
        heard: {}, faces: [], news: [], happy: 0, lost: 0, healed: false };
      phase('ready', S.day === 1 ? 9000 : 6500);
    }
    function openDoors() {
      phase('work');
      D.next = clock + 300;
      D.chaos = D.cfg.chaos ? clock + D.cfg.chaos : 0;
    }

    // ---------- guests ----------
    function waiting() { return D.guests.filter(function (g) { return g.st === 'wait'; }); }
    function freeTables() {
      var out = [];
      for (var i = 0; i < D.cfg.tables; i++) if (!D.guests.some(function (g) { return g.table === i; })) out.push(i);
      return out;
    }
    function newFace() {
      var there = D.guests.map(function (g) { return g.face; });
      var free = R.GUESTS.filter(function (f) { return there.indexOf(f) < 0; });
      // The one who was here longest ago, so nobody pops straight back in.
      var unseen = free.filter(function (f) { return D.faces.indexOf(f) < 0; });
      var f = unseen.length ? pick(unseen) : free.sort(function (a, b) { return D.faces.lastIndexOf(a) - D.faces.lastIndexOf(b); })[0];
      D.faces.push(f);
      return f;
    }
    function arrive() {
      var reg = D.line.shift();
      D.guests.push({ id: ++ids, face: reg ? reg.face : newFace(), reg: reg, table: pick(freeTables()), st: 'sit', until: clock + SIT_MS,
        order: [], got: [], ear: null, say: 0, as: null, pinned: !!reg, changed: false, old: null, oldAt: 0 });
    }
    // The player who has listened least, and does not carry the dish if that can be helped.
    function chooseEar(not) {
      var c = crew(), ok = c.filter(function (p) { return not.indexOf(p) < 0; });
      if (!ok.length) ok = c;
      var least = Math.min.apply(null, ok.map(function (p) { return D.heard[p] || 0; }));
      return pick(ok.filter(function (p) { return (D.heard[p] || 0) === least; }));
    }
    function whisper(g, ear) {
      g.ear = ear;
      g.say = clock + D.cfg.show + (g.order.length > 1 ? 700 : 0) + (g.as ? 500 : 0);
      D.heard[ear] = (D.heard[ear] || 0) + 1;
    }
    function dishFor(ear, not) {
      var ok = D.menu.filter(function (d) { return not.indexOf(d) < 0; });
      var far = ok.filter(function (d) { return holder(d) !== ear; });
      return pick(far.length ? far : ok);
    }
    function speak(g) {
      g.st = 'wait';
      g.dur = D.cfg.patience;
      if (g.reg) {
        g.order = [g.reg.dish];
        // "The usual!" is said out loud, and nobody gets to hear what it is.
        if (known.indexOf(g.reg) < 0) whisper(g, chooseEar([holder(g.reg.dish)]));
      } else {
        var like = rand() < D.cfg.same ? waiting().filter(function (o) { return o !== g && o.ear && !o.as; }) : [];
        if (like.length && crew().length > 1) {
          var o = pick(like);
          g.as = o.face; g.order = o.order.slice();
          g.pinned = o.pinned = true;                        // "the same" has to stay clear
          whisper(g, chooseEar([o.ear]));
        } else {
          var ear = chooseEar([]);
          g.order = [dishFor(ear, [])];
          if (rand() < D.cfg.pair) { g.order.push(pick(D.menu.filter(function (d) { return d !== g.order[0]; }))); g.dur *= 1.3; }
          whisper(g, ear);
        }
      }
      g.until = clock + g.dur;
    }
    function loseHeart() {
      S.hearts--; D.lost++;
      if (S.hearts <= 0) phase('end');
    }
    function finishDay() {
      if (!D.lost && S.hearts < HEARTS) { S.hearts++; D.healed = true; }
      phase('done');
    }

    // ---------- chaos ----------
    function move() {
      var w = waiting();
      if (!w.length) return false;
      var a = pick(w), to = freeTables().concat(w.filter(function (g) { return g !== a; }).map(function (g) { return g.table; }));
      if (!to.length) return false;
      var t = pick(to), b = w.filter(function (g) { return g.table === t; })[0];
      if (b) b.table = a.table;
      a.table = t;
      return true;
    }
    function change() {
      var g = pick(waiting().filter(function (x) {
        return !x.pinned && !x.changed && !x.got.length && clock - (x.until - x.dur) > 3500 && x.until - clock > 0.4 * x.dur;
      }));
      if (!g) return false;
      var ear = D.cfg.elsewhere || crew().indexOf(g.ear) < 0 ? chooseEar([]) : g.ear, k = Math.floor(rand() * g.order.length);
      g.changed = true;
      g.old = g.order[k]; g.oldAt = clock;
      g.order = g.order.slice();
      g.order[k] = dishFor(ear, g.order);
      g.until = Math.min(clock + g.dur, g.until + 0.35 * g.dur);
      whisper(g, ear);
      news('change', { face: g.face });
      return true;
    }
    function papers() {
      if (waiting().length < 2) return false;
      D.papers = clock + PAPERS_MS;
      D.moves = [clock + 1300, clock + 3300];
      news('papers');
      return true;
    }
    function chaos() {
      var c = D.cfg, kinds = [move, move];
      if (c.change) kinds.push(change, change);
      if (c.papers) kinds.push(papers);
      var done = pick(kinds)() || move();
      D.chaos = clock + (done ? c.chaos * (0.8 + 0.5 * rand()) : 1000);
      return done;
    }

    function step() {
      var changed = false;
      D.guests.slice().forEach(function (g) {
        if (clock < g.until || S.phase !== 'work') return;
        changed = true;
        if (g.st === 'sit') speak(g);
        else if (g.st === 'wait') {
          g.st = 'huff'; g.until = clock + HUFF_MS;
          news('left', { face: g.face, dishes: g.order.filter(function (d) { return g.got.indexOf(d) < 0; }) });
          loseHeart();
        } else D.guests.splice(D.guests.indexOf(g), 1);
      });
      if (S.phase !== 'work') return true;
      if (D.papers && clock >= D.papers) { D.papers = 0; changed = true; }
      if (D.moves.length && clock >= D.moves[0]) { D.moves.shift(); changed = move() || changed; }
      if (D.line.length && !D.papers && freeTables().length && (clock >= D.next || !D.guests.length)) {
        arrive();
        D.next = clock + D.cfg.gap * (0.75 + 0.5 * rand());
        changed = true;
      }
      if (D.chaos && clock >= D.chaos && !D.papers) changed = chaos() || changed;
      if (!D.line.length && !D.guests.length) { finishDay(); changed = true; }
      return changed;
    }

    // ---------- what players do ----------
    function serve(p, m) {
      var g = D.guests.filter(function (x) { return x.id === m.who; })[0], dish = m.dish;
      if (!g || g.st !== 'wait' || tray(p.pid).indexOf(dish) < 0 || g.got.indexOf(dish) >= 0) return false;
      if (g.order.indexOf(dish) < 0) {
        // On its way when the guest changed their mind: no harm done.
        if (dish === g.old && clock - g.oldAt < LATE_MS) return false;
        p.oops++;
        news('wrong', { name: p.name, face: g.face, dishes: [dish] });
        loseHeart();
        return true;
      }
      g.got.push(dish);
      p.served++;
      if (g.got.length === g.order.length) {
        g.st = 'eat'; g.until = clock + EAT_MS; g.say = 0;
        S.happy++; D.happy++;
        if (g.reg && known.indexOf(g.reg) < 0) known.push(g.reg);
      }
      return true;
    }
    // "Sorry, what was it?" The ear hears it once more, and the guest gets grumpier.
    function again(p, m) {
      var g = D.guests.filter(function (x) { return x.id === m.who; })[0];
      if (!g || g.st !== 'wait' || g.ear !== p.pid || clock < g.say) return false;
      g.until -= AGAIN_COST * g.dur;
      g.say = clock + D.cfg.show;
      return true;
    }

    // Returns true when something changed and everyone needs a new view.
    function act(pid, m) {
      if (!m || typeof m.t !== 'string' || !/^[a-z0-9]{4,24}$/i.test(pid)) return false;
      var p = players[pid];
      if (m.t === 'hello') {
        if (!p) {
          if (!m.screen && staff().length >= MAX_PLAYERS) return false;
          p = players[pid] = { pid: pid, screen: !!m.screen, served: 0, oops: 0 };
          order.push(pid);
        }
        var base = cleanName(m.name) || 'Player', name = base, k = 2;
        while (list().some(function (q) { return q !== p && !q.screen && q.name === name; })) name = base.slice(0, 10) + ' ' + k++;
        p.name = p.screen ? 'Big screen' : name;
        p.online = true;
        retell();
        return true;
      }
      if (!p) return false;
      if (canRun(pid)) {
        if (m.t === 'start' && S.phase === 'lobby' && !problem()) {
          order.slice().forEach(function (x) { if (!players[x].online) forget(x); });
          staff().forEach(function (q) { q.served = q.oops = 0; });
          S.day = 0; S.happy = 0; S.hearts = HEARTS; known = [];
          startDay();
          return true;
        }
        if (m.t === 'next' && S.phase === 'done' && online().length) { startDay(); return true; }
        if ((m.t === 'again' && S.phase === 'end') || (m.t === 'lobby' && S.phase !== 'lobby')) { D = null; S.paused = null; phase('lobby'); return true; }
        if (m.t === 'pause' && (S.phase === 'work' || S.phase === 'ready')) { S.paused = m.on ? pid : null; return true; }
      }
      if (S.phase !== 'work' || S.paused || p.screen) return false;
      if (m.t === 'serve') return serve(p, m);
      if (m.t === 'ask') return again(p, m);
      return false;
    }
    function forget(pid) { delete players[pid]; order = order.filter(function (x) { return x !== pid; }); }

    function leave(pid) {
      var p = players[pid];
      if (!p || !p.online) return false;
      p.online = false;
      if (S.paused === pid) S.paused = null;
      if (S.phase === 'lobby') { if (pid !== opt.host) forget(pid); }
      else retell();
      return true;
    }
    // What somebody who dropped out had heard would be lost, so those guests tell another player.
    function retell() {
      if (S.phase !== 'work' || !crew().length) return;
      waiting().forEach(function (g) {
        if (!g.ear || crew().indexOf(g.ear) >= 0) return;
        whisper(g, chooseEar(g.order.map(holder)));
        g.until = Math.max(g.until, clock + 0.7 * g.dur);
      });
    }
    function tick() {
      var t = now(), dt = t - last;
      last = t;
      if (S.phase !== 'ready' && S.phase !== 'work') return false;
      // Nobody of today's crew left: somebody who came later may still take over tomorrow, so wait.
      if (S.paused || !crew().length) return false;
      clock += Math.max(0, Math.min(dt, 500));
      if (S.phase === 'work') return step();
      if (clock < S.until) return false;
      openDoors();
      return true;
    }

    function rest(t) { return Math.max(0, t - clock); }
    function view(pid) {
      var p = players[pid];
      var v = {
        t: 'view', me: pid, code: opt.code, phase: S.phase, day: S.day, left: S.until ? rest(S.until) : 0, dur: S.dur,
        run: canRun(pid), screen: !!(p && p.screen), hearts: Math.max(0, S.hearts), happy: S.happy, paused: !!S.paused,
        players: staff().map(function (q) { return { pid: q.pid, name: q.name, online: q.online, served: q.served, oops: q.oops }; })
      };
      if (S.phase === 'lobby') v.problem = problem();
      if (D) {
        v.twist = twist(S.day);
        v.tables = D.cfg.tables;
        v.toCome = D.line.length;
        v.booked = D.cfg.guests;
        v.tray = p && !p.screen ? tray(pid) : [];
        v.papers = D.papers ? rest(D.papers) : 0;
        v.news = D.news;
        v.today = { happy: D.happy, lost: D.lost, healed: D.healed };
        v.guests = D.guests.map(function (g) {
          var o = { id: g.id, face: g.face, table: g.table, st: g.st, left: g.st === 'wait' ? rest(g.until) : 0, dur: g.dur, ear: g.ear, usual: g.st !== 'sit' && !g.ear,
            n: g.order.length, got: g.got };
          if (g.ear === pid && g.st === 'wait' && rest(g.say)) o.say = { left: rest(g.say), dishes: g.as ? null : g.order, as: g.as, star: !!g.reg, change: g.changed };
          return o;
        });
      }
      return v;
    }
    return { act: act, leave: leave, tick: tick, view: view, state: function () { return S; }, today: function () { return D; }, holder: holder };
  }

  var api = { create: create, config: config, cleanName: cleanName, DISHES: DISHES, HEARTS: HEARTS, MAX_PLAYERS: MAX_PLAYERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Party = api;
})(this);
