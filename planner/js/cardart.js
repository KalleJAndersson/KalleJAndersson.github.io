// The drawn backgrounds of the player card (Kalle, 27 Dec 2026): the ones that are earned with points, see STYLES in
// js/card.js. Each has two drawings, 370 wide: `top` hangs from the top of the card (the round picture is at 185, 76 and
// 52 big, so wings and towers stand around it), `low` stands on the bottom. The colours behind them and all movement
// are in css/mine.css. Keep the middle dark and calm: white words lie on it.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CardArt = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // The same picture every time.
  function dice(seed) { return function (a, b) { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); }; }
  function n(x) { return Math.round(x * 10) / 10; }
  function many(count, make) { for (var i = 0, s = ''; i < count; i++) s += make(i); return s; }
  function grad(id, stops, more) {
    return '<linearGradient id="' + id + '" ' + (more || 'x1="0" y1="0" x2="0" y2="1"') + '>' + stops.map(function (s) {
      return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s.length > 2 ? ' stop-opacity="' + s[2] + '"' : '') + '/>';
    }).join('') + '</linearGradient>';
  }
  function glow(id, stops) { return grad(id, stops, '').replace(/linearGradient/g, 'radialGradient'); }
  function dot(x, y, r, fill, more) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + fill + '"' + (more || '') + '/>'; }
  function path(d, fill, more) { return '<path d="' + d + '" fill="' + fill + '"' + (more || '') + '/>'; }
  function wait(s) { return ' style="animation-delay:-' + n(s) + 's"'; }
  function sky(d, count, high) {
    return many(count, function (i) { return dot(d(4, 366), d(4, high), d(.5, 1.6), '#fff', ' opacity="' + n(d(.4, 1)) + '"' + (i % 5 ? '' : ' class="ca-twinkle"' + wait(d(0, 4)))); });
  }

  // ---- Northern lights ----
  function aurora() {
    var d = dice(11);
    function curtain(id, y, wave, high, cls) {
      return '<g class="' + cls + '">' + many(66, function (i) {
        var x = i * 7 - 46, low = y + Math.sin(i / 7 + wave) * 26 + Math.sin(i / 3.1 + wave) * 7, h = high * (.62 + .38 * Math.sin(i / 2.3 + wave * 2) * Math.sin(i / 5));
        return '<rect x="' + n(x) + '" y="' + n(low - h) + '" width="8.5" height="' + n(h) + '" fill="url(#' + id + ')" opacity="' + n(.55 + .4 * Math.abs(Math.sin(i / 1.7 + wave))) + '"/>';
      }) + '</g>';
    }
    function pine(x, y, h) {
      return path('M' + n(x) + ' ' + n(y - h) + many(4, function (i) { var w = h * (.11 + i * .075), t = y - h + h * (i + 1) * .235; return 'L' + n(x + w) + ' ' + n(t) + 'L' + n(x + w * .45) + ' ' + n(t - 1); }) + 'L' + n(x + 2) + ' ' + y + 'L' + n(x - 2) + ' ' + y + many(4, function (j) { var i = 3 - j, w = h * (.11 + i * .075), t = y - h + h * (i + 1) * .235; return 'L' + n(x - w * .45) + ' ' + n(t - 1) + 'L' + n(x - w) + ' ' + n(t); }) + 'Z', '#04131f');
    }
    return {
      top: [300, '<defs>' + grad('a', [[0, '#8a5cff', 0], [.35, '#9b6bff', .5], [.75, '#3dffb0', .85], [1, '#d6ffe9', 0]]) + grad('b', [[0, '#ff5fc4', 0], [.45, '#b45cff', .45], [.85, '#38e6d0', .7], [1, '#c8fff4', 0]]) + '</defs>' +
        sky(d, 60, 260) + curtain('b', 128, 2, 150, 'ca-sway') + curtain('a', 196, .4, 190, 'ca-sway ca-other')],
      low: [170, '<defs>' + grad('m', [[0, '#dff4ff'], [.4, '#6fa3c4'], [1, '#17405c']]) + grad('m2', [[0, '#5f8fb0'], [1, '#123650']]) + grad('w', [[0, '#1f8f86'], [.5, '#0c4658'], [1, '#061a30']]) + '</defs>' +
        path('M0 88L38 48 60 68 104 22 142 66 170 50 214 88 252 40 296 74 332 34 370 70V120H0Z', 'url(#m2)') +
        path('M0 108L30 82 62 104 96 70 128 104 180 112 236 104 276 66 312 100 344 78 370 96V124H0Z', 'url(#m)') +
        path('M96 70L108 84 100 88 94 82 86 90 82 85ZM276 66L290 80 280 84 274 78 266 86 260 81Z', '#fff') +
        '<rect y="118" width="370" height="52" fill="url(#w)"/>' +
        many(9, function (i) { return '<rect x="' + n(d(20, 300)) + '" y="' + (122 + i * 5) + '" width="' + n(d(20, 70)) + '" height="1.6" rx="1" fill="#9dffd9" opacity="' + n(d(.15, .5)) + '"/>'; }) +
        path('M0 122Q50 110 92 128 60 142 0 146ZM370 118Q318 112 280 130 320 146 370 148Z', '#e9f8ff') +
        many(6, function (i) { return pine(6 + i * 15, 130 + (i % 2) * 6, 74 - i * 9); }) + many(6, function (i) { return pine(364 - i * 15, 132 + (i % 2) * 6, 80 - i * 10); })]
    };
  }

  // ---- Cherry blossom ----
  function flower(x, y, r, turn, light) {
    return '<g transform="translate(' + n(x) + ' ' + n(y) + ') rotate(' + n(turn) + ') scale(' + n(r) / 10 + ')">' + many(5, function (i) {
      return path('M0 0C-6 -3 -6 -10 -2 -11L0 -9 2 -11C6 -10 6 -3 0 0Z', light ? '#ffe3ef' : '#ffb3d3', ' transform="rotate(' + i * 72 + ')"');
    }) + dot(0, 0, 2, '#e8437f') + '</g>';
  }
  function sakura() {
    var d = dice(23);
    function spray(points, count, wide) {
      return many(count, function (i) { var p = points[i % points.length]; return flower(p[0] + d(-wide, wide), p[1] + d(-wide, wide) * .8, d(7, 12), d(0, 72), d(0, 1) > .4); });
    }
    var bark = '#2c1030';
    return {
      top: [620, '<defs>' + glow('g', [[0, '#fff2d8'], [.62, '#ffd9c9'], [.66, '#ffc2cf', .4], [1, '#ff9ec4', 0]]) + '</defs>' +
        dot(185, 76, 122, 'url(#g)', ' opacity=".9"') +
        '<g class="ca-bough">' + path('M-6 24C40 34 76 30 118 52 88 48 62 50 44 48 60 66 66 84 84 98 60 88 48 66 32 50 18 46 6 46 -6 46Z', bark) +
        spray([[6, 26], [24, 44], [44, 36], [66, 44], [92, 46], [112, 52], [52, 66], [70, 86], [84, 98], [14, 8], [44, 14]], 40, 13) + '</g>' +
        '<g class="ca-bough ca-other">' + path('M376 60C340 64 318 58 284 82 306 74 326 76 338 74 330 96 322 112 312 130 334 114 342 92 350 76 360 74 368 76 376 78Z', bark) +
        spray([[364, 62], [346, 70], [326, 66], [304, 74], [286, 84], [336, 96], [322, 114], [312, 128], [366, 86], [352, 44]], 36, 12) + '</g>' +
        many(16, function (i) { return '<g class="ca-fall"' + wait(i * .83) + '>' + path('M0 0C-5 -4 -4 -10 0 -11 4 -10 5 -4 0 0Z', i % 3 ? '#ffc4dc' : '#fff', ' transform="translate(' + n(d(6, 364)) + ' ' + n(d(-20, 60)) + ') rotate(' + n(d(0, 360)) + ')"') + '</g>'; })],
      low: [190, '<defs>' + grad('h', [[0, '#7a3a86'], [1, '#4a1f63']]) + grad('w', [[0, '#c8588f'], [1, '#3a1a5c']]) + '</defs>' +
        path('M0 96Q60 50 130 86T262 72 370 84V190H0Z', 'url(#h)', ' opacity=".75"') +
        '<g fill="#25103c">' + many(4, function (i) { var y = 104 - i * 23, w = 34 - i * 5; return '<path d="M' + (58 - w) + ' ' + y + 'Q' + (58 - w * .5) + ' ' + (y - 3) + ' ' + (58 - w * .5) + ' ' + (y - 11) + 'H' + (58 + w * .5) + 'Q' + (58 + w * .5) + ' ' + (y - 3) + ' ' + (58 + w) + ' ' + y + 'Z"/><rect x="' + n(58 - w * .5) + '" y="' + y + '" width="' + w + '" height="13"/><rect x="54" y="' + (y + 3) + '" width="3" height="7" fill="#ffd873"/><rect x="60" y="' + (y + 3) + '" width="3" height="7" fill="#ffd873"/>'; }) + '<path d="M56 25h4l-2-22z"/></g>' +
        path('M0 116Q80 100 150 126 90 150 0 150ZM370 112Q300 104 250 128 300 150 370 150Z', '#3b1650') +
        '<rect y="136" width="370" height="54" fill="url(#w)"/>' +
        many(10, function (i) { return '<rect x="' + n(d(10, 310)) + '" y="' + (142 + i * 4.6) + '" width="' + n(d(18, 60)) + '" height="1.6" rx="1" fill="#ffd9e8" opacity="' + n(d(.2, .6)) + '"/>'; }) +
        path('M206 144Q276 80 346 144H334Q276 98 218 144Z', '#e23d55') + '<path d="M204 134Q276 66 348 134" fill="none" stroke="#ff6b78" stroke-width="4"/>' +
        many(7, function (i) { var t = i / 6, x = 210 + 132 * t, y = 131 - 4 * 31 * t * (1 - t); return '<rect x="' + n(x - 1.5) + '" y="' + n(y - 3) + '" width="3" height="15" fill="#ff6b78"/>'; }) +
        many(12, function () { return flower(d(0, 120), d(176, 190), d(6, 10), d(0, 72), true); }) + many(8, function () { return flower(d(280, 370), d(178, 190), d(6, 10), d(0, 72), false); })]
    };
  }

  // ---- Volcano ----
  function volcano() {
    var d = dice(37);
    function river(p, w, cls) { return '<path d="' + p + '" fill="none" stroke="#ff4a12" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><path d="' + p + '" fill="none" stroke="#ff8a1f" stroke-width="' + w * .55 + '" stroke-linecap="round" stroke-linejoin="round"/><path class="' + cls + '" d="' + p + '" fill="none" stroke="#fff0a0" stroke-width="' + w * .22 + '" stroke-linecap="round" stroke-dasharray="26 34"/>'; }
    return {
      top: [620, '<defs>' + glow('g', [[0, '#ffe27a'], [.3, '#ff8a2a', .9], [.65, '#e8341a', .4], [1, '#e8341a', 0]]) + grad('c', [[0, '#5a1c22'], [.25, '#32121e'], [1, '#170a14']]) + grad('j', [[0, '#fff3a8'], [.5, '#ff9a26'], [1, '#f0431a']]) + '</defs>' +
        '<g fill="#3d1626">' + many(20, function (i) { var l = i % 2; return dot(l ? d(-10, 110) : d(262, 380), d(-6, 44), d(18, 34), i % 3 ? '#38131f' : '#52202c'); }) + '</g>' +
        dot(185, 104, 170, 'url(#g)', ' class="ca-pulse"') +
        '<g class="ca-jet">' + [[-1, 92, 14, 9], [-1, 66, 44, 7], [-1, 120, 44, 6], [1, 92, 12, 9], [1, 66, 40, 7], [1, 122, 50, 6]].map(function (a) {
          var x = 185 + a[0] * 34, to = 185 + a[0] * a[1], mid = 185 + a[0] * (a[1] * .62);
          return '<path d="M' + x + ' 128Q' + n(mid) + ' ' + (a[2] - 26) + ' ' + to + ' ' + (a[2] + 62) + '" fill="none" stroke="url(#j)" stroke-width="' + a[3] + '" stroke-linecap="round"/>';
        }).join('') + '</g>' +
        path('M96 128Q185 146 274 128C292 190 330 250 392 330V620H-22V330C40 250 78 190 96 128Z', 'url(#c)') +
        path('M96 128Q185 146 274 128Q262 116 185 116T96 128Z', '#ffb13a') +
        path('M96 128L108 141 118 135 130 146 150 139 168 147 190 141 210 147 228 138 244 145 256 134 274 128Q185 146 96 128Z', '#7a2a24') +
        river('M112 134C104 176 74 200 62 238S30 296 26 340 8 420 14 470', 11, 'ca-flow') + river('M258 134C266 172 300 196 306 236S344 300 344 350 366 430 358 480', 11, 'ca-flow ca-other') +
        river('M62 238C78 262 58 292 66 318', 6, 'ca-flow') + river('M306 236C292 262 312 284 304 312', 6, 'ca-flow ca-other') +
        many(26, function (i) { return dot(i % 2 ? d(6, 120) : d(250, 364), d(120, 330), d(1.2, 3), i % 3 ? '#ffb347' : '#ffe58a', ' class="ca-rise"' + wait(d(0, 7))); })],
      low: [110, '<defs>' + grad('l', [[0, '#ffd24a'], [.3, '#ff7a1c'], [1, '#b81e10']]) + '</defs>' +
        path('M0 56Q46 40 92 54T185 54 278 52 370 56V110H0Z', 'url(#l)') +
        many(12, function (i) { return '<rect x="' + n(d(0, 320)) + '" y="' + (62 + i * 4) + '" width="' + n(d(20, 56)) + '" height="2.4" rx="1.2" fill="#fff0a0" opacity="' + n(d(.3, .8)) + '"/>'; }) +
        path('M0 40L22 30 40 48 58 44 74 66 60 84 0 92ZM370 34L344 28 330 46 310 44 298 66 316 86 370 94Z', '#1c0b14') + path('M0 40L22 30 28 40 8 58ZM370 34L344 28 340 42 360 56Z', '#47202a') +
        path('M112 78L128 68 150 74 156 86 118 90ZM216 84L236 72 256 80 252 92 220 94Z', '#2a101a')]
    };
  }

  // ---- Sky castle ----
  function cloud(x, y, s, fill, more) { return '<g transform="translate(' + n(x) + ' ' + n(y) + ') scale(' + s + ')" fill="' + fill + '"' + (more || '') + '><path d="M-48 14A16 16 0 0 1-42-16 24 24 0 0 1 2-28 20 20 0 0 1 36-14 15 15 0 0 1 48 14Z"/></g>'; }
  function castle() {
    var d = dice(41);
    function tower(x, y, w, roof, bottom) {
      return '<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + (bottom - y) + '" fill="url(#s)"/><rect x="' + (x - w / 2 - 3) + '" y="' + y + '" width="' + (w + 6) + '" height="6" rx="1.5" fill="#fff"/>' +
        path('M' + (x - w / 2 - 5) + ' ' + y + 'Q' + (x - 3) + ' ' + (y - roof * .45) + ' ' + x + ' ' + (y - roof) + 'Q' + (x + 3) + ' ' + (y - roof * .45) + ' ' + (x + w / 2 + 5) + ' ' + y + 'Z', 'url(#r)') +
        '<path d="M' + x + ' ' + (y - roof) + 'v-13" stroke="#ffe28a" stroke-width="2"/>' + path('M' + x + ' ' + (y - roof - 13) + 'l14 4-14 5Z', '#ff5f9e') +
        path('M' + (x - 4) + ' ' + (y + 28) + 'v-8a4 4.5 0 0 1 8 0v8Z', '#ffd45e') + (bottom - y > 70 ? path('M' + (x - 4) + ' ' + (y + 54) + 'v-8a4 4.5 0 0 1 8 0v8Z', '#ffd45e') : '');
    }
    function balloon(x, y, s, a, b, cls) {
      return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><g class="' + cls + '">' + path('M0-30C20-30 27-14 24-2 20 12 8 20 6 26H-6C-8 20-20 12-24-2-27-14-20-30 0-30Z', a) + path('M0-30C9-24 11-8 9 4 7 14 3 22 2 26H-2C-3 22-7 14-9 4-11-8-9-24 0-30Z', b) +
        '<path d="M-6 26L-4 36M6 26L4 36" stroke="#fff" stroke-width="1"/><rect x="-5.5" y="35" width="11" height="8" rx="2" fill="#b3713a"/></g></g>';
    }
    return {
      top: [620, '<defs>' + grad('s', [[0, '#fff6fb'], [1, '#b9a8ee']]) + grad('r', [[0, '#ff8ac0'], [1, '#7a45d8']]) + grad('k', [[0, '#fff'], [.45, '#d9c8f7', .9], [1, '#7a5cc4', 0]]) + glow('g', [[0, '#ffe9b0', .9], [.5, '#ffb3d0', .4], [1, '#ffb3d0', 0]]) +
        grad('v', [[0, '#fff'], [.78, '#fff'], [.94, '#000'], [1, '#000']]) + '<mask id="o" maskUnits="userSpaceOnUse" x="-20" y="0" width="410" height="200"><rect x="-20" width="410" height="200" fill="url(#v)"/></mask></defs>' +
        sky(d, 26, 90) + dot(185, 90, 175, 'url(#g)') +
        '<g mask="url(#o)"><g fill="none" stroke-width="7" opacity=".75">' + ['#ff6b8b', '#ffb055', '#ffe96b', '#7be69a', '#6bc6ff', '#b48bff'].map(function (c, i) { return '<path d="M' + (-14 + i * 7) + ' 196A' + (199 - i * 7) + ' ' + (170 - i * 7) + ' 0 0 1 ' + (384 - i * 7) + ' 196" stroke="' + c + '"/>'; }).join('') + '</g>' +
        '<rect x="92" y="112" width="186" height="78" fill="url(#s)"/>' + many(12, function (i) { return '<rect x="' + (92 + i * 16) + '" y="104" width="10" height="9" fill="#fff"/>'; }) +
        tower(72, 104, 30, 46, 190) + tower(298, 104, 30, 46, 190) + tower(108, 70, 28, 44, 190) + tower(262, 70, 28, 44, 190) + '</g>' +
        cloud(120, 190, 1.15, 'url(#k)') + cloud(250, 190, 1.15, 'url(#k)') + cloud(185, 200, 1.2, 'url(#k)') + cloud(28, 190, 1.5, 'url(#k)') + cloud(342, 190, 1.5, 'url(#k)') +
        balloon(28, 58, .62, '#ff5f7e', '#ffd45e', 'ca-float') + balloon(344, 40, .72, '#3fb8f0', '#fff', 'ca-float ca-other')],
      low: [150, '<g class="ca-drift">' + cloud(30, 74, 1.5, '#7d5fc4') + cloud(180, 88, 1.7, '#7455bb') + cloud(330, 70, 1.6, '#7d5fc4') + '</g><g class="ca-drift ca-other">' + cloud(84, 112, 1.6, '#9377d6') + cloud(272, 114, 1.7, '#9377d6') + '</g>' +
        cloud(-4, 134, 1.7, '#e9dcff') + cloud(374, 134, 1.7, '#e9dcff') + cloud(140, 160, 1.6, '#a98de6') + cloud(240, 162, 1.5, '#a98de6')]
    };
  }

  // ---- Phoenix ----
  function phoenix() {
    var d = dice(53);
    // A feather that points up from 0, 0.
    function feather(len, wide, fill, line) {
      return path('M0 0C' + n(-wide) + ' ' + n(-len * .3) + ' ' + n(-wide) + ' ' + n(-len * .78) + ' 0 ' + n(-len) + 'C' + n(wide) + ' ' + n(-len * .78) + ' ' + n(wide) + ' ' + n(-len * .3) + ' 0 0Z', fill) + '<path d="M0 -6L0 ' + n(-len * .9) + '" stroke="' + line + '" stroke-width="1.2" opacity=".7"/>';
    }
    function wing(side) {
      function layer(count, from, to, long, short, wide, fill, line, x, y) {
        return many(count, function (i) { var t = i / (count - 1), a = from + (to - from) * t, len = long + (short - long) * Math.pow(t, 1.3);
          return '<g transform="translate(' + n(x + t * 5) + ' ' + n(y + t * 26) + ') rotate(' + n(a) + ')">' + feather(len, wide, fill, line) + '</g>'; });
      }
      return '<g transform="translate(185 0) scale(' + side + ' 1)"><g class="ca-wing">' +
        layer(11, 38, 142, 172, 96, 13, 'url(#f1)', '#ffd76a', 26, 92) + layer(9, 34, 132, 124, 70, 11, 'url(#f2)', '#fff0b0', 26, 92) + layer(7, 30, 122, 84, 52, 9, 'url(#f3)', '#fff', 26, 92) + '</g></g>';
    }
    function tail(side) {
      return '<g transform="translate(185 0) scale(' + side + ' 1)"><g class="ca-tail">' + [[166, 268, '#ff5a2a'], [170, 352, '#ffb02e'], [160, 432, '#e0307a']].map(function (t) {
        var x = t[0], y = t[1];
        return '<path d="M30 120C96 176 ' + (x + 6) + ' ' + (y - 120) + ' ' + x + ' ' + (y - 14) + '" fill="none" stroke="' + t[2] + '" stroke-width="7" stroke-linecap="round" opacity=".85"/><path d="M30 120C96 176 ' + (x + 6) + ' ' + (y - 120) + ' ' + x + ' ' + (y - 14) + '" fill="none" stroke="#ffe9a0" stroke-width="1.6"/>' +
          '<g transform="translate(' + x + ' ' + y + ') rotate(14)">' + path('M0 -26C16 -12 16 12 0 26 -16 12 -16 -12 0 -26Z', t[2]) + path('M0 -17C10 -8 10 8 0 17 -10 8 -10 -8 0 -17Z', '#ffd45e') + dot(0, 0, 6, '#3b1a8c') + dot(-1.5, -2, 2, '#9fe8ff') + '</g>';
      }).join('') + '</g></g>';
    }
    return {
      top: [620, '<defs>' + glow('g', [[0, '#fff3b8', .95], [.35, '#ffb03a', .6], [1, '#ff5a2a', 0]]) + grad('f1', [[0, '#ffcf4a'], [.45, '#f0432a'], [1, '#8a1a6a']]) + grad('f2', [[0, '#ffe88a'], [.6, '#ff8a26'], [1, '#e8382a']]) + grad('f3', [[0, '#fffbe0'], [1, '#ffbf3a']]) + '</defs>' +
        '<g transform="translate(185 84)"><g class="ca-spin" opacity=".3">' + many(18, function (i) { return path('M0 0L-13 -420 13 -420Z', '#ffc86a', ' transform="rotate(' + i * 20 + ')"'); }) + '</g></g>' +
        dot(185, 90, 165, 'url(#g)', ' class="ca-pulse"') + tail(1) + tail(-1) + wing(1) + wing(-1) +
        [-34, -17, 0, 17, 34].map(function (a) { return '<g transform="translate(185 76) rotate(' + a + ')">' + feather(74 - Math.abs(a) * .1, 6, 'url(#f3)', '#ff9a26') + '</g>'; }).join('') +
        many(30, function (i) { return dot(i % 2 ? d(4, 110) : d(260, 366), d(150, 520), d(1.2, 3.2), i % 3 ? '#ffc14a' : '#fff2b0', ' class="ca-rise"' + wait(d(0, 7))); })],
      low: [110, '<defs>' + grad('l', [[0, '#ffe07a'], [.4, '#ff7a26'], [1, '#c01f3a']]) + grad('l2', [[0, '#ff9a3a', .8], [1, '#a01a4a']]) + '</defs>' +
        '<g class="ca-flame">' + path('M0 110V56Q18 66 16 34 40 54 44 76 58 62 54 44 84 66 92 88 120 78 134 92T185 92 236 92 280 88Q290 66 318 42 312 62 328 76 332 52 354 30 352 62 370 54V110Z', 'url(#l2)') + '</g><g class="ca-flame ca-other">' +
        path('M0 110V80Q14 84 16 64 36 76 42 94 60 88 62 76 80 90 96 102T185 104 274 102Q290 90 306 74 308 90 326 94 336 76 352 62 354 84 370 78V110Z', 'url(#l)') + '</g>']
    };
  }

  var DRAW = { aurora: aurora, sakura: sakura, volcano: volcano, castle: castle, phoenix: phoenix }, kept = {}, copy = 0;
  // The drawings of a background as one text, '' for the ones that are only colours. Every copy on the page gets its own
  // names for its colours: a hidden copy would otherwise take them along.
  function svg(id) {
    if (!Object.prototype.hasOwnProperty.call(DRAW, id)) return '';
    var art = kept[id] = kept[id] || DRAW[id](), no = ++copy;
    return ['top', 'low'].map(function (part) {
      var name = 'ca' + no + part;
      return '<svg class="card-art ' + part + '" viewBox="0 0 370 ' + art[part][0] + '" aria-hidden="true" focusable="false">' + art[part][1].replace(/id="/g, 'id="' + name).replace(/url\(#/g, 'url(#' + name) + '</svg>';
    }).join('');
  }
  return { IDS: Object.keys(DRAW), svg: svg };
});
