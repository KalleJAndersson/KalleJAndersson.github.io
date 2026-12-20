# Two Scoops, Please!

A small, cozy ice cream stand game made for phones (portrait, one thumb).
Guests show you their dream cone. A scooper swings over the cone like a
pendulum, and tapping a flavor tub drops that scoop right where the scooper is.
Stack the scoops straight, in the right order, before the guest gets bored.

Open `index.html` in a browser (it works from `file://` too). No build step,
no CDN, no external assets: everything is drawn on a canvas and the sounds
are synthesized.

## Made for kids (20 Dec)

Bright rainbow colors, flavor-colored tubs, scoops with little faces (worried when they
melt), confetti and sprinkles, and more sounds: every tub plays its own xylophone note,
scoops land with a boing that climbs as the cone grows, a slide-whistle splat, a cheer
for a delighted guest and a drumroll before the day's stars pop in.

## How it plays

- The ticket shows the cone bottom scoop first (the list reads top to bottom, like the cone).
- **Tap a tub** (or tap the cone area to drop the next flavor on the ticket).
  Keys: **1-6** tubs, **Space** hand it over, **B** start over, **M** mute.
- The dotted line under the scooper turns green when a drop would sit neatly.
- A scoop that leans off the one below creeps further as it melts. Lean too far
  and it, and everything on top of it, splats. Scoops above count as one weight,
  so a lean can be balanced back by leaning the next scoop the other way.
- The cone is handed over as soon as it has as many scoops as the order.
  Pay = right scoops × neatness × freshness, plus a tip for a fully right cone
  served quickly, plus a bonus for a perfect (neat) cone.
- Guests who wait too long walk off.
- Each day has a coin goal for 1-3 stars. After closing, buy stand upgrades:
  waffle cone, steady scooper, freezer fan, shady bench, sprinkles, painted sign.
- New flavors arrive on days 2, 4 and 6, orders grow to 5 scoops, and the
  scooper swings a bit faster each day. After the 7-day summer week the stand
  stays open in endless mode. Progress is saved in the browser between days.

## Files

- `js/rules.js`: all game rules and the stacking physics, no DOM (Node can load it).
- `js/game.js`: canvas drawing, touch/keyboard input, screens.
- `js/audio.js`: Web Audio sound effects.
- `tests/rules.test.js`: `node scoops/tests/rules.test.js`
- `tools/sim.js`: balance bot, `node scoops/tools/sim.js`
  (careful play gets 3 stars a day, random tapping about 1).
