// The arcade cat (Kalle, 28 Dec 2026): it lives on the arcade page and sleeps on another game every day. That game is its tip.
// The mailbox decides where it sleeps (worker/cat.js), the same for everybody. app.js asks for it with every ranking.
// A tap on the cat wakes it for a moment. The page says nothing more about it: the rest is a riddle in the strategy book.
// Styles: css/alive.css, .cat-spot.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ArcadeCat = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FUR = '#f09a45', DARK = '#c9702a', CREAM = '#ffe6c7', INK = '#3b2230';
  function line(d, w, c, more) { return '<path d="' + d + '" fill="none" stroke="' + (c || INK) + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (more || '') + '/>'; }
  function shape(d, c) { return '<path d="' + d + '" fill="' + c + '"/>'; }
  // 170 x 112. It lies on the line y = 82; the tail hangs down over the edge.
  function draw() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 112" aria-hidden="true">' +
      '<g class="tail">' + line('M136 73Q156 72 154 90 153 104 142 103', 12, DARK) + line('M136 73Q156 72 154 90 153 104 142 103', 9, FUR) + line('M150 99Q147 103 142 103', 9, CREAM) + '</g>' +
      '<g class="body">' + shape('M34 82Q24 40 78 32 134 26 147 64 151 82 138 82z', FUR) +
        shape('M88 31q8 10 5 21-9-8-11-20zM108 33q9 9 8 20-10-6-14-19zM126 41q9 8 10 18-11-4-16-15z', DARK) +
        shape('M112 82q-4-20 14-22 18 0 18 22z', '#f6a856') + line('M112 80q-3-18 13-20', 2.5, DARK) + '</g>' +
      shape('M100 82q0-9 11-9h17q9 0 9 9z', CREAM) +
      '<g class="head">' +
        '<g class="ear">' + shape('M25 45 24 19 45 34z', FUR) + shape('M29 39 28.500 26 39 34z', '#ff9fae') + '</g>' + shape('M56 33 75 19 76 45z', FUR) + shape('M61 34 71.500 26 72 39z', '#ff9fae') +
        '<ellipse cx="50" cy="57" rx="31" ry="25" fill="' + FUR + '"/>' + shape('M50 32q3 7 0 13-3-6 0-13zM40 34q4 5 3 11-5-4-3-11zM60 34q1 7-3 11-1-6 3-11z', DARK) +
        '<ellipse cx="50" cy="68" rx="15" ry="11" fill="' + CREAM + '"/>' + shape('M46.500 61.500h7l-3.500 4z', '#e8607a') + line('M50 65.500q-1 5-6 4.500M50 65.500q1 5 6 4.500', 2) +
        '<g class="shut">' + line('M31 56q5 5 10 0M59 56q5 5 10 0', 2.600) + '</g>' +
        '<g class="open"><g fill="' + INK + '"><ellipse cx="36" cy="55" rx="5" ry="6"/><ellipse cx="64" cy="55" rx="5" ry="6"/></g><g fill="#fff"><circle cx="38" cy="52.500" r="1.800"/><circle cx="66" cy="52.500" r="1.800"/></g></g>' +
        '<g fill="#ff7f8f" opacity=".5"><circle cx="28" cy="64" r="4"/><circle cx="72" cy="64" r="4"/></g>' + line('M23 60 11 57M23 65 11 67M77 60 89 57M77 65 89 67', 1.500, '#fff3e4') + '</g>' +
      shape('M22 82q0-9 11-9h13q10 0 10 9z', CREAM) + shape('M50 82q0-8 9-8h11q9 0 9 8z', CREAM) + '</svg>';
  }
  var Z = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" aria-hidden="true">' + line('M5 4h10L5 16h10', 5, '#4b3aa8') + line('M5 4h10L5 16h10', 2.400, '#fff') + '</svg>';
  var HEART = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 18Q-3 8 4 3q4-2 6 2 2-4 6-2 7 5-6 15z" fill="#ff5a8f" stroke="#fff" stroke-width="1.200"/></svg>';

  // The cat itself: a button that lies on whatever it is put in.
  var AWAKE = 2600; // ms
  function make(doc) {
    var b = doc.createElement('button'), timer;
    b.type = 'button'; b.className = 'cat'; b.setAttribute('aria-label', 'Pet the cat');
    b.innerHTML = draw() + '<i class="z">' + Z + '</i><i class="z">' + Z + '</i><i class="love">' + HEART + '</i><i class="love">' + HEART + '</i><i class="love">' + HEART + '</i>';
    b.addEventListener('click', function () {
      clearTimeout(timer);
      b.classList.add('awake');
      var n = doc.defaultView.navigator;
      if (n.vibrate) n.vibrate([12, 60, 12, 60, 12]); // it purrs
      timer = setTimeout(function () { b.classList.remove('awake'); }, AWAKE);
    });
    return b;
  }

  return { draw: draw, make: make };
});
