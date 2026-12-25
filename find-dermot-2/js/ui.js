/* Find Dermot: Hide & Seek Party: shared screen helpers, sounds and the start screen. */
(function (root) {
  'use strict';
  var R = root.PartyRules;
  var $ = function (id) { return document.getElementById(id); };
  var SECTIONS = ['home', 'h-lobby', 'h-side', 'h-end', 'p-join', 'p-msg', 'p-dress', 'p-place', 'p-hud', 'p-bottom', 'p-wanted', 's-bar', 's-end'];
  var COLORS = ['#ff4fa3', '#3b6fd6', '#2e9e57', '#f39c12', '#8e44ad', '#17a3a0', '#d63a2f', '#6d4c33'];

  function show(ids) {
    ids = [].concat(ids || []);
    SECTIONS.forEach(function (s) { $(s).classList.toggle('hidden', ids.indexOf(s) < 0); });
    document.body.dataset.at = ids[0] || '';
    if (root.UI.view) root.UI.view.resize();
  }
  var toastTimer;
  function toast(text, ms) {
    var t = $('toast'); t.textContent = text; t.classList.remove('hidden');
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.add('hidden'); }, ms || 1800);
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- tiny sounds ----------
  var audio = null;
  function ac() {
    if (audio === null) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = false; } }
    if (audio && audio.state === 'suspended') audio.resume();
    return audio || null;
  }
  function tone(freq, dur, type, vol, when) {
    var a = ac(); if (!a) return;
    var t0 = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol || 0.12, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var sound = {
    unlock: ac,
    shutter: function () {
      var a = ac(); if (!a) return;
      var len = Math.floor(a.sampleRate * 0.12), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      var s = a.createBufferSource(), g = a.createGain(); g.gain.value = 0.4;
      s.buffer = buf; s.connect(g); g.connect(a.destination); s.start();
      tone(880, 0.12, 'triangle', 0.08, 0.15); tone(1320, 0.2, 'triangle', 0.08, 0.25);
    },
    buzz: function () { tone(140, 0.18, 'square', 0.05); },
    tick: function () { tone(660, 0.06, 'triangle', 0.08); },
    join: function () { tone(520, 0.08, 'triangle', 0.08); tone(780, 0.12, 'triangle', 0.08, 0.08); },
    fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.09, i * 0.12); }); }
  };

  // ---------- start ----------
  function roomFromUrl() { var m = /[?&]room=([A-Za-z]{4})/.exec(location.search); return m ? R.cleanCode(m[1]) : ''; }

  function start() {
    root.portrait($('home-face'), R.CLASSIC);
    var view = new root.SceneView($('view'), { noInput: true, slow: true });
    root.UI.view = view;
    view.setScene(R.generateScene(R.PLACES[Math.floor(Math.random() * R.PLACES.length)].id, (Math.random() * 1e9) | 0, R.CLASSIC, null));
    view.dim = 0.3;
    $('btn-solo').onclick = function () { sound.unlock(); view.dim = 0; root.Solo.start(view); };
    $('btn-host').onclick = function () { sound.unlock(); view.dim = 0; root.Host.start(view); };
    $('btn-join').onclick = function () { sound.unlock(); view.dim = 0; root.Phone.start(view, ''); };
    var room = roomFromUrl();
    if (room) { view.dim = 0; root.Phone.start(view, room); return; }
    show('home');
  }

  root.UI = { $: $, show: show, toast: toast, el: el, esc: esc, sound: sound, COLORS: COLORS };
  document.addEventListener('DOMContentLoaded', start);
})(typeof self !== 'undefined' ? self : this);
