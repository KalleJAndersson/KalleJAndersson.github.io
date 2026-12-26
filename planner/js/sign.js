// The neon sign at the top of the arcade (Kalle, 26 Dec 2026): "Clemenger's Arcade" instead of "VB Arcade", in a colour and
// a style the player picks. Tap the sign, or "Your sign" in the settings, to change it. Drawn in css/mine.css.
// Everybody has their name on it from the start, also one they were given ("The Sleepy Player"), so the banner does not say
// "You are playing as ..." too (Kalle, 26 Dec 2026). That line is back for a player who takes the name off the sign.
// Some signs are earned with Hall of Fame points, like the looks (js/look.js): one that was earned stays.
// Saved on this phone only, as "planner.sign" { style, colour, name: false when it says "VB Arcade" }. Loaded right after the banner, so the
// sign is there when the page is drawn.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.ArcadeSign = api; api.browser(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- rules (no DOM) ----------
  // points: what it costs. own: the sign has its own colours, so there is none to pick.
  var SIGNS = [
    { id: 'classic', name: 'Classic' },
    { id: 'diner', name: 'Diner' },
    { id: 'pixel', name: 'Pixels' },
    { id: 'bulbs', name: 'Show time', points: 25 },
    { id: 'motel', name: 'Motel', points: 100 },
    { id: 'disco', name: 'Disco', points: 300 },
    { id: 'rainbow', name: 'Rainbow', points: 600, own: true },
    { id: 'jackpot', name: 'Jackpot', points: 1500, own: true }
  ];
  var COLOURS = [
    { id: 'pink', name: 'Pink', at: '#ff3fa4' }, { id: 'red', name: 'Red', at: '#ff4040' }, { id: 'orange', name: 'Orange', at: '#ff8a1f' }, { id: 'yellow', name: 'Yellow', at: '#ffd42e' },
    { id: 'green', name: 'Green', at: '#35f07f' }, { id: 'cyan', name: 'Turquoise', at: '#22e0ff' }, { id: 'blue', name: 'Blue', at: '#4f83ff' }, { id: 'purple', name: 'Purple', at: '#b660ff' }
  ];
  function find(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  // Whatever was saved, made whole. points: the most the player has had; a sign that is not earned is not shown.
  function clean(s, points) {
    s = s && typeof s === 'object' ? s : {};
    var sign = find(SIGNS, s.style);
    return {
      style: sign && !(sign.points > (points || 0)) ? sign.id : 'classic',
      colour: find(COLOURS, s.colour) ? s.colour : 'pink',
      name: s.name !== false
    };
  }
  function named(s, name) { return !!name && s.name; }
  function words(s, name) { return named(s, name) ? name + (/[sxz]$/i.test(name) ? '’' : '’s') + ' Arcade' : 'VB Arcade'; }

  var api = { SIGNS: SIGNS, COLOURS: COLOURS, clean: clean, named: named, words: words };

  // ---------- browser ----------
  api.browser = function (root) {
    var doc = root.document, KEY = 'planner.sign', name = get('lb.name');
    var EXTRA = {
      motel: '<svg class="sign-arrow" viewBox="0 0 64 40" aria-hidden="true"><path d="M4 13h32V4l22 16-22 16v-9H4z"/><path class="in" d="M12 20h30"/></svg>',
      jackpot: '<svg class="sign-crown" viewBox="0 0 48 36" aria-hidden="true"><path d="M5 30 2 9l12 9L24 3l10 15 12-9-3 21z"/><circle cx="24" cy="23" r="3"/></svg>'
    };
    function $(id) { return doc.getElementById(id); }
    function get(k) { try { return root.localStorage.getItem(k) || ''; } catch (e) { return ''; } }
    function points() { return Number(get('planner.points')) || 0; }
    function read() { var s = null; try { s = JSON.parse(get(KEY)); } catch (e) { /* the usual one */ } return clean(s, points()); }
    var now = read();
    function save(part) {
      now = clean(Object.assign({}, now, part), points());
      try { root.localStorage.setItem(KEY, JSON.stringify(now)); } catch (e) { /* private mode: until the page closes */ }
      draw();
    }

    function make(tag, s, text) {
      var b = doc.createElement(tag), t = doc.createElement('span');
      b.className = 'sign';
      b.setAttribute('data-sign', s.style);
      b.style.setProperty('--neon', find(COLOURS, s.colour).at);
      if (EXTRA[s.style]) b.innerHTML = EXTRA[s.style];
      t.className = 'sign-text'; t.textContent = text;
      b.insertBefore(t, s.style === 'motel' ? b.firstChild : null);
      return b;
    }
    // As large as there is room for: names are long and short.
    function fit(sign) {
      var t = sign.querySelector('.sign-text'), room;
      sign.style.fontSize = '';
      room = sign.parentNode.clientWidth;
      if (!room) return;
      var wide = sign.offsetWidth, size = parseFloat(root.getComputedStyle(sign).fontSize);
      if (wide <= room) return;
      var rest = wide - t.offsetWidth; // the frame does not shrink
      sign.style.fontSize = Math.max(9, Math.floor(size * (room - rest) / t.offsetWidth * 10) / 10) + 'px';
    }
    function fitAll() { [].forEach.call(doc.querySelectorAll('.sign'), fit); }

    var shown = '';
    function draw() {
      var h = $('sign'), text = words(now, name), key = JSON.stringify([now, text]);
      if (h && key !== shown) {
        shown = key;
        var b = make('button', now, text);
        b.type = 'button'; b.id = 'btn-sign'; b.title = 'Change your sign';
        b.classList.add('lit'); // flickers once, as it is switched on
        h.textContent = '';
        h.appendChild(b);
        h.closest('.topbar').classList.toggle('named', named(now, name));
        b.addEventListener('click', open);
        fit(b);
      }
      drawWindow();
    }
    // The name was changed, or the games knew the player by another one.
    api.name = function (n) { name = n; draw(); };
    api.redraw = function () { now = read(); draw(); };

    function open() { $('dlg-sign').showModal(); drawWindow(); $('dlg-sign').scrollTop = 0; }
    function drawWindow() {
      if (!$('dlg-sign') || !$('dlg-sign').open) return;
      var at = doc.activeElement, focus = at && at.getAttribute('data-sign-to'), has = points(), text = words(now, name);
      var big = $('sign-now');
      big.textContent = '';
      big.appendChild(make('span', now, text));
      $('sign-name').hidden = !name;
      $('sign-name').setAttribute('aria-checked', String(named(now, name)));
      var row = $('sign-colours'), own = find(SIGNS, now.style).own;
      row.hidden = !!own;
      row.textContent = '';
      COLOURS.forEach(function (c) {
        var b = doc.createElement('button');
        b.type = 'button'; b.className = 'sign-colour'; b.title = c.name; b.setAttribute('aria-label', c.name);
        b.setAttribute('aria-pressed', String(now.colour === c.id)); b.setAttribute('data-sign-to', 'c-' + c.id);
        b.style.setProperty('--neon', c.at);
        b.addEventListener('click', function () { save({ colour: c.id }); });
        row.appendChild(b);
      });
      var grid = $('sign-grid');
      grid.textContent = '';
      SIGNS.forEach(function (x) {
        var b = doc.createElement('button'), pic = doc.createElement('span'), title = doc.createElement('b'), ok = !(x.points > has);
        b.type = 'button'; b.className = 'look-card'; b.setAttribute('data-sign-to', x.id); b.setAttribute('aria-pressed', String(now.style === x.id));
        pic.className = 'sign-pic'; pic.setAttribute('aria-hidden', 'true');
        pic.appendChild(make('span', { style: x.id, colour: now.colour }, 'Arcade'));
        title.textContent = x.name;
        b.appendChild(pic); b.appendChild(title);
        if (x.points) {
          var cost = doc.createElement('small');
          cost.textContent = ok ? '🏆 ' + x.points + ' points' : '🔒 ' + has + ' / ' + x.points + ' points';
          b.appendChild(cost);
          if (ok) cost.className = 'look-paid';
          else {
            var bar = doc.createElement('i');
            bar.className = 'look-bar'; bar.style.setProperty('--full', Math.round(100 * has / x.points) + '%');
            b.appendChild(bar);
          }
        }
        b.disabled = !ok;
        b.addEventListener('click', function () { save({ style: x.id }); });
        grid.appendChild(b);
      });
      fitAll();
      var back = focus && $('dlg-sign').querySelector('[data-sign-to="' + focus + '"]');
      if (back) back.focus();
    }

    root.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) api.redraw(); });
    root.addEventListener('resize', fitAll);
    // The points come into the banner later than the sign.
    if (root.ResizeObserver && $('sign')) new root.ResizeObserver(function () { fitAll(); }).observe($('sign'));
    // The letters of a sign come a moment after the page.
    if (doc.fonts && doc.fonts.addEventListener) doc.fonts.addEventListener('loadingdone', fitAll);
    root.addEventListener('load', fitAll);
    doc.addEventListener('DOMContentLoaded', function () {
      fitAll();
      if (!$('btn-your-sign')) return;
      $('btn-your-sign').addEventListener('click', open);
      $('dlg-sign').addEventListener('click', function (e) { if (e.target === this) this.close(); });
      $('sign-name').addEventListener('click', function () { save({ name: !named(now, name) }); });
    });
    draw();
  };
  return api;
});
