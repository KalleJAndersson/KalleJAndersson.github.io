/* Odd Duck Out Party: delade hjälpare för värdskärmen och mobilerna (ljud, rutor, toast). */
(function (root) {
  'use strict';
  var UP = root.UP;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function isText(e) { return /^[A-ZÅÄÖ0-9]+$/.test(e); }

  var toastTimer;
  function toast(text, ms) {
    var t = $('toast'); t.textContent = text; t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.add('hidden'); }, ms || 1800);
  }

  // ---------- små ljud, allt i Web Audio ----------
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
    g.gain.setValueAtTime(vol || 0.1, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var sound = {
    unlock: ac,
    tick: function () { tone(700, 0.05, 'triangle', 0.06); },
    join: function () { tone(520, 0.08, 'triangle', 0.08); tone(780, 0.12, 'triangle', 0.08, 0.08); },
    lock: function () { tone(440, 0.07, 'square', 0.04); tone(660, 0.1, 'triangle', 0.07, 0.06); },
    reveal: function () { [392, 523, 659].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.09, i * 0.1); }); },
    good: function () { tone(660, 0.1, 'triangle', 0.09); tone(990, 0.18, 'triangle', 0.09, 0.09); },
    bad: function () { tone(220, 0.25, 'sawtooth', 0.04); },
    fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.28, 'triangle', 0.09, i * 0.13); }); }
  };

  var LOGO = '<span class="w1">Odd</span> <span class="duck">' + (root.OddDuck ? root.OddDuck() : '🦆') + '</span><span class="w2">Duck</span> <span class="w3">Out</span>';

  // Ett kort med färgad form-bricka, stor emoji och namn.
  function tile(it, i, opts) {
    opts = opts || {};
    var t = UP.TILES[i];
    var tag = opts.button ? 'button' : 'div';
    return '<' + tag + ' class="tile' + (opts.cls ? ' ' + opts.cls : '') + '" style="--c:' + t.color + '"' +
      (opts.button ? ' data-slot="' + i + '" aria-label="' + esc(it.n) + '"' : '') + '>' +
      '<span class="shape" aria-hidden="true">' + t.shape + '</span>' +
      '<span class="e' + (isText(it.e) ? ' txt' : '') + '" aria-hidden="true">' + esc(it.e) + '</span>' +
      '<span class="n">' + esc(it.n) + '</span>' + (opts.inner || '') + '</' + tag + '>';
  }
  function avatar(p, cls) {
    return '<span class="av' + (cls ? ' ' + cls : '') + '" title="' + esc(p.name) + '">' + esc(p.avatar) + '</span>';
  }
  function modeBadge(id) {
    var m = UP.MODES[id];
    return '<span class="mode-badge m-' + id + '">' + m.icon + ' ' + esc(m.name) + '</span>';
  }

  root.PartyUI = { LOGO: LOGO, $: $, esc: esc, toast: toast, sound: sound, tile: tile, avatar: avatar, modeBadge: modeBadge };
})(typeof self !== 'undefined' ? self : this);
