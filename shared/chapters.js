/* chapters.js: splits a long level grid into chapters, one on screen at a time, so the title still fits a phone.
 *
 *   Chapters.show(el, { per: 8, names: ['Home town', 'On tour'], now: 9 })
 *
 * el: the grid, already filled with one button per level (any of the kits' grids). now: the level whose
 * chapter is shown first. Call it again each time the grid is filled. Stars are read from data-stars. */
(function (root) {
  'use strict';
  var doc = root.document, STYLE = '.chapters { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; max-width: 400px; margin-bottom: -4px; }' +
    '.chapters b { flex: 1; font-weight: 900; font-size: 1.08rem; line-height: 1.15; text-shadow: 0 1px 4px rgba(0,0,0,.5); }' +
    '.chapters small { display: block; font-size: .8rem; font-weight: 800; opacity: .9; }' +
    '.chapters button { width: 48px; height: 44px; padding: 0 0 4px; border: 0; border-radius: 14px; background: rgba(20,20,40,.42); color: #fff; font-weight: 900; font-size: 1.7rem; line-height: 1; }' +
    '.chapters button:disabled { opacity: .25; }' +
    '.levels button.elsewhere { display: none; }';
  function show(el, o) {
    var bar = el.chapterBar, list = Array.prototype.slice.call(el.children), count = Math.ceil(list.length / o.per), page = Math.max(0, Math.min(count - 1, Math.floor((o.now - 1) / o.per)));
    if (!bar) {
      if (!doc.getElementById('chaptersCss')) { var s = doc.createElement('style'); s.id = 'chaptersCss'; s.textContent = STYLE; doc.head.appendChild(s); }
      bar = el.chapterBar = doc.createElement('div'); bar.className = 'chapters';
      bar.innerHTML = '<button type="button" aria-label="Chapter before">‹</button><b aria-live="polite"><span></span><small></small></b><button type="button" aria-label="Next chapter">›</button>';
      el.parentNode.insertBefore(bar, el);
    }
    var b = bar.querySelectorAll('button');
    function draw() {
      var got = 0, all = 0;
      list.forEach(function (x, i) { var here = Math.floor(i / o.per) === page; x.classList.toggle('elsewhere', !here); if (here) { all += 3; got += (x.getAttribute('data-stars') || '').length; } });
      bar.querySelector('span').textContent = o.names[page]; bar.querySelector('small').textContent = '★ ' + got + '/' + all;
      b[0].disabled = page === 0; b[1].disabled = page === count - 1;
    }
    b[0].onclick = function () { page--; draw(); }; b[1].onclick = function () { page++; draw(); };
    draw();
  }
  root.Chapters = { show: show };
})(window);
