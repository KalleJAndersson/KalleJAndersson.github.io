/* Gossip on Pebble Lane: the neighbours' voices. Scripted, no AI service:
   each line is a template filled from what the game knows (your name, the hour,
   your streak, what you asked before, yesterday's case). No DOM. */
(function (root) {
  'use strict';
  var PLACE = { bakery: 'the bakery', pond: 'the duck pond', library: 'the library', allotments: 'the allotments', 'bus stop': 'the bus stop' };

  var CAST = {
    mabel: { name: 'Mabel Crumb', emoji: '👵', color: '#f3c6a8', role: 'retired baker',
      hello: ['Oh, {you}! Come in, petal, the kettle\'s just boiled.', 'Good {time}, {you}. Have you heard about {item}? Terrible business.', 'There you are, {you}. Sit down, I\'ve got gossip and shortbread.'],
      back: ['Back again, petal? I knew you couldn\'t keep away.', 'You\'ve got that look, {you}. More questions, is it?'],
      streak: ['{streak} days in a row you\'ve cracked it, {you}. The whole lane is talking!'],
      where: ['Me? I was at {place}, petal, minding my own business. Mostly.', 'I popped down to {place}. You can ask anyone.'],
      seenAt: ['Now, I did see {who} at {place}. Don\'t say I told you.', 'Between us, {who} was at {place}. I saw with my own eyes.'],
      seenNot: ['Well, {who} certainly wasn\'t at {place}, whatever they tell you.', '{who}? Not at {place}, petal. I\'d have noticed.'],
      again: ['I\'ve told you once, petal. My memory\'s fine, is yours?', 'Same as before, love. Write it down this time.'],
      mood: ['Flour in my hair and a bunion on my toe, but mustn\'t grumble.', 'Cheerful as a scone, {you}. It\'s {day}, scone day.', 'Tired, petal. I was up at five, old habits.'],
      gossip: ['{who}? Lovely, but never returns a casserole dish.', 'Don\'t get me started on {who}. Actually, do. Pull up a chair.', '{who} has been very quiet this week. Suspiciously quiet.'],
      wronged: ['Me?! After all the buns I\'ve given you? Well I never.', 'I\'ll pretend I didn\'t hear that, {you}.'],
      confess: ['Oh, fiddlesticks. Yes. It was me. I only wanted to look at {item} a little longer.'],
      after: ['Clever you, {you}. Same time tomorrow?', 'The lane is safe again. Have a scone.'] },
    otto: { name: 'Otto Finch', emoji: '🎣', color: '#a9c7d8', role: 'grumpy fisherman',
      hello: ['Hmph. {you}. What now?', 'Morning. Or {time}. Whatever. Fish aren\'t biting.', 'If this is about {item}, be quick. Tide\'s turning.'],
      back: ['You again.', 'Hmph. Forgot something?'],
      streak: ['{streak} days. Not bad. For a landlubber.'],
      where: ['{place}. All {time}. Ask the ducks.', 'I was at {place}. Where else.'],
      seenAt: ['Saw {who} at {place}. Didn\'t wave.', '{who}. At {place}. That\'s all I\'m saying.'],
      seenNot: ['{who} wasn\'t at {place}. I\'d have heard the chatter.', 'Not {who}. Not at {place}. Nope.'],
      again: ['Already told you. Don\'t make me say it twice.', 'Same answer. Fish have better memories.'],
      mood: ['Cold. Wet. Normal.', 'Caught a boot this morning. Good boot, though.', 'Fine. Stop asking.'],
      gossip: ['{who}? Talks too much.', '{who} owes me a worm. Long story.', 'Never trusted {who}\'s umbrella. Too cheerful.'],
      wronged: ['Me? Pfft. Go bother a heron.', 'Wrong, detective. Very wrong.'],
      confess: ['...Fine. I took {item}. Don\'t tell the ducks.'],
      after: ['Hmph. Good work. Don\'t let it go to your head.', 'Case closed. Now let me fish.'] },
    pip: { name: 'Pip Tumble', emoji: '🧒', color: '#f6e08f', role: 'nine and three quarters',
      hello: ['{you}!! Are you a REAL detective? Is it about {item}?', 'HI {you}! I found a beetle! Do you want to see? Later? OK!', 'Good {time}!! I\'m being a spy today.'],
      back: ['You came BACK! Am I helping?', 'Ooh, more questions! I LOVE questions.'],
      streak: ['{streak} days?! You\'re basically a superhero, {you}!'],
      where: ['I was at {place}! I was doing very important stuff.', '{place}! Mum said I had to stay there. Mostly I did.'],
      seenAt: ['I SAW {who} at {place}! I wrote it in my spy book!', '{who} was at {place}! I\'m a really good spy.'],
      seenNot: ['{who} wasn\'t at {place}, I checked! Twice!', 'NOT {who}. Not at {place}. Pinky promise.'],
      again: ['You asked that already, silly! Do you need my spy book?', 'Same as before!! Are you testing me?'],
      mood: ['SO good. I had cake for breakfast. Don\'t tell.', 'Bit bored. Can I be your sidekick?', 'Happy! It\'s {day}! {day}s are the best.'],
      gossip: ['{who} is nice but smells like cabbage.', '{who} told me a secret but I can\'t tell you. It\'s about socks.', 'I think {who} is secretly a pirate.'],
      wronged: ['WHAT?! I didn\'t! I\'m nine and three quarters!', 'That\'s so unfair! I\'m telling Mum.'],
      confess: ['I\'m sorry!! I took {item}. I wanted to put it in my museum.'],
      after: ['You solved it!! Can I have your autograph?', 'Best. Detective. EVER.'] },
    rosa: { name: 'Rosa Velvet', emoji: '💃', color: '#e8a9c4', role: 'retired actress',
      hello: ['{you}, darling! Have you come to hear my side of the story?', 'Ah, the detective arrives! Good {time}, darling.', '{item}, gone! It\'s like the second act of a tragedy.'],
      back: ['Darling, you can\'t stay away. They never can.', 'An encore! How flattering.'],
      streak: ['{streak} days, darling! A long run, like my Lady Macbeth.'],
      where: ['I was at {place}, darling, rehearsing my sighs.', 'At {place}. Every eye on me, naturally.'],
      seenAt: ['{who} at {place}, darling. I never forget a face.', 'I spotted {who} at {place}. Dressed dreadfully.'],
      seenNot: ['{who} at {place}? Never, darling. Not a chance.', 'I\'d stake my last bouquet: {who} wasn\'t at {place}.'],
      again: ['Darling, I don\'t do repeats. But fine, just this once.', 'As I said, darling. Do keep up.'],
      mood: ['Radiant, darling. As ever.', 'A touch melancholy. It\'s a {day} sort of feeling.', 'Fabulous. I found a new hat.'],
      gossip: ['{who}? A supporting role in life, darling.', '{who} once borrowed my feather boa. Never the same since.', 'Oh, {who} is a dear. A dull dear.'],
      wronged: ['Me?! The scandal! The outrage! The... no, darling, wrong.', 'I shall faint. Later. You\'re wrong.'],
      confess: ['Curtain down, darling. I took {item}. It was a prop for my comeback.'],
      after: ['Bravo, darling! Bravo!', 'What a finale. Take a bow, {you}.'] },
    wendell: { name: 'Wendell Page', emoji: '📚', color: '#c7b8e0', role: 'librarian',
      hello: ['Good {time}, {you}. Please keep your voice down. Habit.', 'Ah. You\'re investigating {item}. I have notes.', 'Welcome. I have catalogued every rumour on the lane.'],
      back: ['Returning so soon? Unlike most of my books.', 'Ah, a second consultation. Very thorough.'],
      streak: ['{streak} consecutive days. Statistically remarkable, {you}.'],
      where: ['I was at {place}. Precisely. I have a receipt.', 'Technically I was at {place} the entire time.'],
      seenAt: ['I observed {who} at {place}. Noted in pencil.', 'For the record: {who}, {place}. Unambiguous.'],
      seenNot: ['{who} was not at {place}. I am never wrong about these things.', 'I can confirm {who} was absent from {place}.'],
      again: ['As previously stated. Page two of your notes, I believe.', 'I repeat myself only for overdue fines.'],
      mood: ['Adequate. The new atlas came in.', 'Mildly vexed. Someone dog-eared a dictionary.', 'Content. It\'s {day}. Quiet day.'],
      gossip: ['{who} has three overdue books. I say no more.', '{who}? Uses bus tickets as bookmarks.', '{who} is reliable. Mostly. Punctuation aside.'],
      wronged: ['Incorrect. I will be filing a complaint.', 'That is a factual error, {you}.'],
      confess: ['Very well. I took {item}. It needed to be catalogued.'],
      after: ['Well reasoned, {you}. I\'ll shelve this under Solved.', 'Excellent deduction. Most satisfying.'] },
    juniper: { name: 'Juniper Moss', emoji: '🌿', color: '#b8d8a8', role: 'dreamy gardener',
      hello: ['Oh, hello {you}. The bees said you might come.', 'Good {time}. The marrows are restless today. Is it about {item}?', 'Hello, gentle detective. Mind the snails.'],
      back: ['You came back, like a perennial.', 'Oh, you again. How lovely, like rain.'],
      streak: ['{streak} days of blooming, {you}. The garden notices.'],
      where: ['I was at {place}, listening to the worms.', '{place}, I think. Time is soft when you garden.'],
      seenAt: ['{who} drifted by at {place}, like a dandelion seed.', 'I saw {who} at {place}. The sparrows saw too.'],
      seenNot: ['{who} wasn\'t at {place}. The bees would have said.', 'Not {who}, not at {place}. I\'m quite sure. Quite.'],
      again: ['I told you already, but things grow when repeated.', 'Same seed, same flower, {you}.'],
      mood: ['Peaceful. The soil smells of {day}.', 'A little wilted. Nothing tea can\'t fix.', 'Blooming, thank you for asking.'],
      gossip: ['{who} has a kind heart and muddy boots.', '{who} talks to the pigeons. So do I, but still.', 'The roses don\'t like {who}. I try not to judge.'],
      wronged: ['Oh no. No no. The bees will be so upset with you.', 'Wrong, dear. But I forgive you, like spring.'],
      confess: ['Yes... I took {item}. I wanted to plant it and see what grew.'],
      after: ['Everything is in bloom again. Thank you, {you}.', 'The bees are dancing for you.'] }
  };

  var TIMES = function (h) { return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'; };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function fill(t, ctx) {
    return t.replace(/\{(\w+)\}/g, function (m, k) { return ctx[k] !== undefined ? ctx[k] : m; });
  }
  function first(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ctx: { you, hour, weekday, streak, item, rand, used }
  function say(id, kind, ctx, extra) {
    var c = CAST[id], list = c[kind], rand = ctx.rand || Math.random;
    var used = ctx.used || {}, key = id + kind, n = list.length;
    var i = Math.floor(rand() * n);
    if (n > 1 && used[key] === i) i = (i + 1) % n; // don't say the same line twice in a row
    used[key] = i;
    var vars = Object.assign({ you: ctx.you || 'detective', time: TIMES(ctx.hour || 12), day: DAYS[ctx.weekday || 0],
      streak: ctx.streak || 0, item: ctx.item || 'it' }, extra || {});
    return first(fill(list[i], vars));
  }

  // A clue spoken in the character's voice.
  function statement(id, s, ctx) {
    if (s.p === id) return say(id, 'where', ctx, { place: PLACE[s.l] });
    return say(id, s.t === 'at' ? 'seenAt' : 'seenNot', ctx, { who: CAST[s.p].name.split(' ')[0], place: PLACE[s.l] });
  }
  // The same clue as a plain notebook line.
  function plain(s, by) {
    var who = s.p === by ? 'I' : CAST[s.p].name.split(' ')[0];
    return '"' + who + (s.t === 'at' ? ' was at ' : ' was NOT at ') + PLACE[s.l] + '"';
  }

  var api = { CAST: CAST, PLACE: PLACE, say: say, statement: statement, plain: plain, fill: fill };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PebbleTalk = api;
})(this);
