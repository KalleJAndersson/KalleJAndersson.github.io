/*
 * Squeaky Peek Party: words in English and Swedish. Each phone picks its own
 * language (saved as pp.lang), so one friend can play in Swedish while the
 * others play in English. The host only sends data; every phone writes its
 * own screens. In HTML: data-t="key" sets the text, data-tp="key" the placeholder.
 */
(function (root) {
  'use strict';
  var W = {
    en: {
      'lang.other': '🇸🇪 På svenska',
      'home.step1': 'Pick a photo', 'home.step2': 'Ask about it', 'home.step3': 'Friends wipe', 'home.step4': '…and guess!',
      'home.host': '🎉 Start a party', 'home.join': '📱 Join a party', 'home.prepare': '🗂️ Prepare photos for a party',
      'home.safe': '🔒 Photos go straight from phone to phone. Nothing is uploaded.',
      'home.howSum': 'ℹ️ How to play',
      'home.how': '2 to 8 players, each on their own phone. Everyone picks a photo or three from their own phone and asks a question about it, like where it was taken or who is in it. Then you take turns: the others wipe a dirty window on their phone to peek at your photo and answer. The less they wipe before a right answer, the more points. You say who got it right, or close. Add wrong answers to make it tap-to-answer, great for kids. The host can prepare up to 10 photos in advance.',
      'home.back': '← Squeaky Peek',
      'join.titleJoin': '📱 Join the party', 'join.titleHost': '🎉 Start a party', 'join.code': 'Room code', 'join.name': 'Your name',
      'join.namePh': 'Name', 'join.go': "Let's go ▶", 'join.back': '← Back',
      'prep.code': 'Room code', 'prep.opening': 'Opening the room…', 'prep.players': 'Players', 'prep.yours': 'Your photos',
      'prep.add': '📸 Add a photo', 'prep.addMore': '📸 Add another', 'prep.start': '▶ Start',
      'prep.friendsJoin': 'Friends join at the link or with the QR code.',
      'prep.noNet': "⚠️ Can't reach the matchmaking service. Check the internet and reload.",
      'prep.waitFriends': 'Waiting for friends to join…', 'prep.addOne': 'Add a photo so your friends have something to guess!',
      'prep.stillPicking': 'Still picking: {0}', 'prep.startAnyway': '. You can start anyway.',
      'prep.allSetHost': 'Everyone has a photo. Press Start!', 'prep.allSet': 'All set! Waiting for the host to start.',
      'prep.howManyHost': 'Add 1, 2, 3 or more photos, up to {0}. You can pick several at once.', 'prep.slot': 'Photo {0}', 'prep.optional': 'optional',
      'prep.howMany': 'Add 1, 2 or 3 photos, your choice. You can pick several at once.',
      'prep.preTitle': '🗂️ Prepare your party', 'prep.preHint': 'Add up to {0} photos. They stay saved on this phone only, until they are played or you delete them.',
      'prep.preGo': '🎉 Start the party now', 'prep.preBack': '← Back', 'prep.saved': 'Saved on this phone',
      'edit.repick': '🔄 Other photo', 'edit.q': 'Your question', 'edit.qPh': 'Or write your own question', 'edit.a': 'The answer',
      'edit.aPh': "e.g. Grandma's kitchen", 'edit.tap': '👆 Tap answers', 'edit.tapOn': 'On', 'edit.tapOff': 'Off',
      'edit.tapHelp': 'Friends tap instead of typing. Add 1, 2 or 3 wrong answers.',
      'edit.w': 'Wrong answer {0}', 'edit.wOpt': 'Wrong answer {0} (optional)',
      'edit.cancel': 'Cancel', 'edit.save': '✔ Save',
      'edit.needQ': 'Pick or write a question.', 'edit.needA': 'Write the answer, so you know who got it.',
      'edit.needW': 'Tap answers are on: add at least 1 wrong answer, or turn them off.',
      'edit.getting': '📸 Getting your photo ready…', 'edit.badFile': "That file didn't work. Try another photo.",
      'q.where': 'Where was this taken?', 'q.when': 'When was this taken?', 'q.who': 'Who is this?', 'q.what': 'What is it?',
      'msg.inTitle': "You're in!", 'msg.full': 'The party is full', 'msg.fullText': 'Up to {0} players.',
      'msg.nextYours': 'Next photo is yours to guess', 'msg.nextText': "{0}'s photo is on now. You join from the next one.",
      'msg.gone': 'Disconnected', 'msg.goneText': 'The party ended or the connection dropped. Reload to join again.',
      'peek.photoOf': "📸 {0}'s photo", 'peek.loading': 'Loading photo…', 'peek.ansPh': 'Your answer', 'peek.send': 'Send',
      'peek.wait': 'Wait for it…', 'peek.typeFirst': 'Type an answer first', 'peek.sent': '🔒 Sent with {0} still dirty! Waiting for the others…',
      'peek.clean': '{0} clean', 'peek.ready': 'Get ready… {0}', 'peek.secs': '{0} s',
      'peek.noSwipes': 'Out of swipes! Time to answer.', 'peek.dry': 'Ran dry. Lift and swipe again.',
      'own.yours': '📸 Your photo!',
      'judge.title': 'Who got it?', 'judge.yourA': 'Your answer:', 'judge.reveal': '🎉 Reveal',
      'judge.right': 'Right', 'judge.close': 'Close', 'judge.wrong': 'Nope',
      'wait.checking': '{0} is checking the answers…', 'wait.skip': 'Skip: let the game judge',
      'rev.wiped': '{0} wiped', 'rev.none': 'no answer', 'rev.owner': 'for a photo friends could read',
      'rev.next': 'Next photo ▶', 'rev.last': 'See who won 🏆', 'rev.of': 'Photo {0} of {1}. The host goes on.',
      'end.title': '🏆 Results', 'end.share': '📤 Share', 'end.again': '📸 New photos, play again',
      'end.wait': 'The host can start a new round with new photos.', 'end.copied': 'Copied!',
      'aw.mind': 'Mind reader', 'aw.eagle': 'Eagle eyes', 'aw.story': 'Best photographer', 'aw.close': 'So close',
      'err.name': 'Type your name.', 'err.code': 'The room code has 4 letters.', 'err.joining': 'Joining…',
      'err.noRoom': "No party with that code. Check the host's phone.", 'err.conn': 'Could not connect ({0}). Be on the same Wi-Fi as the host.',
      'player': 'Player'
    },
    sv: {
      'lang.other': '🇬🇧 In English',
      'home.step1': 'Välj ett foto', 'home.step2': 'Ställ en fråga', 'home.step3': 'Kompisar torkar', 'home.step4': '…och gissar!',
      'home.host': '🎉 Starta ett party', 'home.join': '📱 Gå med', 'home.prepare': '🗂️ Förbered foton till ett party',
      'home.safe': '🔒 Fotona går direkt från mobil till mobil. Inget laddas upp.',
      'home.howSum': 'ℹ️ Så spelar man',
      'home.how': '2 till 8 spelare, var och en på sin mobil. Alla väljer ett till tre foton från sin egen mobil och ställer en fråga om fotot, till exempel var det togs eller vem det är. Sedan turas ni om: de andra torkar ett smutsigt fönster på sin mobil för att kika på ditt foto och svarar. Ju mindre de torkar innan de svarar rätt, desto fler poäng. Du säger vem som hade rätt, eller nästan rätt. Lägg till fel svar så blir det tryck-svar, perfekt för barn. Värden kan förbereda upp till 10 foton i förväg.',
      'home.back': '← Squeaky Peek',
      'join.titleJoin': '📱 Gå med i partyt', 'join.titleHost': '🎉 Starta ett party', 'join.code': 'Rumskod', 'join.name': 'Ditt namn',
      'join.namePh': 'Namn', 'join.go': 'Kör ▶', 'join.back': '← Tillbaka',
      'prep.code': 'Rumskod', 'prep.opening': 'Öppnar rummet…', 'prep.players': 'Spelare', 'prep.yours': 'Dina foton',
      'prep.add': '📸 Lägg till ett foto', 'prep.addMore': '📸 Lägg till ett till', 'prep.start': '▶ Starta',
      'prep.friendsJoin': 'Kompisar går med via länken eller QR-koden.',
      'prep.noNet': '⚠️ Når inte kopplingstjänsten. Kolla internet och ladda om.',
      'prep.waitFriends': 'Väntar på att kompisar ska gå med…', 'prep.addOne': 'Lägg till ett foto så att kompisarna har något att gissa på!',
      'prep.stillPicking': 'Väljer fortfarande: {0}', 'prep.startAnyway': '. Du kan starta ändå.',
      'prep.allSetHost': 'Alla har ett foto. Tryck på Starta!', 'prep.allSet': 'Klart! Väntar på att värden ska starta.',
      'prep.howManyHost': 'Lägg till 1, 2, 3 eller fler foton, upp till {0}. Du kan välja flera på en gång.', 'prep.slot': 'Foto {0}', 'prep.optional': 'frivilligt',
      'prep.howMany': 'Lägg till 1, 2 eller 3 foton, du väljer. Du kan välja flera på en gång.',
      'prep.preTitle': '🗂️ Förbered ditt party', 'prep.preHint': 'Lägg till upp till {0} foton. De sparas bara på den här mobilen, tills de har spelats eller du tar bort dem.',
      'prep.preGo': '🎉 Starta partyt nu', 'prep.preBack': '← Tillbaka', 'prep.saved': 'Sparat på den här mobilen',
      'edit.repick': '🔄 Annat foto', 'edit.q': 'Din fråga', 'edit.qPh': 'Eller skriv en egen fråga', 'edit.a': 'Svaret',
      'edit.aPh': 't.ex. Mormors kök', 'edit.tap': '👆 Tryck-svar', 'edit.tapOn': 'På', 'edit.tapOff': 'Av',
      'edit.tapHelp': 'Kompisarna trycker i stället för att skriva. Lägg till 1, 2 eller 3 fel svar.',
      'edit.w': 'Fel svar {0}', 'edit.wOpt': 'Fel svar {0} (frivilligt)',
      'edit.cancel': 'Avbryt', 'edit.save': '✔ Spara',
      'edit.needQ': 'Välj eller skriv en fråga.', 'edit.needA': 'Skriv svaret, så att du vet vem som hade rätt.',
      'edit.needW': 'Tryck-svar är på: skriv minst 1 fel svar, eller stäng av dem.',
      'edit.getting': '📸 Gör i ordning ditt foto…', 'edit.badFile': 'Den filen fungerade inte. Prova ett annat foto.',
      'q.where': 'Var togs det här?', 'q.when': 'När togs det här?', 'q.who': 'Vem är det här?', 'q.what': 'Vad är det här?',
      'msg.inTitle': 'Du är med!', 'msg.full': 'Partyt är fullt', 'msg.fullText': 'Max {0} spelare.',
      'msg.nextYours': 'Nästa foto får du gissa på', 'msg.nextText': '{0}s foto visas nu. Du är med från nästa.',
      'msg.gone': 'Frånkopplad', 'msg.goneText': 'Partyt tog slut eller kontakten bröts. Ladda om för att gå med igen.',
      'peek.photoOf': '📸 {0}s foto', 'peek.loading': 'Laddar foto…', 'peek.ansPh': 'Ditt svar', 'peek.send': 'Skicka',
      'peek.wait': 'Vänta lite…', 'peek.typeFirst': 'Skriv ett svar först', 'peek.sent': '🔒 Skickat med {0} kvar smutsigt! Väntar på de andra…',
      'peek.clean': '{0} rent', 'peek.ready': 'Gör dig redo… {0}', 'peek.secs': '{0} s',
      'peek.noSwipes': 'Slut på drag! Dags att svara.', 'peek.dry': 'Torr svamp. Lyft och dra igen.',
      'own.yours': '📸 Ditt foto!',
      'judge.title': 'Vem hade rätt?', 'judge.yourA': 'Ditt svar:', 'judge.reveal': '🎉 Visa',
      'judge.right': 'Rätt', 'judge.close': 'Nästan', 'judge.wrong': 'Nej',
      'wait.checking': '{0} kollar svaren…', 'wait.skip': 'Hoppa över: låt spelet bedöma',
      'rev.wiped': '{0} torkat', 'rev.none': 'inget svar', 'rev.owner': 'för ett foto kompisarna kunde läsa',
      'rev.next': 'Nästa foto ▶', 'rev.last': 'Vem vann? 🏆', 'rev.of': 'Foto {0} av {1}. Värden går vidare.',
      'end.title': '🏆 Resultat', 'end.share': '📤 Dela', 'end.again': '📸 Nya foton, spela igen',
      'end.wait': 'Värden kan starta en ny omgång med nya foton.', 'end.copied': 'Kopierat!',
      'aw.mind': 'Tankeläsaren', 'aw.eagle': 'Örnögat', 'aw.story': 'Bästa fotografen', 'aw.close': 'Så nära',
      'err.name': 'Skriv ditt namn.', 'err.code': 'Rumskoden har 4 bokstäver.', 'err.joining': 'Går med…',
      'err.noRoom': 'Inget party med den koden. Kolla värdens mobil.', 'err.conn': 'Kunde inte ansluta ({0}). Var på samma wifi som värden.',
      'player': 'Spelare'
    }
  };

  function saved() { try { return localStorage.getItem('pp.lang'); } catch (e) { return null; } }
  var lang = saved() || (/^sv/i.test((root.navigator && navigator.language) || '') ? 'sv' : 'en');
  if (!W[lang]) lang = 'en';

  function t(key) {
    var s = (W[lang] && W[lang][key]) || W.en[key] || key, args = arguments;
    return s.replace(/\{(\d)\}/g, function (_, i) { var v = args[+i + 1]; return v == null ? '' : v; });
  }
  function apply(doc) {
    doc = doc || document;
    doc.documentElement.lang = lang;
    [].forEach.call(doc.querySelectorAll('[data-t]'), function (e) { e.textContent = t(e.dataset.t); });
    [].forEach.call(doc.querySelectorAll('[data-tp]'), function (e) { e.placeholder = t(e.dataset.tp); });
  }
  function set(l) {
    if (!W[l]) return;
    lang = l;
    try { localStorage.setItem('pp.lang', l); } catch (e) { /* private */ }
    apply();
  }

  root.PPi18n = { t: t, apply: apply, set: set, get: function () { return lang; }, WORDS: W };
})(typeof self !== 'undefined' ? self : this);
