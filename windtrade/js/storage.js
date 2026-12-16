/*
 * Save storage. The browser build uses localStorage. A desktop build can
 * replace window.WindStorage with file-based saving before ui.js loads.
 */
(function (root) {
  'use strict';
  if (root.WindStorage) return;

  var KEY = 'windTrade.save.v1';

  root.WindStorage = {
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
