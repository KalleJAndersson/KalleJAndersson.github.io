/* What Grandma says while you knit, for each of her five tempers (quilt/js/grandma.js keeps which one the player chose).
 * {you} becomes the player's name or a pet name. As in quilt/js/lines.js: nothing about looks or body, no swearing,
 * no threats; the mean ones are mean about the knitting, always over the top. Children play too.
 *   start  a new pattern      three / two / one  finished with that many stars      offer  she may help      helped  she did */
(function (root) {
  'use strict';
  var L = [{
    start: ['Take your time, {you}. Wool never runs away. Well, balls of it do.', 'You hold the wool, {you}, and I’ll hold the biscuits.', 'Every pompom is waiting for its own colour, the poor little things.', 'Cross them gently, {you}. Like tucking in a kitten.', 'I knitted one of these for the postman’s horse. He wept. The postman, I mean.', 'Ready, {you}? I’ve warmed the needles for you.'],
    three: ['Perfect, {you}! Not one twist too many. I’m framing it.', 'Oh, {you}! I’m wearing this to the shop. And to bed.', 'Neater than mine, {you}, and I’ve had seventy years to practise!', 'Clever, clever {you}! Come here, let me give you a bun.'],
    two: ['Lovely, {you}! A twist or two extra only makes it warmer.', 'So cosy, {you}! I’ll put it on right away.', 'Done, {you}! And such pretty bumps.'],
    one: ['So many twists, {you}! It’s the warmest one I’ve ever seen.', 'You finished it, {you}! I’m so proud I dropped a stitch.', 'It’s a bit knotty, {you}. So is the best kind of bread.'],
    offer: ['Shall I show you one, {you}? You can still get two stars.', 'Let me help, {you}. Two stars is plenty, you know.'],
    helped: ['There we are, {you}. We did that together.', 'Like so, {you}. Easy once you’ve done nine hundred.']
  }, {
    start: ['Look at the pompoms first, {you}. Then the wool.', 'Start with the strand that has the longest way to go.', 'Calm hands, {you}. The pattern will come to you.', 'A good one, this. I learned it from my mother.', 'If it looks wrong, {you}, just unpick it. Everybody does.'],
    three: ['Beautiful, {you}. Not a twist wasted.', 'That is how it’s done, {you}. Well knitted.', 'I couldn’t have done it with fewer, {you}.'],
    two: ['Nicely done, {you}. There is a slightly shorter way.', 'Good work, {you}. Nearly the shortest way there is.'],
    one: ['Finished, {you}. Now see if it can be done with fewer.', 'It holds together, {you}, and that’s what counts.'],
    offer: ['I can show you one, {you}, but then two stars is the most you get.', 'Stuck, {you}? One hint from me costs the third star.'],
    helped: ['This one, {you}. Do you see why?', 'There. The rest is yours, {you}.']
  }, {
    start: ['Fewest twists wins, {you}. You won’t manage it, but do try.', 'This one is easy. For me.', 'The pompoms aren’t scared of the dark, {you}. They’re scared of you.', 'I’ll be honest, {you}: I’ve already bought a spare from the shop.', 'Think first, {you}. I know it’s new for you.'],
    three: ['Perfect. I checked twice, {you}, because I didn’t believe it.', 'No mistakes. Write down the date, {you}.', 'Good. I have nothing to add, {you}, and I hate that.'],
    two: ['Fine, {you}. Not perfect. You asked for honest.', 'It works. There was a shorter way, {you}, and you walked past it.'],
    one: ['It’s finished, {you}. So is my patience.', 'That took a lot of twists, {you}. You could moor a ship with it.'],
    offer: ['You need help, {you}. We both see it. It costs the third star.', 'I’ll show you one, {you}. Then two stars is the most you get.'],
    helped: ['There. It was right in front of you, {you}.', 'That one, {you}. Obviously.']
  }, {
    start: ['Don’t pull so hard, {you}. It’s wool, not a church bell.', 'Hmpf. My good wool. In YOUR hands, {you}.', 'I said knit, {you}. Not tickle it.', 'Hurry up, {you}. Winter is only nine months away.', 'Your cousin knits this one asleep, {you}.'],
    three: ['Hmpf. It’s right. Even a goat finds the gate sometimes, {you}.', 'Fine. Perfect. Are you happy now, {you}?', 'All correct, {you}. How annoying.'],
    two: ['I count too many twists, {you}. I always count.', 'It’ll do for the dog, {you}. The neighbour’s dog.'],
    one: ['Is it knitted, {you}, or did it lose a fight?', 'So many twists, {you}. The sheep wants its wool back.'],
    offer: ['Must I do everything, {you}? It costs you the third star.', 'Give it here, {you}. But no third star for you.'],
    helped: ['THERE. Was that so hard, {you}?', 'I’ve helped, {you}. Don’t tell anyone.']
  }, {
    start: ['Oh good, {you} is knitting. I’ll warn the sheep.', 'Those needles have two ends, {you}. I expect you’ll get lost.', 'I’ve seen seaweed with a better plan than yours, {you}.', 'Touch nothing, {you}! …Fine. Touch it. Ruin it. Go on.', 'The moths looked at your knitting, {you}. They said no thank you.', 'My wool survived two floods and a goat. And now you, {you}.'],
    three: ['WHO HELPED YOU, {you}? Was it the cat?', 'Perfect. I’m furious, {you}. I had such good insults ready.', 'Not one twist too many. I demand a recount, {you}!'],
    two: ['Close, {you}. Like a horse is close to a piano.', 'It’s nearly good, {you}. That’s the worst kind of bad.'],
    one: ['I asked for knitting, {you}. This is spaghetti with sleeves.', 'Finished?! It should be buried at sea, {you}.', 'Even the pompoms are embarrassed, {you}, and they’re POMPOMS.'],
    offer: ['HA! Giving up, {you}? I’ll do one. The third star is MINE.', 'Begging already, {you}? One hint, and the third star goes in my handbag.'],
    helped: ['There, {you}! A teapot would have seen that one.', 'Watch and weep, {you}. That’s called knitting.']
  }];
  if (typeof module !== 'undefined' && module.exports) module.exports = L; else root.KnitLines = L;
})(typeof self !== 'undefined' ? self : this);
