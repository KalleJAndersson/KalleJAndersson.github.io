/* Lamplight Point: every sound is made with Web Audio, so there are no sound files to ship. */
(function (root) {
  'use strict';
  var ctx = null, master = null, amb = null, muted = false, noiseBuf = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    var len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function noise() { var n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; return n; }
  function filt(type, f, q) { var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; }
  function gain(v) { var g = ctx.createGain(); g.gain.value = v; return g; }
  function chain() { for (var i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); return arguments[arguments.length - 1]; }

  /* ---------- the storm bed: rain, sea and wind ---------- */
  function startAmbience() {
    if (!ensure() || amb) return;
    var t = ctx.currentTime, rain = noise(), sea = noise(), wind = noise();
    amb = { out: gain(0) };
    amb.out.connect(master);
    amb.out.gain.setTargetAtTime(1, t, 1.5);
    // rain: bright hiss
    amb.rainG = gain(0.05);
    chain(rain, filt('highpass', 2500), filt('lowpass', 9000), amb.rainG, amb.out);
    // sea: deep rolling noise that swells with a slow wave
    amb.seaG = gain(0.18);
    chain(sea, filt('lowpass', 380), amb.seaG, amb.out);
    var lfo = ctx.createOscillator(), lfoG = gain(0.1);
    lfo.frequency.value = 0.11; chain(lfo, lfoG, amb.seaG.gain);
    // wind: a moving band of noise
    amb.windF = filt('bandpass', 500, 2.5); amb.windG = gain(0.05);
    chain(wind, amb.windF, amb.windG, amb.out);
    amb.nodes = [rain, sea, wind, lfo];
    amb.nodes.forEach(function (n) { n.start(t); });
  }

  function setStorm(wind, rain, gust) {
    if (!amb) return;
    var t = ctx.currentTime;
    amb.rainG.gain.setTargetAtTime(0.03 + rain * 0.07, t, 0.5);
    amb.windG.gain.setTargetAtTime(0.02 + wind * 0.07 * gust, t, 0.3);
    amb.windF.frequency.setTargetAtTime(300 + 500 * gust * (0.5 + wind), t, 0.4);
  }
  function stopAmbience() {
    if (!amb) return;
    var a = amb; amb = null;
    a.out.gain.setTargetAtTime(0, ctx.currentTime, 0.6);
    setTimeout(function () {
      a.nodes.forEach(function (n) { try { n.stop(); } catch (e) { /* stopped */ } });
      try { a.out.disconnect(); } catch (e) { /* gone */ }
    }, 3000);
  }

  /* ---------- one-shots ---------- */
  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function tone(type, f, t, a, peak, dec, dest) {
    var o = ctx.createOscillator(), g = gain(0); o.type = type; o.frequency.value = f;
    chain(o, g, dest || master); env(g, t, a, peak, dec); o.start(t); o.stop(t + a + dec + 0.05);
    return o;
  }
  function burst(t, type, f, q, a, peak, dec) {
    var n = noise(), fl = filt(type, f, q), g = gain(0);
    chain(n, fl, g, master); env(g, t, a, peak, dec); n.start(t); n.stop(t + a + dec + 0.05);
    return fl;
  }

  var sfx = {
    horn: function () {
      if (!ensure()) return;
      var t = ctx.currentTime, lp = filt('lowpass', 420, 3), g = gain(0);
      chain(lp, g, master);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.25);
      g.gain.setValueAtTime(0.35, t + 1.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      [82, 82.6, 123.4].forEach(function (f, i) {
        var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
        o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.3);
        var og = gain(i === 2 ? 0.35 : 0.6); chain(o, og, lp); o.start(t); o.stop(t + 2.5);
      });
    },
    bell: function () {    // a harbour bell for a ship safely home
      if (!ensure()) return;
      var t = ctx.currentTime;
      [880, 880 * 2.76, 880 * 5.4].forEach(function (f, i) { tone('sine', f, t, 0.005, [0.16, 0.06, 0.03][i], [1.8, 0.9, 0.4][i]); });
      [660, 660 * 2.76].forEach(function (f, i) { tone('sine', f, t + 0.28, 0.005, [0.12, 0.04][i], [1.6, 0.7][i]); });
    },
    coin: function () { if (!ensure()) return; var t = ctx.currentTime; tone('triangle', 1318, t, 0.004, 0.08, 0.15); tone('triangle', 1760, t + 0.07, 0.004, 0.08, 0.3); },
    crash: function () {
      if (!ensure()) return;
      var t = ctx.currentTime;
      burst(t, 'lowpass', 900, 0.7, 0.005, 0.5, 0.6);
      burst(t + 0.05, 'bandpass', 2200, 1.2, 0.01, 0.18, 0.35);
      var o = tone('sine', 70, t, 0.01, 0.5, 0.5); o.frequency.exponentialRampToValueAtTime(35, t + 0.5);
      // timbers creaking
      for (var i = 0; i < 4; i++) {
        var c = tone('sawtooth', 160 + Math.random() * 80, t + 0.15 + i * 0.12, 0.02, 0.04, 0.12);
        c.frequency.linearRampToValueAtTime(90 + Math.random() * 40, t + 0.3 + i * 0.12);
      }
    },
    thunder: function (delay) {
      if (!ensure()) return;
      var t = ctx.currentTime + (delay || 0.6);
      var f = burst(t, 'lowpass', 300, 0.8, 0.08, 0.55, 2.6);
      f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(90, t + 2.4);
      burst(t + 0.25, 'lowpass', 160, 0.8, 0.3, 0.35, 2.2);
    },
    rescue: function () {
      if (!ensure()) return;
      var t = ctx.currentTime;
      [523, 659, 784, 1046].forEach(function (f, i) { tone('triangle', f, t + i * 0.09, 0.01, 0.1, 0.5); });
    },
    lost: function () { if (!ensure()) return; var t = ctx.currentTime; tone('sine', 392, t, 0.01, 0.06, 0.25); tone('sine', 370, t + 0.2, 0.01, 0.06, 0.35); },
    sad: function () { if (!ensure()) return; var t = ctx.currentTime; [392, 349, 311].forEach(function (f, i) { tone('sine', f, t + i * 0.22, 0.02, 0.08, 0.6); }); },
    empty: function () { if (!ensure()) return; var t = ctx.currentTime; var o = tone('square', 220, t, 0.01, 0.05, 0.5); o.frequency.exponentialRampToValueAtTime(80, t + 0.5); },
    click: function () { if (!ensure()) return; tone('triangle', 700, ctx.currentTime, 0.002, 0.05, 0.06); },
    dawn: function () {    // a little music-box tune for the morning log
      if (!ensure()) return;
      var t = ctx.currentTime + 0.1, notes = [659, 784, 880, 784, 659, 587, 659, 523];
      notes.forEach(function (f, i) { tone('sine', f, t + i * 0.24, 0.004, 0.08, 0.9); tone('sine', f * 2, t + i * 0.24, 0.004, 0.02, 0.4); });
      tone('sine', 262, t, 0.02, 0.05, 2.5); tone('sine', 330, t + 0.96, 0.02, 0.05, 2.5);
    }
  };

  // ships in danger nearby: a soft ship's bell clang, rate-limited by the game
  sfx.warn = function () { if (!ensure()) return; var t = ctx.currentTime; tone('triangle', 988, t, 0.003, 0.05, 0.2); tone('triangle', 988, t + 0.16, 0.003, 0.04, 0.2); };

  function setMuted(m) {
    muted = m;
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05);
  }

  root.LPAudio = { unlock: ensure, startAmbience: startAmbience, stopAmbience: stopAmbience, setStorm: setStorm, sfx: sfx, setMuted: setMuted };
})(this);
