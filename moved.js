/* "We have moved" (29 Dec 2026). The arcade and its games were on two addresses, and a browser keeps what a page saves for each address
 * apart. So a player's progress is gathered on the way: this page takes what is saved here, goes by moved.html on the
 * other old address for the rest, and that one opens arrive.html at the new home with all of it at the end of the link.
 * Somebody who never played here goes straight on. Nothing is deleted, so it can be done again. */
(function () {
  'use strict';
  var NEW = 'https://grannysarcade.com', OTHER = { games: 'https://peasant-s-bargain.github.io/arcade/moved.html', arcade: 'https://kallejandersson.github.io/moved.html' };
  var side = document.currentScript.getAttribute('data-side'), base = side === 'arcade' ? '/arcade/' : '/', q = new URLSearchParams(location.hash.slice(1));
  // The same page over there: only the start of the address is another.
  var to = location.pathname.replace(/index\.html$/, '').replace(base, '/').replace(/^\/(planner\/|back\.html|moved\.html)$/, '/') + location.search.replace(/^\?back$/, '') + location.hash.replace(/^#v[bp][=.].*$/, '');
  // The members' keys to GitHub never leave.
  function mine(k) { return !/token|secret|github/i.test(k) && (side === 'arcade' ? /^(planner|mb|lb)\./.test(k) && !/^planner\.(config|hall)/.test(k) : window.Progress.ours(k) || /^vb\.aside\./.test(k)); }
  function gather() {
    var out = {};
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (mine(k)) out[k] = localStorage.getItem(k); } } catch (e) { /* nothing can be saved here */ }
    return out;
  }
  function known() { try { return !!localStorage.getItem('mb.cid'); } catch (e) { return false; } }
  function through(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function pack(o) {
    var bytes = new TextEncoder().encode(JSON.stringify(o)), zip = typeof CompressionStream !== 'undefined';
    return (zip ? through(bytes, new CompressionStream('gzip')) : Promise.resolve(bytes)).then(function (b) {
      for (var s = '', i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      return 'z=' + (zip ? 'gzip' : '') + '&p=' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    });
  }
  function unpack(z, p) {
    return Promise.resolve().then(function () {
      var bin = atob(p.replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      return z === 'gzip' ? through(b, new DecompressionStream('gzip')) : b;
    }).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); });
  }
  function leave(url, target, all, ask) {
    return pack(all).then(function (p) { location.replace(url + '#to=' + encodeURIComponent(target) + (ask ? '&ask=1' : '') + '&' + p); });
  }

  // On the way through from the other old address: add what is saved here and go on.
  if (/\/moved\.html$/.test(location.pathname) && q.get('p')) {
    history.replaceState(null, '', location.pathname);
    // Some browsers and add-ons don't tell where somebody comes from (a player in Opera lost everything here, 29 Dec 2026).
    // Then the new home asks the player first. From any other page nothing is taken.
    var from = document.referrer, sure = from.indexOf(new URL(OTHER[side]).origin + '/') === 0 && !q.get('ask');
    if (!sure && from && from.indexOf(new URL(OTHER[side]).origin + '/') !== 0) { location.replace(NEW + '/'); return; }
    ready(function () {
      unpack(q.get('z'), q.get('p')).then(function (all) { all[side] = gather(); return leave(NEW + '/arrive.html', q.get('to') || '/', all, !sure); })
        .catch(function () { q.set('ask', '1'); location.replace(NEW + '/arrive.html#' + q.toString()); }); // it says what is wrong
    });
    return;
  }
  if (!known()) { location.replace(NEW + to); return; }

  function ready(f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }
  // How many still come here, for knowing when these pages can be closed: only a number, once a day, without saying who
  // (worker/visits.js in vp). "vb.went": the button here has been pressed.
  (function () {
    try {
      var today = new Date().toDateString();
      if (navigator.webdriver || location.protocol !== 'https:' || localStorage.getItem('vb.told') === today) return;
      localStorage.setItem('vb.told', today);
      fetch('https://api.grannysarcade.com/visit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ old: localStorage.getItem('vb.went') ? 'again' : 'still' }) }).catch(function () {});
    } catch (e) { /* not counted */ }
  })();
  ready(function () {
    var $ = function (id) { return document.getElementById(id); }, ios = navigator.standalone === true, all = {};
    $('along').hidden = $('go').hidden = false;
    $('icon').hidden = !(ios || matchMedia('(display-mode: standalone)').matches);
    $('ios').hidden = !ios; // an icon on an iPhone has a storage of its own
    $('go').addEventListener('click', function () {
      $('go').disabled = true;
      try { localStorage.setItem('vb.went', '1'); } catch (e) { /* full: counted as not moved */ }
      all[side] = gather();
      leave(OTHER[side], ios ? '/progress.html' : to, all).catch(function () {
        $('go').disabled = false;
        $('oops').hidden = false; $('oops').textContent = 'That did not work. Try again, or open ' + NEW.replace('https://', '') + ' yourself.';
      });
    });
  });
  // A page that the browser kept as it was.
  addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
})();
