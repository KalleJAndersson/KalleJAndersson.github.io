/* After Hours: the arcade's night music, made by the browser. It follows the speed of the night beat for beat.
 *   Music.play(part, bpm)   'card' between the games, 'play', 'boss'; starts the part from its first beat
 *   Music.stop()            */
(function (root) {
  'use strict';
  var ac = null, out = null, noise = null, part = null, bpm = 120, start = 0, next = 0, timer = 0, key = 0;
  var PARTS = {      // eight or sixteen steps, two for each beat; -1 is a rest
    card: { bass: [0, -1, 0, -1, 3, -1, 5, -1], lead: [12, 15, 19, 24, 22, 19, 15, 19], kick: [1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 1, 0, 0, 0, 1, 1], hat: 1 },
    play: { bass: [0, 0, 12, 0, 3, 3, 15, 3, 5, 5, 17, 5, 7, 7, 10, 7], lead: [-1, 24, -1, 22, -1, 19, 22, -1, -1, 24, -1, 27, -1, 29, 27, 24], kick: [1, 0, 0, 1], snare: [0, 0, 1, 0], hat: 1 },
    boss: { bass: [0, 0, 1, 0, 0, 0, 6, 5, 0, 0, 1, 0, 8, 7, 6, 5], lead: [12, -1, 13, -1, 12, -1, 18, -1, 12, -1, 13, -1, 20, 19, 18, 17], kick: [1, 0, 1, 0], snare: [0, 0, 1, 0], hat: 1 }
  };
  function off() { try { return root.localStorage.getItem('play.mute') === '1'; } catch (e) { return false; } }
  function wake() {
    if (off()) return;
    try {
      if (!ac) { ac = new (root.AudioContext || root.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); var b = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b; }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  }
  ['pointerup', 'keydown'].forEach(function (t) { root.addEventListener(t, wake, { passive: true }); });
  function tone(type, note, t, len, vol) { var o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = 55 * Math.pow(2, (note + key) / 12); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02); }
  function hit(t, len, vol, high) { var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = high; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len + 0.02); }
  function kick(t) { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.16); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.18); }
  function step(i, t, len) {
    var p = PARTS[part], b = p.bass[i % p.bass.length], l = p.lead[i % p.lead.length];
    if (b >= 0) tone('triangle', b + 12, t, len * 1.1, 0.32); if (l >= 0) tone('square', l + 24, t, len * 0.8, 0.045);
    if (p.kick[i % p.kick.length]) kick(t); if (p.snare[i % p.snare.length]) hit(t, 0.11, 0.16, 1400); if (p.hat) hit(t, 0.035, i % 2 ? 0.07 : 0.035, 7000);
  }
  // Notes are booked a little ahead, so that a slow frame never makes the music stumble.
  function book() {
    if (!part || !ac || ac.state !== 'running' || off()) return; var len = 30 / bpm, now = ac.currentTime, gone = (root.performance.now() - start) / 1000;
    if (next * len < gone - 0.05) next = Math.ceil(gone / len);
    while (next * len < gone + 0.16) { step(next, now + Math.max(0, next * len - gone), len); next++; }
  }
  function play(name, speed, tune) { part = name; bpm = speed; key = tune === undefined ? key : tune; start = root.performance.now(); next = 0; if (!timer) timer = root.setInterval(book, 50); book(); }
  function stop() { part = null; root.clearInterval(timer); timer = 0; }
  root.Music = { play: play, stop: stop, wake: wake };
})(window);
