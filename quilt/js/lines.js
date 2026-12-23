/* What Grandma says, for each of her five tempers (the player picks one on the start screen).
 * Text only, no DOM. {you} becomes the player's name, or a nickname that fits the temper.
 *
 *   STORIES  one line per level, then one per extra expert level: whose quilt it is (tempers 1 to 3)
 *   TEMPERS  1 = sweetest ... 5 = meanest; each has its own lines, nicknames and titles
 *
 * The mean ones insult the player's sewing, brains and maths, always over the top.
 * Keep it that way: nothing about looks or body, no swearing, no threats. Children play too.
 */
(function (root) {
  'use strict';
  var STORIES = [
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
      'My wedding quilt, {you}. I trust only you with it.',
      'Frame in a frame in a frame. I couldn’t stop, {you}.',
      'I sewed this one while chasing a snake. Or a sock.',
      'For your uncle. He always takes away more than he adds.',
      'A moth in the frames now! He has expensive taste.',
      'I folded it in four to fit my handbag.',
      'For the baker. He pays in buns, {you}. We take buns.',
      'I had five buttons, then the cat came. That kind of sum.',
      'The moth is back, and he brought a tiny suitcase.',
      'I made this on a boat. That’s why it wobbles.',
      'For Great-Aunt Olga. She is 101 and still in a hurry.',
      'The moth’s last stand. I may even miss him, {you}.',
      'The biggest one I ever made. My knees remember it.',
      // the extra expert quilts
      'Nobody has seen this one since 1958, {you}.',
      'Even the moth got lost in here. He left a map.',
      'I did these sums during a thunderstorm.',
      'This was a present for the Queen. I kept it.',
      'He hides well, this one. He has had practice.',
      'My masterpiece, {you}. After this, you teach me.'
  ];

  var TEMPERS = [{
    id: 'sweet', name: 'Sugar-sweet', hello: 'Oh good, it’s you, {you}! Will you help me mend my quilts?',
    pets: ['sweetie', 'pumpkin', 'poppet', 'sweet pea', 'dumpling', 'lovey', 'petal', 'sugar plum'],
    treats: ['😘', '🍪', '🧁', '🩹'],
    titles: { win: 'Clever {you}!', winMessy: 'Bless you, {you}!', lose: 'Oh, {you}…' },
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
  }, {
    id: 'kind', name: 'Kind', hello: 'Hello, {you}. Could you lend me your good eyes for a while?',
    pets: ['dear', 'my dear', 'love', 'kiddo'],
    treats: ['🍬', '☕'],
    titles: { win: 'Well done, {you}!', winMessy: 'Nice work, {you}!', lose: 'Never mind, {you}' },
    right: [
      'Well spotted, {you}.',
      'That’s the one. Neat work.',
      'Lovely. It sits just right.',
      'You have a good eye, {you}.',
      'Yes! I would have picked that too.',
      'Good. I’ll put the kettle on.',
      'See? You’re getting the hang of it.'
    ],
    wrong: [
      'Not quite, {you}. Have another look.',
      'Close. Try following the row.',
      'Hmm, no. It happens to all of us.',
      'Easy mistake, {you}. I’ve made it twice.',
      'Not that one. No harm done.',
      'Unpick it and try again, {you}.',
      'Look at the neighbours. The patches, I mean.'
    ],
    wrongMoth: [
      'That one is fine, {you}. Keep looking.',
      'No, that patch belongs there.',
      'The moth is somewhere else, {you}.'
    ],
    win: [
      'Beautiful. I’ll put it on the guest bed.',
      'Not one mistake! Your grandpa would be impressed.',
      'Good as new. Thank you, {you}.'
    ],
    winMessy: [
      'All done. A little crooked, but so am I.',
      'You kept at it, {you}. That’s what counts.'
    ],
    lose: [
      'That was a tricky one, {you}. Shall we try again?',
      'Never mind. Tea first, then another go.',
      'We’ll unpick it together. It’s only thread.'
    ],
    late: ['Out of time, {you}. The clock is a little fast, I think.'],
    idle: [
      'Take the time you need, {you}.',
      'Start with one row, {you}. Then the next.',
      'I’m still here. Just resting my eyes.'
    ]
  }, {
    id: 'honest', name: 'Brutally honest', hello: 'You again, {you}. Fine. The needle goes in the cloth, not in you.',
    pets: ['kid', 'champ', 'genius', 'professor'],
    treats: ['👀', '🤷'],
    titles: { win: 'Well, well, {you}', winMessy: 'It’ll do, {you}', lose: 'Told you, {you}' },
    right: [
      'Correct. Don’t let it go to your head, {you}.',
      'Huh. That was actually right.',
      'Yes. It was also the easy one.',
      'Right. I’ve seen worse, {you}. Often yours.',
      'Good. One in a row!',
      'That fits. I’m as surprised as you are.',
      'Fine work, {you}. For a beginner. After all this time.'
    ],
    wrong: [
      'No. And I think you knew that, {you}.',
      'Bold choice. Wrong, but bold.',
      'Were you looking at the same quilt, {you}?',
      'That was a guess. I can smell a guess.',
      'It’s a pattern, {you}. Not a lottery.',
      'I’d say “nice try”, but I don’t lie.',
      'Wrong. At least you’re consistent.'
    ],
    wrongMoth: [
      'That patch is fine. Your eyes, less so.',
      'No. The moth is laughing at you, {you}.',
      'Wrong. That one’s been right since 1962.'
    ],
    win: [
      'No mistakes. Who helped you?',
      'Perfect. I had a whole speech ready for when you failed.',
      'Well done, {you}. I’ll only say it once.'
    ],
    winMessy: [
      'It’s finished. Let’s not look at it too closely.',
      'Done, {you}. The dog will love it.'
    ],
    lose: [
      'Well, {you}, that is now a very expensive rag.',
      'I’ve seen moths do less damage.',
      'You tried, {you}. I watched. It was long.'
    ],
    late: ['Time’s up, {you}. The glaciers called, they said hurry.'],
    idle: [
      'Are you thinking, {you}, or did you just stop?',
      'I’m eighty-four. Do keep that in mind.',
      'The quilt won’t blink first, {you}.'
    ]
  }, {
    id: 'grumpy', name: 'Grumpy', hello: 'Oh. It’s you, {you}. I asked for the clever grandchild.',
    pets: ['slowpoke', 'butterfingers', 'noodle', 'fusspot'],
    treats: ['🧅', '🧦'],
    titles: { win: 'About time, {you}', winMessy: 'Hmpf, {you}', lose: 'Typical, {you}' },
    start: [
      'Sit down, {you}. Don’t touch the good scissors.',
      'Another quilt, {you}. Try to stay awake this time.',
      'This one took me a year. You’ll need two.',
      'Wipe your hands, {you}. I know where they’ve been.',
      'It’s simple. So you may find it hard, {you}.',
      'Your cousin did this one in ten seconds. Just saying.'
    ],
    right: [
      'Hmpf. Even a stopped clock, {you}.',
      'Finally. I grew a new wrinkle waiting.',
      'Right. Do you want a parade?',
      'Correct. Your cousin does it with one hand.',
      'Fine. Stop smiling, {you}. There’s more.',
      'Lucky. Don’t argue, {you}. Lucky.'
    ],
    wrong: [
      'No, {you}! Did you leave your brain on the bus?',
      'The cat could do better, {you}. And she’s asleep.',
      'Wrong. Your cousin would never.',
      'I’ve met teapots with more sense, {you}.',
      'Do they not teach counting any more?',
      'That’s not a pattern, {you}. That’s an accident.',
      'Tsk. I’m telling the whole knitting club.',
      'Give me strength. And give me back that patch.'
    ],
    wrongMoth: [
      'Leave that patch alone, {you}! It’s innocent.',
      'Wrong! The moth has more talent than you.',
      'No, {you}. Glasses. Get some glasses.'
    ],
    win: [
      'All correct. I had nothing to shout at. Very disappointing.',
      'Fine, {you}. It’s good. Now get off my sofa.',
      'Don’t expect a biscuit. Your cousin ate them.'
    ],
    winMessy: [
      'Finished, {you}. I’ll tell people a goat made it.',
      'It holds together. So does chewing gum.'
    ],
    lose: [
      'I gave you a quilt, {you}. You gave me a floor cloth.',
      'And that is why your cousin gets the good china.',
      'Ruined! Sixty years of sewing, {you}, and then you.'
    ],
    late: ['Too slow, {you}! I’ve known snails with a better work ethic.'],
    idle: [
      'Any day now, {you}. I’m not getting younger.',
      'Is it broken? Not the game, {you}. You.',
      'My soup is getting cold, {you}. So is my heart.',
      'Tick tock. That’s a clock, {you}. We have those.'
    ]
  }, {
    id: 'awful', name: 'Absolutely awful', hello: 'Oh no. {You}. The slowest grandchild of them all.',
    pets: ['turnip', 'doorknob', 'nincompoop', 'cabbage', 'pudding brain', 'dimwit'],
    treats: ['🥿', '🍅', '🥚'],
    titles: { win: 'You cheated, {you}!', winMessy: 'Disgraceful, {you}!', lose: 'Hopeless, {you}!' },
    start: [
      'I have nine grandchildren, {you}. You’re my tenth favourite.',
      'It’s a pattern, {you}. Ask a clever person what that is.',
      'Try not to eat the thread this time, {you}.',
      'I’d ask the cat to help, but you were cheaper, {you}.',
      'Count to three, {you}. Take a break after two.',
      'Go on, {you}. Embarrass the family again.'
    ],
    right: [
      'Even a blind hen finds a grain, {you}.',
      'Right? You? I’m calling a doctor.',
      'Correct. By accident, like everything you do.',
      'One right. Shall I ring the newspaper, {you}?',
      'Don’t grin, {you}. A pigeon could do that.',
      'Ugh. Now you’ll be proud. How tiresome.'
    ],
    wrong: [
      'You are the slowest grandchild I have, {you}!',
      'Maths is not your thing, {you}. Nor is anything else.',
      'WRONG! Were you raised by turnips?',
      'I’ve had soup with more brains than you, {you}.',
      'You’re out of the will, {you}. I left it to the moth.',
      'Even the needle has a point, {you}. You don’t.',
      'Can you count to four, {you}? Don’t. It’ll take all day.',
      'I tell people you’re the neighbour’s, {you}.',
      'That was so stupid that my teeth fell out.',
      'A monkey would be quicker, {you}. And say thank you.'
    ],
    wrongMoth: [
      'That’s not the moth, you daft potato!',
      'The moth is smarter than you, {you}. He finished school.',
      'WRONG! I’d swap you for the moth today, {you}.'
    ],
    win: [
      'No mistakes? Who did it for you, {you}? Name them!',
      'Perfect. I hate it. Now I have to be nice for a minute.',
      'Congratulations, {you}. You’ve caught up with the toddlers.'
    ],
    winMessy: [
      'It’s ugly, it’s crooked, and it has your name on it, {you}.',
      'Finished! The bin has been waiting, {you}.'
    ],
    lose: [
      'Your brain is like my sewing box, {you}. Nothing but loose buttons.',
      'I survived two floods and a goat, {you}. You are the worst.',
      'Give up, {you}. Take up something easier. Like being a rug.',
      'Maths, patterns, sewing… is there anything you CAN do, {you}?'
    ],
    late: ['Time’s up! Moss grows faster than you think, {you}.'],
    idle: [
      'Is that you thinking, {you}? I smell burning.',
      'Hello? Is anybody in there, {you}? No. As I thought.',
      'I’ve knitted a whole sofa while you thought, {you}.',
      'Blink twice if you’ve forgotten how it works, {you}.'
    ]
  }];

  var api = { STORIES: STORIES, TEMPERS: TEMPERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GrandmaLines = api;
})(this);
