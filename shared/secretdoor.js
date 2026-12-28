/* 🔒 The secret door in the player's room (cabin.html), and what is behind it.
 *
 * Kalle, 27 Dec 2026: locked for everyone, a look through the keyhole at 1000 Hall of Fame points, open at 5000. Behind it
 * is a neon hall with one golden machine and a game that exists nowhere else. The door never tells what is inside.
 *
 * GAME is the folder of that game. While it is empty the machine sleeps. The game asks SecretDoor.allowed() itself, so its
 * address alone lets nobody in, and goes back to cabin.html#hall.
 * How far the player has come is kept in "mb.room" as door: 0 locked, 1 may look, 2 unlocked, 3 has been opened. It never goes back.
 * No DOM here, so Node can test it. The drawings are ours, and what moves in them is a layer of its own in cabin.html. */
(function (root) {
  'use strict';
  var PEEK = 1000, OPEN = 5000, GAME = 'afterhours';

  function stage(points, was) { return Math.max(was || 0, points >= OPEN ? 2 : points >= PEEK ? 1 : 0); }
  // May this player go in? Only in a browser.
  function allowed() { try { return JSON.parse(root.localStorage.getItem('mb.room')).door >= 2; } catch (e) { return false; } }
  function num(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ','); }
  // What the player hears of it. points: null while the mailbox has not answered.
  function says(at, points) {
    var goal = at ? OPEN : PEEK;
    if (at > 1) return '';
    return (at ? 'The door opens at ' : '🔒 Locked. Look through the keyhole at ') + num(goal) + ' points' + (points == null ? '' : ' · ' + num(points) + '\u00a0/\u00a0' + num(goal));
  }

  function svg(w, h, art, more) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"' + (more ? ' ' + more : '') + '>' + art + '</svg>'; }
  function r(x, y, w, h, fill, rx, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function p(d, fill, stroke, w, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' : '') + (more ? ' ' + more : '') + '/>'; }
  function o(x, y, a, b, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  // A neon tube: a wide faint line, a clear one and a white core.
  function neon(d, c, w) { return p(d, null, c, w * 4, 'opacity=".16"') + p(d, null, c, w * 2, 'opacity=".4"') + p(d, null, c, w) + p(d, null, '#fff', w * .35, 'opacity=".85"'); }

  // ---------- the door, 160 x 330 ----------
  // The stone around it, and the light that waits inside.
  function frame() {
    var s = '<defs><linearGradient id="sd-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b0f6b"/><stop offset=".6" stop-color="#ff3fa4"/><stop offset="1" stop-color="#ffd76a"/></linearGradient></defs>' +
      p('M0 330V80Q0 0 80 0t80 80v250z', '#4b465f') + p('M18 330V84Q18 18 80 18t62 66v246z', 'url(#sd-in)');
    [[2, 300, 0], [2, 246, 1], [2, 192, 0], [2, 138, 1], [144, 300, 1], [144, 246, 0], [144, 192, 1], [144, 138, 0]].forEach(function (a) { s += r(a[0], a[1], 14, 48, a[2] ? '#6b6584' : '#5d5775', 4); });
    [-75, -45, -15, 15, 45, 75].forEach(function (a, i) { s += '<g transform="rotate(' + a + ' 80 82)">' + r(64, 2, 32, 15, i % 2 ? '#6b6584' : '#5d5775', 4) + '</g>'; });
    return svg(160, 330, s);
  }
  // The leaf itself, 124 x 312. at: how far the player has come.
  function leaf(at) {
    var s = '<defs><clipPath id="sd-c"><path d="M0 312V66Q0 0 62 0t62 66v246z"/></clipPath><linearGradient id="sd-g" x1="0" x2="1"><stop offset="0" stop-color="#b87a08"/><stop offset=".4" stop-color="#ffe98f"/><stop offset="1" stop-color="#c98d14"/></linearGradient></defs><g clip-path="url(#sd-c)">' + r(0, 0, 124, 312, '#3a2140');
    [0, 1, 2, 3].forEach(function (i) { s += r(2 + i * 31, 0, 28, 312, i % 2 ? '#523058' : '#5b3762') + p('M' + (12 + i * 31) + ' 60q5 50-2 100t3 110', null, 'rgba(20,6,30,.35)', 2.5); });
    [70, 236].forEach(function (y) { s += r(0, y, 124, 20, '#2a2536') + r(0, y, 124, 5, '#4a4460'); [12, 45, 79, 112].forEach(function (x) { s += o(x, y + 11, 4.5, 4.5, '#8b84a6') + o(x - 1, y + 10, 1.8, 1.8, '#cfc9e4'); }); });
    s += '</g>' + p('M80 128h30q6 0 6 6v56q0 6-6 6H80q-6 0-6-6v-56q0-6 6-6z', 'url(#sd-g)', '#7a5200', 2);
    if (at) s += o(95, 158, 22, 26, '#ff5ab0', 'opacity=".55"');
    s += p('M95 146a9 9 0 0 1 5 16l4 20H86l4-20a9 9 0 0 1 5-16z', at ? '#fff3c4' : '#1a0c22') + o(62, 52, 13, 13, '#2a2536') + p('M62 44v16M54 52h16', null, '#8b84a6', 4);
    // The chain and its padlock, until 5000 points.
    if (at < 2) s += p('M2 112 122 212M122 112 2 212', null, '#1c1826', 11) + p('M2 112 122 212M122 112 2 212', null, '#9a94b4', 6, 'stroke-dasharray="9 8"') + p('M46 158v-13q0-17 16-17t16 17v13', null, '#b9b3cf', 7) + r(37, 154, 50, 42, 'url(#sd-g)', 8, 'stroke="#7a5200" stroke-width="2"') + p('M62 166a6 6 0 0 1 3 11l2 10H57l2-10a6 6 0 0 1 3-11z', '#3a2140');
    return svg(124, 312, s);
  }
  // Light from under the door, on the floor. 260 x 60
  function spill() { return svg(260, 60, '<defs><radialGradient id="sd-l" cy=".1"><stop offset="0" stop-color="#ffe27a" stop-opacity=".95"/><stop offset=".4" stop-color="#ff3fa4" stop-opacity=".55"/><stop offset="1" stop-color="#7a3fff" stop-opacity="0"/></radialGradient></defs>' + o(130, 6, 130, 52, 'url(#sd-l)') + r(68, 0, 124, 5, '#fff3c4', 2)); }

  // ---------- the hall, 900 x 900, cut to the screen from the middle ----------
  function hall() {
    var s = '<defs><radialGradient id="sh-b" cy=".45"><stop offset="0" stop-color="#4a1a86"/><stop offset=".45" stop-color="#1f0c48"/><stop offset="1" stop-color="#090418"/></radialGradient><linearGradient id="sh-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1270"/><stop offset="1" stop-color="#0b0420"/></linearGradient></defs>' + r(0, 0, 900, 900, 'url(#sh-b)') + r(0, 600, 900, 300, 'url(#sh-f)');
    for (var i = -9; i <= 9; i++) s += p('M' + (450 + i * 34) + ' 600L' + (450 + i * 150) + ' 900', null, '#ff3fa4', 2, 'opacity=".55"');
    for (var y = 604, d = 7; y < 900; y += d, d *= 1.42) s += p('M0 ' + y.toFixed(0) + 'H900', null, '#ff3fa4', 2, 'opacity=".55"');
    // One arch behind another
    [[150, 110, '#38e0ff', 3], [215, 230, '#8f5bff', 4], [300, 20, '#ff3fa4', 6]].reverse().forEach(function (a) { var w = a[0], top = a[1] === 20 ? 90 : a[1] === 230 ? 170 : 240, low = 600 + (w - 120) * .5; s += neon('M' + (450 - w) + ' ' + low + 'V' + (top + w * .7) + 'Q' + (450 - w) + ' ' + top + ' 450 ' + top + 'T' + (450 + w) + ' ' + (top + w * .7) + 'V' + low, a[2], a[3]); });
    // Old machines asleep along the walls
    [[60, 690, 1.25], [165, 640, .9], [840, 690, 1.25], [735, 640, .9]].forEach(function (a) { s += '<g transform="translate(' + a[0] + ' ' + a[1] + ') scale(' + a[2] + ')">' + p('M-50 0V-90l10-22v-78q0-10 10-10h60q10 0 10 10v78l10 22V0z', '#150a2e', '#3c2470', 3) + r(-30, -176, 60, 50, '#0a0418', 4) + p('M-24-132 14-170', null, '#3c2470', 4) + '</g>'; });
    return svg(900, 900, s, 'preserveAspectRatio="xMidYMid slice"');
  }
  // The golden machine, 300 x 470. The screen is dark while it sleeps.
  // awake: it has a game. best: the player's record there, on its sign.
  function machine(awake, best) {
    var gold = 'url(#gm-g)';
    return svg(300, 470, '<defs><linearGradient id="gm-g" x1="0" x2="1"><stop offset="0" stop-color="#9a6200"/><stop offset=".22" stop-color="#ffdf70"/><stop offset=".5" stop-color="#f3b524"/><stop offset=".78" stop-color="#ffe98f"/><stop offset="1" stop-color="#9a6200"/></linearGradient><radialGradient id="gm-s"><stop offset="0" stop-color="#5a2fb0"/><stop offset="1" stop-color="#12062c"/></radialGradient></defs>' +
      o(150, 456, 146, 13, 'rgba(0,0,0,.5)') + p('M26 24Q26 6 46 6h208q20 0 20 18v66l-12 16v128l28 44v176H10V278l28-44V106L26 90z', gold, '#7a4a00', 3) +
      r(38, 18, 224, 62, '#2b0a4a', 12, 'stroke="#fff0ad" stroke-width="4"') + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return o(54 + i * 24, 25, 3.6, 3.6, i % 2 ? '#ff5ab0' : '#ffe27a') + o(54 + i * 24, 73, 3.6, 3.6, i % 2 ? '#ffe27a' : '#ff5ab0'); }).join('') +
      (best > 0 ? '<text x="150" y="62" text-anchor="middle" font-family="VBSilk, monospace" font-size="36" fill="#ffe27a">' + num(best) + '</text>' : [90, 150, 210].map(function (x) { return p('M0-15 4.4-5 15-4.500 6.700 2.500 9.500 13 0 7-9.500 13-6.700 2.500-15-4.500-4.400-5z', '#ffe27a', null, 0, 'transform="translate(' + x + ' 49)"'); }).join('')) +
      p('M52 104h196v128H52z', '#0a0418') + r(60, 110, 180, 116, 'url(#gm-s)', 12) + (awake ? o(124, 164, 10, 14, '#ffe27a') + o(176, 164, 10, 14, '#ffe27a') + p('M128 190q22 20 44 0', null, '#ffe27a', 7) : p('M112 168q12 12 24 0M164 168q12 12 24 0', null, '#c9a8ff', 6) + p('M142 190q8 6 16 0', null, '#c9a8ff', 5)) + p('M72 214 118 118', null, '#fff', 9, 'opacity=".1"') +
      p('M38 236h224l26 42H12z', '#ffe98f', '#7a4a00', 3) + p('M92 258v-24', null, '#4a2a6a', 7) + o(92, 230, 12, 12, '#e2405a') + o(88, 226, 4, 4, '#ffb3c0') + o(92, 262, 15, 5, '#7a4a00') + [[166, '#38e0ff'], [196, '#ff5ab0'], [226, '#8be06a']].map(function (a) { return o(a[0], 259, 12, 8, '#7a4a00') + o(a[0], 256, 11, 7, a[1]); }).join('') +
      r(32, 298, 236, 138, 'rgba(90,50,0,.28)', 10) + r(108, 322, 84, 92, '#5a3600', 8) + r(116, 330, 68, 76, '#2b0a4a', 5) + r(145, 346, 10, 34, '#ffe98f', 4) + o(150, 392, 7, 7, '#ff5ab0') +
      p('M56 318q22 50 0 98M244 318q-22 50 0 98', null, '#fff0ad', 5));
  }
  // The keyhole: everything black but the hole, 400 x 400 with a lot of black around it.
  function keyhole() {
    return svg(400, 400, '<defs><linearGradient id="kh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe98f"/><stop offset="1" stop-color="#8f5a00"/></linearGradient></defs>' +
      '<path fill-rule="evenodd" fill="#0d0713" d="M-3000-3000H3400V3400H-3000zM200 62A84 84 0 0 1 248 215L282 350H118L152 215A84 84 0 0 1 200 62z"/>' + p('M200 62A84 84 0 0 1 248 215L282 350H118L152 215A84 84 0 0 1 200 62z', null, 'url(#kh)', 9));
  }
  // Somebody looks back. 200 x 200
  function eye() { return svg(200, 200, o(100, 100, 96, 96, '#7a53c4') + o(100, 100, 74, 74, '#fff') + o(100, 104, 42, 42, '#2fa866') + o(100, 104, 24, 26, '#160a24') + o(88, 90, 10, 10, '#fff')); }

  var api = { PEEK: PEEK, OPEN: OPEN, GAME: GAME, stage: stage, allowed: allowed, says: says, frame: frame, leaf: leaf, spill: spill, hall: hall, machine: machine, keyhole: keyhole, eye: eye };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SecretDoor = api;
})(typeof self !== 'undefined' ? self : this);
