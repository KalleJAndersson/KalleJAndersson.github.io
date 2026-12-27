/*
 * Photo Peek Party: all words on the screens, in one place. The host only sends
 * data; every phone writes its own screens. In HTML: data-t="key" sets the text,
 * data-tp="key" the placeholder.
 */
(function (root) {
  'use strict';
  var W = {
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
  };

  function t(key) {
    var s = W[key] || key, args = arguments;
    return s.replace(/\{(\d)\}/g, function (_, i) { var v = args[+i + 1]; return v == null ? '' : v; });
  }
  function apply(doc) {
    doc = doc || document;
    [].forEach.call(doc.querySelectorAll('[data-t]'), function (e) { e.textContent = t(e.dataset.t); });
    [].forEach.call(doc.querySelectorAll('[data-tp]'), function (e) { e.placeholder = t(e.dataset.tp); });
  }

  root.PPi18n = { t: t, apply: apply };
})(typeof self !== 'undefined' ? self : this);
