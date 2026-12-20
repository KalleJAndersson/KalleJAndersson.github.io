# Before the Tide

A cozy sandcastle game. Build a castle on a slow summer afternoon, then watch the tide come in and shore up the walls
while it rises. No timer while you build, no game over: every day ends with a postcard for the scrapbook.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN, no external files: the beach is
drawn on a canvas and every sound is synthesized with Web Audio, so the folder can be wrapped as-is with Electron or
NW.js for Steam later. Art is placeholder.

## How to play

The title shows the loop as five picture tiles and one big button. There is no rules screen: a new player goes
straight to the sand and a picture guide (`js/guide.js`, on the shared `../shared/guide.js`) points a hand at each step:
tower on the damp sand, dig a moat, pile a wall, let the tide in. "Show me again" in How to play replays it.

- **Dig** (2) a moat. Everything you dig goes into your bucket.
- **Pile** (1) sand into walls. Hold and drag.
- **Tower** (3) flips the bucket. Towers only hold on the darker, damp sand.
- **Pat** (4) sand firm. Firm sand stands steeper and lasts longer in the waves.
- Tap **shells** that wash up to pick them up, and press them into the castle with **Shells** (5).
- **Let the tide come in** (Space). During the tide Space changes speed (x2, x4, x8; it starts at x2, and high water and the ebb always run at least x4). Tools are bigger and faster since 20 Dec and you start with a fuller bucket. M mutes, N turns music off.

Every new day the tide comes in a little higher and the waves get a little bigger. Postcards, the shell jar, the day you
reached and sound settings are saved in `localStorage`.

## How the sea works

The beach is a 96x60 grid of sand heights (`js/rules.js`). The tide sets a water level and each wave adds a swell,
offset a little along the beach so the waterline curves. Water floods in from the sea edge over every cell that is lower
than the water, so a wall really keeps it out until it is worn down or overtopped. Waves wear built sand at the
waterline and under water, patted sand wears slower, wave energy fades as it travels and fades much faster over a moat.
Sand slides when a slope is steeper than it can hold, and packed sand holds steeper. A tower falls when its middle has
lost half its height.

## Sound

`js/audio.js`: the surf is three noise layers (rumble, the hiss of the breaking wave, the wash on the sand) that follow
the actual wave in the middle of the beach. Gulls are synthesized: sawtooth calls with a quick pitch rise and fall,
a little FM roughness and band-pass "beak" filtering, panned with the gulls flying overhead and wetter in the reverb
when far away. The music is a slow pentatonic pluck over C, Am, F, G. Sand has its own grainy sounds for piling,
digging and patting.

## Files

- `js/rules.js` - beach, tide, waves, erosion, tools and scoring. No DOM, so Node runs it.
- `js/audio.js` - all sounds.
- `js/game.js` - drawing, screens and input.
- `tests/rules.test.js` - `node sandcastle/tests/rules.test.js` (no dependencies).
- `tools/sim.js` - `node sandcastle/tools/sim.js` plays different castles over several days to check the balance.
