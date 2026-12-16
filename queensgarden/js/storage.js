/*
 * Save storage. The browser build uses localStorage. A desktop or app build
 * can replace window.QueensStorage before ui.js loads.
 */
(function (root) {
  'use strict';
  if (root.QueensStorage) return;

  var KEY = 'queensGarden.save.v1';

  root.QueensStorage = {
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
