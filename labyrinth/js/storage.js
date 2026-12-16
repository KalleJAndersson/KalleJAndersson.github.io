/*
 * Save storage. The browser build uses localStorage. A desktop (Steam) build
 * can replace window.LabyrinthStorage with file-based saving before ui.js loads.
 */
(function (root) {
  'use strict';
  if (root.LabyrinthStorage) return;

  var KEY = 'daedalus.save.v1';

  root.LabyrinthStorage = {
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
