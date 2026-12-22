// Story notes found around the hotel. Names are of missing guests (all invented).
export const NOTES = {
  'tag': { title: 'A laundry tag', body: 'Room 9. One small green jacket, child\'s, much patched. Owner not found. Do not return to sender.' },
  'list': { title: 'Laundry list, in a careful hand', body: 'Sheets: 212. Pillowcases: 400. Lights: 211.\n\nThe Caretaker says the count must be even before the season can end. One more.' },
  'apron': { title: 'Note pinned to an apron', body: 'Cook — the new girl says she saw a little light walking about the drying room after midnight. Told her it was moths. Told her to keep her lamp turned down. — M.' },
  'menu': { title: 'Tonight\'s menu', body: 'Soup of the day.\nSoup of the night.\nSoup.\n\n(Scrawled underneath:) he can smell a candle through two walls.' },
  'receipt': { title: 'A dumbwaiter receipt', body: 'Sent up to the Lamp Room: 3 hand lanterns, 1 bicycle lamp, 1 lighthouse bulb (cracked), 1 child\'s torch, brass. Received: everything but the torch.' },
  'drawing': { title: 'A crayon drawing', body: 'A tall man with a lampshade head, holding many little suns on strings. One of the suns has a green coat, a cap with goggles and two brown dots for eyes.' },
  'tickets': { title: 'Music box ticket', body: 'ADMIT ONE to the Dancing Hour. The dancers turn in the order of the picture. They do not like to be watched out of turn.' },
  'keeper': { title: 'A page from the Doll Keeper\'s ledger', body: 'Dolls mended: 31. Dolls who ran off: 2 (they are always the lit ones).\nNote to self — she cannot bear the light on her face. Keep the nursery dark.' },
  'flood': { title: 'Maintenance notice', body: 'The boiler pipes have burst AGAIN. Guests are asked not to swim in the basement. Something has been eating the mops.' },
  'mirror': { title: 'Written on a fogged mirror', body: 'LIGHT REMEMBERS WHERE IT HAS BEEN' },
  'boatman': { title: 'Scratched into the raft', body: 'Don\'t splash. Don\'t splash. Don\'t splash. It follows the rings in the water.' },
  'guestbook': { title: 'The guest book', body: 'Arrived: Mr. Abel Finch (lantern). Miss Odile Marr (candle). The Penhallow twins (two night-lights). Dr. Ivo Brand (miner\'s lamp). Little Wren Ashby (torch, brass).\n\nDeparted: — \n\nNobody ever signed out.' },
  'hook': { title: 'A brass tag on an empty hook', body: 'No. 1.\nTHE FIRST LIGHT.\nTaken from the nursery window the winter the hotel opened. Still missing.\n\nThe tag is warm. It is shaped exactly like your torch.' },
  'caretaker': { title: 'A letter, never sent', body: 'I only wanted to keep the dark away from them. I collected every light so nothing could hurt in the night. I did not know a light cannot be kept. It can only be given.' },
  'lantern': { title: 'Inscription on the great lantern', body: 'ALL THE LIGHTS THAT WERE TAKEN WAIT HERE. ONE WHO CARRIES A FLAME MAY OPEN THE DOOR — BUT ONLY BY LETTING GO.' },
};

export const AREAS = {
  laundry: 'The Laundry', kitchen: 'The Kitchen', toys: 'The Toy Room', basement: 'The Flooded Basement', lamps: 'The Lamp Room', roof: 'The Roof',
};

export const DEATH_LINES = ['The dark keeps you.', 'Your light went out.', 'Not yet.', 'Again.', 'Try the dark.', 'Something small was lost.'];

export const ENDINGS = {
  leave: {
    title: 'One Small Light',
    text: 'You keep your torch. You climb down the drainpipe into the rain and you do not look back. Behind you, one by one, the windows of the hotel go dark.\n\nYou are free. You are alone. There was another way this could have gone.',
  },
  free: {
    title: 'Every Window Lit',
    text: 'You set the torch in the great lantern and let go. Every light the hotel ever took rises out of it like sparks from a bonfire, through the roof and up into the morning.\n\nIn the hotel there is only a small patched cap with brass goggles on the floor, still warm.',
  },
  secret: {
    title: 'The Last Lamplighter',
    text: 'You hold up the thirty lost sparks and they catch, one from another, until you are bright enough to give and still keep a flame. The lights go home. The Caretaker\'s bulb flickers, softens, and goes out at last, like a long breath.\n\nEvery night after, a small figure in a patched green jacket and goggles walks the empty halls and lights the lamps, so that nobody, anywhere in that hotel, is ever afraid of the dark again.',
  },
};
