/* Night Bus party: the whole game as a state machine, no DOM (node nightbus/tests/party.test.js).
 *
 * One device (the host) runs Party.create(). Everyone's taps come in through act(pid, msg),
 * and each player gets view(pid): only what that player may know. Phones build the same ride
 * themselves from the seed (Party.ride), so only a seed is sent, never an animation.
 *
 * A "side" is one player (mode 'all', or alone in mode 'pairs') or two who share one board.
 * A board is a list of slots:
 *   on / off   as many slots as answers, in no particular order
 *   order      the same, slot 0 = first on the bus
 *   seats      the bus's 8 windows (mode 'pairs') */
(function (root) {
  'use strict';
  var R = typeof module !== 'undefined' && module.exports ? require('./rules.js') : root.Rules;

  var MAX_PLAYERS = 10, NIGHTS = [5, 8, 12], READY_MS = 4500;
  var SNEAKS = ['🦝', '🦨', '🦇', '🐿️'];        // never ordinary riders, so no question gets ambiguous
  var LIVES = ['peek', 'ticket', 'fog', 'bump'];
  var PEEK_MS = 1200, FOG_MS = 7000;
  var PTS = { right: 100, near: 40, wrong: -50, perfect: 100, speed: 0.5, sneak: 150, falseAlarm: -50 };

  // ---------- a night ----------
  function questionFor(mode, i) { return mode === 'pairs' ? 'seats' : ['on', 'on', 'off', 'order'][i % 4]; }
  function lastNight(i, nights) { return i === nights - 1; }

  // i = night, from 0. Everyone gets the same ride from the same arguments.
  function ride(mode, i, nights, seed) {
    var hard = i / (nights - 1), n = 1 + Math.round(21 * hard);
    var r = R.newRide(n, seed + i * 7919, questionFor(mode, i)), rand = R.rng(seed * 31 + i * 101 + 7);
    r.count = r.answer.length;
    if (mode === 'pairs') {
      if (n <= 3) r.cfg.see = true;
      r.blind = hard >= 0.5;                  // no more eyes in the dark: which windows is part of the question
      // Random windows and doors. Door 0 and 1 are the two that a pair watches one each of.
      var at = [], turn = Math.floor(rand() * 2);
      var door = function () { if (rand() < 0.75) turn = 1 - turn; return turn; };
      r.stops.forEach(function (s) {
        s.seat = {}; s.door = {};
        s.off.forEach(function (x) { at[at.indexOf(x)] = null; s.door[x] = door(); });
        s.on.forEach(function (x) {
          var free = [];
          for (var k = 0; k < R.SEATS; k++) if (!at[k]) free.push(k);
          var w = free[Math.floor(rand() * free.length)];
          at[w] = x; s.seat[x] = w; s.door[x] = door();
        });
      });
      r.windows = at;
      r.answerSlots = [];
      for (var k = 0; k < R.SEATS; k++) r.answerSlots.push(at[k] || null);
    } else r.answerSlots = r.answer.slice();
    // The stowaway: never on the first night, always on the third, otherwise a coin flip.
    if (i === 2 || (i > 0 && rand() < 0.5)) {
      var stops = r.stops.map(function (s, k) { return k; }).filter(function (k) { return r.stops[k].on.length; });
      r.sneak = { who: SNEAKS[Math.floor(rand() * SNEAKS.length)], stop: stops[Math.floor(rand() * stops.length)], door: Math.floor(rand() * 2) };
    }
    return r;
  }
  function askMs(r) {
    var ask = r.cfg.ask;
    return 1000 * (ask === 'seats' ? 18 + 5 * r.count : ask === 'order' ? 12 + 3 * r.count : 10 + 2 * r.count);
  }

  /* Points for one board. frac = share of the time that was left when it was handed in.
   * Speed only multiplies what was right, so a fast wild guess is worth nothing. */
  function score(r, board, frac, accuse, last) {
    var o = { right: 0, near: 0, wrong: 0, of: r.count }, fixed = r.cfg.ask === 'order' || r.cfg.ask === 'seats';
    board.forEach(function (id, i) {
      if (!id) return;
      if (r.answer.indexOf(id) < 0) o.wrong++;
      else if (!fixed || r.answerSlots[i] === id) o.right++;
      else o.near++;
    });
    o.base = Math.max(0, o.right * PTS.right + o.near * PTS.near + o.wrong * PTS.wrong);
    o.speed = Math.round(o.base * PTS.speed * Math.max(0, Math.min(1, frac)));
    o.perfect = o.right === r.count && !o.wrong ? PTS.perfect : 0;
    o.sneak = !accuse ? 0 : r.sneak && r.sneak.who === accuse ? PTS.sneak : PTS.falseAlarm;
    o.total = Math.max(0, o.base + o.speed + o.perfect + o.sneak) * (last ? 2 : 1);
    return o;
  }

  // ---------- the game ----------
  function cleanName(s) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); }

  function create(opt) {
    var now = opt.now || Date.now, rand = opt.rand || Math.random, hopMs = opt.rideMs;
    var players = Object.create(null), order = [], sides = [], r = null, news = 0;
    var S = { phase: 'lobby', mode: 'all', nights: 8, night: 0, seed: 1, until: 0, dur: 0 };

    function list() { return order.map(function (p) { return players[p]; }); }
    function riders() { return list().filter(function (p) { return !p.screen; }); }
    function online() { return riders().filter(function (p) { return p.online; }); }
    // The host runs the game; when a shared screen is the host, the first player's phone can too.
    function canRun(pid) {
      if (pid === opt.host) return true;
      var h = players[opt.host], first = online()[0];
      return !!(h && h.screen && first && first.pid === pid);
    }
    function sideOf(pid) { return sides.filter(function (s) { return s.pids.indexOf(pid) >= 0; })[0]; }
    function here(s) { return s.pids.filter(function (p) { return players[p] && players[p].online; }); }
    function phase(name, ms) { S.phase = name; S.dur = ms || 0; S.until = ms ? now() + ms : 0; }
    function unpair(p) { if (p.mate && players[p.mate]) players[p.mate].mate = null; p.mate = null; }
    function remove(pid) { unpair(players[pid]); delete players[pid]; order = order.filter(function (x) { return x !== pid; }); }

    // Who would play whom if it started now.
    function lineup() {
      var out = [], done = {};
      online().forEach(function (p) {
        if (done[p.pid]) return;
        var both = S.mode === 'pairs' && p.mate && players[p.mate] && players[p.mate].online;
        var pids = both ? [p.pid, p.mate] : [p.pid];
        pids.forEach(function (x) { done[x] = true; });
        out.push(pids);
      });
      return out;
    }
    function problem() {
      var l = lineup();
      if (l.length < 2) return S.mode === 'pairs' && online().length > 1 ? 'You need two teams, or a team against one player' : 'Waiting for one more player';
      if (S.mode === 'pairs' && !l.some(function (x) { return x.length === 2; })) return 'Tap a friend to pair up';
      return '';
    }
    function newSide(pids) { return { pids: pids, points: 0, lives: LIVES.slice(), last: null, perfects: 0, spotted: 0 }; }

    function startNight() {
      // Latecomers hop on as a side of their own.
      online().forEach(function (p) { if (!sideOf(p.pid)) sides.push(newSide([p.pid])); });
      r = ride(S.mode, S.night, S.nights, S.seed);
      if (S.nights === 12 && S.night === 6) sides.forEach(function (s) { s.lives = LIVES.slice(); });
      sides.forEach(function (s) {
        var on = here(s);
        s.board = r.answerSlots.map(function () { return null; });
        s.locked = []; s.ready = {}; s.hold = {}; s.used = null; s.accuse = null; s.accused = false;
        s.done = false; s.frac = 0; s.peek = 0; s.fog = 0; s.hits = {}; s.last = null; s.news = null;
        // From the second night on, the two in a pair see one door each.
        s.doors = S.mode === 'pairs' && S.night > 0 && on.length === 2 ? on.slice() : null;
        if (s.doors && S.night % 2) s.doors.reverse();
      });
      phase('ready', S.night === 0 ? READY_MS + 2000 : READY_MS);
    }
    function reveal() {
      sides.forEach(function (s) {
        s.last = score(r, s.board, s.done ? s.frac : 0, s.accuse, lastNight(S.night, S.nights));
        s.points += s.last.total;
        if (s.last.perfect) s.perfects++;
        if (s.last.sneak > 0) s.spotted++;
      });
      phase('reveal');
    }
    function placed(s) { return s.board.filter(Boolean).length; }
    function checkReady(s) {
      var on = here(s);
      if (S.phase !== 'ask' || s.done || !on.length || !on.every(function (p) { return s.ready[p]; })) return;
      s.done = true;
      s.frac = Math.max(0, S.until - now()) / S.dur;
    }
    function checkAll() {
      if (S.phase !== 'ask') return;
      sides.forEach(checkReady);
      var waiting = sides.filter(function (s) { return here(s).length && !s.done; });
      if (!waiting.length && online().length) reveal();
    }
    function touched(s) { s.ready = {}; }
    function open(s, slot) { return s.locked.indexOf(s.board[slot]) < 0 || !s.board[slot]; }
    function takeOut(s, id) { var i = s.board.indexOf(id); if (i >= 0) s.board[i] = null; }

    // ---------- lifelines ----------
    function tell(s, kind, from) { s.news = { n: ++news, kind: kind, from: from }; }
    function names(s) { return s.pids.map(function (p) { return players[p] ? players[p].name : '?'; }).join(' & '); }
    function life(s, kind) {
      if (s.used || s.lives.indexOf(kind) < 0) return false;
      if (kind === 'peek') s.peek = now() + PEEK_MS;
      else if (kind === 'ticket') {
        var todo = [];
        r.answerSlots.forEach(function (id, i) {
          if (id && (r.cfg.ask === 'order' || r.cfg.ask === 'seats' ? s.board[i] !== id : s.board.indexOf(id) < 0)) todo.push(i);
        });
        if (!todo.length) return false;     // costs nothing, but does say that all is right
        var slot = todo[Math.floor(rand() * todo.length)], id = r.answerSlots[slot];
        takeOut(s, id);
        if (r.cfg.ask === 'on' || r.cfg.ask === 'off') {
          slot = s.board.indexOf(null);
          if (slot < 0) slot = s.board.findIndex(function (x) { return r.answer.indexOf(x) < 0; });
        }
        // A full bus with this window still empty: someone who isn't aboard has to make room.
        if (!s.board[slot] && placed(s) >= r.count) {
          var out = s.board.findIndex(function (x) { return x && r.answer.indexOf(x) < 0; });
          if (out < 0) out = s.board.findIndex(function (x, i) { return x && r.answerSlots[i] !== x; });
          if (out >= 0) s.board[out] = null;
        }
        s.board[slot] = id; s.locked.push(id); touched(s);
      } else {
        var victims = sides.filter(function (v) {
          return v !== s && !v.done && !v.hits[kind] && here(v).length && (kind === 'fog' || v.board.some(function (x) { return x && v.locked.indexOf(x) < 0; }));
        });
        if (!victims.length) return false;
        victims.forEach(function (v) {
          v.hits[kind] = true;
          if (kind === 'fog') v.fog = now() + FOG_MS; else bump(v);
          tell(v, kind, names(s));
        });
      }
      s.used = kind;
      s.lives.splice(s.lives.indexOf(kind), 1);
      return true;
    }
    // Everyone who isn't ticket-checked jumps to another place; half of them land on the floor.
    function bump(v) {
      var loose = v.board.filter(function (x) { return x && v.locked.indexOf(x) < 0; });
      var before = v.board.slice();
      loose.forEach(function (id) { takeOut(v, id); });
      R.shuffle(loose, rand).slice(0, Math.floor(loose.length / 2)).forEach(function (id) {
        var free = [];
        v.board.forEach(function (x, i) { if (!x && before[i] !== id) free.push(i); });
        if (free.length) v.board[free[Math.floor(rand() * free.length)]] = id;
      });
      touched(v);
    }

    // ---------- what players do ----------
    function play(p, m) {
      var s = sideOf(p.pid);
      if (!s || S.phase !== 'ask' || s.done) return false;
      var fixed = r.cfg.ask === 'seats', i;
      if (m.t === 'ready') {
        if (!placed(s)) return false;
        s.ready[p.pid] = !!m.on;
        checkAll();
        return true;
      }
      if (m.t === 'life') return life(s, m.kind);
      if (m.t === 'accuse') {
        if (SNEAKS.indexOf(m.who) < 0) return false;
        s.accuse = s.accuse === m.who ? null : m.who;
        touched(s);
        return true;
      }
      var id = m.id;
      if (m.t === 'hold') { s.hold[p.pid] = r.tray.indexOf(id) >= 0 ? id : null; return true; }
      if (r.tray.indexOf(id) < 0 || s.locked.indexOf(id) >= 0) return false;
      i = s.board.indexOf(id);
      if (m.t === 'take') { if (i < 0) return false; s.board[i] = null; }
      else if (m.t === 'put' && !fixed) {
        var free = s.board.indexOf(null);
        if (i >= 0 || free < 0) return false;
        s.board[free] = id;
      } else if (m.t === 'put') {
        var w = m.slot;
        if (!(w >= 0 && w < s.board.length && w % 1 === 0) || !open(s, w) || w === i) return false;
        if (i < 0 && !s.board[w] && placed(s) >= r.count) return false;
        if (i >= 0) s.board[i] = null;
        s.board[w] = id;
        s.hold[p.pid] = null;
      } else return false;
      touched(s);
      return true;
    }

    // Returns true when something changed and everyone needs a new view.
    function act(pid, m) {
      if (!m || typeof m.t !== 'string' || !/^[a-z0-9]{4,24}$/i.test(pid)) return false;
      var p = players[pid];
      if (m.t === 'hello') {
        if (!p) {
          if (!m.screen && riders().length >= MAX_PLAYERS) return false;
          p = players[pid] = { pid: pid, mate: null, screen: !!m.screen };
          order.push(pid);
        }
        var base = cleanName(m.name) || 'Player', name = base, k = 2;
        while (list().some(function (q) { return q !== p && !q.screen && q.name === name; })) name = base.slice(0, 10) + ' ' + k++;
        p.name = p.screen ? 'Big screen' : name;
        p.online = true;
        return true;
      }
      if (!p) return false;
      if (S.phase === 'lobby') {
        if (m.t === 'pair' && S.mode === 'pairs' && !p.screen) {
          var q = players[m.with];
          if (!q || q === p || q.screen) return false;
          if (p.mate === q.pid) { unpair(p); return true; }
          if (q.mate) return false;
          unpair(p); p.mate = q.pid; q.mate = p.pid;
          return true;
        }
        if (!canRun(pid)) return false;
        if (m.t === 'mode' && (m.mode === 'all' || m.mode === 'pairs')) { S.mode = m.mode; return true; }
        if (m.t === 'nights' && NIGHTS.indexOf(m.nights) >= 0) { S.nights = m.nights; return true; }
        if (m.t === 'start' && !problem()) {
          order.slice().forEach(function (x) { if (!players[x].online) remove(x); });
          S.seed = 1 + Math.floor(rand() * 1e8); S.night = 0;
          sides = lineup().map(newSide);
          startNight();
          return true;
        }
        return false;
      }
      if (canRun(pid)) {
        if (m.t === 'next' && S.phase === 'reveal') {
          if (lastNight(S.night, S.nights)) phase('end'); else { S.night++; startNight(); }
          return true;
        }
        if ((m.t === 'again' && S.phase === 'end') || m.t === 'lobby') { sides = []; r = null; phase('lobby'); return true; }
      }
      return play(p, m);
    }

    function leave(pid) {
      var p = players[pid];
      if (!p || !p.online) return false;
      p.online = false;
      if (S.phase === 'lobby' && pid !== opt.host) remove(pid);
      checkAll();
      return true;
    }
    function tick() {
      if (!S.until || now() < S.until) return false;
      if (S.phase === 'ready') phase('watch', hopMs(r) + 500);
      else if (S.phase === 'watch') phase('ask', askMs(r));
      else if (S.phase === 'ask') reveal();
      else return false;
      return true;
    }

    function rest(t) { return Math.max(0, t - now()); }
    function view(pid) {
      var p = players[pid], s = sideOf(pid);
      var v = {
        t: 'view', me: pid, code: opt.code, phase: S.phase, mode: S.mode, nights: S.nights, night: S.night, seed: S.seed,
        left: S.until ? rest(S.until) : 0, dur: S.dur, run: canRun(pid), screen: !!(p && p.screen),
        players: riders().map(function (q) { return { pid: q.pid, name: q.name, online: q.online, mate: q.mate }; }),
        sides: sides.map(function (x) { return { names: names(x), pids: x.pids, points: x.points, done: !!x.done, online: here(x).length > 0, last: x.last, perfects: x.perfects, spotted: x.spotted }; })
      };
      if (S.phase === 'lobby') v.problem = problem();
      if (s && r) {
        var reads = S.phase === 'ask' || S.phase === 'reveal';
        v.my = { side: sides.indexOf(s), board: reads ? s.board : null, locked: s.locked, ready: s.pids.filter(function (x) { return s.ready[x]; }),
          here: here(s), hold: s.hold, lives: s.lives, used: s.used, accuse: s.accuse, done: s.done, peek: rest(s.peek), fog: rest(s.fog), news: s.news,
          door: s.doors ? s.doors.indexOf(pid) : null };
      }
      // A shared screen must not give away what the two doors hide.
      if (p && p.screen) v.shut = S.mode === 'pairs' && sides.some(function (x) { return x.doors; });
      return v;
    }
    return { act: act, leave: leave, tick: tick, view: view, phase: function () { return S.phase; }, ride: function () { return r; }, sides: function () { return sides; } };
  }

  var api = { create: create, ride: ride, askMs: askMs, score: score, cleanName: cleanName, questionFor: questionFor, lastNight: lastNight,
    SNEAKS: SNEAKS, LIVES: LIVES, NIGHTS: NIGHTS, PTS: PTS, MAX_PLAYERS: MAX_PLAYERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Party = api;
})(this);
