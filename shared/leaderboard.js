/* Leaderboard, shared by every phone game on the site.
 *
 * 🌍 Everyone (world board, since 18 Dec 2026): when the player has a name and
 * beats their best, the score goes to the planner's guest mailbox through
 * shared/mailbox.js, and the board shows the top 50 of everyone who plays.
 * Without mailbox.js on the page, or offline, only the friends board shows.
 *
 * 👥 Friends: no server. Each game's own save already holds a best score; this
 * file reads it (the READERS table below), keeps the player's best, and shows a
 * small 🏆 button that opens the board. "Share" makes a link that carries
 * every score this phone knows for the game; opening the link (or pasting it)
 * merges those scores in, so a group chat builds one board together, the same
 * way Morning Brook's daily board works.
 *
 * A game whose score is not in its save calls Leaderboard.submit(game, score).
 * Games with a daily run also get a "Today" tab.
 *
 * The rules part has no DOM so Node can test it.
 * Save: localStorage "lb.<game>" (entries), "lb.name" (the player's name, shared by all games)
 * and "lb.sent.<game>" (the last score sent to the world board). */
(function (root) {
  'use strict';

  // ---------- rules (no DOM) ----------
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function cleanName(s) {
    return String(s || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  }
  function num(v) { v = Math.floor(Number(v)); return v > 0 && v < 1e300 ? v : 0; }

  // An entry: { name, best, day, today }. "today" is the daily score on "day".
  function fresh() { return { entries: [] }; }
  function same(a, b) { return a.toLowerCase() === b.toLowerCase(); }

  // Merge entries into a list: one per name (case-insensitive), keeping the best
  // score ever and the best daily score of the newest day.
  function merge(list, incoming) {
    var by = {}, order = [];
    list.concat(incoming).forEach(function (e) {
      var name = cleanName(e && e.name);
      if (!name) return;
      var best = num(e.best), today = num(e.today);
      var day = /^\d{4}-\d{2}-\d{2}$/.test(e.day || '') ? e.day : '';
      if (!day) today = 0;
      var k = name.toLowerCase(), cur = by[k];
      if (!cur) { by[k] = { name: name, best: best, day: day, today: today }; order.push(k); return; }
      cur.best = Math.max(cur.best, best);
      if (day > cur.day) { cur.day = day; cur.today = today; }
      else if (day && day === cur.day) cur.today = Math.max(cur.today, today);
    });
    return order.map(function (k) { return by[k]; }).filter(function (e) { return e.best > 0 || e.today > 0; });
  }

  // Records the player's own score. Returns true when it beat their old best.
  function record(st, name, best, today, day) {
    name = cleanName(name);
    if (!name) return false;
    var mine = st.entries.filter(function (e) { return same(e.name, name); })[0];
    var before = mine ? mine.best : 0;
    st.entries = merge(st.entries, [{ name: name, best: best, day: day, today: today }]);
    return num(best) > before && before > 0;
  }

  // Renaming moves the player's own scores to the new name.
  function rename(st, from, to) {
    from = cleanName(from); to = cleanName(to);
    if (!from || !to || same(from, to)) return;
    st.entries.forEach(function (e) { if (same(e.name, from)) e.name = to; });
    st.entries = merge([], st.entries);
  }

  // Sorted board. mode 'best' or 'today' (today only counts entries from that day).
  function board(st, mode, day) {
    var list = st.entries.map(function (e) {
      return { name: e.name, score: mode === 'today' ? (e.day === day ? e.today : 0) : e.best };
    }).filter(function (e) { return e.score > 0; });
    return list.sort(function (a, b) { return b.score - a.score || (a.name < b.name ? -1 : 1); });
  }

  // Link fragment: lb=<game>&d=YYYY-MM-DD&s=Name.best.today~Name.best.today
  // Each entry's "today" belongs to that entry's own day; only entries from the
  // link's day keep it, older daily scores travel as 0.
  function encode(game, st, day) {
    var s = st.entries.slice().sort(function (a, b) { return b.best - a.best; }).slice(0, 40).map(function (e) {
      var name = encodeURIComponent(e.name).replace(/\./g, '%2E').replace(/~/g, '%7E');
      return name + '.' + e.best.toString(36) + '.' + (e.day === day ? e.today : 0).toString(36);
    }).join('~');
    return 'lb=' + encodeURIComponent(game) + '&d=' + day + '&s=' + s;
  }
  // Reads a fragment, a full link, or a whole pasted chat message.
  function decode(text) {
    text = String(text || '');
    var g = /[#&?]lb=([A-Za-z0-9_-]+)/.exec(text);
    var d = /[#&?]lb=[^#]*?&d=(\d{4}-\d{2}-\d{2})/.exec(text);
    var s = /[#&?]lb=[^#]*?&s=([^\s&#]*)/.exec(text);
    if (!g || !s) return null;
    var day = d ? d[1] : '';
    var entries = s[1].split('~').map(function (part) {
      var bits = part.split('.');
      if (bits.length !== 3) return null;
      var name;
      try { name = decodeURIComponent(bits[0]); } catch (e) { return null; }
      return { name: name, best: parseInt(bits[1], 36), today: parseInt(bits[2], 36), day: day };
    }).filter(Boolean);
    return { game: g[1], day: day, entries: merge([], entries) };
  }

  function short(n) {
    if (n < 1e4) return n.toLocaleString('en');
    var units = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
    var i = Math.min(units.length - 1, Math.floor(Math.log10(n) / 3));
    if (i === units.length - 1 && n >= 1e36) return n.toExponential(2).replace('+', '');
    var v = n / Math.pow(10, i * 3);
    return (v < 100 ? v.toFixed(1).replace(/\.0$/, '') : Math.round(v)) + units[i];
  }

  // ---------- how each game's score is read from its own save ----------
  function J(key) { try { return JSON.parse(localStorage.getItem(key)) || null; } catch (e) { return null; } }
  function N(key) { try { return Number(localStorage.getItem(key)) || 0; } catch (e) { return 0; } }
  function sum(obj, f) { var t = 0; for (var k in obj || {}) if (Object.prototype.hasOwnProperty.call(obj, k)) t += Number(f ? f(obj[k]) : obj[k]) || 0; return t; }
  function count(obj) { return Object.keys(obj || {}).length; }
  function dailyRun(game) { return function (day) { var s = J('daily.' + game); return s && s.scores ? s.scores[day] || 0 : 0; }; }
  function own(key, path) { return function (day) { var s = J(key), d = s && s[path]; return d && d.scores ? d.scores[day] || 0 : 0; }; }
  function stars(key, field) { return function () { var s = J(key); return s ? sum(s[field || 'stars']) : 0; }; }

  // Race boards (incremental games): the score is the total play time it took to
  // finish the game; the shortest time wins. The board keeps the highest score, so
  // a time is stored as RACE_BASE - seconds and shown as hh:mm:ss. Only time with
  // the game open and on screen counts. A run is timed only if it was seen from
  // its start (progress at most `fresh`); a save already under way when this
  // came in gets a time on its next new run. Progress that drops = a new run.
  var RACE_BASE = 1e7;
  function raceSeconds(score) { return score > 0 ? RACE_BASE - score : 0; }
  function clock(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
    return two(h) + ':' + two(m) + ':' + two(s); // hh:mm:ss
  }
  // Advances the race for one game. st: { t, last, at, ok, done, best } (saved). Returns st.
  function raceStep(st, progress, done, fresh, nowMs, visible) {
    st = st && typeof st === 'object' ? st : {};
    progress = Number(progress) || 0;
    if (st.ok == null || progress < (st.last || 0)) { st.ok = progress <= fresh && !done; st.t = 0; st.done = false; }
    var dt = st.at != null ? Math.min(10, Math.max(0, (nowMs - st.at) / 1000)) : 0;
    if (visible && st.ok && !st.done) st.t = (st.t || 0) + dt;
    if (st.ok && !st.done && done) {
      st.done = true;
      st.best = st.best ? Math.min(st.best, st.t) : st.t;
    }
    st.last = progress; st.at = nowMs;
    return st;
  }
  // o: { key: save key, progress(save), done(save), fresh }
  function race(game, o, unit) {
    return {
      race: true, unit: unit,
      best: function () {
        var key = 'lb.finish.' + game, st = J(key), save = J(o.key), p = 0, d = false;
        try { p = save ? o.progress(save) : 0; d = !!(save && o.done(save)); } catch (e) { p = 0; d = false; }
        var visible = typeof document === 'undefined' || !document.hidden;
        st = raceStep(st, p, d, o.fresh, Date.now(), visible);
        try { localStorage.setItem(key, JSON.stringify(st)); } catch (e) { /* private mode */ }
        return st.best ? Math.max(1, RACE_BASE - Math.max(1, Math.round(st.best))) : 0;
      },
      fmtBest: function (score) { return '⏱ ' + clock(raceSeconds(score)); }
    };
  }
  var FINISH = ['total play time to finish', 'total speltid till mål'];

  // unit: [english, swedish]. best(): the score now (the board keeps the highest seen).
  var READERS = {
    'theseus':         { unit: ['voyages', 'resor'] },
    'antbridge':       { unit: ['stars', 'stjärnor'], best: stars('antbridge.v1') },
    'rice-chessboard':  race('rice-chessboard', { key: 'peasantsBargain.save.v1', fresh: 1, progress: function (s) { return s.claimed; }, done: function (s) { return s.finished || s.claimed >= 64; } }, FINISH),
    'body-sim':        { unit: ['BioScore', 'BioScore'], best: function () { var s = J('biostack.save.v1'); return s && s.day > 0 ? s.bioScore : 0; } },
    'cottoncandy':     { unit: ['points', 'poäng'], best: function () { return N('cc.best'); }, today: dailyRun('cottoncandy') },
    'mazerunner':      { unit: ['points', 'poäng'], best: function () { var s = J('mj.save'); return s ? s.best : 0; } },
    'find-dermot':     { unit: ['points', 'poäng'], best: function () { return N('findDermot.best'); } },
    'sheepfarmer':      race('sheepfarmer', { key: 'fleeceToFortune.save.v1', fresh: 100, progress: function (s) { return s.earned; }, done: function (s) { return s.earned >= 1e11; } }, FINISH),
    'fossiljakt':      { unit: ['stars', 'stjärnor'], best: function () { var s = J('fossiljakt.save.v1'); return s ? sum(s.col, function (e) { return e.best; }) : 0; } },
    'memoryheist':     { unit: ['points', 'poäng'], best: function () { var s = J('mh.progress'); return s ? sum(s.best, function (e) { return e && e.score; }) : 0; }, today: dailyRun('memoryheist') },
    'newsdetective':   { unit: ['points', 'poäng'], best: function () { var s = J('headline-detective-v1'); return s ? sum(s.best, function (e) { return e && e.points; }) : 0; } },
    'gridbalancer':    { unit: ['stars', 'stjärnor'], best: stars('gridkeeper.v1') },
    'lighthouse':      { unit: ['stars', 'stjärnor'], best: stars('lamplight-point-v1', 'best'), today: dailyRun('lighthouse') },
    'recyclingsorter': { unit: ['stars', 'stjärnor'], best: stars('recyclingsorter.v1'), today: dailyRun('recyclingsorter') },
    'passwordvault':   { unit: ['stars', 'stjärnor'], best: stars('passwordvault-save-v1') },
    'rewilding':       { unit: ['BP earned', 'BP intjänat'], best: function () { var s = J('rewild-save-v1'); return s ? s.earned : 0; } },
    'sandcastle':      { unit: ['days', 'dagar'], best: function () { var s = J('beforeTheTide.v1'); return s ? s.bestDay : 0; } },
    'alchemist':        race('alchemist', { key: 'alembicWorks.save.v1', fresh: 0, progress: function (s) { return count(s.known) - 4; }, done: function (s) { return s.won; } }, FINISH),
    'alembictwo':       race('alembictwo', { key: 'alembicWorks2.save.v1', fresh: 0, progress: function (s) { return count(s.known) - 4; }, done: function (s) { return s.won; } }, FINISH),
    'hanoi':            race('hanoi', { key: 'goldenDiscs.save.v1', fresh: 100, progress: function (s) { return s.moves; }, done: function (s) { return s.finished; } }, FINISH),
    'sandreckoner':     race('sandreckoner', { key: 'sandReckoner.save.v1', fresh: 1000, progress: function (s) { return s.counted; }, done: function (s) { return s.finished; } }, FINISH),
    'queensgarden':    { unit: ['stars', 'stjärnor'], best: stars('queensGarden.save.v1', 'solved') },
    'loshu':           { unit: ['stars', 'stjärnor'], best: stars('riverTurtle.save.v1') },
    'bridges':         { unit: ['stars', 'stjärnor'], best: stars('lamplighter.save.v1') },
    'labyrinth':       { unit: ['stars', 'stjärnor'], best: function () { var s = J('daedalus.save.v1'); return s ? sum(s.best, function (e) { return e && e.stars; }) : 0; } },
    'ferrytales':      { unit: ['stars', 'stjärnor'], best: stars('ferryTales.save.v1') },
    'windtrade':        race('windtrade', { key: 'windTrade.save.v1', fresh: 100, progress: function (s) { return s.lifetimeEarned; }, done: function (s) { return s.won; } }, FINISH),
    'circus':           race('circus', { key: 'bread-circuses-v1', fresh: 1000, progress: function (s) { return s.earned; }, done: function (s) { return s.title >= 4; } }, FINISH),
    'snailderby':       race('snailderby', { key: 'snailDerby.save.v1', fresh: 100, progress: function (s) { return s.earned; }, done: function (s) { return s.won; } }, FINISH),
    'scoops':          { unit: ['points', 'poäng'], best: function () { return N('scoops.best'); }, today: dailyRun('scoops') },
    'poppost':         { unit: ['points in a day', 'poäng på en dag'], best: function () { var s = J('pp.run'); return s ? s.best : 0; }, today: dailyRun('poppost') },
    'flapjacks':       { unit: ['points', 'poäng'], best: function () { var s = J('fj.best'); return s ? s.score : 0; }, today: dailyRun('flapjacks') },
    'jamjar':          { unit: ['points', 'poäng'], best: function () { return N('jj.best'); } },
    'sockline':        { unit: ['points', 'poäng'], best: function () { var s = J('sockline.save'); return s ? s.best : 0; } },
    // Daily window: today's board ranks fewest swipes (score = (10 - swipes) * 1000 + tenths of a second left),
    // so it is kept apart from the points board and shown as swipes.
    'squeakypeek':     { unit: ['points', 'poäng'], todayUnit: ['fewest swipes', 'minst antal drag'], todayOwn: true, best: function () { return N('sp.best'); }, today: dailyRun('squeakypeek'),
      fmtToday: function (s) { var used = 10 - Math.floor(s / 1000); return '🧽 ' + used + ' · ' + ((s % 1000) / 10).toFixed(1) + ' s'; } },
    'dumplings':       { unit: ['coins', 'mynt'], best: function () { var s = J('pleat.best'); return s ? s.total : 0; }, today: dailyRun('dumplings') },
    'dyersvat':        { unit: ['dyes found', 'färger hittade'], best: function () { var s = J('dyersVat.save.v1'); return s ? count(s.known) : 0; } },
    'picnic':          { unit: ['points', 'poäng'], best: function () { var s = J('picnicpack-v1'); return s ? s.best : 0; }, today: own('picnicpack-v1', 'daily') },
    'echocrossing':    { unit: ['stars', 'stjärnor'], best: stars('echocrossing.v1'), today: dailyRun('echocrossing') },
    'spiceshelf':      { unit: ['shelves sorted', 'hyllor sorterade'], best: function () { var s = J('spiceshelf.v1'); return s ? s.level - 1 : 0; } },
    'trickle':         { unit: ['stars', 'stjärnor'], best: function () { var s = J('trickle.v1'); return s ? sum(s.best) + (s.dew || 0) : 0; } },
    'loppis':          { unit: ['days solved', 'dagar lösta'], best: function () { var s = J('loppis.v1'); return s && s.stats ? s.stats.won : 0; } },
    'croft':           { unit: ['coins earned', 'mynt intjänat'], best: function () { var s = J('thimblecroft-v1'); return s && s.stats ? s.stats.coinsEarned : 0; } },
    'pebblelane':      { unit: ['cases solved', 'fall lösta'], best: function () { var s = J('pebblelane.v1'); return s && s.stats ? s.stats.won : 0; } },
    'hedgelight':      { unit: ['points', 'poäng'], best: function () { var s = J('hedgelight-v1'); return s ? s.best : 0; }, today: own('hedgelight-v1', 'daily') },
    'tomorrows':       { unit: ['badges', 'märken'], best: function () { var s = J('manytomorrows-v1'); return s ? count(s.badges) : 0; } },
    'burrow':          { unit: ['points', 'poäng'], best: function () { var s = J('burrow-v1'); return s && s.profile ? s.profile.best : 0; }, today: dailyRun('burrow') },
    'drawbridge':      { unit: ['stars', 'stjärnor'], todayUnit: ['points today', 'poäng idag'], todayOwn: true, best: stars('drawbridgeRush.v1'), today: dailyRun('drawbridge') },
    'livingbridge':    { unit: ['stars', 'stjärnor'], best: stars('livingbridge.v1'), today: dailyRun('livingbridge') },
    'halfway':         { unit: ['stars', 'stjärnor'], best: stars('halfway.v1'), today: dailyRun('halfway') },
    'oneplank':        { unit: ['stars', 'stjärnor'], best: stars('oneplank.v1'), today: own('oneplank.v1', 'daily') },
    'gravityswap':     { unit: ['stars', 'stjärnor'], best: stars('gravitySwap.save.v1'), today: dailyRun('gravityswap') },
    // Ice Road: stars on the lakes; the daily lake has its own points board (1000 per season + coins left x10)
    'iceroad':         { unit: ['stars', 'stjärnor'], todayUnit: ['daily points', 'dagspoäng'], todayOwn: true, best: function () { var s = J('iceroad.v1'); return s ? sum(s.stars) : 0; }, today: dailyRun('iceroad') },
    // Stupid prototypes (19 Dec)
    'whoflops':        { unit: ['stars', 'stjärnor'], best: stars('whoflops.v1') },
    'yeetteeth':       { unit: ['stars', 'stjärnor'], best: stars('yeetteeth.v1') },
    'nodoff':          { unit: ['points', 'poäng'], best: function () { var s = J('nodoff.v1'); return s ? s.best : 0; } },
    'sneezerocket':    { unit: ['points', 'poäng'], best: function () { var s = J('sneezerocket.v1'); return s ? s.best : 0; } }
  };

  var api = {
    dayKey: dayKey, cleanName: cleanName, fresh: fresh, merge: merge, record: record, rename: rename,
    board: board, encode: encode, decode: decode, short: short, READERS: READERS,
    raceStep: raceStep, raceSeconds: raceSeconds, clock: clock, RACE_BASE: RACE_BASE
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- browser ----------
  var doc = root.document;
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(root.location.pathname) || [])[1] || '';
  var R = READERS[GAME] || {};
  var pending = {}; // scores sent with submit() before the name is set
  var seen = null;  // scores at the last poll, to spot the end of a round

  function sv() { return /^sv/i.test(doc.documentElement.lang || ''); }
  function T(en, svText) { return sv() ? svText : en; }
  function unit() { return ((mode === 'today' && R.todayUnit) || R.unit || ['points', 'poäng'])[sv() ? 1 : 0]; }
  function fmt(score) {
    if (mode === 'today' && R.fmtToday) return R.fmtToday(score);
    if (mode !== 'today' && R.fmtBest) return R.fmtBest(score);
    return short(score);
  }
  // A race game's old friend board held points, not times: start it again.
  function load(game) {
    try { var s = JSON.parse(localStorage.getItem('lb.' + game)); if (s && s.entries && (!R.race || s.race === 2)) return s; } catch (e) { /* fresh */ }
    var f = fresh();
    if (R.race) f.race = 2; // 2 = finish times (1 held milestone times)
    return f;
  }
  function store(game, st) { try { localStorage.setItem('lb.' + game, JSON.stringify(st)); } catch (e) { /* private mode */ } }
  function getName() { try { return localStorage.getItem('lb.name') || ''; } catch (e) { return ''; } }
  function setName(n) { try { localStorage.setItem('lb.name', n); } catch (e) { /* private mode */ } }
  function title() {
    var t = (doc.title || GAME).split(/\s[·|–—-]\s/)[0].trim();
    return t || GAME;
  }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // Reads the game's save and records the player's score. Quiet if no name yet.
  function poll() {
    if (!GAME) return;
    var best = 0, today = 0, day = dayKey();
    try { best = num(R.best ? R.best() : 0); } catch (e) { best = 0; }
    try { today = num(R.today ? R.today(day) : 0); } catch (e) { today = 0; }
    best = Math.max(best, pending.best || 0);
    if (pending.day === day) today = Math.max(today, pending.today || 0);
    if (!R.todayOwn) best = Math.max(best, today);
    var name = getName(), st = load(GAME);
    if (!name) { pending.best = best; pending.today = today; pending.day = day; refreshDot(best > 0); return; }
    var beat = record(st, name, best, today, day);
    store(GAME, st);
    refreshDot(false);
    // A score that went up means a round just ended: count it, and tell the world board.
    if (seen && (best > seen.best || (today > seen.today && day === seen.day)) && root.Mailbox) root.Mailbox.finished();
    seen = { best: best, today: today, day: day };
    sendWorld(name, best, today, day);
    if (beat) toast(T('🏆 New best! Tap 🏆 to share it.', '🏆 Nytt rekord! Tryck på 🏆 och dela.'));
  }

  // For games whose score is not in their save.
  function submit(game, score, isToday) {
    if (game !== GAME) return;
    score = num(score);
    pending.best = Math.max(pending.best || 0, score);
    if (root.Mailbox) root.Mailbox.finished(); // play count
    if (isToday) { pending.day = dayKey(); pending.today = Math.max(pending.today || 0, score); }
    poll();
  }

  // ---------- look ----------
  var CSS = '' +
    '.lb-btn{position:fixed;z-index:9000;width:40px;height:40px;border-radius:50%;border:2px solid #fff;background:#ffcf4a;font-size:21px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.35);padding:0;opacity:.92}' +
    // Default look: a small tab on the screen edge, so it never sits on a game's own buttons.
    '.lb-btn.lb-edge{width:30px;height:44px;font-size:17px;border-radius:12px 0 0 12px;border-right:none;top:44%;right:0;padding-left:2px;text-align:center}' +
    '.lb-btn.lb-edge.lb-left{right:auto;left:0;border-radius:0 12px 12px 0;border-left:none;border-right:2px solid #fff;padding:0 2px 0 0}' +
    '.lb-btn .lb-dot{position:absolute;top:-2px;right:-2px;width:12px;height:12px;border-radius:50%;background:#e2483d;border:2px solid #fff;display:none}' +
    '.lb-btn.dot .lb-dot{display:block}' +
    '.lb-ov{position:fixed;inset:0;z-index:9100;background:rgba(15,15,25,.72);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font:16px/1.35 system-ui,-apple-system,Segoe UI,sans-serif}' +
    '.lb-card{background:#fffdf7;color:#2b2622;border-radius:18px;width:100%;max-width:380px;max-height:92vh;overflow:auto;padding:16px;box-sizing:border-box;box-shadow:0 10px 40px rgba(0,0,0,.4)}' +
    '.lb-card h2{margin:0 34px 2px 0;font-size:20px}' +
    '.lb-sub{margin:0 0 10px;font-size:13px;opacity:.7}' +
    '.lb-x{float:right;border:none;background:#eee5d8;border-radius:50%;width:32px;height:32px;font-size:18px;cursor:pointer;color:#2b2622}' +
    '.lb-tabs{display:flex;gap:6px;margin:6px 0 8px}' +
    '.lb-tabs button{flex:1;border:2px solid #e4d5bd;background:#fff;border-radius:999px;padding:6px;font:600 14px system-ui,sans-serif;cursor:pointer;color:#2b2622}' +
    '.lb-tabs button.on{background:#ffcf4a;border-color:#e0a81a}' +
    '.lb-tabs.lb-mode button{padding:4px;font-size:13px}' +
    '.lb-list{list-style:none;margin:0;padding:0}' +
    '.lb-list li{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;margin-bottom:4px;background:#f5efe4}' +
    '.lb-list li.me{background:#ffe9a8;font-weight:700}' +
    '.lb-list .lb-r{width:30px;text-align:center;font-size:18px}' +
    '.lb-list .lb-n{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.lb-list .lb-s{font-variant-numeric:tabular-nums;font-weight:700}' +
    '.lb-empty{text-align:center;padding:14px 6px;opacity:.75;font-size:14px}' +
    '.lb-row{display:flex;gap:6px;margin-top:10px}' +
    '.lb-row input{flex:1;min-width:0;font:600 16px system-ui,sans-serif;padding:8px 10px;border-radius:10px;border:2px solid #e4d5bd;background:#fff;color:#2b2622}' +
    '.lb-go{border:none;border-radius:12px;background:#2f9e6b;color:#fff;font:700 16px system-ui,sans-serif;padding:10px 14px;cursor:pointer}' +
    '.lb-go.wide{width:100%;margin-top:10px}' +
    '.lb-link{display:block;margin:10px auto 0;border:none;background:none;color:#6b5544;text-decoration:underline;font:13px system-ui,sans-serif;cursor:pointer}' +
    '.lb-paste{width:100%;box-sizing:border-box;margin-top:8px;min-height:60px;font:13px system-ui,sans-serif;border-radius:10px;border:2px solid #e4d5bd;padding:6px}' +
    '.lb-note{font-size:12px;opacity:.65;margin:10px 0 0;text-align:center}' +
    '.lb-toast{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:9200;background:#2b2622;color:#fff;border-radius:999px;padding:8px 14px;font:600 14px system-ui,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.35);pointer-events:none;transition:opacity .5s;white-space:nowrap}';

  var btn = null, ov = null, mode = 'best', scope = 'world';
  function refreshDot(on) { if (btn) btn.classList.toggle('dot', !!on); }
  function toast(text) {
    var t = el('div', 'lb-toast', text);
    doc.body.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; }, 2600);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3200);
  }

  function shareLink() {
    var url = root.location.origin + root.location.pathname;
    return url + '#' + encode(GAME, load(GAME), dayKey());
  }
  function shareText() {
    var st = load(GAME), name = getName(), day = dayKey();
    var list = board(st, mode, day), me = -1;
    list.forEach(function (e, i) { if (name && e.name.toLowerCase() === name.toLowerCase()) me = i; });
    var head = '🏆 ' + title() + (mode === 'today' ? T(' · today', ' · idag') : '');
    var line = me >= 0
      ? T('I am #', 'Jag är #') + (me + 1) + T(' of ', ' av ') + list.length + ' · ' + fmt(list[me].score) + (R.fmtToday && mode === 'today' ? '' : ' ' + unit())
      : '';
    return head + (line ? '\n' + line : '') + '\n' + T('Beat me and add your score:', 'Slå mig och lägg till din poäng:') + '\n' + shareLink();
  }
  function share(b) {
    var text = shareText();
    var copied = function () { b.textContent = T('✓ Copied! Paste it in a chat', '✓ Kopierat! Klistra in i en chatt'); };
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(copied, function () { root.prompt('Copy:', text); });
    else root.prompt('Copy:', text);
  }

  function importText(text) {
    var got = decode(text);
    if (!got || got.game !== GAME) return 0;
    var st = load(GAME), mine = getName();
    // Never let a link overwrite the player's own row.
    var others = got.entries.filter(function (e) { return !mine || e.name.toLowerCase() !== mine.toLowerCase(); });
    st.entries = merge(st.entries, others);
    store(GAME, st);
    return others.length;
  }

  // ---------- world board (through shared/mailbox.js) ----------
  var world = { data: null, at: 0, day: '', busy: false, failUntil: 0, sentAt: 0 };
  var SEND_EVERY = 60e3; // ms between world-board sends from one page
  function hasWorld() { return !!root.Mailbox; }
  // Race games keep their own record: the old one held milestone times.
  function sentKey() { return 'lb.sent.' + GAME + (R.race ? '.finish' : ''); }
  function getSent() { try { return JSON.parse(localStorage.getItem(sentKey())) || {}; } catch (e) { return {}; } }

  // Sends the player's score when it beats what the world board already has from them.
  function sendWorld(name, best, today, day) {
    var M = root.Mailbox;
    if (!M || !M.live() || world.busy || Date.now() < world.failUntil) return;
    var sent = getSent();
    var better = best > (sent.best || 0) || (today > 0 && (sent.day !== day || today > (sent.today || 0)));
    if (!better && sent.name === name) return;
    if (!best && !today) return;
    // Idle games raise the score every few seconds. Sending each rise used up the
    // mailbox's limit per address, which then refused scores from every other game
    // on the same phone. So: at most one send a minute, plus one when the page is
    // hidden or closed (poll runs then), which carries the latest score.
    var hidden = !!(doc && doc.hidden);
    if (!hidden && Date.now() - world.sentAt < SEND_EVERY) return;
    world.sentAt = Date.now();
    world.busy = true;
    M.score(GAME, name, best, today, day).then(function (b) {
      try { localStorage.setItem(sentKey(), JSON.stringify({ name: name, best: best, today: today, day: day })); } catch (e) { /* private mode */ }
      world.data = b; world.at = Date.now(); world.day = day;
      if (ov && scope === 'world') open();
    }, function (err) {
      // Wait a minute before trying again (two if the mailbox said slow down).
      world.failUntil = Date.now() + (err && err.status === 429 ? 120e3 : 60e3);
      if (err && err.status === 400) {
        try { localStorage.setItem(sentKey(), JSON.stringify({ name: name, best: best, today: today, day: day })); } catch (e) { /* private mode */ }
      }
    }).then(function () { world.busy = false; });
  }

  // Fills `box` with the world board (cached for 20 seconds).
  function showWorld(box, day, name) {
    var draw = function (b) {
      box.innerHTML = '';
      var list = mode === 'today' ? (b.today && b.today.day === day ? b.today.list : []) : b.best;
      var you = (b.you || {})[mode === 'today' ? 'today' : 'best'] || 0;
      box.appendChild(listEl(list || [], function (e, i) { return you ? i === you - 1 : !!name && e.name.toLowerCase() === name.toLowerCase(); }));
      if (!list || !list.length) box.appendChild(el('p', 'lb-empty', mode === 'today'
        ? T('Nobody has a score today yet. Be the first!', 'Ingen har poäng idag än. Bli först!')
        : T('No scores yet. Be the first on the board!', 'Inga poäng än. Bli först på listan!')));
    };
    if (world.data && world.day === day && Date.now() - world.at < 20e3) { draw(world.data); return; }
    box.appendChild(el('p', 'lb-empty', T('Loading…', 'Laddar…')));
    root.Mailbox.board(GAME, day).then(function (b) {
      world.data = b; world.at = Date.now(); world.day = day;
      if (box.isConnected) draw(b);
    }, function () {
      box.innerHTML = '';
      box.appendChild(el('p', 'lb-empty', T('Could not reach the world board. Check your connection, or see 👥 Friends.',
        'Kunde inte nå världslistan. Kolla uppkopplingen, eller titta på 👥 Vänner.')));
    });
  }

  function listEl(list, isMe) {
    var ol = el('ol', 'lb-list');
    list.slice(0, 50).forEach(function (e, i) {
      var li = el('li', isMe(e, i) ? 'me' : '');
      li.appendChild(el('span', 'lb-r', i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1)));
      li.appendChild(el('span', 'lb-n', e.name));
      li.appendChild(el('span', 'lb-s', fmt(e.score)));
      ol.appendChild(li);
    });
    return ol;
  }

  function close() { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); ov = null; }
  function open() {
    close();
    world.sentAt = 0; // opening the board sends the latest score right away
    poll();
    var day = dayKey(), st = load(GAME), name = getName();
    ov = el('div', 'lb-ov');
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var c = el('div', 'lb-card');
    ov.appendChild(c);
    var x = el('button', 'lb-x', '✕'); x.setAttribute('aria-label', T('Close', 'Stäng'));
    x.addEventListener('click', close);
    c.appendChild(x);
    c.appendChild(el('h2', '', '🏆 ' + title()));
    if (!hasWorld()) scope = 'friends';
    c.appendChild(el('p', 'lb-sub', (scope === 'world' ? T('Everyone who plays · ', 'Alla som spelar · ') : T('Friends leaderboard · ', 'Topplista med vänner · ')) + unit()));

    if (hasWorld()) {
      var scopes = el('div', 'lb-tabs');
      [['world', T('🌍 Everyone', '🌍 Alla')], ['friends', T('👥 Friends', '👥 Vänner')]].forEach(function (m) {
        var b = el('button', scope === m[0] ? 'on' : '', m[1]);
        b.addEventListener('click', function () { scope = m[0]; open(); });
        scopes.appendChild(b);
      });
      c.appendChild(scopes);
    }

    if (R.today) {
      var tabs = el('div', 'lb-tabs lb-mode');
      [['best', T('Best ever', 'Bästa någonsin')], ['today', T('📅 Today', '📅 Idag')]].forEach(function (m) {
        var b = el('button', mode === m[0] ? 'on' : '', m[1]);
        b.addEventListener('click', function () { mode = m[0]; open(); });
        tabs.appendChild(b);
      });
      c.appendChild(tabs);
    } else mode = 'best';

    if (scope === 'world') {
      var box = el('div', 'lb-world');
      c.appendChild(box);
      showWorld(box, day, name);
    } else {
      var list = board(st, mode, day);
      c.appendChild(listEl(list, function (e) { return !!name && e.name.toLowerCase() === name.toLowerCase(); }));
      if (!list.length) c.appendChild(el('p', 'lb-empty', mode === 'today'
        ? T('No scores today yet. Play today\'s run!', 'Inga poäng idag än. Spela dagens runda!')
        : T('No scores yet. Play a round, then share the board with friends.', 'Inga poäng än. Spela en runda och dela listan med vänner.')));
    }

    if (!name) {
      var row = el('div', 'lb-row');
      var inp = el('input'); inp.maxLength = 14; inp.placeholder = T('Your name', 'Ditt namn');
      var ok = el('button', 'lb-go', T('Join', 'Gå med'));
      var join = function () {
        var n = cleanName(inp.value);
        if (!n) { inp.focus(); return; }
        setName(n); pending = pending || {}; poll(); open();
      };
      ok.addEventListener('click', join);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') join(); });
      row.appendChild(inp); row.appendChild(ok);
      c.appendChild(row);
      setTimeout(function () { inp.focus(); }, 50);
    } else {
      var sh = el('button', 'lb-go wide', T('📤 Share with friends', '📤 Dela med vänner'));
      sh.addEventListener('click', function () { share(sh); });
      c.appendChild(sh);
      var rn = el('button', 'lb-link', T('Playing as ', 'Du spelar som ') + name + T(' · change', ' · byt'));
      rn.addEventListener('click', function () {
        var n = cleanName(root.prompt(T('Your name', 'Ditt namn'), name) || '');
        if (!n) return;
        var s2 = load(GAME); rename(s2, name, n); store(GAME, s2); setName(n); open();
      });
      c.appendChild(rn);
    }
    var pl = el('button', 'lb-link', T('Got a link from a friend? Paste it here', 'Fått en länk av en vän? Klistra in den här'));
    pl.addEventListener('click', function () {
      var ta = el('textarea', 'lb-paste'); ta.placeholder = T('Paste the message or link', 'Klistra in meddelandet eller länken');
      var go = el('button', 'lb-go wide', T('Add to my board', 'Lägg till i min lista'));
      go.addEventListener('click', function () {
        var n = importText(ta.value);
        if (n) open(); else go.textContent = T('That link is for another game', 'Länken hör till ett annat spel');
      });
      pl.parentNode.replaceChild(ta, pl); ta.parentNode.insertBefore(go, ta.nextSibling); ta.focus();
    });
    c.appendChild(pl);
    c.appendChild(el('p', 'lb-note', scope === 'world'
      ? T('With a name, your best score joins the world board. Only your name and score are shown.',
        'Med ett namn kommer ditt bästa resultat med på världslistan. Bara namn och poäng visas.')
      : T('Friends scores stay on your phone. Share the link in a group chat: everyone who opens it is added.',
        'Vännernas poäng sparas på din telefon. Dela länken i en gruppchatt: alla som öppnar den läggs till.')));
    doc.body.appendChild(ov);
  }

  // Opening a shared link adds its scores and shows the board.
  function fromLink() {
    if (!/[#&]lb=/.test(root.location.hash)) return;
    var n = importText(root.location.hash);
    history.replaceState(null, '', root.location.pathname + root.location.search);
    if (n) setTimeout(open, 400);
  }

  function mount() {
    if (!GAME || !READERS[GAME] || btn) return;
    var style = el('style'); style.textContent = CSS; doc.head.appendChild(style);
    btn = el('button', 'lb-btn', '🏆');
    btn.setAttribute('aria-label', T('Leaderboard', 'Topplista'));
    btn.title = T('Leaderboard', 'Topplista');
    btn.appendChild(el('span', 'lb-dot'));
    // Where: <script data-lb="..."> with "edge" (default, a tab on the right edge),
    // "left-edge", or a corner like "top-left"; data-lb-x / data-lb-y nudge it.
    var me = doc.querySelector('script[src*="shared/leaderboard.js"]');
    var where = (me && me.getAttribute('data-lb')) || 'edge';
    var x = (me && me.getAttribute('data-lb-x')) || '10px', y = (me && me.getAttribute('data-lb-y')) || '';
    if (/edge/.test(where)) {
      btn.classList.add('lb-edge');
      if (/left/.test(where)) btn.classList.add('lb-left');
      if (y) btn.style.top = y;
    } else {
      var safe = function (side, v) { return 'calc(' + v + ' + env(safe-area-inset-' + side + ', 0px))'; };
      where.split('-').forEach(function (side) { btn.style[side] = safe(side, side === 'top' || side === 'bottom' ? (y || '10px') : x); });
    }
    btn.addEventListener('click', open);
    doc.body.appendChild(btn);

    fromLink();
    root.addEventListener('hashchange', fromLink);
    poll();
    setInterval(poll, 5000);
    doc.addEventListener('visibilitychange', poll);
    root.addEventListener('pagehide', poll);
  }

  root.Leaderboard = { submit: submit, open: open, poll: poll, game: GAME, rules: api };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mount); else mount();
})(this);
