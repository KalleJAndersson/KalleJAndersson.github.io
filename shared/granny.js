/* 👵 Grandma from Grandma's Quilt, on visit: upstairs in the cabin (cabin.html) in her rocking chair, and in a few games.
 *
 * Kalle, 28 Dec 2026: "lets use the grandma from grandmas quilt even more. add her to a few more games and add her in a
 * gungstol on the upper floor knitting and asking where her cat is. also make her explain that her cat gives the 5 points."
 * Upstairs is the ONLY place where the points are told plainly. The page "nap" in shared/strategybook.js stays a riddle,
 * and in the games she may miss her cat, but says nothing about points.
 *
 * Her face, temper and pet names come from quilt/js/grandma.js. Load quilt/js/lines.js and quilt/js/grandma.js first.
 *   Granny.say(place, kind)   a line of hers from LINES, never the same twice in a row
 *   Granny.met()              true when the player has met her upstairs; Granny.met(day) notes it
 *   Granny.pick(n)            sets her temper, 1 to 5, and gives what she says about it
 *   Granny.chooser(line, then)  the five grandmas to choose from, as in the quilt game, an element. line: what she says to
 *                             begin with, in a card on top; null: only the faces. then(): after the player has picked
 *   Granny.card(text, mood)   her face with a speech bubble, an element to put in a page
 *   Granny.face(mood)         only her face, an element; mood: see Grandma.face
 *   Granny.chair()            Grandma knitting in the rocking chair, SVG, CHAIR.w x CHAIR.h, standing on the lower edge
 *   Granny.picture(svg, w, h) an Image of any of the drawings, for a canvas
 * ANOTHER GAME: its lines in LINES, and Granny.card() where she belongs. */
(function (root) {
  'use strict';
  var G = typeof module !== 'undefined' && module.exports ? require('../quilt/js/grandma.js') : root.Grandma;

  // Each kind: [lines when she is nice, lines when the player chose a grumpy one (temper 4 and 5)].
  // As in lines.js: nothing about looks or body, no swearing, no threats. {you} is the player's name or a pet name.
  var LINES = {
    cabin: {
      ask: [['Oh, hello {you}! Have you seen my cat?', 'There you are, {you}. Is my cat with you?', 'Psst, {you}. Which game is my cat on today?'],
        ['You again, {you}. Where is my cat?', 'Don’t just stand there, {you}. Find my cat!', 'I asked for my cat, {you}. I got you.']],
      // What she says when she is tapped: this one first, then the chat, and this one again now and then.
      cat: [['She is orange, and she naps on a different game in the arcade every day. Increase your score in that game and she gives you 5 points! Once a day, {you}.'],
        ['Listen, {you}, I say it once. My orange cat naps on a new game in the arcade every day. Increase your score in that game and you get 5 points. Once a day. Don’t be greedy.']],
      chat: [['I’m knitting her a jumper. She has six already. She asked nicely.', 'She never tells me where she’s going. Just like Grandpa.', 'If you see her, {you}, tell her supper is ready.', 'This chair squeaks. Or it’s my knee. We take turns.', 'It’s lovely and quiet up here. Stay as long as you like, {you}.', 'Knit one, purl one… now you made me lose count, {you}. Never mind!'],
        ['This jumper is for the cat, {you}. Not for you. Don’t ask.', 'The cat visits a new game every day. You can’t even visit me.', 'You’re standing in my light, {you}.', 'It was quiet up here. Then I heard you on the stairs.', 'Knit one, purl one… and now I have to start over, {you}. Thank you SO much.']]
    },
    jam: {
      win: [['Just what I ordered, {you}! Toast for everyone.', 'Oh, {you}, that jam smells like summer.', 'I’ll hide this jar from Grandpa.'],
        ['Hmpf. It’s jam. I’ve had worse, {you}. I’ve had yours.', 'Finally, {you}. My toast is from Tuesday.']],
      lose: [['I had so looked forward to it, {you}. Try once more?', 'Never mind, {you}. Dry toast is nice too.'],
        ['I ordered jam, {you}. This is a rumour of jam.', 'Did you count the fruit with your elbows, {you}?']]
    },
    spice: {
      hello: [['Oh, {you}! Are you tidying my spices?', 'Take your time, {you}. The buns can wait.'],
        ['What is it, {you}? The shelf is over there.', 'Less talking, {you}. More tidying.']],
      win: [['Now I can find the cinnamon again. Bless you, {you}!', 'So tidy, {you}! I’ll bake something at once.', 'Last week I put pepper in the buns. Never again!'],
        ['Tidy. I’ll have it messy again by supper, {you}.', 'You missed a crumb, {you}. In 1987.']]
    },
    socks: {
      win: [['I knitted every one of those, {you}. They’ve never looked better.', 'All dry! You’ll get a pair for your birthday, {you}.', 'Lovely, {you}! Warm feet, warm heart.'],
        ['They’re up. Crooked, but up.', 'Sixty years I’ve knitted socks, {you}. You still mix them up.']],
      lose: [['Only a little rain, {you}. We’ll wring them out together.', 'Socks dry, {you}. Come in and have some cocoa.'],
        ['My good socks, {you}! Soup. You made sock soup.', 'The cloud was slower than you, {you}. It was a CLOUD.']]
    },
    cats: {
      over: [['All those cats, {you}, and none of them is mine.', 'Mine is orange, {you}. Did you see her in there?', 'They all landed on their feet. Mine lands on my knitting.'],
        ['Forty cats, {you}, and you still lost mine.', 'I said FIND my cat, {you}. Not stack them.']]
    }
  };
  // What she says when the player picks her temper upstairs, from sugar-sweet to absolutely awful.
  var PICK = ['Oh, {you}, come here and let me pinch those cheeks!', 'Hello, {you}. Sit down by the fire with me.', 'So this is what you want, {you}? The truth? Fine.', 'Hmpf. You wake me up for this, {you}?', 'YOU picked this, {you}. Remember that when you cry.'];
  function mean() { return G.temper() > 3 ? 1 : 0; }
  var last = {};
  function say(place, kind) {
    var key = place + '.' + kind, all = LINES[place][kind][mean()], left = all.filter(function (l) { return all.length === 1 || l !== last[key]; });
    last[key] = left[Math.floor(Math.random() * left.length)];
    return G.fill(last[key]);
  }

  // The player has met her once she has been talked to upstairs in the player's own cabin. It is kept as mb.granny =
  // {"met":"2026-12-28"} (the day), so it moves along to a new phone. Any game may ask: Granny.met(). Her temper, 1 to 5,
  // is Grandma.temper(), the same in the cabin and in every game.
  var KEY = 'mb.granny';
  function met(day) {
    try {
      var s = JSON.parse(localStorage.getItem(KEY)) || {};
      if (day && !s.met) { s.met = day; localStorage.setItem(KEY, JSON.stringify(s)); }
      return !!s.met;
    } catch (e) { return false; }
  }
  function pick(n) { G.temper(n); return G.fill(PICK[n - 1]); }

  // ---------- drawings ----------
  function r(x, y, w, h, fill, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '"/>'; }
  function o(x, y, a, b, fill) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + fill + '"/>'; }
  function p(d, fill, stroke, w) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>'; }
  var CHAIR = { w: 240, h: 300 }, WOOD = '#9a5a2e', LIGHT = '#c98345', DARK = '#6e3c1c';
  function chair(mood) {
    var i, s = '', quilt = ['#f7b9c4', '#ffd166', '#8fd0c0', '#f08aa4', '#a9c6f0', '#ffe9c9'];
    // The far runner, the back of the chair, and the legs
    s += p('M26 268Q120 300 214 268', null, DARK, 9) + p('M66 206L58 276M174 206L182 276', null, DARK, 10);
    s += p('M54 210L44 34M186 210L196 34', null, WOOD, 13) + p('M42 40Q120 2 198 40', null, WOOD, 17) + p('M46 36Q120 0 194 36', null, LIGHT, 5);
    for (i = 0; i < 5; i++) s += p('M' + (72 + i * 24) + ' 34V200', null, LIGHT, 7);
    // Her dress and sleeves; the head with the shawl on top of it
    s += p('M76 128Q58 178 62 222H178Q182 178 164 128z', '#7a5aa6');
    s += G.face(mood || G.look('start')).replace('<svg ', '<svg x="45" y="2" width="150" height="150" ');
    // The blanket over her knees is a quilt, of course
    s += p('M50 206Q120 184 190 206L200 262Q120 278 40 262z', quilt[5]);
    for (i = 0; i < 10; i++) { var k = i % 5, row = i > 4 ? 1 : 0, x = 50 - row * 5 + k * (28 + row * 2), y = 206 + row * 28 - [0, 7, 10, 7, 0][k]; s += p('M' + (x + 3) + ' ' + (y + 3) + 'h' + (22 + row * 2) + 'v23h-' + (22 + row * 2) + 'z', quilt[(i * 2 + row) % 5]); }
    s += o(98, 272, 17, 9, '#c44e62') + o(142, 272, 17, 9, '#c44e62') + o(98, 267, 10, 4, '#fff6e6') + o(142, 267, 10, 4, '#fff6e6');
    // The arms of the chair and the near runner
    s += p('M34 180H74M166 180H206', null, LIGHT, 13) + p('M42 184L34 278M198 184L206 278', null, WOOD, 10) + p('M8 270Q120 318 232 270', null, WOOD, 11) + p('M12 268Q120 314 228 268', null, LIGHT, 3);
    // The jumper she knits (it has a hole for a tail), her hands and the needles
    s += p('M92 184Q120 176 148 184L154 232Q120 240 86 232z', '#f09a45') + p('M94 198q6-6 13 0t13 0 13 0 13 0M91 212q7-6 14.500 0t14.500 0 14.500 0 14.500 0M89 225q8-6 15.500 0t15.500 0 15.500 0 15.500 0', null, '#ffe6c7', 3);
    s += p('M74 150Q62 186 96 184M166 150Q178 186 144 184', null, '#6a4c96', 22);
    s += '<g class="gy-needle">' + p('M84 200L132 152', null, '#d9a441', 4.500) + o(134, 150, 4, 4, '#c44e62') + o(98, 184, 11, 10, '#f8d3b8') + '</g><g class="gy-needle b">' + p('M156 200L108 152', null, '#d9a441', 4.500) + o(106, 150, 4, 4, '#c44e62') + o(142, 184, 11, 10, '#f8d3b8') + '</g>';
    return s;
  }
  // Her ball of wool, 60 x 46, with the thread up to the right.
  function wool() { return p('M46 34Q62 44 60 6', null, '#f09a45', 3) + o(28, 26, 20, 18, '#f09a45') + p('M12 20q16-12 32 2M10 30q18-10 36 0M20 42q-4-18 8-34M34 42q6-16-2-34', null, '#c9702a', 2.500); }

  // ---------- on a page ----------
  var FACE = '.gm .ln,.ln{fill:none;stroke:#6b3a2c;stroke-width:2.6;stroke-linecap:round}.gm .br,.br{fill:none;stroke:#c3bdd0;stroke-width:3.4;stroke-linecap:round}.gm .br.dark,.br.dark{stroke:#6e6780;stroke-width:4.5}.gm-eyes{fill:#3b2430}';
  var CSS = FACE.replace(/,\.(ln|br|br\.dark)\{/g, '{') +
    '.gm-eyes{transform-box:fill-box;transform-origin:center;animation:gy-blink 4s infinite}@keyframes gy-blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}' +
    '.gy-card{display:flex;align-items:center;gap:12px;width:100%;max-width:330px;margin:8px auto;text-align:left}.gy-face{flex:none;display:block;width:72px;height:72px}.gy-face svg{display:block;width:100%;height:100%}' +
    '.gy-says{position:relative;flex:1;min-width:0;margin:0;padding:9px 13px;border-radius:16px;background:#fff0d6;color:#4d2c45;font-size:1rem;font-weight:700;line-height:1.25;overflow-wrap:anywhere;box-shadow:0 2px 6px rgba(60,20,40,.22)}' +
    '.gy-says::before{content:"";position:absolute;left:-9px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#fff0d6;border-left:0}' +
    '.gy-choose .gy-card{max-width:none;min-height:104px}.gy-choose .gy-face{width:96px;height:96px}.gy-pick{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:12px}.gy-pick button{min-width:0;min-height:0;margin:0;padding:5px 3px 4px;border:3px solid transparent;border-radius:14px;background:#e9defa;color:#2a2470;font:inherit;cursor:pointer}.gy-pick button.on{border-color:#ff2d95;background:#ffe1ef}.gy-pick svg{display:block;width:100%}.gy-pick b{display:block;font-size:16px;font-weight:800;line-height:20px}.gy-choose .gy-name{margin:10px 0 0;font-weight:800}' +
    '.gy-rock{transform-origin:50% 100%;animation:gy-rock 3.2s ease-in-out infinite alternate}@keyframes gy-rock{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}' +
    '.gy-needle{transform-box:fill-box;transform-origin:20% 80%;animation:gy-knit .55s ease-in-out infinite alternate}.gy-needle.b{transform-origin:80% 80%;animation-delay:-.55s}@keyframes gy-knit{from{transform:rotate(-4deg)}to{transform:rotate(5deg)}}' +
    '@media (prefers-reduced-motion:reduce){.gm-eyes,.gy-rock,.gy-needle{animation:none}}';
  function face(mood) { var s = root.document.createElement('span'); s.className = 'gy-face'; s.innerHTML = G.face(mood || G.look('start')); return s; } // our own drawing only
  function card(text, mood) {
    var d = root.document.createElement('div'), t = root.document.createElement('p');
    d.className = 'gy-card'; t.className = 'gy-says'; t.textContent = text;
    d.appendChild(face(mood)); d.appendChild(t);
    return d;
  }
  function chooser(line, then) {
    var doc = root.document, d = doc.createElement('div'), top = doc.createElement('div'), row = doc.createElement('div'), name = doc.createElement('p');
    top.setAttribute('role', 'status'); row.className = 'gy-pick'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'How nice is Grandma?'); name.className = 'gy-name';
    G.tempers.forEach(function (t, i) {
      var b = doc.createElement('button');
      b.type = 'button'; b.innerHTML = G.face(G.looks[i].pick) + '<b>' + (i + 1) + '</b>'; b.setAttribute('aria-label', 'Grandma: ' + t.name);
      b.addEventListener('click', function () { var says = pick(i + 1); show(line === null ? null : says); if (then) then(); });
      row.appendChild(b);
    });
    function show(text) {
      var n = G.temper();
      if (text !== null) { top.textContent = ''; top.appendChild(card(text, G.looks[n - 1].pick)); }
      name.textContent = '👆 Your grandma: ' + G.her().name;
      [].forEach.call(row.children, function (b, i) { b.classList.toggle('on', i === n - 1); b.setAttribute('aria-pressed', i === n - 1); });
    }
    d.className = 'gy-choose'; d.appendChild(top); d.appendChild(row); d.appendChild(name); show(line);
    return d;
  }
  function picture(art, w, h) {
    var i = new root.Image();
    i.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w * 2 + '" height="' + h * 2 + '" viewBox="0 0 ' + w + ' ' + h + '"><style>' + FACE + '</style>' + art + '</svg>');
    return i;
  }
  if (root.document) { var st = root.document.createElement('style'); st.textContent = CSS; root.document.head.appendChild(st); }

  var api = { LINES: LINES, PICK: PICK, pick: pick, met: met, CHAIR: CHAIR, say: say, look: G.look, chair: chair, wool: wool, face: face, card: card, chooser: chooser, picture: picture };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Granny = api;
})(typeof self !== 'undefined' ? self : this);
