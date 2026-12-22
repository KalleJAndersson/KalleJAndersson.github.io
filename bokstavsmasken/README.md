# Bokstavsmasken

Svenskt bokstavsspel för barn 5–8 år. Barnet pekar på en sak som börjar på,
slutar på eller innehåller en bokstav, och masken växer med varje bokstav.
Tio banor, fyra svårigheter, sex slumpade uppdrag per omgång.
På Lätt och Lagom kommer bokstäverna i tre steg (`STEPS` i `js/words.js`): Nivå 1
S O L A R M I V E, Nivå 2 lägger till T Å N D K Ö P J H och Nivå 3 resten. Ingen tidspress:
fel svar ger en snäll ledtråd och ett nytt försök.

- `js/words.js`: banorna och orden. Lägg till ett föremål genom att lägga till
  en rad, med alla namn ett barn kan tänkas säga (`'🦆 anka|and|fågel'`).
- `js/rules.js`: uppdrag, svårigheter, ledtrådar (ingen DOM).
- `js/art.js`: bakgrunder och masken. `js/game.js`: skärmar, röst, ljud.
- Rösten är enhetens egen svenska talsyntes. Saknas den är spelet tyst men
  uppdraget syns i text och bild.

Test: `node bokstavsmasken/tests/rules.test.js`
