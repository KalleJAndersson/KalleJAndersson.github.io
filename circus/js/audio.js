/*
 * Bread & Circuses: all sound made with Web Audio (no sound files).
 * Trumpet call at the start, rumbling hooves during the race, a crowd roar at
 * the finish and coins for a winning slip.
 */
(function (root) {
  'use strict';

  var ac = null, master = null, on = true, noiseBuf = null, hoofGain = null, hoofSrc = null;

  function ensure() {
    if (ac) return ac;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  }

  function noise(dur, freq, q, gain, attack, release, when) {
    if (!ensure() || !on) return;
    var t = (when || ac.currentTime);
    var src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur + release);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + attack + dur + release + 0.05);
  }

  function tone(freq, dur, type, gain, when) {
    if (!ensure() || !on) return;
    var t = when || ac.currentTime;
    var o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
    var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  var api = {
    unlock: function () { if (ensure() && ac.state === 'suspended') ac.resume(); },
    setOn: function (v) { on = v; if (!v) api.hoovesStop(); },
    isOn: function () { return on; },

    // A Roman tuba call: three rising notes.
    trumpet: function () {
      if (!ensure() || !on) return;
      var t = ac.currentTime;
      [[233, 0.18], [311, 0.18], [392, 0.5]].forEach(function (n, i) {
        tone(n[0], n[1] + 0.1, 'sawtooth', 0.09, t + i * 0.2);
        tone(n[0] * 2, n[1], 'square', 0.02, t + i * 0.2);
      });
    },

    // Galloping: low noise, pulsed.
    hoovesStart: function () {
      if (!ensure() || !on || hoofSrc) return;
      var t = ac.currentTime;
      hoofSrc = ac.createBufferSource(); hoofSrc.buffer = noiseBuf; hoofSrc.loop = true;
      var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
      hoofGain = ac.createGain(); hoofGain.gain.value = 0;
      var lfo = ac.createOscillator(); lfo.frequency.value = 7.5;
      var lfoG = ac.createGain(); lfoG.gain.value = 0.16;
      lfo.connect(lfoG); lfoG.connect(hoofGain.gain);
      var bed = ac.createGain(); bed.gain.value = 0.0;
      bed.gain.linearRampToValueAtTime(0.18, t + 1);
      hoofSrc.connect(f); f.connect(hoofGain); hoofGain.connect(bed); bed.connect(master);
      hoofSrc.start(t); lfo.start(t);
      hoofSrc._lfo = lfo; hoofSrc._bed = bed;
      noise(1.2, 900, 0.6, 0.04, 0.6, 2.5);  // the crowd stirs
    },
    hoovesStop: function () {
      if (!hoofSrc) return;
      var t = ac.currentTime;
      hoofSrc._bed.gain.cancelScheduledValues(t);
      hoofSrc._bed.gain.setValueAtTime(hoofSrc._bed.gain.value, t);
      hoofSrc._bed.gain.linearRampToValueAtTime(0, t + 0.8);
      hoofSrc.stop(t + 0.9); hoofSrc._lfo.stop(t + 0.9);
      hoofSrc = null;
    },

    roar: function (big) {
      noise(big ? 1.4 : 0.6, 700, 0.5, big ? 0.22 : 0.08, 0.25, big ? 2.2 : 1.2);
      noise(big ? 1.2 : 0.5, 1500, 0.7, big ? 0.1 : 0.04, 0.3, 1.8);
    },
    groan: function () { noise(0.5, 380, 0.8, 0.07, 0.2, 1.2); },

    coins: function (n) {
      if (!ensure() || !on) return;
      var t = ac.currentTime;
      for (var i = 0; i < Math.min(8, n || 4); i++) {
        tone(2400 + Math.random() * 900, 0.12, 'triangle', 0.06, t + i * 0.07 + Math.random() * 0.03);
        tone(3600 + Math.random() * 600, 0.08, 'sine', 0.03, t + i * 0.07 + 0.01);
      }
    },
    click: function () { tone(660, 0.06, 'triangle', 0.05); },
    buy: function () { tone(523, 0.12, 'triangle', 0.08); tone(784, 0.18, 'triangle', 0.06, ac && ac.currentTime + 0.08); }
  };

  root.Sfx = api;
})(this);
