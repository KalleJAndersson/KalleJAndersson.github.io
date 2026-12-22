# Bokstavsmasken

Svenskt bokstavsspel för barn 5–8 år. Barnet pekar på en sak som börjar på,
slutar på eller innehåller en bokstav, och masken växer med varje bokstav.
Tio banor, fyra svårigheter, sex slumpade uppdrag per omgång.
På Lätt och Lagom frågar de tre första banorna bara efter S O L A R M I V E, och
sedan lägger varje bana till några bokstäver (`nya` i `js/words.js`). Ingen tidspress:
fel svar ger en snäll ledtråd och ett nytt försök.

- `js/words.js`: banorna och orden. Lägg till ett föremål genom att lägga till
  en rad, med alla namn ett barn kan tänkas säga (`'🦆 anka|and|fågel'`).
- `js/rules.js`: uppdrag, svårigheter, ledtrådar (ingen DOM).
- `js/art.js`: bakgrunder och masken. `js/game.js`: skärmar, röst, ljud.
- Rösten är enhetens egen svenska talsyntes. Saknas den är spelet tyst men
  uppdraget syns i text och bild.

Test: `node bokstavsmasken/tests/rules.test.js`
