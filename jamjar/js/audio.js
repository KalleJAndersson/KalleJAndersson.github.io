/* Tiny synthesized sound effects (no audio files, so nothing to license or load). */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem('jj.muted') === '1'; } catch (e) { /* storage blocked */ }

  function ensure() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, freqEnd, dur, type, vol, delay) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, cutoff, delay, type) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0);
    var buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = type || 'lowpass'; f.frequency.value = cutoff || 2000;
    g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  }

  var SFX = {
    unlock: function () { var c = ensure(); if (c && c.state === 'suspended') c.resume(); },
    pick: function () { tone(520, 700, 0.06, 'sine', 0.15); },
    turn: function () { tone(660, 880, 0.07, 'triangle', 0.14); },
    plop: function (size) {
      var f = 260 - (size || 2) * 22;
      tone(f, f * 0.55, 0.16, 'sine', 0.35);
      noise(0.08, 0.12, 900);
    },
    nope: function () { tone(220, 160, 0.15, 'square', 0.08); },
    squish: function () { noise(0.25, 0.3, 700); tone(180, 90, 0.2, 'sine', 0.2); },
    spoon: function () { tone(500, 300, 0.12, 'triangle', 0.15); noise(0.06, 0.08, 3000, 0.02, 'highpass'); },
    basket: function () { for (var i = 0; i < 3; i++) noise(0.05, 0.12, 1800, i * 0.05); },
    tick: function () { tone(1200, 1100, 0.03, 'square', 0.05); },
    lid: function () { noise(0.18, 0.35, 500); tone(140, 90, 0.25, 'sine', 0.35, 0.02); tone(900, 850, 0.12, 'triangle', 0.08, 0.05); },
    star: function (i) { tone([660, 784, 988][i] || 988, ([660, 784, 988][i] || 988) * 1.01, 0.25, 'triangle', 0.22); },
    coin: function () { tone(988, 988, 0.06, 'square', 0.08); tone(1318, 1318, 0.12, 'square', 0.08, 0.06); },
    sad: function () { tone(392, 330, 0.25, 'triangle', 0.18); tone(330, 262, 0.35, 'triangle', 0.18, 0.22); },
    fanfare: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, f, 0.3, 'triangle', 0.2, i * 0.13); }); },
    setMuted: function (m) {
      muted = m;
      try { localStorage.setItem('jj.muted', m ? '1' : '0'); } catch (e) { /* ignore */ }
      if (master) master.gain.value = m ? 0 : 0.5;
    },
    isMuted: function () { return muted; }
  };
  root.SFX = SFX;
})(window);
