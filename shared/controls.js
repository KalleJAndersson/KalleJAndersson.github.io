/* Keyboard and game controller for every game, for the computer versions. No text on the page, nothing to call.
 *
 * Keyboard, only while a menu is up (a big Play, Next, Again... button can be pressed):
 *   Enter or Space  the main button, or the one that is marked     Arrows  mark another button
 *   Esc             the back, close or pause button that is showing (also during play)
 * A game that uses a key itself comes first: if it called preventDefault or its screen changed, nothing more happens.
 *
 * Controller (Steam Deck, Xbox, PlayStation...):
 *   menus           D-pad or left stick marks a button, A presses it, B goes back (from a start screen: to the arcade), Start is the main button or pause
 *   play            left stick moves a pointer and A presses and drags with it, as a finger would. The right stick scrolls.
 *   <html data-pad="keys">   for games steered with the arrow keys: the left stick is the arrow keys and A is Space;
 *                   there the right stick moves the pointer and R1 or R2 presses
 *   D-pad           always the arrow keys during play
 *
 * Tests: node shared/tests/controls.test.js */
(function (root) {
  'use strict';
  var GO = /^[^a-z0-9]*(play|start|begin|go\b|again|next|continue|resume|ready|new game|try|one more|let.?s|got it|ok\b|open|spela|starta|börja|igen|nästa|fortsätt|kör)/i;
  var GOID = /^(play|start|begin|again|next|resume|go|retry|cont)(Btn|Button)?$/i;
  var NOT = /leader|share|quit|home|menu|mute|sound|how to|close|settings|reset|restart|start over|börja om|test|[↺↻⟲]|bin(Btn)?$/i;
  var ALSO = /(^|\s)(qs-go|lvl|level|shell-btn|diff|newBtn|freeBtn|classicBtn|btn-splash|go-alone)(\s|$)/;      // menus without a Play button: levels and kinds of rounds
  var BACK = /(^|[^a-z])(back|close|cancel|quit|resume|pause|menu|stäng|tillbaka|paus)([^a-z]|$)/i;

  // The next button in a direction: nearest first, sideways distance counts double. from and list: { x, y } middles.
  function next(from, list, dx, dy) {
    var best = null, far = Infinity;
    list.forEach(function (q) {
      var x = q.x - from.x, y = q.y - from.y, on = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx);
      if (on < 4 || off > on * 3) return;
      if (on + off * 2 < far) { far = on + off * 2; best = q; }
    });
    return best;
  }
  // A stick position with a still middle, slow near it and quick at the edge.
  function stick(x, y) {
    var d = Math.hypot(x, y); if (d < 0.18) return { x: 0, y: 0 };
    var k = Math.min(1, (d - 0.18) / 0.77); k = k * k * 0.75 + k * 0.25; return { x: x / d * k, y: y / d * k };
  }
  var api = { next: next, stick: stick, GO: GO, BACK: BACK };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Controls = api;

  var doc = root.document, html = doc.documentElement;
  function z() { return root.BigScreen && root.BigScreen.z || 1; }
  function name(el) { return (el.getAttribute('aria-label') || el.innerText || el.title || '').trim(); }

  // ---------- which buttons can be pressed right now ----------
  function buttons() {
    var out = [], w = root.innerWidth, h = root.innerHeight;
    Array.prototype.forEach.call(doc.querySelectorAll('button,a[href],summary,input:not([type=hidden]),select,[role=button],[tabindex="0"]'), function (el) {
      if (el.disabled) return;
      var r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8) return;
      var x = r.left + r.width / 2, y = r.top + r.height / 2, s;
      if (x < 0 || x > w) return;
      s = root.getComputedStyle(el); if (s.visibility === 'hidden' || +s.opacity < 0.2 || s.pointerEvents === 'none') return;
      if (y > 0 && y < h) { var at = doc.elementFromPoint(x, y); if (!at || !(at === el || el.contains(at) || at.contains(el) && at.tagName === 'LABEL')) return; }
      out.push({ el: el, x: x, y: y, seen: y > 0 && y < h, area: r.width * r.height });
    });
    return out;
  }
  // The big button of the menu that is up, or null during play.
  function main(list) {
    var best = null, top = 0;
    list.forEach(function (q) {
      var t = name(q.el), id = q.el.id || ''; if (q.el.tagName === 'A' || !q.seen || q.area < 1500 || NOT.test(t + ' ' + id)) return;
      var v = GOID.test(id) || GO.test(t) ? q.area : ALSO.test(id + ' ' + q.el.className) ? q.area / 1000 : 0; if (v > top) { top = v; best = q; }
    });
    return best;
  }
  function sign() { return buttons().map(function (q) { return q.el.id + name(q.el).slice(0, 12); }).join('|'); }
  function typing(el) { return !!el && (/^(TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable || el.tagName === 'INPUT' && !/^(button|checkbox|radio|submit)$/.test(el.type)); }
  function marked(list) { var a = doc.activeElement; return list.filter(function (q) { return q.el === a; })[0] || null; }
  function mark(el) { html.classList.add('vb-keys'); el.focus({ preventScroll: true }); if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }

  function walk(dx, dy) {
    var list = buttons(), m = main(list); if (!m) return false;
    var a = marked(list); if (!a) { mark(m.el); return true; }
    var to = next(a, list, dx, dy); if (to) mark(to.el); return true;
  }
  function press() {
    var list = buttons(), m = main(list), a = marked(list); if (!m) return false;
    (a || m).el.click(); return true;
  }
  function back() {
    var best = buttons().filter(function (q) { return q.seen && q.el.tagName !== 'A' && (BACK.test(name(q.el)) || BACK.test((q.el.id + ' ' + q.el.className).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ')) || /^[✕×✖☰⏸‖←]$/.test(name(q.el))); });
    // what lies on top comes last in the page
    if (best.length) best[best.length - 1].el.click(); return !!best.length;
  }

  // ---------- keyboard ----------
  var ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  root.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && !ARROW[e.key] || typing(e.target)) return;
    var a = ARROW[e.key], go = e.key === 'Enter' || e.key === ' ', esc = e.key === 'Escape'; if (!a && !go && !esc) return;
    if (go && e.target !== doc.body && e.target !== html && e.target.matches && e.target.matches('button,a,summary,input,[role=button]')) return;      // the browser presses it
    if (!esc && !main(buttons())) return;
    var was = sign();
    setTimeout(function () {      // after the game's own keys
      if (e.defaultPrevented && !a || sign() !== was) return;
      if (a) walk(a[0], a[1]); else if (go) press(); else back();
    }, 0);
  }, true);
  // A button pressed with the mouse lets go of the keyboard, so that Space in the game does not press it again.
  root.addEventListener('click', function (e) {
    html.classList.toggle('vb-keys', !e.detail && html.classList.contains('vb-keys'));
    var b = e.detail && e.target.closest && e.target.closest('button,summary,[role=button]'); if (b && doc.activeElement === b) b.blur();
  });
  function style() {
    var s = doc.createElement('style');
    s.textContent = 'html.vb-keys :focus{outline:4px solid #ffd34d!important;outline-offset:3px!important;box-shadow:0 0 0 3px #2b2350!important}' +
      '#vb-pad{position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;box-sizing:border-box;border:4px solid #fff;background:rgba(255,211,77,.35);box-shadow:0 0 0 3px #2b2350;pointer-events:none;z-index:2147483647;display:none}#vb-pad.down{background:#ffd34d;width:28px;height:28px;margin:-14px 0 0 -14px}';
    (doc.head || html).appendChild(s);
  }
  style();

  // ---------- controller ----------
  var ID = 7701, at = null, dot = null, held = null, cap = null, was = null, keys = {}, last = 0, wait = 0, running = false, free = false;
  // The pointer of the controller is not a real one, so the page's own capture has to be done here.
  if (root.Element && Element.prototype.setPointerCapture) ['setPointerCapture', 'releasePointerCapture', 'hasPointerCapture'].forEach(function (n) {
    var old = Element.prototype[n];
    Element.prototype[n] = function (id) { if (id !== ID) return old.call(this, id); if (n[0] === 's') cap = this; else if (n[0] === 'h') return cap === this; else cap = null; };
  });
  function under() { return doc.elementFromPoint(at.x, at.y) || doc.body; }
  function fire(type, el, on) {
    var p = /^pointer/.test(type), o = { bubbles: true, cancelable: true, composed: true, view: root, clientX: at.x * z(), clientY: at.y * z(), button: type === 'pointermove' ? -1 : 0, buttons: on ? 1 : 0, detail: type === 'click' ? 1 : 0 };
    if (p) { o.pointerId = ID; o.pointerType = 'mouse'; o.isPrimary = true; o.pressure = on ? 0.5 : 0; } else o.button = 0;
    return el.dispatchEvent(new (p ? root.PointerEvent : root.MouseEvent)(type, o));
  }
  function show(on) { if (!dot) { dot = doc.createElement('div'); dot.id = 'vb-pad'; dot.setAttribute('aria-hidden', 'true'); doc.body.appendChild(dot); } dot.style.display = on ? 'block' : 'none'; }
  function place() { dot.style.transform = 'translate(' + at.x + 'px,' + at.y + 'px)'; dot.className = held ? 'down' : ''; }
  function drag() { var el = held && cap || under(); fire('pointermove', el, !!held); if (!held || !held.stopped) fire('mousemove', el, !!held); if (held && held.range) slide(); }
  function slide() { var r = held.el, b = r.getBoundingClientRect(), lo = +(r.min || 0), hi = +(r.max || 100); r.value = lo + (hi - lo) * Math.max(0, Math.min(1, (at.x - b.left) / b.width)); r.dispatchEvent(new Event('input', { bubbles: true })); }
  function down() { if (held) return; var el = under(); held = { el: el, range: el.type === 'range' }; held.stopped = !fire('pointerdown', el, true); if (!held.stopped) fire('mousedown', el, true); if (held.range) slide(); }
  function up() {
    if (!held) return; var h = held, el = cap || under(), over = under(); held = null; fire('pointerup', el, false); if (!h.stopped) fire('mouseup', el, false); cap = null;
    if (h.range) h.el.dispatchEvent(new Event('change', { bubbles: true }));
    // a click belongs to whatever both the press and the release were inside
    var c = h.el; while (c && !c.contains(over)) c = c.parentElement; if (c) fire('click', c, false);
  }
  function key(k, on) {
    if (!!keys[k] === on) return; keys[k] = on;
    var el = doc.activeElement && doc.contains(doc.activeElement) ? doc.activeElement : doc.body;
    el.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: k === ' ' ? 'Space' : k, bubbles: true, cancelable: true }));
  }
  function scroll(dy) { var el = under(); while (el && el !== html && !(el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(root.getComputedStyle(el).overflowY))) el = el.parentElement; (el || doc.scrollingElement || html).scrollTop += dy; }
  function pad() { var l = root.navigator.getGamepads ? root.navigator.getGamepads() : [], i; for (i = 0; i < l.length; i++) if (l[i] && l[i].connected !== false) return l[i]; return null; }

  function tick(now) {
    var g = pad(); if (!g) { running = false; up(); Object.keys(keys).forEach(function (k) { key(k, false); }); show(false); return; }
    root.requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - last) / 1000 || 0), b = [], i; last = now; for (i = 0; i < 17; i++) b[i] = !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
    if (!was) was = now < 1500 ? b : [];      // a button still held down from the arcade is not for the game
    function hit(n) { return b[n] && !was[n]; }
    var s = stick(g.axes[0] || 0, g.axes[1] || 0), r = stick(g.axes[2] || 0, g.axes[3] || 0), steer = html.getAttribute('data-pad') === 'keys';
    var x = (b[15] ? 1 : 0) - (b[14] ? 1 : 0), y = (b[13] ? 1 : 0) - (b[12] ? 1 : 0), any = b.some(Boolean) || s.x || s.y || r.y;
    if (!any && !was.some(Boolean) && !Object.keys(keys).some(function (k) { return keys[k]; })) { was = b; wait = 0; return; }
    if (!at) at = { x: root.innerWidth / 2, y: root.innerHeight / 2 };
    var p = steer ? r : s, hold = steer ? b[5] || b[7] : b[0], tap = hold && !(steer ? was[5] || was[7] : was[0]);
    if (r.y && !steer) scroll(r.y * 900 * dt);
    // Is a menu up? Looking is slow, so only now and then while something is pressed.
    if (hit(0) || hit(9) || hit(1) || tap || x || y || p.x || p.y || s.x || s.y) { if (now - tick.at > 250 || hit(0) || hit(9)) { tick.at = now; tick.menu = !!main(buttons()); } }
    var menu = tick.menu && !held;
    if (menu) {
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].forEach(function (k) { key(k, false); }); free = false; show(false);
      if (!x && !y && Math.hypot(s.x, s.y) > 0.25) { if (Math.abs(s.x) > Math.abs(s.y)) x = Math.sign(s.x); else y = Math.sign(s.y); }
      if (x || y) { if ((wait -= dt) <= 0) { wait = tick.moved ? 0.16 : 0.38; tick.moved = true; walk(y ? 0 : x, y); } } else { wait = 0; tick.moved = false; }
      if (hit(0)) { press(); tick.at = 0; } else if (hit(9)) { var m = main(buttons()); if (m) m.el.click(); tick.at = 0; }
    } else {
      if (steer) { if (Math.abs(s.x) > 0.2) x = Math.sign(s.x); if (Math.abs(s.y) > 0.2) y = Math.sign(s.y); }
      if (p.x || p.y) { free = true; at.x = Math.max(1, Math.min(root.innerWidth - 2, at.x + p.x * 1150 * dt)); at.y = Math.max(1, Math.min(root.innerHeight - 2, at.y + p.y * 1150 * dt)); }
      key('ArrowLeft', x < 0); key('ArrowRight', x > 0); key('ArrowUp', y < 0); key('ArrowDown', y > 0);
      if (steer) key(' ', b[0]);
      if (free || hold || held) { show(true); if (p.x || p.y) drag(); if (tap) down(); if (!hold && held) up(); place(); }
      if (hit(9)) back();
    }
    if (hit(1)) {
      var home = doc.querySelector('.ta-tab'), way = home && !home.hidden && buttons().some(function (q) { return q.el === home; });      // shared/toarcade.js: only on a start screen, and not under a dialog
      if (way) home.click(); else { key('Escape', true); key('Escape', false); }      // the keyboard part above presses the back button
    }
    was = b;
  }
  tick.at = 0; tick.menu = false;
  function begin() { if (running || !pad()) return; running = true; last = 0; root.requestAnimationFrame(tick); }
  root.addEventListener('gamepadconnected', begin);
  root.addEventListener('blur', function () { up(); });
  root.addEventListener('mousemove', function (e) { if (e.isTrusted && dot && (e.movementX || e.movementY)) { free = false; show(false); } }, true);
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', begin); else begin();
})(typeof self !== 'undefined' ? self : this);
