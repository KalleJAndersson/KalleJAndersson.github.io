/*
 * The farmhouse: the cozy room behind the 🏠 sign on the farm.
 *
 * A drawn room (inline SVG, no image files) with a stone fireplace, oak beams,
 * and a window that follows the real time of day. Playing unlocks furniture;
 * the player picks the name, the wall and floor colours and where things go.
 *
 * It uses the same save as the shared js/nook.js room it replaced
 * ({ name, wall, floor, cells: {spot: itemId}, seen, best }), so furniture that
 * was already placed is still there. Spots 0-11 are on the wall, 12-29 on the floor.
 */
(function (root) {
  'use strict';

  var KEY = 'fleeceToFortune.save.v1.room';
  var SAVE = 'fleeceToFortune.save.v1';
  var WALLS = ['#efdcb8', '#c9d8b8', '#bcd0dc', '#ecc4b8', '#d5c3dc', '#7a5744'];
  var FLOORS = ['#b07a48', '#80583a', '#cfae80', '#8f9a72', '#9a928c', '#c08a66'];

  // In unlock order. `at` is log10 of lifetime earnings, as before.
  var ITEMS = [
    { id: 'chair', name: 'Armchair', at: 0 },
    { id: 'yarn', name: 'Yarn basket', at: 1 },
    { id: 'bed', name: 'Quilted bed', at: 2 },
    { id: 'lamb', name: 'Pet lamb', at: 3 },
    { id: 'thread', name: 'Spinning wheel', at: 4 },
    { id: 'plant', name: 'Potted lemon tree', at: 5 },
    { id: 'painting', name: 'Family portrait', at: 6, wall: true },
    { id: 'clock', name: 'Cuckoo clock', at: 7, wall: true },
    { id: 'coat', name: 'Wool coat', at: 8, wall: true },
    { id: 'dog', name: 'Sleepy sheepdog', at: 9 },
    { id: 'tv', name: 'Old television', at: 10 },
    { id: 'gem', name: 'Golden fleece', at: 11 }
  ];
  var BY_ID = {};
  ITEMS.forEach(function (it) { BY_ID[it.id] = it; });

  // Where things can stand: spot number -> [x, y of the foot (or hook), size].
  var SPOTS = {
    3: [300, 62, 1], 4: [452, 62, 0.95], 5: [546, 62, 0.95], 1: [208, 84, 0.68],
    12: [66, 352, 0.86], 13: [158, 352, 0.86], 16: [446, 352, 0.86], 17: [540, 352, 0.86],
    18: [58, 440, 1], 19: [154, 440, 1], 20: [250, 440, 1], 21: [350, 440, 1], 22: [446, 440, 1], 23: [542, 440, 1],
    24: [64, 535, 1.14], 25: [160, 535, 1.14], 26: [254, 535, 1.14], 27: [348, 535, 1.14], 28: [442, 535, 1.14], 29: [536, 535, 1.14]
  };

  function isWall(spot) { return Number(spot) < 12; }
  function fits(id, spot) { return !!BY_ID[id] && !!SPOTS[spot] && isWall(spot) === !!BY_ID[id].wall; }

  /** Moves furniture from the old 6 x 5 grid to the nearest spot where it now fits. */
  function tidy(cells) {
    var out = {}, homeless = [], used = {};
    Object.keys(cells).forEach(function (c) {
      var id = cells[c];
      if (!BY_ID[id] || used[id]) return;
      used[id] = true;
      if (fits(id, c) && !out[c]) out[c] = id; else homeless.push([Number(c), id]);
    });
    homeless.forEach(function (h) {
      var col = h[0] % 6, row = Math.floor(h[0] / 6);
      var free = Object.keys(SPOTS).filter(function (s) { return !out[s] && fits(h[1], s); });
      free.sort(function (a, b) {
        function d(s) { return Math.abs(s % 6 - col) + 1.5 * Math.abs(Math.floor(s / 6) - row); }
        return d(a) - d(b);
      });
      if (free.length) out[free[0]] = h[1];
    });
    return out;
  }

  function unlocked(best) { return ITEMS.filter(function (it) { return best >= it.at; }); }
  function nextItem(best) { return ITEMS.filter(function (it) { return best < it.at; })[0] || null; }

  // ---- Furniture ---------------------------------------------------------
  // Floor pieces stand on (0, 0) and grow upwards; wall pieces hang from (0, 0).

  function rows(n, fn) { var s = ''; for (var i = 0; i < n; i++) s += fn(i); return s; }
  function shadow(w) { return '<ellipse cx="0" cy="0" rx="' + w + '" ry="' + (w * 0.17).toFixed(1) + '" fill="#2b1608" opacity=".28"/>'; }
  function curl(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }

  var ART = {
    chair: function () {
      return shadow(50) +
        '<path d="M-34-8l-4 10M34-8l4 10" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M-36-46Q-42-112 0-114Q42-112 36-46Z" fill="#a8473a"/><path d="M-27-46Q-32-103 0-105Q32-103 27-46Z" fill="#c25a48"/>' +
        '<g fill="#8f382d">' + curl(-12, -86, 2.6) + curl(12, -86, 2.6) + curl(0, -73, 2.6) + '</g>' +
        '<rect x="-38" y="-46" width="76" height="40" rx="9" fill="#a8473a"/><rect x="-30" y="-52" width="60" height="21" rx="10" fill="#d4705a"/>' +
        '<path d="M-52-54q0-14 12-14t12 14v44q0 6-6 6h-12q-6 0-6-6zM28-54q0-14 12-14t12 14v44q0 6-6 6h-12q-6 0-6-6z" fill="#b95041"/>' +
        '<path d="M-48-54q1-9 8-9M32-54q1-9 8-9" stroke="#e08d78" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M-24-110Q0-117 21-111L29-58Q18-52 8-57L-3-54-15-60-23-55Z" fill="#f3ead6"/>' +
        '<path d="M-22-98q22-7 45 0M-21-84q22-7 47 0M-21-70q23-7 48 0" stroke="#6f9a8d" stroke-width="4" fill="none"/>' +
        '<path d="M-23-55l-1 7M-15-60v8M-3-54v8M8-57v8M18-55l1 8M28-58l2 8" stroke="#f3ead6" stroke-width="2.5" stroke-linecap="round"/>';
    },
    yarn: function () {
      return shadow(36) +
        '<path d="M22-6q22 10 32 0" stroke="#d98a3a" stroke-width="2.5" fill="none"/>' +
        '<circle cx="-15" cy="-37" r="15" fill="#c9503f"/><path d="M-28-42q13-10 26 0M-29-35q14-10 27 0M-22-50q10 10 8 24" stroke="#e98d78" stroke-width="2" fill="none"/>' +
        '<circle cx="14" cy="-38" r="15" fill="#5d8f9c"/><path d="M1-42q13-10 26 0M0-35q14-10 28 0M8-51q10 10 8 24" stroke="#9cc6cf" stroke-width="2" fill="none"/>' +
        '<circle cx="0" cy="-49" r="14" fill="#e2b04a"/><path d="M-13-52q13-9 26 0M-13-45q13-9 26 0M-5-62q10 10 7 24" stroke="#f8dc95" stroke-width="2" fill="none"/>' +
        '<path d="M-26-70L6-34M28-72L-2-36" stroke="#8a5a2c" stroke-width="3" stroke-linecap="round"/><circle cx="-26" cy="-70" r="4" fill="#5b3a1c"/><circle cx="28" cy="-72" r="4" fill="#5b3a1c"/>' +
        '<path d="M-34-32H34L26-2Q0 4-26-2Z" fill="#b98146"/>' +
        '<path d="M-31-22H31M-29-12H29" stroke="#8d5b2a" stroke-width="2.5" stroke-dasharray="7 5"/><path d="M-31-17H31M-28-7H28" stroke="#dcab6c" stroke-width="2.5" stroke-dasharray="7 5" stroke-dashoffset="6"/>' +
        '<rect x="-37" y="-37" width="74" height="8" rx="4" fill="#d19a5a"/><path d="M-35-33H35" stroke="#8d5b2a" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<circle cx="54" cy="-7" r="8" fill="#d98a3a"/><path d="M47-9q7-5 14 0M48-4q7-4 12 0" stroke="#f6c383" stroke-width="1.6" fill="none"/>';
    },
    bed: function () {
      var c = ['#c9604d', '#f0dcb0', '#6f9a8d', '#e2b04a', '#8a6a9a'];
      return '<ellipse cx="0" cy="-1" rx="84" ry="11" fill="#2b1608" opacity=".28"/>' +
        '<path d="M-82-4V-92q0-8 7-8t7 8V-4z" fill="#7a4a24"/><path d="M70-4V-58q0-7 6-7t6 7V-4z" fill="#7a4a24"/>' +
        '<circle cx="-75" cy="-101" r="7" fill="#96602f"/><circle cx="76" cy="-66" r="6" fill="#96602f"/>' +
        '<path d="M-70-84q10-9 18 2V-40H-70z" fill="#96602f"/>' +
        '<rect x="-72" y="-26" width="146" height="15" rx="3" fill="#8b5629"/><rect x="-70" y="-44" width="142" height="22" rx="8" fill="#fbf3e2"/>' +
        '<path d="M-68-62q18-10 38-2 5 10-1 21-18 6-37 0-5-10 0-19z" fill="#fffaf0"/><path d="M-62-57q12-6 26-1" stroke="#e2d5bb" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
        '<clipPath id="fh-quilt"><path d="M-30-55Q20-66 72-50Q78-30 74-13Q20-6-30-13Q-34-34-30-55Z"/></clipPath>' +
        '<g clip-path="url(#fh-quilt)"><rect x="-36" y="-70" width="120" height="66" fill="#f0dcb0"/>' +
        rows(40, function (i) {
          var x = -36 + (i % 8) * 15, y = -68 + Math.floor(i / 8) * 14, k = (i * 3 + Math.floor(i / 8) * 2) % 5;
          return '<rect x="' + x + '" y="' + y + '" width="15" height="14" fill="' + c[k] + '" stroke="#fff6df" stroke-width="1.2" stroke-dasharray="2.5 2"/>' +
            (i % 3 === 0 ? '<path d="M' + (x + 7.5) + ' ' + (y + 3) + 'l4 4-4 4-4-4z" fill="#fff6df" opacity=".75"/>' : '');
        }) + '<path d="M-34-20Q20-10 80-22V0H-34Z" fill="#5a2f1c" opacity=".16"/></g>' +
        '<path d="M-30-55Q20-66 72-50" stroke="#fff6df" stroke-width="4" fill="none" stroke-linecap="round"/>';
    },
    lamb: function () {
      return shadow(30) +
        '<path d="M-14-12V-2M-5-10V0M9-10V0M17-12V-2" stroke="#4a3a34" stroke-width="5" stroke-linecap="round"/>' +
        '<g fill="#fff8ea">' + curl(-18, -26, 11) + curl(-6, -34, 12) + curl(8, -34, 12) + curl(18, -25, 11) + curl(8, -18, 11) + curl(-8, -18, 11) + '</g>' +
        '<path d="M-22-22q5 6 10 1q5 6 10 1q5 6 10 0q5 5 10-1" stroke="#e2d3b8" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<path d="M-29-28q-9-1-8 6 6 3 10-1z" fill="#fff8ea"/>' +
        '<path d="M14-48q-13-2-14 5 8 4 14-1zM36-48q13-2 14 5-8 4-14-1z" fill="#d9a893"/>' +
        '<ellipse cx="25" cy="-42" rx="12.5" ry="14" fill="#f6dcc8"/><g fill="#fff8ea">' + curl(18, -54, 6) + curl(26, -57, 7) + curl(33, -53, 5.5) + '</g>' +
        '<circle cx="21" cy="-42" r="2.2" fill="#2e201a"/><circle cx="31" cy="-42" r="2.2" fill="#2e201a"/><path d="M23-35l3 2.5 3-2.5" stroke="#b0705c" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<g fill="#f0a08c" opacity=".7">' + curl(17, -37, 2.6) + curl(35, -37, 2.6) + '</g>' +
        '<path d="M14-29q11 6 22 0" stroke="#c9503f" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="25" cy="-23" r="4" fill="#f0c04a"/>';
    },
    thread: function () {
      return shadow(44) +
        '<path d="M-34 0L-22-34M20 0L10-34M38 0L30-30" stroke="#6b4120" stroke-width="6" stroke-linecap="round"/><path d="M-40-30L42-40L42-32L-40-22Z" fill="#96602f"/>' +
        '<path d="M-12-32V-66" stroke="#7a4a24" stroke-width="6"/>' +
        '<circle cx="-12" cy="-68" r="34" fill="none" stroke="#8b5629" stroke-width="7"/><circle cx="-12" cy="-68" r="34" fill="none" stroke="#c08a4c" stroke-width="2"/>' +
        '<g class="fh-spin" style="transform-origin:-12px -68px">' + rows(8, function (i) {
          var a = i * Math.PI / 4; return '<path d="M-12-68L' + (-12 + Math.cos(a) * 31).toFixed(1) + ' ' + (-68 + Math.sin(a) * 31).toFixed(1) + '" stroke="#a86f38" stroke-width="3.4"/>';
        }) + '</g><circle cx="-12" cy="-68" r="6" fill="#5b3a1c"/>' +
        '<path d="M34-38V-96" stroke="#7a4a24" stroke-width="5" stroke-linecap="round"/><path d="M22-92q-2-20 12-24 14 4 12 24-2 15-12 15t-12-15z" fill="#fff6e4"/><path d="M26-96q8 5 16 0M25-88q9 5 18 0" stroke="#dccfb2" stroke-width="2.2" fill="none"/>' +
        '<path d="M32-79Q22-62 20-44" stroke="#fff6e4" stroke-width="2" fill="none"/><rect x="12" y="-48" width="16" height="9" rx="4" fill="#c9503f"/>';
    },
    plant: function () {
      return shadow(30) + '<path d="M0-34Q-4-60 0-82M-1-60Q-12-68-16-78M0-66Q10-72 15-84" stroke="#7a5230" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<g fill="#4c7a3c">' + curl(-20, -84, 17) + curl(18, -88, 18) + curl(0, -104, 20) + curl(0, -80, 16) + '</g>' +
        '<g fill="#6b9c50">' + curl(-23, -89, 10) + curl(14, -95, 11) + curl(-4, -111, 11) + '</g>' +
        '<g fill="#f4ca44">' + '<ellipse cx="-14" cy="-76" rx="5.5" ry="7"/><ellipse cx="22" cy="-78" rx="5.5" ry="7"/><ellipse cx="3" cy="-93" rx="5.5" ry="7"/><ellipse cx="-24" cy="-96" rx="5" ry="6"/>' + '</g>' +
        '<path d="M-22-34H22L16-2Q0 3-16-2Z" fill="#c4683f"/><rect x="-25" y="-40" width="50" height="10" rx="3" fill="#d98056"/><path d="M-17-20q6 7 11 0t11 0 11 0" stroke="#f4d9b4" stroke-width="2.6" fill="none"/>';
    },
    painting: function () {
      return '<path d="M-26 12L0-4L26 12" stroke="#6b4a28" stroke-width="2" fill="none"/><circle cx="0" cy="-4" r="3" fill="#d9a62e"/>' +
        '<rect x="-46" y="10" width="92" height="66" rx="4" fill="#8a5a1e"/><rect x="-43" y="13" width="86" height="60" rx="3" fill="#dcae4a"/><rect x="-36" y="20" width="72" height="46" fill="#a9cfd8"/>' +
        '<path d="M-36 48Q-14 34 8 46T36 42V66H-36Z" fill="#86ab5e"/><path d="M-36 56Q0 46 36 56V66H-36Z" fill="#6c9148"/><circle cx="24" cy="29" r="5" fill="#fbe08a"/>' +
        [[-20, 0.95], [2, 1.15], [22, 0.75]].map(function (p) {
          return '<g transform="translate(' + p[0] + ' 58) scale(' + p[1] + ')"><g fill="#fffaf0">' + curl(-5, -8, 5) + curl(1, -10, 5.5) + curl(6, -7, 5) + curl(0, -5, 5) + '</g><ellipse cx="9" cy="-11" rx="3.4" ry="4" fill="#3f332d"/><path d="M-4-1v4M4-1v4" stroke="#3f332d" stroke-width="1.8"/></g>';
        }).join('') + '<path d="M-43 13L-36 20M43 13L36 20M-43 73L-36 66M43 73L36 66" stroke="#a87c24" stroke-width="1.6"/>';
    },
    clock: function () {
      return '<path d="M-10 66V96M10 66V88" stroke="#c99a3a" stroke-width="1.6"/><path d="M-14 94h8l2 12h-12zM6 86h8l2 12H4z" fill="#6b4a28"/>' +
        '<g class="fh-tick" style="transform-origin:0 60px"><path d="M0 60V86" stroke="#c99a3a" stroke-width="2"/><circle cx="0" cy="89" r="5.5" fill="#e2b04a"/></g>' +
        '<rect x="-25" y="18" width="50" height="50" rx="3" fill="#7a4a24"/><path d="M-36 24L0-8L36 24L30 28L0 3L-30 28Z" fill="#54300f"/><path d="M-22 22L0 4L22 22Z" fill="#96602f"/>' +
        '<rect x="-6" y="12" width="12" height="11" rx="5" fill="#3a2008"/><path d="M-3 20q0-5 4-5 3 0 3 3l4 1-4 1q-1 2-4 2z" fill="#5d9cb0"/>' +
        '<circle cx="0" cy="44" r="17" fill="#fbf1da" stroke="#54300f" stroke-width="2.5"/>' +
        rows(12, function (i) { var a = i * Math.PI / 6; return '<circle cx="' + (Math.sin(a) * 13).toFixed(1) + '" cy="' + (44 - Math.cos(a) * 13).toFixed(1) + '" r="1.2" fill="#54300f"/>'; }) +
        '<path d="M0 44V34M0 44L7 48" stroke="#54300f" stroke-width="2.4" stroke-linecap="round"/>' +
        '<g fill="#6c9148"><ellipse cx="-27" cy="38" rx="5" ry="9" transform="rotate(20 -27 38)"/><ellipse cx="27" cy="38" rx="5" ry="9" transform="rotate(-20 27 38)"/><ellipse cx="-26" cy="58" rx="4.5" ry="8" transform="rotate(-20 -26 58)"/><ellipse cx="26" cy="58" rx="4.5" ry="8" transform="rotate(20 26 58)"/></g>';
    },
    coat: function () {
      return '<rect x="-40" y="-2" width="80" height="10" rx="4" fill="#7a4a24"/><g fill="#d9a62e">' + curl(-28, 4, 4) + curl(0, 4, 4) + curl(28, 4, 4) + '</g>' +
        '<path d="M0 6Q-20 12-27 24L-35 72Q-29 78-22 74L-18 46L-23 102Q0 110 23 102L18 46L22 74Q29 78 35 72L27 24Q20 12 0 6Z" fill="#41637e"/>' +
        '<path d="M0 14V105" stroke="#2f4a60" stroke-width="2.5"/><path d="M-15 11Q0 26 15 11L11 33Q0 40-11 33Z" fill="#f3e6cc"/><g fill="#f3e6cc">' + curl(-13, 16, 5) + curl(13, 16, 5) + curl(-9, 28, 5) + curl(9, 28, 5) + curl(0, 33, 5) + '</g>' +
        '<g fill="#e2b04a">' + curl(6, 50, 2.6) + curl(6, 64, 2.6) + curl(6, 78, 2.6) + '</g><path d="M-18 76h11v12h-11z" fill="#365470"/>' +
        '<g fill="#f3e6cc"><rect x="-37" y="68" width="16" height="8" rx="4"/><rect x="21" y="68" width="16" height="8" rx="4"/></g>' +
        '<path d="M28 6Q38 12 34 26Q40 46 36 58L29 58Q32 40 26 26Q24 12 28 6Z" fill="#c9503f"/><path d="M29 36h7M29 46h7" stroke="#f3d9b4" stroke-width="3"/>';
    },
    dog: function () {
      return '<ellipse cx="0" cy="-3" rx="54" ry="13" fill="#6f9a8d"/><ellipse cx="0" cy="-6" rx="47" ry="10" fill="#a3c4b6"/>' +
        '<path d="M-40-12Q-44-40-10-42Q26-44 32-16Q34-4 10-4H-30Q-40-4-40-12Z" fill="#3e3835"/><path d="M-6-42Q12-44 22-36Q20-20 6-14Q-8-22-6-42Z" fill="#fbf4e6"/>' +
        '<g class="fh-breathe" style="transform-origin:-14px -8px"><path d="M-38-14Q-38-36-14-37Q4-34 2-12Q-18-2-38-14Z" fill="#4d4642"/></g>' +
        '<path d="M-38-10Q-58-12-54-24Q-46-16-36-20Z" fill="#3e3835"/><path d="M-54-24q-3 6 2 9 4-1 6-3z" fill="#fbf4e6"/>' +
        '<path d="M8-8Q8-30 28-30Q46-28 48-14Q52-6 40-4H16Q8-3 8-8Z" fill="#3e3835"/><path d="M27-30Q33-30 34-20Q50-16 48-9Q46-4 36-5Q28-6 28-14Z" fill="#fbf4e6"/>' +
        '<ellipse cx="48" cy="-14" rx="4" ry="3" fill="#241c18"/><path d="M34-18q3 3 6 0M22-18q3 3 6 0" stroke="#b08a6a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<path d="M12-28Q4-24 8-10Q16-12 20-26Z" fill="#2c2725"/><path d="M8-6h16q5 4 0 6H8q-5-2 0-6z" fill="#fbf4e6"/>' +
        '<g class="fh-zzz" fill="#6b4a28" font-family="Georgia,serif" font-weight="bold"><text x="44" y="-32" font-size="13">z</text><text x="53" y="-44" font-size="17">z</text></g>';
    },
    tv: function () {
      return shadow(42) + '<path d="M-28-16L-36 0M28-16L36 0" stroke="#5b3a1c" stroke-width="6" stroke-linecap="round"/><path d="M0-74L-20-102M0-74L18-106" stroke="#4d4642" stroke-width="2.5"/><circle cx="-20" cy="-102" r="3" fill="#4d4642"/><circle cx="18" cy="-106" r="3" fill="#4d4642"/>' +
        '<rect x="-46" y="-76" width="92" height="62" rx="9" fill="#96602f"/><rect x="-42" y="-72" width="84" height="54" rx="7" fill="#7a4a24"/>' +
        '<rect x="-37" y="-67" width="54" height="44" rx="9" fill="#2d3b3c"/><rect class="fh-tv" x="-34" y="-64" width="48" height="38" rx="7" fill="#a9cfd8"/><path d="M-34-38Q-12-48 14-38V-33Q14-26 7-26H-27Q-34-26-34-33Z" fill="#86ab5e"/>' +
        '<g fill="#fffaf0">' + curl(-15, -40, 6) + curl(-8, -43, 6) + curl(-2, -39, 6) + curl(-8, -37, 6) + '</g><ellipse cx="4" cy="-43" rx="3.5" ry="4.5" fill="#3f332d"/>' +
        '<path d="M-30-58q6-5 14-4" stroke="#fff" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>' +
        '<g fill="#e2b04a">' + curl(30, -58, 5.5) + curl(30, -43, 5.5) + '</g><path d="M23-31h14M23-26h14" stroke="#54300f" stroke-width="2"/>' +
        '<path d="M-24-76q24-8 48 0l5 9-9-3-8 5-9-5-9 5-9-5-9 3z" fill="#f3ead6"/>';
    },
    gem: function () {
      return shadow(32) + '<path d="M-28-24H28L24-2Q0 3-24-2Z" fill="#7a4a24"/><rect x="-32" y="-30" width="64" height="9" rx="3" fill="#96602f"/><rect x="-14" y="-17" width="28" height="9" rx="2" fill="#e2b04a"/>' +
        '<path d="M-26-30V-76Q-26-104 0-104T26-76V-30Z" fill="#dff1f2" opacity=".45"/>' +
        '<path d="M0-90Q12-90 14-80Q24-82 22-70Q17-64 17-58Q24-50 18-42Q10-42 8-36Q0-40-8-36Q-10-42-18-42Q-24-50-17-58Q-17-64-22-70Q-24-82-14-80Q-12-90 0-90Z" fill="#e8b32e"/>' +
        '<g fill="none" stroke="#fbe08a" stroke-width="2.6" stroke-linecap="round"><path d="M-9-78q4-5 8 0t8 0M-13-66q4-5 8 0t8 0 8 0M-11-54q4-5 8 0t8 0M-9-44q4-4 8 0t8 0"/></g>' +
        '<path d="M-26-30V-76Q-26-104 0-104T26-76V-30Z" fill="none" stroke="#fff" stroke-width="2.4" opacity=".85"/><path d="M-19-46V-74q1-12 8-17" stroke="#fff" stroke-width="3.4" fill="none" opacity=".8" stroke-linecap="round"/><circle cx="0" cy="-107" r="4" fill="#e2b04a"/>' +
        '<path class="fh-glint" d="M24-94l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff6c8"/>';
    }
  };

  // Close-ups for the smaller or wider pieces in the tray.
  var BOX = { bed: '-88 -112 176 122', yarn: '-50 -86 118 98', lamb: '-40 -72 84 80', dog: '-62 -76 132 92', painting: '-54 -12 108 98', gem: '-46 -116 92 124' };

  function pic(id) {
    return '<svg viewBox="' + (BOX[id] || (BY_ID[id].wall ? '-60 -12 120 124' : '-64 -128 128 138')) + '" aria-hidden="true">' + ART[id]() + '</svg>';
  }

  // ---- The room ----------------------------------------------------------

  /** What the window shows: follows the player's own clock. */
  function sky(hour) {
    if (hour >= 21 || hour < 6) return { top: '#182646', low: '#3c4f7c', hill: '#2c4644', hill2: '#223836', wool: '#b9c2d6', dark: 0.2, night: true };
    if (hour >= 17 || hour < 8) return { top: '#7a6ba0', low: '#f6b27a', hill: '#6f8a56', hill2: '#58734a', wool: '#ffeedb', dark: 0.15 };
    return { top: '#8cc6e2', low: '#dff1ee', hill: '#93bb68', hill2: '#7aa552', wool: '#fffaf0', dark: 0 };
  }

  function windowArt(k) {
    return '<g transform="translate(34 84)">' +
      '<rect x="-8" y="-8" width="132" height="128" rx="5" fill="#6b4120"/>' +
      '<clipPath id="fh-win"><rect width="116" height="110"/></clipPath><g clip-path="url(#fh-win)">' +
      '<rect width="116" height="110" fill="url(#fh-sky)"/>' +
      (k.night
        ? '<circle cx="86" cy="24" r="11" fill="#fbf0c4"/><circle cx="81" cy="21" r="10" fill="#22325a"/>' + rows(12, function (i) { return '<circle cx="' + (i * 37 % 112 + 2) + '" cy="' + (i * 23 % 48 + 4) + '" r="' + (1 + i % 2 * 0.5) + '" fill="#fff6d8"/>'; })
        : '<circle cx="88" cy="' + (k.dark ? 50 : 24) + '" r="12" fill="#fff0b0"/><g fill="#fff" opacity=".8"><ellipse cx="30" cy="22" rx="15" ry="5"/><ellipse cx="38" cy="18" rx="9" ry="5"/></g>') +
      '<path d="M0 66Q30 48 62 62T116 56V110H0Z" fill="' + k.hill + '"/><path d="M0 84Q50 68 116 82V110H0Z" fill="' + k.hill2 + '"/>' +
      '<path d="M96 58l8-22 8 22z" fill="' + k.hill2 + '"/>' +
      [[24, 84], [74, 78]].map(function (p) { return '<g transform="translate(' + p + ')"><g fill="' + k.wool + '">' + curl(-4, -4, 4) + curl(2, -5, 4.5) + curl(5, -3, 4) + '</g><circle cx="9" cy="-6" r="2.6" fill="#3f332d"/></g>'; }).join('') +
      '</g><path d="M58 0V110M0 52H116" stroke="#8b5629" stroke-width="6"/><rect width="116" height="110" fill="none" stroke="#96602f" stroke-width="6"/>' +
      '<rect x="-14" y="112" width="144" height="11" rx="3" fill="#96602f"/><rect x="-14" y="112" width="144" height="4" rx="2" fill="#b57d44"/>' +
      // herbs and a mug on the sill
      '<g transform="translate(20 112)"><g fill="#6c9148">' + curl(-6, -18, 6) + curl(3, -21, 7) + curl(9, -16, 5) + '</g><path d="M-9-13H12L9 0H-6Z" fill="#c4683f"/></g>' +
      '<g transform="translate(92 112)"><rect x="-8" y="-13" width="15" height="13" rx="2" fill="#5d8f9c"/><path d="M7-10q7 0 5 5-1 3-5 2" stroke="#5d8f9c" stroke-width="2.6" fill="none"/><path class="fh-steam" d="M-3-17q-4-5 0-9t0-9M3-17q-4-5 0-9" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/></g>' +
      // curtains
      '<path d="M-20-16H136" stroke="#6b4120" stroke-width="6" stroke-linecap="round"/><circle cx="-21" cy="-16" r="5" fill="#96602f"/><circle cx="137" cy="-16" r="5" fill="#96602f"/>' +
      '<path id="fh-cur" d="M-15-14H30Q28 26 2 58Q-6 64-6 70L4 116H-17Z" fill="#c9604d"/><path d="M-7-14Q-6 30-9 60M6-14Q6 26-4 52M18-14Q16 16 4 40" stroke="#a8473a" stroke-width="3" fill="none"/><path d="M-16 62L2 58L0 68L-15 70Z" fill="#e2b04a"/>' +
      '<g transform="translate(116 0) scale(-1 1)"><path d="M-15-14H30Q28 26 2 58Q-6 64-6 70L4 116H-17Z" fill="#c9604d"/><path d="M-7-14Q-6 30-9 60M6-14Q6 26-4 52M18-14Q16 16 4 40" stroke="#a8473a" stroke-width="3" fill="none"/><path d="M-16 62L2 58L0 68L-15 70Z" fill="#e2b04a"/></g>' +
      '</g>';
  }

  function stones() {
    var c = ['#a79a8a', '#948878', '#b5a897', '#8a7d6e', '#9e9080'], s = '', n = 0;
    for (var y = 0; y < 7; y++) {
      for (var x = (y % 2 ? -14 : 0); x < 172; x += 30 + (n * 7 % 3) * 5) {
        n++;
        s += '<rect x="' + (214 + x) + '" y="' + (176 + y * 19) + '" width="' + (28 + n * 5 % 9) + '" height="17" rx="6" fill="' + c[n * 3 % 5] + '"/>';
      }
    }
    return s;
  }

  function fireplace() {
    return '<path d="M232 46H368V160H232Z" fill="#000" opacity=".07"/>' +
      '<clipPath id="fh-stone"><path d="M214 176H386V312H214Z"/></clipPath><rect x="214" y="176" width="172" height="136" fill="#6f6355"/><g clip-path="url(#fh-stone)">' + stones() + '</g>' +
      '<path d="M246 312V240Q246 204 300 204T354 240V312Z" fill="#5c5044"/><path d="M254 312V242Q254 212 300 212T346 242V312Z" fill="#1f120c"/><path d="M254 312V242Q254 212 300 212T346 242V312Z" fill="url(#fh-hearth)"/>' +
      '<g class="fh-fire"><path class="f1" d="M272 302Q262 276 282 256Q284 268 292 270Q290 244 306 226Q308 250 320 258Q326 252 325 244Q342 274 328 302Z" fill="#e8622a"/>' +
      '<path class="f2" d="M280 302Q274 282 290 268Q292 278 298 278Q298 258 308 246Q310 266 318 274Q328 288 320 302Z" fill="#f8a332"/>' +
      '<path class="f3" d="M289 302Q286 288 297 280Q300 288 304 270Q316 288 311 302Z" fill="#ffe58a"/></g>' +
      '<g stroke-linecap="round"><path d="M268 304L330 296" stroke="#5b3518" stroke-width="11"/><path d="M272 296L334 304" stroke="#76481f" stroke-width="11"/><circle cx="334" cy="304" r="4" fill="#d2a062"/><circle cx="268" cy="304" r="4" fill="#d2a062"/></g>' +
      '<g class="fh-sparks" fill="#ffd36a">' + curl(286, 262, 1.8) + curl(312, 250, 1.5) + curl(300, 240, 1.7) + '</g>' +
      // mantel with books, candle, jar and stockings
      '<rect x="200" y="160" width="200" height="16" rx="3" fill="#7a4a24"/><rect x="200" y="160" width="200" height="5" rx="2" fill="#a86f38"/><path d="M216 176h14v12q-7 6-14 0zM370 176h14v12q-7 6-14 0z" fill="#5b3518"/>' +
      '<rect x="210" y="138" width="8" height="22" fill="#6f9a8d"/><rect x="219" y="134" width="9" height="26" fill="#c9604d"/><rect x="229" y="140" width="7" height="20" fill="#e2b04a"/><path d="M238 160l4-22 7 1-4 21z" fill="#5a6f94"/>' +
      '<g transform="translate(384 160)"><ellipse cx="0" cy="-1" rx="10" ry="3" fill="#c99a3a"/><rect x="-4" y="-20" width="8" height="19" rx="2" fill="#fff3d8"/><path class="fh-flame" d="M0-36q7 8 4 13-4 5-8 0-3-5 4-13z" fill="#ffc84a"/></g>' +
      '<g transform="translate(362 160)"><rect x="-8" y="-18" width="16" height="18" rx="4" fill="#dfeceb" opacity=".85"/><rect x="-7" y="-20" width="14" height="4" rx="1" fill="#96602f"/><g>' + '<circle cx="-3" cy="-5" r="3.4" fill="#c9604d"/><circle cx="3" cy="-6" r="3.4" fill="#e2b04a"/><circle cx="0" cy="-11" r="3.2" fill="#6f9a8d"/></g></g>' +
      '<path d="M200 300H400L410 322H190Z" fill="#8a7d6e"/><path d="M190 322H410V328H190Z" fill="#6f6355"/><path d="M250 300l-6 22M300 300v22M350 300l6 22" stroke="#6f6355" stroke-width="2"/>' +
      // log basket and poker beside the hearth
      '<g transform="translate(392 318)"><circle cx="-7" cy="-20" r="7" fill="#d2a062"/><circle cx="7" cy="-21" r="7" fill="#c08a4c"/><circle cx="0" cy="-30" r="7" fill="#dcb27a"/><g fill="none" stroke="#8b5629" stroke-width="1.4"><circle cx="-7" cy="-20" r="3.6"/><circle cx="7" cy="-21" r="3.6"/><circle cx="0" cy="-30" r="3.6"/></g><path d="M-18-17H18L14 0H-14Z" fill="#a86f38"/><path d="M-17-11H17M-15-5H15" stroke="#6b4120" stroke-width="2" stroke-dasharray="6 4"/></g>';
  }

  function floorArt() {
    var s = '', y = 300, h = 22, i, x, r = 0;
    while (y < 560) {
      s += '<path d="M0 ' + y + 'H600" stroke="#2b1608" stroke-width="2" opacity=".3"/>';
      for (i = 0, x = (r * 83) % 170 - 60; x < 600; x += 150 + (i++ * 37 + r * 19) % 60) {
        s += '<path d="M' + x + ' ' + y + 'v' + h + '" stroke="#2b1608" stroke-width="2" opacity=".28"/>' +
          '<path d="M' + (x + 26) + ' ' + (y + h * 0.4) + 'q30-4 70 1M' + (x + 48) + ' ' + (y + h * 0.7) + 'q24 4 60 0" stroke="#2b1608" stroke-width="1.4" opacity=".14" fill="none"/>' +
          '<circle cx="' + (x + 7) + '" cy="' + (y + h / 2) + '" r="1.6" fill="#2b1608" opacity=".35"/>';
      }
      y += h; h += 5; r++;
    }
    return s;
  }

  function rug() {
    var rings = [[172, 74, '#8f3f36'], [160, 67, '#efdcb8'], [150, 62, '#c9604d'], [122, 49, '#e2b04a'], [112, 44, '#6f9a8d'], [82, 31, '#efdcb8'], [72, 26, '#c9604d'], [36, 12, '#e2b04a']];
    return '<g transform="translate(300 446)"><ellipse cx="3" cy="6" rx="174" ry="75" fill="#2b1608" opacity=".22"/>' +
      rings.map(function (q) {
        return '<ellipse rx="' + q[0] + '" ry="' + q[1] + '" fill="' + q[2] + '"/><ellipse rx="' + (q[0] - 4) + '" ry="' + (q[1] - 2) + '" fill="none" stroke="#fff6df" stroke-width="1.8" stroke-dasharray="5 5" opacity=".45"/>';
      }).join('') + '</g>';
  }

  function beams() {
    return '<rect width="600" height="38" fill="#5b3518"/><path d="M0 9H600M0 24H600" stroke="#7a4a24" stroke-width="3" opacity=".7"/><rect y="36" width="600" height="6" fill="#2b1608" opacity=".35"/>' +
      [18, 206, 372, 558].map(function (x) { return '<path d="M' + x + ' 0h26v46q-13 7-26 0z" fill="#6f4220"/><path d="M' + (x + 6) + ' 2v42M' + (x + 17) + ' 4v40" stroke="#8b5629" stroke-width="2" opacity=".7"/>'; }).join('') +
      // garland of dried flowers and wool pompoms
      '<path d="M44 40Q126 74 206 40M232 40Q300 62 372 40M398 40Q480 74 558 40" stroke="#6b4a28" stroke-width="2" fill="none"/>' +
      [[74, 50], [100, 56], [126, 58], [152, 56], [178, 50], [428, 50], [454, 56], [480, 58], [506, 56], [532, 50]].map(function (p, i) {
        return '<circle cx="' + p[0] + '" cy="' + (p[1] + 3) + '" r="6.5" fill="' + ['#fff6e4', '#c9604d', '#e2b04a', '#6f9a8d', '#e9b7a4'][i % 5] + '"/><path d="M' + (p[0] - 4) + ' ' + (p[1] + 1) + 'q4-3 8 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".6"/>';
      }).join('');
  }

  function shelf() {
    // Sits on the panelling to the right: wool folded in colours, jars and a lantern.
    return '<g transform="translate(424 226)"><rect x="0" y="12" width="152" height="9" rx="2" fill="#7a4a24"/><rect x="0" y="12" width="152" height="3" rx="1" fill="#a86f38"/><path d="M14 21q0 12 10 14v-14zM138 21q0 12-10 14v-14z" fill="#5b3518"/>' +
      ['#c9604d', '#efdcb8', '#6f9a8d'].map(function (c, i) { return '<rect x="8" y="' + (3 - i * 9) + '" width="38" height="9" rx="4" fill="' + c + '"/><path d="M12 ' + (8 - i * 9) + 'h30" stroke="#fff" stroke-width="1.2" opacity=".45"/>'; }).join('') +
      '<rect x="56" y="-8" width="14" height="20" rx="4" fill="#dfeceb"/><rect x="58" y="0" width="10" height="11" rx="2" fill="#a8473a"/><rect x="55" y="-11" width="16" height="5" rx="2" fill="#e2b04a"/>' +
      '<rect x="76" y="-6" width="14" height="18" rx="4" fill="#dfeceb"/><rect x="78" y="0" width="10" height="11" rx="2" fill="#d98a3a"/><rect x="75" y="-9" width="16" height="5" rx="2" fill="#6f9a8d"/>' +
      '<g transform="translate(120 12)"><path d="M-9-24q9-12 18 0" stroke="#4d4642" stroke-width="2.4" fill="none"/><rect x="-11" y="-25" width="22" height="25" rx="3" fill="#4d4642"/><rect x="-7" y="-21" width="14" height="16" rx="2" fill="#ffd97a"/><path class="fh-flame" d="M0-19q5 6 3 9-3 4-6 0-2-3 3-9z" fill="#f08a2a"/></g></g>';
  }

  function roomSVG(room, selected, hour) {
    var k = sky(hour == null ? new Date().getHours() : hour);
    var wall = WALLS[room.wall] || WALLS[0], floor = FLOORS[room.floor] || FLOORS[0];
    var placed = Object.keys(room.cells).filter(function (s) { return SPOTS[s] && ART[room.cells[s]]; });
    placed.sort(function (a, b) { return SPOTS[a][1] - SPOTS[b][1]; });
    function put(s) {
      var p = SPOTS[s], it = BY_ID[room.cells[s]];
      return '<g class="fh-placed" data-spot="' + s + '" role="button" aria-label="' + it.name + '" transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ')"><g class="fh-pop">' + ART[it.id]() + '</g></g>';
    }
    var marks = '';
    if (selected) {
      Object.keys(SPOTS).forEach(function (s) {
        if (room.cells[s] || !fits(selected, s)) return;
        var p = SPOTS[s], y = isWall(s) ? p[1] + 34 : p[1] - 12;
        marks += '<g class="fh-mark" data-spot="' + s + '"><circle cx="' + p[0] + '" cy="' + y + '" r="40" fill="transparent"/><circle class="ring" cx="' + p[0] + '" cy="' + y + '" r="17"/><path d="M' + (p[0] - 7) + ' ' + y + 'h14M' + p[0] + ' ' + (y - 7) + 'v14" stroke="#6b4120" stroke-width="4" stroke-linecap="round"/></g>';
      });
    }
    return '<svg class="fh-room" viewBox="0 0 600 560" role="img" aria-label="Your farmhouse">' +
      '<defs><linearGradient id="fh-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + k.top + '"/><stop offset=".75" stop-color="' + k.low + '"/></linearGradient>' +
      '<radialGradient id="fh-hearth" cx=".5" cy=".85" r=".8"><stop stop-color="#ff9a3c" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a20" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="fh-glow"><stop stop-color="#ffc060" stop-opacity=".62"/><stop offset=".5" stop-color="#ffa040" stop-opacity=".22"/><stop offset="1" stop-color="#ff9a30" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="fh-vig" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#2b1408" stop-opacity="0"/><stop offset="1" stop-color="#2b1408" stop-opacity=".42"/></radialGradient>' +
      '<pattern id="fh-paper" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M0 0V44M22 0V44" stroke="#fff" stroke-width="7" opacity=".17"/><g fill="#8f4a34" opacity=".3"><circle cx="11" cy="9" r="2"/><circle cx="8" cy="12.5" r="2"/><circle cx="14" cy="12.5" r="2"/><circle cx="33" cy="31" r="2"/><circle cx="30" cy="34.5" r="2"/><circle cx="36" cy="34.5" r="2"/></g><path d="M11 14v8M33 36v8" stroke="#4f7a44" stroke-width="1.7" opacity=".4"/></pattern></defs>' +
      '<rect width="600" height="302" fill="' + wall + '"/><rect width="600" height="236" fill="url(#fh-paper)"/>' +
      '<g><rect y="232" width="600" height="70" fill="#8b5629"/><rect y="228" width="600" height="8" rx="2" fill="#a86f38"/>' + rows(26, function (i) { return '<path d="M' + (i * 24 + 4) + ' 238V294" stroke="#6b4120" stroke-width="2" opacity=".6"/>'; }) + '<rect y="292" width="600" height="10" fill="#6b4120"/></g>' +
      beams() + windowArt(k) + shelf() + fireplace() +
      '<rect y="302" width="600" height="258" fill="' + floor + '"/>' + floorArt() +
      '<path d="M190 322H410V328H190Z" fill="#6f6355"/><path d="M196 303H404L410 322H190Z" fill="#8a7d6e"/><path d="M250 303l-5 19M300 303v19M350 303l5 19" stroke="#6f6355" stroke-width="2"/>' +
      rug() + placed.filter(isWall).map(put).join('') + placed.filter(function (s) { return !isWall(s); }).map(put).join('') +
      '<g pointer-events="none"><rect width="600" height="560" fill="#2a1424" opacity="' + k.dark + '"/><ellipse class="fh-glowing" cx="300" cy="300" rx="300" ry="230" fill="url(#fh-glow)"/><circle class="fh-glowing" cx="544" cy="222" r="80" fill="url(#fh-glow)"/><circle class="fh-glowing" cx="384" cy="134" r="60" fill="url(#fh-glow)"/>' +
      '<rect width="600" height="560" fill="url(#fh-vig)"/></g>' + marks + '</svg>';
  }

  var api = { ITEMS: ITEMS, SPOTS: SPOTS, fits: fits, tidy: tidy, unlocked: unlocked, nextItem: nextItem, roomSVG: roomSVG, pic: pic };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---- Page --------------------------------------------------------------

  function read(key) { try { return JSON.parse(root.localStorage.getItem(key)); } catch (e) { return null; } }

  /** btn: the element that opens the house (the sign on the farm picture). */
  api.mount = function (btn) {
    var doc = root.document;
    var old = read(KEY);
    var room = Object.assign({ name: '', wall: 0, floor: 0, cells: {}, seen: [], best: 0 }, old && old.cells ? old : {});
    room.cells = tidy(room.cells);
    var selected = null, ov = null, told = {}, lastFocus = null;

    function store() { try { root.localStorage.setItem(KEY, JSON.stringify(room)); } catch (e) { /* private mode */ } }

    function measure() {
      var s = read(SAVE), p = s ? Math.log10(1 + (s.lifetime || 0) + (s.earned || 0)) : 0;
      if (p > room.best) { room.best = p; store(); }
    }

    function check(quiet) {
      measure();
      var fresh = unlocked(room.best).filter(function (it) { return room.seen.indexOf(it.id) < 0; });
      btn.classList.toggle('has-new', fresh.length > 0);
      fresh = fresh.filter(function (it) { return !told[it.id]; });
      fresh.forEach(function (it) { told[it.id] = true; });
      if (quiet || !fresh.length) return;
      if (ov) { draw(); return; }
      var it = fresh[fresh.length - 1], t = doc.createElement('div');
      t.className = 'fh-toast';
      t.innerHTML = pic(it.id) + '<span>New for your farmhouse!<b>' + it.name + '</b></span>';
      doc.body.appendChild(t);
      root.setTimeout(function () { t.remove(); }, 3600);
    }

    function open() {
      if (ov) return;
      measure();
      lastFocus = doc.activeElement;
      ov = doc.createElement('div');
      ov.className = 'fh-ov';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-label', 'My farmhouse');
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
      ov.innerHTML = '<div class="fh-card"><div class="fh-head"><input class="fh-name" maxlength="24" placeholder="My farmhouse" aria-label="Name of your farmhouse"><button class="fh-x" aria-label="Close">✕</button></div>' +
        '<div class="fh-view"></div><div class="fh-side"><div class="fh-colors"></div><div class="fh-tray"></div><div class="fh-next"></div></div></div>';
      doc.body.appendChild(ov);
      var name = ov.querySelector('.fh-name');
      name.value = room.name;
      name.addEventListener('input', function () { room.name = name.value; store(); });
      ov.querySelector('.fh-x').addEventListener('click', close);
      ov.querySelector('.fh-view').addEventListener('click', function (e) {
        var g = e.target.closest('[data-spot]');
        if (!g) return;
        var s = g.getAttribute('data-spot');
        if (room.cells[s]) { selected = room.cells[s]; delete room.cells[s]; }   // pick it up again
        else if (selected && fits(selected, s)) { room.cells[s] = selected; selected = null; }
        store(); draw(s);
      });
      ov.querySelector('.fh-side').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b || b.disabled) return;
        if (b.dataset.item) selected = selected === b.dataset.item ? null : b.dataset.item;
        if (b.dataset.wall) { room.wall = Number(b.dataset.wall); store(); }
        if (b.dataset.floor) { room.floor = Number(b.dataset.floor); store(); }
        draw();
      });
      draw();
      ov.querySelector('.fh-x').focus({ preventScroll: true });
    }

    function close() {
      if (!ov) return;
      unlocked(room.best).forEach(function (it) { if (room.seen.indexOf(it.id) < 0) room.seen.push(it.id); });
      store();
      ov.remove(); ov = null; selected = null;
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      check(true);
    }

    function draw(justPut) {
      var have = unlocked(room.best), used = {};
      Object.keys(room.cells).forEach(function (c) { used[room.cells[c]] = true; });
      ov.querySelector('.fh-view').innerHTML = roomSVG(room, selected);
      if (justPut && room.cells[justPut]) ov.querySelector('.fh-placed[data-spot="' + justPut + '"]').classList.add('new');
      function swatches(list, kind, label) {
        return '<div class="fh-sws" role="group" aria-label="' + label + '"><span>' + label + '</span>' + list.map(function (c, i) {
          return '<button class="fh-sw' + (room[kind] === i ? ' on' : '') + '" data-' + kind + '="' + i + '" style="background:' + c + '" aria-label="' + label + ' colour ' + (i + 1) + '"></button>';
        }).join('') + '</div>';
      }
      ov.querySelector('.fh-colors').innerHTML = swatches(WALLS, 'wall', 'Wall') + swatches(FLOORS, 'floor', 'Floor');
      ov.querySelector('.fh-tray').innerHTML = ITEMS.map(function (it) {
        var got = have.indexOf(it) >= 0;
        return '<button class="fh-it' + (!got ? ' lock' : used[it.id] ? ' used' : '') + (selected === it.id ? ' sel' : '') + '" data-item="' + it.id + '"' +
          (!got || used[it.id] ? ' disabled' : '') + ' title="' + it.name + '" aria-label="' + it.name + (got ? '' : ' (locked)') + '">' + pic(it.id) + '</button>';
      }).join('');
      var nx = nextItem(room.best), prev = have.length ? have[have.length - 1].at : 0;
      ov.querySelector('.fh-next').innerHTML = nx
        ? '<span>Next: <b>' + nx.name + '</b></span><i><u style="width:' + Math.round(Math.max(0, Math.min(1, (room.best - prev) / (nx.at - prev))) * 100) + '%"></u></i>'
        : '<span>Everything unlocked!</span>';
    }

    btn.addEventListener('click', open);
    // Before the game's own keys, so Space on a button here does not shear sheep.
    doc.addEventListener('keydown', function (e) {
      if (!ov) return;
      if (e.key === 'Escape') close();
      e.stopPropagation();
    }, true);
    check(true);
    root.setInterval(function () { check(false); }, 4000);
    return { open: open, close: close };
  };

  root.Farmhouse = api;
})(typeof window !== 'undefined' ? window : this);
