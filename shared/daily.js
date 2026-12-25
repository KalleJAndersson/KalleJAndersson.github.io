/* Daily run, shared by the arcade games.
 * Every day has one seeded run, the same for everyone. Finishing it keeps a
 * streak going; one missed day a week is forgiven (grace day). Retries are
 * free and keep the day's best score.
 * Time counts too: equal scores go to the faster run (seconds with the page on
 * screen, from the start button or from "again" to the finish). After a run the
 * player sees how it went against everyone else (shared/leaderboard.js).
 * The weekly cup (shared/cup.js) is played as a daily run with the key '<Monday>-cup'.
 * The rules part has no DOM so Node can test it; the DOM helpers below only
 * run in the browser. Save: localStorage "daily.<game>". */
(function (root) {
  'use strict';
  var MONTHS = { en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),
    sv: 'jan feb mar apr maj jun jul aug sep okt nov dec'.split(' ') };

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function key(d) { d = d || new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function gap(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  // The day as players see it: '2026-12-25' -> '25 Dec' ('25 dec' in Swedish).
  function date(k, lang) { if (isCup(k)) return '🏆 Cup'; var p = k.split('-'); return +p[2] + ' ' + (MONTHS[lang] || MONTHS.en)[p[1] - 1]; }
  function isCup(k) { return /-cup$/.test(k); }
  function seed(game, k) {
    var h = 2166136261, s = game + ':' + k;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) || 1;
  }

  function fresh() { return { last: '', streak: 0, best: 0, graceAt: '', scores: {}, times: {} }; }
  function graceOk(last, graceAt, k) {
    return !!last && gap(last, k) === 2 && (!graceAt || gap(graceAt, k) >= 7);
  }
  // Record a finished daily run. Only the first finish of a day moves the streak.
  // secs is how long the run took; the day keeps the time of its best score.
  function record(st, k, score, secs) {
    var first = !(k in st.scores), was = st.scores[k];
    st.times = st.times || {};
    if (secs > 0 && (first || score > was || (score === was && !(st.times[k] <= secs)))) st.times[k] = Math.round(secs);
    else if (score > was) delete st.times[k];
    st.scores[k] = Math.max(was || 0, score);
    if (first) {
      var grace = graceOk(st.last, st.graceAt, k);
      if (grace) st.graceAt = k;
      st.streak = (st.last && gap(st.last, k) === 1) || grace ? st.streak + 1 : 1;
      st.best = Math.max(st.best, st.streak);
      st.last = k;
      Object.keys(st.scores).forEach(function (d) { if (gap(d, k) > 60) { delete st.scores[d]; delete st.times[d]; } });
    }
    return { first: first, streak: st.streak, score: st.scores[k] };
  }
  function shown(st, k) {
    if (!st.last) return 0;
    var g = gap(st.last, k);
    return g <= 1 || graceOk(st.last, st.graceAt, k) ? st.streak : 0;
  }
  function shareText(title, url, k, score, streak) {
    return title + ' daily ' + date(k) + '\n' + score.toLocaleString('en') + ' points' +
      (streak ? ' · 🔥' + streak : '') + '\n' + url;
  }

  // ---------- browser helpers ----------
  var games = {};
  function load(game) {
    try { var s = JSON.parse(localStorage.getItem('daily.' + game)); if (s && s.scores) return s; } catch (e) { /* fresh */ }
    return fresh();
  }
  function store(game, st) { try { localStorage.setItem('daily.' + game, JSON.stringify(st)); } catch (e) { /* private mode */ } }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  // The run's clock: only counts while the page is on screen.
  var clock = { on: false, ms: 0, at: 0 };
  function flushClock() {
    var now = Date.now();
    if (clock.on && clock.at) clock.ms += now - clock.at;
    clock.at = typeof document !== 'undefined' && document.hidden ? 0 : now;
  }
  function startClock() { clock.on = true; clock.ms = 0; clock.at = Date.now(); }
  function stopClock() {
    if (!clock.on) return 0;
    flushClock(); clock.on = false;
    // "Again" inside the game starts the next run without the title's button:
    // the first touch after the result starts a new clock.
    var again = function () { document.removeEventListener('pointerdown', again, true); document.removeEventListener('keydown', again, true); if (!clock.on) startClock(); };
    setTimeout(function () { document.addEventListener('pointerdown', again, true); document.addEventListener('keydown', again, true); }, 0);
    return Math.max(1, Math.round(clock.ms / 1000));
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', flushClock);

  // Adds a "Daily run" button and a status line after `opts.after`.
  // opts: { game, title, url, after, label, btnClass, onPlay(seed, key) }
  function mount(opts) {
    var g = games[opts.game] = { opts: opts };
    var box = el('div', 'dailyRun');
    box.style.cssText = 'margin-top:10px;text-align:center';
    g.btn = el('button', opts.btnClass || opts.after.className);
    g.btn.setAttribute('data-daily', ''); // where the arcade's "Today's challenges" leads (mailbox.js)
    g.line = el('p', 'small');
    g.line.style.margin = '6px 0 0';
    box.appendChild(g.btn); box.appendChild(g.line);
    opts.after.parentNode.insertBefore(box, opts.after.nextSibling);
    g.btn.addEventListener('click', function () { play(opts.game, key()); });
    refresh(opts.game);
  }
  function play(game, k) { startClock(); games[game].opts.onPlay(seed(game, k), k); }
  function mounted(game) { return games[game]; }
  function refresh(game) {
    var g = games[game]; if (!g) return;
    var st = load(game), k = key(), s = shown(st, k), done = k in st.scores;
    g.btn.textContent = '📅 ' + (g.opts.label || 'Daily run') + ' ' + date(k);
    g.line.textContent = (done ? '✓ Today: ' + st.scores[k].toLocaleString('en') + ' points. ' : 'Same run for everyone today. ') +
      (s ? '🔥 ' + s + (s === 1 ? ' day' : ' days') + ' in a row' : 'Finish it to start a streak');
  }
  // Records a finished daily run and appends the result + Share button to `into`.
  function finish(game, k, score, into) {
    if (typeof window !== 'undefined' && window.Mailbox) window.Mailbox.finished(); // play count
    if (isCup(k)) {
      window.WeeklyCup.finish(k, score, stopClock(), into);
      return { first: false, streak: shown(load(game), key()), score: Math.round(score) };
    }
    if (into && into.querySelector('.cupResult')) into.querySelector('.cupResult').remove();
    var st = load(game), r = record(st, k, Math.round(score), stopClock());
    store(game, st);
    refresh(game);
    if (!into) return r;
    var old = into.querySelector('.dailyResult');
    if (old) old.parentNode.removeChild(old);
    var g = games[game] || { opts: { title: game, url: location.href } };
    var p = el('p', 'dailyResult');
    p.style.cssText = 'margin:10px 0';
    p.appendChild(document.createTextNode('📅 Daily ' + date(k) + ': best today ' + r.score.toLocaleString('en') +
      ' · 🔥 ' + r.streak + (r.streak === 1 ? ' day ' : ' days ')));
    var b = el('button', '', 'Share');
    b.style.cssText = 'font-size:14px;padding:4px 12px;margin-left:6px';
    b.addEventListener('click', function () {
      if (window.WinShare) { window.WinShare.daily(g.opts.title, date(k), r.score.toLocaleString('en'), r.streak); return; }
      var text = shareText(g.opts.title, g.opts.url, k, r.score, r.streak);
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { b.textContent = 'Copied!'; });
    });
    p.appendChild(b);
    into.appendChild(p);
    var cmp = into.querySelector('.dailyCompare');
    if (cmp) cmp.parentNode.removeChild(cmp);
    if (window.Leaderboard && window.Leaderboard.compare) {
      cmp = el('div', 'dailyCompare');
      into.appendChild(cmp);
      window.Leaderboard.compare(cmp, 'today');
    }
    return r;
  }

  var api = { key: key, gap: gap, date: date, seed: seed, fresh: fresh, graceOk: graceOk,
    record: record, shown: shown, shareText: shareText, mount: mount, isCup: isCup, play: play, mounted: mounted, refresh: refresh, finish: finish };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DailyRun = api;
})(this);
