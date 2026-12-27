/* meet.js: where the phones of a party game find each other. Load it right after peerjs.min.js; nothing else in a game changes.
 *
 * PeerJS only needs a server to introduce the phones to each other. Its free public one asks busy apps to run their own, so ours is
 * tried first (meet/ in Peasant-s-Bargain/vp). When ours does not answer, or nobody has the room there, the public one is
 * asked. So a game goes on when ours is down, and finds a friend whose page is from before this.
 *
 * It puts a class with the same name in place of root.Peer, with the parts of PeerJS that the games use. A second try is told as
 * 'open' once more: whoever joins calls connect() there, as the first time. */
(function (root) {
  'use strict';
  var Real = root.Peer, WAIT = 6000;
  var PLACES = [{ host: 'arcade-meet.burpeesforall.workers.dev', port: 443, path: '/', secure: true }, {}];
  // Wrong with the server or the way to it, not with the room.
  var DOWN = ['network', 'server-error', 'socket-error', 'socket-closed', 'ssl-unavailable', 'invalid-key'];
  if (!Real || Real.places) return;

  function Peer(id, options) {
    if (id && typeof id === 'object') { options = id; id = ''; }
    this.id = id || ''; this.o = options || {}; this.on_ = {}; this.destroyed = false; this.met = false;
    this.places = this.o.host ? [{}] : Peer.places.slice(); // ?peer= in a test says which one
    this.next();
  }
  Peer.places = PLACES;
  Peer.prototype = {
    on: function (name, f) { (this.on_[name] = this.on_[name] || []).push(f); return this; },
    tell: function (name, x) { if (!this.destroyed || name === 'error') (this.on_[name] || []).slice().forEach(function (f) { f(x); }); },
    next: function () {
      var me = this, place = this.places.shift(), o = {}, opened = false, k;
      for (k in this.o) o[k] = this.o[k];
      for (k in place) o[k] = place[k];
      var peer = this.peer = this.id ? new Real(this.id, o) : new Real(o), late = setTimeout(function () { if (!opened) fail({ type: 'network' }); }, WAIT);
      function mine() { return me.peer === peer && !me.destroyed; }
      function fail(err) {
        if (!mine()) return;
        var again = me.places.length && !me.met && (err.type === 'peer-unavailable' || (!opened && DOWN.indexOf(err.type) >= 0));
        if (!again) { me.tell('error', err); return; }
        clearTimeout(late);
        me.next();
        try { peer.destroy(); } catch (e) { /* gone */ }
      }
      peer.on('open', function (id) { opened = true; clearTimeout(late); if (mine()) me.tell('open', id); });
      peer.on('connection', function (c) { me.met = true; if (mine()) me.tell('connection', c); });
      peer.on('disconnected', function () { if (mine() && (opened || !me.places.length)) me.tell('disconnected'); });
      peer.on('close', function () { clearTimeout(late); if (mine()) me.tell('close'); });
      peer.on('error', fail);
    },
    connect: function (id, options) {
      var me = this, c = this.peer.connect(id, options);
      if (c) c.on('open', function () { me.met = true; });
      return c;
    },
    reconnect: function () { this.peer.reconnect(); },
    destroy: function () { this.destroyed = true; this.peer.destroy(); }
  };
  root.Peer = Peer;
})(typeof self !== 'undefined' ? self : this);
