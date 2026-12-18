/* Picture guided start with the shared engine (../shared/guide.js).
 * Each step points at something and waits for the player to really do it.
 * TEMPLATE: rename the key, rewrite the steps for your game. Canvas games can
 * point at a spot by moving an invisible div over it (see livingbridge/js/guide.js).
 */
(function () {
  'use strict';
  var G = window.__game;
  if (!window.GameGuide || !G) { window.TemplateGuide = null; return; }
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(location.pathname) || [])[1] || 'game';

  var guide = window.GameGuide.create({
    key: GAME + '.guide.v1',
    // Hide the guide while it has nothing to say during a run (the last card waits for the end screen).
    blocked: function () { return G.screen() === 'play' && hits >= 3; },
    steps: [
      { id: 'play', target: '#playBtn', pic: '👆 ▶', text: 'Tap Play',
        done: function (e) { return e.type === 'start'; } },
      { id: 'tap', target: '.tile.lit', pic: '✨ ➜ 👆', text: 'Tap the glowing tile!',
        sub: 'Quick taps score more',
        progress: function () { return [hits, 3, '✨']; },
        done: function (e) { return e.type === 'hit' && ++hits >= 3; },
        wait: { pic: '▶', text: 'Start a run to try it' } },
      { id: 'combo', card: true, pic: '🔥 🔥 🔥', text: 'No misses = combo = more points', sub: 'Come back for the 📅 daily run', button: 'Got it ▶' }
    ]
  });
  var hits = 0;

  window.TemplateGuide = guide;
  guide.auto(G.isNew());
  var again = document.getElementById('guideAgain');
  if (again) again.addEventListener('click', function () { hits = 0; guide.restart(); });
})();
