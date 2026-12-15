# Password Vault

A puzzle game about what makes a password strong. Crack the careless locks of a very fictional town, then build
vaults of your own that the guessing bots can't open. Every lock teaches one idea.

Open `index.html` in a browser (it works from `file://` too). No build step, no CDN and no outside files: the vault
doors are CSS and the sounds are made with Web Audio, so the folder can be wrapped with Electron or NW.js for Steam
later. Placeholder art throughout.

## The 10 locks

| # | Type | Lock | Lesson |
|---|------|------|--------|
| 1 | Crack | The Side Door | Popular passwords fall first |
| 2 | Crack | The Bakery Safe | Pet names and birth years are public |
| 3 | Crack | The Accounts Cabinet | Keyboard walks (1qaz2wsx) are on every list |
| 4 | Build | Your First Lock | Length beats complexity (lowercase only, beat Brute Betty) |
| 5 | Crack | The Surf Shack | Look-alike swaps (5unsh1ne) don't help |
| 6 | Build | Greta's New Safe | Anything on your profile is weak |
| 7 | Crack | The Gym Locker | A leaked password plus a new number is not new |
| 8 | Crack | The Baron's Study | Security questions are public, but a second step stops you |
| 9 | Build | The Word Vault | Four random words beat the Supercluster, and you must remember them |
| 10 | Build | The Master Vault | One strong master password, never reused, typed from memory |

**Crack it** levels are a word puzzle: guess the password in 6 tries. Green is the right character in the right
spot, yellow is in the password somewhere else, grey isn't in it. The clue cards (profiles, posts, a leaked list,
the Big Book of Popular Passwords) are what make the guesses smart. Fail and the lock resets with two letters
revealed, for one star.

**Build it** levels have a live strength meter that splits your password into the pieces a guessing bot would try
(popular password, about you, dictionary word, keyboard pattern, year, random...) and shows which of the four bots
still get in: Guessy (10^3 guesses), Wordsmith (10^8), Brute Betty (10^11) and the Supercluster (10^14).

## Safety

The game shows a warning never to type a real password. Only stars and the sound setting are saved (in
`localStorage`); passwords you make in build levels stay in memory for the current visit only. The strength meter
is a simplified teaching model (inspired by how real estimators think about common lists, words, personal info and
patterns), not a security tool. All people, places and locks are made up.

## Code

- `js/rules.js`: levels, strength model, bots, word-puzzle feedback, stars. No DOM, so Node can run it.
- `js/game.js`: screens, input and sound.
- `tests/rules.test.js`: `node passwordvault/tests/rules.test.js` (no dependencies). Checks every crack secret is
  weak, every build level is solvable within its rules, and that four tile words beat the Supercluster but three don't.

**M** toggles sound.
