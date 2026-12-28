/* The way back to the arcade: a small tab on the left edge of every game's start screen (Kalle, 28 Dec 2026).
 *
 * shared/mailbox.js loads this file in every game, so a new game needs nothing when its start screen is #title, #home
 * or #splash. Another start screen, or a game without one, needs a line in PAGES below. The tab is a plain link: one
 * tap and the player is in the arcade. It is only there on the start screen, so nobody leaves a round by accident.
 * Pages without mailbox.js (the party pages) load it themselves.
 * The rules part (rule) has no DOM so Node can test it. */
(function (root) {
  'use strict';

  var ARCADE = 'https://peasant-s-bargain.github.io/arcade/';
  var USUAL = '#title,#home,#splash,#screen-title';
  // folder: what is on screen when the tab shows. "!#play" = whenever that is NOT on screen. "" = always: the game
  // opens straight into play and saves by itself.
  var PAGES = {
    'alembictwo': '', 'hanoi': '', 'pebblelane': '', 'rice-chessboard': '', 'sheepfarmer': '', 'spiceshelf': '',
    'bridges': '#screen-town,#splash', 'ferrytales': '!#play', 'labyrinth': '#screen-island,#splash', 'loshu': '!#play',
    'nopopintended': '#title', 'queensgarden': '!#screen-play', 'rewilding': '#mapScreen,#splash'
  };
  // Games whose name is painted in the canvas, right where the tab would sit: how far down it starts instead (CSS).
  // Bubble & Squeak: beside the "&" (the same sums as title() in its game.js, so BUBBLE and SQUEAK stay clear).
  var DOWN = { 'bubblesqueak': ['90px', 'calc(max(76px, 12vh) + min(14.5vw, 84px) - 22px)'] };
  function rule(folder) { return Object.prototype.hasOwnProperty.call(PAGES, folder) ? PAGES[folder] : USUAL; }

  var api = { rule: rule, PAGES: PAGES, USUAL: USUAL, ARCADE: ARCADE };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  var doc = root.document;
  var GAME = (/\/([^\/]+)\/[^\/]*$/.exec(root.location.pathname) || [])[1] || '';
  var RULE = rule(GAME), down = DOWN[GAME] || ['12px', '12px'], tab = null, timers = [];

  function shown(selector) {
    return [].some.call(doc.querySelectorAll(selector), function (e) {
      if (!e.getClientRects().length) return false;
      var s = root.getComputedStyle(e);
      return s.visibility !== 'hidden' && Number(s.opacity) > 0.1;
    });
  }
  function atStart() { return !RULE || (RULE[0] === '!' ? !shown(RULE.slice(1)) : shown(RULE)); }

  function make() {
    var css = doc.createElement('style');
    css.textContent = '.ta-tab{position:fixed;z-index:8990;left:0;top:calc(' + down[1] + ' + env(safe-area-inset-top,0px));box-sizing:border-box;width:64px;height:44px;margin:0;padding:0 6px 0 8px;' +
      'display:flex;align-items:center;justify-content:space-between;border:2px solid #fff;border-left:none;border-radius:0 12px 12px 0;background:#ff53a6;box-shadow:0 2px 8px rgba(0,0,0,.35);' +
      'cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
      '@media (max-height:699px){.ta-tab{top:calc(' + down[0] + ' + env(safe-area-inset-top,0px))}}' +
      '.ta-tab[hidden]{display:none}' +
      '.ta-tab i{flex:none;width:10px;height:10px;margin-left:4px;box-sizing:content-box;border:solid #fff;border-width:0 0 4px 4px;transform:rotate(45deg)}' +
      '.ta-tab img{flex:none;display:block;width:30px;height:30px;margin:0;border-radius:7px}' +
      '.ta-tab:focus-visible{outline:3px solid #2a2470;outline-offset:2px}';
    doc.head.appendChild(css);
    var label = /^sv/i.test(doc.documentElement.lang || '') ? 'Till arkaden' : 'Back to the arcade', img = doc.createElement('img');
    tab = doc.createElement('a');
    tab.className = 'ta-tab lb-left'; // lb-left: tells Leaderboard.inTheWay which edge it is on
    tab.href = ARCADE;
    tab.title = label;
    tab.setAttribute('aria-label', label);
    tab.hidden = true;
    img.alt = ''; img.src = '/planner/icons/vb-180.png'; img.draggable = false;
    tab.appendChild(doc.createElement('i'));
    tab.appendChild(img);
    // Games listen for taps and keys on the whole page: this one is not for them.
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (ev) {
      tab.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    doc.body.appendChild(tab);
  }

  // The name of the game on the start screen: often a drawing that lets taps through, which inTheWay can't feel.
  function onName(top, h) {
    var w = tab.offsetWidth;
    return [].some.call(doc.querySelectorAll('h1'), function (n) {
      if (!n.closest(USUAL) || !n.getClientRects().length) return false;
      // Word by word: a short second line leaves room beside it.
      for (var walk = doc.createTreeWalker(n, 4), t; (t = walk.nextNode());) {
        if (!t.nodeValue.trim()) continue;
        var range = doc.createRange(); range.selectNodeContents(t);
        if ([].some.call(range.getClientRects(), function (q) { return q.width > 0 && q.left < w && q.bottom - q.height * 0.18 > top && q.top + q.height * 0.18 < top + h; })) return true;
      }
      return false;
    });
  }
  function busy(top, h) {
    var LB = root.Leaderboard;
    return onName(top, h) || !!(LB && LB.inTheWay && LB.inTheWay(tab, top, h));
  }
  // In the top corner, or as far down the edge as it takes to not cover a button or a word of the game.
  function place(again) {
    if (tab.hidden) return;
    if (again) tab.style.top = '';
    var h = tab.offsetHeight;
    if (!busy(tab.getBoundingClientRect().top, h)) return;
    tab.style.top = '';
    for (var top = tab.getBoundingClientRect().top; top + h + 8 < root.innerHeight; top += 8) {
      if (!busy(top, h)) { tab.style.top = top + 'px'; return; }
    }
  }

  function look() {
    var on = atStart();
    if (on !== tab.hidden) return;
    tab.hidden = !on;
    timers.forEach(clearTimeout);
    // Again a little later, when pictures and buttons that come in one by one are there.
    timers = on ? [0, 700, 2500].map(function (ms) { return setTimeout(function () { place(true); }, ms); }) : [];
  }

  function begin() {
    make();
    look();
    setInterval(look, 300);
    doc.addEventListener('click', function () { setTimeout(function () { look(); place(); }, 60); }, true);
    root.addEventListener('resize', function () { setTimeout(function () { place(true); }, 200); });
  }
  if (doc.body) begin(); else doc.addEventListener('DOMContentLoaded', begin);
})(typeof window !== 'undefined' ? window : this);
