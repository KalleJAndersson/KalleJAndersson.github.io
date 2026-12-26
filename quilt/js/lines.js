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
      'This one has squares in squares. I had a square week.',
      'For the postman. He brings bills, but he brings them kindly.',
      'I sewed this standing on my head, {you}. Briefly.',
      'Moth again! He has started wearing a little hat.',
      'No twins in this one. Your uncles were trouble enough.',
      'For the choir. They sing flat, but they sit very well.',
      'This one goes up like the price of butter, {you}.',
      'The moth is hiding among the odd ones. Very rude.',
      'I drew this one from the train. Lots of hills.',
      'For the dentist. He’s afraid of me, so be nice.',
      'Never the same twice in a row. Like my lunches, {you}.',
      'The moth went mountain climbing. Bring him down, {you}.',
      'The snail in my garden showed me this one.',
      'For the twins next door. They count each other all day.',
      'It folds like a headscarf. I folded it. I lost it.',
      'The moth is going in circles. So am I, {you}.',
      'Frames, and nobody twice. I must have been very awake.',
      'Turning AND mountains, {you}. Hold on to your hat.',
      'This one is as big as our kitchen. The old kitchen.',
      'He has eaten a hole in my logic, that moth.',
      'For Grandpa’s chair. The chair asked. Grandpa didn’t.',
      'I counted these buttons all winter, {you}. Twice.',
      'The moth’s grandmother sent him back. She’s like me.',
      'The last big one, {you}. I’ve put the good biscuits out.',
      'Four friends in a square, {you}. Then the same four again.',
      'For the bus driver. He waves. I sew. It works.',
      'The moth has learned to read. He read my recipes.',
      'For the big table. Nobody eats on it. They wouldn’t dare.',
      'Grandpa built a wall like this. It leans. So does he.',
      'I learned this from a bricklayer. He cried at the end.',
      'A moth in the wall! At least he isn’t in the jam.',
      'For my yoga class, {you}. We mostly lie down.',
      'I saw this in the bottom of a teacup. Then I drank it.',
      'For the jeweller. He offered me a ring. I wanted buttons.',
      'The moth thinks he’s rich now. Look at him strut.',
      'More sums, {you}. I brought cake to go with them.',
      'My compass quilt. I still got lost at the market.',
      'For the lighthouse keeper. He never misses a stitch.',
      'He brought his cousins, {you}. Only one of them bites.',
      'Nobody twice in a row, and it still looks tidy. Magic!',
      'Up it goes, like Grandpa on the ladder. Without the fall.',
      'My headscarf again. I found it! It was on my head.',
      'This moth went to university. Be smarter, {you}.',
      'That is the whole cupboard, {you}. Come here for a hug.',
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
    pets: ['turnip', 'doorknob', 'nincompoop', 'cabbage', 'pudding brain', 'dimwit', 'muttonhead', 'soggy biscuit', 'wet sock', 'numpty'],
    treats: ['🥿', '🍅', '🥚'],
    titles: { win: 'You cheated, {you}!', winMessy: 'Disgraceful, {you}!', lose: 'Hopeless, {you}!' },
    start: [
      'I have nine grandchildren, {you}. You’re my tenth favourite.',
      'It’s a pattern, {you}. Ask a clever person what that is.',
      'Try not to eat the thread this time, {you}.',
      'I’d ask the cat to help, but you were cheaper, {you}.',
      'Count to three, {you}. Take a break after two.',
      'Go on, {you}. Embarrass the family again.',
      'Here’s a needle, {you}. The sharp end is the clever one.',
      'I drew you a map, {you}. It says “give up” in the corner.',
      'Concentrate, {you}. Use both of your thoughts.',
      'I lowered my hopes, {you}. Then I lowered them again.',
      'The moth asked for a harder opponent, {you}.',
      'Squares, {you}. They’re like circles, but you get them wrong.'
    ],
    right: [
      'Even a blind hen finds a grain, {you}.',
      'Right? You? I’m calling a doctor.',
      'Correct. By accident, like everything you do.',
      'One right. Shall I ring the newspaper, {you}?',
      'Don’t grin, {you}. A pigeon could do that.',
      'Ugh. Now you’ll be proud. How tiresome.',
      'Correct. Quick, {you}, sit down before it wears off.',
      'Well, well. The lamp is on and somebody’s home.',
      'Right. I’ll mark the calendar, {you}. In pencil.',
      'I had money on you failing, {you}. That was my bingo money!',
      'Yes, {you}. And it only took a whole childhood.',
      'Correct. The cat owes me an apology. She said never.',
      'Stop clapping for yourself, {you}. It’s one patch.',
      'Good. Now do it again without the luck, {you}.'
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
      'A monkey would be quicker, {you}. And say thank you.',
      'I’ve seen porridge make better decisions, {you}.',
      'Your thoughts got lost, {you}. It was a short trip, too.',
      'WRONG! Even Grandpa groaned, and he’s asleep.',
      'One plus one, {you}? No, don’t guess. I’m tired.',
      'The right one was waving, {you}. You waved back and left.',
      'Did you pick that with your elbow, {you}?',
      'I’m not angry, {you}. No, wait. I am. I’m furious.',
      'If wrong were a job, {you}, you’d be the boss.',
      'Your school report was right, {you}. All of them were.',
      'I’ve had hiccups with a better plan than that.',
      'The sofa has learned more this week, {you}.',
      'Again, {you}? I’m running out of sighs.',
      'Bring me my other glasses. I want to see less of this.',
      'I told the knitting club you moved abroad, {you}.'
    ],
    wrongMoth: [
      'That’s not the moth, you daft potato!',
      'The moth is smarter than you, {you}. He finished school.',
      'WRONG! I’d swap you for the moth today, {you}.',
      'That’s a patch, {you}. Moths have wings. Write that down.',
      'The moth is waving at you, {you}. WAVING!',
      'No! He’s eating my quilt and you’re feeding him clues.',
      'He sends his thanks, {you}. He’s ordered dessert.',
      'You couldn’t find a moth in a lamp shop, {you}.'
    ],
    win: [
      'No mistakes? Who did it for you, {you}? Name them!',
      'Perfect. I hate it. Now I have to be nice for a minute.',
      'Congratulations, {you}. You’ve caught up with the toddlers.',
      'All correct? Turn out your pockets, {you}. Where’s the answer sheet?',
      'Flawless. I’ve been rude for nothing, {you}. I regret nothing.',
      'Fine, you’re back in the will, {you}. You get the spoon.',
      'I’ll tell everyone, {you}. That I did it.',
      'You’ve gone up a place, {you}. Ninth favourite. Don’t cry on me.'
    ],
    winMessy: [
      'It’s ugly, it’s crooked, and it has your name on it, {you}.',
      'Finished! The bin has been waiting, {you}.',
      'It’s done, {you}. So is my patience.',
      'I’ll hang it in the shed, {you}. Facing the wall.',
      'I’ve seen scarecrows refuse better than this.',
      'You finished, {you}. So does a cold, eventually.'
    ],
    lose: [
      'Your brain is like my sewing box, {you}. Nothing but loose buttons.',
      'I survived two floods and a goat, {you}. You are the worst.',
      'Give up, {you}. Take up something easier. Like being a rug.',
      'Maths, patterns, sewing… is there anything you CAN do, {you}?',
      'I’ll bury it in the garden, {you}. We shall never speak of this.',
      'That quilt survived a war, {you}. It did not survive you.',
      'The moth is laughing so hard that he’s dropped his sandwich.',
      'I’m writing to your teacher, {you}. To say sorry to her.',
      'Try again, {you}. I haven’t finished complaining.'
    ],
    late: [
      'Time’s up! Moss grows faster than you think, {you}.',
      'Time’s up, {you}! I’ve had shorter winters.',
      'Too late! My tea went cold, then it went on holiday.',
      'DING! That’s the clock, {you}. It gave up on you too.'
    ],
    idle: [
      'Is that you thinking, {you}? I smell burning.',
      'Hello? Is anybody in there, {you}? No. As I thought.',
      'I’ve knitted a whole sofa while you thought, {you}.',
      'Blink twice if you’ve forgotten how it works, {you}.',
      'Is the thought stuck, {you}? Shall I fetch the plunger?',
      'A snail just overtook you, {you}. He was reversing.',
      'I’ve seen paint dry with more ambition, {you}.',
      'Don’t rush, {you}. Only the whole family is waiting.',
      'Wake up, {you}! No sleeping with your eyes open.',
      'Even my cactus has done more today, {you}.'
    ]
  }];

  var api = { STORIES: STORIES, TEMPERS: TEMPERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GrandmaLines = api;
})(this);
