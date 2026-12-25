/* Udda Ut: startmenyn. Välj party på storskärmen, gå med med mobilen,
 * eller spela på en enhet. Länken ?room=ABCD (QR-koden) går direkt till "Gå med". */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var room = /[?&]room=([A-Za-z]{4})/.exec(location.search);

  function hideHome() { $('home').classList.add('hidden'); }

  if (room) { window.Phone.start(window.UP.cleanCode(room[1])); return; }
  if (location.hash === '#en-enhet') { window.UddaSolo.start(); return; }

  $('home').classList.remove('hidden');
  $('go-alone').onclick = function () { window.PartyUI.sound.unlock(); hideHome(); window.Alone.start(); };
  $('go-host').onclick = function () { window.PartyUI.sound.unlock(); hideHome(); window.Host.start(); };
  $('go-join').onclick = function () { window.PartyUI.sound.unlock(); hideHome(); window.Phone.start(''); };
  $('go-solo').onclick = function () { hideHome(); window.UddaSolo.start(); };
})();
