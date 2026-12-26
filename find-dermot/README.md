# Find Dermot

A hidden-character search game. Dermot Clemenger has wandered into a crowd. Spot him and click him.

**Dermot's look:** teal bucket hat with an orange band, bushy ginger beard, round specs, mustard cardigan over a white tee, and a red mug of tea.

## Play

Open `index.html` (no build, no server, no external files). On the live site: `/find-dermot/`.

- 42 places. The first ten: Sunny Beach, Market Day, Winter Fair, Festival Night, Picnic in the Park, Rush Hour Station, Day at the Zoo, Harbour Walk, Rainy High Street, Grand Carnival. Crowds grow from 150 to 600 and lookalikes get closer (they share 2, then 3, of his 4 features).
- Twelve more (26 Dec 2026, art in `js/places.js`): Splash Pool (swimmers), Cup Final (rows of seats), Power Cut (you search with a torch: the mouse, or the middle of the screen on a phone), Gate 22, Ski Slope, Museum Monday, Harvest Festival, Castle Fair, Ferry to the Islands, The Cardigan Sale, Moon Base, The Dermot Fan Club.
- Twenty more (26 Dec 2026, art in `js/places2.js`), clearly harder, several with a twist set in `js/rules.js`: `waist` (Ball Pit), `move` (people walk: City Marathon, Rush Hour Crossing), `fog` and `snow`, `lights` (spotlights in the dark), `photo` (brown picture, only shapes tell), `float` (Zero Gravity), `size` (tiny people), `torch` (smaller torch), `copies` (robots that lack only the tea). In calm mode people still walk, slower snow.
- The best points for each place are saved (`findDermot.places`) and added up; every place can be played again. An old total from the ten-level run stands for the first ten places until they beat it.
- The map is blurred while the level card is open, so nobody can search before pressing Go.
- Each level starts at 1000 points and loses 8 per second, down to a floor of 100.
- Wrong click: +5 seconds. Hint (dims everything outside a circle around him): +15 seconds.
- Scroll / pinch to zoom, drag to pan, `+` `-` keys to zoom, `H` for a hint, `Enter` for buttons.
- Every play generates a new crowd, so Dermot is somewhere new each time. The total is `findDermot.best` in localStorage.

## Code

- `js/rules.js` scoring, levels, seeded scene generation, hit test. No DOM, so Node can load it.
- `js/draw.js` all art, drawn with canvas in code.
- `js/main.js` screens, camera, input, loop.
- `tests/rules.test.js` run with `node find-dermot/tests/rules.test.js`.

Tuning lives at the top of `rules.js` (`SCORE`) and in `LEVELS` (crowd size, lookalike count, hats, props).

## Steam later

Plain HTML/JS with relative paths only, so the folder can be dropped into Electron or NW.js as-is.
