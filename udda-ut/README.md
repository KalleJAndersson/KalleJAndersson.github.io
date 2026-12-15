# Udda Ut

Ett sällskapsspel för alla åldrar: fyra saker visas, alla väljer vilken som ska bort,
och det som flest väljer räknas som rätt. Sedan diskuterar man hur man tänkte.

- **Skicka runt**: alla röstar i hemlighet på samma enhet. Röstar du med majoriteten får du 1 poäng.
  Vid oavgjort får alla på de ledande sakerna poäng, och ni kan rösta om.
- **Peka samtidigt**: för stora grupper. Spelledaren räknar in rösterna.
- Efter varje omgång kan gruppen ge 1 bonuspoäng till den bästa motiveringen.

Filer: `js/sets.js` (kortlekar, lätt att fylla på), `js/rules.js` (regler utan DOM),
`js/main.js` (gränssnitt). Inget nätverk eller CDN, så mappen kan packas i Electron/NW.js.

Tester: `node udda-ut/tests/rules.test.js`
