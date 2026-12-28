// The games without internet. shared/offline.js decides which games are kept on this phone and fills the
// cache; this file only answers from it when the network can't.
//
// The network is always asked first, so a new version of a game shows at once. What is not in the cache (the
// other pages on this site) goes straight through and is never kept.
'use strict';
var CACHE = 'vb-games-1', WAIT = 3000; // the same name as in shared/offline.js
var backUntil = 0; // back.html, on the way from a game to the arcade: nothing on it is worth a wait
var slowUntil = 0; // after one slow answer the rest of the page doesn't wait too

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

// "Your turn!" in a duel (js/push.js, worker/push.js in Peasant-s-Bargain/vp). A tap opens it.
self.addEventListener('push', function (e) {
  var m = {};
  try { m = e.data.json(); } catch (err) { /* say something anyway: the browser demands it */ }
  if (self.navigator.setAppBadge) self.navigator.setAppBadge().catch(function () {});
  e.waitUntil(self.registration.showNotification(m.title || '🤺 Your turn!', {
    body: m.body || 'A friend has played in your duel.', icon: '/planner/icons/vb-192.png', tag: 'duel-' + (m.duel || ''), renotify: true, data: { duel: /^[0-9A-Z]{8}$/.test(m.duel) ? m.duel : '' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  var link = '/duel.html' + (e.notification.data.duel ? '#duel=' + e.notification.data.duel : '');
  e.notification.close();
  e.waitUntil(self.clients.openWindow(link));
});

self.addEventListener('fetch', function (e) {
  var req = e.request, url = req.url.split(/[?#]/)[0].replace(/\/index\.html$/, '/');
  if (req.method !== 'GET' || req.headers.has('range') || url.indexOf(self.location.origin + '/') !== 0) return;
  // The list of games says which copies are up to date: only shared/offline.js may change the kept one.
  if (/\/shared\/offline\.json$/.test(url)) return;
  if (req.mode === 'navigate') backUntil = /\/back\.html$/.test(url) ? Date.now() + 3000 : 0;
  e.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(url).then(function (had) {
      if (!had) return fetch(req);
      var net = fetch(req).then(function (r) {
        if (r.status === 200) { var copy = r.clone(); e.waitUntil(cache.put(url, copy).catch(function () {})); }
        return r;
      });
      e.waitUntil(net.catch(function () {}));
      if (Date.now() < Math.max(slowUntil, backUntil)) return had;
      return Promise.race([
        net.then(function (r) { return r.status >= 500 ? had : r; }, function () { return had; }),
        new Promise(function (done) { setTimeout(function () { slowUntil = Date.now() + 20000; done(had); }, WAIT); })
      ]);
    });
  }));
});
