/*
 * The Peasant's Bargain: story text.
 * King lines appear in the speech bubble; chronicle lines go to the log.
 */
(function (root) {
  'use strict';

  var SQUARE_LINES = {
    1:  { king: 'One grain of rice? Ha! Treasurer, give the fool his grain.', log: 'The peasant beat the king at chess and asked for a strange prize: one grain on the first square, and double on each square after.' },
    2:  { king: 'Two grains. Count them carefully, so he cannot cheat me.' },
    3:  { king: 'Four grains. My parrot eats more than this.' },
    5:  { king: 'Sixteen! Shall I call the royal porters? Ha ha!' },
    8:  { king: 'A whole row of my chessboard, and still not one bowl.', log: 'The first row is full. 255 grains in all. The court laughs at the peasant.' },
    10: { king: 'Five hundred grains. A modest bowl. I am a generous king.' },
    12: { king: 'Two thousand grains? Is this a meal or a bargain?' },
    14: { king: 'Treasurer, why are you counting on your fingers?', log: 'The treasurer has started using an abacus.' },
    16: { king: 'A sack. A whole sack, for one square. Fine. Pay him without asking me.', log: 'Row two is full. The king, bored, orders his treasurer to pay each square without bothering him. (Auto-claim unlocked.)' },
    18: { king: 'Who let this peasant back into my hall?' },
    20: { king: 'Half a million grains... Treasurer? Treasurer, wake up.', log: 'Porters carry rice to the peasant\'s hut in a long line. Neighbours start bowing to him too.' },
    22: { king: 'This is a trick. A clever, horrible trick.' },
    24: { king: 'Row three is done. That cannot be right. Do the sums again!', log: 'Row three is full. The treasurer\'s sums are correct. Nobody at court is laughing now.' },
    26: { king: 'The granary is a cave. An echoing cave.' },
    28: { king: 'I gave my word in front of the whole court. A king keeps his word. Doesn\'t he?' },
    30: { king: 'Five hundred million grains. On one square.', log: 'Merchants now trade in "squares" instead of coins.' },
    32: { king: 'Half the board. HALF. And I am poorer than my cook.', log: 'Half the board is full. The peasant has received more than four billion grains. The second half is where it gets interesting.' },
    35: { king: 'The neighbouring kings write letters. They are laughing at me.' },
    38: { king: 'I tried to declare chess illegal. The court would not allow it.' },
    40: { king: 'Five rows. The rice is measured in shiploads now.', log: 'Row five is full. Rice for the peasant arrives by river barge.' },
    44: { king: 'My astronomers say there are fewer stars than grains on this square.' },
    48: { king: 'Six rows. My grandchildren will still be paying this.', log: 'Row six is full. Every granary in the realm has a painted chessboard on its door.' },
    50: { king: 'Peasant. Friend. Dearest friend. Could we... negotiate?' },
    52: { king: 'The ambassadors say the whole world grows less rice than this in a year.' },
    55: { king: 'I see chessboards when I close my eyes.' },
    56: { king: 'Seven rows. Only one left. Only one. Only... one.', log: 'Row seven is full. The last row holds more rice than all the others together, many times over.' },
    58: { king: 'Every ship on every sea is carrying rice to your hut.' },
    60: { king: 'Your hut is now the largest building in the world. Made of rice.' },
    62: { king: 'Just two more squares. You said that two squares ago. No, wait, you didn\'t. I did.' },
    63: { king: 'One. More. Square.' },
    64: { king: 'It is done. Take the crown. Take the chessboard. Take my chair.', log: 'The sixty-fourth square is filled. Eighteen quintillion grains in all, more rice than the world could grow in many centuries. The king hands over his crown.' }
  };

  var EVENTS = {
    welcome: 'A poor rice farmer has just beaten the king at chess. As a prize, he asks for rice on the chessboard: one grain on the first square, two on the second, four on the third, doubling each time. The king laughs and agrees. Each square needs a little more of the king\'s favor before he will pay it.',
    firstBow: 'You bow. The king looks pleased. Favor is how you get the king to keep paying.',
    granaryEmpty: 'The royal granary cannot pay the next square! The king will never break his word in front of the court, so you will have to make his kingdom richer. (Kingdom tab unlocked.)',
    canals: 'You pay for the first royal canal. The king is confused: why would the peasant help him?',
    province: 'With your rice, the king buys a whole province. Its rice, of course, goes on the chessboard.',
    fleet: 'A fleet sails for distant shores to buy their rice. The bargain is going global.',
    newDynasty: 'A new reign begins. Your heirs remember the trick: everything your family earns is doubled for each dynasty you have founded.',
    awayPrefix: 'While you were away'
  };

  // What a pile of rice weighs, compared with things people know.
  // tonnes is what one of each thing weighs (one grain is about 25 mg).
  var SIZES = [
    { tonnes: 5e-6,   one: 'a teaspoon of rice',        many: 'teaspoons of rice' },
    { tonnes: 7.5e-5, one: 'a bowl of rice',            many: 'bowls of rice' },
    { tonnes: 1e-3,   one: 'a bag of rice from the market', many: 'bags from the market' },
    { tonnes: 2.5e-2, one: 'a sack, all one porter can carry', many: 'full sacks' },
    { tonnes: 5e-1,   one: 'an ox cart piled high',     many: 'ox carts piled high' },
    { tonnes: 5,      one: 'an elephant',               many: 'elephants' },
    { tonnes: 150,    one: 'a blue whale',              many: 'blue whales' },
    { tonnes: 1500,   one: 'a big merchant ship, full', many: 'big merchant ships, all full' },
    { tonnes: 5e4,    one: 'a whole city\'s rice for a year', many: 'cities\' rice for a year' },
    { tonnes: 6e6,    one: 'the Great Pyramid of Giza', many: 'Great Pyramids of Giza' },
    { tonnes: 5.2e8,  one: 'the whole world\'s rice harvest for a year', many: 'years of the whole world\'s rice harvest' }
  ];

  // A short phrase like "about 12 elephants" for a pile of grains.
  function sizeIndex(grains) {
    var t = grains * 25e-9;
    var i = -1;
    while (i + 1 < SIZES.length && t >= SIZES[i + 1].tonnes * 0.7) i++;
    return i;
  }

  function roundNice(x) {
    var p = Math.pow(10, Math.floor(Math.log10(x)));
    var r = Math.round(x / p) * p;
    return r.toLocaleString('en-US');
  }

  function sizeText(grains) {
    var i = sizeIndex(grains);
    if (i < 0) return 'a pinch, not even a snack for a sparrow';
    var ratio = grains * 25e-9 / SIZES[i].tonnes;
    if (ratio < 1.5) return 'about ' + SIZES[i].one;
    return 'about ' + roundNice(ratio) + ' ' + SIZES[i].many;
  }

  // The peasant's home grows with the bargain. square = first square that brings it.
  var HOMES = [
    { square: 0,  icon: '🛖', name: 'A mud hut by the paddy' },
    { square: 8,  icon: '🏠', name: 'A cottage with a new straw roof' },
    { square: 16, icon: '🏡', name: 'A farmhouse with a vegetable garden' },
    { square: 24, icon: '🏘️', name: 'A farmhouse and a row of rice barns' },
    { square: 32, icon: '🏯', name: 'A rice merchant\'s hall' },
    { square: 40, icon: '🏰', name: 'A manor with towers, built on rice' },
    { square: 48, icon: '🏛️', name: 'A rice palace with marble steps' },
    { square: 56, icon: '🏙️', name: 'A whole city of rice barns around your palace' },
    { square: 64, icon: '👑', name: 'The royal palace. It is yours now' }
  ];

  function homeFor(claimed) {
    var h = HOMES[0];
    HOMES.forEach(function (x) { if (claimed >= x.square) h = x; });
    return h;
  }

  root.RiceStory = { SQUARE_LINES: SQUARE_LINES, EVENTS: EVENTS, SIZES: SIZES, sizeIndex: sizeIndex, sizeText: sizeText, HOMES: HOMES, homeFor: homeFor };
})(this);
