/*
 * Save storage. The browser build uses localStorage. A desktop (Steam) build
 * can replace window.RiceStorage with file-based saving before ui.js loads.
 */
(function (root) {
  'use strict';
  if (root.RiceStorage) return;

  var KEY = 'peasantsBargain.save.v1';

  root.RiceStorage = {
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
