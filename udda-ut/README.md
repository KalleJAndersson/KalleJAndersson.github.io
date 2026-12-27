# Odd Duck Out (förr Udda Ut)

Spelets text är på engelska sedan 27 dec 2026 (Kalle).

Mappen heter fortfarande `udda-ut` så att länkar, topplistor och planner-id fungerar.

Ett sällskapsspel för alla åldrar: fyra saker visas, alla väljer vilken som ska bort.

## 🔍 Play alone
15 ledtrådar ur 15 olika lekar, en av de fyra sakerna är rätt. 600 p + upp till 400 för fart, och tiden
krymper från 14 till 7 sekunder. Bästa rundan sparas i `udda-ut.v1` och går till topplistan.
Ledtrådar som passar på flera saker hoppas över (`SOLO_SKIP` i `js/party-rules.js`). Kod: `js/alone.js`.

## 📺 Party (storskärm + mobiler, som Kahoot)
En dator eller tv startar partyt och visar rumskod + QR-kod. Alla går med på sin mobil
(2–12 spelare), väljer namn och ett djur, och röstar på fyra kort (★♥✿◆, olika färger).

Spellägen:
- **🐑 The Flock**: rösta som flest. 600 p + upp till 400 för fart.
- **👑 The Judge**: en i taget bestämmer i hemlighet, de andra gissar. Domaren får 250 p per
  person som läste hen rätt (bara 250 om alla gjorde det, för då var det för lätt).
- **🦄 Lone Unicorn**: 1000 p om ingen annan valde samma. Var ingen ensam får minsta gruppen 500.
- **🔍 The Clue**: ledtråden (sakens `why`) visas, hitta saken. 600 p + fartbonus.
- **🥚 The Golden Egg**: ett gömt ägg under en av sakerna. 800 p, 1000 om du är ensam. Ren tur.
- **🎲 Mix**: ett slumpat läge varje omgång (aldrig samma två gånger i rad).

64 kortlekar; varje party drar slumpade lekar i slumpad ordning.

Efter varje omgång visas staplar, vem som valde vad, en diskussionsfråga och en ⭐-bonus (+200)
till bästa motiveringen. Slutet har pall, utmärkelser (🐑 Flockdjuret, 🦄 Enstöringen,
🔮 Tankeläsaren, 🔍 Detektiven, 🥚 Äggjägaren, 🗣️ Bästa snacket, ⚡ Snabbast) och Dela.

Anslutning: WebRTC direkt mellan enheterna. PeerJS gratis publika broker (0.peerjs.com) används
bara för att hitta varandra (samma upplägg som Find Dermot: Hide & Seek Party). Ingen databas, inga konton.
Lokalt test: kör en PeerJS-server på port 9000 och öppna `?peer=127.0.0.1:9000`.

## 🔁 One device
Originalläget: **Pass it around** (alla röstar i hemlighet på samma mobil) eller **Point together**
(spelledaren räknar in rösterna). Direktlänk: `#en-enhet`.

Filer: `js/sets.js` (kortlekar), `js/rules.js` (en enhet), `js/party-rules.js` (party, utan DOM),
`js/host.js`, `js/phone.js`, `js/party-ui.js`, `js/net.js`, `js/start.js` (startmeny), `js/main.js`.
`vendor/` har PeerJS och qrcode-generator (MIT).

Tester: `node udda-ut/tests/rules.test.js` och `node udda-ut/tests/party.test.js`

🤝 Enas! är borttaget ur spelet (Kalle, 20 dec). Reglerna finns kvar i `party-rules.js` om det ska tillbaka.
