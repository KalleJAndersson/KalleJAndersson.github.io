// An arcade that lives: the season and the time of day on the light and the dark look, and in every look one small
// surprise that hides somewhere on the page, a new one each day. Everything is drawn here, nothing is loaded.
// The styles are in css/alive.css, which follows data-season, data-sky and data-xmas on <html>.
// The looks that have a picture of their own (js/look.js) keep it: no season there.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.ArcadeAlive = api; api.browser(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- rules (no DOM) ----------
  var SEASONS = ['winter', 'spring', 'summer', 'autumn'];
  function seasonOf(d) { return SEASONS[Math.floor((d.getMonth() + 1) % 12 / 3)]; }
  // Christmas lights from 1 December to 6 January.
  function isXmas(d) { return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); }
  // When the sun comes up and goes down, month by month: about right for most of Europe.
  var RISE = [8, 7.3, 6.3, 6, 5, 4.5, 5, 6, 6.7, 7.5, 7, 8], SET = [16.3, 17.2, 18.2, 20, 21, 21.7, 21.5, 20.5, 19.2, 18, 16.3, 16];
  // 'dawn' and 'dusk' last an hour on each side of the sun coming up and going down.
  function skyOf(d) {
    var h = d.getHours() + d.getMinutes() / 60, up = RISE[d.getMonth()], down = SET[d.getMonth()];
    if (h < up - 1 || h >= down + 1) return 'night';
    return h < up + 1 ? 'dawn' : h < down - 1 ? 'day' : 'dusk';
  }
  // A number for the player's own calendar day, one more every day.
  function dayNo(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }

  // The surprises. No season: all year. bits: the colours that fly when it is found.
  // Things with a face, never real animals (as the creatures of the week).
  function face(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')"><g fill="#2b2038"><circle cx="-7" r="3"/><circle cx="7" r="3"/></g><g fill="#fff"><circle cx="-6" cy="-1.200" r="1"/><circle cx="8" cy="-1.200" r="1"/></g>' +
      '<path d="M-3.500 4.500q3.500 4 7 0" fill="none" stroke="#2b2038" stroke-width="2" stroke-linecap="round"/><g fill="#ff6f91" opacity=".55"><circle cx="-12" cy="4" r="2.600"/><circle cx="12" cy="4" r="2.600"/></g></g>';
  }
  var SURPRISES = [
    { id: 'present', bits: ['#ff4fa3', '#ffd23f', '#29c4f0'], art: '<path d="M10 24h40v32q0 3-3 3H13q-3 0-3-3z" fill="#e8318a"/><path d="M7 16h46v11H7z" fill="#ff6fb5"/><path d="M26 16h8v43h-8z" fill="#ffd23f"/><path d="M30 16Q14 14 16 6t14 10Q44-2 45 6T30 16z" fill="#ffd23f" stroke="#d99a10" stroke-width="1.500"/>' + face(30, 38) },
    { id: 'coin', bits: ['#ffd23f', '#fff3b0', '#ff9a1f'], art: '<circle cx="30" cy="33" r="25" fill="#d98f0c"/><circle cx="30" cy="31" r="25" fill="#ffc62e"/><circle cx="30" cy="31" r="19.500" fill="#ffe07a"/><path d="M14 20q5-9 13-11" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>' + face(30, 30) },
    { id: 'robot', bits: ['#6fe3ff', '#ff7dbb', '#fff36b'], art: '<path d="M30 14V6" stroke="#6b7aa8" stroke-width="3"/><circle cx="30" cy="5" r="4.500" fill="#ff4fa3"/><rect x="4" y="26" width="7" height="14" rx="3" fill="#6b7aa8"/><rect x="49" y="26" width="7" height="14" rx="3" fill="#6b7aa8"/><rect x="9" y="13" width="42" height="46" rx="11" fill="#8fb2e8"/><rect x="14" y="19" width="32" height="24" rx="8" fill="#e6f6ff"/>' + face(30, 29) + '<g fill="#fff36b"><circle cx="22" cy="51" r="2.500"/><circle cx="30" cy="51" r="2.500"/><circle cx="38" cy="51" r="2.500"/></g>' },
    { id: 'cactus', bits: ['#5fd08a', '#ff8fc8', '#fff'], art: '<path d="M17 34q-10 0-10-13M43 30q10 0 10-13" stroke="#3aa564" stroke-width="8" stroke-linecap="round" fill="none"/><rect x="16" y="9" width="28" height="42" rx="14" fill="#4bbf78"/><path d="M30 10q-9 1-9-5 6-1 9 3 3-4 9-3 0 6-9 5z" fill="#ff6fb5"/>' + face(30, 27) + '<path d="M13 45h34l-4 14H17z" fill="#d9703c"/><path d="M11 42h38v7H11z" fill="#f08a50"/>' },
    { id: 'ufo', bits: ['#b7ff6a', '#b89bff', '#6fe3ff'], art: '<path d="M14 32a16 21 0 0 1 32 0z" fill="#c9f4ff"/><ellipse cx="30" cy="26" rx="12" ry="13" fill="#9be35a"/>' + face(30, 23, .8) + '<ellipse cx="30" cy="40" rx="28" ry="12" fill="#6d4bd0"/><ellipse cx="30" cy="36" rx="28" ry="10" fill="#9b7bf0"/><g fill="#fff36b"><circle cx="12" cy="38" r="3"/><circle cx="24" cy="42" r="3"/><circle cx="36" cy="42" r="3"/><circle cx="48" cy="38" r="3"/></g>' },
    { id: 'cabinet', bits: ['#ff4fa3', '#29c4f0', '#8fd400'], art: '<path d="M12 59V12q0-7 7-7h22q7 0 7 7v47z" fill="#6b3fd0"/><path d="M16 9h28v8H16z" fill="#ffd23f"/><rect x="15" y="20" width="30" height="20" rx="4" fill="#d8f6ff"/>' + face(30, 28, .9) + '<path d="M12 43h36v7H12z" fill="#46258f"/><path d="M22 46v-5" stroke="#fff" stroke-width="2"/><circle cx="22" cy="40" r="3" fill="#ff4f5e"/><circle cx="34" cy="46" r="2.300" fill="#ffd23f"/><circle cx="41" cy="46" r="2.300" fill="#6fe39a"/>' },
    { id: 'cloud', bits: ['#ff6f7d', '#ffd23f', '#5fc8ff', '#7be08a'], art: '<path d="M16 55q-14 0-14-13 0-11 11-12Q15 12 31 12q14 0 17 14 11 2 11 14 0 15-14 15z" fill="#f4fbff" stroke="#a9cdeb" stroke-width="2"/>' + face(30, 36, 1.1) },
    { id: 'chest', bits: ['#ffd23f', '#fff3b0', '#5fe3ff'], art: '<path d="M10 24q4-6 9-1l5-7 6 6 6-6 5 7q5-5 9 1z" fill="#ffd23f"/><path d="M6 30Q6 8 30 8t24 22z" fill="#a8642e"/><path d="M6 30h48v24q0 5-5 5H11q-5 0-5-5z" fill="#c17a3a"/><path d="M6 28h48v6H6z" fill="#ffc62e"/>' + face(30, 43) },
    { id: 'snowman', season: 'winter', bits: ['#fff', '#cfeaff', '#8fd0ff'], art: '<circle cx="30" cy="50" r="17" fill="#e6f2ff"/><circle cx="30" cy="28" r="15" fill="#fff" stroke="#c4dcf2" stroke-width="1.500"/><path d="M17 38q13 8 26 0v6q-13 8-26 0z" fill="#e0344f"/><path d="M19 15h22V4q0-2-2-2H21q-2 0-2 2z" fill="#2d3560"/><path d="M13 14h34v4H13z" fill="#2d3560"/>' + face(30, 26, .85) },
    { id: 'cocoa', season: 'winter', bits: ['#fff', '#ffb0c8', '#b9835a'], art: '<path class="steam" d="M22 14q-4-5 0-10M34 14q-4-5 0-10" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".85"/><path d="M46 28q12-1 11 10T44 48" fill="none" stroke="#c22f4b" stroke-width="5"/><path d="M8 20h40v30q0 9-9 9H17q-9 0-9-9z" fill="#e0415f"/><ellipse cx="28" cy="20" rx="20" ry="5" fill="#7a4526"/><rect x="16" y="14" width="10" height="8" rx="3" fill="#fff"/><rect x="28" y="15" width="10" height="8" rx="3" fill="#ffe3ec"/>' + face(28, 38) },
    { id: 'gingerbread', season: 'winter', bits: ['#ffd7a0', '#ff6f91', '#7be08a'], art: '<path d="M6 41q0-8 10-7-6-6-6-14 0-17 20-17t20 17q0 8-6 14 10-1 10 7 0 7-11 7v11H17V48Q6 48 6 41z" fill="#b8713a"/><path d="M16 11q14-9 28 0M9 40q3 3 6 0M45 40q3 3 6 0" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>' + face(30, 21) + '<circle cx="30" cy="41" r="2.700" fill="#ff5a78"/><circle cx="30" cy="50" r="2.700" fill="#5fc97f"/>' },
    { id: 'tulip', season: 'spring', bits: ['#ff8fc8', '#ffd23f', '#7be08a'], art: '<path d="M30 36v23M30 57Q12 56 10 40q17 0 20 17Q32 40 50 40q-2 16-20 17z" fill="#4bb86a" stroke="#4bb86a" stroke-width="3"/><path d="M12 10l9 7 9-13 9 13 9-7v16q0 16-18 16T12 26z" fill="#ff6fa8"/>' + face(30, 26) },
    { id: 'egg', season: 'spring', bits: ['#ffd23f', '#8fd0ff', '#ff9ac6'], art: '<path d="M30 4q21 20 21 36 0 19-21 19T9 40Q9 24 30 4z" fill="#ffe27a"/><path d="M15 21l5 4 5-4 5 4 5-4 5 4 5-4 4 9q-19 4-38 0z" fill="#ff8fc0"/><path d="M11 48q19 5 38 0-5 11-19 11T11 48z" fill="#7cc8ff"/>' + face(30, 37) },
    { id: 'raindrop', season: 'spring', bits: ['#5fc8ff', '#c9f0ff', '#fff'], art: '<path d="M30 3q21 24 21 38 0 18-21 18T9 41Q9 27 30 3z" fill="#58b9f5"/><path d="M17 37q1-9 7-17" stroke="#d6f3ff" stroke-width="4" stroke-linecap="round" fill="none"/>' + face(31, 39, 1.1) },
    { id: 'icecream', season: 'summer', bits: ['#ffb3d1', '#fff', '#8ee0c2'], art: '<path d="M14 32h32L30 60z" fill="#e2a45a"/><path d="M20 38l14 14M40 38L26 52" stroke="#b97a34" stroke-width="2"/><circle cx="30" cy="21" r="17" fill="#ffb3d1"/><path d="M11 29q4 9 9 3 5 7 10 0 5 7 10 0 5 6 9-3z" fill="#ffb3d1"/><circle cx="33" cy="4" r="4" fill="#e0344f"/>' + face(30, 21) },
    { id: 'melon', season: 'summer', bits: ['#ff5a6e', '#7bd66a', '#fff'], art: '<path d="M2 24h56a28 32 0 0 1-56 0z" fill="#3fa650"/><path d="M6 24h48a24 27 0 0 1-48 0z" fill="#eaffd8"/><path d="M9 24h42a21 23 0 0 1-42 0z" fill="#ff5a6e"/><g fill="#2b2038"><path d="M16 27l2 4 1-4zM41 27l1 4 2-4zM29 43l1 3 1-3z"/></g>' + face(30, 32, .9) },
    { id: 'sun', season: 'summer', bits: ['#ffd23f', '#ff9a1f', '#fff3b0'], art: '<g stroke="#ff9a1f" stroke-width="5" stroke-linecap="round"><path d="M30 3v5M30 54v4M3 31h4M53 31h4M11 12l3 3M49 12l-3 3M11 50l3-3M49 50l-3-3"/></g><circle cx="30" cy="31" r="18" fill="#ffcf33"/>' + face(30, 30) },
    { id: 'pumpkin', season: 'autumn', bits: ['#ff9a3d', '#ffd23f', '#7bb84a'], art: '<path d="M28 15q-1-8 6-12l4 3q-5 4-4 10z" fill="#5b8a34"/><ellipse cx="16" cy="37" rx="13" ry="20" fill="#e8721e"/><ellipse cx="44" cy="37" rx="13" ry="20" fill="#e8721e"/><ellipse cx="30" cy="37" rx="16" ry="22" fill="#ff8f33"/>' + face(30, 35) },
    { id: 'acorn', season: 'autumn', bits: ['#c98a3a', '#ff9a3d', '#ffd98a'], art: '<path d="M12 24h36q1 22-18 35Q11 46 12 24z" fill="#d99a4a"/><path d="M8 26Q7 9 30 9t22 17q-22 6-44 0z" fill="#7d4f2a"/><path d="M30 10V3" stroke="#7d4f2a" stroke-width="4" stroke-linecap="round"/>' + face(30, 37) },
    { id: 'mushroom', season: 'autumn', bits: ['#ff5a5a', '#fff', '#ffcf9a'], art: '<path d="M18 30h24l3 24q0 5-6 5H21q-6 0-6-5z" fill="#fff1dc"/><path d="M3 32Q5 5 30 5t27 27q-27 7-54 0z" fill="#e8453c"/><g fill="#fff"><circle cx="18" cy="19" r="4.500"/><circle cx="34" cy="13" r="4"/><circle cx="45" cy="24" r="4"/></g>' + face(30, 43, .85) }
  ];
  // Every surprise that fits the season comes once before one comes back.
  function surpriseOf(d) {
    var season = seasonOf(d), list = SURPRISES.filter(function (s) { return !s.season || s.season === season; });
    return list[dayNo(d) * 3 % list.length]; // the lists have 11: 3 steps at a time mixes them
  }
  var api = { seasonOf: seasonOf, isXmas: isXmas, skyOf: skyOf, dayNo: dayNo, SURPRISES: SURPRISES, surpriseOf: surpriseOf };

  // ---------- browser ----------
  api.browser = function (root) {
    var doc = root.document, html = doc.documentElement, V = root.VBSettings, FOUND = 'planner.found';
    function $(id) { return doc.getElementById(id); }
    function calm() { return V.calm() || root.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    function box(tag, id) { var e = doc.createElement(tag); e.id = id; e.setAttribute('aria-hidden', 'true'); return e; }
    function svg(view, inside) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + view + '">' + inside + '</svg>'; }

    // Under the banner, one piece that is repeated.
    function tile(w, inside) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="26" viewBox="0 0 ' + w + ' 26">' + inside + '</svg>') + '")'; }
    function leaf(x, y, turn, c) { return '<path transform="translate(' + x + ' ' + y + ') rotate(' + turn + ')" d="M0 0q8 5 0 15Q-8 5 0 0z" fill="' + c + '"/>'; }
    var string = '<path d="M0 1q60 16 120 0" fill="none" stroke="#3d7a3f" stroke-width="2.500"/>';
    function flower(x, y, c) { return '<g transform="translate(' + x + ' ' + y + ')" fill="' + c + '"><circle cy="-4" r="3.600"/><circle cx="4" cy="-1" r="3.600"/><circle cx="2.500" cy="3.500" r="3.600"/><circle cx="-2.500" cy="3.500" r="3.600"/><circle cx="-4" cy="-1" r="3.600"/><circle r="2.400" fill="#ffd23f"/></g>'; }
    function bulb(x, y, c) { return '<circle cx="' + x + '" cy="' + (y + 5) + '" r="8" fill="' + c + '" opacity=".3"/><path d="M' + (x - 2) + ' ' + (y - 3) + 'h4v4h-4z" fill="#2d3f2f"/><path d="M' + x + ' ' + (y + 12) + 'q-5-4-4-8 1-4 4-4t4 4q1 4-4 8z" fill="' + c + '"/>'; }
    var GARLAND = {
      winter: tile(150, '<path d="M0 0h150v7q-7 7-14 1-4 15-9 1-9 8-17 1-9 12-20 2-4 12-8 0-10 9-20 0-6 15-11 1-10 6-19 0-10 10-19-1-5 5-13-2z" fill="#fff"/><path d="M0 0h150v3H0z" fill="#d3e8fa"/>'),
      spring: tile(120, string + leaf(12, 4, 20, '#69b85a') + leaf(48, 8, -20, '#69b85a') + leaf(78, 8, 25, '#69b85a') + leaf(108, 4, -15, '#69b85a') + flower(30, 9, '#ff9ccb') + flower(62, 11, '#fff') + flower(94, 9, '#ffb7d9')),
      summer: tile(120, '<path d="M4 2h20L14 21zM52 8h20L62 26z" fill="#ff5a9d"/><path d="M28 6h20L38 24z" fill="#ffd23f"/><path d="M76 6h20L86 24z" fill="#33bfe8"/><path d="M100 2h20l-10 19z" fill="#7fce3a"/><path d="M0 1q60 16 120 0" fill="none" stroke="#fff" stroke-width="3"/>'),
      autumn: tile(120, string.replace('#3d7a3f', '#7a5230') + leaf(12, 3, 25, '#e2661f') + leaf(27, 6, -20, '#f2a922') + leaf(44, 8, 10, '#c43f2a') + leaf(60, 9, -25, '#e2861f') + leaf(76, 8, 20, '#f2b93a') + leaf(92, 6, -10, '#d9501f') + leaf(108, 3, 15, '#b8452a'))
    };
    var WIRE = '<path d="M0 0q60 18 120 0" fill="none" stroke="#2d5a3a" stroke-width="2"/>';
    var LIGHTS = [tile(120, WIRE + bulb(14, 5, '#ff4f6a') + bulb(62, 10, '#ffd23f')), tile(120, bulb(38, 9, '#38c8ff') + bulb(88, 8, '#6fdc5a'))];

    // What falls in front of the page, over the top part of the screen only.
    var FALL = {
      winter: ['<g stroke="#fff" stroke-width="2.200" stroke-linecap="round"><path d="M10 1v18M2.200 5.500l15.600 9M2.200 14.500l15.600-9M7 3l3 2.500L13 3M7 17l3-2.500 3 2.500"/></g>', '<circle cx="10" cy="10" r="6" fill="#fff"/>'],
      spring: ['<path d="M10 2q9 5 5 13-5 5-10 0Q1 7 10 2z" fill="#ffa9d0"/>', '<path d="M10 2q9 5 5 13-5 5-10 0Q1 7 10 2z" fill="#ffd0e6"/>'],
      summer: ['<path d="M10 10v9" stroke="#b7a878" stroke-width="1.300"/><g stroke="#fff" stroke-width="1.400" stroke-linecap="round"><path d="M10 10V1M10 10 4 3M10 10l6-7M10 10 1.500 8M10 10l8.500-2"/></g>'],
      autumn: ['#e2661f', '#f2a922', '#c43f2a'].map(function (c) { return '<path d="M10 1q9 7 0 16Q1 8 10 1z" fill="' + c + '"/><path d="M10 4v15" stroke="#7a4a20" stroke-width="1.200"/>'; })
    };
    var FLY = ['<circle cx="10" cy="10" r="8" fill="#eaff7a" opacity=".3"/><circle cx="10" cy="10" r="3" fill="#fbffc4"/>'];
    function falling(season, sky) {
      var night = season === 'summer' && sky !== 'day' && sky !== 'dawn', arts = night ? FLY : FALL[season], out = '';
      for (var i = 0; i < 14; i++) {
        var t = 11 + i * 7 % 9, size = night ? 20 : 11 + i * 5 % 8;
        out += '<i class="' + (night ? 'fly' : '') + '" style="left:' + (3 + i * 37 % 94) + '%;width:' + size + 'px;--t:' + t + 's;--d:-' + (i * 5.3 % t).toFixed(1) + 's;--y:' + (6 + i * 23 % 40) + 'vh">' + svg('0 0 20 20', arts[i % arts.length]) + '</i>';
      }
      return out;
    }

    // The town at the end of the page: the arcade in the middle, where a phone sees it too.
    function house(x, y, w, h, wall, roof) {
      var win = '';
      for (var i = 0; i < 2; i++) win += '<path class="win' + ((x + i) % 3 ? '' : ' late') + '" d="M' + (x + w * (.18 + i * .4)) + ' ' + (y + h * .22) + 'h' + w * .24 + 'v' + h * .3 + 'h' + -w * .24 + 'z"/>';
      return '<path d="M' + x + ' ' + y + 'h' + w + 'v' + (h + 12) + 'H' + x + 'z" fill="' + wall + '"/><path d="M' + (x - 7) + ' ' + y + 'l' + (w / 2 + 7) + '-30 ' + (w / 2 + 7) + ' 30z" fill="' + roof + '"/><path class="snow" d="M' + (x - 7) + ' ' + y + 'l' + (w / 2 + 7) + '-30 ' + (w / 2 + 7) + ' 30q-7 3-12-5-7 1-10-8-9 2-' + (w / 2 - 15) + '-5-6 8-12 5-3 9-10 8-5 8-13 5z"/>' +
        win + '<path d="M' + (x + w * .4) + ' ' + (y + h + 12) + 'v' + -h * .36 + 'h' + w * .2 + 'v' + h * .36 + 'z" fill="#5a3b3a"/>';
    }
    function round(x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-4 0h8v-34h-8z" fill="#6d4a35"/><g class="crown"><circle cx="-15" cy="-42" r="16"/><circle cx="15" cy="-42" r="16"/><circle cy="-58" r="19"/></g><path class="snow" d="M-28-48q2-10 12-12 4-18 17-17 13 0 16 17 9 2 11 12-9-7-15-1-7-8-13 0-7-7-13 1-8-7-15 0z"/></g>'; }
    function fir(x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-4 0h8v-14h-8z" fill="#5a3f30"/><path d="M0-84 17-56H9L24-34H13L29-10H-29L-13-34H-24L-9-56H-17z" fill="var(--fir)"/><path class="snow" d="M0-84 17-56Q6-62 0-55-6-62-17-56zM-20-40Q0-50 20-40L24-34Q12-40 0-34-12-40-24-34z"/></g>'; }
    function town() {
      var bulbs = '';
      for (var i = 0; i < 11; i++) bulbs += '<circle class="b' + i % 2 + '" cx="' + (547 + i * 10.6) + '" cy="131" r="2.600"/>';
      return '<svg viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice"><g class="stars"><circle cx="70" cy="40" r="1.600"/><circle cx="210" cy="70" r="1.200"/><circle cx="330" cy="28" r="1.800"/><circle cx="430" cy="62" r="1.300"/><circle cx="515" cy="24" r="1.500"/><circle cx="660" cy="46" r="1.300"/><circle cx="880" cy="30" r="1.700"/><circle cx="1010" cy="66" r="1.300"/><circle cx="1130" cy="36" r="1.600"/></g>' +
        '<circle class="sun" cx="745" cy="62" r="24"/><g class="moon"><circle cx="745" cy="52" r="23" fill="#fff3cf"/><g fill="#ecd9a4"><circle cx="738" cy="46" r="5"/><circle cx="753" cy="58" r="6"/><circle cx="751" cy="42" r="2.500"/></g></g>' +
        '<g class="cloud"><path d="M428 74q-13 0-12-11 2-9 12-8 4-13 18-10 9 2 10 10 12-1 13 9 0 10-12 10z"/><path d="M960 60q-11 0-10-9 2-8 10-7 4-11 15-8 8 2 9 8 10 0 11 8 0 8-10 8z"/></g>' +
        '<path d="M0 170Q180 110 400 158T800 140 1200 160V240H0z" fill="var(--far)"/>' +
        fir(60, 190, .8) + fir(105, 186, 1) + round(245, 194, .9) + fir(985, 184, 1) + fir(1030, 190, .8) + round(1130, 192, 1) +
        house(150, 144, 64, 50, 'var(--h1)', 'var(--r1)') + house(300, 146, 70, 50, 'var(--h2)', 'var(--r2)') + house(418, 150, 62, 48, 'var(--h3)', 'var(--r1)') + house(722, 150, 66, 48, 'var(--h1)', 'var(--r2)') + house(830, 146, 62, 50, 'var(--h3)', 'var(--r1)') + house(1050, 148, 60, 46, 'var(--h2)', 'var(--r1)') +
        round(508, 204, .85) + fir(692, 204, .9) + round(390, 200, .7) +
        // The arcade
        '<g><path d="M540 118h120v88H540z" fill="var(--arc)"/><path d="M532 108h136v14H532z" fill="var(--arc2)"/><path class="snow" d="M532 108q0-8 9-8h118q9 0 9 8-8 6-14 0-9 8-18 0-10 7-20 0-12 8-23 0-11 7-20 0-10 7-19 0-11 6-22 0z"/>' +
        '<path d="M570 68h60q8 0 8 8v26q0 6-6 6h-64q-6 0-6-6V76q0-8 8-8z" fill="var(--sign)" stroke="var(--arc2)" stroke-width="4"/><path class="neon" d="M577 78l8 20 8-20M604 78v20h9q7 0 7-6t-7-5h-9 8q6 0 6-5t-6-4z"/>' + bulbs +
        '<path class="glass g1" d="M548 142h30v34h-30z"/><path class="glass g2" d="M622 142h30v34h-30z"/><path d="M586 142h28v64h-28z" fill="#2b1450"/><path class="win" d="M590 147h9v54h-9zM601 147h9v54h-9z"/><g fill="var(--sign)" opacity=".85"><path d="M555 176v-17l3-6h10l3 6v17zM629 176v-17l3-6h10l3 6v17z"/></g></g>' +
        '<path d="M0 200Q300 184 600 202T1200 194V240H0z" fill="var(--near)"/><path class="spill" d="M578 206h44l26 34h-96z"/>' +
        '<g class="dots"><circle cx="350" cy="222" r="3"/><circle cx="452" cy="216" r="3"/><circle cx="520" cy="228" r="3"/><circle cx="680" cy="218" r="3"/><circle cx="760" cy="226" r="3"/><circle cx="120" cy="222" r="3"/><circle cx="930" cy="218" r="3"/><circle cx="1080" cy="224" r="3"/></g></svg>';
    }

    var drawn = '';
    function season(now) {
      var look = V.look(), on = look === 'light' || look === 'dark', s = seasonOf(now), sky = skyOf(now), xmas = on && isXmas(now);
      var want = on ? s + sky + xmas : '';
      if (want === drawn) return;
      drawn = want;
      ['alive-sky', 'alive-fall', 'alive-town', 'garland'].forEach(function (id) { if ($(id)) $(id).remove(); });
      html.toggleAttribute('data-xmas', xmas);
      if (!on) { html.removeAttribute('data-season'); html.removeAttribute('data-sky'); return; }
      html.setAttribute('data-season', s); html.setAttribute('data-sky', sky);
      var back = box('div', 'alive-sky'), fall = box('div', 'alive-fall'), end = box('div', 'alive-town'), gar = box('i', 'garland');
      fall.innerHTML = falling(s, sky);
      end.innerHTML = town();
      gar.style.backgroundImage = GARLAND[s];
      if (xmas) LIGHTS.forEach(function (l) { var i = doc.createElement('i'); i.style.backgroundImage = l; gar.appendChild(i); });
      doc.body.insertBefore(back, doc.body.firstChild);
      doc.body.appendChild(fall);
      $('planner').insertAdjacentElement('afterend', end);
      doc.querySelector('.topbar').appendChild(gar);
    }

    // ---- The surprise of the day ----
    // It peeks up from behind the cards under one of these headings: [the heading's row, what it hides behind].
    var PLACES = [['.daily-head', '#daily-row'], ['#start-title', '#start-row'], ['#again-title', '#again-row'], ['#board-tabs', '#hall'], ['#favs-title', '#favs-row']];
    var SIZE = 56, spot = null, settled = Date.now() + 8000;
    // The free room to the right of what the row says, or 0.
    function room(head) {
      var r = head.getBoundingClientRect(), end = r.left, range = doc.createRange();
      if (!r.width) return null;
      range.selectNodeContents(head);
      [].forEach.call(range.getClientRects(), function (c) { if (c.bottom > r.bottom - 36 && c.width < r.width - 1) end = Math.max(end, c.right); });
      // A block's own box fills the row; its words don't
      return r.right - end >= SIZE + 24 ? { from: end - r.left + 12, wide: r.right - end - SIZE - 16 } : null;
    }
    function foundToday(no) { try { return localStorage.getItem(FOUND) === String(no); } catch (e) { return false; } }
    function hide(now) {
      if ($('planner').classList.contains('loading')) return;
      var no = dayNo(now), i, p, head, free;
      if (spot && spot.no !== no) { spot.el.remove(); spot = null; }
      // While the page fills up it may move to its right place. After that it stays, as long as it can be seen there
      if (spot && Date.now() > settled && (free = room(doc.querySelector(spot.place[0])))) { put(free); return; }
      for (i = 0; i < PLACES.length; i++) {
        p = PLACES[(no + i) % PLACES.length]; head = doc.querySelector(p[0]); free = head && room(head);
        if (free) break;
      }
      if (!free) { if (spot) { spot.el.remove(); spot = null; } return; }
      if (!spot) spot = make(surpriseOf(now), no);
      if (spot.place !== p) doc.querySelector(p[1]).insertAdjacentElement('beforebegin', spot.el);
      spot.place = p;
      put(free);
    }
    function put(free) { spot.el.firstChild.style.left = Math.round(free.from + free.wide * (spot.no * 7 % 10) / 10) + 'px'; }
    function make(s, no) {
      var el = doc.createElement('div'), b = doc.createElement('button');
      el.className = 'hide-spot';
      b.type = 'button'; b.className = 'hider' + (foundToday(no) ? ' found' : '');
      b.setAttribute('aria-label', 'A small surprise');
      b.innerHTML = '<span>' + svg('0 0 60 60', s.art) + '</span>';
      b.addEventListener('click', function () {
        try { localStorage.setItem(FOUND, String(no)); } catch (e) { /* private mode */ }
        b.classList.add('found');
        if (root.navigator.vibrate) root.navigator.vibrate(15);
        if (calm() || !b.animate) return;
        b.firstChild.animate([{ transform: 'translateY(0) scale(1.1,.85)' }, { transform: 'translateY(-46px) rotate(-14deg) scale(1.25)', offset: .3 }, { transform: 'translateY(-52px) rotate(14deg) scale(1.3)', offset: .5 }, { transform: 'translateY(-40px) rotate(-8deg) scale(1.2)', offset: .7 }, { transform: 'translateY(0) scale(1.1,.88)', offset: .9 }, { transform: 'none' }], { duration: 1300, easing: 'ease-in-out' });
        burst(b.getBoundingClientRect(), s.bits);
      });
      el.appendChild(b);
      return { el: el, no: no };
    }
    function burst(r, colours) {
      var layer = box('div', 'alive-bits'), x = r.left + r.width / 2, y = r.top, n = 34, i;
      if ($('alive-bits')) $('alive-bits').remove();
      doc.body.appendChild(layer);
      for (i = 0; i < n; i++) {
        var c = doc.createElement('i'), a = Math.PI * (1.05 + .9 * Math.random()), far = 70 + Math.random() * 190, dx = Math.cos(a) * far, dy = Math.sin(a) * far;
        c.className = 'bit' + i % 3;
        c.style.cssText = 'left:' + x + 'px;top:' + y + 'px;color:' + colours[i % colours.length];
        layer.appendChild(c);
        c.animate([{ transform: 'translate(0,0) scale(.3)', easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(200deg)', offset: .4, easing: 'ease-in' }, { transform: 'translate(' + dx * 1.35 + 'px,' + (dy + 330) + 'px) rotate(620deg)', opacity: 0 }], { duration: 1500 + Math.random() * 900, delay: 200, fill: 'both' });
      }
      setTimeout(function () { layer.remove(); }, 2800);
    }

    function tick() { var now = new Date(); season(now); hide(now); }
    V.onChange(tick);
    tick();
    root.setInterval(tick, 60e3);
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) tick(); });
    // The rows of the page come and go while it fills up (js/app.js), and it can be turned on its side.
    var timer;
    function soon() { clearTimeout(timer); timer = setTimeout(function () { hide(new Date()); }, 250); }
    root.addEventListener('resize', soon);
    if (root.MutationObserver) new root.MutationObserver(soon).observe($('planner'), { attributes: true, subtree: true, attributeFilter: ['hidden', 'class'] });
  };
  return api;
});
