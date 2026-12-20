/*
 * Squeaky Peek Party: the host's prepared photos, kept on the host's own phone
 * (IndexedDB, never sent anywhere) so a party can be set up in advance.
 * Photos are already shrunk and EXIF-free JPEGs (see photo.js). They are cleared
 * when a game with them ends, or when the host deletes them.
 * Everything returns a Promise and quietly does nothing if storage is blocked.
 */
(function (root) {
  'use strict';
  var DB = 'peekparty', STORE = 'kv', KEY = 'prepared';

  function open() {
    return new Promise(function (resolve, reject) {
      if (!root.indexedDB) { reject(new Error('no indexedDB')); return; }
      var req = root.indexedDB.open(DB, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function run(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode), st = tx.objectStore(STORE), out = fn(st);
        tx.oncomplete = function () { db.close(); resolve(out && out.result); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }
  function clean(list) {
    return (list || []).filter(function (p) { return p && p.id && p.img; }).map(function (p) {
      return { id: p.id, img: p.img, q: p.q, qk: p.qk || '', a: p.a, wrong: (p.wrong || []).slice(0, 3) };
    });
  }

  root.PPStore = {
    load: function () { return run('readonly', function (st) { return st.get(KEY); }).then(clean).catch(function () { return []; }); },
    save: function (list) { return run('readwrite', function (st) { st.put(clean(list), KEY); }).catch(function () {}); },
    clear: function () { return run('readwrite', function (st) { st.delete(KEY); }).catch(function () {}); }
  };
})(typeof self !== 'undefined' ? self : this);
