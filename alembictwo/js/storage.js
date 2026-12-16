/*
 * Save storage. The browser build uses localStorage. A desktop (Steam) build
 * can define window.AlchemyStorage with file-based saving before this loads.
 */
(function (root) {
  'use strict';
  if (root.AlchemyStorage) return;

  var KEY = 'alembicWorks2.save.v1';

  root.AlchemyStorage = {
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
