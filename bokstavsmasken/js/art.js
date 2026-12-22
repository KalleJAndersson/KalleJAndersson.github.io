/* Ritade bakgrunder och masken själv, som SVG-text. Inga bildfiler. */
(function (root) {
  'use strict';
  var COLORS = ['#ff7eb6', '#ffb347', '#ffe066', '#7ed957', '#5ec8f2', '#b48cf2'];

  function svg(body) { return '<svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + body + '</svg>'; }
  function circ(x, y, r, fill, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" opacity="' + (o || 1) + '"/>'; }
  function rect(x, y, w, h, fill, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '"/>'; }
  function path(d, fill, o) { return '<path d="' + d + '" fill="' + fill + '" opacity="' + (o || 1) + '"/>'; }
  function cloud(x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#fff" opacity=".85"><circle r="22"/><circle cx="26" cy="-9" r="27"/><circle cx="55" cy="0" r="21"/><rect x="-8" y="0" width="70" height="21" rx="10"/></g>'; }
  function flowers(y) {
    var out = '';
    for (var i = 0; i < 12; i++) {
      var x = 18 + i * 34, yy = y + (i * 47) % 90, c = COLORS[i % 6];
      out += '<g transform="translate(' + x + ' ' + yy + ')">' + [0, 72, 144, 216, 288].map(function (a) {
        return '<circle r="5" cx="0" cy="-6" fill="' + c + '" transform="rotate(' + a + ')"/>'; }).join('') + circ(0, 0, 4, '#fff7c2') + '</g>';
    }
    return out;
  }
  function trees(y, color) {
    return [10, 70, 135, 262, 330, 392].map(function (x, i) {
      var h = 130 + (i * 37) % 60;
      return rect(x - 6, y - 20, 12, 50, '#9a6b4b', 4) + path('M' + x + ' ' + (y - h) + ' L' + (x + 42) + ' ' + y + ' L' + (x - 42) + ' ' + y + ' Z', color, 0.75);
    }).join('');
  }
  function hills(c) {
    return path('M0 330 Q100 250 210 320 T400 290 V600 H0Z', c[2]) + path('M0 430 Q130 350 260 420 T400 400 V600 H0Z', c[3]);
  }
  var SCENES = {
    hills: function (c) { return circ(330, 85, 40, '#ffd84d') + cloud(60, 90, 1) + cloud(200, 160, 0.7) + hills(c) + flowers(470); },
    picnic: function (c) {
      var cloth = '';
      for (var i = 0; i < 10; i++) for (var j = 0; j < 6; j++) if ((i + j) % 2) cloth += rect(i * 40, 360 + j * 40, 40, 40, '#ff8fa3');
      return circ(70, 85, 40, '#ffd84d') + cloud(220, 90, 1) + hills(c) + rect(0, 360, 400, 240, '#fff5f5') + '<g opacity=".55">' + cloth + '</g>';
    },
    sea: function (c) {
      var b = '';
      for (var i = 0; i < 14; i++) b += circ((i * 83) % 400, 60 + (i * 131) % 400, 5 + (i * 5) % 12, '#fff', 0.35);
      return b + path('M0 520 Q100 480 200 515 T400 500 V600 H0Z', c[2]) + path('M0 560 Q120 530 240 556 T400 545 V600 H0Z', c[3]) +
        path('M40 525 Q20 470 45 430 Q55 480 60 525Z', '#ff8f8f', 0.8) + path('M350 512 Q330 440 360 400 Q372 460 372 512Z', '#5fc98f', 0.8);
    },
    room: function (c) {
      var dots = '';
      for (var i = 0; i < 40; i++) dots += circ((i % 8) * 54 + (Math.floor(i / 8) % 2 ? 40 : 12), 30 + Math.floor(i / 8) * 80, 6, '#fff', 0.5);
      return dots + rect(0, 430, 400, 170, c[2]) + rect(0, 422, 400, 14, '#fff') + [470, 515, 560].map(function (y) { return rect(0, y, 400, 3, c[3]); }).join('') +
        '<ellipse cx="200" cy="530" rx="170" ry="48" fill="#fff3d6" opacity=".7"/>';
    },
    city: function (c) {
      var cols = ['#ffb3a7', '#ffd38a', '#a8dcc0', '#a9c7f7', '#d5b8f0'], b = '';
      for (var i = 0; i < 5; i++) {
        var h = 210 + (i * 67) % 130, x = i * 82 - 4;
        b += rect(x, 460 - h, 78, h, cols[i], 8);
        for (var j = 0; j < 6; j++) b += rect(x + 14 + (j % 2) * 30, 480 - h + Math.floor(j / 2) * 46, 20, 26, '#fffbe6', 4);
      }
      return cloud(60, 80, 1) + cloud(260, 60, 0.8) + b + rect(0, 460, 400, 140, c[2]) + [20, 120, 220, 320].map(function (x) { return rect(x, 525, 60, 8, '#fff', 4); }).join('');
    },
    forest: function (c) { return circ(80, 90, 36, '#ffe07a') + trees(340, '#6bb58a') + hills(c) + flowers(480); },
    snow: function (c) {
      var f = '';
      for (var i = 0; i < 30; i++) f += circ((i * 97) % 400, (i * 61) % 420, 2 + i % 4, '#fff', 0.9);
      return trees(350, '#8fbfae') + hills(c) + f;
    },
    night: function (c) {
      var s = '';
      for (var i = 0; i < 40; i++) s += circ((i * 97) % 400, (i * 53) % 400, 1.5 + i % 3, '#fff6c9', 0.9);
      return s + hills(c);
    }
  };
  function scene(level) {
    return '<div class="sceneBg" style="background:linear-gradient(' + level.c[0] + ',' + level.c[1] + ')">' + svg(SCENES[level.scene](level.c)) + '</div>';
  }

  // Maskens huvud (100 x 100).
  function head() {
    return '<svg class="head" viewBox="0 0 100 100" aria-hidden="true">' +
      '<path d="M36 22 Q28 6 18 8 M64 22 Q72 6 82 8" stroke="#4c8f36" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      circ(18, 9, 6, '#ff7eb6') + circ(82, 9, 6, '#ffb347') + circ(50, 56, 38, '#8fdc62') +
      circ(28, 66, 7, '#ff9db0', 0.8) + circ(72, 66, 7, '#ff9db0', 0.8) +
      '<g class="eyes">' + circ(37, 50, 9, '#fff') + circ(63, 50, 9, '#fff') + circ(39, 51, 5, '#33402c') + circ(61, 51, 5, '#33402c') + circ(41, 49, 1.8, '#fff') + circ(63, 49, 1.8, '#fff') + '</g>' +
      '<path class="mouth" d="M38 68 Q50 82 62 68 Z" fill="#b8384f"/></svg>';
  }
  root.Art = { scene: scene, head: head, COLORS: COLORS };
})(this);
