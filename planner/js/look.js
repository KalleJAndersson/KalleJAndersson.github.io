// The looks of the arcade and its ⚙️ settings. What is chosen lives in js/settings.js (VBSettings), which also puts the
// look on <html>; the colours are in css/looks.css. Here: the picture behind the page, the switch in the banner,
// the settings window (index.html) and the looks that are earned with Hall of Fame points.
// Loaded in <head>, right after js/settings.js.
(function () {
  'use strict';
  var V = window.VBSettings, BEST = 'planner.points'; // the most points this player has had: a look that was earned stays
  function $(id) { return document.getElementById(id); }

  // Behind the page. Drawn here, nothing is loaded.
  var fir = function (x, y, s) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0-60 14-36H7L20-14H9L26 10H4V20H-4V10H-26L-9-14H-20L-7-36H-14z"/>'; };
  var fish = function (cls, body, fin) {
    return '<svg class="' + cls + '" viewBox="0 0 90 50"><path d="M66 25 88 8q-5 17 0 34z" fill="' + fin + '"/><path d="M30 8q14-10 24 2z" fill="' + fin + '"/><ellipse cx="38" cy="25" rx="34" ry="17" fill="' + body + '"/><path d="M34 9q9 16 0 32h9q9-16 0-32z" fill="#fff" opacity=".75"/><circle cx="17" cy="21" r="4.500" fill="#fff"/><circle cx="16" cy="21" r="2.300" fill="#12233a"/></svg>';
  };
  // Pixel pictures: one letter a square.
  var pixels = function (cls, colours, rows) {
    var out = '';
    rows.forEach(function (r, y) { r.split('').forEach(function (c, x) { if (colours[c]) out += '<path d="M' + x + ' ' + y + 'h1.02v1.02h-1.02z" fill="' + colours[c] + '"/>'; }); });
    return '<svg class="' + cls + '" viewBox="0 0 ' + rows[0].length + ' ' + rows.length + '">' + out + '</svg>';
  };
  var SCENES = {
    space: '<i class="sky-stars"></i><i class="sky-stars twinkle"></i><i class="sky-shot"></i>' +
      '<svg class="sky-ringed" viewBox="0 0 200 120"><defs><linearGradient id="sky-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc98a"/><stop offset=".55" stop-color="#f0719c"/><stop offset="1" stop-color="#6b2a86"/></linearGradient><clipPath id="sky-ac"><circle cx="100" cy="60" r="42"/></clipPath></defs>' +
        '<g transform="rotate(-16 100 60)"><path d="M12 60a88 20 0 0 1 176 0" fill="none" stroke="#ffe3a8" stroke-width="7" opacity=".6"/>' +
        '<circle cx="100" cy="60" r="42" fill="url(#sky-a)"/><g clip-path="url(#sky-ac)" fill="#fff" opacity=".18"><path d="M50 36q50 12 100 0v9q-50 12-100 0z"/><path d="M50 74q50 12 100 0v6q-50 12-100 0z"/></g>' +
        '<path d="M12 60a88 20 0 0 0 176 0" fill="none" stroke="#ffe3a8" stroke-width="7"/></g></svg>' +
      '<svg class="sky-blue" viewBox="0 0 100 100"><defs><radialGradient id="sky-b" cx=".33" cy=".3" r=".8"><stop offset="0" stop-color="#9df3ff"/><stop offset=".5" stop-color="#2f9be0"/><stop offset="1" stop-color="#172a78"/></radialGradient><clipPath id="sky-bc"><circle cx="50" cy="50" r="46"/></clipPath></defs>' +
        '<circle cx="50" cy="50" r="46" fill="url(#sky-b)"/><g clip-path="url(#sky-bc)" fill="#7be08a" opacity=".75"><path d="M14 30q14-18 30-10 6 10-6 16 2 12-12 12-14-4-12-18z"/><path d="M56 48q16-8 28 2 8 14-6 26-14 6-16-10-12-6-6-18z"/><path d="M28 72q10-4 14 6-2 10-12 8-8-6-2-14z"/></g></svg>' +
      '<svg class="sky-moon" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#8d84c4"/><path d="M50 4a46 46 0 0 1 0 92 60 60 0 0 0 0-92z" fill="#5a5196"/><g fill="#7168ab"><circle cx="32" cy="34" r="10"/><circle cx="52" cy="66" r="13"/><circle cx="26" cy="62" r="5"/><circle cx="58" cy="26" r="6"/></g></svg>' +
      '<svg class="sky-rocket" viewBox="0 0 120 60"><path class="flame" d="M34 20Q8 24 2 30q6 6 32 10z" fill="#ffb02e"/><path d="M34 24q-14 3-18 6 4 3 18 6z" fill="#fff36b"/><path d="M44 18 30 4h22l14 12zM44 42 30 56h22l14-12z" fill="#ff4fa3"/><path d="M34 16h44q26 2 38 14-12 12-38 14H34z" fill="#f4f1ff"/><path d="M94 18.5q14 4 22 11.5-8 7.500-22 11.500z" fill="#ff4fa3"/><circle cx="74" cy="30" r="8" fill="#29c4f0" stroke="#5a4b9a" stroke-width="3"/></svg>',
    winter: '<i class="win-aurora"></i><i class="sky-stars"></i><i class="win-moon"></i><i class="win-snow far"></i>' +
      '<svg class="win-hills" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice"><path d="M0 150Q200 60 430 140T860 110T1200 130V300H0z" fill="#2c5f8a"/><g fill="#143a5c">' +
        fir(110, 128, 1) + fir(160, 122, 1.3) + fir(520, 145, 1.1) + fir(900, 118, 1.2) + fir(950, 122, .9) + fir(1100, 124, 1.4) + '</g>' +
        '<path d="M0 215Q260 130 560 205T1200 180V300H0z" fill="#3f77a3"/>' +
        '<g transform="translate(700 128)"><path d="M10 38h76v44H10z" fill="#6b3a2a"/><path d="M0 40 48 4l48 36-7 8-41-30L7 48z" fill="#f4faff"/><path d="M66 6h12v20L66 17z" fill="#4a2a22"/><path d="M22 50h20v18H22z" fill="#ffd87a"/><path d="M31 50h2v18h-2zM22 58h20v2H22z" fill="#6b3a2a"/><path d="M56 48h18v34H56z" fill="#3f2018"/></g>' +
        '<g fill="#1d5276">' + fir(320, 205, 1.7) + fir(1010, 200, 1.9) + fir(60, 215, 1.5) + '</g><path d="M0 262Q300 205 640 256T1200 238V300H0z" fill="#5b90b8"/></svg>' +
      '<i class="win-snow"></i>',
    sea: '<i class="sea-rays"></i>' +
      '<svg class="sea-whale" viewBox="0 0 260 130"><path d="M20 74Q30 24 110 24q74 0 100 40 18-4 24-26 14 16 4 34 6 14-6 26-14-14-26-14-40 32-110 28Q26 108 20 74z" fill="#1d6f92"/><path d="M24 82q40 26 110 14-30 22-60 18-42-6-50-32z" fill="#bfe6ee"/><path d="M96 98q4 26 34 28-4-20-10-32z" fill="#155a78"/><circle cx="56" cy="68" r="5" fill="#fff"/><circle cx="55" cy="68" r="2.600" fill="#0b2a3a"/></svg>' +
      fish('sea-fish one', '#ff9a3d', '#e86a1f') + fish('sea-fish two', '#ffd84d', '#f0a81e') + fish('sea-fish three', '#ff7fae', '#d94f88') +
      '<i class="sea-bubbles"></i>' +
      '<svg class="sea-bed" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice"><path d="M0 130Q220 90 520 128T1200 112V200H0z" fill="#0a5468"/>' +
        '<g fill="none" stroke-linecap="round" stroke-width="11"><path d="M90 170q-22-34 0-62t0-62" stroke="#1f9a72"/><path d="M122 172q18-26 0-50t2-44" stroke="#2fbf86"/><path d="M1010 168q-20-30 0-58t0-64" stroke="#1f9a72"/><path d="M1046 170q20-28 2-52t0-42" stroke="#2fbf86"/></g>' +
        '<g fill="none" stroke="#ff7d8f" stroke-width="12" stroke-linecap="round"><path d="M860 172v-52M860 146l-22-24M860 138l22-26M838 122v-16M882 112v-18"/></g><g fill="none" stroke="#b18cff" stroke-width="11" stroke-linecap="round"><path d="M270 176v-40M270 156l-18-20M270 150l18-22"/></g>' +
        '<path d="M0 168Q300 132 660 164T1200 150V200H0z" fill="#7d7356"/><path d="m560 158 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#ff8a5c"/></svg>',
    retro: '<i class="ret-sun"></i><i class="ret-floor"><i></i></i>' +
      pixels('ret-cat', { p: '#ff5ad1', w: '#fff', d: '#17062e' }, ['p.......p', 'pp.....pp', 'ppppppppp', 'pwdpppwdp', 'pwwpppwwp', 'pppdddppp', '.ppppppp.', '.p.p.p.p.']) +
      pixels('ret-coin', { y: '#ffe14d', o: '#ff9d1f', w: '#fff7c0' }, ['.yyyy.', 'ywyyyo', 'ywyoyo', 'ywyoyo', 'ywyyyo', '.oooo.']) +
      pixels('ret-heart', { r: '#ff3b6b', w: '#ffd0dc' }, ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...']) +
      pixels('ret-ship', { c: '#38f0ff', b: '#2a7bff', y: '#ffe14d', w: '#fff' }, ['....c....', '...ccc...', '...cwc...', '..ccwcc..', '.ccccccc.', 'cbcccccbc', 'cb.yyy.bc', '....y....']) + '<i class="ret-lines"></i>'
  };
  function scene(look) {
    var box = document.createElement('div');
    box.id = 'scene';
    box.className = look;
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = SCENES[look];
    return box;
  }

  // ---- Looks that are earned ----
  function points() { try { return Number(localStorage.getItem(BEST)) || 0; } catch (e) { return 0; } }
  function open(l) { return !l.points || points() >= l.points || V.get().look === l.id; }
  // From js/app.js, when the player's points are known.
  window.ArcadeLook = { points: function (n) {
    var old = points();
    if (!(n > old)) return;
    try { localStorage.setItem(BEST, String(n)); } catch (e) { /* private mode */ }
    // A new look is waiting: a dot on ⚙️ until the settings are opened.
    if (V.LOOKS.some(function (l) { return l.points > old && l.points <= n; })) dot(true);
    draw();
  } };
  function dot(on) {
    try { if (on !== undefined) { if (on) localStorage.setItem('planner.newlook', '1'); else localStorage.removeItem('planner.newlook'); } on = !!localStorage.getItem('planner.newlook'); } catch (e) { /* private mode */ }
    if ($('btn-settings')) $('btn-settings').classList.toggle('fresh', !!on);
  }

  // ---- The page ----
  function draw() {
    if (!document.body) return;
    var look = V.look(), s = V.get(), box = $('scene');
    if (box && box.className !== look) { box.remove(); box = null; }
    if (!box && SCENES[look]) document.body.insertBefore(scene(look), document.body.firstChild);
    if (!$('looks')) return;
    // The switch has light, dark and space, and the earned look while it is on.
    var extra = $('look-extra'), l = V.lookOf(look);
    extra.hidden = !l.points;
    if (l.points) { extra.setAttribute('data-to', l.id); extra.textContent = l.icon; extra.title = l.name; extra.setAttribute('aria-label', l.name); }
    [].forEach.call($('looks').children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-to') === look)); });
    // The settings window
    [].forEach.call(document.querySelectorAll('#dlg-settings [data-set]'), function (b) {
      var k = b.getAttribute('data-set');
      b.setAttribute('aria-checked', String(k === 'evening' ? V.eveningOn(s) : s[k]));
    });
    var grid = $('look-grid'), has = points();
    var focus = grid.contains(document.activeElement) && document.activeElement.getAttribute('data-to');
    grid.textContent = '';
    V.LOOKS.forEach(function (x) {
      var b = document.createElement('button'), pic = document.createElement('span'), name = document.createElement('b'), ok = open(x);
      b.type = 'button'; b.className = 'look-card'; b.setAttribute('data-to', x.id);
      b.setAttribute('aria-pressed', String((s.look || 'light') === x.id));
      pic.className = 'look-pic ' + x.id; pic.textContent = x.icon; pic.setAttribute('aria-hidden', 'true');
      name.textContent = x.name;
      b.appendChild(pic); b.appendChild(name);
      if (!ok) {
        b.disabled = true;
        var cost = document.createElement('small'), bar = document.createElement('i');
        cost.textContent = '🔒 ' + has + ' / ' + x.points + ' points';
        bar.className = 'look-bar'; bar.style.setProperty('--full', Math.round(100 * has / x.points) + '%');
        b.appendChild(cost); b.appendChild(bar);
      }
      grid.appendChild(b);
      if (focus === x.id) b.focus();
    });
  }
  function choose(e) {
    var b = e.target.closest('[data-to]');
    if (b && !b.disabled) V.set(V.pick(V.get(), b.getAttribute('data-to'), new Date().getHours()));
  }

  V.onChange(draw);
  document.addEventListener('DOMContentLoaded', function () {
    draw();
    if (!$('looks')) return;
    dot();
    if (!V.canBuzz) document.querySelector('[data-set=buzz]').hidden = true; // iPhones never vibrate for a page
    $('looks').addEventListener('click', choose);
    $('look-grid').addEventListener('click', choose);
    $('btn-settings').addEventListener('click', function () { dot(false); draw(); $('dlg-settings').showModal(); });
    $('dlg-settings').addEventListener('click', function (e) {
      if (e.target === this) { this.close(); return; }
      var b = e.target.closest('[data-set]'), part = {};
      if (!b) return;
      part[b.getAttribute('data-set')] = b.getAttribute('aria-checked') !== 'true';
      V.set(part);
    });
  });
})();
