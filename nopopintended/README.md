# No Pop Intended

A survival game for one player on the skin of a soap bubble. A water bear, the toughest animal there is, lives in the
least tough place there is. The bubble floats through eight places; the round is over when it pops.

- **Controls**: hold a finger (or the mouse button) where the bear should go, or tap a spot. The bear fills its bottle at
  the drop under the bubble and pours by itself where the film is thin. The button throws soap around and sends guests
  flying. Computer: arrow keys or WASD, Space to splash, 1 to 3 to pick a gift.
- **The film is the health bar.** Soap runs down and dries out, as in a real bubble. The colours are those of a real
  film too (light reflected from its front and its back): black is about to burst, silver and gold is thin, purple is
  all right, blue and green is wet. A black spot that is left for seven seconds pops the bubble.
- **Things that touch**: a ring shows where. Wet film (a full ring) lets them slip through, as wet things do in real
  life, dry film tears.
- **Guests**: dust bunnies drink soap and leave when the bear walks into them, burrs only when they are splashed.
- **Places**: garden, hot kitchen (a warm spot dries the film), cactus window (more spines), cat (more dust), rain (soap
  runs faster), windy funfair, winter (slippery), above the clouds. Then round again, harder.

## Points

1. Points come only from skill: something slipped through 20 (the big one at the end of each place 60), a dust bunny
   sent off 10, a burr 15, a place survived 50, and 50 more without a tear. All are multiplied by the number of the place.
2. In a given place everybody meets the same number of things at the same moments, heights and distances. Only the
   order of the heights and left or right differ. So the highest possible score per place is the same for all.
3. Gifts are one of three, dealt from a pack that holds each kind once.
4. A place lasts a fixed time and waiting gives nothing.

`node nopopintended/tools/bot.js` plays rounds with computer players of different skill. A test checks that better
players get more. Changing the difficulty makes older leaderboard scores unfair to compare.

Code: `js/rules.js` (no DOM), `js/film.js` (the soap film, WebGL with a simple version for devices without it),
`js/draw.js` (pictures drawn in code), `js/game.js` (screens, steering, drawing, sound).
