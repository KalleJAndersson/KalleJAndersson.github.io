/* Daily run, shared by the arcade games.
 * Every day has one seeded run, the same for everyone. Finishing it keeps a
 * streak going; one missed day a week is forgiven (grace day). Retries are
 * free and keep the day's best score.
 * The rules part has no DOM so Node can test it; the DOM helpers below only
 * run in the browser. Save: localStorage "daily.<game>". */
(function (root) {
  'use strict';
  var FIRST = '2026-12-17';

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function key(d) { d = d || new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function gap(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function number(k) { return gap(FIRST, k) + 1; }
  function seed(game, k) {
    var h = 2166136261, s = game + ':' + k;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) || 1;
  }

  function fresh() { return { last: '', streak: 0, best: 0, graceAt: '', scores: {} }; }
  function graceOk(last, graceAt, k) {
    return !!last && gap(last, k) === 2 && (!graceAt || gap(graceAt, k) >= 7);
  }
  // Record a finished daily run. Only the first finish of a day moves the streak.
  function record(st, k, score) {
    var first = !(k in st.scores);
    st.scores[k] = Math.max(st.scores[k] || 0, score);
    if (first) {
      var grace = graceOk(st.last, st.graceAt, k);
      if (grace) st.graceAt = k;
      st.streak = (st.last && gap(st.last, k) === 1) || grace ? st.streak + 1 : 1;
      st.best = Math.max(st.best, st.streak);
      st.last = k;
      Object.keys(st.scores).forEach(function (d) { if (gap(d, k) > 60) delete st.scores[d]; });
    }
    return { first: first, streak: st.streak, score: st.scores[k] };
  }
  function shown(st, k) {
    if (!st.last) return 0;
    var g = gap(st.last, k);
    return g <= 1 || graceOk(st.last, st.graceAt, k) ? st.streak : 0;
  }
  function shareText(title, url, k, score, streak) {
    return title + ' daily #' + number(k) + '\n' + score.toLocaleString('en') + ' points' +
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

  // Adds a "Daily run" button and a status line after `opts.after`.
  // opts: { game, title, url, after, label, btnClass, onPlay(seed, key) }
  function mount(opts) {
    var g = games[opts.game] = { opts: opts };
    var box = el('div', 'dailyRun');
    box.style.cssText = 'margin-top:10px;text-align:center';
    g.btn = el('button', opts.btnClass || opts.after.className);
    g.line = el('p', 'small');
    g.line.style.margin = '6px 0 0';
    box.appendChild(g.btn); box.appendChild(g.line);
    opts.after.parentNode.insertBefore(box, opts.after.nextSibling);
    g.btn.addEventListener('click', function () { var k = key(); opts.onPlay(seed(opts.game, k), k); });
    refresh(opts.game);
  }
  function refresh(game) {
    var g = games[game]; if (!g) return;
    var st = load(game), k = key(), s = shown(st, k), done = k in st.scores;
    g.btn.textContent = '📅 ' + (g.opts.label || 'Daily run') + ' #' + number(k);
    g.line.textContent = (done ? '✓ Today: ' + st.scores[k].toLocaleString('en') + ' points. ' : 'Same run for everyone today. ') +
      (s ? '🔥 ' + s + (s === 1 ? ' day' : ' days') + ' in a row' : 'Finish it to start a streak');
  }
  // Records a finished daily run and appends the result + Share button to `into`.
  function finish(game, k, score, into) {
    if (typeof window !== 'undefined' && window.Mailbox) window.Mailbox.finished(); // play count
    var st = load(game), r = record(st, k, Math.round(score));
    store(game, st);
    refresh(game);
    if (!into) return r;
    var old = into.querySelector('.dailyResult');
    if (old) old.parentNode.removeChild(old);
    var g = games[game] || { opts: { title: game, url: location.href } };
    var p = el('p', 'dailyResult');
    p.style.cssText = 'margin:10px 0';
    p.appendChild(document.createTextNode('📅 Daily #' + number(k) + ': best today ' + r.score.toLocaleString('en') +
      ' · 🔥 ' + r.streak + (r.streak === 1 ? ' day ' : ' days ')));
    var b = el('button', '', 'Share');
    b.style.cssText = 'font-size:14px;padding:4px 12px;margin-left:6px';
    b.addEventListener('click', function () {
      var text = shareText(g.opts.title, g.opts.url, k, r.score, r.streak);
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { b.textContent = 'Copied!'; });
    });
    p.appendChild(b);
    into.appendChild(p);
    return r;
  }

  var api = { key: key, gap: gap, number: number, seed: seed, fresh: fresh, graceOk: graceOk,
    record: record, shown: shown, shareText: shareText, mount: mount, refresh: refresh, finish: finish };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DailyRun = api;
})(this);
