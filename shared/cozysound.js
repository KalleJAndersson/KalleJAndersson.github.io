/* 🔥 Quiet sounds for a cozy room (cabin.html): a fire, rain, purring, waves, a music box and a summer night.
 * Made by the browser itself, so there are no sound files. CozySound.play('fire'), CozySound.play('none') or .stop().
 * A phone only lets a page make sound after a tap, so play() belongs in a tap. shared/settings.js turns it all off when
 * the player has the sound off, and it is quiet while the page is hidden. */
(function (root) {
  'use strict';
  var A = null, now = null, noise = null;

  function start() {
    var C = root.AudioContext || root.webkitAudioContext;
    if (!A && C) {
      A = new C();
      noise = A.createBuffer(1, A.sampleRate * 4, A.sampleRate);
      for (var d = noise.getChannelData(0), i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (A && A.state !== 'running') A.resume();
    return A;
  }
  // One sound that is playing: everything in it goes through `out`, and it fades when it stops.
  function Scene() {
    var s = this;
    s.out = A.createGain(); s.out.gain.value = 0; s.out.connect(A.destination); s.out.gain.setTargetAtTime(1, A.currentTime, .6);
    s.nodes = []; s.timers = [];
  }
  Scene.prototype = {
    gain: function (v, to) { var g = A.createGain(); g.gain.value = v; g.connect(to || this.out); return g; },
    hiss: function (type, hz, v, q) {
      var n = A.createBufferSource(), f = A.createBiquadFilter(), g = this.gain(v);
      n.buffer = noise; n.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q || .7; n.connect(f); f.connect(g); n.start(0, Math.random() * 3); this.nodes.push(n);
      return { gain: g.gain, hz: f.frequency };
    },
    // A slow wave that moves something up and down.
    sway: function (param, hz, much) { var o = A.createOscillator(), g = A.createGain(); o.frequency.value = hz; g.gain.value = much; o.connect(g); g.connect(param); o.start(); this.nodes.push(o); },
    tone: function (hz, at, long, v, type) {
      var o = A.createOscillator(), g = this.gain(0); o.type = type || 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + long);
      o.connect(g); o.start(at); o.stop(at + long + .05); o.onended = function () { g.disconnect(); };
    },
    // A short bit of noise: a crackle or a drop.
    tick: function (hz, long, v) {
      var n = A.createBufferSource(), f = A.createBiquadFilter(), g = this.gain(0), t = A.currentTime + .02;
      n.buffer = noise; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 2; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + long);
      n.connect(f); f.connect(g); n.start(t, Math.random() * 3, long + .05); n.onended = function () { g.disconnect(); };
    },
    // Again and again, f says how many seconds until the next time.
    again: function (f) { var s = this, i = s.timers.push(0) - 1; (function next() { var wait = f(); s.timers[i] = setTimeout(next, wait * 1000); })(); },
    end: function () {
      var s = this; s.timers.forEach(clearTimeout); s.out.gain.cancelScheduledValues(A.currentTime); s.out.gain.setTargetAtTime(0, A.currentTime, .15);
      setTimeout(function () { s.nodes.forEach(function (n) { n.stop(); }); s.out.disconnect(); }, 900);
    }
  };
  var SOUNDS = {
    fire: function (s) { var h = s.hiss('lowpass', 240, .32); s.sway(h.gain, .23, .08); s.hiss('bandpass', 900, .02); s.again(function () { s.tick(900 + Math.random() * 3200, .02 + Math.random() * .05, .12 + Math.random() * .4); return Math.random() < .3 ? .05 : .15 + Math.random() * .9; }); },
    rain: function (s) { s.hiss('highpass', 1800, .035); var h = s.hiss('bandpass', 700, .06, .4); s.sway(h.gain, .11, .02); s.again(function () { s.tick(1400 + Math.random() * 1800, .03, .05 + Math.random() * .14); return .06 + Math.random() * .3; }); },
    purr: function (s) { var h = s.hiss('lowpass', 190, .5); s.sway(h.gain, 24, .42); s.sway(s.out.gain, .36, .3); s.sway(h.hz, .36, 50); },
    waves: function (s) { var a = s.hiss('lowpass', 520, .17), b = s.hiss('highpass', 2200, .016); s.sway(a.gain, .09, .11); s.sway(a.hz, .09, 260); s.sway(b.gain, .09, .014); },
    box: function (s) {
      // A little tune that makes itself up: steps up and down a scale, and rests now and then.
      var scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51], at = 3, n = 0;
      s.again(function () {
        var t = A.currentTime + .05; n++;
        if (n % 8 && Math.random() < .84) { at = Math.max(0, Math.min(7, at + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); s.tone(scale[at], t, 1.8, .07); s.tone(scale[at] * 3, t, .5, .012); }
        if (n % 4 === 1) s.tone(scale[[0, 3, 4, 2][Math.floor(n / 4) % 4]] / 2, t, 2.6, .06);
        return n % 8 ? .42 : .84;
      });
    },
    night: function (s) { s.hiss('lowpass', 420, .035); s.again(function () { for (var i = 0, t = A.currentTime + .05, hz = 4100 + Math.random() * 500, v = .006 + Math.random() * .012; i < 4; i++) s.tone(hz, t + i * .06, .05, v); return .35 + Math.random() * 1.1; }); s.again(function () { if (Math.random() < .4) { var t = A.currentTime + .1; s.tone(392, t, .5, .02); s.tone(330, t + .5, .9, .02); } return 9; }); }
  };

  function stop() { if (now) now.scene.end(); now = null; }
  function play(id) {
    if (now && now.id === id) { start(); return; }
    stop();
    if (!Object.prototype.hasOwnProperty.call(SOUNDS, id) || !start()) return;
    now = { id: id, scene: new Scene() };
    SOUNDS[id](now.scene);
  }
  var api = { IDS: Object.keys(SOUNDS), play: play, stop: stop, playing: function () { return now ? now.id : ''; } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.CozySound = api;
  root.document.addEventListener('visibilitychange', function () { if (A && now) { if (root.document.hidden) A.suspend(); else A.resume(); } });
})(typeof self !== 'undefined' ? self : this);
