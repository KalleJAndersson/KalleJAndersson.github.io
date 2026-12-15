/* Before the Tide: every sound is made here with Web Audio, no sound files.
 * Surf follows the real waves in the game, seagulls are synthesized calls,
 * music is a slow pentatonic pluck through a soft reverb. */
(function (root) {
  'use strict';

  var ctx = null, master, sfx, amb, music, verb, verbIn;
  var whiteBuf, brownBuf;
  var surf = null;
  var soundOn = true, musicOn = true;
  var musicNext = 0, chordIdx = 0, noteCount = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3;
    master = ctx.createGain(); master.gain.value = soundOn ? 0.9 : 0;
    master.connect(comp); comp.connect(ctx.destination);

    verb = ctx.createConvolver(); verb.buffer = impulse(2.8, 2.6);
    verbIn = ctx.createGain(); verbIn.gain.value = 1;
    var verbOut = ctx.createGain(); verbOut.gain.value = 0.45;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(master);

    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master);
    var sfxSend = ctx.createGain(); sfxSend.gain.value = 0.18; sfx.connect(sfxSend); sfxSend.connect(verbIn);
    amb = ctx.createGain(); amb.gain.value = 0.9; amb.connect(master);
    music = ctx.createGain(); music.gain.value = musicOn ? 0.55 : 0; music.connect(master);
    var musicSend = ctx.createGain(); musicSend.gain.value = 0.9; music.connect(musicSend); musicSend.connect(verbIn);

    whiteBuf = noise(4, false); brownBuf = noise(4, true);
    startSurf();
    musicNext = ctx.currentTime + 1.5;
  }

  function impulse(sec, decay) {
    var len = Math.floor(sec * ctx.sampleRate), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function noise(sec, brown) {
    var len = Math.floor(sec * ctx.sampleRate), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  function loop(buf, rate) {
    var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    s.loopStart = 0; s.playbackRate.value = rate || 1;
    s.start(0, Math.random() * buf.duration);
    return s;
  }

  function chain(nodes) { for (var i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }

  /* Three layers: a low rumble, the hiss of the breaking wave, and the soft wash on the sand. */
  function startSurf() {
    surf = {};
    surf.rumbleGain = ctx.createGain(); surf.rumbleGain.gain.value = 0.15;
    var rlp = ctx.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 420;
    chain([loop(brownBuf, 0.8), rlp, surf.rumbleGain, amb]);

    surf.hissGain = ctx.createGain(); surf.hissGain.gain.value = 0.02;
    surf.hissFilter = ctx.createBiquadFilter(); surf.hissFilter.type = 'bandpass'; surf.hissFilter.frequency.value = 1100; surf.hissFilter.Q.value = 0.6;
    var hp = ctx.createStereoPanner(); hp.pan.value = -0.25;
    chain([loop(whiteBuf), surf.hissFilter, surf.hissGain, hp, amb]);

    surf.washGain = ctx.createGain(); surf.washGain.gain.value = 0.0;
    var wf = ctx.createBiquadFilter(); wf.type = 'highpass'; wf.frequency.value = 2600;
    var wp = ctx.createStereoPanner(); wp.pan.value = 0.3;
    chain([loop(whiteBuf, 0.9), wf, surf.washGain, wp, amb]);

    // a far-off breeze that drifts in and out
    surf.windGain = ctx.createGain(); surf.windGain.gain.value = 0.025;
    var wbp = ctx.createBiquadFilter(); wbp.type = 'bandpass'; wbp.frequency.value = 520; wbp.Q.value = 0.7;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    var lfoG = ctx.createGain(); lfoG.gain.value = 0.018; lfo.connect(lfoG); lfoG.connect(surf.windGain.gain); lfo.start();
    chain([loop(whiteBuf, 0.5), wbp, surf.windGain, amb]);
  }

  /* pulse 0..1 = how far up the current wave is, rising = the wave is running in,
   * near 0..1 = how close the waterline is to the middle of the screen (louder when close) */
  function setSurf(pulse, rising, near) {
    if (!ctx || !surf) return;
    var t = ctx.currentTime, vol = 0.6 + 0.4 * near;
    surf.rumbleGain.gain.setTargetAtTime((0.1 + 0.16 * pulse) * vol, t, 0.4);
    surf.hissGain.gain.setTargetAtTime((rising ? 0.04 + 0.2 * pulse : 0.02 + 0.07 * pulse) * vol, t, rising ? 0.2 : 0.7);
    surf.hissFilter.frequency.setTargetAtTime(700 + 1500 * pulse, t, 0.3);
    surf.washGain.gain.setTargetAtTime((rising ? 0.01 : 0.03 + 0.05 * pulse) * vol, t, 0.5);
  }

  /* ---------- seagulls ---------- */

  function gull(pan, far) {
    if (!ctx || !soundOn) return;
    var t0 = ctx.currentTime + 0.05, calls = 2 + Math.floor(Math.random() * 3);
    far = far == null ? 0.3 + Math.random() * 0.6 : far;
    var out = ctx.createGain(); out.gain.value = 0.16 * (1 - far * 0.6);
    var p = ctx.createStereoPanner(); p.pan.value = pan == null ? Math.random() * 1.6 - 0.8 : pan;
    var dry = ctx.createGain(); dry.gain.value = 1 - far * 0.5;
    var wet = ctx.createGain(); wet.gain.value = 0.3 + far * 0.8;
    out.connect(p); p.connect(dry); dry.connect(amb); p.connect(wet); wet.connect(verbIn);
    var basef = 1050 + Math.random() * 300, tt = t0;
    for (var k = 0; k < calls; k++) {
      var last = k === calls - 1, dur = last ? 0.5 + Math.random() * 0.15 : 0.17 + Math.random() * 0.06;
      var o = ctx.createOscillator(); o.type = 'sawtooth';
      var f = basef * (1 + (Math.random() - 0.5) * 0.08);
      o.frequency.setValueAtTime(f * 0.8, tt);
      o.frequency.linearRampToValueAtTime(f * 1.28, tt + 0.045);
      o.frequency.exponentialRampToValueAtTime(f * (last ? 0.62 : 0.85), tt + dur);
      var fm = ctx.createOscillator(); fm.frequency.value = 55 + Math.random() * 25;
      var fmg = ctx.createGain(); fmg.gain.value = f * 0.06; fm.connect(fmg); fmg.connect(o.frequency);
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2100; bp.Q.value = 1.6;
      var pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 3300; pk.gain.value = 6;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200 - far * 1800;
      var g = ctx.createGain(); g.gain.setValueAtTime(0, tt);
      g.gain.linearRampToValueAtTime(0.9, tt + 0.025);
      g.gain.linearRampToValueAtTime(0.55, tt + dur * 0.6);
      g.gain.linearRampToValueAtTime(0, tt + dur);
      chain([o, bp, pk, lp, g, out]);
      o.start(tt); fm.start(tt); o.stop(tt + dur + 0.05); fm.stop(tt + dur + 0.05);
      tt += dur + 0.09 + Math.random() * 0.1;
    }
  }

  /* ---------- little effects ---------- */

  function burst(opts) {
    if (!ctx || !soundOn) return;
    var t = ctx.currentTime + (opts.delay || 0), dur = opts.dur || 0.08;
    var s = ctx.createBufferSource(); s.buffer = whiteBuf; s.playbackRate.value = opts.rate || 1;
    var f = ctx.createBiquadFilter(); f.type = opts.type || 'bandpass'; f.frequency.value = opts.freq || 1500; f.Q.value = opts.q || 0.8;
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.vol || 0.1, t + (opts.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var p = ctx.createStereoPanner(); p.pan.value = opts.pan || 0;
    chain([s, f, g, p, sfx]);
    s.start(t, Math.random() * 3); s.stop(t + dur + 0.02);
  }

  function tone(freq, opts) {
    if (!ctx || !soundOn) return;
    opts = opts || {};
    var t = ctx.currentTime + (opts.delay || 0), dur = opts.dur || 0.4;
    var o = ctx.createOscillator(); o.type = opts.wave || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (opts.glide) o.frequency.exponentialRampToValueAtTime(freq * opts.glide, t + dur);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.vol || 0.1, t + (opts.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(opts.bus || sfx);
    o.start(t); o.stop(t + dur + 0.05);
  }

  var lastGrain = 0;
  /* kind: build | dig | pat. Called while dragging; throttled here. */
  function grain(kind, pan) {
    if (!ctx || !soundOn) return;
    var now = ctx.currentTime;
    if (now - lastGrain < (kind === 'pat' ? 0.16 : 0.075)) return;
    lastGrain = now;
    if (kind === 'build') {
      burst({ freq: 1400 + Math.random() * 900, q: 0.7, dur: 0.07 + Math.random() * 0.05, vol: 0.07, pan: pan });
      if (Math.random() < 0.4) burst({ freq: 3500, q: 2, dur: 0.02, vol: 0.03, pan: pan, delay: 0.02 });
    } else if (kind === 'dig') {
      burst({ freq: 700 + Math.random() * 500, q: 1.2, dur: 0.1, vol: 0.11, pan: pan });
      for (var k = 0; k < 3; k++) burst({ freq: 2500 + Math.random() * 2000, q: 4, dur: 0.012, vol: 0.04, pan: pan, delay: 0.015 + k * 0.022 * Math.random() });
    } else {
      tone(85 + Math.random() * 20, { dur: 0.16, vol: 0.18, glide: 0.6 });
      burst({ type: 'lowpass', freq: 900, dur: 0.07, vol: 0.06, pan: pan });
    }
  }

  var PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

  function towerPlop(pan) {
    tone(110, { dur: 0.25, vol: 0.22, glide: 0.5 });
    burst({ type: 'lowpass', freq: 700, dur: 0.18, vol: 0.1, pan: pan });
    tone(PENTA[Math.floor(Math.random() * 4) + 2], { dur: 0.9, vol: 0.05, delay: 0.08, wave: 'triangle' });
  }
  function shellPick() {
    var b = Math.floor(Math.random() * 4);
    tone(PENTA[b + 2], { dur: 0.7, vol: 0.07, wave: 'triangle' });
    tone(PENTA[b + 4], { dur: 1.0, vol: 0.06, delay: 0.09, wave: 'triangle' });
  }
  function shellPlace() { tone(PENTA[5], { dur: 0.35, vol: 0.05, wave: 'triangle' }); burst({ freq: 3000, q: 3, dur: 0.03, vol: 0.04 }); }
  function towerFall(pan) {
    burst({ type: 'lowpass', freq: 600, dur: 0.9, vol: 0.14, attack: 0.08, pan: pan });
    tone(392, { dur: 0.6, vol: 0.05, wave: 'triangle', glide: 0.75 });
    tone(330, { dur: 0.8, vol: 0.05, wave: 'triangle', delay: 0.18, glide: 0.75 });
  }
  function crab() { for (var k = 0; k < 4; k++) burst({ freq: 3800, q: 6, dur: 0.015, vol: 0.06, delay: k * 0.06 }); }
  function nope() { tone(260, { dur: 0.18, vol: 0.06, wave: 'triangle', glide: 0.85 }); }
  function click() { tone(880, { dur: 0.09, vol: 0.035, wave: 'triangle' }); }
  function chord(notes, spread, vol) {
    for (var k = 0; k < notes.length; k++) tone(notes[k], { dur: 2.2, vol: vol || 0.05, delay: k * (spread || 0.12), wave: 'triangle', bus: sfx });
  }
  function tideStart() { chord([392, 523.25, 659.25, 783.99], 0.18); }
  function postcard() { chord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.16, 0.055); }

  /* ---------- music: a slow, sleepy pluck ---------- */

  var CHORDS = [
    [261.63, 329.63, 392.0, 523.25, 659.25],   // C
    [220.0, 261.63, 329.63, 440.0, 523.25],    // Am
    [174.61, 261.63, 349.23, 440.0, 523.25],   // F
    [196.0, 293.66, 392.0, 493.88, 587.33]     // G
  ];
  function pluck(f, t, vol) {
    var o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2.003;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(700, t + 1.2);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    var g2 = ctx.createGain(); g2.gain.value = 0.25;
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(music);
    o.start(t); o2.start(t); o.stop(t + 2.3); o2.stop(t + 2.3);
  }
  function musicTick() {
    if (!ctx || !musicOn || !soundOn) return;
    var now = ctx.currentTime;
    if (now < musicNext - 0.1) return;
    var t = Math.max(now + 0.02, musicNext), ch = CHORDS[chordIdx];
    if (noteCount % 6 === 0) pluck(ch[0] / 2, t, 0.07);
    if (Math.random() < 0.82) pluck(ch[1 + Math.floor(Math.random() * 4)], t + (noteCount % 6 === 0 ? 0.04 : 0), 0.045 + Math.random() * 0.02);
    noteCount++;
    if (noteCount % 6 === 0) chordIdx = (chordIdx + 1) % CHORDS.length;
    musicNext = t + (Math.random() < 0.25 ? 1.3 : 0.65);
  }

  /* called every frame */
  function update() {
    if (!ctx) return;
    musicTick();
  }

  function setSound(on) {
    soundOn = on;
    if (ctx) master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.1);
  }
  function setMusic(on) {
    musicOn = on;
    if (ctx) music.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.2);
  }

  root.BeachAudio = {
    init: init, update: update, setSurf: setSurf, gull: gull, grain: grain,
    towerPlop: towerPlop, towerFall: towerFall, shellPick: shellPick, shellPlace: shellPlace,
    crab: crab, nope: nope, click: click, tideStart: tideStart, postcard: postcard,
    setSound: setSound, setMusic: setMusic,
    get soundOn() { return soundOn; }, get musicOn() { return musicOn; }
  };
})(this);
