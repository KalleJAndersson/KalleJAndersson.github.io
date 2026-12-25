// The look of the arcade page: the normal light one, dark or space. The colours are in css/looks.css.
// Loaded in <head>, before the page is drawn, so a dark page never starts with a white flash.
(function () {
  'use strict';
  var KEY = 'planner.look', BAR = { light: '#ff53a6', dark: '#2b1a3f', space: '#0b0a2a' };
  var root = document.documentElement;

  function saved() {
    try { var v = localStorage.getItem(KEY); return BAR[v] ? v : 'light'; } catch (e) { return 'light'; }
  }

  // Behind the page in space: stars, planets, a rocket and a shooting star.
  function scene() {
    var box = document.createElement('div');
    box.id = 'space';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<i class="sky-stars"></i><i class="sky-stars twinkle"></i><i class="sky-shot"></i>' +
      '<svg class="sky-ringed" viewBox="0 0 200 120"><defs><linearGradient id="sky-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc98a"/><stop offset=".55" stop-color="#f0719c"/><stop offset="1" stop-color="#6b2a86"/></linearGradient><clipPath id="sky-ac"><circle cx="100" cy="60" r="42"/></clipPath></defs>' +
        '<g transform="rotate(-16 100 60)"><path d="M12 60a88 20 0 0 1 176 0" fill="none" stroke="#ffe3a8" stroke-width="7" opacity=".6"/>' +
        '<circle cx="100" cy="60" r="42" fill="url(#sky-a)"/><g clip-path="url(#sky-ac)" fill="#fff" opacity=".18"><path d="M50 36q50 12 100 0v9q-50 12-100 0z"/><path d="M50 74q50 12 100 0v6q-50 12-100 0z"/></g>' +
        '<path d="M12 60a88 20 0 0 0 176 0" fill="none" stroke="#ffe3a8" stroke-width="7"/></g></svg>' +
      '<svg class="sky-blue" viewBox="0 0 100 100"><defs><radialGradient id="sky-b" cx=".33" cy=".3" r=".8"><stop offset="0" stop-color="#9df3ff"/><stop offset=".5" stop-color="#2f9be0"/><stop offset="1" stop-color="#172a78"/></radialGradient><clipPath id="sky-bc"><circle cx="50" cy="50" r="46"/></clipPath></defs>' +
        '<circle cx="50" cy="50" r="46" fill="url(#sky-b)"/><g clip-path="url(#sky-bc)" fill="#7be08a" opacity=".75"><path d="M14 30q14-18 30-10 6 10-6 16 2 12-12 12-14-4-12-18z"/><path d="M56 48q16-8 28 2 8 14-6 26-14 6-16-10-12-6-6-18z"/><path d="M28 72q10-4 14 6-2 10-12 8-8-6-2-14z"/></g></svg>' +
      '<svg class="sky-moon" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#8d84c4"/><path d="M50 4a46 46 0 0 1 0 92 60 60 0 0 0 0-92z" fill="#5a5196"/><g fill="#7168ab"><circle cx="32" cy="34" r="10"/><circle cx="52" cy="66" r="13"/><circle cx="26" cy="62" r="5"/><circle cx="58" cy="26" r="6"/></g></svg>' +
      '<svg class="sky-rocket" viewBox="0 0 120 60"><path class="flame" d="M34 20Q8 24 2 30q6 6 32 10z" fill="#ffb02e"/><path d="M34 24q-14 3-18 6 4 3 18 6z" fill="#fff36b"/><path d="M44 18 30 4h22l14 12zM44 42 30 56h22l14-12z" fill="#ff4fa3"/><path d="M34 16h44q26 2 38 14-12 12-38 14H34z" fill="#f4f1ff"/><path d="M94 18.5q14 4 22 11.5-8 7.500-22 11.500z" fill="#ff4fa3"/><circle cx="74" cy="30" r="8" fill="#29c4f0" stroke="#5a4b9a" stroke-width="3"/></svg>';
    return box;
  }

  function apply(look) {
    if (look === 'light') root.removeAttribute('data-look'); else root.setAttribute('data-look', look);
    var bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = BAR[look];
    if (!document.body) return;
    var sky = document.getElementById('space');
    if (look === 'space' && !sky) document.body.insertBefore(scene(), document.body.firstChild);
    if (look !== 'space' && sky) sky.remove();
    [].forEach.call(document.querySelectorAll('#looks button'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-to') === look));
    });
  }

  apply(saved());
  document.addEventListener('DOMContentLoaded', function () {
    apply(saved());
    document.getElementById('looks').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var to = b.getAttribute('data-to');
      try { localStorage.setItem(KEY, to); } catch (err) { /* private mode: until the page closes */ }
      apply(to);
    });
  });
  // Changed in another tab.
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) apply(saved()); });
})();
