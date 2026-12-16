/*
 * Save storage. The browser build uses localStorage. A desktop (Steam) build
 * can replace window.SandStorage with file-based saving before ui.js loads.
 */
(function (root) {
  'use strict';
  if (root.SandStorage) return;

  var KEY = 'sandReckoner.save.v1';

  root.SandStorage = {
    load: function () {
      try { return root.localStorage.getItem(KEY); } catch (e) { return null; }
    },
    save: function (text) {
      try { root.localStorage.setItem(KEY, text); return true; } catch (e) { return false; }
    },
    clear: function () {
      try { root.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    }
  };
})(this);
