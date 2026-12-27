// The looks of the arcade and its ⚙️ settings. What is chosen lives in js/settings.js (VBSettings), which also puts the
// look on <html>; the colours are in css/looks.css. Here: the picture behind the page,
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
  var shroom = function (x, y, s, cap, glow) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><ellipse cy="-34" rx="52" ry="40" fill="' + glow + '" opacity=".16"/><path d="M-9 0q5-20 2-36H7Q4-20 9 0z" fill="#e9f7e6"/><path d="M-36-32Q-30-72 0-72T36-32Q0-20-36-32z" fill="' + cap + '"/><g fill="#fff" opacity=".85"><circle cx="-14" cy="-48" r="5"/><circle cx="9" cy="-57" r="4"/><circle cx="19" cy="-41" r="4.500"/></g></g>';
  };
  var tree = function (x, w, c) { return '<path d="M' + (x - w) + ' 600q' + w * .7 + '-60 ' + w * .5 + '-300T' + (x - w * .6) + ' 0H' + (x + w * .6) + 'q' + -w * .2 + ' 180 0 300t' + w * .7 + ' 300z" fill="' + c + '"/>'; };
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
    forest: '<i class="for-moon"></i>' +
      '<svg class="for-trees" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice">' + tree(250, 34, '#134a4a') + tree(430, 26, '#134a4a') + tree(760, 30, '#134a4a') + tree(935, 36, '#134a4a') + tree(600, 22, '#134a4a') + '</svg><i class="for-mist"></i>' +
      '<svg class="for-side" viewBox="0 0 300 600" preserveAspectRatio="xMinYMax slice">' + tree(20, 74, '#061d20') + '<path d="M40 214q70-6 118-44-30 52-118 64z" fill="#061d20"/><g class="for-owl" transform="translate(112 152)"><ellipse rx="25" ry="31" fill="#7a5638"/><path d="M-22-20l-3-20 17 10zM22-20l3-20-17 10z" fill="#7a5638"/><ellipse cy="10" rx="15" ry="18" fill="#c79a6b"/><g class="eyes"><circle cx="-10" cy="-10" r="10" fill="#fff0a8"/><circle cx="10" cy="-10" r="10" fill="#fff0a8"/><circle cx="-9" cy="-10" r="4.500" fill="#10201c"/><circle cx="9" cy="-10" r="4.500" fill="#10201c"/></g><path d="M-4-3h8L0 5z" fill="#ff9d3d"/></g></svg>' +
      '<svg class="for-side right" viewBox="0 0 300 600" preserveAspectRatio="xMinYMax slice">' + tree(14, 66, '#061d20') + '</svg>' +
      '<svg class="for-floor" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice"><path d="M0 120Q260 70 600 118T1200 96V220H0z" fill="#0c3a35"/>' +
        shroom(330, 128, .9, '#33c6d8', '#5ff0ff') + shroom(385, 136, .55, '#33c6d8', '#5ff0ff') + shroom(640, 134, 1.15, '#e0559b', '#ff8fc8') + shroom(710, 136, .65, '#e0559b', '#ff8fc8') + shroom(880, 126, .95, '#8d6bea', '#b89bff') + shroom(500, 134, .6, '#8d6bea', '#b89bff') + shroom(1060, 122, .7, '#33c6d8', '#5ff0ff') + shroom(140, 116, .8, '#e0559b', '#ff8fc8') +
        '<path d="M0 160Q300 112 660 156T1200 138V220H0z" fill="#07231f"/></svg>' +
      '<i class="for-flies"></i><i class="for-flies two"></i>',
    retro: '<i class="ret-sun"></i><i class="ret-floor"><i></i></i>' +
      pixels('ret-cat', { p: '#ff5ad1', w: '#fff', d: '#17062e' }, ['p.......p', 'pp.....pp', 'ppppppppp', 'pwdpppwdp', 'pwwpppwwp', 'pppdddppp', '.ppppppp.', '.p.p.p.p.']) +
      pixels('ret-coin', { y: '#ffe14d', o: '#ff9d1f', w: '#fff7c0' }, ['.yyyy.', 'ywyyyo', 'ywyoyo', 'ywyoyo', 'ywyyyo', '.oooo.']) +
      pixels('ret-heart', { r: '#ff3b6b', w: '#ffd0dc' }, ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...']) +
      pixels('ret-ship', { c: '#38f0ff', b: '#2a7bff', y: '#ffe14d', w: '#fff' }, ['....c....', '...ccc...', '...cwc...', '..ccwcc..', '.ccccccc.', 'cbcccccbc', 'cb.yyy.bc', '....y....']) + '<i class="ret-lines"></i>',
    dragon: '<i class="drg-glow"></i>' +
      '<svg class="drg-land" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="drg-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb53a"/><stop offset=".4" stop-color="#f0641e"/><stop offset="1" stop-color="#b81d10"/></linearGradient></defs>' +
        '<path d="M330 420 540 96q60-22 120 0L880 420z" fill="#3a1218"/><path d="M540 96q60 24 120 0l-14 34-20 78 22 92-34 120h-46l16-124-28-84 14-80z" fill="url(#drg-l)" class="drg-lava"/>' +
        '<path d="M0 420V300l90-70 110 80 130-60 150 170z" fill="#260b12"/>' +
        '<g fill="#14060c"><path d="M850 420V262h-14v-26h14v12h12v-12h14v12h12v-12h14v80h34V176h-14v-30h14v14h14v-14h16v14h14v-14h16v30h-14v90h36V236h14v12h12v-12h14v12h12v-12h14v26h-14v158z"/><path d="M936 146l37-62 37 62zM845 236l24-44 26 44zM1032 236l26-44 24 44zM972 60h3v30h-3z"/></g><path class="drg-flag" d="M975 60l34 9-34 10z" fill="#ffc83d"/><g fill="#ffc83d"><path d="M966 192q7-12 14 0v22h-14zM864 280q5-9 10 0v16h-10zM1052 280q5-9 10 0v16h-10zM960 420v-46q13-20 26 0v46z"/></g>' +
        '<path d="M0 420V384Q300 330 620 380T1200 360V420z" fill="#1a070d"/></svg>' +
      '<svg class="drg-hoard" viewBox="0 0 420 150"><path d="M0 150Q60 60 150 46T300 74T420 150z" fill="#c98a12"/><g fill="#ffd24a" stroke="#a86c08" stroke-width="3">' +
        [[60, 118], [100, 90], [146, 66], [196, 58], [246, 74], [292, 92], [340, 120], [120, 126], [170, 102], [222, 112], [276, 130], [198, 138], [80, 144], [330, 146]].map(function (c) { return '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="21" ry="13"/>'; }).join('') +
        '</g><path d="M172 44l-8-34 20 16 14-24 14 24 20-16-8 34z" fill="#ffe27a" stroke="#a86c08" stroke-width="3"/><circle cx="198" cy="32" r="5" fill="#e0245e"/><path d="M262 60l14-14h20l14 14-24 26z" fill="#5fe3ff" stroke="#1583a8" stroke-width="3"/><path d="M118 66l10-10h14l10 10-17 20z" fill="#ff5a8f" stroke="#a81848" stroke-width="3"/></svg>' +
      '<i class="drg-embers"></i><i class="drg-embers near"></i>'
  };
  // In front of the page now and then, and never in the way of a tap.
  var FRONT = { dragon: '<svg viewBox="0 0 320 200"><g class="drg-wing far"><path d="M168 98Q190 30 262 14q-14 26-6 44-24-4-32 18-18-6-24 24z" fill="#8a1220"/></g>' +
        '<path d="M196 122q46 22 74 4 22-14 40-2-14 2-20 14 14 0 20 10-20 4-40-2-44 16-92-2z" fill="#c4202c"/><path d="M84 88q20-30 52-8 22 16 58 20 28 6 28 26-18 26-62 22-42-4-54-34-6-12-18-12z" fill="#d92a33"/><path d="M110 112q14 32 52 36 34 2 54-14-20 6-50 0-34-6-56-22z" fill="#ffc83d"/>' +
        '<path d="M36 86q8-26 42-30l22-20-4 24 18-10-10 22q6 22-14 30-22 8-30 0-20 2-24-6 6-8 0-10z" fill="#d92a33"/><path d="M40 98q14 4 26-2" stroke="#7a0d18" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="74" cy="72" r="7" fill="#fff6b0"/><path d="M72 65q4 7 0 14z" fill="#2a0808"/><circle cx="42" cy="86" r="2.500" fill="#7a0d18"/><path d="M118 74l6-16 8 18zM140 84l8-16 8 20zM166 92l8-14 8 18z" fill="#ffc83d"/><path d="M150 146l-6 20 10-4 6 8 6-22zM196 142l0 20 9-6 8 6-2-24z" fill="#a81824"/>' +
        '<g class="drg-wing"><path d="M150 104Q130 24 196 2q-4 26 12 40-22 6-18 28-20 2-14 34z" fill="#ff5a3c"/><path d="M152 102Q140 40 194 6M160 102q0-36 46-60M168 104q0-22 22-34" stroke="#a81824" stroke-width="3" fill="none"/></g></svg>' +
        '<svg class="drg-fire" viewBox="0 0 120 60"><path d="M120 28Q70-6 4 14q22 6 24 14-14 2-22 12 60 22 114-6z" fill="#ff6a1f"/><path d="M120 29Q80 10 34 20q14 6 14 10-6 2-12 8 44 8 84-6z" fill="#ffd23d"/></svg>' };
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
  function earned(l) { return points() >= l.points; }
  function open(l) { return !l.points || earned(l) || V.get().look === l.id; }
  // A look that is on without its points (the prices went up on 26 Dec 2026) goes back to the usual one.
  // Not before the points are known: on a new phone they come a moment after the look.
  function lock(known) {
    var l = V.lookOf(V.chosen(V.get()));
    if (known && l.points && !earned(l)) V.set({ look: undefined });
  }
  lock(points() > 0);
  // From js/app.js, when the player's points are known.
  window.ArcadeLook = { points: function (n, fresh) {
    var old = points();
    if (!(n > old)) { lock(fresh); return; }
    try { localStorage.setItem(BEST, String(n)); } catch (e) { /* private mode */ }
    if (window.ArcadeSign) window.ArcadeSign.redraw();
    // A new look, sign or card background is waiting: a dot on ⚙️ until the settings are opened.
    if (V.LOOKS.concat(window.ArcadeSign ? window.ArcadeSign.SIGNS : [], window.PlayerCard ? window.PlayerCard.STYLES : []).some(function (l) { return l.points > old && l.points <= n; })) dot(true);
    lock(fresh);
    draw();
  } };
  function dot(on) {
    try { if (on !== undefined) { if (on) localStorage.setItem('planner.newlook', '1'); else localStorage.removeItem('planner.newlook'); } on = !!localStorage.getItem('planner.newlook'); } catch (e) { /* private mode */ }
    if ($('btn-settings')) $('btn-settings').classList.toggle('fresh', !!on);
  }

  // ---- What is new in the settings (Kalle, 26 Dec 2026) ----
  // A red dot on ⚙️ for players who were here before, and one beside each new thing in the window. The one on ⚙️ goes when
  // the settings are opened, the ones inside when they are closed again.
  // SOMETHING NEW OR MOVED IN THE SETTINGS: put data-new="<day>-<word>" on its row or heading in index.html, a text never
  // used before, and take away the old ones. That is all.
  var SEEN = 'planner.settings.seen', newcomer = true;
  try { newcomer = !localStorage.getItem('mb.cid'); } catch (e) { /* private mode: no dots */ } // js/player.js gives a new player an id after this
  function news() {
    var seen = [];
    try { seen = JSON.parse(localStorage.getItem(SEEN)) || []; } catch (e) { /* nothing seen yet */ }
    return [].filter.call(document.querySelectorAll('#dlg-settings [data-new]'), function (x) { return seen.indexOf(x.getAttribute('data-new')) < 0; });
  }
  function seeNews() {
    var ids = [].map.call(document.querySelectorAll('#dlg-settings [data-new]'), function (x) { return x.getAttribute('data-new'); });
    try { localStorage.setItem(SEEN, JSON.stringify(ids)); } catch (e) { /* private mode */ }
  }
  function newsDot(on) {
    $('btn-settings').classList.toggle('news', on);
    $('btn-settings').setAttribute('aria-label', on ? 'Settings, something is new' : 'Settings');
  }
  function startNews() {
    if (newcomer) seeNews();
    newsDot(news().length > 0);
    $('btn-settings').addEventListener('click', function () {
      news().forEach(function (x) { x.classList.add('is-new'); });
      newsDot(false); seeNews();
    });
    $('dlg-settings').addEventListener('close', function () {
      [].forEach.call(this.querySelectorAll('.is-new'), function (x) { x.classList.remove('is-new'); });
    });
  }

  // ---- The page ----
  function draw() {
    if (!document.body) return;
    var look = V.look(), s = V.get(), box = $('scene');
    if (box && box.className !== look) { box.remove(); box = null; }
    if (!box && SCENES[look]) document.body.insertBefore(scene(look), document.body.firstChild);
    var front = $('scene-front');
    if (front && !FRONT[look]) front.remove();
    if (!front && FRONT[look]) {
      front = document.createElement('div');
      front.id = 'scene-front'; front.setAttribute('aria-hidden', 'true');
      front.innerHTML = '<div class="drg-fly">' + FRONT[look] + '</div>';
      document.body.appendChild(front);
    }
    if (!$('look-grid')) return;
    // The settings window
    [].forEach.call(document.querySelectorAll('#dlg-settings [data-set]'), function (b) {
      var k = b.getAttribute('data-set');
      b.setAttribute('aria-checked', String(k === 'evening' ? V.eveningOn(s) : s[k]));
      if (k === 'evening') b.hidden = V.chosen(s) !== 'light'; // the other looks are dark all day
    });
    var grid = $('look-grid'), has = points();
    var focus = grid.contains(document.activeElement) && document.activeElement.getAttribute('data-to');
    grid.textContent = '';
    V.LOOKS.forEach(function (x) {
      var b = document.createElement('button'), pic = document.createElement('span'), name = document.createElement('b'), ok = open(x);
      b.type = 'button'; b.className = 'look-card'; b.setAttribute('data-to', x.id);
      b.setAttribute('aria-pressed', String(V.chosen(s) === x.id));
      pic.className = 'look-pic ' + x.id; pic.textContent = x.icon; pic.setAttribute('aria-hidden', 'true');
      name.textContent = x.name;
      b.appendChild(pic); b.appendChild(name);
      if (!ok) {
        b.disabled = true;
        var cost = document.createElement('small'), bar = document.createElement('i');
        cost.textContent = '🔒 ' + has + ' / ' + x.points + ' points';
        bar.className = 'look-bar'; bar.style.setProperty('--full', Math.round(100 * has / x.points) + '%');
        b.appendChild(cost); b.appendChild(bar);
      } else if (x.points && earned(x)) {
        var paid = document.createElement('small');
        paid.className = 'look-paid'; paid.textContent = '🏆 ' + x.points + ' points';
        b.appendChild(paid);
      }
      grid.appendChild(b);
      if (focus === x.id) b.focus();
    });
  }
  function choose(e) {
    var b = e.target.closest('[data-to]');
    if (b && !b.disabled) V.set(V.pick(V.get(), b.getAttribute('data-to'), new Date().getHours()));
  }

  // Dragon gold: a tap throws gold coins.
  document.addEventListener('pointerdown', function (e) {
    var box = $('scene');
    if (V.look() !== 'dragon' || !box || V.calm() || matchMedia('(prefers-reduced-motion: reduce)').matches || !box.animate) return;
    var host = (e.target.closest && e.target.closest('dialog[open]')) || document.body;
    for (var i = 0; i < 9; i++) (function () {
      var c = document.createElement('i'), a = Math.PI * (1.1 + Math.random() * .8), r = 45 + Math.random() * 75, x = Math.cos(a) * r, y = Math.sin(a) * r;
      c.className = 'drg-coin'; c.setAttribute('aria-hidden', 'true');
      c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px';
      host.appendChild(c);
      c.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + x + 'px,' + y + 'px) rotateY(400deg)', easing: 'ease-in', offset: .4 }, { transform: 'translate(' + x * 1.5 + 'px,' + (y + 190) + 'px) rotateY(1000deg)', opacity: 0 }], { duration: 900 + Math.random() * 400, easing: 'ease-out' }).onfinish = function () { c.remove(); };
    })();
  }, { passive: true });

  V.onChange(function () { lock(points() > 0); draw(); });
  document.addEventListener('DOMContentLoaded', function () {
    draw();
    if (!$('look-grid')) return;
    dot();
    startNews();
    if (!V.canBuzz) document.querySelector('[data-set=buzz]').hidden = true; // iPhones never vibrate for a page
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
