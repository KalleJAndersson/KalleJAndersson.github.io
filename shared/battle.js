/* ⚔️ Squad battles while playing (Kalle, 26 Dec 2026). The page is squads.html, the rules are in the mailbox (vp worker/guest-mailbox.js).
 *
 * shared/mailbox.js loads this in every game. When a battle is on and this game is one of its games, every finished round goes to
 * the mailbox and the player sees how the two squads stand. A round is what the game tells Leaderboard.season({ score }), so a NEW
 * GAME needs nothing here; to be picked for battles its id goes on the shelf "battle" in the planner. Only games where every round
 * starts from nothing: no saved rounds, no levels and nothing bought that helps the next time.
 *
 * Fair play: a round must begin and end inside the battle. Nobody tells when a round begins, but it can't be before the first
 * touch after the last round (or after the page was opened), so that is what is sent. What could not be sent is tried again.
 *
 * Save: "mb.squad" = { skew: the mailbox's clock minus this one, ms, battles: [{ code, phase, start, end, games: [folder], us, foe }],
 *   wait: [{ game, score, from, to }] rounds not sent yet, at }. Only there for players who have been in a squad.
 * "mb.battlewins" = the squads beaten, one each with the ranking it had: [{ vs, badge, frame, place, at, n, ... }], for the trophy in
 *   the room (shared/room.js) and the trophy shelf (trophies.html). */
(function (root) {
  'use strict';
  var LATE = 20e3, KEY = 'mb.squad', WINS = 'mb.battlewins';

  // ---------- rules (no DOM) ----------
  // What to keep of the mailbox's answer (GET /squads). old: what was kept before.
  function digest(r, old, now) {
    var battles = [];
    (r.squads || []).forEach(function (q) {
      (q.battles || []).forEach(function (b) {
        if (!b.us || b.phase === 'over' || b.phase === 'sent') return;
        var foe = b[b.us === 'a' ? 'b' : 'a'], late = b.extra;
        battles.push({ code: b.code, phase: b.phase, us: b.us, foe: foe ? foe.name : '', start: late ? late.start : b.start, end: late ? late.end : b.end,
          games: late ? (late.game ? [late.game.folder] : []) : b.games.map(function (g) { return g.folder; }), playing: b.playing });
      });
    });
    return { skew: r.now - now, battles: battles, wait: (old && old.wait) || [], at: now };
  }
  // The battle this game is in right now. now: the mailbox's clock.
  function live(s, game, now) {
    return ((s && s.battles) || []).filter(function (b) { return b.playing && now >= b.start && now < b.end && b.games.indexOf(game) >= 0; })[0] || null;
  }
  // When there is something new to ask for: soon after a battle starts or ends, else now and then while one is going on.
  function askIn(s, now) {
    var best = 0;
    ((s && s.battles) || []).forEach(function (b) {
      var t = b.start > now ? b.start - now + 1000 : b.start && b.end > now && !b.games.length ? 2000 : b.end > now ? Math.min(60e3, b.end - now + 1000) : 60e3;
      best = best ? Math.min(best, t) : t;
    });
    return best;
  }
  // 34 min, 1 min, 45 s
  function left(ms) { return ms > 90e3 ? Math.round(ms / 60e3) + ' min' : Math.max(0, Math.ceil(ms / 1000)) + ' s'; }
  // 52814, 1.2M, 74.5
  function points(n) {
    if (n == null) return '–';
    if (n >= 1e6) { var u = Math.min(4, Math.floor(Math.log10(n) / 3)), v = n / Math.pow(1000, u); return u === 4 && v >= 1000 ? n.toExponential(1).replace('+', '') : v.toFixed(v < 100 ? 1 : 0).replace(/\.0$/, '') + ['', 'k', 'M', 'B', 'T'][u]; }
    return (n < 100 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('en');
  }
  // How a game stands after a round, seen from the side `us`. g: the game in the mailbox's battle.
  function standing(g, us) {
    var we = g[us], they = g[us === 'a' ? 'b' : 'a'];
    if (we.avg == null) return 'One more from your squad has to play this one.';
    if (they.avg == null) return 'Your squad leads: ' + points(we.avg) + ' on average.';
    return (g.lead === us ? 'Your squad leads ' : g.lead ? 'Your squad is behind ' : 'All square at ') + points(we.avg) + (g.lead ? ' to ' + points(they.avg) : '') + '.';
  }

  var api = { digest: digest, live: live, askIn: askIn, left: left, points: points, standing: standing, KEY: KEY, WINS: WINS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.SquadBattle = api;

  // ---------- browser ----------
  var M = root.Mailbox, doc = root.document;
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  // Keeps an answer from the mailbox. squads.html does it too.
  api.keep = function (r) {
    var old = read(KEY);
    if (r.squads.length || old) write(KEY, digest(r, old, Date.now()));
    if (r.wins && (r.wins.length || read(WINS))) write(WINS, r.wins);
  };
  if (!M || !M.game) return;

  var page = doc.currentScript && doc.currentScript.src.replace(/shared\/battle\.js.*$/, 'squads.html');
  var touched = 0, timer = 0, busy = false, told = {};
  function clock() { var s = read(KEY); return Date.now() + ((s && s.skew) || 0); }

  // A word at the top of the game. link: leads to the scoreboard; only after a round, so it is never in the way of playing.
  var note = null, noteTimer = 0;
  function say(title, text, link) {
    if (note) note.remove();
    clearTimeout(noteTimer);
    note = doc.createElement(link ? 'a' : 'div');
    if (link) note.href = page;
    note.setAttribute('role', 'status');
    note.style.cssText = 'position:fixed;left:50%;top:calc(max(10px,env(safe-area-inset-top)));transform:translateX(-50%);z-index:9245;box-sizing:border-box;width:max-content;max-width:min(94vw,440px);' +
      'background:#2b1450;color:#fff;border:3px solid #ffd23f;border-radius:16px;padding:8px 16px;font:600 15px/1.3 system-ui,-apple-system,Segoe UI,sans-serif;text-align:center;text-decoration:none;' +
      'box-shadow:0 4px 16px rgba(0,0,0,.45);transition:opacity .4s;' + (link ? 'cursor:pointer' : 'pointer-events:none');
    var b = doc.createElement('b'), s = doc.createElement('span');
    b.style.cssText = 'display:block;font-size:17px;color:#ffe27a'; b.textContent = '⚔️ ' + title; s.textContent = text;
    note.appendChild(b); note.appendChild(s);
    if (link) { var u = doc.createElement('u'); u.textContent = 'See the battle'; u.style.cssText = 'display:block;margin-top:2px'; note.appendChild(u); }
    doc.body.appendChild(note);
    var mine = note;
    noteTimer = setTimeout(function () { mine.style.opacity = '0'; setTimeout(function () { mine.remove(); }, 500); }, link ? 7000 : 4500);
  }
  function once(key, title, text, link) { if (told[key]) return; told[key] = 1; say(title, text, link); }

  // The clock: the start, five minutes and one minute left, and the end.
  function tick() {
    var s = read(KEY), now = clock();
    if (!s || doc.hidden) return;
    s.battles.forEach(function (b) {
      if (!b.playing || (b.games.length && b.games.indexOf(M.game) < 0)) return;
      var k = b.code + b.start, more = b.end - now;
      if (b.start > now) { if (b.start - now < 40e3) once(k + 'soon', 'The battle starts in ' + left(b.start - now), 'Wait for it: rounds before the start don\'t count.'); return; }
      if (!b.games.length) return;
      if (more > 0) {
        if (more < 60e3) { told[k + 'five'] = told[k + 'on'] = 1; once(k + 'one', 'Less than a minute left', 'A round counts if it ends in time.'); }
        else if (more < 5 * 60e3 && b.end - b.start > 10 * 60e3) { told[k + 'on'] = 1; once(k + 'five', left(more) + ' left', 'A round counts if it ends in time.'); }
        else once(k + 'on', 'Battle' + (b.foe ? ' against ' + b.foe : '') + '!', left(more) + ' left. Your best round counts.');
        told[k + 'seen'] = 1;
      } else if (told[k + 'seen'] && more > -60e3) once(k + 'end', 'Time is up!', 'See who won in a minute.', true);
    });
  }

  function ask() {
    clearTimeout(timer);
    if (!M.live() || !read(KEY)) return;
    M.squads().then(function (r) { api.keep(r); tick(); send(); }, function () { /* next time */ }).then(plan);
  }
  function plan() { var t = askIn(read(KEY), clock()); clearTimeout(timer); if (t) timer = setTimeout(function () { if (doc.hidden) plan(); else ask(); }, t); }

  function round(e) {
    var score = Math.floor(Number(e.detail && e.detail.score)), from = touched || Date.now(), to = Date.now(), s = read(KEY);
    touched = 0;
    if (!s || !(score > 0)) return;
    var now = clock(), b = live(s, M.game, now);
    // Just over counts as well: the clocks may differ by a little.
    b = b || s.battles.filter(function (x) { return x.playing && x.games.indexOf(M.game) >= 0 && now >= x.start && now < x.end + 3000; })[0];
    if (!b) return;
    if (from + s.skew < b.start) { say('That round began before the battle', 'The next one counts!'); return; }
    s.wait = s.wait.concat({ game: M.game, score: score, from: from, to: to }).slice(-20);
    write(KEY, s);
    send();
  }
  // Sends what waits, one at a time. Rounds that come too late are dropped.
  function send() {
    var s = read(KEY), now = Date.now(), w;
    if (busy || !s || !s.wait.length || !M.live()) return;
    var open = s.wait.filter(function (x) { return s.battles.some(function (b) { return now + s.skew < b.end + LATE; }); });
    if (open.length !== s.wait.length) { s.wait = open; write(KEY, s); }
    w = open[0];
    if (!w) return;
    busy = true;
    var done = function () { var c = read(KEY); if (!c) return; c.wait = c.wait.filter(function (x) { return x.to !== w.to || x.score !== w.score; }); write(KEY, c); };
    M.battleRound({ game: w.game, score: w.score, age: now - w.from, ago: now - w.to }).then(function (r) {
      busy = false; done();
      var b = r.battle, g = b && (b.extra && b.extra.game ? [b.extra.game] : b.games).filter(function (x) { return x.folder === w.game; })[0];
      if (r.counted && g && w.game === M.game) say(points(w.score) + ' points for your squad', standing(g, b.side), true);
      send();
    }, function (err) {
      busy = false;
      if (err && err.status >= 400 && err.status < 500 && err.status !== 429) { done(); return; }
      setTimeout(send, 5000);
    });
  }

  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { doc.addEventListener(ev, function (e) {
    if (note && !note.contains(e.target)) note.style.pointerEvents = 'none'; // playing again: a tap at the top must not lead away
    if (!touched) touched = Date.now();
  }, true); });
  doc.addEventListener('vb-round', round);
  root.addEventListener('online', send);
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) ask(); });
  setInterval(tick, 1000);
  ask();
})(typeof self !== 'undefined' ? self : this);
