# Find Dermot

A hidden-character search game. Dermot Clemenger has wandered into a crowd. Spot him and click him.

**Dermot's look:** teal bucket hat with an orange band, bushy ginger beard, round specs, mustard cardigan over a white tee, and a red mug of tea.

## Play

Open `index.html` (no build, no server, no external files). On the live site: `/find-dermot/`.

- 10 levels: Sunny Beach, Market Day, Winter Fair, Festival Night, Picnic in the Park, Rush Hour Station, Day at the Zoo, Harbour Walk, Rainy High Street, Grand Carnival. Crowds grow from 150 to 600 and lookalikes get closer (they share 2, then 3, of his 4 features).
- The map is blurred while the level card is open, so nobody can search before pressing Go.
- Each level starts at 1000 points and loses 8 per second, down to a floor of 100.
- Wrong click: +5 seconds. Hint (dims everything outside a circle around him): +15 seconds.
- Scroll / pinch to zoom, drag to pan, `+` `-` keys to zoom, `H` for a hint, `Enter` for buttons.
- Every play generates a new crowd, so Dermot is somewhere new each time. Best total is kept in localStorage.

## Code

- `js/rules.js` scoring, levels, seeded scene generation, hit test. No DOM, so Node can load it.
- `js/draw.js` all art, drawn with canvas in code.
- `js/main.js` screens, camera, input, loop.
- `tests/rules.test.js` run with `node find-dermot/tests/rules.test.js`.

Tuning lives at the top of `rules.js` (`SCORE`) and in `LEVELS` (crowd size, lookalike count, hats, props).

## Steam later

Plain HTML/JS with relative paths only, so the folder can be dropped into Electron or NW.js as-is.
