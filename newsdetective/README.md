# The Headline Detective

A fake-news detective puzzle for all ages. Every case is a small news feed where **one story is made up**.
Spend a limited number of **leads** on fact-checks, point out the fake and back it up with evidence.

All towns, outlets, writers and events are invented. No real people or news brands appear.

Open `index.html` in a browser (works from `file://`). No build step, no CDN, no external files: photos are
placeholder SVG scenes and sounds are synthesised with Web Audio, so the folder can be wrapped with Electron or
NW.js for Steam later.

## How to play

1. Open a story in the feed.
2. Spend a lead on a check (each costs one, re-reading is free):
   - **Check the source**: who runs the site, how old it is, is it a copycat of a trusted outlet?
   - **Check the writer**: a real person with a history, or a name with no past?
   - **Trace the photo**: where did the picture first appear?
   - **Look for other reports**: do trusted outlets or the people involved confirm it?
   - **Verify the quote**: does the person or study exist, and did they say this?
3. Press **This one is fake!** and tick the clues that prove it. Manipulative wording (ALL CAPS, "share before
   it's deleted") can always be cited for free.

Scoring: 100 for the right story, +30 per real red flag cited, −20 per clue that was actually fine,
+15 per unused lead. Three stars need two or more real red flags and no wrong ones. A wrong accusation scores 0.

The debrief stamps every story TRUE or FAKE, shows every clue, and explains the lesson. Several true stories are
deliberately wild ("Lost wedding ring found inside a fish") and some fakes are calm, so you learn to check rather than guess.

## Editions

| Edition | Cases | Leads | Clues marked for you |
|---|---|---|---|
| 1. Cub Reporter | 3 cases, 3 stories | 7–8 | yes |
| 2. Fact Finder | 3 cases, 4 stories | 7–8 | yes |
| 3. Senior Sleuth | 2 cases, 4 stories | 6 | no |
| 4. Chief Investigator | 2 cases, 4 stories | 5 | no, and the fakes use calm wording |

Progress, best stars and mute are saved in `localStorage`. **M** toggles sound, **Esc** closes a story.

## Files

- `js/cases.js`: outlets, writers, checks and all 10 cases. No DOM.
- `js/rules.js`: leads, checks, accusations, scoring, unlocking, ranks. No DOM.
- `js/game.js`: screens, placeholder photos, sounds and input.
- `tests/rules.test.js`: `node newsdetective/tests/rules.test.js` (no dependencies). Checks that each case has exactly
  one fake, true stories never raise a red flag, fakes raise at least two, editions get harder, a perfect and a
  careful bot get three stars everywhere, and a guesser averages under 4 of 30 stars.
