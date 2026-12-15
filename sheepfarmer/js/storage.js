/*
 * Save storage. The browser build uses localStorage. A desktop (Steam) build
 * can define window.SheepStorage with file-based saving before this loads.
 */
(function (root) {
  'use strict';
  if (root.SheepStorage) return;

  var KEY = 'fleeceToFortune.save.v1';

  root.SheepStorage = {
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
