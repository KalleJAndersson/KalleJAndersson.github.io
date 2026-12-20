/* The Queen's Garden: picture guided start with the shared guide (../shared/guide.js).
 * The first bed (4x4) teaches by playing: tap for a fountain, see its spray,
 * then follow the glow onto dry squares until the bed blooms. Squares on the
 * canvas have no element of their own, so #cell-spot is moved over the square
 * the hand points at.
 */
(function () {
  'use strict';
  var Q = window.__qg;
  if (!window.GameGuide || !Q) return;

  function onFirst() { var p = Q.play(); return Q.screen() === 'play' && p && p.id === 'court-1' && !p.done; }
  function count() { var p = Q.play(); return p ? p.fountains.length : 0; }
  function hintCell() { var h = Q.hint(); return h && h.kind !== 'done' ? h : null; }

  var guide = window.GameGuide.create({
    key: 'queensgarden.guide.v1',
    blocked: function () { return !onFirst() || Q.modalOpen(); },
    steps: [
      { id: 'tap', target: function () { return Q.spot(1); },
        pic: '👆 ⛲', text: 'Tap a square: a fountain!',
        done: function (e) { return e.type === 'place'; },
        skipIf: function () { return count() > 0; } },
      { id: 'spray', target: '#board',
        pic: '⛲ ➜ 💧 ↔ ↕ ⤢', text: 'Its spray wets its row, column and both diagonals',
        sub: 'Blue drops = wet. Fountains only go on dry grass.', button: 'Got it ▶' },
      { id: 'dry', target: function () { var h = hintCell(); return h ? Q.spot(h.cell) : '#board'; },
        pic: function () { var h = hintCell(); return h && h.kind === 'remove' ? '💦 ✕' : '🌿 ⛲'; },
        text: function () { var h = hintCell(); return h && h.kind === 'remove' ? 'Splash! Tap it to take it away' : 'Next one on a dry square'; },
        sub: 'One in every row. No splashing!',
        progress: function () { return [count(), 4, '⛲']; },
        done: function (e) { return e.type === 'solved'; } }
    ]
  });

  Q.onEvent(function (type, data) { guide.event(type, data); });
  window.QueensGuide = guide;
  guide.auto(Q.isNew());
})();
