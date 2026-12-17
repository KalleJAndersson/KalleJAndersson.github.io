/* Burrow: all the content (sites, disasters, rooms, people, events).
 * Plain data, no DOM, so Node tests and the balance bot can load it.
 * Text placeholders: {a} and {b} are crew names, {you} is the prepper.
 *
 * An option is [icon, label, need, fx, text].
 *   need: rooms/skills it needs and supplies it uses up, e.g. {room:'filter', power:1, parts:2}
 *   fx:   what happens (see applyFx in rules.js). {roll:p, win:{...}, lose:{...}} for luck,
 *         roll:'talk' uses the crew's best peacemaker.
 */
(function (root) {
  'use strict';

  var SKILLS = {
    cook:      { icon: '🍳', name: 'Cook',       desc: 'Makes food go further and lifts spirits.' },
    medic:     { icon: '🩺', name: 'Medic',      desc: 'Heals the sick and saves medicine.' },
    fixer:     { icon: '🔧', name: 'Fixer',      desc: 'Repairs broken rooms, keeps power on.' },
    grower:    { icon: '🌱', name: 'Grower',     desc: 'Grows far more food.' },
    teacher:   { icon: '📚', name: 'Teacher',    desc: 'Teaches skills, keeps minds busy.' },
    peacemaker:{ icon: '🕊️', name: 'Peacemaker', desc: 'Calms arguments, brings people together.' }
  };

  // compat with the same trait: +1, except where noted in SAME.
  var TRAITS = {
    cheerful: { icon: '😄', name: 'Cheerful',   desc: 'Lifts everyone a little.' },
    grumpy:   { icon: '😠', name: 'Grumpy',     desc: 'Brings the mood down a little.' },
    tidy:     { icon: '🧹', name: 'Tidy',       desc: 'Hates mess.' },
    messy:    { icon: '🧦', name: 'Messy',      desc: 'Socks everywhere.' },
    owl:      { icon: '🦉', name: 'Night owl',  desc: 'Up all night, clashes with early birds.' },
    lark:     { icon: '🐓', name: 'Early bird', desc: 'Up at dawn, clashes with night owls.' },
    worrier:  { icon: '😟', name: 'Worrier',    desc: 'Takes scary days hard.' },
    joker:    { icon: '🤡', name: 'Joker',      desc: 'Jokes help, unless you are grumpy.' },
    loner:    { icon: '🎧', name: 'Loner',      desc: 'Needs quiet. Crowds hurt.' },
    chatty:   { icon: '💬', name: 'Chatty',     desc: 'Loves company. Great host.' }
  };
  var CLASH = [['tidy', 'messy', -2], ['owl', 'lark', -2], ['loner', 'chatty', -2], ['grumpy', 'joker', -2],
    ['grumpy', 'cheerful', -1], ['worrier', 'joker', 1], ['cheerful', 'worrier', 1], ['loner', 'tidy', 1],
    ['chatty', 'joker', 1], ['grumpy', 'loner', 1], ['messy', 'joker', 1], ['lark', 'tidy', 1]];
  var SAME = { grumpy: -1, worrier: -1, loner: 0 };

  var NAMES = ['Ada', 'Bo', 'Cleo', 'Dev', 'Elin', 'Femi', 'Gus', 'Hana', 'Ivo', 'Juno', 'Kai', 'Lena', 'Milo', 'Nora',
    'Omar', 'Pia', 'Quinn', 'Rosa', 'Sami', 'Tove', 'Uma', 'Vik', 'Wren', 'Yara', 'Zeke', 'Aki', 'Bea', 'Cass', 'Dina',
    'Esko', 'Fay', 'Hugo', 'Iris', 'Jon', 'Kira', 'Leo', 'Maja', 'Nils', 'Otto', 'Pax', 'Ruth', 'Saga', 'Theo', 'Vera'];
  var FACES = { adult: ['👩', '👨', '🧑', '🧔', '👱‍♀️', '👩‍🦰', '👨‍🦱', '🧑‍🦱', '👨‍🦰', '👱', '👩‍🦱', '🧑‍🦰'],
    kid: ['👧', '👦', '🧒'], elder: ['👵', '👴', '🧓', '👩‍🦳', '👨‍🦳'] };
  var YOU_FACES = ['🧑', '👩', '👨', '🧔', '👩‍🦰', '👨‍🦱', '👱‍♀️', '🧑‍🦱', '👵', '👴'];

  // Where you dig. Each place changes money, digging, supplies and which disasters are likely.
  var SITES = [
    { id: 'forest', icon: '🌲', name: 'Forest hill', desc: 'Soft soil, good foraging.', money: 900, dig: 50,
      forage: { food: 2, fuel: 2, parts: 0 }, rain: 1, cold: 0, seeds: 0, neighbours: 1,
      weights: { ash: 1, solar: 1, flood: 0.6, flu: 1, freeze: 1.2, heat: 1.2, quake: 0.8, meteor: 1 } },
    { id: 'city', icon: '🏙️', name: 'City basement', desc: 'More money, hard concrete, many neighbours.', money: 1250, dig: 90,
      forage: { food: 1, fuel: 1, parts: 2 }, rain: 0, cold: 0, seeds: 0, neighbours: 2,
      weights: { ash: 1, solar: 1.4, flood: 1, flu: 1.6, freeze: 0.8, heat: 1.2, quake: 1, meteor: 0.8 } },
    { id: 'island', icon: '🏝️', name: 'Little island', desc: 'Fish and rain, but storms and floods.', money: 950, dig: 60,
      forage: { food: 3, fuel: 0, parts: 1 }, rain: 2, cold: 0, seeds: 1, neighbours: 0.5,
      weights: { ash: 0.8, solar: 1, flood: 2, flu: 0.6, freeze: 0.6, heat: 1, quake: 1, meteor: 1 } },
    { id: 'mountain', icon: '⛰️', name: 'Mountain cave', desc: 'Easy digging in caves, cold nights.', money: 850, dig: 35,
      forage: { food: 1, fuel: 2, parts: 1 }, rain: 1, cold: 1, seeds: 0, neighbours: 0.5,
      weights: { ash: 1.4, solar: 1, flood: 0.3, flu: 0.8, freeze: 1.6, heat: 0.6, quake: 1.4, meteor: 1 } },
    { id: 'farm', icon: '🚜', name: 'Old farm', desc: 'Seeds and fields, less money.', money: 750, dig: 55,
      forage: { food: 2, fuel: 1, parts: 1 }, rain: 1, cold: 0, seeds: 4, neighbours: 1,
      weights: { ash: 1, solar: 1, flood: 1, flu: 1, freeze: 1, heat: 1.6, quake: 0.8, meteor: 1 } }
  ];

  // Rooms. power: how much power it needs to work. One of each unless multi.
  var ROOMS = {
    bunks:   { icon: '🛏️', name: 'Bunk room',   cost: 90,  multi: true, desc: 'Beds for 3. Crowding hurts mood.' },
    pantry:  { icon: '🥫', name: 'Pantry',      cost: 70,  multi: true, desc: 'Stores 14 more food.' },
    tank:    { icon: '💧', name: 'Water tank',  cost: 90,  multi: true, power: 1, desc: 'Stores 14 more water. With power it makes 3 water a season.' },
    gen:     { icon: '⚡', name: 'Generator',   cost: 150, multi: true, desc: 'Turns 1 fuel a season into 3 power.' },
    garden:  { icon: '🌿', name: 'Grow room',   cost: 130, multi: true, power: 1, desc: 'Lets one grower make food underground.' },
    infirmary:{ icon: '🏥', name: 'Infirmary',  cost: 110, desc: 'Healing works twice as well.' },
    workshop:{ icon: '🔧', name: 'Workshop',    cost: 100, desc: 'Fixers repair twice as much and make spare parts.' },
    common:  { icon: '🛋️', name: 'Common room', cost: 80,  desc: 'Better mood and friendships.' },
    nook:    { icon: '🎧', name: 'Quiet nook',  cost: 60,  desc: 'Softens arguments. Loners love it.' },
    filter:  { icon: '🌬️', name: 'Air filter',  cost: 120, power: 1, desc: 'Clean air against ash, dust and germs.' },
    radio:   { icon: '📻', name: 'Radio room',  cost: 80,  desc: 'Rules out one disaster a week. Finds friends later.' },
    library: { icon: '📚', name: 'Library',     cost: 70,  desc: 'Teaching and learning twice as fast.' },
    shield:  { icon: '🧲', name: 'Faraday cage', cost: 60, desc: 'Keeps electronics safe from a solar storm.' },
    pump:    { icon: '🚰', name: 'Sump pump',   cost: 60,  desc: 'Pumps out flood water.' },
    braces:  { icon: '🧱', name: 'Steel braces', cost: 80, desc: 'Holds the bunker together in a quake.' },
    stove:   { icon: '🔥', name: 'Wood stove',  cost: 70,  desc: 'Saves 1 fuel a season when it is cold.' },
    cooler:  { icon: '🧊', name: 'Cool cellar', cost: 70,  desc: 'Keeps people cool in a heat wave.' },
    playroom:{ icon: '🧸', name: 'Playroom',    cost: 60,  desc: 'Kids are happier and so is everyone else.' }
  };
  var ROOM_ORDER = ['bunks', 'pantry', 'tank', 'gen', 'garden', 'infirmary', 'workshop', 'common', 'nook', 'filter',
    'radio', 'library', 'shield', 'pump', 'braces', 'stove', 'cooler', 'playroom'];

  // Things to buy in the prep phase.
  var SHOP = [
    { id: 'food',  icon: '🥫', name: 'Rice, beans and tins', unit: 'about 450 person-days', cost: 60, give: { food: 5 } },
    { id: 'water', icon: '💧', name: 'Water barrels', unit: 'about 1,350 litres', cost: 35, give: { water: 5 } },
    { id: 'fuel',  icon: '⛽', name: 'Diesel jerrycans', unit: '4 cans, 80 litres', cost: 50, give: { fuel: 4 } },
    { id: 'meds',  icon: '💊', name: 'First aid and medicines', unit: '3 kits', cost: 60, give: { meds: 3 } },
    { id: 'parts', icon: '🔩', name: 'Spare parts and tools', unit: '3 boxes', cost: 55, give: { parts: 3 } },
    { id: 'seeds', icon: '🌱', name: 'Heirloom seeds', unit: '2 tins', cost: 30, give: { seeds: 2 } }
  ];

  // Jobs in the aftermath.
  var JOBS = {
    rest:   { icon: '😴', name: 'Rest',    desc: 'Get healthy and happy again.' },
    cook:   { icon: '🍳', name: 'Cook',    desc: 'Food goes further, everyone smiles.' },
    grow:   { icon: '🌱', name: 'Grow',    desc: 'Food from a grow room (or fields up top).' },
    fix:    { icon: '🔧', name: 'Fix',     desc: 'Repairs a broken room. Makes power with a workshop.' },
    heal:   { icon: '🩺', name: 'Heal',    desc: 'Heals the crew.' },
    teach:  { icon: '📚', name: 'Teach',   desc: 'Helps learners, keeps minds busy.' },
    learn:  { icon: '🧠', name: 'Learn',   desc: 'Slowly learn a new skill.' },
    host:   { icon: '🕊️', name: 'Host',    desc: 'Game nights and talks. Friendships grow.' },
    forage: { icon: '🎒', name: 'Forage',  desc: 'Search outside for food, fuel and parts.', surface: true },
    build:  { icon: '🏗️', name: 'Rebuild', desc: 'Work on a project with the neighbours.', surface: true }
  };
  var JOB_ORDER = ['rest', 'cook', 'grow', 'fix', 'heal', 'teach', 'learn', 'host', 'forage', 'build'];

  // Projects you build up top with the neighbours once it is safe.
  var PROJECTS = [
    { id: 'well',    icon: '🪣', name: 'Village well',  work: 5,  cost: { parts: 2 },          desc: '+3 water every season.' },
    { id: 'fields',  icon: '🌾', name: 'Shared fields', work: 6,  cost: { seeds: 3 },          desc: 'Growers make 2 more food up top.' },
    { id: 'market',  icon: '🧺', name: 'Swap market',   work: 5,  cost: { food: 3 },           desc: 'Trade one supply for another each season.' },
    { id: 'school',  icon: '🏫', name: 'Little school', work: 7,  cost: { parts: 2 },          desc: 'Learning is faster, kids are happy.' },
    { id: 'clinic',  icon: '🏥', name: 'Clinic',        work: 7,  cost: { meds: 2, parts: 1 }, desc: 'Everyone heals 8 a season.' },
    { id: 'windmill',icon: '🌬️', name: 'Windmill',      work: 8,  cost: { parts: 4 },          desc: '+3 power without fuel.' },
    { id: 'bridge',  icon: '🌉', name: 'New bridge',    work: 8,  cost: { parts: 3 },          desc: 'Foraging finds more. Neighbours visit.' },
    { id: 'festival',icon: '🎉', name: 'Harvest festival', work: 6, cost: { food: 6 },         desc: 'A party for the whole valley.' }
  ];

  // Generic surface-ish events, used in every disaster. Day 3 of the disaster always has neighbours.
  var NEIGHBOURS = [
    { icon: '🚪', text: 'Someone bangs on the hatch. The {fam} family from down the road, cold and frightened.',
      opts: [
        ['🤗', 'Let them in', {}, { join: 2, kind: 2, trust: 4 }, 'Two more people. It is crowded.'],
        ['🥫', 'Give them supplies', { food: 3, water: 3 }, { kind: 1, trust: 2 }, 'They thank you and head for the rescue camp.'],
        ['🔒', 'Keep the hatch shut', {}, { mood: -8, trust: -6, kind: -1 }, 'Nobody talks much tonight.']
      ] },
    { icon: '👵', text: 'An old neighbour, {old}, waves at the camera. "I can teach and I don\'t eat much!"',
      opts: [
        ['🤗', 'Let them in', {}, { join: 1, joinKind: 'elder', kind: 2, trust: 3 }, 'They bring a bag of tinned food and a lifetime of know-how.'],
        ['💊', 'Pass out medicine', { meds: 1 }, { kind: 1 }, 'They walk on to the church hall shelter.'],
        ['🔒', 'Keep the hatch shut', {}, { mood: -6, trust: -5, kind: -1 }, 'The crew goes quiet.']
      ] },
    { icon: '🐕', text: 'A muddy dog scratches at the hatch. Behind it a teenager shouts: "Please, I can\'t find my parents!"',
      opts: [
        ['🤗', 'Let both in', {}, { join: 1, joinKind: 'teen', pet: 1, kind: 2, mood: 6, decor: 'dog' }, 'A teen and a dog join you.'],
        ['🐕', 'Just the dog', {}, { pet: 1, mood: 4, trust: -2, decor: 'dog' }, 'The dog moves in. The teen goes to find their family.'],
        ['🥫', 'Give food, keep shut', { food: 2 }, { kind: 1 }, 'They go on towards town.']
      ] }
  ];

  // Disasters. Each has rumours, weekly scout clues, day events (5 are drawn each run) and extra aftermath events.
  var DISASTERS = [
    { id: 'ash', icon: '🌋', name: 'Ash winter', desc: 'A supervolcano erupts far away. Ash falls for weeks and the sky stays dark and cold.',
      surface: 8, cold: 1, dust: 1, growUpFrom: 10,
      facts: ["Volcanic ash is not soft like smoke. It is sharp, gritty and heavier than it looks.", "Wet ash on a roof can weigh as much as wet concrete.", "Ash wears out engines fast. Air filters need changing often."],
      rumours: ['The sunsets look strangely red this week.', 'Little earthquakes keep shaking a far-off mountain.', 'A geologist on TV looks worried.', 'Birds are flying south early.'],
      days: [
        { icon: '🌫️', text: 'Ash falls like grey snow. It is tiny shards of rock and glass, and it gets in through every vent.', opts: [
          ['🌬️', 'Run the air filter', { room: 'filter', power: 1 }, {}, 'The HEPA filter catches it. The air inside stays clean.'],
          ['🩹', 'Tape the vents', { parts: 1 }, { health: -5 }, 'Duct tape and plastic sheeting. A few coughs, nothing worse.'],
          ['😷', 'Wet cloths over faces', {}, { health: -15, mood: -5 }, 'Wet cloth is not a mask. Everyone coughs through the night.']] },
        { icon: '🥶', text: 'The ash cloud blocks the sun. The temperature drops a few degrees every day.', opts: [
          ['🔥', 'Light the wood stove', { room: 'stove', fuel: 1 }, { mood: 4 }, 'The stove holds the main room at 16°C.'],
          ['⛽', 'Burn extra fuel', { fuel: 2 }, {}, 'The heaters run. The fuel gauge drops fast.'],
          ['🧣', 'Huddle together', {}, { health: -8, rel: 4 }, 'Sleeping bags, hats, everyone in one room. Cold, but it works.']] },
        { icon: '⚡', text: 'Ash got past the air intake. The generator coughs and loses power.', opts: [
          ['🔧', 'Fixer cleans it', { skill: 'fixer' }, {}, 'Intake cleaned, air filter swapped. It runs smoothly again.'],
          ['🔩', 'Fit a new air filter', { parts: 2 }, {}, 'A spare filter from the box. Running again.'],
          ['🤞', 'Hope it holds', {}, { roll: 0.4, win: { t: 'It keeps running, for now.' }, lose: { brk: 'gen', t: 'The engine seizes. The generator needs a repair.' } }, '']] },
        { icon: '🤧', text: '{a} has a bad cough from the ash.', opts: [
          ['🏥', 'Infirmary bed', { room: 'infirmary' }, { a: 4 }, 'Oxygen, rest and clean air. {a} recovers.'],
          ['💊', 'Give medicine', { meds: 1 }, {}, 'An inhaler and cough medicine help.'],
          ['🍵', 'Rest and hot drinks', {}, { ha: -25 }, '{a} is in bed for a week with a chest infection.']] },
        { icon: '🏚️', text: 'Wet ash weighs as much as concrete. The roof hatch creaks under the load.', opts: [
          ['🧱', 'Steel braces hold', { room: 'braces' }, {}, 'The steel takes the load.'],
          ['🧹', 'Shovel it off', {}, { health: -6, rel: 3 }, 'Four hours with shovels, masks on. Sore backs all round.'],
          ['🔩', 'Prop it with parts', { parts: 2 }, {}, 'Timber props and steel plate. It holds.']] },
        { icon: '🌑', text: 'A week without daylight. People sleep badly and snap at each other.', opts: [
          ['🛋️', 'Movie night', { room: 'common', power: 1 }, { mood: 10, rel: 3 }, 'Two films on the laptop. For a few hours, nobody thinks about the ash.'],
          ['📚', 'Read aloud', { room: 'library' }, { mood: 6 }, 'An old paperback, read aloud a chapter a night.'],
          ['😶', 'Sit it out', {}, { mood: -10 }, 'A long, grey week.']] }
      ],
      after: [
        { icon: '🌫️', text: 'Ash has clogged the air filter again.', opts: [
          ['🔩', 'Fit a new filter', { parts: 1 }, {}, 'Clean air again.'],
          ['🔧', 'Fixer cleans the old one', { skill: 'fixer' }, {}, 'Vacuumed, washed and dried. It works, almost like new.'],
          ['😷', 'Live with it', {}, { health: -10 }, 'A dry cough goes round all season.']] }
      ] },

    { id: 'solar', icon: '☀️', name: 'Solar storm', desc: 'A huge solar flare burns out power grids and electronics across the continent.',
      surface: 3, fry: 1, growUpFrom: 4,
      facts: ["In 1859 the Carrington solar storm set telegraph lines on fire.", "A metal box with a closed lid (a Faraday cage) shields electronics from the pulse.", "Without power, freezers start to thaw within a day or two."],
      rumours: ['Northern lights were seen way down south!', 'Phones keep losing signal for a few seconds.', 'Scientists talk about sunspots the size of planets.', 'A satellite stopped working.'],
      days: [
        { icon: '🌌', text: 'The night sky glows green and red. Then the grid goes down and everything with a chip in it dies.', opts: [
          ['🧲', 'The Faraday cage saved them', { room: 'shield' }, {}, 'The spare generator controller and radio were in the metal cage. They work.'],
          ['🔩', 'Rewire with spares', { parts: 3 }, { fix: 'gen' }, 'Burnt regulator out, spare in. Power is back.'],
          ['🕯️', 'Candles and torches', {}, { brk: 'gen', mood: -5 }, 'The generator\'s electronics are burnt out.']] },
        { icon: '📵', text: 'No phones, no internet. {a} cannot reach family in another city.', opts: [
          ['📻', 'Try the radio', { room: 'radio' }, { roll: 0.6, win: { a: 15, comm: 1, t: 'A ham radio operator answers. The town hall is a shelter now.' }, lose: { a: -4, t: 'Only static.' } }, ''],
          ['🕊️', 'Sit and talk', {}, { a: 6, ta: 8 }, '{a} talks for an hour. It helps a little.'],
          ['💼', 'Keep {a} busy', {}, { a: -4 }, 'Busy hands, but still worried.']] },
        { icon: '🚰', text: 'The electric well pump died with the grid.', opts: [
          ['🔧', 'Build a hand pump', { skill: 'fixer', parts: 1 }, {}, 'A hand pump on the well head. Slow, but it works.'],
          ['💧', 'Use the tank', { water: 3 }, {}, 'You draw on the stored water.'],
          ['🪣', 'Ration water', {}, { health: -8, mood: -6 }, 'Two litres a day each. Headaches and short tempers.']] },
        { icon: '🧊', text: 'The freezer is thawing. The meat will spoil in two days.', opts: [
          ['🍳', 'Cook a big feast', { skill: 'cook' }, { mood: 12, rel: 4 }, 'Everything cooked and eaten or canned. A big dinner, nothing wasted.'],
          ['🧊', 'Cool cellar', { room: 'cooler' }, {}, 'Moved to the cool cellar. It keeps a week longer.'],
          ['🗑️', 'Throw out what spoils', {}, { food: -4 }, 'Bags of spoiled food go out.']] },
        { icon: '🚗', text: 'Modern cars stopped dead on the road. People walk past, unsure where to go.', opts: [
          ['🗺️', 'Show them the way', {}, { kind: 1, comm: 1, health: -3 }, 'You walk them to the school, which has opened as a shelter.'],
          ['🥤', 'Hand out water', { water: 2 }, { kind: 1 }, 'Bottles of water handed out at the gate.'],
          ['🔒', 'Stay inside', {}, { trust: -2 }, 'You stay in. Some of the crew are uneasy about it.']] },
        { icon: '🔦', text: 'The batteries are running out. The dark wears on everyone.', opts: [
          ['🔧', 'Build a crank charger', { skill: 'fixer' }, { mood: 5 }, 'A bicycle wheel and a car alternator. Light again.'],
          ['⛽', 'Run the generator', { power: 1, fuel: 1 }, {}, 'Lights on for the evening.'],
          ['👻', 'Early nights', {}, { mood: -3, rel: 3 }, 'Long nights in the dark.']] }
      ],
      after: [
        { icon: '🌌', text: 'A smaller solar storm is forecast on the radio.', opts: [
          ['🧲', 'Put the radio in the cage', { room: 'shield' }, {}, 'Safe in the cage.'],
          ['🔌', 'Unplug everything', {}, { mood: -3 }, 'Everything unplugged. A dark evening, but nothing breaks.'],
          ['🤞', 'Ignore it', {}, { roll: 0.5, win: { t: 'Nothing happens.' }, lose: { brk: 'radio', t: 'The radio is burnt out.' } }, '']] }
      ] },

    { id: 'flood', icon: '🌊', name: 'Great flood', desc: 'Weeks of rain. The river bursts its banks and the valley becomes a lake.',
      surface: 5, wet: 1, growUpFrom: 6,
      facts: ["Just 15 cm of fast-moving water can knock an adult off their feet.", "Flood water often carries sewage. Boil or filter all drinking water.", "Damp walls grow mould within a few days."],
      rumours: ['The river is higher than anyone remembers.', 'The weather service warns of rain, rain and more rain.', 'Frogs everywhere this week!', 'The dam keeper sounds nervous on the radio.'],
      days: [
        { icon: '🌧️', text: 'Ground water rises. It seeps under the hatch and runs down the stairs.', opts: [
          ['🚰', 'Sump pump on', { room: 'pump', power: 1 }, {}, 'The sump pump kicks in and keeps the floor dry.'],
          ['🪣', 'Bucket line', {}, { health: -6, rel: 5 }, 'Buckets passed hand to hand for six hours.'],
          ['😬', 'Hope it stops', {}, { brk: 'pantry', food: -4 }, 'The pantry floods. The bottom shelves are ruined.']] },
        { icon: '🟤', text: 'The well water turns brown. Flood water carries sewage.', opts: [
          ['💧', 'Use the clean tank', { room: 'tank', power: 1 }, {}, 'The tank filter and UV lamp make it safe.'],
          ['🔥', 'Boil it', { fuel: 1 }, {}, 'A rolling boil for one minute makes it safe.'],
          ['🤢', 'Drink it anyway', {}, { health: -15 }, 'Stomach bugs go round the bunker.']] },
        { icon: '⚡', text: 'Water is reaching the generator room.', opts: [
          ['🚰', 'Pump protects it', { room: 'pump' }, {}, 'The pump keeps it dry.'],
          ['🔧', 'Fixer lifts it up', { skill: 'fixer' }, { health: -3 }, 'Lifted onto concrete blocks. Safe.'],
          ['🤞', 'Hope', {}, { roll: 0.35, win: { t: 'The water stops rising a few centimetres short.' }, lose: { brk: 'gen', t: 'The generator is under water. It needs a repair.' } }, '']] },
        { icon: '🍄', text: 'Black mould grows on the damp walls.', opts: [
          ['🩺', 'Medic checks lungs', { skill: 'medic' }, {}, 'No one is ill from it yet.'],
          ['🧽', 'Scrub with bleach', {}, { mood: -4, rel: 4 }, 'Everyone scrubs walls for a day.'],
          ['🙈', 'Ignore it', {}, { health: -10, mood: -6 }, 'Coughs and itchy eyes all round.']] },
        { icon: '🛶', text: 'A family in a small inflatable boat drifts past, waving for help.', opts: [
          ['🪢', 'Throw a rope', {}, { kind: 2, comm: 1, health: -4 }, 'You pull them to the high ground.'],
          ['🥫', 'Throw them food', { food: 2 }, { kind: 1 }, 'They catch the bag and paddle on.'],
          ['👋', 'Wave back', {}, { trust: -2 }, 'They drift out of sight.']] },
        { icon: '🐀', text: 'Rats flee the flood water into your bunker.', opts: [
          ['🥫', 'Seal the pantry', { room: 'pantry', parts: 1 }, {}, 'Everything into sealed metal bins.'],
          ['🐕', 'Your dog chases them', { pet: 1 }, { mood: 5 }, 'The dog keeps them out of the pantry.'],
          ['😱', 'Chase them yourselves', {}, { food: -3, mood: -3, rel: 2 }, 'Traps and a long night. They are gone.']] }
      ],
      after: [
        { icon: '🌧️', text: 'More rain. Water on the bunker floor again.', opts: [
          ['🚰', 'Pump it out', { room: 'pump' }, {}, 'Dry again.'],
          ['🪣', 'Buckets', {}, { health: -4 }, 'Wet and tired.'],
          ['💧', 'Collect and filter it', { room: 'tank' }, { water: 4 }, 'Filtered into the tank. Free water.']] }
      ] },

    { id: 'flu', icon: '🦠', name: 'Pandemic flu', desc: 'A new flu spreads very fast. Everyone has to stay inside for months.',
      surface: 6, germs: 1, growUpFrom: 3,
      facts: ["Keeping the sick apart and the air moving slows the spread of a virus.", "Clean shared surfaces like door handles and taps every day.", "A fever above 39°C needs rest, fluids and close watching."],
      rumours: ['Lots of people are off sick at work.', 'Hand soap is sold out in the shops.', 'A new flu is in the news.', 'Schools in the next town are closing.'],
      days: [
        { icon: '🚪', text: 'The health agency says: stay home. Close the hatch now?', opts: [
          ['🔒', 'Close it now', {}, { mood: -3 }, 'Hatch closed. Nobody in, nobody out.'],
          ['🛒', 'One last shop trip', {}, { food: 4, water: 3, roll: 0.5, win: { t: 'Back with extra supplies and no symptoms.' }, lose: { hurt: 25, t: 'Extra supplies, but someone brought the virus home.' } }, ''],
          ['🌬️', 'Filter the air first', { room: 'filter', power: 1 }, { mood: 2 }, 'Filtered air and a sealed hatch.']] },
        { icon: '🤒', text: '{a} has a fever of 39°C.', opts: [
          ['🏥', 'Infirmary + medicine', { room: 'infirmary', meds: 1 }, {}, 'Fluids, fever medicine and rest. {a} recovers.'],
          ['🎧', 'Rest in the nook', { room: 'nook' }, { a: -3 }, 'Isolated in the nook. Nobody else gets ill.'],
          ['🛏️', 'Rest in the bunks', {}, { health: -12 }, 'Three more people get sick.']] },
        { icon: '🧼', text: 'Who cleans the shared surfaces and toilet every day?', opts: [
          ['📋', 'Make a rota', {}, { rel: 3, mood: -2 }, 'A rota on the wall. Fair and clean.'],
          ['🧹', 'You do it all', {}, { trust: 6, hy: -10 }, 'The crew notices. You are exhausted.'],
          ['🤷', 'Whoever feels like it', {}, { health: -6, rel: -3 }, 'Nobody does it. Germs spread.']] },
        { icon: '🥱', text: 'Cabin fever. Weeks indoors and everyone is irritable.', opts: [
          ['📚', 'Library time', { room: 'library' }, { mood: 8 }, 'Quiet reading time.'],
          ['🎲', 'Board game tournament', { room: 'common' }, { mood: 6, rel: 5 }, 'A tournament that runs for days.'],
          ['🧽', 'Chores', {}, { mood: -6 }, 'Clean, but grumpy.']] },
        { icon: '💊', text: 'The medicine supply is almost gone.', opts: [
          ['🩺', 'Medic makes it last', { skill: 'medic' }, { meds: 1 }, 'Careful dosing makes it last.'],
          ['📻', 'Trade by radio', { room: 'radio', food: 3 }, { meds: 3 }, 'A relief drop arrives at the town hall for you.'],
          ['🍵', 'Home remedies', {}, { health: -5 }, 'Honey and tea help a little.']] },
        { icon: '📞', text: '{a} hears that a close friend outside is ill.', opts: [
          ['📻', 'Send a radio message', { room: 'radio' }, { a: 8 }, 'The friend answers: "Getting better."'],
          ['🕊️', 'Comfort {a}', {}, { a: 4, ta: 6 }, 'A long talk.'],
          ['🚪', 'Let {a} go visit', {}, { roll: 0.5, win: { a: 10, t: '{a} comes back healthy.' }, lose: { ha: -30, t: '{a} comes back with the virus.' } }, '']] }
      ],
      after: [
        { icon: '🤧', text: 'A new wave of the virus reaches the bunker.', opts: [
          ['🌬️', 'Air filter', { room: 'filter', power: 1 }, {}, 'The filter and the closed hatch keep it out.'],
          ['💊', 'Medicine', { meds: 1 }, { health: -3 }, 'A mild wave.'],
          ['🛏️', 'Ride it out', {}, { health: -12 }, 'Half the crew in bed for a week.']] }
      ] },

    { id: 'freeze', icon: '❄️', name: 'Deep freeze', desc: 'The polar vortex collapses south. Months of extreme cold.',
      surface: 5, cold: 2, growUpFrom: 7,
      facts: ["Never run a generator or gas heater indoors: carbon monoxide has no smell.", "Frostbite starts on toes, fingers, ears and nose. Warm it slowly, never rub it.", "Water pipes freeze and burst first where they meet outside walls."],
      rumours: ['Arctic air is moving south, says the weather.', 'The lake froze in one night.', 'Heating oil prices are going up.', 'Geese are flying the wrong way.'],
      days: [
        { icon: '🥶', text: 'Minus 35°C outside. The cold seeps through the concrete.', opts: [
          ['🔥', 'Wood stove', { room: 'stove', fuel: 1 }, { mood: 5 }, 'The stove keeps the main room above freezing.'],
          ['⛽', 'Generator heaters', { power: 1, fuel: 2 }, {}, 'Warm, but the fuel goes fast.'],
          ['🧣', 'Every blanket', {}, { health: -12, rel: 3 }, 'Sleeping bags and hats indoors.']] },
        { icon: '🧊', text: 'The water pipe has frozen solid.', opts: [
          ['🔧', 'Fixer thaws it', { skill: 'fixer' }, {}, 'Heat tape and patience. Water flows.'],
          ['❄️', 'Melt snow', { fuel: 1 }, { water: 2 }, 'Melted snow, filtered and boiled.'],
          ['💧', 'Use stored water', { water: 3 }, {}, 'You draw on the stored water.'],
          ['🥶', 'Go thirsty for a while', {}, { health: -8, mood: -4 }, 'Thirsty days.']] },
        { icon: '⚡', text: 'The generator will not start in the cold.', opts: [
          ['🔧', 'Warm the engine', { skill: 'fixer' }, {}, 'It starts on the third try.'],
          ['🔩', 'New battery', { parts: 2 }, {}, 'A new battery. It starts.'],
          ['🤞', 'Keep trying', {}, { roll: 0.5, win: { t: 'It starts.' }, lose: { brk: 'gen', t: 'The starter motor breaks.' } }, '']] },
        { icon: '🦶', text: '{a} has frostbite on two toes after fetching snow.', opts: [
          ['🩺', 'Medic warms them', { skill: 'medic' }, {}, 'Warmed slowly in water. The toes recover.'],
          ['🏥', 'Infirmary', { room: 'infirmary' }, {}, 'Warmed in the infirmary. No lasting damage.'],
          ['🧦', 'Extra socks', {}, { ha: -20 }, 'Slow to heal. {a} limps for weeks.']] },
        { icon: '🌨️', text: 'Two metres of snow bury the hatch.', opts: [
          ['🧱', 'Braces hold the weight', { room: 'braces' }, {}, 'The steel holds the weight.'],
          ['⛏️', 'Dig out together', {}, { health: -5, rel: 4 }, 'Hours of digging to clear the hatch.'],
          ['😴', 'Wait for melt', {}, { mood: -8 }, 'Sealed in. People start to panic.']] },
        { icon: '🐦', text: 'A half-frozen bird is stuck in the air vent.', opts: [
          ['🐦', 'Warm it up', {}, { mood: 8, pet: 1, decor: 'bird' }, 'It recovers in a shoebox and stays.'],
          ['🧸', 'Kids look after it', { kid: 1 }, { mood: 10, pet: 1, decor: 'bird' }, 'The kids look after it every day.'],
          ['😔', 'Leave it', {}, { mood: -3 }, 'It does not survive.']] }
      ],
      after: [
        { icon: '🥶', text: 'A cold snap hits.', opts: [
          ['🔥', 'Stove', { room: 'stove', fuel: 1 }, {}, 'Warm enough.'],
          ['⛽', 'Extra fuel', { fuel: 2 }, {}, 'Warm enough.'],
          ['🧣', 'Shiver', {}, { health: -10 }, 'Cold and miserable.']] }
      ] },

    { id: 'heat', icon: '🔥', name: 'Heat dome', desc: 'A heat dome sits over the region for months. Drought, wildfires, water shortages.',
      surface: 4, hot: 1, growUpFrom: 7,
      facts: ["A person needs at least 3 litres of drinking water a day, more in the heat.", "Heat stroke: hot dry skin, confusion and no sweating. Cool the person down fast.", "Underground rooms stay much cooler than buildings above ground."],
      rumours: ['Record heat in the south, and it\'s moving.', 'The reservoir is half empty.', 'Hosepipe ban announced.', 'Crops are wilting in the fields.'],
      days: [
        { icon: '🥵', text: 'It is 46°C outside. Even underground it is 32°C.', opts: [
          ['🧊', 'Cool cellar', { room: 'cooler' }, {}, 'The cellar stays at 18°C.'],
          ['⛽', 'Fans on', { power: 1, fuel: 1 }, {}, 'Fans run day and night.'],
          ['💦', 'Wet towels', { water: 2 }, { health: -5 }, 'Wet towels and cool water.'],
          ['🥵', 'Sweat it out', {}, { health: -12, mood: -5 }, 'A week of heat exhaustion.']] },
        { icon: '🚱', text: 'The town water supply is cut off.', opts: [
          ['💧', 'Water tank', { room: 'tank' }, {}, 'You draw on the tank.'],
          ['🪣', 'Strict rationing', {}, { health: -10, mood: -5 }, 'Two litres a day each.'],
          ['🛒', 'Queue at the truck', {}, { water: 3, health: -5, comm: 1 }, 'Three hours in line for the water truck.']] },
        { icon: '🌿', text: 'The grow room is wilting.', opts: [
          ['🌱', 'Grower saves it', { skill: 'grower' }, {}, 'Shade cloth and drip watering save it.'],
          ['💧', 'Water it', { water: 3 }, {}, 'The plants recover.'],
          ['🥀', 'Let it go', {}, { brk: 'garden' }, 'The plants die.']] },
        { icon: '😵', text: '{a} is dizzy and stops sweating. Heat stroke.', opts: [
          ['🩺', 'Medic helps', { skill: 'medic' }, {}, 'Cooled down, fluids and salts. {a} recovers.'],
          ['🧊', 'Cool cellar nap', { room: 'cooler' }, {}, 'Cooled down in the cellar. {a} recovers.'],
          ['💧', 'Lots of water', { water: 2 }, { ha: -10 }, 'Weak for a few days.'],
          ['🛏️', 'Lie down in the shade', {}, { ha: -22 }, '{a} is ill for days.']] },
        { icon: '🔥', text: 'A grass fire on the hill. Smoke drifts over the bunker.', opts: [
          ['🌬️', 'Air filter', { room: 'filter', power: 1 }, {}, 'The filter keeps the smoke out.'],
          ['🧯', 'Help the fire crew', {}, { health: -8, kind: 2, comm: 1 }, 'You help the volunteers hold the fire line.'],
          ['🔒', 'Seal up', { parts: 1 }, { mood: -3 }, 'Smoky, but bearable.']] },
        { icon: '🍦', text: '{a} found the last tub of ice cream in the freezer.', opts: [
          ['🥄', 'Share it with all', {}, { mood: 8, rel: 4, a: 3 }, 'One spoonful each. Everyone smiles.'],
          ['🎁', 'Give it to the kids', { kid: 1 }, { mood: 6 }, 'The kids are thrilled.'],
          ['🍨', '{a} eats it alone', {}, { a: 8, rel: -4 }, 'The others noticed.']] }
      ],
      after: [
        { icon: '🥵', text: 'Another heat wave.', opts: [
          ['🧊', 'Cool cellar', { room: 'cooler' }, {}, 'Cool.'],
          ['💧', 'Extra water', { water: 3 }, {}, 'OK.'],
          ['😓', 'Sweat it out', {}, { health: -8, mood: -5 }, 'A rough week.']] }
      ] },

    { id: 'quake', icon: '🌍', name: 'Major earthquake', desc: 'A magnitude 8 earthquake. Roads, pipes and houses are gone, but the air is fine.',
      surface: 2, shaky: 1, growUpFrom: 2,
      facts: ["Drop, cover, hold on: under a sturdy table, away from glass.", "Aftershocks can come for weeks after a big earthquake.", "Strap shelves to the wall and keep heavy things low."],
      rumours: ['Dogs are barking at nothing.', 'A small tremor rattled the cups.', 'The well water level changed suddenly.', 'Experts say the fault line is overdue.'],
      days: [
        { icon: '🌍', text: 'A deep rumble, then violent shaking for forty seconds.', opts: [
          ['🧱', 'The steel braces hold', { room: 'braces' }, {}, 'Dust falls from the ceiling, but nothing cracks.'],
          ['🛡️', 'Duck and cover', {}, { brk: 'random', health: -5 }, 'Everyone is OK, but a room is broken.'],
          ['🏃', 'Run for the stairs', {}, { hurt: 30, brk: 'random' }, 'Someone is hit by falling debris on the stairs.']] },
        { icon: '🧯', text: 'A pipe burst in the shaking.', opts: [
          ['🔧', 'Fixer patches it', { skill: 'fixer' }, {}, 'Leak stopped.'],
          ['🔩', 'Spare pipe', { parts: 1 }, {}, 'Pipe section replaced.'],
          ['💧', 'Let it leak', {}, { water: -5 }, 'Hundreds of litres lost.']] },
        { icon: '🌍', text: 'An aftershock.', opts: [
          ['🧱', 'Braces hold', { room: 'braces' }, {}, 'It holds.'],
          ['🔩', 'Prop the ceiling', { parts: 2 }, {}, 'It holds.'],
          ['😬', 'Brace yourselves', {}, { roll: 0.5, win: { t: 'Just dust.' }, lose: { brk: 'random', t: 'Another room breaks.' } }, '']] },
        { icon: '🏚️', text: 'People are trapped in a house down the road.', opts: [
          ['🔧', 'Fixer leads a rescue', { skill: 'fixer' }, { kind: 2, comm: 2, health: -3 }, 'Everyone is pulled out alive.'],
          ['🩺', 'Medic helps the hurt', { skill: 'medic', meds: 1 }, { kind: 2, comm: 1 }, 'Wounds cleaned and bandaged.'],
          ['📞', 'Call for help', {}, { comm: 1 }, 'Rescuers arrive that evening.']] },
        { icon: '🥫', text: 'Shelves fell. Glass jars are smashed across the pantry floor.', opts: [
          ['🧹', 'Save what you can', {}, { food: -2 }, 'Most of the food is saved.'],
          ['🍳', 'Cook it all now', { skill: 'cook' }, { mood: 8 }, 'Everything usable is cooked that day.'],
          ['😩', 'Too tired', {}, { food: -5 }, 'A lot of food is lost.']] },
        { icon: '😰', text: '{a} jumps at every sound and cannot sleep.', opts: [
          ['🕊️', 'Talk it through', {}, { a: 8, ta: 6 }, '{a} sleeps a little better.'],
          ['🎧', 'Quiet nook', { room: 'nook' }, { a: 10 }, 'A quiet corner helps.'],
          ['💼', 'Give {a} a task', {}, { a: 2 }, 'Busy hands help a bit.']] }
      ],
      after: [
        { icon: '🌍', text: 'A late aftershock rattles the valley.', opts: [
          ['🧱', 'Braces', { room: 'braces' }, {}, 'It holds.'],
          ['🔩', 'Prop it', { parts: 1 }, {}, 'It holds.'],
          ['😬', 'Hope', {}, { roll: 0.5, win: { t: 'It holds.' }, lose: { brk: 'random', t: 'A room is damaged.' } }, '']] }
      ] },

    { id: 'meteor', icon: '☄️', name: 'Meteor dust', desc: 'A meteor breaks up high in the sky. Dust dims the sun for many months.',
      surface: 7, dust: 1, cold: 1, growUpFrom: 9,
      facts: ["Dust high in the sky can block sunlight and cool the planet for months.", "Without sunlight, outdoor crops fail. Stored seeds are worth gold.", "A shockwave can break windows many kilometres away."],
      rumours: ['Astronomers spotted a new bright dot.', 'Shooting stars every night this week.', 'A space agency calls a press meeting.', 'Telescope sales are booming.'],
      days: [
        { icon: '☄️', text: 'Bright streaks cross the sky. Then a shockwave, far away.', opts: [
          ['🧱', 'Braces for the shockwave', { room: 'braces' }, {}, 'Rattled, but nothing breaks.'],
          ['🛡️', 'Duck and cover', {}, { mood: -5 }, 'Frightening, but nobody is hurt.'],
          ['👀', 'Watch from the hatch', {}, { mood: 6, roll: 0.6, win: { t: 'Something none of you will ever forget.' }, lose: { hurt: 15, t: 'The shockwave breaks glass. Someone is cut.' } }, '']] },
        { icon: '🌫️', text: 'Fine dust hangs in the air.', opts: [
          ['🌬️', 'Air filter', { room: 'filter', power: 1 }, {}, 'Clean air.'],
          ['🩹', 'Seal the vents', { parts: 1 }, { health: -4 }, 'Mostly sealed.'],
          ['😷', 'Cloth masks', {}, { health: -12 }, 'Coughing.']] },
        { icon: '🌑', text: 'Noon looks like dusk. {a} is frightened.', opts: [
          ['🕊️', 'Explain the science', {}, { a: 6, ta: 5 }, 'Understanding what is happening helps.'],
          ['🧸', 'Playroom fun', { room: 'playroom' }, { a: 10, mood: 3 }, 'Games in the playroom take their mind off it.'],
          ['🛏️', 'Early bedtime', {}, { a: -3 }, 'Bad dreams.']] },
        { icon: '🥶', text: 'Temperatures drop.', opts: [
          ['🔥', 'Wood stove', { room: 'stove', fuel: 1 }, {}, 'Warm enough.'],
          ['⛽', 'Extra fuel', { fuel: 2 }, {}, 'Warm enough.'],
          ['🧣', 'Layers', {}, { health: -8 }, 'Cold.']] },
        { icon: '📻', text: 'Static on every channel.', opts: [
          ['📻', 'Keep scanning', { room: 'radio' }, { roll: 0.6, win: { comm: 1, mood: 6, t: 'You reach a network of farms in the next valley.' }, lose: { t: 'Nothing yet.' } }, ''],
          ['🎵', 'Play music instead', {}, { mood: 4 }, 'Music helps the mood.'],
          ['🔇', 'Turn it off', {}, {}, 'Quiet.']] },
        { icon: '🌱', text: 'Without sun, the outdoor plants die.', opts: [
          ['🌿', 'Grow room under lights', { room: 'garden', power: 1 }, {}, 'The grow lights keep them alive.'],
          ['🌱', 'Save the seeds', {}, { seeds: 2 }, 'Seeds collected and dried for later.'],
          ['😔', 'Shrug', {}, { mood: -3 }, 'A gloomy mood.']] }
      ],
      after: [
        { icon: '🌫️', text: 'A dust storm passes overhead.', opts: [
          ['🌬️', 'Filter', { room: 'filter', power: 1 }, {}, 'It holds.'],
          ['🩹', 'Seal up', { parts: 1 }, {}, 'It holds.'],
          ['😷', 'Cough', {}, { health: -8 }, 'Coughs.']] }
      ] }
  ];

  // Aftermath system events (any disaster). up: only once you can go up top. down: only while underground.
  var SEASON_EVENTS = [
    { icon: '🌱', text: 'Behind an old crate you find a tin of seeds.', opts: [['🌱', 'Keep them', {}, { seeds: 3 }, '+3 seeds.']] },
    { icon: '🎂', text: 'It is {a}\'s birthday.', opts: [
      ['🎂', 'Bake a cake', { food: 1 }, { a: 12, mood: 5, rel: 2, decor: 'bunting' }, 'A small cake from rations. Everyone sings.'],
      ['🎁', 'Make a homemade gift', {}, { a: 8, ta: 4 }, 'A carved wooden spoon. {a} keeps it.'],
      ['🤷', 'Forget about it', {}, { a: -10, ta: -6 }, '{a} looks hurt.']] },
    { icon: '💧', text: 'A pipe bursts in the water room.', opts: [
      ['🔧', 'Fixer fixes it', { skill: 'fixer' }, {}, 'Fixed.'],
      ['🔩', 'Spare parts', { parts: 1 }, {}, 'Fixed.'],
      ['💧', 'Lose water', {}, { water: -4, brk: 'tank' }, 'Water tank broken.']] },
    { icon: '⚡', text: 'The generator starts making a horrible noise.', opts: [
      ['🔧', 'Fixer listens to it', { skill: 'fixer' }, {}, 'A loose bolt. Fixed.'],
      ['🔩', 'Replace a part', { parts: 2 }, {}, 'Running smoothly.'],
      ['🙉', 'Ignore it', {}, { roll: 0.5, win: { t: 'It keeps running.' }, lose: { brk: 'gen', t: 'A bang. The generator needs a repair.' } }, '']] },
    { icon: '🐈', text: 'A thin stray cat gets in through the air vent.', opts: [
      ['🐈', 'Adopt it', { food: 1 }, { pet: 1, mood: 8, decor: 'cat' }, 'It stays, and keeps the mice down.'],
      ['🚪', 'Shoo it out', {}, { mood: -2 }, 'It goes back out.']] },
    { icon: '🎵', text: '{a} found an old guitar.', opts: [
      ['🎶', 'Sing-along night', {}, { mood: 8, rel: 4, decor: 'guitar' }, 'Songs everyone knows.'],
      ['🎧', 'Let {a} play quietly', {}, { a: 10, decor: 'guitar' }, '{a} is happy for days.'],
      ['🤫', 'Too noisy', {}, { a: -8, ta: -5 }, '{a} puts it away.']] },
    { icon: '🍄', text: 'A sack of potatoes is sprouting.', opts: [
      ['🌱', 'Plant the sprouts', { room: 'garden' }, { food: 3 }, 'A small harvest of potatoes.'],
      ['🍳', 'Eat them quickly', {}, { food: 2 }, 'Potatoes for a week.'],
      ['🗑️', 'Toss them', {}, {}, 'Thrown out.']] },
    { icon: '📻', text: 'A voice on the radio: "Is anyone out there?"', opts: [
      ['📻', 'Answer', { room: 'radio' }, { comm: 2, mood: 6 }, 'A farm community in the next valley. You set up a daily check-in.'],
      ['🔇', 'Stay quiet', {}, {}, 'Silence.']] },
    { icon: '🦟', text: 'A stomach bug goes around.', opts: [
      ['🩺', 'Medic', { skill: 'medic' }, {}, 'Fast recovery.'],
      ['💊', 'Medicine', { meds: 1 }, {}, 'Better soon.'],
      ['🛏️', 'Rest', {}, { health: -10 }, 'A rough week.']] },
    { icon: '🎨', text: '{a} wants to paint a mural on the wall.', opts: [
      ['🖌️', 'Everyone paints', {}, { mood: 7, rel: 4, decor: 'mural' }, 'A meadow painted along the corridor.'],
      ['🎨', 'Just {a}', {}, { a: 10, decor: 'sunset' }, 'A sunset over the sea.'],
      ['🚫', 'Keep it clean', {}, { a: -6 }, 'Plain walls.']] },
    { icon: '🏚️', text: 'A crack appears in a wall.', opts: [
      ['🧱', 'Braces hold it', { room: 'braces' }, {}, 'It holds.'],
      ['🔩', 'Patch it', { parts: 1 }, {}, 'Patched.'],
      ['🤞', 'Watch it', {}, { roll: 0.5, win: { t: 'It holds.' }, lose: { brk: 'random', t: 'A room is damaged.' } }, '']] },
    { icon: '🧺', text: 'Traders with a handcart stop at the hatch.', up: 1, opts: [
      ['🔩', 'Food for parts', { food: 3 }, { parts: 3 }, 'A fair trade.'],
      ['🥫', 'Parts for food', { parts: 2 }, { food: 4 }, 'A fair trade.'],
      ['💊', 'Fuel for medicine', { fuel: 2 }, { meds: 2 }, 'A fair trade.'],
      ['👋', 'No thanks', {}, {}, 'They move on.']] },
    { icon: '🏥', text: 'The camp next door begs for medical help.', up: 1, opts: [
      ['🩺', 'Send your medic', { skill: 'medic' }, { kind: 2, comm: 2 }, 'Lives saved. The camp will not forget it.'],
      ['💊', 'Send medicine', { meds: 2 }, { kind: 2, comm: 1 }, 'They are very grateful.'],
      ['🙁', 'You can\'t spare any', {}, { kind: -1 }, 'They understand, mostly.']] },
    { icon: '☀️', text: 'The first clear, sunny day.', up: 1, opts: [
      ['🧺', 'Picnic for all', { food: 1 }, { mood: 12, rel: 4 }, 'Everyone outside, faces in the sun.'],
      ['🌱', 'Plant outside', { seeds: 1 }, { food: 3 }, 'Seeds in the ground.'],
      ['💼', 'Keep working', {}, { mood: 2 }, 'Work goes on.']] },
    { icon: '👶', text: 'Neighbours ask if their kids can spend days at your shelter.', up: 1, opts: [
      ['🧸', 'Yes, come', {}, { comm: 1, mood: 5, kind: 1 }, 'Noise and laughter.'],
      ['📚', 'Hold a lesson', { skill: 'teacher' }, { comm: 2, kind: 1 }, 'A small school, three mornings a week.'],
      ['🚫', 'Not now', {}, {}, 'Not now.']] },
    { icon: '🎒', text: 'A lost traveller asks to stay.', up: 1, opts: [
      ['🤗', 'Welcome', {}, { join: 1, kind: 1 }, 'A new member of the crew.'],
      ['🥫', 'Feed them and send them on', { food: 1 }, { kind: 1 }, 'They move on.'],
      ['🚫', 'No room', {}, {}, 'They leave.']] },
    { icon: '🕳️', text: 'Water drips from the ceiling. Damp is spreading.', down: 1, opts: [
      ['🚰', 'Sump pump', { room: 'pump' }, {}, 'Dry.'],
      ['🔩', 'Patch', { parts: 1 }, {}, 'Dry.'],
      ['🧽', 'Mop daily', {}, { mood: -4 }, 'Mopping every day.']] },
    { icon: '🎲', text: 'Someone suggests a talent night.', down: 1, opts: [
      ['🎤', 'Yes', {}, { mood: 8, rel: 3 }, 'Songs, a poem and a terrible magic trick.'],
      ['📚', 'Quiz night instead', { room: 'library' }, { mood: 6, rel: 2 }, 'A close finish.'],
      ['😴', 'Too tired', {}, {}, 'Early night.']] }
  ];

  // Social moments. who: 'pair' picks two people (clash = a pair whose traits clash, low = the worst pair,
  // high = the best pair, any = random), 'one' picks one (low = the unhappiest, kid, elder, any).
  // when: list of phases where it can happen (prep, day, after). fam: only in family mode.
  var SOCIAL = [
    { id: 'socks', who: 'pair', pick: 'trait:tidy+messy', when: ['prep', 'day', 'after'], icon: '🧦',
      text: '{a} found {b}\'s socks in the pantry. AGAIN.', opts: [
        ['🕊️', 'Sit them down to talk', {}, { roll: 'talk', win: { ab: 25, t: 'They agree on a laundry basket and a rule. It holds.' }, lose: { ab: 5, t: 'Polite, but frosty.' } }, ''],
        ['📋', 'Make a cleaning rota', {}, { ab: 10, a: 4, b: -4 }, '{a} is pleased. {b} grumbles.'],
        ['🙈', 'Stay out of it', {}, { ab: -12 }, 'The tension grows.']] },
    { id: 'night', who: 'pair', pick: 'trait:owl+lark', when: ['prep', 'day', 'after'], icon: '🦉',
      text: '{a} stays up late. {b} gets up at 5 and wants silence at night.', opts: [
        ['🎧', 'Give {a} the quiet nook', { room: 'nook' }, { ab: 20, a: 4 }, 'Night owl in the nook, early bird in bed. Sorted.'],
        ['🛏️', 'Swap their bunks', {}, { ab: 10 }, 'Far apart, better sleep.'],
        ['⏰', 'Lights out at 10 for all', {}, { a: -10, b: 6, ta: -5 }, '{a} feels bossed around.']] },
    { id: 'noise', who: 'pair', pick: 'trait:loner+chatty', when: ['prep', 'day', 'after'], icon: '💬',
      text: '{b} talks non-stop. {a} just wants some quiet.', opts: [
        ['🎧', 'Quiet hours in the nook', { room: 'nook' }, { ab: 15, a: 8 }, 'Silence, at last.'],
        ['🕊️', 'Help them understand each other', {}, { roll: 'talk', win: { ab: 25, t: 'They laugh about it now.' }, lose: { ab: 0, t: 'They try. Sort of.' } }, ''],
        ['🎤', 'Tell {b} to hush', {}, { b: -8, tb: -8, a: 5 }, '{b} sulks.']] },
    { id: 'joke', who: 'pair', pick: 'trait:grumpy+joker', when: ['prep', 'day', 'after'], icon: '🤡',
      text: '{b}\'s pranks are driving {a} mad.', opts: [
        ['🕊️', 'Talk to both', {}, { roll: 'talk', win: { ab: 22, t: '{a} even cracked a smile.' }, lose: { ab: -2, t: 'Not funny, says {a}.' } }, ''],
        ['😂', 'Prank {a} together', {}, { ab: -10, mood: 3, b: 6, a: -8 }, 'Everyone laughs... except {a}.'],
        ['🚫', 'No more pranks', {}, { b: -6, a: 6, ab: 6 }, 'Quieter, duller.']] },
    { id: 'blame', who: 'pair', pick: 'low', when: ['day', 'after'], icon: '😤',
      text: '{a} and {b} are shouting about who used the last of the hot water.', opts: [
        ['🕊️', 'Mediate', {}, { roll: 'talk', win: { ab: 28, t: 'They shake hands. A shower schedule goes on the wall.' }, lose: { ab: 6, t: 'Calmer, still cross.' } }, ''],
        ['🛋️', 'Make them do a puzzle together', { room: 'common' }, { ab: 18 }, 'A thousand pieces later, they are talking again.'],
        ['🙈', 'Let them sort it', {}, { roll: 0.4, win: { ab: 15, t: 'They work it out.' }, lose: { ab: -15, mood: -3, t: 'Doors slam all evening.' } }, '']] },
    { id: 'snack', who: 'pair', pick: 'any', when: ['day', 'after'], icon: '🍫',
      text: '{a} caught {b} sneaking extra snacks at night.', opts: [
        ['🕊️', 'Ask {b} why', {}, { roll: 'talk', win: { ab: 15, b: 6, t: '{b} was just scared of going hungry. Everyone understands.' }, lose: { ab: -5, t: 'Awkward.' } }, ''],
        ['🔒', 'Lock the pantry', { parts: 1 }, { b: -6, tb: -4, food: 1 }, 'No more snacking.'],
        ['🍫', 'Extra rations for all', { food: 1 }, { mood: 6, ab: 4 }, 'A late snack together.']] },
    { id: 'friends', who: 'pair', pick: 'high', when: ['prep', 'day', 'after'], icon: '🤝',
      text: '{a} and {b} have become best friends. They want to bunk together.', opts: [
        ['🛏️', 'Sure', {}, { ab: 15, a: 6, b: 6, rel: -1 }, 'Talking quietly after lights out.'],
        ['🛋️', 'Include everyone', { room: 'common' }, { ab: 8, rel: 3 }, 'Friend group grows.'],
        ['🚫', 'Bunks stay as they are', {}, { a: -5, b: -5 }, 'Disappointed.']] },
    { id: 'lead', who: 'one', pick: 'lowtrust', when: ['prep', 'day', 'after'], icon: '👑',
      text: '{a} says: "Why do YOU get to make all the decisions?"', opts: [
        ['🗳️', 'Let the crew vote on things', {}, { ta: 12, trust: 4, mood: 3, decor: 'board' }, 'A weekly crew meeting with a vote.'],
        ['🕊️', 'Ask {a} to help lead', {}, { ta: 18, a: 8 }, '{a} feels respected.'],
        ['👑', '"Because it\'s my bunker."', {}, { ta: -15, trust: -4 }, 'Muttering behind your back.']] },
    { id: 'homesick', who: 'one', pick: 'low', when: ['day', 'after'], icon: '🏠',
      text: '{a} misses home and cries at night.', opts: [
        ['🕊️', 'Listen for a long time', {}, { a: 12, ta: 8 }, 'They feel better.'],
        ['📸', 'Make a memory wall', {}, { a: 8, mood: 3, decor: 'photos' }, 'Photos and drawings of home.'],
        ['💼', '"Stay busy"', {}, { a: -4, ta: -4 }, 'Tears in the dark.']] },
    { id: 'bored', who: 'one', pick: 'any', when: ['after'], icon: '😑',
      text: '{a} is bored of doing the same job every season.', opts: [
        ['🧠', 'Learn something new', {}, { a: 8, learnA: 1 }, '{a} starts learning a new skill.'],
        ['🔄', 'Swap jobs for a while', {}, { a: 6 }, 'Fresh eyes.'],
        ['😐', '"Someone has to do it"', {}, { a: -8 }, 'Sigh.']] },
    { id: 'worry', who: 'one', pick: 'trait:worrier', when: ['prep', 'day', 'after'], icon: '😟',
      text: '{a} can\'t stop worrying: "What if we run out of everything?"', opts: [
        ['📋', 'Show the supply list', {}, { a: 10 }, 'Numbers calm {a} down.'],
        ['🕊️', 'Hug and reassure', {}, { a: 6, ta: 6 }, 'A warm moment.'],
        ['🙄', '"Don\'t be silly"', {}, { a: -10, ta: -6 }, '{a} worries alone.']] },
    { id: 'credit', who: 'pair', pick: 'any', when: ['prep', 'after'], icon: '🏆',
      text: '{a} says {b} took the credit for {a}\'s idea.', opts: [
        ['🕊️', 'Get the story straight', {}, { roll: 'talk', win: { ab: 18, a: 6, t: 'Both get thanked. Fair.' }, lose: { ab: -4, t: 'Still a sore point.' } }, ''],
        ['🎖️', 'Thank {a} in front of all', {}, { a: 10, b: -6, ab: -4 }, '{a} beams. {b} sulks.'],
        ['🙈', 'Not your problem', {}, { ab: -10 }, 'Grudge growing.']] },
    { id: 'cooking', who: 'pair', pick: 'any', when: ['day', 'after'], icon: '🥘',
      text: '{a} thinks {b}\'s cooking is awful. {b} heard it.', opts: [
        ['👩‍🍳', 'Cook-off', { food: 1 }, { ab: 12, mood: 6 }, 'A tie. Both dishes eaten.'],
        ['🕊️', 'Smooth it over', {}, { roll: 'talk', win: { ab: 16, t: 'Apology accepted.' }, lose: { ab: 0, t: 'Still a bit salty.' } }, ''],
        ['🍝', '{a} cooks from now on', {}, { a: -3, b: -6, ab: -6 }, 'Nobody is happy.']] },
    { id: 'secret', who: 'one', pick: 'any', when: ['prep'], icon: '🤫',
      text: '{a} told their friends about the bunker. Now people are curious.', opts: [
        ['🤗', 'Invite them for tea', { money: 40 }, { kind: 1, ta: 4 }, 'Nice neighbours. They may remember you.'],
        ['🤫', 'Ask {a} to keep it secret', {}, { a: -4 }, '{a} feels a bit told off.'],
        ['📢', 'Start a prep club', {}, { comm: 2, mood: 3 }, 'Half the street starts storing water.']] },
    { id: 'doubt', who: 'one', pick: 'any', when: ['prep'], icon: '🙄',
      text: '{a} thinks prepping is silly: "Nothing will happen!"', opts: [
        ['📰', 'Show the news', {}, { ta: 4 }, '{a} reads quietly. "Hmm."'],
        ['🏕️', 'Weekend camping drill', {}, { a: 6, rel: 4, mood: 3 }, 'A cold weekend in a tent. {a} comes back thoughtful.'],
        ['🤷', 'Agree to disagree', {}, { ta: -4 }, '{a} rolls their eyes.']] },
    { id: 'piano', who: 'one', pick: 'any', when: ['prep'], icon: '🎹',
      text: '{a} wants to bring a huge old piano into the bunker.', opts: [
        ['🎹', 'Yes, music matters', {}, { a: 12, mood: 4, roompiano: 1, decor: 'piano' }, 'It barely fits in the common area. Worth it.'],
        ['🎸', 'A guitar instead', { money: 30 }, { a: 5, decor: 'guitar' }, 'Smaller, still music.'],
        ['🚫', 'No space', {}, { a: -8 }, '{a} is sad.']] },
    { id: 'kidscared', who: 'one', pick: 'kid', when: ['prep', 'day', 'after'], icon: '🧸',
      text: '{a} had a nightmare about monsters in the tunnels.', opts: [
        ['🧸', 'Playroom sleepover', { room: 'playroom' }, { a: 14, mood: 3 }, 'A night light and a sleepover. {a} sleeps.'],
        ['🔦', 'Monster check with a torch', {}, { a: 8, ta: 8 }, 'Every corner checked with a torch. {a} sleeps.'],
        ['🛏️', '"Go back to sleep"', {}, { a: -8 }, 'A long night.']] },
    { id: 'kidfriend', who: 'one', pick: 'kid', when: ['after'], icon: '🧒',
      text: '{a} wants to help with "grown-up work".', opts: [
        ['🌱', 'Teach {a} to grow seeds', {}, { a: 10, learnA: 1 }, '{a} has their own row of seedlings.'],
        ['🍳', 'Bake together', { food: 1 }, { a: 10, mood: 4 }, 'Flour everywhere, bread on the table.'],
        ['🙅', '"Too young"', {}, { a: -6 }, 'A pout.']] },
    { id: 'eldertale', who: 'one', pick: 'elder', when: ['prep', 'day', 'after'], icon: '📖',
      text: '{a} wants to tell everyone how they got through the big storm of \'79.', opts: [
        ['🔥', 'Story night', {}, { mood: 6, rel: 4, a: 8 }, 'Everyone listens.'],
        ['📝', 'Write it down', { room: 'library' }, { a: 10, mood: 2, decor: 'book' }, 'A book for the library.'],
        ['🙉', '"Not again..."', {}, { a: -10, ta: -6 }, '{a} goes quiet.']] },
    { id: 'teen', who: 'one', pick: 'teen', when: ['day', 'after'], icon: '🎧',
      text: '{a} wants their own space and slams the door a lot.', opts: [
        ['🎧', 'The nook is theirs at night', { room: 'nook' }, { a: 12 }, 'Headphones on, door shut, calmer teen.'],
        ['🕊️', 'Talk like adults', {}, { roll: 'talk', win: { a: 10, ta: 10, t: 'A real heart-to-heart.' }, lose: { a: -2, t: '"Whatever."' } }, ''],
        ['🚪', 'No slamming!', {}, { a: -8, ta: -8 }, 'Silent treatment.']] },
    { id: 'siblings', who: 'pair', pick: 'family', fam: 1, when: ['prep', 'day', 'after'], icon: '👨‍👩‍👧',
      text: '{a} and {b} are bickering like only family can.', opts: [
        ['🕊️', 'Family meeting', {}, { roll: 'talk', win: { ab: 22, trust: 3, t: 'It ends with hugs.' }, lose: { ab: 6, t: 'Same old story.' } }, ''],
        ['🎲', 'Family game night', {}, { ab: 12, mood: 5 }, 'Competitive but fun.'],
        ['🙈', 'They\'ll get over it', {}, { roll: 0.6, win: { ab: 8, t: 'They do.' }, lose: { ab: -12, t: 'They don\'t.' } }, '']] },
    { id: 'outsider', who: 'one', pick: 'stranger', fam: 1, when: ['day', 'after'], icon: '🚶',
      text: '{a} feels left out. "You\'re all family. I\'m just... here."', opts: [
        ['🤗', 'Make them part of the family', {}, { a: 12, ta: 10, rel: 2 }, 'A new family member, really.'],
        ['🎉', 'Welcome dinner', { food: 2 }, { a: 10, mood: 4 }, 'Lovely evening.'],
        ['🤷', '"It takes time"', {}, { a: -6 }, 'Lonely.']] },
    { id: 'romance', who: 'pair', pick: 'high', when: ['after'], icon: '💞',
      text: '{a} and {b} hold hands at dinner. Everyone notices.', opts: [
        ['🥂', 'Cheer for them', {}, { a: 8, b: 8, mood: 4 }, 'People smile.'],
        ['🤐', 'Say nothing', {}, { a: 3, b: 3 }, 'Discreet.'],
        ['😬', 'Make a joke', {}, { a: -5, b: -5, mood: 2 }, 'Red faces.']] },
    { id: 'leave', who: 'one', pick: 'low', when: ['after'], icon: '🎒',
      text: '{a} packs a bag. "I think I\'d be happier at the rescue camp."', opts: [
        ['🕊️', 'Ask them to stay', {}, { roll: 'talk', win: { a: 20, ta: 10, t: '{a} unpacks. "One more season."' }, lose: { leaveA: 1, t: '{a} says goodbye.' } }, ''],
        ['🎁', 'Give them a job they love', {}, { a: 14 }, '{a} stays, smiling.'],
        ['👋', 'Wish them well', {}, { leaveA: 1, kind: 1 }, '{a} leaves with a hug.']] },
    { id: 'thanks', who: 'one', pick: 'hightrust', when: ['day', 'after'], icon: '💌',
      text: '{a} leaves you a note: "Thank you for keeping us safe."', opts: [
        ['💌', 'Write back', {}, { ta: 6, mood: 2 }, 'A warm feeling.'],
        ['🎖️', 'Read it to everyone', {}, { trust: 4, a: 4 }, 'Quiet nods round the table.']] },
    { id: 'chores', who: 'pair', pick: 'any', when: ['day', 'after'], icon: '🧽',
      text: '{a} says {b} never does the dishes.', opts: [
        ['📋', 'Chore chart', {}, { ab: 10, mood: 2, decor: 'chart' }, 'A chart on the wall. It works.'],
        ['🕊️', 'Talk it out', {}, { roll: 'talk', win: { ab: 20, t: 'Fair split agreed.' }, lose: { ab: -2, t: 'Meh.' } }, ''],
        ['🧽', 'You do the dishes', {}, { trust: 3, hy: -6 }, 'Sore hands, but peace.']] },
    { id: 'gossip', who: 'pair', pick: 'any', when: ['after'], icon: '🗣️',
      text: 'Gossip: {a} has been saying mean things about {b}.', opts: [
        ['🕊️', 'Bring them together', {}, { roll: 'talk', win: { ab: 18, t: 'A misunderstanding, cleared up.' }, lose: { ab: -8, t: 'It gets worse.' } }, ''],
        ['🚫', 'No gossip rule', {}, { mood: -2, ab: 4 }, 'A bit stiff, but calmer.'],
        ['👂', 'Listen in', {}, { ab: -12, trust: -3 }, 'Now everyone gossips.']] }
  ];

  // Badges, kept across runs.
  var BADGES = [
    { id: 'first',     icon: '🕳️', name: 'Dug in',        desc: 'Finish your first run.' },
    { id: 'stars3',    icon: '🌟', name: 'Legend',         desc: 'Get 3 stars.' },
    { id: 'bighouse',  icon: '🏘️', name: 'Full house',     desc: 'End with 8 or more people.' },
    { id: 'peace',     icon: '🕊️', name: 'Peacemaker',     desc: 'End with harmony above 40.' },
    { id: 'nobody',    icon: '💖', name: 'Nobody left',    desc: 'Nobody left the crew in the whole run.' },
    { id: 'kind',      icon: '🤗', name: 'Good neighbour', desc: 'Kindness 8 or more.' },
    { id: 'builder',   icon: '🏗️', name: 'Rebuilder',      desc: 'Finish 4 projects up top.' },
    { id: 'all8',      icon: '🗺️', name: 'Seen it all',    desc: 'Survive all 8 disasters.' },
    { id: 'seer',      icon: '🔮', name: 'Fortune teller', desc: 'Know the disaster before it strikes.' },
    { id: 'architect', icon: '📐', name: 'Architect',      desc: 'Fill every cell of your bunker.' },
    { id: 'family',    icon: '👨‍👩‍👧', name: 'Family first',  desc: 'Finish with your whole family.' },
    { id: 'pets',      icon: '🐾', name: 'Zoo keeper',     desc: 'End with 2 or more pets.' },
    { id: 'green',     icon: '🌿', name: 'Green thumbs',   desc: 'Grow 40 food in one run.' },
    { id: 'sites',     icon: '🧭', name: 'Explorer',       desc: 'Finish a run at all 5 sites.' },
    { id: 'streak3',   icon: '🔥', name: 'Regular',        desc: 'Visit your bunker 3 days in a row.' }
  ];

  var FAM_NAMES = ['Larsson', 'Okafor', 'Novak', 'Haddad', 'Moreau', 'Tanaka', 'Kowalski', 'Lindqvist', 'Rossi', 'Berg'];

  var DATA = { SKILLS: SKILLS, TRAITS: TRAITS, CLASH: CLASH, SAME: SAME, NAMES: NAMES, FACES: FACES, YOU_FACES: YOU_FACES,
    SITES: SITES, ROOMS: ROOMS, ROOM_ORDER: ROOM_ORDER, SHOP: SHOP, JOBS: JOBS, JOB_ORDER: JOB_ORDER, PROJECTS: PROJECTS,
    NEIGHBOURS: NEIGHBOURS, DISASTERS: DISASTERS, SEASON_EVENTS: SEASON_EVENTS, SOCIAL: SOCIAL, BADGES: BADGES, FAM_NAMES: FAM_NAMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else root.BWDATA = DATA;
})(this);
