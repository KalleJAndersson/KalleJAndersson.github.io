/* Sixty-Four Golden Discs: guided first minutes, with the shared picture guide
 * (../shared/guide.js). The hand shows the loop by playing it: move a disc,
 * collect merit, hire a novice, spend the first golden leaf on the tea house,
 * pet the cat. ui.js reports what happens through HanoiGuide.event().
 */
(function () {
  'use strict';
  var R = window.HanoiRules;
  var H = window.__hanoi;
  if (!window.GameGuide || !H) return;

  function s() { return H.state(); }
  function novice() { return Math.ceil(R.helperCost(s(), 'novice')); }
  function onTab(t, pic, name) {
    return function () {
      if (H.tab() === t) return null;
      return { sel: '.tab[data-tab="' + t + '"]', pic: pic + ' 👆', text: 'Open ' + name };
    };
  }

  var STEPS = [
    { id: 'move', target: '#btn-move',
      pic: '👆 🟡', text: 'Tap to move a disc',
      sub: 'Or tap the temple picture',
      done: function (e) { return e.type === 'move'; },
      skipIf: function () { return s().moves > 0; } },

    { id: 'merit', target: '#btn-move',
      pic: '👆 ➜ 🪷', text: 'Every move earns merit',
      progress: function () { return [s().merit, novice(), '🪷']; },
      check: function () { return s().merit >= novice(); },
      skipIf: function () { return s().owned.novice > 0; } },

    { id: 'novice', route: onTab('helpers', '🧒', 'Helpers'), target: '#shop-helpers .item[data-id="novice"]',
      pic: '🪷 ➜ 🧒', text: 'Hire a novice',
      sub: 'Helpers move discs for you',
      done: function (e) { return e.type === 'buy' && e.data.id === 'novice'; },
      back: function () { return !s().owned.novice && s().merit < novice() ? 'merit' : null; },
      skipIf: function () { return s().owned.novice > 0; } },

    { id: 'working', card: true,
      pic: '🧒 ➜ 🟡🟡🟡',
      text: 'The novice moves discs by himself!',
      sub: 'More helpers ➜ more moves ➜ more 🪷 merit',
      button: 'Next ▶' },

    { id: 'tea', route: onTab('grounds', '🍂', 'Temple grounds'), target: '#shop-grounds .item[data-id="teahouse"]',
      pic: '🍂 ➜ 🍵', text: 'Build the tea house',
      sub: 'Every new disc drops a golden leaf 🍂',
      done: function (e) { return e.type === 'build' && e.data.id === 'teahouse'; },
      skipIf: function () { return !!s().built.teahouse; } },

    { id: 'cat', target: '#btn-cat',
      pic: '🐈 👆 ➜ ⏩', text: 'Pet the cat',
      sub: 'Everyone works ×2 for a while',
      wait: { pic: '🐈 💤', text: 'The temple cat is napping…', sub: 'When it wakes, pet it for ×2 speed', button: 'Next ▶' },
      done: function (e) { return e.type === 'cat'; } },

    { id: 'end', card: true,
      pic: '🧒🧘👴 ➜ 🟡',
      text: 'Now the temple works by itself!',
      sub: '<span class="g-strip"><span>👆 move</span>➜<span>🪷 merit</span>➜<span>🧘 helpers</span>➜<span>🍂 grounds</span>➜<span>🟡 64 discs</span></span>',
      button: 'Play ▶' }
  ];

  var guide = window.GameGuide.create({
    key: 'goldenDiscs.guide.v1',
    steps: STEPS,
    blocked: function () {
      return !document.getElementById('modal').classList.contains('hidden') || !!document.querySelector('.nook-ov');
    }
  });
  window.HanoiGuide = guide;
  // A player who already has a tower going does not get the tour (they can replay it from Legend).
  guide.auto(H.fresh());
})();
