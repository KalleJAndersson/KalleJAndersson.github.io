/* 🏆 Which cup, record, badge, title and creature portrait hangs where in the player's cabin (cabin.html).
 *
 * Kalle, 28 Dec 2026: "You should be able to decide on your own where each badge or trophy should be", and what hangs on one
 * floor should not be there to choose on the other. So each one has one place, on one floor, or is taken down.
 * Until the player chooses, the cabin hangs them up itself, and a new one always goes to the first free place.
 *
 * Portraits hang upstairs until the player chooses otherwise: downstairs there are none that nobody put there.
 *
 * In "mb.room": hung = { cups: [[downstairs], [upstairs]], records, badges, titles, pets: what is in each place, '' for an empty one; a kind the
 * player has not touched is missing. off: [id, ...] what was taken down }. Ids: a cup's week (or m.<month> and l.<month>.<number> for the monthly
 * list and the leagues), a record's folder, <folder or vb>.<badge>, t.<category>, p.<the creature's week>. shared/room.js needs this file first. No DOM here. */
(function (root) {
  'use strict';
  var KINDS = ['cups', 'records', 'badges', 'titles', 'pets'], OWN = { titles: 't.', pets: 'p.' }, ID = /^[A-Za-z0-9_-]{1,60}(\.[A-Za-z0-9_-]{1,60}){0,2}$/, MOST = 1290;

  function list(l) { l = (Array.isArray(l) ? l : []).slice(0, MOST).map(function (id) { return typeof id === 'string' && ID.test(id) ? id : ''; }); while (l.length && !l[l.length - 1]) l.pop(); return l; }
  function clean(h) {
    h = h && typeof h === 'object' ? h : {};
    var out = { off: list(h.off).filter(Boolean) };
    KINDS.forEach(function (k) {
      if (!Array.isArray(h[k])) return;
      var used = {}, once = function (id) { if (!id || used['.' + id]) return ''; used['.' + id] = 1; return id; };
      out[k] = [list(list(h[k][0]).map(once)), list(list(h[k][1]).map(once))];
    });
    return out;
  }

  function titleId(category) { return OWN.titles + String(category).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function petId(week) { return OWN.pets + week; }

  // Where everything is now: { down: [id or '', ...] as long as there are places, up: [...] }. all: the ids of what was won, in the
  // order they are hung up. room_: places downstairs; for portraits there are as many
  // as the player has used. open: is there a way upstairs? Without it all that fits is downstairs.
  function arrange(kind, all, hung, room_, open) {
    var down = [], up = [], used = {}, saved = hung[kind] || [[], []], i;
    var take = function (id) { if (!id || used['.' + id] || all.indexOf(id) < 0 || hung.off.indexOf(id) >= 0) return ''; used['.' + id] = 1; return id; };
    if (kind === 'pets') room_ = saved[0].length;
    for (i = 0; i < room_; i++) down.push(take(saved[0][i]));
    if (open) up = saved[1].map(take);
    all.forEach(function (id) {
      if (!take(id)) return;
      var at = kind === 'pets' ? -1 : down.indexOf('');
      if (at >= 0) { down[at] = id; return; }
      if (!open) return;
      at = up.indexOf(''); if (at >= 0) up[at] = id; else up.push(id);
    });
    while (up.length && !up[up.length - 1]) up.pop();
    return { down: down, up: up };
  }
  // Hangs `id` ('' for nothing) in place `at` on `floor` ('down' or 'up'). What hung there is taken down, unless the two change places.
  // now: from arrange. Gives the new `hung`.
  function put(hung, kind, now, floor, at, id, open) {
    var out = clean(hung), two = { down: now.down.slice(), up: open ? now.up.slice() : (hung[kind] || [[], []])[1].filter(function (x) { return now.down.indexOf(x) < 0; }) }, on = two[floor], was = on[at] || '', from = id ? on.indexOf(id) : -1;
    while (on.length <= at) on.push('');
    if (from >= 0) on[from] = was; else if (was) out.off.push(was);
    on[at] = id;
    out.off = out.off.filter(function (x) { return x !== id; });
    out[kind] = [two.down, two.up];
    return clean(out);
  }
  // Back to how the cabin does it. all: the ids of this kind.
  function reset(hung, kind, all) { var out = clean(hung); delete out[kind]; out.off = out.off.filter(function (id) { return all.indexOf(id) < 0; }); return out; }

  // ---------- for a link ----------
  // badges: { folder: [badge, ...] } as shared/shelflink.js has them. Both ends know what was won, so a badge is its number in this list.
  function badgeIds(badges) { var out = []; Object.keys(badges || {}).forEach(function (f) { badges[f].forEach(function (b) { out.push(f + '.' + b); }); }); return out.sort(); }
  function coder(kind, won) {
    if (OWN[kind]) return [function (l) { return list(l.map(function (id) { return id.indexOf(OWN[kind]) ? '' : id.slice(2); })).join('.'); }, function (t) { return t.split('.').map(function (id) { return id && OWN[kind] + id; }); }];
    if (kind !== 'badges') return [function (l) { return list(l.map(function (id) { return id.indexOf('.') < 0 ? id : ''; })).join('.'); }, function (t) { return t.split('.'); }];
    return [function (l) { return list(l.map(function (id) { return won.indexOf(id) < 0 ? '' : id; })).map(function (id) { return id ? ('0' + won.indexOf(id).toString(36)).slice(-2) : '__'; }).join(''); },
      function (t) { return (t.match(/../g) || []).map(function (c) { return won[parseInt(c, 36)] || ''; }); }];
  }
  function pack(hung, badges) {
    var won = badgeIds(badges), s = '', off = KINDS.map(function (k) { return coder(k, won)[0](hung.off.filter(function (id) { return OWN[k] ? !id.indexOf(OWN[k]) : k === 'badges' ? won.indexOf(id) >= 0 : k === 'cups' ? /^\d{4}-\d\d-\d\d$/.test(id) : !/[.]|^\d{4}-\d\d-\d\d$/.test(id); })); });
    KINDS.forEach(function (k) { if (hung[k]) s += '&h' + k[0] + '=' + hung[k].map(coder(k, won)[0]).join('~'); });
    return s + (off.join('') ? '&ho=' + off.join('~') : '');
  }
  function unpack(text, badges) {
    var won = badgeIds(badges), q = {}, out = { off: [] };
    String(text || '').replace(/^.*#/, '').split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) q['.' + x.slice(0, i)] = x.slice(i + 1).split('~'); });
    KINDS.forEach(function (k, i) {
      var read = coder(k, won)[1], h = q['.h' + k[0]];
      if (h) out[k] = [read(h[0] || ''), read(h[1] || '')];
      if (q['.ho'] && q['.ho'][i]) out.off = out.off.concat(read(q['.ho'][i]));
    });
    return clean(out);
  }

  var api = { KINDS: KINDS, clean: clean, titleId: titleId, petId: petId, arrange: arrange, put: put, reset: reset, badgeIds: badgeIds, pack: pack, unpack: unpack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TrophyWall = api;
})(typeof self !== 'undefined' ? self : this);
