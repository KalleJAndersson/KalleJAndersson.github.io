/* Café Regulars: the café itself, shared by the solo game and the party. Only scenery: it sits behind
 * everything, takes no taps and knows no rules.
 *
 *   Cafe.day(n)       the weather outside for day n
 *   Cafe.hour(0..1)   from morning to evening: the sky changes and the lamps warm up
 *   Cafe.door(el)     where the door is, as { left, top } in px inside el (a room)
 *   Cafe.badge(name)  the name tag on the counter
 *   Cafe.ding()       the door swings open
 *
 * The room (#room) decides where the floor and the counter start, so the scene fits any screen. */
(function () {
  'use strict';
  var WEATHER = ['sun', 'rain', 'snow', 'leaves'], FLOOR = 0.27;
  var scene = document.createElement('div');
  scene.id = 'cafe';
  scene.setAttribute('aria-hidden', 'true');

  function times(n, fn) { var s = ''; for (var i = 0; i < n; i++) s += fn(i); return s; }
  // Scattered, but the same every time.
  function mix(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }

  // The street outside: houses with lit windows, in a strip that can be cut anywhere.
  function street() {
    var col = ['#c98a6b', '#d9b382', '#9fb0a0', '#c77f78', '#e0c08e', '#8fa3b0'];
    return '<svg class="street" viewBox="0 0 600 120" preserveAspectRatio="xMidYMax slice">' + times(8, function (i) {
      var x = i * 76 - 4, h = 58 + Math.round(mix(i, 1) * 34), y = 112 - h;
      return '<path d="M' + x + ' ' + y + 'l38 -20 38 20z" fill="#7c4a3c"/><rect x="' + x + '" y="' + y + '" width="76" height="' + h + '" fill="' + col[i % 6] + '"/>' +
        times(4, function (w) {
          return '<rect class="lit" x="' + (x + 13 + w % 2 * 32) + '" y="' + (y + 10 + (w >> 1) * 24) + '" width="17" height="15" rx="2"/>';
        });
    }) + '<rect y="110" width="600" height="10" fill="#9a8a80"/></svg>';
  }
  function floor() {
    var s = '<svg viewBox="0 0 100 100" preserveAspectRatio="none">';
    // Boards that run away from you, towards the window.
    for (var i = -14; i < 14; i++) {
      var a = 50 + i * 6, b = 50 + i * 13;
      s += '<path d="M' + a + ' 0L' + (a + 6) + ' 0L' + (b + 13) + ' 100L' + b + ' 100z" fill="' + ['#b97f4e', '#c08756', '#b4794a', '#c58d5c'][Math.floor(mix(i, 2) * 4)] + '"/>';
      var y = 12 + mix(i, 3) * 76, l = a + (b - a) * y / 100, r = a + 6 + (b + 7 - a) * y / 100;
      s += '<path d="M' + l + ' ' + y + 'L' + r + ' ' + y + '" stroke="#8a5631" stroke-width=".5"/><path d="M' + a + ' 0L' + b + ' 100" stroke="#8a5631" stroke-width=".25"/>';
    }
    return s + '</svg>';
  }
  var CAT = '<svg class="cat" viewBox="0 0 70 34"><path class="tail" d="M58 27q12 0 9 -9" fill="none" stroke="#5a4038" stroke-width="5" stroke-linecap="round"/><g class="nap">' +
    '<ellipse cx="38" cy="22" rx="24" ry="12" fill="#6b4c42"/><path d="M7 12l2 -8 6 5 7 0 6 -5 1 9z" fill="#6b4c42"/></g><circle cx="18" cy="18" r="11" fill="#6b4c42"/>' +
    '<path d="M11 18q2.500 2.500 5 0M20 18q2.500 2.500 5 0" fill="none" stroke="#2c1a15" stroke-width="1.400" stroke-linecap="round"/><path d="M17 21.500h2l-1 1.300z" fill="#f0a8a0"/></svg>';
  function pot(cls, leaf) {
    return '<svg class="' + cls + '" viewBox="0 0 60 80"><g fill="' + leaf + '">' + times(7, function (i) {
      return '<ellipse cx="30" cy="26" rx="7" ry="24" transform="rotate(' + (i * 24 - 72) + ' 30 52)" opacity="' + (i % 2 ? 1 : 0.82) + '"/>';
    }) + '</g><path d="M15 50h30l-4 28h-22z" fill="#c8694a"/><rect x="12" y="47" width="36" height="8" rx="3" fill="#dd8160"/></svg>';
  }
  var MACHINE = '<svg class="machine" viewBox="0 0 110 74"><g fill="#fffaf0" stroke="#d8c3a4"><path d="M22 2h15v11h-15zM40 2h15v11h-15zM58 2h15v11h-15z"/></g>' +
    '<rect x="4" y="13" width="102" height="28" rx="8" fill="#c8553d"/><rect x="4" y="13" width="102" height="9" rx="4.500" fill="#e0785c"/><rect x="14" y="41" width="82" height="24" fill="#5b3a30"/>' +
    '<rect x="6" y="63" width="98" height="11" rx="4" fill="#d9d3cb"/><circle cx="55" cy="30" r="7" fill="#fff6e2"/><path d="M55 30l3 -4" stroke="#5b3a30" stroke-width="1.600"/>' +
    '<g fill="#d9d3cb"><rect x="25" y="41" width="18" height="6" rx="2"/><rect x="67" y="41" width="18" height="6" rx="2"/></g><path d="M27 53h14l-2 10h-10zM69 53h14l-2 10h-10z" fill="#fffaf0"/></svg>';
  var JAR = '<svg class="jar" viewBox="0 0 44 58"><rect x="9" y="2" width="26" height="9" rx="3" fill="#a5673f"/><rect x="4" y="10" width="36" height="46" rx="9" fill="#ffffff88" stroke="#fff" stroke-width="2"/>' +
    '<g fill="#c98645"><circle cx="15" cy="46" r="7"/><circle cx="28" cy="47" r="7"/><circle cx="21" cy="36" r="7"/><circle cx="31" cy="34" r="6"/></g><g fill="#5b3a30"><circle cx="14" cy="45" r="1.300"/><circle cx="29" cy="48" r="1.300"/><circle cx="22" cy="35" r="1.300"/></g></svg>';
  var VASE = '<svg class="vase" viewBox="0 0 48 70"><g stroke="#5f8a57" stroke-width="2.500" fill="none"><path d="M24 48q-2 -16 -11 -26M24 48q0 -18 1 -34M24 48q3 -14 12 -22"/></g>' +
    '<circle cx="12" cy="20" r="8" fill="#f2a7a0"/><circle cx="25" cy="11" r="9" fill="#ffd36e"/><circle cx="37" cy="24" r="8" fill="#fff6e2"/><g fill="#c8694a"><circle cx="12" cy="20" r="3"/><circle cx="25" cy="11" r="3.300"/><circle cx="37" cy="24" r="3"/></g>' +
    '<path d="M15 42h18l3 14q0 13 -12 13t-12 -13z" fill="#7fa9b5"/></svg>';

  scene.innerHTML =
    '<div class="wall"><div class="panel2"></div>' +
      '<div class="window"><div class="sky"><i class="sunny"></i></div>' + street() +
        '<b class="stroll">🚶‍♀️</b><b class="stroll two">🚲</b>' +
        '<div class="fall">' + times(26, function (i) { return '<i style="left:' + Math.round(mix(i, 4) * 100) + '%;--d:' + (-mix(i, 5) * 8).toFixed(2) + 's;--s:' + (0.7 + mix(i, 6) * 0.6).toFixed(2) + '"></i>'; }) + '</div>' +
        '<div class="panes"></div></div>' +
      '<div class="sill">' + pot('pot', '#6d9a63') + CAT + '</div>' +
      '<div class="shelf"><span>🫙🫖📚🫙🏺🧺</span><span>☕☕🪴🍵📻🕰️</span></div>' +
      '<div class="door"><div class="leaf"><i>OPEN</i></div><u>🔔</u></div>' +
      '<svg class="lights" viewBox="0 0 400 30" preserveAspectRatio="none"><path d="M0 2q50 34 100 6t100 2 100 4 100 -8" fill="none" stroke="#5b3a30" stroke-width="1.500" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="bulbs">' + times(12, function (i) { var x = (i + 0.5) / 12; return '<i style="left:' + (x * 100).toFixed(1) + '%;top:' + (12 + 7 * Math.sin(x * Math.PI * 8 - 1)).toFixed(1) + 'px;--d:' + (-mix(i, 7) * 3).toFixed(1) + 's"></i>'; }) + '</div>' +
    '</div>' +
    '<div class="ground">' + floor() + '<div class="sunbeam"></div><div class="rug"></div>' + pot('plant l', '#5f8f5a') + pot('plant r', '#74a066') + '</div>' +
    '<div class="evening"></div><div class="glow"></div>' +
    '<div class="bar"><div class="things">' + MACHINE + '<i class="steam"></i>' + VASE + JAR + '</div><div class="badge"></div></div>';
  document.body.insertBefore(scene, document.body.firstChild);

  // The floor starts behind the first tables, the counter right below the room.
  function fit() {
    var room = document.getElementById('room'), r = room.getBoundingClientRect(), on = r.height > 0, h = window.innerHeight;
    scene.style.setProperty('--floor', Math.round(on ? r.top + FLOOR * r.height : h * 0.42) + 'px');
    scene.style.setProperty('--counter', Math.round(on ? r.bottom : h * 0.84) + 'px');
  }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(document.getElementById('room'));
  window.addEventListener('resize', fit);
  fit();

  var shut = 0;
  window.Cafe = {
    day: function (n) { scene.dataset.weather = WEATHER[(Math.max(1, n) - 1) % WEATHER.length]; },
    hour: function (x) { scene.style.setProperty('--hour', Math.max(0, Math.min(1, x)).toFixed(2)); },
    ding: function () {
      scene.classList.add('ding');
      clearTimeout(shut);
      shut = setTimeout(function () { scene.classList.remove('ding'); }, 900);
    },
    badge: function (name) { scene.querySelector('.badge').textContent = name; },
    door: function (room) {
      var d = scene.querySelector('.door').getBoundingClientRect(), r = room.getBoundingClientRect(), k = r.width / (room.offsetWidth || 1);
      return { left: (d.left + d.width / 2 - r.left) / k, top: (d.bottom - r.top) / k - 40 };
    }
  };
  window.Cafe.day(1);
  window.Cafe.hour(0);
})();
