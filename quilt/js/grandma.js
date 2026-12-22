/* Grandma herself: her face (SVG, no image files) and everything she says.
 * She is sweet about good moves and just as sweet about bad ones: a mistake is
 * never the player's fault. The text has no DOM, so tests/rules.test.js reads it too.
 *
 *   Grandma.face(mood)       'calm', 'happy', 'kiss' or 'worried' -> svg string
 *   Grandma.say(kind, level) a line from SAY[kind], none twice until all are used;
 *                            'start' is the line for that level
 *   Grandma.fill(text)       puts the player's name (the one from the 🏆 board, shared by
 *                            all games) where it says {you}, or a pet name if there is none
 */
(function (root) {
  'use strict';
  var SAY = {
    // One per level: whose quilt it is.
    start: [
      'This one kept your mother warm. Mind the jam stain.',
      'For cousin Percy. His feet are always cold, poor lamb.',
      'Grandpa cut a hole in it to look out. Don’t ask.',
      'For the neighbour’s baby. Such big ears. Lovely child.',
      'Something has been nibbling. It wasn’t me this time.',
      'This one won second prize in 1962. I am over it.',
      'I sewed this on a merry-go-round, {you}.',
      'Fold it and both sides kiss. Like me and Grandpa.',
      'I count on my fingers. You may borrow them.',
      'That moth is back. I had just learned to like him.',
      'For Aunt Mabel. She will complain, but do it nicely.',
      'It goes round and round, like Grandpa when he’s lost.',
      'Do the sum, {you}. Then a biscuit. Then another one.',
      'For the vicar. No giggling while you sew.',
      'Moth again! He must have told his friends.',
      'For the cat. She already has six. She asked nicely.',
      'So many little pieces, {you}. Just like my hip.',
      'I made this during a very long phone call.',
      'More sums! Your teacher would weep with joy.',
      'The moth had seconds. Somebody likes my cooking!',
      'For the King. He hasn’t ordered it, but he looks chilly.',
      'My finest mirror quilt. I made half and got tired.',
      'One last moth. Be stern with him, but not too stern.',
      'My wedding quilt, {you}. I trust only you with it.'
    ],
    right: [
      'Oh, {you}, you clever little thing!',
      'Look at those tiny hands go!',
      'Straight on the fridge with that one!',
      '{You}! I’m ringing your mother to tell her.',
      'Better than the shop! And they have a machine.',
      'You get that from my side of the family.',
      'Perfect, {you}! Now, are you warm enough?',
      'Who’s Grandma’s little genius? {You} is!',
      'Ooh! Have a biscuit. Have the whole tin.',
      'Did you see that, Grandpa? He’s asleep. But he’s proud.',
      'Oh, {you}, I could pinch those cheeks!',
      'Don’t tell your cousins, but you’re my favourite.'
    ],
    wrong: [
      'Oh, {you}, that patch was being silly. Not you.',
      'Never mind, {you}! Here, have a bun.',
      'Did you prick your finger? Let me blow on it.',
      'Almost! I’d still hang it in a museum.',
      'You’re just hungry, poor thing. When did you last eat?',
      'That’s my fault, {you}. I breathed too loudly.',
      'Grandpa once sewed himself to the sofa. You’re doing fine.',
      'Shh, {you}. Nobody saw. Only me and the cat.',
      'It’s the light in here. Naughty lamp!',
      'So brave of you to try that one, {you}!'
    ],
    wrongMoth: [
      'That one is fine, {you}. It’s only gravy.',
      'Bless you for checking, {you}! Try another.',
      'Not that one, {you}. But what a lovely tap!',
      'That patch was always ugly, dear. Your aunt made it.',
      'The moth tricked you. He’s older than he looks.'
    ],
    win: [
      'I’m not crying, I’ve been chopping onions. For an hour. Come here!',
      'The whole street will hear about this. I’ll open the window.',
      'You must be exhausted, {you}. Feet up. I’ll bring soup.',
      'Look at that! And you did it without your mittens on.',
      'I’d give you a medal, but I only have a button. Here, a button.',
      'Such talent! You can live with me until you are fifty.'
    ],
    winMessy: [
      'A few little oopsies. That’s what makes it cosy!',
      'Mended, {you}! And I only gasped twice.',
      'Lovely! We’ll say the wobbly bits are fashion.',
      'You never gave up, {you}, my brave little potato.'
    ],
    lose: [
      'It was the cat. I saw everything. Come, have a cuddle and try again.',
      'There, there, {you}. It’s a scarf now. I always wanted a scarf.',
      'You didn’t fail, {you}. The quilt wasn’t ready for you.',
      'Hush now. I’ll warm some milk, and we’ll do it together.',
      'No tears on the wool, {you}. It shrinks. Another go?'
    ],
    late: [
      'Who put a clock in here? How rude! Take my hand, we’ll go again.',
      'Time’s up? Nonsense, {you}. That clock never liked you.'
    ],
    idle: [
      'No hurry, {you}. I’ve got until Thursday.',
      'You think so beautifully, {you}. Are you wearing a vest?',
      'Shall I peel you an orange while you think?',
      'Sit up straight, {you}. There. Gorgeous.',
      'I’d help, but I think these are Grandpa’s glasses.',
      'Take your time. The biscuits aren’t going anywhere. Well…'
    ]
  };

  var MOUTH = {
    calm: '<path d="M52 79q8 6 16 0" class="ln"/>',
    happy: '<path d="M47 76q13 18 26 0z" fill="#8c2f3f"/><path d="M49.5 78h21" stroke="#fff" stroke-width="3"/>',
    kiss: '<ellipse cx="60" cy="80" rx="4.5" ry="5" fill="#c8405a"/>',
    worried: '<ellipse cx="60" cy="81" rx="5" ry="6" fill="#8c2f3f"/>'
  };
  var SHUT = '<path d="M41 60q5-6 10 0M69 60q5-6 10 0" class="ln"/>';
  var OPEN = '<g class="gm-eyes"><circle cx="46" cy="60" r="3.6"/><circle cx="74" cy="60" r="3.6"/></g>';
  var BROW = {
    calm: '<path d="M39 45q7-4 13-1M68 44q6-3 13 1" class="br"/>',
    happy: '<path d="M39 42q7-5 13-1M68 41q6-4 13 1" class="br"/>',
    worried: '<path d="M39 46q6-6 13-7M68 39q7 1 13 7" class="br"/>'
  };
  function face(mood) {
    return '<svg class="gm ' + mood + '" viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle cx="60" cy="15" r="13" fill="#e4e1ea"/><path d="M50 12q10 8 20 0" stroke="#c3bdd0" stroke-width="2" fill="none"/>' +
      '<path d="M44 6L78 24" stroke="#d9a441" stroke-width="3"/><circle cx="43" cy="5.5" r="3.5" fill="#c44e62"/>' +
      '<path d="M8 120c2-22 20-28 52-28s50 6 52 28z" fill="#7a5aa6"/>' +
      '<path d="M30 97l30 23 30-23-12-6H42z" fill="#f7b9c4"/><path d="M30 97l30 23 30-23" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<path d="M24 62C18 30 38 20 60 20s42 10 36 42c-2 10-8 14-8 14H32s-6-4-8-14z" fill="#e4e1ea"/>' +
      '<ellipse cx="60" cy="64" rx="32" ry="33" fill="#f8d3b8"/>' +
      '<path d="M28 58c0-20 14-30 32-30s32 10 32 30c-6-12-16-19-32-19s-26 7-32 19z" fill="#f3f1f7"/>' +
      (BROW[mood] || BROW.calm) + (mood === 'happy' || mood === 'kiss' ? SHUT : OPEN) +
      '<g fill="#ffffff55" stroke="#b5762a" stroke-width="2.5"><circle cx="46" cy="60" r="11"/><circle cx="74" cy="60" r="11"/><path d="M57 58q3-3 6 0" fill="none"/></g>' +
      '<path d="M60 64q-4 6 1 7" class="ln" stroke-width="2"/>' +
      '<circle cx="38" cy="76" r="6.5" fill="#f29a9a" opacity=".7"/><circle cx="82" cy="76" r="6.5" fill="#f29a9a" opacity=".7"/>' +
      '<g class="gm-mouth">' + (MOUTH[mood] || MOUTH.calm) + '</g></svg>';
  }

  var PETS = ['sweetie', 'pumpkin', 'poppet', 'sweet pea', 'dumpling', 'lovey', 'petal', 'sugar plum'], pet = -1;
  function player() {
    try { return (root.localStorage.getItem('lb.name') || '').trim(); } catch (e) { return ''; }
  }
  // {You} is for the start of a sentence.
  function fill(text, name) {
    name = name === undefined ? player() : name;
    return text.replace(/\{(y|Y)ou\}/g, function (all, y) {
      if (name) return name;
      pet = (pet + 1 + Math.floor(Math.random() * (PETS.length - 1))) % PETS.length; // never the same twice in a row
      return y === 'Y' ? PETS[pet].charAt(0).toUpperCase() + PETS[pet].slice(1) : PETS[pet];
    });
  }

  var bags = {};
  function say(kind, level) {
    var all = SAY[kind];
    if (kind === 'start') return fill(all[(level - 1) % all.length]);
    var bag = bags[kind] || (bags[kind] = { left: [], last: '' });
    if (!bag.left.length) bag.left = all.filter(function (l) { return l !== bag.last; });
    bag.last = bag.left.splice(Math.floor(Math.random() * bag.left.length), 1)[0];
    return fill(bag.last);
  }

  var api = { SAY: SAY, PETS: PETS, face: face, say: say, fill: fill };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Grandma = api;
})(this);
