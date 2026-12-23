/* Picture guided start: the first dumpling, step by step, with the shared
 * spotlight and hand (../shared/guide.js). An invisible div follows the next
 * spot to pinch on the canvas. */
(function () {
  'use strict';
  var P = window.PLEAT, spot = document.getElementById('guideSpot'), view = document.getElementById('view');
  if (!window.GameGuide || !P) return;

  function bowl() { return '.bowl[data-k="' + P.state().order.filling + '"]'; }
  function inHand() { return P.phase() === 'pinch' || P.phase() === 'fold'; }
  function follow() {
    var p = P.nextPinch();
    spot.style.display = p ? 'block' : 'none';
    if (p) {
      spot.style.left = (view.offsetLeft - view.offsetWidth / 2 + p.x * view.offsetWidth - 24) + 'px';
      spot.style.top = (view.offsetTop - view.offsetHeight / 2 + p.y * view.offsetHeight - 24) + 'px';
    }
    return '#guideSpot';
  }

  var guide = window.GameGuide.create({
    key: 'dumplings.guide.v1',
    // Quiet on the title, while the filling grows, and during animations.
    blocked: function () {
      var f = P.phase();
      return !(f === 'fill' && P.fill() < 0.05) && f !== 'pinch';
    },
    steps: [
      { id: 'fill', target: bowl, pic: '👇 🥣', text: 'Hold, then let go in the green', check: inHand },
      { id: 'pinch', target: follow, pic: '👆 🥟', text: 'Tap the edge',
        progress: function () { return [P.pinches(), P.state().order.pleats, '🤏']; },
        back: function () { return P.phase() === 'fill' && P.state().basket.length === 0 ? 'fill' : null; },
        check: function () { return P.state().basket.length > 0; } }
    ]
  });
  // Starts with the first order of a new player.
  var started = false;
  document.getElementById('app').addEventListener('click', function () {
    if (!started && P.phase() === 'fill') { started = true; guide.auto(P.isNew()); }
  });
})();
