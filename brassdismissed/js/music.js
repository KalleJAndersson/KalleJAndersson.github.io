/* Brass Dismissed: the music, made up by the browser as it goes. One part per instrument: Music.tick() only plays the parts whose
 * players are still on the stairs, so the tune gets thinner with every pillow. Written a moment ahead on the sound clock, from the
 * same beat the game counts, so what is heard and what is judged can never drift apart. All tunes are our own. */
(function (root) {
  'use strict';
  var ac = null, out = null, noise = null, next = null, seen = null, AHEAD = 0.16;
  var _ = null;      // a rest; '-' lets the note before it ring on
  var TUNES = [
    { key: 58, chords: [0, 3, 4, 0], tune: [4, 4, 5, 4, 7, '-', 4, '-', 5, 5, 7, 5, 9, '-', 7, '-', 8, '-', 6, 8, 4, '-', 6, '-', 7, '-', 4, 2, 0, '-', _, _] },
    { key: 60, chords: [0, 4, 5, 3], tune: [2, _, 2, 3, 4, '-', 2, '-', 1, _, 1, 2, 4, '-', 1, '-', 0, 2, 4, 7, 5, '-', 4, '-', 3, 4, 5, 7, 4, '-', _, _] },
    { key: 63, chords: [0, 3, 0, 4], tune: [7, 4, 2, 4, 7, '-', 9, '-', 10, 9, 7, 5, 3, '-', 5, '-', 4, 2, 4, 7, 9, 7, 4, 2, 1, 4, 6, 4, 1, '-', _, _] },
    { key: 57, chords: [5, 3, 0, 4], tune: [5, '-', 7, 5, 4, 5, 2, '-', 3, '-', 5, 3, 2, 3, 0, '-', 2, 4, 7, '-', 4, 2, 4, '-', 6, '-', 4, 6, 8, '-', _, _] }
  ];
  var SCALE = [0, 2, 4, 5, 7, 9, 11], SNARE = [1, 0, 0.35, 0.35, 0.9, 0, 0.35, 0, 1, 0, 0.35, 0.35, 0.9, 0.3, 0.5, 0.3];
  function hz(key, deg, oct) { var o = Math.floor(deg / 7), d = deg - o * 7; return 440 * Math.pow(2, (key + SCALE[d] + 12 * (o + (oct || 0)) - 69) / 12); }

  function wake() {
    if (muted()) return;
    try {
      if (!ac) {
        ac = new (root.AudioContext || root.webkitAudioContext)();
        var comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.connect(ac.destination); out = ac.createGain(); out.gain.value = 0.8; out.connect(comp);
        var d = ac.createDelay(0.5), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain(); d.delayTime.value = 0.09; fb.gain.value = 0.36; lp.frequency.value = 2200; wet.gain.value = 0.22; out.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(comp);      // the hall
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); for (var q = noise.getChannelData(0), i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { /* no sound here */ }
  }
  function muted() { try { return root.localStorage.getItem('play.mute') === '1'; } catch (e) { return false; } }
  function tone(type, f, t, long, v, o) {
    o = o || {}; var s = ac.createOscillator(), g = ac.createGain(), last = s; s.type = type; s.frequency.setValueAtTime(o.from || f, t); if (o.from) s.frequency.exponentialRampToValueAtTime(f, t + (o.glide || 0.12));
    if (o.cut) { var b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(o.cut * 0.45, t); b.frequency.linearRampToValueAtTime(o.cut, t + 0.05); b.Q.value = o.q || 1.2; s.connect(b); last = b; }
    if (o.vib) { var l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * o.vib, t + Math.min(0.25, long * 0.6)); l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + long + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.soft || 0.014)); g.gain.setTargetAtTime(v * (o.hold === undefined ? 0.7 : o.hold), t + 0.03, 0.08); g.gain.setTargetAtTime(0.0001, t + long * 0.86, 0.03); last.connect(g); g.connect(out); s.start(t); s.stop(t + long + 0.16);
  }
  function hiss(t, long, v, type, f, q) { var s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0006, t + long); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.6, long + 0.02); }

  // One sixteenth of the song: n counted from the start of the round.
  function note(n, t, six, on, tune, quiet) {
    var bar = Math.floor(n / 16), in16 = ((n % 16) + 16) % 16, e = (((n >> 1) % 32) + 32) % 32, ch = tune.chords[((bar % 4) + 4) % 4], key = tune.key, x, k;
    if (in16 % 4 === 0) { hiss(t, 0.03, in16 ? 0.05 : 0.08, 'bandpass', in16 ? 1900 : 2600, 9); }      // the clock on the wall: there is always a beat to hear
    if (quiet) { if (n % 2 === 0) { x = [0, 2, 4, 7, 4, 2, 4, 2][(n >> 1) % 8 & 7]; tone('sine', hz(key, ch % 4 + x, 1), t, six * 5, 0.07, { hold: 0.2 }); tone('sine', hz(key, ch % 4 + x, 2), t, six * 2, 0.018, { hold: 0.1 }); } return; }
    if (on.trumpet && n % 2 === 0) { x = tune.tune[e]; if (typeof x === 'number') { k = tune.tune[(e + 1) % 32] === '-' ? 3.7 : 1.7; tone('sawtooth', hz(key, x), t, six * k, 0.085 * on.trumpet, { cut: 2600, vib: k > 2 ? 0.006 : 0 }); tone('square', hz(key, x), t, six * k, 0.026 * on.trumpet, { cut: 1800 }); } }
    if (on.drum) { if (SNARE[in16]) hiss(t, SNARE[in16] > 0.6 ? 0.11 : 0.06, 0.17 * SNARE[in16] * on.drum, 'highpass', 1500); if (in16 % 8 === 0) tone('sine', 52, t, 0.2, 0.42 * on.drum, { from: 130, glide: 0.07, hold: 0.4 }); }
    if (on.tuba && in16 % 8 === 0) { x = hz(key, ch + (in16 ? 4 : 0), -2); tone('triangle', x, t, six * 3.4, 0.34 * on.tuba, { soft: 0.025 }); tone('sawtooth', x, t, six * 3, 0.075 * on.tuba, { cut: 420, soft: 0.03 }); }
    if (on.trombone && in16 % 8 === 4) [0, 2, 4].forEach(function (c) { var f = hz(key, ch + c, -1); tone('sawtooth', f, t, six * 2.4, 0.05 * on.trombone, { cut: 1100, from: in16 === 12 ? f * 0.79 : 0, glide: 0.13 }); });
    if (on.cymbal) { if (in16 === 12) { hiss(t, 0.55, 0.2 * on.cymbal, 'highpass', 5200); hiss(t, 0.25, 0.08 * on.cymbal, 'bandpass', 3400, 2); } else if (in16 % 4 === 2) hiss(t, 0.035, 0.05 * on.cymbal, 'highpass', 8000); }
    if (on.flute) { x = [0, 2, 4, 7, 9, 7, 4, 2][in16 % 8]; if (bar % 4 === 3 && in16 > 7) x = in16 % 2 ? 8 : 7; tone('sine', hz(key, ch % 7 + x, 1), t, six * 0.95, 0.06 * on.flute, { vib: 0.004, soft: 0.02 }); }
  }
  // Every frame: writes what is to be heard within the next moment.
  function tick(g) {
    if (!ac || ac.state !== 'running' || muted() || g.over) { next = null; return; }
    if (seen !== g) { seen = g; next = null; }
    var spb = 60 / g.bpm, now = g.pos * 4, end = now + AHEAD / spb * 4, late = Math.min(0.12, ac.outputLatency || 0), on = {}, tune = TUNES[(Math.max(1, g.wave) - 1) % TUNES.length], i;
    if (next === null || next < now - 1) next = Math.ceil(now);
    if (next >= end) return;
    for (i = 0; i < g.band.length; i++) on[g.band[i].kind] = Math.min(1.15, (on[g.band[i].kind] || 0.62) + 0.12);
    for (; next < end; next++) note(next, Math.max(ac.currentTime + 0.002, ac.currentTime + (next - now) / 4 * spb - late), spb / 4, on, tune, !g.band.length && !g.rows.length && g.wave > 0);
  }
  ['pointerup', 'pointerdown', 'keydown'].forEach(function (t) { root.addEventListener(t, wake, { passive: true }); });
  root.document.addEventListener('visibilitychange', function () { if (ac) { if (root.document.hidden) ac.suspend(); else if (!muted()) ac.resume(); } });
  root.Music = { tick: tick, wake: wake, TUNES: TUNES };
})(window);
