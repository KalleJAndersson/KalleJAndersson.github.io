/* A game controller for the arcade page (Steam Deck, Xbox, PlayStation...). Nothing to call, no text on the page.
 *
 *   D-pad or left stick   goes to the nearest button or game in that direction, and scrolls there
 *   A                     presses it. In a menu of choices (select): the next choice
 *   B                     closes the open dialog. On a page beside the arcade without one: back to the arcade
 *   X                     the heart of the marked game
 *   L1, R1                the part of the page before or after
 *   Start                 settings
 *   right stick           scrolls
 *
 * The games have their own file for this, shared/controls.js in the site repo: there a stick also moves a pointer. The pages
 * beside the arcade (cabin, squads, duels...) load this one from planner/js/pad.js, which is copied there by itself.
 * Rules without the page: near, go, still. Tests: node tests/pad.test.js */
(function (root) {
  'use strict';

  // How far b is from a when going (dx, dy), or Infinity when it lies another way. a and b: { l, t, r, b } edges.
  function near(a, b, dx, dy) {
    var gap = dx > 0 ? b.l - a.r : dx < 0 ? a.l - b.r : dy > 0 ? b.t - a.b : a.t - b.b;
    if (gap < -8) return Infinity;
    var side = dx ? Math.max(0, b.t - a.b, a.t - b.b) : Math.max(0, b.l - a.r, a.l - b.r);
    // Sideways within the same row, or just beside it; up and down may shift further to the side.
    if (dx && side > 60) return Infinity;
    var off = dx ? Math.abs(b.t + b.b - a.t - a.b) / 2 : Math.abs(b.l + b.r - a.l - a.r) / 2;
    return Math.max(0, gap) + side * (dx ? 8 : 2) + off * 0.2;
  }
  // The number in list (of edges) to go to, or -1.
  function go(from, list, dx, dy) {
    var best = -1, far = Infinity;
    list.forEach(function (q, i) { var d = near(from, q, dx, dy); if (d < far) { far = d; best = i; } });
    return best;
  }
  // The way a stick is held, as a D-pad: one direction at a time, and nothing near the middle.
  function still(x, y) {
    if (Math.hypot(x, y) < 0.5) return [0, 0];
    return Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)];
  }
  var api = { near: near, go: go, still: still, edges: edges, things: things };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  root.Pad = api;
  var doc = root.document, html = doc.documentElement;
  var WHAT = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[tabindex="0"]';
  var last = null, was = null, since = 0, moved = false, wait = 0, running = false, looked = 0;

  function dialog() {
    var open = [].slice.call(doc.querySelectorAll('dialog[open]'));
    return open.filter(function (d) { return d.contains(doc.activeElement); }).pop() || open.pop() || null;
  }
  function edges(el) { var r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }
  function things() {
    var hearts = !dialog();
    return [].filter.call((dialog() || doc).querySelectorAll(WHAT), function (el) {
      if (el.disabled || el.tabIndex < 0 && !/^(A|BUTTON)$/.test(el.tagName) || hearts && el.classList.contains('heart')) return false;
      var r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.right < 0 || r.left > root.innerWidth && !el.closest('[class*=row]')) return false;
      // Under an open card or panel?
      var x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, at = x > 0 && y > 0 && x < root.innerWidth && y < root.innerHeight && doc.elementFromPoint(x, y);
      if (at && at !== el && !el.contains(at) && !at.contains(el) && !(el.parentElement && el.parentElement.tagName === 'LABEL')) return false;
      var s = root.getComputedStyle(el); return s.visibility !== 'hidden' && s.pointerEvents !== 'none' && +s.opacity > 0.05;
    });
  }
  function name(el) { return el.tagName + (el.id || '') + (el.getAttribute('href') || '') + (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40); }
  function mark(el) {
    html.classList.add('vb-pad');
    el.focus({ preventScroll: true, focusVisible: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    keep(el);
  }
  function keep(el) { var e = edges(el), y = root.scrollY; last = { name: name(el), l: e.l, r: e.r, t: e.t + y, b: e.b + y, dlg: dialog() }; }
  // The marked thing. The page draws its parts anew now and then: then the same one, or the one in its place.
  function marked(list) {
    var a = doc.activeElement; if (list.indexOf(a) >= 0) return a;
    if (!last || last.dlg !== dialog()) return null;
    var y = root.scrollY, x = (last.l + last.r) / 2, m = (last.t + last.b) / 2 - y, best = null, far = Infinity;
    list.forEach(function (el) {
      var e = edges(el), d = Math.hypot((e.l + e.r) / 2 - x, (e.t + e.b) / 2 - m) - (name(el) === last.name ? 1e5 : 0);
      if (d < far) { far = d; best = el; }
    });
    return best;
  }
  function first(list) {
    var hero = doc.querySelector('#hero a[href]'), h = root.innerHeight;
    function seen(el) { var e = edges(el); return e.t >= 0 && e.b <= h + 4; }
    if (hero && list.indexOf(hero) >= 0 && seen(hero)) return hero;
    return list.filter(function (el) { return seen(el) && !el.closest('header,.ta-tab'); })[0] || list.filter(seen)[0] || list[0];
  }

  function walk(dx, dy) {
    var list = things(); if (!list.length) return;
    var a = marked(list); if (!a || !html.classList.contains('vb-pad') && a !== doc.activeElement) { mark(first(list)); return; }
    var others = list.filter(function (el) { return el !== a && !a.contains(el) && !el.contains(a); });
    var i = go(edges(a), others.map(edges), dx, dy);
    if (i >= 0) mark(others[i]); else { if (a !== doc.activeElement) mark(a); if (dy) scroll(dy * 160); }
  }
  // The part of the page before or after: its first button.
  function part(way) {
    var list = things(), a = marked(list), here = a && a.closest('section,header,dialog,h2'), parts = [], firsts = [];
    list.forEach(function (el) { var p = el.closest('section,header,dialog'); if (parts.indexOf(p) < 0) { parts.push(p); firsts.push(el); } });
    var order = parts.map(function (p, i) { return { p: p, el: firsts[i], y: edges(firsts[i]).t }; }).sort(function (q, r) { return q.y - r.y; });
    var at = order.map(function (o) { return o.p; }).indexOf(here), to = order[at < 0 ? 0 : at + way]; if (to) mark(to.el);
  }
  function press() {
    var list = things(), a = marked(list); if (!a) { if (list.length) mark(first(list)); return; }
    keep(a);
    if (a.tagName === 'SELECT') {
      var i = a.selectedIndex, n = a.options.length, k; for (k = 1; k <= n; k++) if (!a.options[(i + k) % n].disabled && !a.options[(i + k) % n].hidden) break;
      a.selectedIndex = (i + k) % n; ['input', 'change'].forEach(function (t) { a.dispatchEvent(new Event(t, { bubbles: true })); });
    } else if (/^(TEXTAREA|INPUT)$/.test(a.tagName) && !/^(checkbox|radio|button|submit)$/.test(a.type)) a.focus();
    else a.click();
  }
  function heart() {
    var a = marked(things()), up = a, h = null, n;
    for (n = 0; up && n < 4 && !h; n++) { up = up.parentElement; h = up && up.querySelector('.heart'); if (h && up.querySelectorAll('.heart').length > 1) h = null; }
    if (h) h.click();
  }
  function back() {
    var d = dialog();
    (doc.activeElement || doc.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    if (d) { if (d.open && d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); return; }
    var way = [].filter.call(doc.querySelectorAll('a[href*="/arcade/"]'), function (a) { return a.getClientRects().length; })[0];
    if (doc.getElementById('planner')) return;
    if (way) way.click(); else root.location.href = 'https://peasant-s-bargain.github.io/arcade/';
  }
  function scroll(dy) { var d = dialog(); (d && d.scrollHeight > d.clientHeight + 4 ? d : doc.scrollingElement || html).scrollTop += dy; }

  function pad() { var l = root.navigator.getGamepads ? root.navigator.getGamepads() : [], i; for (i = 0; i < l.length; i++) if (l[i] && l[i].connected !== false) return l[i]; return null; }
  function tick(now) {
    var g = pad(); if (!g) { running = false; return; }
    root.requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - since) / 1000 || 0), b = [], i; since = now;
    for (i = 0; i < 17; i++) b[i] = !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
    // A button still held down from the page before is not for this one.
    if (!was) was = now < 1500 ? b : [];
    function hit(n) { return b[n] && !was[n]; }
    var x = (b[15] ? 1 : 0) - (b[14] ? 1 : 0), y = (b[13] ? 1 : 0) - (b[12] ? 1 : 0), s = still(g.axes[0] || 0, g.axes[1] || 0), r = g.axes[3] || 0;
    if (!x && !y) { x = s[0]; y = s[1]; }
    if (x || y) { if ((wait -= dt) <= 0) { wait = moved ? 0.14 : 0.36; moved = true; walk(y ? 0 : x, y); } } else { wait = 0; moved = false; }
    if (Math.abs(r) > 0.2) scroll(r * Math.abs(r) * 1500 * dt);
    if (hit(0)) press(); else if (hit(1)) back(); else if (hit(2)) heart(); else if (hit(4)) part(-1); else if (hit(5)) part(1);
    else if (hit(9)) { var set = doc.getElementById('btn-settings'); if (set && !dialog()) set.click(); }
    // Drawn anew while it was marked: mark it again.
    if (now - looked > 300 && html.classList.contains('vb-pad')) { looked = now; if (last && doc.activeElement === doc.body) { var a = marked(things()); if (a) a.focus({ preventScroll: true, focusVisible: true }); } }
    was = b;
  }
  function begin() { if (running || !pad()) return; running = true; root.requestAnimationFrame(tick); }

  var css = doc.createElement('style');
  css.textContent = 'html.vb-pad :focus{outline:4px solid #ffd34d!important;outline-offset:3px!important;box-shadow:0 0 0 3px #2b2350!important}html.vb-pad :is(a,button,input,select,summary,[tabindex]){scroll-margin:90px 24px}';
  (doc.head || html).appendChild(css);
  ['pointerdown', 'wheel', 'keydown'].forEach(function (t) { root.addEventListener(t, function (e) { if (e.isTrusted) html.classList.remove('vb-pad'); }, { passive: true, capture: true }); });
  root.addEventListener('gamepadconnected', begin);
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', begin); else begin();
})(typeof self !== 'undefined' ? self : this);
