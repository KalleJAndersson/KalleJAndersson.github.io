/* The Lamplighter of Königsberg: a picture-first guided start on the first town, using the
 * shared guide (../shared/guide.js). It teaches by playing: tap a land, cross a glowing
 * bridge, then shows Euler's graph view. Spots on the canvas have no element, so
 * #guide-spot is moved over the land or bridge the hand should point at.
 * ui.js reports what happens through KGuide.event('start' | 'cross' | 'graph').
 */
(function () {
  'use strict';
  var K = window.KBridges;
  if (!window.GameGuide || !K) return;
  var spot = document.getElementById('guide-spot');
  function at(p, size) {
    if (!p) return null;
    spot.style.left = (p.x - size / 2) + 'px'; spot.style.top = (p.y - size / 2) + 'px';
    spot.style.width = spot.style.height = size + 'px';
    return '#guide-spot';
  }
  var walking = function () { return K.screen() === 'walk'; };

  var guide = window.GameGuide.create({
    key: 'lamplighter.guide.v1',
    blocked: function () { return !walking() || K.modalOpen(); },
    steps: [
      { id: 'hello', card: true, pic: '🏮 🌉 🏮', text: 'Light every bridge once',
        sub: 'Each bridge you walk over lights its lantern. No bridge twice.', button: 'Show me ▶' },
      { id: 'land', target: function () { return at(K.landPoint(), 70); },
        pic: '👆 🏝️', text: 'Tap a piece of land', sub: 'That is where your walk begins',
        done: function (e) { return e.type === 'start'; },
        skipIf: function () { var w = K.walk(); return w && w.start !== null; } },
      { id: 'cross', target: function () { return at(K.nextBridgePoint(), 64); },
        pic: '👆 🌉 ➜ 🏮', text: 'Tap a glowing bridge', sub: 'Walk over it to light it',
        done: function (e) { return e.type === 'cross'; },
        skipIf: function () { var w = K.walk(); return w && w.used; } },
      { id: 'keep', card: true, pic: '🏮 ➜ 🏮 ➜ 🏮', text: 'Light them all',
        sub: '<span class="g-strip"><span>↶ Undo is free</span><span>💡 Hint</span><span>📐 Graph view</span></span>', button: 'Got it' },
      { id: 'graph', target: '#btn-graph', pic: '🗺️ ➜ 📐', text: 'Euler\'s view',
        sub: 'Lands become dots, bridges become lines. Count the lines at each dot.',
        done: function (e) { return e.type === 'graph'; }, button: 'Later' }
    ]
  });
  window.KGuide = guide;
})();
