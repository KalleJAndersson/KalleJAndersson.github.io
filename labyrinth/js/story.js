/* The Labyrinth of Daedalus: the words. A gentle retelling, no monsters here. */
(function (root) {
  'use strict';

  var INTRO = [
    'Long after the wings and the long fall, old Daedalus comes home to Crete. The palace is quiet now and the labyrinth he built has crumbled into stone puzzles.',
    'Somewhere at its heart lives <b>Asterion</b>, the bull-headed boy everyone was told to fear. He is not fierce. He is lonely, and he has never once had a visitor.',
    '<b>Ariadne</b> waits at each doorway with a ball of red thread. Slide the old stones until the corridors join, so her thread can reach him.',
    'Each room you open brings olives, and olives bring the island back to life.'
  ];

  var HOW = [
    '<b>Tap a stone</b> next to an empty space (or in line with one) and it slides in. You can also swipe it.',
    'Join the corridors from <b>Ariadne</b> to <b>Asterion</b>. Lamplight flows along every joined corridor.',
    '⭐ Reach Asterion. ⭐ Light every lamp. ⭐ Do it within par. A <b>golden thread</b> if you match Daedalus\' own count.',
    'Stuck? A 🧶 thread spool shows the next move. Spools grow back while you are away.'
  ];

  var CHAPTERS = [
    { sub: 'Small rooms by the old gate. Swallows nest in the cracks.',
      tip: 'Tap a stone next to the empty space to slide it. Join the corridor from Ariadne (bottom) to Asterion\'s door.',
      page: ['The gate was the first thing I built and the first thing to fall. The swallows did not mind.', 'Ariadne says her brother hums when it rains. I did not know he could hum.'] },
    { sub: 'Bigger rooms under the olive trees. Two lamps in each.',
      tip: 'Lamps light up when their corridor joins Ariadne\'s. Light both for the second star.',
      page: ['I planted these olives the year Icarus was born. Somebody has kept them watered.', 'Lamplight runs along the stone like water. I designed it that way so nobody would be lost in the dark. I had forgotten.'] },
    { sub: 'Bronze-bolted stones that will not move. Plan around them.',
      tip: 'Stones with bronze bolts never move. Slide the others around them.',
      page: ['King Minos wanted the halls to be cruel. I bolted the stones so they would hold. Now they are just stubborn, like me.', 'Ariadne brought bread. We ate it on the steps and did not talk about the old days.'] },
    { sub: 'Tall moonlit rooms with two empty spaces and three lamps.',
      tip: 'Two empty spaces now. Either one can take a sliding stone.',
      page: ['The moon wing was meant to be a prison. It has the best view of the stars on the whole island.', 'I found a toy bull carved from olive wood in the dust. Somebody made it for him, a long time ago.'] },
    { sub: 'The last rooms. Asterion baked a honey cake to share.',
      tip: 'Carry the honey cake 🍯: the thread must pass through the stone with the cake on it.',
      page: ['He baked a cake. It is a little burnt on one side. It is the best cake I have ever eaten.', 'I built walls around him because a king told me to. Now I will spend my last years taking them down, one stone at a time.'] },
    { sub: 'Wet caves below the palace. One empty space and three lamps.',
      tip: 'Only one empty space down here, and three lamps to light.',
      page: ['Below the palace the sea has made a labyrinth of its own. It did not need plans.', 'Asterion had never seen the sea. He stood in it up to his knees and said nothing for an hour.'] },
    { sub: 'The top of the old tower. Bolts, lamps and one more cake.',
      tip: 'Everything at once: bolted stones, three lamps, and the cake 🍯 on the thread.',
      page: ['I built this tower to look at birds. I have not climbed it since Icarus.', 'Asterion carried the cake all the way up. We ate it with the swallows below us, and for once I looked down and was not afraid.'] }
  ];

  var ROOM_DONE = [
    'Asterion waves from the doorway.',
    'Asterion lowers his horns so Ariadne can pat his head.',
    'A soft "mrrooo" from deep inside. That is how he says thank you.',
    'Asterion has tied the end of the thread into a bow.',
    'He shows you a pebble he likes very much.',
    'Asterion hums. It sounds like rain on a roof.',
    'He has made a flower crown. It is slightly too small for his horns.',
    'Ariadne laughs. You have not heard her laugh before.',
    'Asterion offers you a fig. It is a very good fig.',
    'Somewhere a swallow sings back at him.'
  ];

  var ISLAND_LINES = [
    'Cicadas sing in the olive trees.',
    'The sea is calm tonight. Daedalus is mending a fishing net.',
    'Ariadne is winding thread by the window.',
    'A goat has climbed onto the workshop roof again.',
    'Someone is baking bread. The whole village smells of it.',
    'The swallows are back.',
    'Lamps are coming on along the harbour.',
    'Daedalus is sketching in his notebook. He keeps drawing wings, then rubbing them out.',
    'The owl of Athena watches from the old wall.'
  ];

  var KEEPSAKES = [
    { icon: '🪶', name: 'A grey feather', text: 'Light as nothing. Daedalus keeps it in his notebook.' },
    { icon: '🐚', name: 'A spiral shell', text: 'It looks like a tiny labyrinth. Asterion thinks so too.' },
    { icon: '🏺', name: 'A painted shard', text: 'Part of a jar with dolphins on it.' },
    { icon: '🔑', name: 'A bronze key', text: 'It fits no door. That seems right, now.' },
    { icon: '🕯️', name: 'A clay lamp', text: 'Still smells faintly of olive oil.' },
    { icon: '🐂', name: 'A toy bull', text: 'Carved from olive wood, with one ear chewed.' },
    { icon: '🍯', name: 'A honey pot', text: 'Thyme honey from the hives. Sticky.' },
    { icon: '🧿', name: 'A blue bead', text: 'For luck. Ariadne ties it to the thread.' },
    { icon: '🌿', name: 'An olive sprig', text: 'From the first tree Daedalus planted.' },
    { icon: '📜', name: 'A wax tablet', text: 'A plan of the labyrinth, crossed out and redrawn many times.' },
    { icon: '🦉', name: 'An owl pellet', text: 'The owl left it on the windowsill. It meant well.' },
    { icon: '🌙', name: 'A moonstone', text: 'Found in the Moon Wing. It glows a little at night.' },
    { icon: '🧶', name: 'The first thread', text: 'The ball Ariadne carried long ago. Almost all used up.' },
    { icon: '🌼', name: 'A flower crown', text: 'Made by Asterion, for you. It fits perfectly.' }
  ];

  var ENDING = [
    'In the last room, the thread reaches a small, tidy chamber with a bed of straw and a shelf of pebbles.',
    'Asterion is waiting with the honey cake. He has saved you the best slice.',
    'Daedalus sits down beside him. "I am sorry," he says. "I built the walls." Asterion thinks about this, and then leans his heavy head on the old man\'s shoulder.',
    'Build <b>Asterion\'s garden</b> on Crete, so he can sit in the sun. The room of the day and the night rooms will keep you company.'
  ];

  function roomLine(n) { return ROOM_DONE[n % ROOM_DONE.length]; }
  function islandLine(n) { return ISLAND_LINES[n % ISLAND_LINES.length]; }

  root.LabyrinthStory = {
    INTRO: INTRO, HOW: HOW, CHAPTERS: CHAPTERS, KEEPSAKES: KEEPSAKES, ENDING: ENDING,
    roomLine: roomLine, islandLine: islandLine
  };
})(this);
