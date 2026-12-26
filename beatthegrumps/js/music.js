/* Beat the Grumps music. Each level has four chords that go round, one per bar, and every
 * instrument plays notes from the chord of the moment, so any band sounds right together. */
(function (root) {
  'use strict';
  var K = root.ActionKit;
  // root note (0 = C) and major or minor for each bar
  var SONGS = [
    [[0, 0], [9, 1], [5, 0], [7, 0]], [[7, 0], [2, 0], [4, 1], [0, 0]], [[9, 1], [5, 0], [0, 0], [7, 0]], [[2, 1], [5, 0], [0, 0], [9, 1]],
    [[4, 1], [0, 0], [7, 0], [2, 0]], [[5, 0], [7, 0], [9, 1], [0, 0]], [[2, 1], [10, 0], [5, 0], [0, 0]], [[0, 0], [7, 0], [9, 1], [5, 0]],
    [[0, 0], [5, 0], [0, 0], [7, 0]], [[5, 0], [0, 0], [2, 1], [7, 0]], [[9, 1], [7, 0], [5, 0], [4, 0]], [[2, 1], [7, 1], [9, 1], [2, 1]], [[7, 0], [4, 1], [0, 0], [2, 0]], [[4, 1], [5, 0], [4, 1], [2, 1]], [[9, 1], [2, 1], [4, 1], [9, 1]], [[0, 1], [8, 0], [3, 0], [10, 0]],
    [[2, 0], [9, 0], [11, 1], [7, 0]], [[7, 0], [5, 0], [0, 0], [7, 0]], [[0, 0], [4, 1], [5, 0], [5, 1]], [[9, 1], [5, 0], [7, 0], [4, 1]], [[2, 1], [2, 1], [10, 0], [9, 0]], [[0, 1], [5, 1], [7, 0], [0, 1]], [[0, 0], [2, 0], [5, 0], [0, 0]], [[5, 0], [7, 0], [4, 1], [9, 1]]];
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function tones(level, bar) { var c = SONGS[level % SONGS.length][bar % 4]; return [c[0], c[0] + (c[1] ? 3 : 4), c[0] + 7, c[0] + 12]; }
  // One musician on one beat. at: exact time on the sound clock. loud: 1 when a grump is near.
  function play(m, level, bar, beat, at, loud) {
    var t = tones(level, bar), v = (loud ? 1 : 0.35) * (1 + m.up * 0.12), own = (beat - m.shift + 16) % 8;
    if (m.kind === 'drum') { if (own === 0) { K.tone('sine', 150, 46, 0.2, 0.5 * v, 0, at); K.tone('noise', 2500, 900, 0.03, 0.12 * v, 0, at); } else { K.tone('noise', 1900, 1300, 0.15, 0.34 * v, 0, at); K.tone('triangle', 210, 130, 0.1, 0.2 * v, 0, at); } }
    else if (m.kind === 'bells') { var n = 72 + t[(own / 2 + bar) % 4]; K.tone('sine', hz(n), hz(n), 0.42, 0.15 * v, 0, at); K.tone('sine', hz(n + 19), hz(n + 19), 0.12, 0.05 * v, 0, at); }
    else if (m.kind === 'trumpet') { var u = 60 + t[own === 2 ? 2 : 1 + bar % 3]; K.tone('sawtooth', hz(u) * 0.97, hz(u), 0.24, 0.085 * v, 0, at); K.tone('square', hz(u), hz(u), 0.2, 0.035 * v, 0, at); }
    else if (m.kind === 'bass') { var b = 36 + t[own === 1 ? 0 : 2]; K.tone('triangle', hz(b), hz(b), 0.42, 0.42 * v, 0, at); K.tone('sine', hz(b + 12), hz(b + 12), 0.2, 0.12 * v, 0, at); }
    else if (m.kind === 'crash') { K.tone('noise', 6500, 3800, 0.7, 0.2 * v, 0, at); K.tone('noise', 11000, 7000, 0.35, 0.12 * v, 0, at); }
    else { [0, 1, 2].forEach(function (i) { var s = 60 + t[i]; K.tone('triangle', hz(s) * 0.985, hz(s), 0.75, 0.085 * v, 0, at); }); }
  }
  // the pulse, quiet, so the beat is there even with an empty street
  function tick(beat, at) { K.tone('noise', 7000, 6000, beat % 2 ? 0.02 : 0.045, beat % 4 ? 0.02 : 0.04, 0, at); }
  function chord(level, bar, n) { var t = tones(level, bar); for (var i = 0; i < Math.min(4, n); i++) K.tone('sine', hz(84 + t[i]), hz(84 + t[i]), 0.3, 0.05, i * 0.025); }
  root.Music = { play: play, tick: tick, chord: chord };
})(window);
