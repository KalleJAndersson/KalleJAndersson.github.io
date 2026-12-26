/* ⚔️ Squad battles while playing (Kalle, 26 Dec 2026). The page is squads.html, the rules are in the mailbox (vp worker/guest-mailbox.js).
 *
 * shared/mailbox.js loads this in every game. When a battle is on and this game is one of its games, every finished round goes to
 * the mailbox and the player sees how the two squads stand. A round is what the game tells Leaderboard.season({ score }), so a NEW
 * GAME needs nothing here; to be picked for battles its id goes on the shelf "battle" in the planner. If rounds, coins or levels are
 * saved between visits it needs a line in shared/battlemode.js too, and its rounds then count only when it is opened from the battle.
 *
 * When the time is up, a game with a score stops at once and the score it has then counts (Kalle, 26 Dec 2026). It is a secret until the
 * result: the mailbox shows nobody what comes in after the end. So every such game has a RoundNow(): its score right now, null when no
 * round is going on. A level that is not won yet gives nothing.
 *
 * Fair play: a round must begin inside the battle, and one that began before it is not stopped. Nobody tells when a round begins, but it can't be before the first
 * touch after the last round (or after the page was opened), so that is what is sent. What could not be sent is tried again.
 *
 * Save: "mb.squad" = { skew: the mailbox's clock minus this one, ms, battles: [{ code, phase, open: anyone could accept it, start, end, games: [folder], seeds: { folder: number }, us, foe }],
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
        if (!b.us || b.phase === 'over' || (b.phase === 'sent' && !b.open)) return;
        var foe = b[b.us === 'a' ? 'b' : 'a'], late = b.extra;
        battles.push({ code: b.code, phase: b.phase, us: b.us, open: !!b.open, foe: foe ? foe.name : '', start: late ? late.start : b.start, end: late ? late.end : b.end,
          games: late ? (late.game ? [late.game.folder] : []) : b.games.map(function (g) { return g.folder; }), playing: b.playing,
          seeds: late ? {} : b.games.reduce(function (o, g) { o[g.folder] = g.seed || 0; return o; }, {}) }); // which levels: shared/battlemode.js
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
      var t = b.start > now ? b.start - now + 1000 : b.start && b.end > now && !b.games.length ? 2000 : b.end > now ? Math.min(60e3, b.end - now + 1000) : b.open && !b.start ? 30e3 : 60e3;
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
  // This game counts only when it was opened from the battle, and it was not.
  function outside() { return !!(root.BattleMode && root.BattleMode.needs(M.game) && !root.BattleMode.on); }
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
    if (!s || rung) return;
    s.battles.forEach(function (b) {
      // Someone took their open challenge while they were playing something.
      if (b.open && b.phase === 'lobby' && b.us === 'a' && !doc.hidden && Date.now() - s.at < 120e3) once(b.code + 'dare', b.foe + ' accepted your challenge!', 'Open Squad battles and press Ready within 15 minutes.', !touched);
      if (!b.playing || (b.games.length && b.games.indexOf(M.game) < 0)) return;
      var k = b.code + b.start, more = b.end - now;
      if (b.start > now) { if (!doc.hidden && b.start - now < 40e3) once(k + 'soon', 'The battle starts in ' + left(b.start - now), 'Wait for it: rounds before the start don\'t count.'); return; }
      if (!b.games.length) return;
      if (more > 0) {
        if (more < 2000 && !bells[k]) bells[k] = setTimeout(function () { bell(b, k); }, more);
        if (doc.hidden) return;
        if (more < 60e3) { told[k + 'five'] = told[k + 'on'] = 1; once(k + 'one', 'Less than a minute left', last()); }
        else if (more < 5 * 60e3 && b.end - b.start > 10 * 60e3) { told[k + 'on'] = 1; once(k + 'five', left(more) + ' left', last()); }
        else if (outside()) once(k + 'on', 'Battle' + (b.foe ? ' against ' + b.foe : '') + '!', 'This game counts only when you open it from the battle.', true);
        else if (root.BattleMode && root.BattleMode.on && root.BattleMode.on.levels.length) told[k + 'on'] = 1; // its own page says it all
        else once(k + 'on', 'Battle' + (b.foe ? ' against ' + b.foe : '') + '!', left(more) + ' left. Your best round counts.');
        told[k + 'seen'] = 1;
      } else if (!rung && !doc.hidden && told[k + 'seen'] && more > -60e3) once(k + 'end', 'Time is up!', 'See who won in a minute.', true);
    });
  }

  function last() { return root.RoundNow ? 'When the time is up, the score you have counts.' : root.BattleMode && root.BattleMode.on ? 'A level counts if you win it in time.' : 'A round counts if it ends in time.'; }

  // The time is up in the middle of a round: the game is over, and its score is on its way.
  var bells = {}, rung = false;
  function bell(b, k) {
    var s = read(KEY), more = s && b.end - clock();
    if (more > 60) { bells[k] = setTimeout(function () { bell(b, k); }, more); return; }
    if (!s || rung || outside() || !root.RoundNow || !touched || touched + s.skew < b.start || more < -LATE) return;
    var score = root.RoundNow();
    if (score == null) return;
    score = Math.max(0, Math.floor(Number(score) || 0));
    rung = true;
    if (score) { s.wait = s.wait.concat({ game: M.game, score: score, from: touched, to: Math.round(b.end - s.skew) }).slice(-20); write(KEY, s); }
    var door = over(score);
    // A moment later, so that it surely arrives after the end and stays a secret. The way out opens when it is sent.
    setTimeout(function () { send(); }, 1500);
    var tries = 0, wait = setInterval(function () { var c = read(KEY); if ((!c || !c.wait.length) && !busy || ++tries > 80) { clearInterval(wait); door(); } }, 250);
  }
  function over(score) {
    root.requestAnimationFrame = function () { return 0; };
    if (root.VBSettings && root.VBSettings.hush) root.VBSettings.hush();
    if (note) note.remove();
    ['keydown', 'keyup'].forEach(function (ev) { root.addEventListener(ev, function (e) { if (e.key !== 'Tab' && e.key !== 'Enter') e.stopImmediatePropagation(); }, true); });
    var box = doc.createElement('section'), add = function (tag, css, text) { var e = doc.createElement(tag); e.style.cssText = css; e.textContent = text; box.appendChild(e); return e; };
    box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'Time is up!');
    box.style.cssText = 'position:fixed;inset:0;z-index:9300;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;box-sizing:border-box;padding:24px;text-align:center;' +
      'background:rgba(43,20,80,.94);color:#fff;font:600 18px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;touch-action:none';
    add('b', 'font-size:34px;line-height:1.1;color:#ffe27a', 'Time is up!');
    add('b', 'font-size:52px;line-height:1.1;font-variant-numeric:tabular-nums', points(score));
    add('span', 'max-width:20em', score ? 'Your score counts! It stays a secret until the result.' : 'No points this time.');
    var a = add('a', 'visibility:hidden;margin-top:8px;padding:14px 26px;border-radius:16px;background:#ffd23f;color:#2b1450;font-weight:800;text-decoration:none', 'See the battle');
    a.href = page;
    Array.prototype.forEach.call(doc.body.children, function (e) { e.inert = true; });
    doc.body.appendChild(box);
    return function () { a.style.visibility = ''; a.focus(); };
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
    if (rung || !s || !(score > 0)) return;
    var now = clock(), b = live(s, M.game, now);
    // Just over counts as well: the clocks may differ by a little.
    b = b || s.battles.filter(function (x) { return x.playing && x.games.indexOf(M.game) >= 0 && now >= x.start && now < x.end + 3000; })[0];
    if (!b) return;
    if (outside()) { say('That round didn\'t count', 'Open the game from the battle, so everyone starts from zero.', true); return; }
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
      if (!rung && r.counted && g && w.game === M.game) say(points(w.score) + ' points for your squad', standing(g, b.side), true);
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
