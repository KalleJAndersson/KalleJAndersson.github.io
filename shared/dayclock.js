/* Day clock: how long today's puzzle took, for daily puzzles with one answer.
 *
 *   DayClock.watch(playing, 'sub')   playing() is true while today's puzzle is on
 *                                    screen and unsolved; the time shows in #sub
 *                                    A third argument lists the ids of rule pop-ups: the clock
 *                                    waits until they are closed, but does not stop for them later
 *   DayClock.add(30)                 a hint costs 30 seconds
 *                                    (ignored unless today's puzzle is being played)
 *   DayClock.finish(extra)           solved: stops the clock (extra seconds on top)
 *   DayClock.resultHtml(note)        the time and how it compares, as HTML for the result
 *
 * Time counts only while the page is on screen, and it is saved, so a reload
 * does not start it again. The first solve of the day stays. Leaderboard.compare
 * reads the result (shared/leaderboard.js, timed()).
 * Save: localStorage "clock.<game>" { day, ms, extra, done, secs }. */
(function (root) {
  'use strict';
  var MAX_STEP = 5000; // a longer gap means the page was asleep

  function fresh(day) { return { day: day, ms: 0, extra: 0, done: false, secs: 0 }; }
  function roll(st, day) { return st && st.day === day ? st : fresh(day); }
  function step(st, ms) { if (!st.done && ms > 0) st.ms += Math.min(ms, MAX_STEP); return st; }
  function total(st) { return st.done ? st.secs : Math.floor(st.ms / 1000) + st.extra; }
  function end(st, extra) {
    if (st.done) return st;
    st.extra += extra || 0;
    st.secs = Math.max(1, Math.round(st.ms / 1000) + st.extra);
    st.done = true;
    return st;
  }
  var rules = { fresh: fresh, roll: roll, step: step, total: total, end: end, MAX_STEP: MAX_STEP };
  if (typeof module !== 'undefined' && module.exports) { module.exports = rules; return; }

  var doc = root.document;
  var KEY = 'clock.' + ((/\/([^\/]+)\/(index\.html)?$/.exec(root.location.pathname) || [])[1] || 'game');
  var playing = null, intros = [], where = '', st = null, last = 0, saved = 0;

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function store() { saved = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } }
  function reading() {
    if (intros.length && !intros.some(function (id) { var e = doc.getElementById(id); return e && !e.classList.contains('hidden'); })) intros = [];
    return intros.length > 0;
  }
  function on() { try { return !doc.hidden && !!playing && !!playing() && !reading(); } catch (e) { return false; } }

  function tick() {
    var now = Date.now(), gap = now - last, was = last;
    last = now;
    st = roll(st || load(), today());
    if (!on()) { last = 0; draw(false); return; }
    if (was) step(st, gap);
    if (now - saved > 2000) store();
    draw(true);
  }
  // A small "⏱ 1:23" after the text of #where. Games may rewrite that text at any time.
  function draw(show) {
    var box = where && doc.getElementById(where), tag = box && box.querySelector('.day-clock');
    if (!box || !show) { if (tag) tag.parentNode.removeChild(tag); return; }
    if (!tag) { tag = doc.createElement('span'); tag.className = 'day-clock'; tag.style.cssText = 'white-space:nowrap;font-variant-numeric:tabular-nums'; box.appendChild(tag); }
    var s = total(st);
    tag.textContent = ' ⏱ ' + Math.floor(s / 60) + ':' + two(s % 60);
  }

  // The comparison fills in by itself once it is on the page and the leaderboard has loaded.
  var slots = 0;
  function resultHtml(note) {
    var id = 'day-slot-' + (++slots), tries = 0, s = st && st.done ? st.secs : 0;
    (function look() {
      var e = doc.getElementById(id);
      if (e && root.Leaderboard && root.Leaderboard.compare) root.Leaderboard.compare(e, 'today');
      else if (tries++ < 100) setTimeout(look, 100);
    })();
    return '<p style="text-align:center;margin:8px 0 0"><b>⏱ ' + Math.floor(s / 60) + ':' + two(s % 60) + '</b>' + (note ? ' <small>' + note + '</small>' : '') + '</p><div id="' + id + '"></div>';
  }

  root.DayClock = {
    watch: function (fn, id, intro) { playing = fn; intros = intro || []; where = id || ''; st = roll(load(), today()); setInterval(tick, 250); doc.addEventListener('visibilitychange', function () { tick(); store(); }); },
    add: function (secs) { st = roll(st || load(), today()); if (!st.done && playing && playing()) { st.extra += secs; store(); } },
    resultHtml: resultHtml,
    finish: function (extra) {
      st = roll(st || load(), today());
      if (last) { step(st, Date.now() - last); last = 0; }
      end(st, extra); store(); draw(false);
      return st.secs;
    }
  };
})(this);
