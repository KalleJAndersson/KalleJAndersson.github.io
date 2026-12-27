/* 🖼️ The pictures everyone uncovers together, one a week (Kalle, 26 Dec 2026). Every finished round in any game uncovers a
 * piece. A completed picture hangs on the arcade page the week after, and as a poster in the room of everyone who helped.
 *
 * Which picture, how many pieces and who helped is up to the mailbox (worker/guest-mailbox.js in vp, "Everyone together").
 * A NEW PICTURE: a drawing in ART and its name in NAMES here, and its id last in "pictures" in vp data/planner.json. The mailbox
 * needs no new code for it. Rooms (shared/room.js) get the poster by themselves.
 * Drawings are 600 x 400. k goes in front of every id in a drawing, so two of them can be on one page.
 * No DOM. Change it only in Peasant-s-Bargain/vp, js/posters.js: a workflow copies it to shared/ and planner/js/ on the games' site. */
(function (root) {
  'use strict';
  var W = 600, H = 400;
  function r(x, y, w, h, fill, rx, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function o(x, y, rx, ry, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function p(d, fill, stroke, w, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + (more ? ' ' + more : '') + '/>'; }
  function g(at, s, more) { return '<g transform="' + at + '"' + (more ? ' ' + more : '') + '>' + s + '</g>'; }
  function each(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }
  // The same "random" number every time.
  function rnd(i, k) { var x = Math.sin(i * 127.1 + (k || 0) * 311.7 + 7) * 43758.5453; return x - Math.floor(x); }
  function n1(x) { return Math.round(x * 10) / 10; }
  function fade(id, stops, flat) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (flat ? 1 : 0) + '" y2="' + (flat ? 0 : 1) + '">' + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join('') + '</linearGradient>'; }
  function halo(id, c) { return '<radialGradient id="' + id + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".85"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>'; }
  function back(k, stops) { return fade(k + 'sky', stops) + r(0, 0, W, H, 'url(#' + k + 'sky)'); }
  function stars(n, low, seed) { return each(n, function (i) { var s = n1(.7 + rnd(i, seed + 2) * 1.4); return o(n1(rnd(i, seed) * W), n1(rnd(i, seed + 1) * low), s, s, '#fff', 'opacity="' + n1(.4 + rnd(i, seed + 3) * .6) + '"'); }); }
  function cloud(x, y, s, c, op) { return g('translate(' + x + ' ' + y + ') scale(' + s + ')', '<path d="M-60 20a20 20 0 0 1 4-39 30 30 0 0 1 55-12 24 24 0 0 1 40 12 20 20 0 0 1 17 39z" fill="' + c + '"/>', op ? 'opacity="' + op + '"' : ''); }
  // A row of hills. y: their height at the left, up: how much they go up and down
  function hills(y, up, c, seed) { var d = 'M0 ' + H + 'V' + y; for (var x = 0; x < W; x += 100) d += 'q50 ' + n1(-up * (.4 + rnd(x, seed))) + ' 100 ' + n1((rnd(x, seed + 1) - .5) * up * .5); return p(d + 'V' + H + 'z', c); }
  function fir(x, y, s, c) { return p('M0-60 14-36H7L20-14H9L26 10H4V20H-4V10H-26L-9-14H-20L-7-36H-14z', c, null, 0, 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"'); }

  var ART = {
    // The harbour at midnight on New Year's Eve
    fireworks: function (k) {
      var burst = function (x, y, R, c, c2, n) {
        return o(x, y, R * 1.25, R * 1.25, 'url(#' + k + (c === '#ffd65a' ? 'hy' : c === '#ff6fb1' ? 'hp' : 'hb') + ')', 'opacity=".55"') + each(n, function (i) {
          var a = i * 2 * Math.PI / n, cx = Math.cos(a), cy = Math.sin(a), out = R * (i % 2 ? .72 : 1), col = i % 2 ? c2 : c;
          return p('M' + n1(x + cx * R * .22) + ' ' + n1(y + cy * R * .22) + 'Q' + n1(x + cx * out * .7) + ' ' + n1(y + cy * out * .7 - 3) + ' ' + n1(x + cx * out) + ' ' + n1(y + cy * out + R * .07), null, col, 2.600) + o(n1(x + cx * out), n1(y + cy * out + R * .07), 3.400, 3.400, '#fff');
        }) + o(x, y, 5, 5, '#fff');
      };
      var town = each(15, function (i) {
        var w = 44, x = i * 41 - 8, h = 46 + Math.round(rnd(i, 4) * 62), top = 292 - h, c = ['#3a2a6e', '#45307c', '#31245f', '#503486'][i % 4], roof = i % 3;
        return r(x, top, w - 2, h, c) + (roof === 0 ? p('M' + (x - 3) + ' ' + top + 'l' + (w / 2 + 2) + '-24 ' + (w / 2 + 2) + ' 24z', '#6b3f94') : roof === 1 ? p('M' + x + ' ' + top + 'v-14h12v8h18v-8h12v14z', c) : p('M' + x + ' ' + top + 'q21-30 42 0z', '#5a3a96')) +
          each(Math.floor(h / 20), function (j) { return each(3, function (q) { return rnd(i * 9 + j, q) > .34 ? r(x + 6 + q * 12, top + 9 + j * 19, 7, 10, rnd(i + j, q + 5) > .3 ? '#ffd87a' : '#ff9f6b', 1) : ''; }); });
      });
      return back(k, [[0, '#0d0b33'], [.55, '#33206f'], [.75, '#8a3c86']]) + halo(k + 'hy', '#ffd65a') + halo(k + 'hp', '#ff6fb1') + halo(k + 'hb', '#6fd8ff') + stars(60, 220, 3) +
        burst(300, 104, 92, '#ffd65a', '#fff0b8', 28) + burst(122, 92, 62, '#ff6fb1', '#ffc2de', 22) + burst(484, 84, 68, '#6fd8ff', '#c9f3ff', 24) + burst(208, 196, 36, '#6fd8ff', '#fff', 16) + burst(402, 188, 40, '#ff6fb1', '#ffd65a', 16) +
        p('M556 292C552 240 560 210 548 170', null, '#ffd65a', 3, 'stroke-dasharray="2 9"') + o(548, 168, 4, 4, '#fff') +
        town + r(0, 290, W, 12, '#1c1440') + fade(k + 'sea', [[0, '#4a2a74'], [1, '#120d3a']]) + r(0, 300, W, 100, 'url(#' + k + 'sea)') +
        each(70, function (i) { var c = ['#ffd65a', '#ff6fb1', '#6fd8ff', '#ffd87a'][i % 4], spot = [300, 122, 484, 402][i % 4], w = 12 + rnd(i, 11) * 34; return r(n1(spot + (rnd(i, 12) - .5) * 150 - w / 2), n1(308 + rnd(i, 13) * 88), n1(w), 2.600, c, 1.300, 'opacity="' + n1(.25 + rnd(i, 14) * .55) + '"'); }) +
        // A little boat with two who look up
        g('translate(150 344)', p('M-58 0H62L46 28H-42z', '#c9354f') + p('M-54 7H58', null, '#ffd65a', 4) + p('M8 0V-66', null, '#e9dcff', 4) + p('M12-62Q44-40 40-8H12z', '#fff4dc') + o(-24, -18, 9, 10, '#ffcfa3') + p('M-38 0q2-14 14-12 12-2 14 12z', '#3aa99f') + p('M-34-21q2-14 13-11 8 2 7 9z', '#e2405a') + o(-21, -34, 3.500, 3.500, '#fff') + p('M-58 30q14 7 28 0t28 0 28 0 28 0', null, '#8f7ad6', 3, 'opacity=".7"')) +
        g('translate(462 372)', p('M-40 0H44L34 17H-28z', '#2f7fb5') + p('M4 0V-40', null, '#e9dcff', 3) + p('M7-38Q30-24 27-5H7z', '#ffd65a'));
    },
    // The lighthouse that keeps a small boat safe
    lighthouse: function (k) {
      var wave = function (y, c, s, op) { var d = 'M-20 ' + y; for (var x = 0; x < 11; x++) d += 'q15-' + s + ' 30 0t30 0'; return p(d + 'V400H-20z', c, null, 0, op ? 'opacity="' + op + '"' : ''); };
      return back(k, [[0, '#132a5c'], [.5, '#3c5f9e'], [.78, '#f2a27c']]) + halo(k + 'h', '#fff3b0') + fade(k + 'b', [[0, '#fff3b0', .85], [1, '#fff3b0', 0]], true) + stars(46, 170, 21) +
        p('M508 41A34 34 0 1 1 468 92 31 31 0 0 0 508 41z', '#fff6da') + cloud(420, 142, .9, '#5d7fb8', .7) + cloud(560, 176, 1.100, '#7590c0', .6) + cloud(60, 60, .8, '#3a5a95', .8) +
        g('translate(174 101)', p('M0 0 430-44V74z', 'url(#' + k + 'b)') + g('scale(-1 1)', p('M0 0 200-26V44z', 'url(#' + k + 'b)'))) +
        wave(276, '#2f6d97', 10) + each(16, function (i) { return r(n1(300 + rnd(i, 31) * 280), n1(286 + rnd(i, 32) * 30), n1(14 + rnd(i, 33) * 30), 3, '#ffc79a', 1.500, 'opacity=".55"'); }) +
        p('M20 400C24 330 66 300 104 292 128 270 226 268 254 294 300 304 330 350 340 400z', '#2c3350') + p('M54 400C66 344 96 326 130 316 170 300 214 304 240 322 276 334 290 366 296 400z', '#434d73') + p('M96 306q28-22 70-19 48-2 74 18-60 12-144 1z', '#5fae6b') +
        // The house and the tower
        r(206, 252, 60, 46, '#fff4e0') + p('M198 254 236 226 274 254z', '#c9354f') + r(216, 266, 12, 14, '#ffd65a') + r(240, 268, 14, 30, '#7a4a2a', 2) + r(252, 226, 9, 18, '#8a4a3a') +
        '<clipPath id="' + k + 't"><path d="M150 120H198L212 300H136z"/></clipPath><g clip-path="url(#' + k + 't)">' + r(130, 120, 90, 182, '#fff7ea') + each(3, function (i) { return r(130, 146 + i * 60, 90, 30, '#e2405a'); }) + r(186, 120, 40, 182, 'rgba(40,20,70,.18)') + '</g>' +
        r(166, 190, 14, 20, '#33406b', 7) + r(166, 236, 14, 20, '#33406b', 7) + p('M162 300v-22q12-14 24 0v22z', '#7a4a2a') +
        r(142, 114, 64, 9, '#33406b', 3) + r(154, 84, 40, 32, '#ffe98a') + p('M154 84v32M167 84v32M181 84v32M194 84v32', null, '#33406b', 3) + p('M148 86Q174 48 200 86z', '#e2405a') + o(174, 60, 5, 5, '#ffd65a') + o(174, 100, 62, 62, 'url(#' + k + 'h)') +
        wave(338, '#235a83', 12, .92) + wave(366, '#17456c', 13) +
        // The boat, rocking home
        g('translate(446 326) rotate(-5)', p('M-62 0H68L50 34H-46z', '#ffb52e') + p('M-58 9H62', null, '#fff', 5) + r(-24, -34, 46, 34, '#fff4e0', 4) + r(-16, -26, 13, 13, '#6fc6e8', 2) + r(3, -26, 13, 13, '#6fc6e8', 2) + r(-30, -42, 58, 10, '#c9354f', 3) + p('M36 0V-62', null, '#7a4a2a', 4) + p('M38-60 62-50 38-40z', '#e2405a') + o(36, -66, 5, 5, '#ffe98a')) +
        p('M372 366q18-10 36 0t36 0 36 0 36 0 36 0', null, '#cfeaf5', 4, 'opacity=".8"') + p('M30 384q18-9 36 0t36 0 36 0 36 0', null, '#7fb6d3', 3, 'opacity=".7"') +
        p('M300 60q9-11 17 0 8-11 17 0M346 86q7-9 13 0 6-9 13 0', null, '#fff', 3);
    },
    // Balloons at sunrise
    balloons: function (k) {
      var balloon = function (x, y, s, c, c2, zig) {
        var id = k + 'b' + x, shape = 'M0-70C44-70 62-38 58-8 54 22 26 40 16 60H-16C-26 40-54 22-58-8-62-38-44-70 0-70z';
        return g('translate(' + x + ' ' + y + ') scale(' + s + ')', '<clipPath id="' + id + '">' + p(shape, '#000') + '</clipPath><g clip-path="url(#' + id + ')">' + r(-64, -74, 128, 140, c) + p('M-34-74Q-46 0-14 64H-2Q-24 0-14-74zM34-74Q46 0 14 64H2Q24 0 14-74z', c2) +
          (zig ? p('M-64-6l16 14 16-14 16 14 16-14 16 14 16-14 16 14 16-14v16l-16 14-16-14-16 14-16-14-16 14-16-14-16 14-16-14z', '#fff') : '') + p('M30-74Q80-20 16 64L70 66V-74z', 'rgba(60,10,80,.2)') + '</g>' + o(-26, -40, 9, 17, '#fff', 'opacity=".45" transform="rotate(24 -26 -40)"') +
          p('M-14 60-11 82M14 60 11 82', null, '#6b4226', 2.500) + r(-14, 81, 28, 20, '#b5763c', 4) + r(-16, 79, 32, 6, '#7a4a2a', 3) + o(-5, 74, 5, 6, '#ffcfa3') + o(6, 75, 4.500, 5.500, '#c98a5e'));
      };
      return back(k, [[0, '#5a6fd0'], [.4, '#f59ab0'], [.7, '#ffd9a0']]) + halo(k + 'h', '#fff2b8') + o(300, 268, 190, 190, 'url(#' + k + 'h)') + o(300, 262, 46, 46, '#fff6cf') +
        each(12, function (i) { var a = Math.PI + (i + .5) * Math.PI / 12; return p('M' + n1(300 + Math.cos(a) * 66) + ' ' + n1(262 + Math.sin(a) * 66) + 'L' + n1(300 + Math.cos(a) * 92) + ' ' + n1(262 + Math.sin(a) * 92), null, '#fff6cf', 5, 'opacity=".7"'); }) +
        cloud(84, 214, 1.100, '#fff', .8) + cloud(520, 226, 1.300, '#fff', .75) + cloud(402, 60, .8, '#ffe3ea', .9) + cloud(34, 40, .7, '#c7ccf5', .8) +
        hills(296, 50, '#a07ac0', 3) + hills(322, 46, '#7a62b0', 9) + hills(350, 34, '#3f8f7a', 14) +
        each(9, function (i) { return p('M' + (i * 70 - 14) + ' 400Q' + (i * 60 + 26) + ' 372 ' + (i * 50 + 80) + ' 354', null, i % 2 ? '#ffd65a' : '#63b38b', 9, 'opacity=".75"'); }) +
        each(13, function (i) { var x = 14 + i * 48; return o(x, 384 - (i % 3) * 6, 15, 15, i % 2 ? '#2c6f61' : '#357f6c') + r(x - 2, 386, 4, 14, '#5a3a2a'); }) +
        g('translate(446 348)', r(-22, -18, 44, 28, '#fff4e0') + p('M-28-16 0-38 28-16z', '#c9354f') + r(-6, -6, 12, 16, '#7a4a2a') + r(10, -11, 8, 8, '#ffd65a')) +
        balloon(214, 152, 1.350, '#e2405a', '#ffb52e', true) + balloon(424, 126, .92, '#3aa99f', '#fff0c4', false) + balloon(82, 108, .62, '#7a5bd0', '#ff9fc6', false) + balloon(540, 78, .46, '#ffb52e', '#e2405a', false) + balloon(326, 58, .4, '#3b72e0', '#bfe7fa', false) +
        p('M470 262q8-10 15 0 7-10 15 0M506 282q6-8 11 0 5-8 11 0', null, '#5a3a7a', 3);
    },
    // A tree house in the big forest
    treehouse: function (k) {
      var trunk = function (x, w, c) { return p('M' + (x - w) + ' 400Q' + (x - w * .5) + ' 200 ' + (x - w * .7) + ' 0H' + (x + w * .7) + 'Q' + (x + w * .5) + ' 200 ' + (x + w) + ' 400z', c); };
      var leaves = function (x, y, R, c, n, seed) { return each(n, function (i) { var a = rnd(i, seed) * 6.3, d = Math.sqrt(rnd(i, seed + 1)) * R; return o(n1(x + Math.cos(a) * d * 1.5), n1(y + Math.sin(a) * d * .75), n1(24 + rnd(i, seed + 2) * 20), n1(18 + rnd(i, seed + 2) * 14), c[i % c.length]); }); };
      var lamp = function (x, y) { return o(x, y + 7, 26, 26, 'url(#' + k + 'h)') + p('M' + x + ' ' + (y - 6) + 'v6', null, '#4a2c1a', 2) + o(x, y + 7, 7, 8.500, '#ffe07a') + r(x - 4, y - 2, 8, 4, '#4a2c1a', 1); };
      return back(k, [[0, '#0f3a4a'], [.6, '#2b7a6b'], [1, '#7fb56a']]) + halo(k + 'h', '#ffd65a') + o(420, 100, 120, 120, 'url(#' + k + 'h)', 'opacity=".5"') + o(420, 100, 30, 30, '#fff3c4') +
        [40, 120, 372, 470, 560].map(function (x, i) { return trunk(x, 13 + (i % 2) * 6, '#1f5a57'); }).join('') + leaves(80, 30, 90, ['#1c5553', '#236460'], 16, 41) + leaves(500, 20, 100, ['#1c5553', '#236460'], 18, 47) +
        hills(352, 26, '#2f6b4a', 5) +
        // The big tree
        p('M206 400C240 350 236 280 230 200L190 120 206 112 246 168 262 60H300L306 170 366 104 382 116 324 214C318 290 330 350 372 400z', '#7a4a2c') + p('M262 400C276 330 270 250 268 180M302 396C292 330 296 270 300 210', null, '#5f3720', 5) + o(284, 346, 15, 20, '#3f2415') + o(281, 342, 4, 5, '#ffe07a') + o(291, 342, 4, 5, '#ffe07a') +
        leaves(286, 48, 118, ['#3f9a55', '#4fb062', '#338a4c', '#63c072'], 46, 53) +
        // The house, its ladder and the bridge
        r(158, 252, 252, 13, '#a5683a', 3) + p('M190 264 236 306M378 264 334 306', null, '#8a5230', 9) + r(196, 168, 176, 86, '#d08a4a') + p('M196 190h176M196 212h176M196 233h176', null, '#b0703a', 3) + p('M178 172 284 104 390 172z', '#c9354f') + p('M200 164 284 112 368 164M224 164 284 128 344 164', null, '#a81f38', 4) +
        r(214, 188, 42, 38, '#ffe07a', 4) + p('M235 188v38M214 207h42', null, '#7a4226', 4) + r(312, 188, 40, 38, '#ffe07a', 4) + p('M332 188v38M312 207h40', null, '#7a4226', 4) + p('M268 254v-46q16-18 32 0v46z', '#7a4226') + o(293, 230, 2.500, 2.500, '#ffd65a') + o(332, 216, 8, 9, '#7a4226') + p('M325 210l2-9 5 5 5-5 2 9z', '#7a4226') +
        r(346, 116, 13, 32, '#8a4a3a') + cloud(376, 94, .34, '#e6f3ea', .8) +
        p('M162 252V226M200 252V226M368 252V226M406 252V226M158 228H200M368 228H410', null, '#8a5230', 5) + p('M170 264 150 400M192 264 178 400', null, '#8a5230', 6) + each(8, function (i) { return p('M' + (168 - i * 2.4) + ' ' + (278 + i * 16) + 'h21', null, '#a5683a', 5); }) +
        p('M410 256Q500 296 600 244', null, '#8a5230', 6) + p('M410 230Q500 268 600 216', null, '#c79a63', 3) + each(11, function (i) { var t = i / 10, x = 410 + t * 190, y = 256 + Math.sin(t * Math.PI) * 27 - t * 12; return p('M' + n1(x) + ' ' + n1(y) + 'v-26', null, '#c79a63', 2.500); }) +
        p('M158 176Q100 214 20 186', null, '#4a2c1a', 2) + [[34, 194], [70, 205], [108, 206], [140, 194]].map(function (a) { return lamp(a[0], a[1]); }).join('') + lamp(180, 180) + lamp(392, 180) + lamp(456, 252) + lamp(546, 246) +
        // Mushrooms and fireflies
        [[60, 384, 1], [92, 392, .7], [452, 386, 1.100], [492, 394, .7]].map(function (a) { return g('translate(' + a[0] + ' ' + a[1] + ') scale(' + a[2] + ')', r(-6, -14, 12, 22, '#fff4e0', 5) + p('M-22-12Q-18-36 0-36T22-12z', '#e2405a') + o(-9, -21, 4, 3.500, '#fff') + o(6, -27, 4, 3.500, '#fff') + o(12, -17, 3, 2.500, '#fff')); }).join('') +
        each(18, function (i) { return o(n1(rnd(i, 61) * 600), n1(280 + rnd(i, 62) * 110), 2.600, 2.600, '#f4ff9a', 'opacity=".9"'); });
    },
    // A whale that swims among the clouds
    skywhale: function (k) {
      return back(k, [[0, '#33307a'], [.45, '#8b62b8'], [.8, '#ffb3a0']]) + fade(k + 'w', [[0, '#4a7fc4'], [1, '#2f5596']]) + halo(k + 'h', '#fff0c0') + stars(60, 190, 71) + o(494, 92, 100, 100, 'url(#' + k + 'h)') + o(494, 92, 40, 40, '#fff3cf') + o(482, 82, 8, 7, '#efdba8') + o(506, 102, 11, 9, '#efdba8') +
        cloud(80, 118, .9, '#c79ad2', .7) + cloud(566, 190, 1, '#e0a0c4', .7) +
        // The whale
        p('M476 214C510 206 520 172 510 146 536 156 548 172 550 190 566 176 586 172 600 176 594 214 560 240 508 246z', '#3a68ad') +
        p('M70 230C74 158 150 122 244 126 350 130 430 176 520 214 512 244 486 262 452 268 380 316 280 328 196 316 116 304 68 282 70 230z', 'url(#' + k + 'w)') + p('M74 246C120 262 200 262 280 262 350 262 410 268 452 268 380 316 280 328 196 316 124 306 82 286 74 246z', '#dcebf7') +
        p('M104 268Q180 290 300 286M112 280Q190 302 290 298M130 292Q196 312 270 309', null, '#a9c4dd', 4) + p('M74 246C96 256 122 260 150 261', null, '#234378', 5) + o(152, 222, 11, 12, '#fff') + o(149, 224, 6.500, 7.500, '#1b2347') + o(147, 221, 2.200, 2.200, '#fff') + p('M138 204q13-9 27-2', null, '#234378', 4) + o(176, 246, 13, 7, '#ff9fb6', 'opacity=".6"') +
        p('M232 268C238 306 266 340 304 346 306 312 296 284 282 264z', '#2f5596') + each(15, function (i) { return o(n1(230 + rnd(i, 81) * 230), n1(150 + rnd(i, 82) * 44 + rnd(i, 81) * 34), n1(2.5 + rnd(i, 83) * 4), n1(2 + rnd(i, 83) * 3.5), '#9fc6ee', 'opacity=".75"'); }) +
        p('M196 124Q192 96 172 84M202 124Q202 88 204 72M208 124Q214 96 234 84', null, '#dff4ff', 6) + o(168, 80, 5, 5, '#dff4ff') + o(204, 62, 5, 5, '#dff4ff') + o(239, 80, 5, 5, '#dff4ff') +
        // A small village on its back
        p('M262 128Q330 108 404 158 390 164 372 160 316 140 262 134z', '#5fae6b') + r(286, 98, 26, 28, '#fff4e0') + p('M280 100 299 80 318 100z', '#e2405a') + r(295, 110, 9, 16, '#7a4a2a') + r(326, 92, 22, 42, '#ffd9a0') + p('M321 94 337 70 353 94z', '#7a5bd0') + r(332, 102, 9, 10, '#5a6fd0') + r(360, 116, 24, 32, '#fff4e0') + p('M355 118 372 100 389 118z', '#3aa99f') + r(367, 126, 9, 10, '#ffd65a') + o(274, 114, 10, 12, '#3f9a55') + r(272, 120, 4, 12, '#6b4226') +
        // Someone fishing for stars
        p('M404 156 440 104Q450 96 456 106', null, '#7a4a2a', 3) + p('M456 106V152', null, '#fff', 1.500) + p('M456 150l4 8 9 1-6.500 6 2 9-8.500-4.500-8.500 4.500 2-9-6.500-6 9-1z', '#ffe07a') + o(404, 138, 7, 8, '#ffcfa3') + p('M394 160q1-15 10-14 9-1 11 14z', '#ffb52e') + p('M396 136q8-13 17 0z', '#c9354f') +
        cloud(130, 372, 1.900, '#ffd9d0') + cloud(330, 390, 1.700, '#fff0ea') + cloud(520, 360, 2, '#ffd9d0') + cloud(10, 398, 1.500, '#fff0ea') + cloud(440, 402, 1.500, '#fff') + cloud(230, 404, 1.200, '#fff');
    },
    // The mountain train on its bridge
    train: function (k) {
      var wagon = function (x, c, c2) { return g('translate(' + x + ' 0)', r(0, 172, 92, 42, c, 5) + r(-3, 166, 98, 10, c2, 4) + each(4, function (i) { return r(9 + i * 20, 181, 14, 16, '#ffe9a8', 2); }) + r(0, 202, 92, 5, c2) + [18, 36, 58, 76].map(function (q) { return o(q, 217, 8, 8, '#2b2038') + o(q, 217, 3, 3, '#b9b1c9'); }).join('')); };
      return back(k, [[0, '#4fa3d8'], [.65, '#cdeaf5']]) + o(90, 70, 30, 30, '#fff3b8') + o(90, 70, 44, 44, '#fff3b8', 'opacity=".35"') +
        p('M-20 300 90 110 170 210 250 84 372 262 450 130 640 330V400H-20z', '#8aa4cf') + p('M90 110 122 150 104 162 88 148 66 158 58 166zM250 84 292 146 268 162 248 142 226 158 206 150zM450 130 494 176 470 190 448 170 424 184 416 184z', '#fff') + p('M-20 330Q80 230 190 276T400 262 620 300V400H-20z', '#5f8f8a') +
        each(12, function (i) { return fir(12 + i * 52, 300 - Math.round(rnd(i, 91) * 16), .7 + rnd(i, 92) * .3, '#3f7468'); }) +
        cloud(300, 52, .8, '#fff', .95) + cloud(544, 84, 1, '#fff', .95) +
        p('M0 400V340Q150 300 250 340T440 352 600 330V400z', '#d9803a') + p('M196 400Q250 366 300 368T420 400z', '#6fc6e8') + p('M236 392q20-8 40 0t40 0M280 378q14-6 28 0', null, '#fff', 3) +
        // The bridge: six arches
        '<path fill-rule="evenodd" d="M0 224H600V400H0z' + each(6, function (i) { return 'M' + (12 + i * 98) + ' 400V292q41-56 82 0V400z'; }) + '" fill="#b98f78"/>' + r(0, 224, W, 12, '#8f6656') + r(0, 236, W, 5, '#7a5346') + each(44, function (i) { return r(n1(rnd(i, 95) * 590), n1(244 + rnd(i, 96) * 18), 16, 6, '#a57c68', 2); }) + each(5, function (i) { return each(5, function (j) { return r(96 + i * 98 + (j % 2) * 5, 292 + j * 21, 9, 6, '#a57c68', 1); }); }) +
        p('M0 222H600', null, '#4a3a4d', 4) +
        // The train
        wagon(26, '#2f7fb5', '#1f5a86') + wagon(130, '#ffb52e', '#c9820f') + wagon(234, '#3aa99f', '#237a72') + p('M118 210h12M222 210h12M326 210h16', null, '#2b2038', 5) +
        r(340, 160, 48, 54, '#e2405a', 4) + r(334, 152, 60, 11, '#8f1f33', 4) + r(349, 170, 26, 20, '#ffe9a8', 3) + o(362, 183, 6, 7, '#7a4226') + p('M354 178q8-10 16 0z', '#2f7fb5') + r(386, 178, 86, 36, '#e2405a', 10) + r(404, 178, 7, 36, '#ffd65a') + r(438, 178, 7, 36, '#ffd65a') + p('M446 178v-30h-6v-8h26v8h-6v30z', '#2b2038') + p('M416 178q8-16 16 0z', '#ffd65a') + o(474, 194, 7, 7, '#ffe98a') + p('M466 214h26l-14-16z', '#8f1f33') +
        [[360, 214, 12], [394, 214, 12], [426, 217, 8], [450, 217, 8]].map(function (a) { return o(a[0], a[1], a[2], a[2], '#2b2038') + o(a[0], a[1], a[2] * .4, a[2] * .4, '#ffd65a'); }).join('') + p('M360 216h34', null, '#b9b1c9', 4) +
        [[454, 122, 13], [436, 104, 18], [406, 90, 23], [364, 84, 28], [314, 92, 22]].map(function (a, i) { return o(a[0], a[1], a[2] * 1.15, a[2], '#fff', 'opacity="' + (1 - i * .12) + '"'); }).join('') +
        [[24, 392, 1.500, '#b84d2a'], [122, 398, 1.200, '#e0a02e'], [470, 396, 1.300, '#b84d2a'], [574, 390, 1.600, '#e0a02e'], [218, 400, .8, '#c9622e']].map(function (a) { return fir(a[0], a[1], a[2], a[3]); }).join('');
    },
    // The robot that waters its garden
    robotgarden: function (k) {
      var flower = function (x, y, h, c, mid, n, R) { return p('M' + x + ' ' + y + 'q' + (h % 2 ? 9 : -9) + ' ' + (-h / 2) + ' 0 ' + (-h), null, '#2f8a4c', 6) + p('M' + x + ' ' + n1(y - h * .4) + 'q26-22 38-4-18 16-38 4z', '#3fa35c') + g('translate(' + x + ' ' + (y - h) + ')', each(n, function (i) { return o(0, -R, n1(R * .5), n1(R * .72), c, 'transform="rotate(' + n1(i * 360 / n) + ')"'); }) + o(0, 0, n1(R * .62), n1(R * .62), mid) + o(-R * .2, -4, 2.400, 3.200, '#4a2c1a') + o(R * .2, -4, 2.400, 3.200, '#4a2c1a') + p('M' + n1(-R * .24) + ' 4q' + n1(R * .24) + ' 8 ' + n1(R * .48) + ' 0', null, '#4a2c1a', 2.400)); };
      return back(k, [[0, '#7fd3ee'], [.8, '#e9f9e0']]) + o(520, 68, 38, 38, '#ffd65a') + each(12, function (i) { return p('M520 14v-14', null, '#ffd65a', 7, 'transform="rotate(' + i * 30 + ' 520 68)"'); }) + cloud(116, 66, 1.200, '#fff') + cloud(344, 48, .9, '#fff', .9) +
        hills(286, 60, '#9ad48a', 21) + g('translate(66 258)', r(0, 0, 92, 62, '#dff4ff', 3, 'opacity=".9"') + p('M-6 2 46-36 98 2z', '#bfe3f2') + p('M0 0V62M31-20V62M61-20V62M92 0V62M0 30H92', null, '#fff', 5) + o(20, 50, 12, 14, '#3fa35c') + o(74, 48, 14, 18, '#3fa35c') + o(74, 38, 5, 5, '#ff6fb1')) +
        hills(326, 30, '#5fb56a', 33) + p('M0 400V366Q140 340 300 356T600 350V400z', '#7a4a2c') + each(26, function (i) { return o(n1(rnd(i, 101) * 600), n1(374 + rnd(i, 102) * 22), 6, 3, '#5f3720'); }) +
        flower(442, 372, 190, '#ff6fb1', '#ffe07a', 9, 34) + flower(536, 378, 130, '#ffb52e', '#fff0c4', 8, 28) + flower(368, 380, 92, '#7a5bd0', '#ffe07a', 7, 23) + flower(62, 384, 84, '#e2405a', '#ffe07a', 8, 23) + flower(488, 388, 58, '#3b9fe0', '#fff0c4', 7, 18) + flower(116, 392, 46, '#ffb52e', '#fff0c4', 7, 15) +
        // The robot
        o(232, 382, 74, 9, 'rgba(40,20,10,.35)') + r(196, 330, 22, 44, '#8a97b5', 6) + r(246, 330, 22, 44, '#8a97b5', 6) + r(184, 366, 40, 16, '#5d6a8c', 8) + r(240, 366, 40, 16, '#5d6a8c', 8) +
        p('M180 268Q152 290 160 318', null, '#8a97b5', 13) + o(160, 322, 11, 11, '#5d6a8c') + r(176, 238, 112, 100, '#c9d6ea', 20) + r(196, 258, 72, 48, '#f4f8ff', 9) + p('M232 296C208 280 214 264 224 264 230 264 232 270 232 272 232 270 234 264 240 264 250 264 256 280 232 296z', '#ff5a8f') + o(206, 322, 5, 5, '#ffb52e') + o(224, 322, 5, 5, '#5fb56a') + r(240, 318, 28, 8, '#8a97b5', 4) +
        r(220, 222, 24, 20, '#8a97b5') + r(172, 142, 120, 84, '#dfe8f5', 24) + r(186, 158, 92, 50, '#24304f', 16) + o(212, 181, 10, 12, '#7ff0e0') + o(252, 181, 10, 12, '#7ff0e0') + p('M222 196q10 8 20 0', null, '#7ff0e0', 4) + r(160, 170, 14, 28, '#8a97b5', 5) + r(290, 170, 14, 28, '#8a97b5', 5) + p('M232 142V116', null, '#8a97b5', 6) + o(232, 108, 10, 10, '#e2405a') + o(229, 105, 3, 3, '#fff') +
        // A straw hat for the sun, and the watering can
        o(232, 146, 78, 11, '#e0b04a') + p('M192 144Q194 116 232 116T272 144z', '#f0c662') + p('M192 140Q232 150 272 140', null, '#e2405a', 7) +
        p('M284 268Q316 262 330 244', null, '#8a97b5', 13) + g('translate(338 232) rotate(16)', r(-6, -8, 46, 40, '#3b9fe0', 6) + p('M40 16 72-4', null, '#2a78b0', 9) + o(74, -6, 6, 11, '#2a78b0', 'transform="rotate(-32 74 -6)"') + p('M0-8Q18-34 36-8', null, '#2a78b0', 6)) + each(12, function (i) { return p('M' + n1(414 + (i % 4) * 9 + rnd(i, 111) * 4) + ' ' + n1(252 + Math.floor(i / 4) * 24 + rnd(i, 112) * 10) + 'l3 9', null, '#4fb4ea', 4); }) +
        // Butterflies
        [[330, 126, '#ff9fc6'], [96, 178, '#ffb52e'], [560, 176, '#b592f0']].map(function (a) { return g('translate(' + a[0] + ' ' + a[1] + ') rotate(-14)', o(-9, -5, 10, 8, a[2]) + o(9, -5, 10, 8, a[2]) + o(-7, 7, 7, 6, a[2]) + o(7, 7, 7, 6, a[2]) + p('M0-10V11', null, '#4a2c1a', 3)); }).join('');
    },
    // An arcade on the moon
    moonarcade: function (k) {
      var crater = function (x, y, w) { return o(x, y, w, w * .26, '#a9a3c9') + o(x, y + w * .06, w * .86, w * .18, '#8f88b5'); };
      return back(k, [[0, '#0a0826'], [1, '#331a66']]) + halo(k + 'h', '#ff5ab0') + halo(k + 'e', '#7fd3ff') + stars(110, 300, 121) + p('M0 130Q200 60 380 120T600 60V130Q460 190 330 170T0 200z', '#7a3fb0', null, 0, 'opacity=".28"') +
        // The earth, and a planet with a ring
        o(110, 100, 92, 92, 'url(#' + k + 'e)') + '<clipPath id="' + k + 'c"><circle cx="110" cy="100" r="58"/></clipPath><g clip-path="url(#' + k + 'c)">' + r(50, 40, 120, 120, '#2f86d0') + p('M60 60Q90 40 112 58 118 82 92 88 74 108 60 92zM118 92Q150 78 172 100V130Q146 150 128 134 108 118 118 92zM76 128Q96 122 102 140L88 162 70 150z', '#5fb56a') + p('M54 104Q90 92 130 104M96 70Q130 60 164 74M90 146Q120 138 160 146', null, '#fff', 6, 'opacity=".8"') + o(140, 124, 72, 72, 'none', 'stroke="rgba(10,8,38,.35)" stroke-width="44"') + '</g>' +
        g('translate(496 88) rotate(-16)', o(0, 0, 30, 30, '#ffb52e') + p('M-29-7Q0 4 29-7M-28 8Q0 18 28 8', null, '#e8862e', 5) + p('M-30 4C-62 14-58 24 0 14 58 4 62-10 30-8', null, '#ffe3a8', 6)) +
        p('M0 400V306Q150 262 320 276T600 300V400z', '#cfc9e6') + p('M0 400V352Q180 322 340 340T600 344V400z', '#bdb6da') + crater(74, 330, 44) + crater(540, 330, 36) + crater(452, 376, 50) + crater(196, 382, 34) +
        // The arcade: a dome with a neon sign
        o(310, 230, 190, 120, 'url(#' + k + 'h)', 'opacity=".55"') + p('M196 300V228Q196 128 310 128T424 228V300z', '#5a3aa8') + p('M214 300V230Q214 146 310 146T406 230V300z', '#2b1a5e') + r(184, 294, 252, 16, '#8f7ad6', 5) +
        each(4, function (i) { var x = [226, 262, 336, 372][i], c = ['#e2405a', '#3aa99f', '#ffb52e', '#3b72e0'][i]; return p('M' + x + ' 294v-62q0-8 8-8h12q8 0 8 8v62z', c) + r(x + 4, 232, 20, 18, ['#8be06a', '#ffd65a', '#6fd8ff', '#ff9fc6'][i], 2) + r(x + 4, 255, 20, 5, '#1d1440', 2) + o(x + 10, 257, 2, 2, '#fff36b') + o(x + 18, 257, 2, 2, '#ff5a8f'); }) + p('M298 294v-50q12-12 24 0v50z', '#ff5ab0') + r(302, 252, 16, 18, '#ffc4e6', 3) + o(317, 278, 2, 2, '#fff') +
        r(236, 168, 148, 40, '#1d1048', 9, 'stroke="#ff5ab0" stroke-width="4"') + g('translate(252 178)', [[0, '#fff36b'], [1, '#ff8fc8'], [2, '#6fd8ff'], [3, '#8be06a'], [4, '#fff36b']].map(function (a) { return p('M0-8 2.400-2.800 8-2.400 3.700 1.400 5 7 0 4-5 7-3.700 1.400-8-2.400-2.400-2.800z', a[1], null, 0, 'transform="translate(' + (6 + a[0] * 26) + ' 10) scale(1.250)"'); }).join('')) +
        p('M310 128V98', null, '#8f7ad6', 5) + o(310, 92, 8, 8, '#ff5a8f') + p('M294 82q-9 10 0 21M326 82q9 10 0 21', null, '#ff9fc6', 4) +
        // The rocket that brought the guests, and two of them
        g('translate(504 236)', p('M-22 48-42 88-18 76M22 48 42 88 18 76', '#c9354f') + p('M0-66Q34-22 24 74H-24Q-34-22 0-66z', '#f4f1ff') + p('M0-66Q18-42 23-16H-23Q-18-42 0-66z', '#e2405a') + o(0, 14, 13, 13, '#8f7ad6') + o(0, 14, 8.500, 8.500, '#9fe6ff') + p('M8-14Q24 20 14 74H24Q32 20 23-16z', 'rgba(60,30,120,.2)') + r(-16, 72, 32, 9, '#8f7ad6', 3)) +
        [[142, 316, 1, '#ffb52e'], [104, 344, .8, '#3aa99f']].map(function (a) { return o(a[0], a[1] + 40 * a[2], 26 * a[2], 5, 'rgba(40,20,80,.3)') + g('translate(' + a[0] + ' ' + a[1] + ') scale(' + a[2] + ')', r(-18, -2, 8, 30, '#d5dcf0', 4) + r(-13, -4, 28, 32, '#f7f9ff', 9) + r(-11, 22, 11, 18, '#e3e8f7', 4) + r(3, 22, 11, 18, '#e3e8f7', 4) + p('M14 4 30-12', null, '#f7f9ff', 8) + o(1, -20, 20, 19, '#f7f9ff') + o(4, -19, 14, 12, '#2b2358') + p('M-3-24q5-6 11-5', null, '#9fe6ff', 3) + r(-4, 6, 12, 8, a[3], 2)); }).join('') +
        p('M20 388q30-8 60 0M330 392q26-7 52 0M548 384q18-6 36 0', null, '#8f88b5', 4) + p('M232 28 286 12', null, '#fff', 3, 'opacity=".9"') + o(230, 29, 4, 4, '#fff');
    }
  };
  var NAMES = { fireworks: 'Midnight fireworks', lighthouse: 'The lighthouse', balloons: 'Morning balloons', treehouse: 'The tree house', skywhale: 'The sky whale', train: 'The mountain train', robotgarden: 'The robot gardener', moonarcade: 'The arcade on the moon' };

  function has(id) { return Object.prototype.hasOwnProperty.call(ART, id); }
  var count = 0;
  // The drawing without its <svg>, 600 x 400.
  function art(id) { return ART[id]('po' + (++count).toString(36)); }
  function draw(id) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + art(id) + '</svg>'; }

  // ---------- the cover ----------
  // As many squares as there are pieces, as near to 3:2 as it gets. What is left over in the last row was never covered.
  function grid(goal) { var cols = Math.ceil(Math.sqrt(goal * W / H)); return { cols: cols, rows: Math.ceil(goal / cols) }; }
  // Which squares are still covered after n pieces, the same for everyone in that week: [square number, ...]
  function covered(goal, n, week) {
    var list = [], seed = 0, i, j, t;
    for (i = 0; i < String(week).length; i++) seed = (seed * 31 + String(week).charCodeAt(i)) % 2147483647;
    for (i = 0; i < goal; i++) list.push(i);
    for (i = goal - 1; i > 0; i--) { seed = (seed * 48271 + 11) % 2147483647; j = seed % (i + 1); t = list[i]; list[i] = list[j]; list[j] = t; }
    return list.slice(Math.max(0, Math.min(goal, n)));
  }

  var api = { IDS: Object.keys(ART), NAMES: NAMES, W: W, H: H, has: has, art: art, draw: draw, grid: grid, covered: covered };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Posters = api;
})(typeof self !== 'undefined' ? self : this);
