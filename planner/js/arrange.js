// "Arrange my arcade" (Kalle, 26 Dec 2026): every player decides which parts of the arcade page show, and in which order.
// Here: the parts, the normal order, what is saved, and the window with the list (index.html, #dlg-arrange, opened from
// the settings). layout() in js/app.js puts the page in that order.
// Saved on this phone only, as "planner.arrange" { order: [id], off: [id] }. Nothing saved: the normal order.
// A NEW PART OF THE PAGE: a line in PARTS (in its normal place) and in NODES in js/app.js. Players who have
// arranged their arcade get it after the part it follows here.
// Rows of the player's own ("On the bus", Kalle, 26 Dec 2026) are parts too: "planner.rows" [{ id, icon, name, games: [id] }].
// Each is the part "row-<id>", drawn by renderRows() in js/app.js. The window to make one is openRowForm() there.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.ArcadeArrange = api; api.browser(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- rules (no DOM) ----------
  // The normal order. off: not shown until the player wants it. fixed: can be moved but not hidden.
  var PARTS = [
    { id: 'favs', icon: '❤️', name: 'Favourites' },
    { id: 'hero', icon: '⭐', name: 'The big game' },
    { id: 'cat', icon: '🐈', name: 'The arcade cat' },
    { id: 'surprise', icon: '🎲', name: 'Surprise me', off: true },
    { id: 'again', icon: '🕹️', name: 'Continue playing', off: true },
    { id: 'daily', icon: '📅', name: 'Today’s challenges' },
    { id: 'creature', icon: '🐾', name: 'Creature of the week', off: true },
    { id: 'rivals', icon: '⚔️', name: 'Someone beat your score' },
    { id: 'fives', icon: '🖐️', name: 'High fives' },
    { id: 'chase', icon: '🎯', name: 'Pick a rival', off: true },
    { id: 'peak', icon: '⛰️', name: 'Hold the hill' },
    { id: 'own', icon: '🤝', name: 'Play with friends' },
    { id: 'board', icon: '🏆', name: 'Hall of Fame' },
    { id: 'games', icon: '🎮', name: 'All games', fixed: true },
    { id: 'start', icon: '👀', name: 'What others play' },
    { id: 'together', icon: '🖼️', name: 'Uncover it together' }
  ];
  // The player's own rows come after today's challenges, where they are close and the big game still has a row beside it.
  var ROWS_AFTER = 'daily', ROW = { most: 8, games: 12, name: 24 };
  var ICONS = ['📌', '🚌', '🧸', '🛋️', '☕', '🌙', '⚡', '🧠', '🎉', '👵', '🏖️', '💤'];
  function cleanRows(list) {
    var ids = {};
    return (Array.isArray(list) ? list : []).filter(function (r) {
      if (!r || !/^[a-z0-9]{1,20}$/.test(r.id) || ids[r.id] || !Array.isArray(r.games)) return false;
      return (ids[r.id] = true);
    }).slice(0, ROW.most).map(function (r) {
      return { id: r.id, icon: ICONS.indexOf(r.icon) < 0 ? ICONS[0] : r.icon, name: String(r.name || '').replace(/\s+/g, ' ').trim().slice(0, ROW.name) || 'My games',
        games: r.games.filter(function (g, i, a) { return typeof g === 'string' && a.indexOf(g) === i; }).slice(0, ROW.games) };
    });
  }
  // All parts, with the player's rows in their normal place.
  function parts(rows) {
    var at = PARTS.map(function (p) { return p.id; }).indexOf(ROWS_AFTER) + 1;
    return PARTS.slice(0, at).concat((rows || []).map(function (r) { return { id: 'row-' + r.id, icon: r.icon, name: r.name, row: r }; }), PARTS.slice(at));
  }
  function normal(rows) {
    var all = parts(rows);
    return { order: all.map(function (p) { return p.id; }), off: all.filter(function (p) { return p.off; }).map(function (p) { return p.id; }) };
  }

  // Whatever was saved, made whole: every part once.
  function clean(s, rows) {
    if (!s || !Array.isArray(s.order)) return normal(rows);
    var all = parts(rows), IDS = all.map(function (p) { return p.id; }), part = function (id) { return all[IDS.indexOf(id)]; };
    var order = s.order.filter(function (id, i, a) { return part(id) && a.indexOf(id) === i; }), off = Array.isArray(s.off) ? s.off : [];
    var known = order.slice();
    IDS.forEach(function (id, i) { if (order.indexOf(id) < 0) order.splice(i ? order.indexOf(IDS[i - 1]) + 1 : 0, 0, id); });
    return { order: order, off: order.filter(function (id) { return !part(id).fixed && (known.indexOf(id) < 0 ? part(id).off : off.indexOf(id) >= 0); }) };
  }
  function move(s, from, to) {
    var order = s.order.slice();
    order.splice(to, 0, order.splice(from, 1)[0]);
    return { order: order, off: s.off };
  }
  function toggle(s, id) {
    if (PARTS.some(function (p) { return p.id === id && p.fixed; })) return s;
    return { order: s.order, off: s.off.indexOf(id) < 0 ? s.off.concat(id) : s.off.filter(function (x) { return x !== id; }) };
  }
  // The parts to show, in order. s: what is saved, or null. o.fresh: nothing played yet, so what others play comes right
  // after the big game. o.rows: the player's own rows. o.urgent: parts where something waits for the player: first on the page when they would be missed.
  function plan(s, o) {
    o = o || {};
    var a = clean(s, o.rows), list = a.order.filter(function (id) { return a.off.indexOf(id) < 0; });
    if (!s && o.fresh) { list.splice(list.indexOf('start'), 1); list.splice(list.indexOf('hero') + 1, 0, 'start'); }
    var missed = (o.urgent || []).filter(function (id) { var i = list.indexOf(id); return i < 0 || i > list.indexOf('games'); });
    return missed.concat(list.filter(function (id) { return missed.indexOf(id) < 0; }));
  }

  var api = { PARTS: PARTS, ROW: ROW, ICONS: ICONS, cleanRows: cleanRows, parts: parts, normal: normal, clean: clean, move: move, toggle: toggle, plan: plan };

  // ---------- browser ----------
  api.browser = function (root) {
    var doc = root.document, KEY = 'planner.arrange', ROWS = 'planner.rows', saved = read(), rows = readRows(), listeners = [], onEdit = function () {};
    function $(id) { return doc.getElementById(id); }
    function read() { try { var s = JSON.parse(root.localStorage.getItem(KEY)); return s && Array.isArray(s.order) ? s : null; } catch (e) { return null; } }
    function readRows() { try { return cleanRows(JSON.parse(root.localStorage.getItem(ROWS))); } catch (e) { return []; } }
    function whole() { return clean(saved, rows); }
    function save(s) {
      saved = s;
      try { if (s) root.localStorage.setItem(KEY, JSON.stringify(s)); else root.localStorage.removeItem(KEY); } catch (e) { /* private mode: until the page closes */ }
      changed();
    }
    function changed() { draw(); listeners.forEach(function (f) { f(); }); }

    // null while the player has not arranged anything.
    api.saved = function () { return saved; };
    api.shows = function (id) { return whole().off.indexOf(id) < 0; };
    api.show = function (id) { if (!api.shows(id)) save(toggle(whole(), id)); };
    api.onChange = function (f) { listeners.push(f); };
    api.rows = function () { return rows; };
    // A new row (without an id), a changed one, or with null one that goes away.
    api.saveRow = function (row, id) {
      var next = rows.filter(function (r) { return row || r.id !== id; }).map(function (r) { return row && r.id === id ? Object.assign({}, row, { id: id }) : r; });
      if (row && !id) next = next.concat(Object.assign({}, row, { id: Date.now().toString(36) }));
      rows = cleanRows(next);
      try { root.localStorage.setItem(ROWS, JSON.stringify(rows)); } catch (e) { /* private mode: until the page closes */ }
      changed();
    };
    // f(row): opens the window for a row, or for a new one without it.
    api.onEdit = function (f) { onEdit = f; };

    var EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12q4-7 10-7t10 7q-4 7-10 7T2 12z"/><circle cx="12" cy="12" r="3.200"/><path class="slash" d="M4 20 20 4"/></svg>';
    var PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/></svg>';
    api.PEN = PEN;
    var GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';
    function button(cls, label, svg) {
      var b = doc.createElement('button');
      b.type = 'button'; b.className = cls; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = svg;
      return b;
    }
    function draw() {
      var list = $('arrange-list'), s = whole(), all = parts(rows), at = doc.activeElement, focus = null;
      if (!list || !$('dlg-arrange').open) return;
      if (list.contains(at)) focus = [at.closest('li').getAttribute('data-part'), at.className];
      list.textContent = '';
      s.order.forEach(function (id, i) {
        var p = all.filter(function (x) { return x.id === id; })[0], on = s.off.indexOf(id) < 0, li = doc.createElement('li'), icon = doc.createElement('span'), name = doc.createElement('b');
        li.setAttribute('data-part', id);
        li.className = on ? '' : 'off';
        icon.className = 'set-ic'; icon.textContent = p.icon; icon.setAttribute('aria-hidden', 'true');
        name.textContent = p.name;
        li.appendChild(button('arr-grip', 'Move ' + p.name + ', place ' + (i + 1) + ' of ' + s.order.length, GRIP));
        li.appendChild(icon); li.appendChild(name);
        if (p.row) { li.classList.add('mine'); li.appendChild(button('arr-pen', 'Change ' + p.name, PEN)); }
        if (!p.fixed) {
          var eye = button('arr-eye', 'Show ' + p.name, EYE);
          eye.setAttribute('aria-pressed', String(on));
          li.appendChild(eye);
        }
        list.appendChild(li);
      });
      if (focus) { var f = list.querySelector('[data-part="' + focus[0] + '"] .' + focus[1]); if (f) f.focus(); }
      $('arrange-reset').disabled = !saved;
      $('arrange-new').hidden = rows.length >= ROW.most;
    }

    // Dragging. Until the finger lets go nothing moves in the page itself, only on screen: a phone would drop the drag.
    var drag = null;
    function grab(e) {
      var grip = e.target.closest('.arr-grip');
      if (!grip || drag || e.button) return;
      var list = $('arrange-list'), rows = [].slice.call(list.children), li = grip.closest('li'), box = $('dlg-arrange');
      drag = { id: e.pointerId, rows: rows, from: rows.indexOf(li), to: rows.indexOf(li), y: e.clientY, now: e.clientY, scroll: box.scrollTop, box: box,
        at: rows.map(function (r) { return { top: r.offsetTop, h: r.offsetHeight }; }) };
      drag.gap = rows.length > 1 ? drag.at[1].top - drag.at[0].top - drag.at[0].h : 0;
      try { grip.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
      list.classList.add('moving'); li.classList.add('held');
      drag.timer = root.setInterval(edge, 16);
    }
    function follow() {
      var d = drag, me = d.at[d.from], last = d.at[d.at.length - 1];
      var dy = d.now - d.y + d.box.scrollTop - d.scroll;
      dy = Math.max(d.at[0].top - me.top, Math.min(last.top + last.h - me.h - me.top, dy));
      d.to = d.from;
      d.at.forEach(function (r, i) {
        var mid = r.top + r.h / 2;
        if (i > d.from && me.top + me.h + dy > mid) d.to = i;
        if (i < d.from && me.top + dy < mid) d.to = Math.min(d.to, i);
      });
      d.rows.forEach(function (r, i) {
        var by = i === d.from ? dy : i > d.from && i <= d.to ? -me.h - d.gap : i < d.from && i >= d.to ? me.h + d.gap : 0;
        r.style.transform = by ? 'translateY(' + by + 'px)' : '';
      });
    }
    // Near the top or the bottom the list scrolls along.
    function edge() {
      var r = drag.box.getBoundingClientRect(), up = r.top + 110 - drag.now, down = drag.now - (r.bottom - 60), was = drag.box.scrollTop;
      if (Math.abs(drag.now - drag.y) < 8 || (up <= 0 && down <= 0)) return;
      drag.box.scrollTop += up > 0 ? -Math.min(9, 1 + up / 8) : Math.min(9, 1 + down / 8);
      if (drag.box.scrollTop !== was) follow();
    }
    function drop(e, keep) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag;
      drag = null;
      root.clearInterval(d.timer);
      $('arrange-list').classList.remove('moving');
      d.rows.forEach(function (r) { r.style.transform = ''; r.classList.remove('held'); });
      if (keep && d.to !== d.from) save(move(whole(), d.from, d.to));
    }

    root.addEventListener('storage', function (e) { if (e.key === KEY || e.key === ROWS || e.key === null) { saved = read(); rows = readRows(); changed(); } });
    doc.addEventListener('DOMContentLoaded', function () {
      var list = $('arrange-list');
      if (!list) return;
      $('btn-arrange').addEventListener('click', function () { $('dlg-arrange').showModal(); draw(); $('dlg-arrange').scrollTop = 0; });
      $('dlg-arrange').addEventListener('click', function (e) { if (e.target === this) this.close(); });
      $('arrange-reset').addEventListener('click', function () { save(null); $('dlg-arrange').scrollTop = 0; });
      $('arrange-new').addEventListener('click', function () { onEdit(null); });
      list.addEventListener('click', function (e) {
        var b = e.target.closest('.arr-eye, .arr-pen'), id = b && b.closest('li').getAttribute('data-part');
        if (!b) return;
        if (b.classList.contains('arr-eye')) save(toggle(whole(), id));
        else onEdit(rows.filter(function (r) { return 'row-' + r.id === id; })[0]);
      });
      list.addEventListener('keydown', function (e) {
        var grip = e.target.closest('.arr-grip'), by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
        if (!grip || !by || drag) return;
        e.preventDefault();
        var s = whole(), from = s.order.indexOf(grip.closest('li').getAttribute('data-part')), to = from + by;
        if (to >= 0 && to < s.order.length) save(move(s, from, to));
      });
      list.addEventListener('pointerdown', grab);
      doc.addEventListener('pointermove', function (e) { if (drag && e.pointerId === drag.id) { drag.now = e.clientY; follow(); } });
      doc.addEventListener('pointerup', function (e) { drop(e, true); });
      doc.addEventListener('pointercancel', function (e) { drop(e, false); });
    });
  };
  return api;
});
