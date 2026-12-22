# Tiokompisarna

Svenskt mattespel för barn 5–8 år. Varje tal är en liten kompis som letar efter
den som fattas, så att de blir 5, 6, 7, 8, 9 eller 10 ihop. Målet är tiokompisarna:
9-1, 8-2, 7-3, 6-4 och 5-5. Sex hus (5–10), en tiofest och Slumphuset, där varje uppdrag
har ett eget tal mellan 5 och 10. Tre svårigheter.
Ingen tidspress: fel svar ger en snäll ledtråd och ett nytt försök.

Tre sorters uppdrag blandas i varje hus:
- `friend`: hitta kompisen som fattas. Huset har lika många fönster som talet.
- `hide`: några syns, resten gömmer sig under täcket. Hur många?
- `pairs`: para ihop alla som blir talet.

Lätt har prickar att räkna, Lagom har siffror och fönster, Klurig har bara
siffror och ibland tre kompisar. En omgång i Tiohuset går alltid igenom alla
fem tiokompisarna.

- `js/rules.js`: hus, svårigheter, uppdrag, ledtrådar (ingen DOM).
- `js/art.js`: byn, husen och kompisarna. `js/game.js`: skärmar och tryck.
- Spelet är helt tyst. Uppdraget visas i text och som räkning (7 + ? = 10).

Test: `node tiokompisarna/tests/rules.test.js`
