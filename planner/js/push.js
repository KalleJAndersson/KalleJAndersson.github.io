// Notifications on this phone or computer: "Your turn!" in a duel (Kalle, 28 Dec 2026). The arcade page uses it, and duel.html on the games' site
// (as planner/js/push.js). The mailbox sends them (worker/push.js), sw.js on each address shows them. Off until the player turns them on.
//
// On an iPhone it only works when the arcade is opened from the Home Screen; a Safari tab can not have notifications.
//   var push = VBPush({ api: 'https://...', cid: function () { ... }, sw: 'sw.js' });
//   push.state()  -> { can: 'yes' | 'home' (an iPhone, not from the Home Screen) | 'blocked' (the player has said no to the browser) | 'no', on }
//   push.on(), push.off()  -> the new state. on() has to be called right in a click.
(function (root) {
  'use strict';
  // The same phone has the same name on both addresses, so it is not told twice.
  function device(nav, screen) {
    var ua = nav.userAgent || '', kind = /android/i.test(ua) ? 'android' : iphone(nav) ? 'ios' : 'computer', w = Math.round(screen.width), h = Math.round(screen.height);
    return kind + '-' + Math.min(w, h) + 'x' + Math.max(w, h);
  }
  function iphone(nav) { return /iPhone|iPad|iPod/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1); }
  function able(w) { return !!(w.navigator.serviceWorker && w.PushManager && w.Notification); }
  function can(w) { return able(w) ? (w.Notification.permission === 'denied' ? 'blocked' : 'yes') : iphone(w.navigator) ? 'home' : 'no'; }
  function bytes(key) { return Uint8Array.from(root.atob(key.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }); }

  function VBPush(o) {
    var LS = 'mb.push', me = device(root.navigator, root.screen), key = '', last = { can: can(root), on: false };
    function wants(v) { try { if (v === undefined) return root.localStorage.getItem(LS) === '1'; if (v) root.localStorage.setItem(LS, '1'); else root.localStorage.removeItem(LS); } catch (e) { /* private mode */ } return !!v; }
    function answer(r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Try again in a moment.'); key = j.key; last = { can: can(root), on: j.on && can(root) !== 'blocked' }; return last; }); }
    function send(body) { body.cid = o.cid(); body.device = me; return root.fetch(o.api + '/push', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }).then(answer); }
    function subscribe() {
      return root.navigator.serviceWorker.register(o.sw).then(function () { return root.navigator.serviceWorker.ready; }).then(function (reg) {
        var ask = function () { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }); };
        // One from another key is of no use any more.
        return ask().catch(function (e) { return reg.pushManager.getSubscription().then(function (old) { if (!old || e.name !== 'InvalidStateError') throw e; return old.unsubscribe().then(ask); }); });
      }).then(function (sub) { return send({ do: 'on', sub: sub.toJSON() }); });
    }
    var api = {
      now: function () { return last; },
      state: function () {
        if (last.can === 'no' || last.can === 'home') return Promise.resolve(last);
        return root.fetch(o.api + '/push?cid=' + encodeURIComponent(o.cid()) + '&device=' + me, { cache: 'no-store' }).then(answer).then(function (s) {
          // Turned on here, but the mailbox has lost it: browsers change their address now and then.
          return !s.on && wants() && root.Notification.permission === 'granted' ? subscribe() : s;
        });
      },
      on: function () {
        // Asked at once: a browser only shows its question right after a tap.
        return Promise.resolve(root.Notification.requestPermission()).then(function (p) {
          if (p !== 'granted') { last = { can: can(root), on: false }; return last; }
          wants(true);
          return key ? subscribe() : api.state().then(function (s) { return s.on ? s : subscribe(); });
        });
      },
      off: function () { wants(false); return send({ do: 'off' }); }
    };
    return api;
  }
  VBPush.device = device; VBPush.can = can;
  if (typeof module !== 'undefined' && module.exports) module.exports = VBPush; else root.VBPush = VBPush;
})(typeof window !== 'undefined' ? window : globalThis);
