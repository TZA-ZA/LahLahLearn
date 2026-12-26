export const SIGNS = [];

const sg = (cat, rows) => rows.forEach(([id, l, how, extra]) => SIGNS.push(Object.assign({ id, l, how, cat }, extra || {})));

export const FSP = {
  a: 'Fist with your thumb at the side.',
  b: 'Flat hand up, fingers together, thumb across your palm.',
  c: 'Curve your hand like the letter C.',
  d: 'Pointer finger up. Other fingers touch your thumb in a circle.',
  e: 'Curl your fingers down. Thumb tucks under them.',
  f: 'Touch thumb and pointer together. Other three fingers stay up.',
  g: 'Pointer and thumb point sideways, like holding something small.',
  h: 'Pointer and middle finger point sideways together.',
  i: 'Little finger up. Other fingers in a fist.',
  j: 'Little finger up. Draw a J in the air.',
  k: 'Pointer and middle finger up in a V. Thumb touches the middle one.',
  l: 'Pointer finger up and thumb out, like an L.',
  m: 'Thumb tucked under three fingers.',
  n: 'Thumb tucked under two fingers.',
  o: 'All fingertips touch your thumb to make an O.',
  p: 'Like K, but pointing down.',
  q: 'Like G, but pointing down.',
  r: 'Cross your pointer and middle fingers.',
  s: 'Fist with your thumb across the front.',
  t: 'Fist with your thumb between pointer and middle finger.',
  u: 'Pointer and middle finger up, together.',
  v: 'Pointer and middle finger up, apart, like a peace sign.',
  w: 'Pointer, middle and ring fingers up, apart.',
  x: 'Bend your pointer finger like a hook.',
  y: 'Thumb and little finger out.',
  z: 'Draw a Z in the air with your pointer finger.',
};

export const signOf = id => SIGNS.find(x => x.id === id);

export function init() {
  sg('words', [
    ['hello', 'Hello', 'Flat hand by your forehead. Move it away, like a wave.'],
    ['yes', 'Yes', 'Make a fist. Nod it up and down, like a nodding head.'],
    ['no', 'No', 'Tap pointer and middle finger on your thumb, like a mouth closing.'],
    ['please', 'Please', 'Flat hand on your chest. Rub it in a circle.'],
    ['thanks', 'Thank you', 'Flat fingertips touch your chin. Move your hand forward.'],
    ['sorry', 'Sorry', 'Make a fist. Rub it in a small circle on your chest.'],
    ['help', 'Help', 'Fist with thumb up, resting on your other flat hand. Lift both up.'],
    ['more', 'More', 'Pinch the fingers of both hands. Tap them together.'],
    ['done', 'All done', 'Open both hands. Turn them outward.'],
    ['stop', 'Stop', 'Flat hand chops down onto your other flat hand.'],
    ['wait', 'Wait', 'Hold both hands out, palms up. Wiggle your fingers.'],
    ['good', 'Good job', 'Thumbs up. Or clap your hands.'],
    ['play', 'Play', 'Thumb and little finger out on both hands. Shake them.'],
    ['friend', 'Friend', 'Hook your pointer fingers together. Then swap which one is on top.'],
    ['family', 'Family', 'Make two circles with your hands. Sweep them around in front of you.'],
    ['eat', 'Eat', 'Bunch your fingertips together. Tap them to your mouth.'],
    ['drink', 'Drink', 'Hold a pretend cup. Tip it to your mouth.'],
    ['water', 'Water', 'Hold up three fingers like a W. Tap them on your chin.'],
    ['sleep', 'Sleep', 'Rest your cheek on your flat hands, like a pillow.'],
    ['toilet', 'Toilet', 'Make a fist with your thumb between two fingers. Shake it.'],
    ['school', 'School', 'Clap your hands two times.'],
    ['home', 'Home', 'Touch your fingertips to your mouth, then to your cheek.'],
    ['love', 'Love', 'Cross both arms over your chest, like a hug.'],
    ['me', 'Me', 'Point to your chest.'],
    ['you', 'You', 'Point to the person.'],
    ['name', 'Name', 'Tap two fingers of one hand on two fingers of the other.'],
    ['learn', 'Learn', 'Pick up something from your open hand. Move it to your forehead.'],
  ]);
  sg('feel', [
    ['happy', 'Happy', 'Brush your flat hand up your chest two times. Smile.'],
    ['sad', 'Sad', 'Open hands in front of your face. Slide them down slowly.'],
    ['angry', 'Angry', 'Curl your fingers in front of your face. Pull them in tight.'],
    ['scared', 'Scared', 'Hold both hands by your chest. Shake them a little.'],
    ['tired', 'Tired', 'Put your fingertips on your chest. Let your hands drop.'],
    ['calm', 'Calm', 'Both flat hands, palms down. Move them slowly down.'],
    ['proud', 'Proud', 'Thumb up on your chest. Slide it up.'],
    ['worried', 'Worried', 'Rub your hands together slowly. Look gently down.'],
  ]);
  sg(
    'letters',
    'abcdefghijklmnopqrstuvwxyz'.split('').map(c => ['L-' + c, c.toUpperCase(), FSP[c], { ch: c.toUpperCase() }]),
  );
  sg(
    'numbers',
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => [
      'N-' + n,
      String(n),
      n <= 5 ? 'Hold up ' + n + (n === 1 ? ' finger.' : ' fingers.') : 'Hold up 5 fingers on one hand and ' + (n - 5) + ' on the other.',
      { n },
    ]),
  );
}
