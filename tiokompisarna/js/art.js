/* Kvällsbyn, husen och talkompisarna, ritade som SVG-text. Inga bildfiler. */
(function (root) {
  'use strict';
  // Färgen följer talet: 1 är alltid röd, 5 alltid grön.
  var COLORS = ['', '#ff8f8f', '#ffb14a', '#ffd84d', '#a5dc5c', '#46cb98', '#58c6ee', '#809cf7', '#b78ff3', '#f790cf', '#ffe9a8'];
  var INK = '#3b2d55', CREAM = '#fff8e8';
  // Färgen på nästa kompis. 5 och 5 skulle annars smälta ihop.
  function mate(b, before) { return before.indexOf(b) >= 0 ? COLORS[10] : COLORS[b]; }

  function circ(x, y, r, fill, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" opacity="' + (o || 1) + '"/>'; }
  function rect(x, y, w, h, fill, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '"/>'; }
  function path(d, fill, more) { return '<path d="' + d + '" fill="' + fill + '" ' + (more || '') + '/>'; }
  function text(x, y, size, s, fill) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="900" text-anchor="middle" dominant-baseline="central" fill="' + (fill || INK) + '">' + s + '</text>'; }
  function svg(w, h, body, cls, fit) { return '<svg class="' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="' + (fit || 'xMidYMax meet') + '" aria-hidden="true">' + body + '</svg>'; }

  // Himmel och kullar, en kvällsfärg per hus.
  var SKIES = [
    ['#ff9e9e', '#ffd9a0', '#7fc97f', '#5fb26e'], ['#ffa07a', '#ffe0a3', '#8fd07a', '#66b46c'], ['#f78fb3', '#ffd1b3', '#79c98e', '#54ad7c'],
    ['#c98be8', '#ffc4c4', '#6fc59a', '#4aa386'], ['#9d8df1', '#ffc1dc', '#66bfa3', '#43988a'], ['#7d8ff0', '#f7c0e6', '#5bb3a4', '#3d8f8c'],
    ['#6a7fe0', '#e3b7f0', '#4fa79f', '#358386'], ['#5566c9', '#ffb98f', '#4a9a92', '#2f7779'], ['#40408f', '#d58ad8', '#40898c', '#2a686f']
  ];
  function scene(level) {
    var c = SKIES[level.at], s = '';
    for (var i = 0; i < 22; i++) s += circ((i * 137 + i * i * 29) % 400, 14 + (i * 83 + i * i * 13) % 230, 1.4 + i % 3 * 0.8, '#fff', 0.35 + level.at * 0.06);
    s += circ(325, 90, 34, '#fff4cf') + circ(312, 82, 6, '#f2dfa6') + circ(335, 102, 4, '#f2dfa6');
    s += path('M0 330 Q100 250 210 325 T400 290 V600 H0Z', c[2]) + path('M0 450 Q130 390 260 440 T400 420 V600 H0Z', c[3]);
    for (i = 0; i < 9; i++) s += '<circle class="fly" style="animation-delay:-' + (i * 0.7) + 's" cx="' + (25 + (i * 143) % 360) + '" cy="' + (350 + (i * 89) % 200) + '" r="3.5" fill="#fff3a0"/>';
    return '<div class="sceneBg" style="background:linear-gradient(' + c[0] + ',' + c[1] + ' 62%)">' + svg(400, 600, s, '', 'xMidYMid slice') + '</div>';
  }

  var EARS = [
    function (x, y, w, c) { return circ(x - w * 0.34, y + 7, 10, c) + circ(x + w * 0.34, y + 7, 10, c); },
    function (x, y, w, c) { return '<g fill="' + c + '"><ellipse cx="' + (x - 13) + '" cy="' + (y - 7) + '" rx="7" ry="19" transform="rotate(-10 ' + (x - 13) + ' ' + y + ')"/><ellipse cx="' + (x + 13) + '" cy="' + (y - 7) + '" rx="7" ry="19" transform="rotate(10 ' + (x + 13) + ' ' + y + ')"/></g>'; },
    function (x, y, w, c) { var e = w * 0.38; return path('M' + (x - e) + ' ' + (y + 20) + ' L' + (x - e + 1) + ' ' + (y - 9) + ' L' + (x - 5) + ' ' + (y + 6) + 'Z M' + (x + e) + ' ' + (y + 20) + ' L' + (x + e - 1) + ' ' + (y - 9) + ' L' + (x + 5) + ' ' + (y + 6) + 'Z', c, 'stroke="' + c + '" stroke-width="5" stroke-linejoin="round"'); }
  ];
  function face(x, y, k) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><g class="eyes">' + circ(-12, 0, 5, INK) + circ(12, 0, 5, INK) + circ(-10.5, -2, 1.7, '#fff') + circ(13.5, -2, 1.7, '#fff') + '</g>' +
      circ(-21, 8, 5, '#ff6f91', 0.45) + circ(21, 8, 5, '#ff6f91', 0.45) + '<path d="M-6 6 Q0 13 6 6" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/></g>';
  }
  // Talkompisen: större tal, större kompis. dots ger prickar att räkna under fötterna.
  function critter(n, dots) {
    var w = 62 + n * 3.4, h = 66 + n * 3.4, x = 55, foot = 128, y = foot - h, c = COLORS[n];
    var s = circ(x - w * 0.24, foot - 1, 9, c) + circ(x + w * 0.24, foot - 1, 9, c) + EARS[n % 3](x, y, w, c) +
      rect(x - w / 2, y, w, h, c, Math.min(w, h) * 0.46) + '<ellipse cx="' + x + '" cy="' + (foot - 23) + '" rx="22" ry="20" fill="' + CREAM + '"/>' +
      text(x, foot - 22, 33, n) + face(x, y + h * 0.27, 0.85 + n * 0.02);
    if (dots) {
      var top = Math.min(n, 5), rows = n > 5 ? 2 : 1;
      s += rect(x - top * 7 - 5, 139, top * 14 + 10, rows * 14 + 6, CREAM, 10);
      for (var i = 0; i < n; i++) s += circ(x - top * 7 + 7 + (i % 5) * 14, 149 + Math.floor(i / 5) * 14, 5, INK);
    }
    return svg(110, dots ? 174 : 140, s, 'critter');
  }

  // Huset har lika många fönster som talet, i rader om fem. lit: färg per fönster, new: tänds nu. sign: annat än talet på taket.
  function house(n, lit, fresh, sign) {
    var cols = Math.min(n, 5), rows = Math.ceil(n / 5), W = 220, bw = cols * 36 + 16, x0 = (W - bw) / 2, y0 = 84, h = rows * 38 + 12, s = '';
    s += rect(x0 + bw - 34, 22, 16, 44, '#a8624f', 3) + rect(x0, y0 - 4, bw, h + 4, '#fff1d6', 6);
    s += path('M' + (x0 - 12) + ' ' + y0 + ' L110 8 L' + (x0 + bw + 12) + ' ' + y0 + 'Z', '#d9694f', 'stroke="#d9694f" stroke-width="8" stroke-linejoin="round"');
    s += circ(110, 56, 21, CREAM) + text(110, 57, n > 9 ? 25 : 29, sign || n);
    for (var i = 0; i < n; i++) {
      var on = lit[i], x = x0 + 11 + (i % 5) * 36, y = y0 + 8 + Math.floor(i / 5) * 38;
      s += rect(x, y, 30, 30, '#6b5a80', 7);
      if (on) s += '<g class="lit' + (i >= fresh ? ' new' : '') + '" style="animation-delay:' + (i >= fresh ? (0.35 + (i - fresh) * 0.14).toFixed(2) : 0) + 's">' + rect(x, y, 30, 30, on, 7) + circ(x + 10, y + 14, 2.6, INK) + circ(x + 20, y + 14, 2.6, INK) + '<path d="M' + (x + 11) + ' ' + (y + 19) + ' q4 4 8 0" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/></g>';
      s += '<rect x="' + x + '" y="' + y + '" width="30" height="30" rx="7" fill="none" stroke="#b98a62" stroke-width="3"/>';
    }
    return svg(W, y0 + h, s, 'house');
  }
  // Färgerna i fönstren för en rad kompisar.
  function fill(nums) {
    var out = [];
    nums.forEach(function (v, i) { var c = mate(v, nums.slice(0, i)); for (var k = 0; k < v; k++) out.push(c); });
    return out;
  }

  // Kurragömma: de som syns till vänster, resten under täcket.
  function mini(x, y, c) { return '<g transform="translate(' + x + ' ' + y + ')">' + circ(-14, -18, 7, c) + circ(14, -18, 7, c) + rect(-23, -21, 46, 44, c, 21) + face(0, -2, 0.8) + '</g>'; }
  function crowd(count, x0, c) { var s = ''; for (var i = 0; i < count; i++) s += mini(x0 + (i % 3) * 58, 176 - Math.floor(i / 3) * 56, c); return s; }
  function hide(seen, hidden, open) {
    var c = COLORS[seen], b = mate(hidden, [seen]);
    var s = '<ellipse cx="200" cy="203" rx="196" ry="16" fill="#1d3b3f" opacity=".18"/>' + crowd(seen, 36, c) + (open ? crowd(hidden, 248, b) : '');
    var spots = '';
    for (var i = 0; i < 9; i++) spots += circ(238 + (i % 3) * 62 + (i > 2 && i < 6 ? 12 : 0), 74 + Math.floor(i / 3) * 44, 9, '#fff', 0.55);
    s += '<g class="blanket' + (open ? ' up' : '') + '">' + path('M208 206 Q206 60 252 44 Q300 22 348 44 Q394 60 392 206 Q376 194 361 206 Q346 194 331 206 Q315 194 300 206 Q285 194 269 206 Q254 194 239 206 Q223 194 208 206Z', '#8d7bea') + spots +
      text(300, 122, 58, '?', '#fff') + '</g>';
    return svg(400, 220, s, 'hideout');
  }

  // Prickarna i ledtråden: talen i var sin färg, tomma ringar för det som fattas, kryss för det som är för mycket.
  function dots(nums, n) {
    var cols = fill(nums), total = Math.max(cols.length, n), s = '';
    for (var i = 0; i < total; i++) {
      var x = 14 + (i % 10) * 24 + (i % 10 > 4 ? 8 : 0), y = 14 + Math.floor(i / 10) * 25;
      s += i < cols.length ? circ(x, y, 10, cols[i]) + '<circle cx="' + x + '" cy="' + y + '" r="10" fill="none" stroke="' + INK + '" stroke-width="2"/>' + (i >= n ? '<path d="M' + (x - 5) + ' ' + (y - 5) + ' l10 10 m0 -10 l-10 10" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' : '')
        : '<circle class="miss" cx="' + x + '" cy="' + y + '" r="9.5" fill="#fff" stroke="' + INK + '" stroke-width="2.5" stroke-dasharray="4 4"/>';
    }
    var w = 28 + (Math.min(total, 10) - 1) * 24 + (total > 5 ? 8 : 0);
    return '<svg class="dots" style="width:' + w + 'px" viewBox="0 0 ' + w + ' ' + (total > 10 ? 53 : 28) + '" aria-hidden="true">' + s + '</svg>';
  }

  // Regnbågen: varje båge är ett kompispar.
  function rainbow(pairs) {
    var s = '', r0 = pairs.length * 32 + 24, cx = r0 + 18;
    pairs.forEach(function (p, i) {
      var r = r0 - i * 32;
      s += '<path d="M' + (cx - r) + ' ' + (r0 + 18) + ' A' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + (r0 + 18) + '" fill="none" stroke="' + COLORS[p[1]] + '" stroke-width="25"/>';
      [[cx - r, p[0]], [cx + r, p[1]]].forEach(function (e) { s += circ(e[0], r0 + 18, 15, CREAM) + text(e[0], r0 + 19, 20, e[1]); });
    });
    return svg(cx * 2, r0 + 35, s, 'rainbow');
  }

  root.Art = { COLORS: COLORS, scene: scene, critter: critter, house: house, fill: fill, hide: hide, dots: dots, rainbow: rainbow };
})(this);
