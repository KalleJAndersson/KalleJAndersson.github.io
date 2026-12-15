/* Password Vault: game rules with no DOM, so Node can test them.
   Run the tests with: node passwordvault/tests/rules.test.js

   Everything here is fictional: the locks, the people and the "bots".
   The strength meter is a simplified teaching model of how guessable a
   password is (common lists, words, personal info, patterns), not a tool. */
(function (root) {
  'use strict';

  /* ---------- word lists ---------- */

  // "The Big Book of Popular Passwords" (in-game). Rank = how early a bot tries it.
  var COMMON = [
    '123456', 'password', '123456789', 'qwerty', '12345678', '111111', '12345', '1234567',
    'abc123', 'password1', '000000', 'iloveyou', 'dragon', 'monkey', 'letmein', '123123',
    'football', 'sunshine', 'princess', 'admin', 'welcome', 'shadow', 'master', 'qwerty123',
    'baseball', 'superman', 'trustno1', 'hello', 'freedom', 'whatever', 'qazwsx', 'starwars',
    'passw0rd', 'login', 'charlie', 'donald', 'michael', 'jordan', 'hunter', 'buster',
    'soccer', 'harley', 'batman', 'andrew', 'tigger', 'ranger', 'pepper', 'summer',
    'ashley', 'nicole', 'cheese', 'killer', 'secret', 'computer', 'love', 'flower',
    'hockey', 'tiger', 'ginger', 'matrix', 'access', 'mustang', 'thomas', 'cookie'
  ];
  var COMMON_RANK = {};
  COMMON.forEach(function (w, i) { COMMON_RANK[w] = i + 1; });

  // Words for the passphrase tile board. Bots know every one of these.
  var TILE_WORDS = [
    'anchor', 'banjo', 'cactus', 'dolphin', 'ember', 'falcon', 'gravel', 'harbor', 'igloo', 'jigsaw',
    'kettle', 'lantern', 'mango', 'noodle', 'orbit', 'pebble', 'quartz', 'rocket', 'saddle', 'tulip',
    'umbrella', 'violin', 'walrus', 'yodel', 'zipper', 'acorn', 'bucket', 'cobalt', 'drizzle', 'fjord',
    'goblin', 'hammock', 'jelly', 'koala', 'lemon', 'marble', 'nectar', 'otter', 'pickle', 'riddle',
    'sprout', 'thimble', 'velvet', 'waffle', 'yeti', 'basil', 'comet', 'dune', 'flute', 'glacier',
    'hazel', 'iris', 'juniper', 'kayak', 'llama', 'moss', 'nutmeg', 'oyster', 'puffin', 'radish'
  ];

  // The bots' word list: everyday words plus all the tile words. A word in here costs a bot
  // DICT_GUESSES tries (it is one of ~7,776 words in a typical passphrase list).
  var DICT = ('the and you that was for are with his they this have from one had word but not what all ' +
    'were when your can said there use each which she how their will other about out many then them ' +
    'these some her would make like him into time has look two more write see number way could people ' +
    'than first water been call who oil its now find long down day did get come made may part blue red ' +
    'green black white house horse cat dog bird fish tree sun moon star rain snow fire wind book door ' +
    'home car city king queen love happy summer winter spring autumn apple banana orange cherry coffee ' +
    'pizza music money power magic dream heart angel devil ninja pirate robot space ocean river beach ' +
    'mountain forest island garden secret silver golden purple yellow correct battery staple cookie ' +
    'chicken butter sugar candy chocolate monkey tiger lion bear wolf eagle shark dragon unicorn ' +
    'family friend school office work game play world light dark night morning hello welcome ' +
    'sunshine flower muffin bunny kitty puppy baby honey sweet lucky cool super best kite elephant giraffe zebra rabbit mouse horse duck goose sheep goat pig cow frog snake turtle penguin owl fox deer panda hippo whale octopus spider bee ant butterfly parrot camel donkey pony lamb kitten tiger cake bread milk cheese salad soup rice pasta lemon grape peach pear plum melon berry tomato potato carrot onion pepper table chair window floor wall roof garden bridge castle tower river lake hill valley desert jungle cloud storm thunder winter shadow mirror candle clock phone paper pencil guitar piano drum violin trumpet ball bike boat train plane truck bus ship rocket planet galaxy comet stone rock sand glass metal wood paper kitchen bedroom garage school teacher doctor farmer baker sailor knight wizard witch ghost giant fairy prince princess queen castle sword shield crown treasure map ticket letter number circle square purple pink brown gray orange silver gold copper iron happy funny brave quiet loud quick slow tiny huge old new young hot cold warm soft hard dry wet clean dirty open close jump run walk swim fly dance sing laugh smile sleep dream think read write paint cook bake build drive ride').split(' ')
    .concat(TILE_WORDS);
  var DICT_SET = {};
  DICT.forEach(function (w) { DICT_SET[w] = true; });

  var DICT_GUESSES = 7776;       // a known word
  var WORDLIKE_GUESSES = 200000; // any pronounceable chunk: the bot tries a huge dictionary
  var PROFILE_GUESSES = 20;      // a fact about you that anyone can look up

  var KEYBOARD_ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  var KEYBOARD_COLS = '1qaz2wsx3edc4rfv5tgb6yhn7ujm8ik9ol0p';

  var LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i', '|': 'l' };

  /* ---------- strength model ---------- */

  function classSize(ch) {
    if (/[a-z]/.test(ch)) return 26;
    if (/[A-Z]/.test(ch)) return 26;
    if (/[0-9]/.test(ch)) return 10;
    return 33;
  }

  function deleet(s) {
    var out = '', subs = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (LEET[c]) { out += LEET[c]; subs++; } else out += c;
    }
    return { text: out, subs: subs };
  }

  // Extra guesses for capital letters on a matched word.
  function capsFactor(raw) {
    var lower = raw.toLowerCase();
    if (raw === lower) return 1;
    if (raw === raw.toUpperCase()) return 2;
    if (raw[0] !== lower[0] && raw.slice(1) === lower.slice(1)) return 2;
    var ups = 0;
    for (var i = 0; i < raw.length; i++) if (raw[i] !== lower[i]) ups++;
    return Math.min(Math.pow(raw.length, ups), 1e6);
  }

  function isWordlike(s) {
    if (s.length < 4 || s.length > 8 || !/^[a-z]+$/.test(s)) return false;
    // two known words glued together are two words, not one
    for (var a = 0; a < s.length; a++) {
      for (var b = a + 4; b <= s.length; b++) {
        if ((a > 0 || b < s.length) && DICT_SET[s.slice(a, b)]) return false;
      }
    }
    if (!/[aeiouy]/.test(s)) return false;
    if (/[bcdfghjklmnpqrstvwxz]{4,}/.test(s)) return false;
    if (/[aeiou]{3,}/.test(s)) return false;
    var v = s.replace(/[^aeiouy]/g, '').length / s.length;
    return v >= 0.25 && v <= 0.65;
  }

  function isSequence(s) {
    if (s.length < 3) return false;
    var d = s.charCodeAt(1) - s.charCodeAt(0);
    if (d !== 1 && d !== -1) return false;
    for (var i = 2; i < s.length; i++) if (s.charCodeAt(i) - s.charCodeAt(i - 1) !== d) return false;
    return true;
  }

  function isKeyboard(s) {
    if (s.length < 3) return false;
    var rev = s.split('').reverse().join('');
    for (var r = 0; r < KEYBOARD_ROWS.length; r++) {
      if (KEYBOARD_ROWS[r].indexOf(s) >= 0 || KEYBOARD_ROWS[r].indexOf(rev) >= 0) return true;
    }
    return s.length >= 4 && KEYBOARD_COLS.indexOf(s) >= 0;
  }

  // All the ways a bot could explain the chunk raw = pw.slice(j, i). Returns [{kind, guesses}].
  function chunkMatches(raw, profile) {
    var out = [];
    var low = raw.toLowerCase();
    var caps = capsFactor(raw);
    var dl = deleet(low);
    var leetF = dl.subs ? Math.pow(2, Math.min(dl.subs, 3)) : 1;
    var cand = dl.subs ? [[low, 1], [dl.text, leetF]] : [[low, 1]];
    cand.forEach(function (c) {
      var t = c[0], f = c[1] * caps;
      if (COMMON_RANK[t]) out.push({ kind: 'common', guesses: COMMON_RANK[t] * f });
      if (profile && profile.indexOf(t) >= 0) out.push({ kind: 'personal', guesses: PROFILE_GUESSES * f });
      if (DICT_SET[t] && t.length >= 3) out.push({ kind: 'word', guesses: DICT_GUESSES * f });
      else if (isWordlike(t)) out.push({ kind: 'wordlike', guesses: WORDLIKE_GUESSES * f });
    });
    if (/^\d{4}$/.test(raw) && +raw >= 1900 && +raw <= 2039) out.push({ kind: 'year', guesses: 150 });
    if (/^\d+$/.test(raw)) out.push({ kind: 'digits', guesses: Math.pow(10, raw.length) });
    if (isKeyboard(low)) out.push({ kind: 'keyboard', guesses: 40 * raw.length * caps });
    if (isSequence(low)) out.push({ kind: 'sequence', guesses: 20 * raw.length * caps });
    if (raw.length >= 3 && /^(.)\1+$/.test(raw)) out.push({ kind: 'repeat', guesses: classSize(raw[0]) * raw.length });
    return out;
  }

  // Splits the password into the chunks a clever bot would guess, cheapest overall.
  // Returns { log10, guesses, parts: [{text, kind, guesses}] }.
  function analyze(pw, profile) {
    pw = String(pw || '');
    profile = (profile || []).map(function (p) { return String(p).toLowerCase(); });
    var n = pw.length;
    if (!n) return { log10: 0, guesses: 1, parts: [] };
    var best = [0], back = [null];
    for (var i = 1; i <= n; i++) {
      best[i] = Infinity; back[i] = null;
      // one character guessed blind; a separator symbol used before is almost free
      var ch = pw[i - 1];
      var single = classSize(ch), kind = 'random';
      if (single === 33 && /[-_. ]/.test(ch)) kind = 'separator';
      if (single === 33 && pw.slice(0, i - 1).indexOf(ch) >= 0) { single = 2; kind = 'separator'; }
      best[i] = best[i - 1] + Math.log10(single);
      back[i] = { from: i - 1, kind: kind, guesses: single };
      for (var j = Math.max(0, i - 24); j < i - 1; j++) {
        var ms = chunkMatches(pw.slice(j, i), profile);
        for (var k = 0; k < ms.length; k++) {
          var v = best[j] + Math.log10(Math.max(1, ms[k].guesses));
          if (v < best[i] - 1e-9) { best[i] = v; back[i] = { from: j, kind: ms[k].kind, guesses: ms[k].guesses }; }
        }
      }
    }
    var parts = [], p = n;
    while (p > 0) {
      var b = back[p];
      parts.unshift({ text: pw.slice(b.from, p), kind: b.kind, guesses: b.guesses });
      p = b.from;
    }
    // merge runs of blind characters so the meter reads nicely
    var merged = [];
    parts.forEach(function (part) {
      var last = merged[merged.length - 1];
      if (last && last.kind === 'random' && part.kind === 'random') {
        last.text += part.text; last.guesses *= part.guesses;
      } else merged.push({ text: part.text, kind: part.kind, guesses: part.guesses });
    });
    return { log10: best[n], guesses: Math.pow(10, best[n]), parts: merged };
  }

  /* ---------- bots ---------- */

  var BOTS = [
    { id: 'guessy', name: 'Guessy', log10: 3, blurb: 'Tries the 1,000 most popular passwords.' },
    { id: 'wordsmith', name: 'Wordsmith', log10: 8, blurb: 'Words, names, years and the usual tweaks: 100 million tries.' },
    { id: 'betty', name: 'Brute Betty', log10: 11, blurb: 'A hundred billion tries of every combination.' },
    { id: 'cluster', name: 'The Supercluster', log10: 14, blurb: 'A city-sized guessing machine: 100 trillion tries.' }
  ];
  var BOT_BY_ID = {};
  BOTS.forEach(function (b) { BOT_BY_ID[b.id] = b; });

  function beats(result, botId) { return result.log10 > BOT_BY_ID[botId].log10; }

  // Fictional crack rig at ten billion guesses a second.
  function crackTime(log10) {
    var s = Math.pow(10, log10) / 1e10;
    var units = [[1, 'seconds'], [60, 'minutes'], [3600, 'hours'], [86400, 'days'], [31557600, 'years']];
    if (s < 1) return 'instantly';
    var u = units[0];
    for (var i = 0; i < units.length; i++) if (s >= units[i][0]) u = units[i];
    var v = s / u[0];
    if (u[1] === 'years' && v >= 1e6) {
      if (v >= 1e9) return 'longer than the age of the universe';
      return Math.round(v / 1e6) + ' million years';
    }
    return Math.max(1, Math.round(v)) + ' ' + (Math.round(v) === 1 ? u[1].replace(/s$/, '') : u[1]);
  }

  function label(log10) {
    if (log10 <= 3) return 'Paper lock';
    if (log10 <= 8) return 'Tin lock';
    if (log10 <= 11) return 'Iron lock';
    if (log10 <= 14) return 'Steel vault';
    return 'Titanium vault';
  }

  /* ---------- crack puzzles ---------- */

  // Per-slot feedback, case-insensitive: 'hit' right spot, 'near' elsewhere in it, 'miss'.
  function feedback(guess, secret) {
    var g = guess.toLowerCase(), s = secret.toLowerCase();
    var res = new Array(g.length), left = {};
    for (var i = 0; i < g.length; i++) {
      if (g[i] === s[i]) res[i] = 'hit';
      else left[s[i]] = (left[s[i]] || 0) + 1;
    }
    for (i = 0; i < g.length; i++) {
      if (res[i]) continue;
      if (left[g[i]]) { res[i] = 'near'; left[g[i]]--; } else res[i] = 'miss';
    }
    return res;
  }

  /* ---------- levels ---------- */

  var LEVELS = [
    { id: 'c1', type: 'crack', title: 'The Side Door', owner: 'Doorman Dave',
      secret: 'monkey', tries: 6,
      intro: 'Dave guards the side door. He says he picked "a password everybody can remember".',
      intel: [
        { kind: 'book', title: 'The Big Book of Popular Passwords', items: COMMON.slice(0, 24) }
      ],
      lesson: 'Popular passwords are the first thing any guesser tries. If millions of people use it, a bot tries it in the first second.' },

    { id: 'c2', type: 'crack', title: 'The Bakery Safe', owner: 'Greta the baker',
      secret: 'muffin84', tries: 6,
      intro: 'Greta locked the recipe safe. The help desk note says: "a name, then two digits".',
      intel: [
        { kind: 'profile', title: 'Greta\'s public profile', items: [
          'Cat: Muffin', 'Dog: Bosse', 'Born: 12 May 1984', 'Daughter: Elsa (born 2012)',
          'Hometown: Ystad', 'Loves: cinnamon buns'] }
      ],
      lesson: 'Pet names, birthdays and kids\' names are on social media. Guessers combine them with years first.' },

    { id: 'c3', type: 'crack', title: 'The Accounts Cabinet', owner: 'Lars from accounts',
      secret: '1qaz2wsx', tries: 6,
      intro: 'Lars says: "I never forget mine. I slide my finger down the keyboard, one column at a time, starting top left."',
      intel: [
        { kind: 'keyboard', title: 'Lars\'s keyboard' }
      ],
      lesson: 'Keyboard patterns like qwerty, asdf or 1qaz2wsx look random but are on every guesser\'s list.' },

    { id: 'b4', type: 'build', title: 'Your First Lock', bots: ['guessy', 'wordsmith', 'betty'],
      rules: { lowercaseOnly: true, maxLen: 24 },
      intro: 'Now it\'s your turn. The shop only sells lowercase keys (a to z, no digits or symbols). Make a lock that Brute Betty cannot open.',
      lesson: 'Length beats complexity. Each extra character multiplies the work. A long lowercase password can beat a short one full of symbols.' },

    { id: 'c5', type: 'crack', title: 'The Surf Shack', owner: 'Sol the surfer',
      secret: '5unsh1ne', tries: 6,
      intro: 'Sol\'s motto is "always chase the sunshine". Sol says the password is uncrackable because "I swapped some letters for look-alike numbers".',
      intel: [
        { kind: 'leet', title: 'Look-alike swaps', items: ['a → 4 or @', 'e → 3', 'i → 1 or !', 'o → 0', 's → 5 or $', 't → 7'] }
      ],
      lesson: 'Swapping letters for look-alikes (p@ssw0rd) fools people, not bots. Guessers try every swap automatically.' },

    { id: 'b6', type: 'build', title: 'Greta\'s New Safe', bots: ['guessy', 'wordsmith', 'betty'],
      profile: ['muffin', 'bosse', 'greta', 'elsa', 'ystad', 'cinnamon', 'holm', '1984', '2012'],
      rules: { maxLen: 16 },
      intro: 'Help Greta make a better password. The bots have read her profile (Muffin, Bosse, Elsa, Ystad, 1984...). At most 16 characters.',
      lesson: 'Anything about you that others can look up is weak, even with capitals and a ! on the end.' },

    { id: 'c7', type: 'crack', title: 'The Gym Locker', owner: 'Coach Kim',
      secret: 'tiger2026!', tries: 6,
      intro: 'Gym rules make Coach Kim change the password every New Year. It is 2026 in the game.',
      intel: [
        { kind: 'leak', title: 'Old leaked list (FitClub, 2023)', items: ['coach_kim : tiger2023!', 'mr_lee : summer22', 'jo_b : 123456'] }
      ],
      lesson: 'Once a password has leaked, attackers try small tweaks of it on every site. Bumping a number is not a new password.' },

    { id: 'c8', type: 'crack', title: 'The Baron\'s Study', owner: 'Baron Byte',
      secret: 'lindqvist', tries: 6, twoFactor: true,
      intro: 'You don\'t know the Baron\'s password, but the "forgot password" page asks: "What is your mother\'s maiden name?" The answer becomes the new password.',
      intel: [
        { kind: 'feed', title: 'Baron Byte\'s public posts', items: [
          'Happy birthday Mum! Born Agnes Lindqvist, still the best cook in Småland.',
          'New study furniture arrived!', 'Who else hates Mondays?'] }
      ],
      lesson: 'Security questions are often public facts. But the Baron turned on a second step (a code on a phone), so a guessed password alone was not enough.' },

    { id: 'b9', type: 'build', title: 'The Word Vault', bots: ['guessy', 'wordsmith', 'betty', 'cluster'],
      rules: { tilesOnly: true, maxLen: 40, remember: true },
      intro: 'Build a passphrase from word tiles. The Supercluster knows every tile word, so you need enough of them. Then remember it!',
      lesson: 'Four or more random words make a passphrase that is strong and easy to remember. The words must be random, not a saying or a song.' },

    { id: 'b10', type: 'build', title: 'The Master Vault', bots: ['guessy', 'wordsmith', 'betty', 'cluster'],
      rules: { maxLen: 40, remember: true, noReuse: true },
      intro: 'The last vault guards all the others. Beat the Supercluster, don\'t reuse any password you made earlier, and type it from memory.',
      lesson: 'One strong master password, never reused, plus a password manager for everything else and a second step turned on. That is a vault that holds.' }
  ];

  var LEVEL_BY_ID = {};
  LEVELS.forEach(function (l) { LEVEL_BY_ID[l.id] = l; });

  function crackStars(guessesUsed, failedOnce) {
    if (failedOnce) return 1;
    if (guessesUsed <= 3) return 3;
    if (guessesUsed <= 5) return 2;
    return 1;
  }

  function buildStars(result, level) {
    var top = BOT_BY_ID[level.bots[level.bots.length - 1]].log10;
    if (result.log10 > top + 4) return 3;
    if (result.log10 > top + 1.5) return 2;
    return 1;
  }

  // Checks a build attempt. earlier = passwords the player made in earlier levels.
  // Returns { ok, problems: [string], result, bots: [{id, name, beaten}] }.
  function checkBuild(level, pw, earlier) {
    var r = level.rules || {}, problems = [];
    var res = analyze(pw, level.profile);
    if (!pw.length) problems.push('Type a password first.');
    if (r.maxLen && pw.length > r.maxLen) problems.push('Too long: at most ' + r.maxLen + ' characters.');
    if (r.lowercaseOnly && /[^a-z]/.test(pw)) problems.push('Only lowercase a to z keys fit this lock.');
    if (r.noReuse && earlier) {
      var low = pw.toLowerCase();
      earlier.forEach(function (e) {
        if (!e) return;
        var el = e.toLowerCase();
        if (low === el || (el.length >= 6 && low.indexOf(el) >= 0)) problems.push('That reuses a password you made earlier.');
      });
    }
    var bots = level.bots.map(function (id) {
      return { id: id, name: BOT_BY_ID[id].name, beaten: res.log10 > BOT_BY_ID[id].log10 };
    });
    var allBeaten = bots.every(function (b) { return b.beaten; });
    if (pw.length && !allBeaten) problems.push('A bot can still open it.');
    return { ok: problems.length === 0, problems: problems, result: res, bots: bots };
  }

  // A deterministic shuffle so the tile board differs per attempt but tests stay stable.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 12 random tile words plus a few traps (popular passwords that look like words).
  function tileBoard(seed) {
    var r = rng(seed), pool = TILE_WORDS.slice(), out = [];
    for (var i = 0; i < 12; i++) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    ['password', 'monkey', 'iloveyou', 'sunshine'].forEach(function (t) {
      out.splice(Math.floor(r() * (out.length + 1)), 0, t);
    });
    return out;
  }

  var api = {
    COMMON: COMMON, DICT: DICT, TILE_WORDS: TILE_WORDS, BOTS: BOTS, BOT_BY_ID: BOT_BY_ID,
    LEVELS: LEVELS, LEVEL_BY_ID: LEVEL_BY_ID, KEYBOARD_ROWS: KEYBOARD_ROWS,
    analyze: analyze, beats: beats, crackTime: crackTime, label: label, feedback: feedback,
    crackStars: crackStars, buildStars: buildStars, checkBuild: checkBuild, tileBoard: tileBoard,
    isWordlike: isWordlike, rng: rng
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PV = api;
})(this);
