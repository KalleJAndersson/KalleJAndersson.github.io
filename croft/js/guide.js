/* Thimble Croft picture guided start (shared engine ../shared/guide.js).
 * Each step points at something and waits for the player to really do it. */
(function () {
  'use strict';
  var G = window.__game;
  if (!window.GameGuide || !G) { window.CroftGuide = null; return; }

  var guide = window.GameGuide.create({
    key: 'croft.guide.v1',
    // Quiet on the title (the ▶ already glows) and while a panel is open.
    blocked: function () { return G.onTitle() || G.panelOpen(); },
    steps: [
      { id: 'plant', target: '.tile.soil', pic: '🟫 ➜ 🌱', text: 'Tap the brown soil to plant',
        sub: 'Pick a seed packet below first if you like',
        done: function (e) { return e.type === 'plant'; } },
      { id: 'water', target: '.tile.dry', pic: '💧 ➜ 🌱', text: 'Tap the seedling to water it',
        sub: 'Only watered plants grow',
        done: function (e) { return e.type === 'water'; } },
      { id: 'sleep', target: '#sleepBtn', pic: '🌙 ➜ 🌿', text: 'Sleep. Plants grow at night',
        done: function (e) { return e.type === 'sleep'; } },
      { id: 'more', card: true, pic: '🥕 ➜ 📮 ➜ 🪙', text: 'Pick ripe crops and fill neighbours\' requests',
        sub: 'Coins buy cozy things, more garden and the 🪣 copper can', button: 'Got it ▶' }
    ]
  });

  window.CroftGuide = guide;
  guide.auto(G.isNew());
  var again = document.getElementById('guideAgain');
  if (again) again.addEventListener('click', function () { guide.restart(); });
})();
