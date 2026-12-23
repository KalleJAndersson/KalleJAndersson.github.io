/* Grandma herself: her face (SVG, no image files) and her voice. The lines are in lines.js.
 * The player picks her temper, 1 (sugar-sweet, the default) to 5 (absolutely awful).
 *
 *   Grandma.face(mood)        'calm', 'happy', 'kiss', 'worried', 'dry', 'stern' or 'angry' -> svg string
 *   Grandma.temper(n)         reads the temper; with n, sets and saves it
 *   Grandma.look(kind)        the mood she shows with that kind of line
 *   Grandma.say(kind, level)  a line ('start', 'right', 'wrong', 'wrongMoth', 'win', 'winMessy',
 *                             'lose', 'late', 'idle'), none twice until all are used
 *   Grandma.title(kind)       heading of the result panel
 *   Grandma.fill(text)        puts the player's name (the one from the 🏆 board, shared by
 *                             all games) where it says {you}, or a nickname if there is none
 */
(function (root) {
  'use strict';
  var L = typeof module !== 'undefined' && module.exports ? require('./lines.js') : root.GrandmaLines;

  var MOUTH = {
    calm: '<path d="M52 79q8 6 16 0" class="ln"/>',
    happy: '<path d="M47 76q13 18 26 0z" fill="#8c2f3f"/><path d="M49.5 78h21" stroke="#fff" stroke-width="3"/>',
    kiss: '<ellipse cx="60" cy="80" rx="4.5" ry="5" fill="#c8405a"/>',
    worried: '<ellipse cx="60" cy="81" rx="5" ry="6" fill="#8c2f3f"/>',
    dry: '<path d="M52 81l17-3" class="ln"/>',
    stern: '<path d="M50 84q10-8 20 0" class="ln"/>',
    angry: '<path d="M46 87q14-20 28 0-14 5-28 0z" fill="#8c2f3f"/><path d="M52 81h16" stroke="#fff" stroke-width="3"/>'
  };
  var SHUT = '<path d="M41 60q5-6 10 0M69 60q5-6 10 0" class="ln"/>';
  var OPEN = '<g class="gm-eyes"><circle cx="46" cy="60" r="3.6"/><circle cx="74" cy="60" r="3.6"/></g>';
  var BROW = {
    calm: '<path d="M39 45q7-4 13-1M68 44q6-3 13 1" class="br"/>',
    happy: '<path d="M39 42q7-5 13-1M68 41q6-4 13 1" class="br"/>',
    worried: '<path d="M39 46q6-6 13-7M68 39q7 1 13 7" class="br"/>',
    dry: '<path d="M39 48h13M68 41q7-7 13 0" class="br"/>',
    stern: '<path d="M38 44l15 6M82 44l-15 6" class="br dark"/>',
    angry: '<path d="M37 39l17 11M83 39L66 50" class="br dark"/>'
  };
  function face(mood) {
    return '<svg class="gm ' + mood + '" viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle cx="60" cy="15" r="13" fill="#e4e1ea"/><path d="M50 12q10 8 20 0" stroke="#c3bdd0" stroke-width="2" fill="none"/>' +
      '<path d="M44 6L78 24" stroke="#d9a441" stroke-width="3"/><circle cx="43" cy="5.5" r="3.5" fill="#c44e62"/>' +
      '<path d="M8 120c2-22 20-28 52-28s50 6 52 28z" fill="#7a5aa6"/>' +
      '<path d="M30 97l30 23 30-23-12-6H42z" fill="#f7b9c4"/><path d="M30 97l30 23 30-23" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<path d="M24 62C18 30 38 20 60 20s42 10 36 42c-2 10-8 14-8 14H32s-6-4-8-14z" fill="#e4e1ea"/>' +
      (mood === 'angry' ? '<g class="gm-steam" fill="#fff"><circle cx="16" cy="52" r="6"/><circle cx="7" cy="44" r="4.5"/><circle cx="104" cy="52" r="6"/><circle cx="113" cy="44" r="4.5"/></g>' : '') +
      '<ellipse cx="60" cy="64" rx="32" ry="33" fill="' + (mood === 'angry' ? '#f2a08c' : '#f8d3b8') + '"/>' +
      '<path d="M28 58c0-20 14-30 32-30s32 10 32 30c-6-12-16-19-32-19s-26 7-32 19z" fill="#f3f1f7"/>' +
      (BROW[mood] || BROW.calm) + (mood === 'happy' || mood === 'kiss' ? SHUT : OPEN) +
      '<g fill="#ffffff55" stroke="#b5762a" stroke-width="2.5"><circle cx="46" cy="60" r="11"/><circle cx="74" cy="60" r="11"/><path d="M57 58q3-3 6 0" fill="none"/></g>' +
      '<path d="M60 64q-4 6 1 7" class="ln" stroke-width="2"/>' +
      '<circle cx="38" cy="76" r="6.5" fill="#f29a9a" opacity=".7"/><circle cx="82" cy="76" r="6.5" fill="#f29a9a" opacity=".7"/>' +
      '<g class="gm-mouth">' + (MOUTH[mood] || MOUTH.calm) + '</g></svg>';
  }

  // Which face goes with which line, per temper. Two moods: she picks one of them.
  var LOOKS = [
    { pick: 'happy', start: 'calm', good: 'happy', bad: ['kiss', 'worried'], idle: 'calm', win: 'happy', lose: 'kiss' },
    { pick: 'calm', start: 'calm', good: 'happy', bad: 'worried', idle: 'calm', win: 'happy', lose: 'worried' },
    { pick: 'dry', start: 'dry', good: 'dry', bad: 'dry', idle: 'dry', win: 'calm', lose: 'dry' },
    { pick: 'stern', start: 'stern', good: 'dry', bad: 'stern', idle: 'stern', win: 'dry', lose: 'stern' },
    { pick: 'angry', start: 'stern', good: 'stern', bad: 'angry', idle: 'angry', win: 'stern', lose: 'angry' }
  ];
  var GROUP = { right: 'good', wrong: 'bad', wrongMoth: 'bad', winMessy: 'win', late: 'lose' };
  var KEY = 'quilt.grandma', now = 1, bags = {}, pet = -1;
  function valid(n) { return n >= 1 && n <= L.TEMPERS.length && n === Math.floor(n); }
  try { var kept = Number(root.localStorage.getItem(KEY)); if (valid(kept)) now = kept; } catch (e) { /* sweet */ }
  function temper(n) {
    if (valid(n)) {
      now = n; bags = {}; pet = -1;
      try { root.localStorage.setItem(KEY, n); } catch (e) { /* private mode */ }
    }
    return now;
  }
  function her() { return L.TEMPERS[now - 1]; }
  function look(kind) {
    var m = LOOKS[now - 1][GROUP[kind] || kind];
    return typeof m === 'string' ? m : m[Math.floor(Math.random() * m.length)];
  }

  function player() {
    try {
      var name = (root.localStorage.getItem('lb.name') || '').trim();
      // "The Sleepy Player" is a name we made up, so grandma uses her own pet names.
      return root.Mailbox && root.Mailbox.isGiven(name) ? '' : name;
    } catch (e) { return ''; }
  }
  // {You} is for the start of a sentence.
  function fill(text, name) {
    name = name === undefined ? player() : name;
    var pets = her().pets;
    return text.replace(/\{(y|Y)ou\}/g, function (all, y) {
      if (name) return name;
      pet = (pet + 1 + Math.floor(Math.random() * (pets.length - 1))) % pets.length; // never the same twice in a row
      return y === 'Y' ? pets[pet].charAt(0).toUpperCase() + pets[pet].slice(1) : pets[pet];
    });
  }

  function say(kind, level) {
    var all = her()[kind];
    // The first three tell whose quilt it is; the grumpy ones can't be bothered.
    if (kind === 'start' && !all) return fill(L.STORIES[(level - 1) % L.STORIES.length]);
    var bag = bags[kind] || (bags[kind] = { left: [], last: '' });
    if (!bag.left.length) bag.left = all.filter(function (l) { return all.length === 1 || l !== bag.last; });
    bag.last = bag.left.splice(Math.floor(Math.random() * bag.left.length), 1)[0];
    return fill(bag.last);
  }
  function title(kind) { return fill(her().titles[kind]); }

  var api = { face: face, temper: temper, tempers: L.TEMPERS, looks: LOOKS, her: her, look: look, say: say, title: title, fill: fill };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Grandma = api;
})(this);
