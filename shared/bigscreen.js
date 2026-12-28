/* 🖥️ Big computer screens: the page behaves as on an ordinary laptop, only larger.
 *
 * Every game is laid out for phones up to a laptop of about 1280 x 760. On a full HD, 4K or ultrawide screen the
 * same sizes in px look tiny, and a player with a big screen would also see more of the world than the others.
 * This file does what the browser's own zoom does: the page is told that the window is smaller, and everything is
 * drawn that much larger, still sharp. A game notices nothing: innerWidth, clientX, getBoundingClientRect,
 * devicePixelRatio, vh/vw and @media all speak of the smaller window.
 *
 * NEW GAME: load it in <head> right after shared/settings.js, before the style sheets. Nothing else is needed.
 * Phones, tablets and ordinary laptops are left alone, and so is a browser that counts in another way (measured below).
 * A real window size, if one is ever needed: BigScreen.z times innerWidth.
 * Test: node shared/tools/screens.js <folder> --desktop, and node shared/tests/bigscreen.test.js. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.BigScreen = api; api.browser(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var W = 1280, H = 760, LEAST = 1.12;     // smaller gains than LEAST are not worth it

  // ---------- rules (no DOM) ----------
  function factor(w, h) {
    var z = Math.min(w / W, h / H);
    return z < LEAST ? 1 : Math.round(z * 1000) / 1000;
  }
  function num(n) { return String(Math.round(n * 1e4) / 1e4); }
  // 100vh -> 70.4225vh when the page is drawn 1.42 times larger. k: old factor / new factor.
  var UNIT = /(^|[\s,(:*\/+-])(-?\d*\.?\d+)([dsl]?v(?:h|w|min|max|b|i))(?![\w-])/gi;
  function units(css, k) { return css.replace(UNIT, function (all, before, n, unit) { return before + num(n * k) + unit; }); }
  // (min-width: 900px) -> (min-width: 1278px), also (width >= 900px) and in em
  function media(q, k) {
    return !/width|height/i.test(q) ? q : q.replace(/\([^()]*(?:width|height)[^()]*\)/gi, function (part) {
      return part.replace(/(\d*\.?\d+)(px|r?em)/gi, function (all, n, unit) { return num(n * k) + unit; });
    });
  }

  var api = { factor: factor, units: units, media: media, z: 1 };

  // ---------- browser ----------
  api.browser = function (root) {
    var doc = root.document, html = doc.documentElement, z = 1, ready = false;
    if (!root.CSSStyleSheet || !('zoom' in html.style)) return;
    function getter(proto, name) {
      for (var p = proto; p; p = Object.getPrototypeOf(p)) { var d = Object.getOwnPropertyDescriptor(p, name); if (d) return d.get; }
    }
    var realW = getter(root, 'innerWidth'), realH = getter(root, 'innerHeight');
    if (!realW || !realH) return;
    var rectOf = root.Element.prototype.getBoundingClientRect;

    // Does this browser count as expected: rectangles and the mouse in real dots, offsetWidth in the page's own?
    function works() {
      var t = doc.createElement('div'), was = html.style.zoom, r, ok;
      t.style.cssText = 'position:fixed;left:100px;top:0;width:100px;height:10px;visibility:hidden';
      html.appendChild(t); html.style.zoom = 2;
      r = rectOf.call(t); ok = Math.abs(r.width - 200) < 1 && Math.abs(r.left - 200) < 1 && t.offsetWidth === 100;
      html.style.zoom = was; html.removeChild(t);
      return ok;
    }

    var done = new root.WeakMap(), count = -1;     // sheet -> the factor its rules are written for
    function rewrite(list, k) {
      Array.prototype.forEach.call(list, function (r) {
        if (r.media && r.media.mediaText) { var m = media(r.media.mediaText, 1 / k); if (m !== r.media.mediaText) r.media.mediaText = m; }
        if (r.style && /\dvh|\dvw|\d[dsl]v|\dvm|\dv[bi]/i.test(r.style.cssText)) r.style.cssText = units(r.style.cssText, k);
        if (r.cssRules && r.cssRules.length) rewrite(r.cssRules, k);
      });
    }
    function sheets() {
      var all = doc.styleSheets, i, s, was, some = false;
      count = all.length;
      for (i = 0; i < all.length; i++) {
        s = all[i]; was = done.get(s) || 1;
        if (was === z) continue;
        try { rewrite(s.cssRules, was / z); done.set(s, z); some = true; } catch (e) { /* from another address, or not in yet */ }
      }
      return some;
    }
    // A script that measures the page may run before we have heard that a style sheet arrived.
    function fresh() { if (z !== 1 && doc.styleSheets.length !== count) sheets(); }

    function patch() {
      ready = true;
      function over(proto, name, how) {
        var get = proto && getter(proto, name);
        if (get) Object.defineProperty(proto, name, { configurable: true, enumerable: true, get: function () { return how(get.call(this)); } });
      }
      function less(v) { return v / z; }
      // As in a real window of that size: whole numbers, and never one dot too many.
      function whole(v) { fresh(); return Math.floor(v / z + 0.001); }
      Object.defineProperty(root, 'innerWidth', { configurable: true, get: function () { return whole(realW.call(root)); } });
      Object.defineProperty(root, 'innerHeight', { configurable: true, get: function () { return whole(realH.call(root)); } });
      var dpr = getter(root, 'devicePixelRatio');
      if (dpr) Object.defineProperty(root, 'devicePixelRatio', { configurable: true, get: function () { return dpr.call(root) * z; } });
      ['clientX', 'clientY', 'pageX', 'pageY', 'x', 'y', 'offsetX', 'offsetY'].forEach(function (n) { over(root.MouseEvent.prototype, n, less); });
      if (root.Touch) ['clientX', 'clientY', 'pageX', 'pageY'].forEach(function (n) { over(root.Touch.prototype, n, less); });
      ['scrollX', 'scrollY', 'pageXOffset', 'pageYOffset'].forEach(function (n) {
        var get = getter(root, n);
        if (get) Object.defineProperty(root, n, { configurable: true, get: function () { return get.call(root) / z; } });
      });
      ['scrollTo', 'scrollBy', 'scroll'].forEach(function (n) {
        var f = root[n];
        root[n] = function (a, b) {
          if (z === 1 || !arguments.length) return f.apply(root, arguments);
          if (a && typeof a === 'object') { a = Object.assign({}, a); if (a.left) a.left *= z; if (a.top) a.top *= z; return f.call(root, a); }
          return f.call(root, a * z, b * z);
        };
      });
      function small(r) { return z === 1 ? r : new root.DOMRect(r.x / z, r.y / z, r.width / z, r.height / z); }
      [root.Element, root.Range].forEach(function (C) {
        var one = C.prototype.getBoundingClientRect, many = C.prototype.getClientRects;
        C.prototype.getBoundingClientRect = function () { fresh(); return small(one.call(this)); };
        C.prototype.getClientRects = function () { var l = many.call(this); return z === 1 ? l : Array.prototype.map.call(l, small); };
      });
      ['elementFromPoint', 'elementsFromPoint'].forEach(function (n) {
        var f = root.Document.prototype[n];
        root.Document.prototype[n] = function (x, y) { return f.call(this, x * z, y * z); };
      });
      // The size of the whole window is asked of <html>, which is not made larger itself.
      ['clientWidth', 'clientHeight'].forEach(function (n) {
        var get = getter(root.Element.prototype, n);
        Object.defineProperty(html, n, { configurable: true, get: function () { var v = get.call(html); return z === 1 ? v : Math.floor(v / z + 0.001); } });
      });
      var match = root.matchMedia;
      if (match) root.matchMedia = function (q) { return match.call(root, z === 1 ? q : media(String(q), z)); };
      if (root.MutationObserver) new root.MutationObserver(function (list) {
        if (z === 1) return;
        list.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes, function (n) {
            if (n.tagName === 'LINK') n.addEventListener('load', late);
            else if (n.tagName === 'STYLE') sheets();
          });
        });
      }).observe(html, { childList: true, subtree: true });
      doc.addEventListener('DOMContentLoaded', late);
      root.addEventListener('load', late);
    }
    // A sheet that came after the game had measured itself: let it measure again.
    function late() { if (z !== 1 && sheets() && doc.readyState !== 'loading') root.dispatchEvent(new root.Event('resize')); }

    function fit() {
      var to = factor(realW.call(root), realH.call(root));
      if (to === z || (!ready && !works())) return;
      if (!ready) patch();
      z = api.z = to;
      html.style.zoom = z === 1 ? '' : z;
      html.classList.toggle('vb-large', z !== 1);
      sheets();
    }
    fit();
    // First of all listeners, so the game's own hears the new size.
    root.addEventListener('resize', fit, true);
  };
  return api;
});
