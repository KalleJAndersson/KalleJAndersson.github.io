# Fossil Hunt (hette Fossiljakt till 27 dec 2026)

En mysig jakt på dinosauriefossil, för alla åldrar. Bara engelska sedan 27 dec 2026 (Kalle). Mappen heter kvar, så länkar och topplista fungerar.

Öppna `index.html` i en webbläsare (det fungerar från `file://` också). Inget byggsteg, inget CDN och inga externa filer:
miljöerna ritas på en canvas och alla ljud syntetiseras med Web Audio, så mappen kan paketeras som den är med
Electron eller NW.js för Steam senare.

## Så spelar man

1. **Välj ett resmål** på kartan: Klippkusten, Röda öknen, Isvidden eller Regnskogsfloden.
2. **Svep metalldetektorn** över marken. Mätaren och pipet blir snabbare, ljusare och varmare ju närmare du kommer.
   Klicka (eller tryck *Gräv här* / mellanslag) där signalen är starkast. Varje plats gömmer tre fossil.
3. **Gräv fram fyndet** i utgrävningsrutan:
   - **Spade** (1) tar bort mycket jord snabbt men skadar benet om den kommer för nära.
   - **Skrapa** (2) är för leran och jorden närmare fossilet. Den repar benet lite om du skrapar direkt på det.
   - **Pensel** (3) skadar aldrig och är bäst på det sista fina lagret.
   Håll in och dra. Ju mer försiktig du är, desto fler stjärnor (skick) får fyndet.
4. **Samlarboken** fyller sig med 16 fossil, fyra per plats, från vanliga till mycket sällsynta.
   Bästa skicket sparas, och fossil du saknar dyker upp oftare.

Framsteg, språk och ljudval sparas i `localStorage`. **M** slår av och på ljudet.

## Ljud

`js/audio.js` bygger varje skrapning av korta korn av filtrerat brus plus små stenklick, så att inget drag låter
exakt likadant. Ljudet följer materialet: spaden ger ett mjukt, krispigt grävljud, skrapan ett raspigt metalldrag,
penseln ett luftigt "shhh". Stenar i jorden klingar, benet som tittar fram spelar stigande pentatoniska toner och ett
färdigt fynd får ett litet ackord med efterklang. Varje plats har egen bakgrundsmiljö (vågor och måsar, ökenvind,
isvind och klockspel, regnskogsfåglar).

## Filer

- `js/rules.js` – platser, fossilformer, utgrävningsregler, detektorsignal och samlarbok. Ingen DOM, så Node kan köra den.
- `js/audio.js` – alla ljud.
- `js/game.js` – ritning, skärmar och inmatning.
- `tests/rules.test.js` – `node fossiljakt/tests/rules.test.js` (inga beroenden). Testerna låter en försiktig
  "bot" gräva fram alla 16 fossil med tre stjärnor och kollar att bara spaden ger en stjärna.
