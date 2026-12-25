/* The Peasant's Bargain: guided first minutes, with the shared picture guide
 * (../shared/guide.js). The hand shows the loop by playing it: claim square 1,
 * bow for favor, claim again, see the rice double, save up, hire a flatterer,
 * buy a paddy. ui.js reports what happens through PeasantGuide.event().
 */
(function () {
  'use strict';
  var G = window.RiceGame;
  var P = window.peasantsBargain;
  if (!window.GameGuide || !P) return;

  function s() { return P.state; }
  function cost(id) { var it = G.findItem(id); return G.itemCost(it, s().owned[id], s()); }
  function favorNeed() { return G.favorForSquare(G.nextSquare(s()), s()); }
  function onTab(t, pic) {
    return function () {
      if (P.tab === t) return null;
      return { sel: '.tab[data-tab="' + t + '"]', pic: pic + ' 👆', text: 'Open ' + t.charAt(0).toUpperCase() + t.slice(1) };
    };
  }
  // Bow until the king is pleased, then claim: the core loop, one tap at a time.
  function loopTarget() { return G.canClaim(s()).ok ? '#btn-claim' : '#btn-bow'; }
  function loopPic() { return G.canClaim(s()).ok ? '👆 ♟️ ➜ 🍚' : '🙇 ➜ 👑'; }
  function loopText() { return G.canClaim(s()).ok ? 'Claim the next square' : 'Bow until the king is pleased'; }
  function loopSub(goal) {
    return function () {
      return G.canClaim(s()).ok ? goal : '👑 ' + Math.floor(s().favor) + ' / ' + favorNeed() + ' for square ' + G.nextSquare(s());
    };
  }

  var STEPS = [
    { id: 'claim1', target: '#btn-claim',
      pic: '👆 ♟️', text: 'Claim square 1',
      sub: 'The king owes you 1 grain of rice 🍚',
      done: function (e) { return e.type === 'claim'; },
      skipIf: function () { return s().claimed >= 1; } },

    { id: 'bow', target: '#btn-bow',
      pic: '🙇 ➜ 👑', text: 'Bow to the king',
      progress: function () { return [s().favor, favorNeed(), '👑']; },
      check: function () { return s().favor >= favorNeed(); },
      skipIf: function () { return s().claimed >= 2; } },

    { id: 'claim2', target: '#btn-claim',
      pic: '👑 ➜ ♟️', text: 'He is pleased. Claim square 2!',
      done: function (e) { return e.type === 'claim'; },
      back: function () { return s().claimed < 2 && s().favor < favorNeed() ? 'bow' : null; },
      skipIf: function () { return s().claimed >= 2; } },

    { id: 'double', card: true,
      pic: '🍚 ➜ 🍚🍚 ➜ 🍚🍚🍚🍚',
      text: 'Every square doubles!',
      sub: '1 ➜ 2 ➜ 4 ➜ 8 ➜ … Square 64 holds more rice than the whole world.',
      button: 'Next ▶' },

    { id: 'save12', target: loopTarget, pic: loopPic, text: loopText,
      progress: function () { return [s().grain, cost('flatterer'), '🍚']; },
      sub: loopSub('Save rice for a helper 🗣️'),
      check: function () { return s().grain >= cost('flatterer'); },
      skipIf: function () { return s().owned.flatterer > 0; } },

    { id: 'flatterer', route: onTab('court', '🤴'), target: '#shop .item[data-id="flatterer"]',
      pic: '🗣️ ➜ 👑⏱️', text: 'Hire a flatterer',
      sub: 'He earns favor by himself',
      done: function (e) { return e.type === 'buy' && e.data.id === 'flatterer'; },
      back: function () { return !s().owned.flatterer && s().grain < cost('flatterer') ? 'save12' : null; },
      skipIf: function () { return s().owned.flatterer > 0; } },

    { id: 'save20', target: loopTarget, pic: loopPic, text: loopText,
      progress: function () { return [s().grain, cost('paddy'), '🍚']; },
      sub: loopSub('Save rice for a field 🌾'),
      check: function () { return s().grain >= cost('paddy'); },
      skipIf: function () { return s().owned.paddy > 0; } },

    { id: 'paddy', route: onTab('fields', '🌾'), target: '#shop .item[data-id="paddy"]',
      pic: '🌾 ➜ 🍚⏱️', text: 'Buy a muddy paddy',
      sub: 'It grows rice by itself',
      done: function (e) { return e.type === 'buy' && e.data.id === 'paddy'; },
      back: function () { return !s().owned.paddy && s().grain < cost('paddy') ? 'save20' : null; },
      skipIf: function () { return s().owned.paddy > 0; } },

    { id: 'end', card: true,
      pic: '🗣️👑 + 🌾🍚',
      text: 'Now the court and the fields work for you!',
      sub: '<span class="g-strip"><span>🙇 bow</span>➜<span>♟️ claim</span>➜<span>🍚 buy more</span>➜<span>👑 square 64</span></span>',
      button: 'Play ▶' }
  ];

  var guide = window.GameGuide.create({
    key: 'peasantsBargain.guide.v1',
    steps: STEPS,
    blocked: function () {
      return !document.getElementById('modal').classList.contains('hidden') || !document.getElementById('splash').classList.contains('hidden') || !!document.querySelector('.nook-ov');
    }
  });
  window.PeasantGuide = guide;
  // A player who already has a game going does not get the tour (they can replay it from the menu).
  guide.auto(s().claimed === 0 && s().legacy === 0);
})();
