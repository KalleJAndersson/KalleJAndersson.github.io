/*
 * Save storage. The browser build uses localStorage. A desktop (Steam) build
 * can replace window.SnailStorage with file-based saving before ui.js loads.
 */
(function (root) {
  'use strict';
  if (root.SnailStorage) return;

  var KEY = 'snailDerby.save.v1';

  root.SnailStorage = {
    load: function (key) {
      try { return root.localStorage.getItem(key || KEY); } catch (e) { return null; }
    },
    save: function (text, key) {
      try { root.localStorage.setItem(key || KEY, text); return true; } catch (e) { return false; }
    },
    clear: function () {
      try { root.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    }
  };
})(this);
