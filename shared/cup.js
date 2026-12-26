/* 🏆 Weekly cup: one game a week, Monday to Sunday Swedish time, the same round for everyone.
 *
 * The mailbox picks the game (shelf "cup" in planner.json) and keeps the board. This file is loaded
 * by shared/mailbox.js in games with a daily run, asks which game it is this week, and in that game
 * adds a "Weekly cup" button by the daily run's. A cup round is a daily run with the key
 * '<Monday>-cup' ('2026-12-28-cup'), so the games need nothing of their own: shared/daily.js sends
 * its result here instead of to the daily run. Play as often as you like, the best round counts.
 *
 * A game can be the cup when it uses DailyRun.mount and .finish, takes the seed from the key and
 * gives points that have no low ceiling. Then add its id to the shelf.
 *
 * The score is points * 10000 + seconds left of 9999: more points win, equal points go to the faster round.
 * Save: localStorage "mb.cup" (the last answer from the mailbox) and "mb.mycup"
 * ({ week, game, score, sent }, the player's best round; one that did not get through is sent again).
 * A cup the player won goes into "mb.cupwins", for the trophy shelf (shared/trophies.js). */
(function (root) {
  'use strict';
  var TIE = 1e4, AGAIN = 6 * 3600e3;

  // ---------- rules (no DOM) ----------
  // The Monday a moment belongs to, in Sweden. Same rule in the mailbox and the planner's js/store.js.
  function week(date) {
    var p = {};
    new Intl.DateTimeFormat('en', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(date || new Date()).forEach(function (x) { p[x.type] = x.value; });
    var t = Date.UTC(+p.year, +p.month - 1, +p.day);
    return new Date(t - (new Date(t).getUTCDay() + 6) % 7 * 864e5).toISOString().slice(0, 10);
  }
  function key(w) { return w + '-cup'; }
  function weekOf(k) { var m = /^(\d{4}-\d\d-\d\d)-cup$/.exec(k || ''); return m ? m[1] : ''; }
  function score(points, secs) {
    return Math.max(1, Math.round(points) || 0) * TIE + TIE - 1 - Math.min(TIE - 1, Math.max(0, Math.round(secs > 0 ? secs : TIE)));
  }
  function show(s) {
    var secs = TIE - 1 - s % TIE;
    return Math.floor(s / TIE).toLocaleString('en') + (secs >= TIE - 1 ? '' : ' · ' + Math.floor(secs / 60) + ':' + (secs % 60 < 10 ? '0' : '') + secs % 60);
  }

  // Did the player win the cup that ended last? cup: the mailbox's answer, mine: "mb.mycup", wins: "mb.cupwins",
  // named: the winner has the player's name. Returns the new list of wins, or null when nothing is new.
  function claim(cup, mine, wins, named) {
    var last = cup && cup.last;
    wins = Array.isArray(wins) ? wins : [];
    if (!last || !mine || !named || mine.week !== last.week || mine.score !== last.score) return null;
    if (wins.some(function (w) { return w.week === last.week; })) return null;
    return wins.concat({ week: last.week, game: mine.game, title: last.title, score: last.score });
  }

  var api = { week: week, key: key, weekOf: weekOf, score: score, show: show, claim: claim };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- browser ----------
  var doc = root.document, M = root.Mailbox, D = root.DailyRun, now = null, button = null, line = null, box = null, sending = false, failed = false, over = false, tries = 0;
  function T(en, sv) { return /^sv/i.test(doc.documentElement.lang || '') ? sv : en; }
  function el(tag, css, text) { var e = doc.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function mine(w) { var m = read('mb.mycup'); return m && m.week === w && m.game === M.game ? m : null; }
  function clean(n) { return root.Leaderboard ? root.Leaderboard.rules.cleanName(n) : n; }

  // Before a round of the new week takes the place of "mb.mycup".
  function keepWin(cup) {
    var name = '';
    try { name = localStorage.getItem('lb.name') || ''; } catch (e) { /* private mode */ }
    var wins = claim(cup, read('mb.mycup'), read('mb.cupwins'), !!(cup && cup.last) && clean(cup.last.name) === clean(name));
    if (wins) write('mb.cupwins', wins);
  }
  api.keepWin = keepWin;
  if (!M.game) { root.WeeklyCup = api; return; } // the trophy shelf only needs the above

  function take(cup) {
    keepWin(cup);
    now = cup;
    write('mb.cup', { at: Date.now(), cup: cup });
    mount(); draw();
  }
  function here() { return !!now && now.folder === M.game && now.week === week(); }

  // The button on the title, right above the daily run's.
  function mount() {
    if (button || !here()) return;
    var g = D.mounted(M.game);
    if (!g) return;
    button = el('button');
    button.type = 'button';
    button.className = g.btn.className;
    button.setAttribute('data-cup', '');
    button.textContent = '🏆 ' + T('Weekly cup', 'Veckans cup');
    button.style.marginBottom = '8px';
    line = el('p', 'margin:0 0 10px'); line.className = 'small';
    g.btn.parentNode.insertBefore(button, g.btn);
    g.btn.parentNode.insertBefore(line, g.btn);
    button.addEventListener('click', function () { D.play(M.game, key(week())); });
  }

  function place() { return now.you ? T('Place ', 'Plats ') + now.you.place + T(' of ', ' av ') + now.players : ''; }

  function draw() {
    if (line && now) {
      var m = mine(now.week);
      line.textContent = m ? T('Your best: ', 'Ditt bästa: ') + show(m.score) + (now.you ? '. ' + place() : '') : T('One game, one week. Best round wins the trophy.', 'Ett spel, en vecka. Bästa rundan vinner pokalen.');
    }
    if (!box || !box.isConnected) return;
    var w = box.getAttribute('data-week'), best = mine(w), list = box.lastChild;
    list.textContent = '';
    if (best) list.appendChild(el('div', '', T('Your best this week: ', 'Ditt bästa i veckan: ') + show(best.score)));
    if (sending) { list.appendChild(el('div', 'opacity:.75', T('Sending…', 'Skickar…'))); return; }
    if (failed) { list.appendChild(el('div', '', over ? T('This cup is over. A new one starts every Monday.', 'Den här cupen är slut. En ny börjar varje måndag.') : T('Could not reach the cup. Your score is kept and sent next time.', 'Kunde inte nå cupen. Din poäng sparas och skickas nästa gång.'))); return; }
    // An unusual round waits until a member of the arcade has looked at it.
    if (now && now.week === w && now.held) list.appendChild(el('div', '', T('⏳ Your best round is checked by hand before it counts.', '⏳ Din bästa runda kollas för hand innan den räknas.')));
    if (!now || now.week !== w || !now.you) return;
    list.appendChild(el('b', 'display:block;font-size:17px;margin:2px 0 6px', now.you.place === 1 ? T('🥇 You lead the cup!', '🥇 Du leder cupen!') : place()));
    now.list.slice(0, 5).forEach(function (e, i) {
      var me = i === now.you.place - 1;
      var row = el('div', 'display:flex;gap:8px;padding:3px 8px;border-radius:8px;text-align:left;' + (me ? 'background:#ffd95e;font-weight:700' : ''));
      row.appendChild(el('span', 'width:24px;text-align:center', ['🥇', '🥈', '🥉'][i] || String(i + 1)));
      var pet = e.pic && M.pet(e.pic, 22);
      if (pet) row.appendChild(pet);
      row.appendChild(el('span', 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', clean(e.name) + (e.cups ? ' 🏆' + (e.cups > 1 ? e.cups : '') : '')));
      row.appendChild(el('span', 'font-variant-numeric:tabular-nums;white-space:nowrap', show(e.score)));
      list.appendChild(row);
    });
  }

  function send() {
    var m = read('mb.mycup');
    if (!m || m.sent || sending || m.game !== M.game || !M.live()) return;
    sending = true; failed = over = false;
    M.cupScore(m.week, m.score).then(function (r) {
      sending = false; tries = 0;
      var cur = read('mb.mycup');
      if (cur && cur.week === m.week && cur.score === m.score) { cur.sent = true; write('mb.mycup', cur); }
      take(r.cup);
      send(); // a better round may have ended meanwhile
    }, function (err) {
      sending = false; failed = true;
      // The mailbox will never take this one (the cup is over, or it is another game by now).
      if (err && err.status >= 400 && err.status < 500 && err.status !== 429) { m.sent = over = true; write('mb.mycup', m); }
      else if (++tries < 5) setTimeout(send, 20e3 * tries);
      draw();
    });
  }

  // Called by DailyRun.finish when the round was a cup round. Shows the result in `into`.
  function finish(k, points, secs, into) {
    var w = weekOf(k), s = score(points, secs), old = mine(w);
    if (!old || s > old.score) write('mb.mycup', { week: w, game: M.game, score: s, sent: false });
    M.nameMe();
    if (into) {
      ['.cupResult', '.dailyResult', '.dailyCompare'].forEach(function (c) { var e = into.querySelector(c); if (e) e.remove(); });
      box = el('div', 'box-sizing:border-box;width:100%;max-width:340px;margin:10px auto;padding:10px 12px;border-radius:14px;background:#fff3cf;color:#2b2622;font:14px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;text-align:center');
      box.className = 'cupResult';
      box.setAttribute('data-week', w);
      box.appendChild(el('div', 'font-weight:700', '🏆 ' + T('Weekly cup', 'Veckans cup') + ': ' + show(s)));
      box.appendChild(el('div'));
      into.appendChild(box);
    }
    failed = false;
    send(); draw();
  }

  api.finish = finish;
  root.WeeklyCup = api;

  var saved = read('mb.cup');
  if (saved && saved.cup && saved.cup.week === week()) { now = saved.cup; mount(); draw(); }
  // Ask when what is known is old, or when the arcade says that this game is the cup.
  if (M.live() && (!now || here() || root.MAILBOX_CUP || Date.now() - saved.at > AGAIN)) {
    M.cup().then(function (r) { if (r && r.cup) take(r.cup); }, function () { /* an older mailbox has no cup */ });
  }
  send();
})(typeof window !== 'undefined' ? window : this);
