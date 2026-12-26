import { P } from '../core/state.js';
import { LANG, tr } from '../i18n/translate.js';
import { OBJ } from '../learn/generators.js';

export const INT_L = [
  ['animals', '🐶', 'Animals'],
  ['dinosaurs', '🦕', 'Dinosaurs'],
  ['space', '🚀', 'Space'],
  ['vehicles', '🚗', 'Vehicles'],
  ['sea', '🐠', 'The sea'],
  ['music', '🎵', 'Music'],
  ['trains', '🚂', 'Trains'],
  ['robots', '🤖', 'Robots'],
  ['art', '🎨', 'Drawing'],
  ['building', '🧱', 'Building'],
  ['football', '⚽', 'Football'],
  ['cooking', '🍳', 'Cooking'],
  ['nature', '🌳', 'Nature'],
  ['heroes', '🦸', 'Superheroes'],
  ['dancing', '💃', 'Dancing'],
  ['games', '🎮', 'Games'],
];

export const LIKE_L = [
  ['draw', '✏️', 'Draw'],
  ['build', '🧩', 'Build'],
  ['run', '🏃', 'Run and jump'],
  ['read', '📖', 'Look at books'],
  ['listen', '🎧', 'Listen to music'],
  ['quiet', '🤫', 'Quiet time'],
  ['outside', '🌤️', 'Play outside'],
  ['pretend', '🎭', 'Pretend play'],
];

export const DISL_L = [
  ['loud', '🔊', 'Loud sounds'],
  ['crowd', '👥', 'Big crowds'],
  ['bright', '💡', 'Bright lights'],
  ['touch', '🧶', 'Itchy things'],
  ['surprise', '🎁', 'Surprises'],
  ['change', '🔀', 'Sudden changes'],
];

export const TALK_STEPS = [
  ['👀', 'Look at the person', 'Look at their face or nose. A quick look is fine.'],
  ['👋', 'Say hello', 'Say "Hi" or wave your hand.'],
  ['🙋', 'Say your name', '"I am ..." Then ask, "What is your name?"'],
  ['❓', 'Ask one question', '"Do you like dogs?" or "What do you like to play?"'],
  ['👂', 'Listen', 'Wait. Let them finish talking.'],
  ['💬', 'Share one thing', '"I like trains too!" Then ask again.'],
  ['🙌', 'Say goodbye', '"Bye! See you soon."'],
];

export const TALK_ST = [
  'What did you do today?',
  'What is your favourite animal?',
  'Do you like to draw or build?',
  'What game do you like?',
  'What is your favourite food?',
  'Can I sit with you?',
  'Would you like to play with me?',
  'I like your shirt!',
];

/* what the child loves, in the language of the app. What is no longer on the list is left out */
const loves = () =>
  (P.interests || [])
    .map(k => INT_L.find(x => x[0] === k))
    .filter(Boolean)
    .map(x => tr(x[2]).toLowerCase());

export const intWord = () => loves()[0] || tr('Animals').toLowerCase();
export const intNames = () => loves().join(LANG === 'zh' ? '、' : ', ');

export const TALK_SC = [
  {
    id: 'hi',
    t: 'Saying hello',
    e: '👋',
    turns: [
      [
        'Hi! I am Kai.',
        [
          ['Hi, Kai! I am ' + '{me}' + '.', 1, 'A friendly hello!'],
          ['(look away and say nothing)', 0, 'Kai may think you did not hear. Try saying hi.'],
          ['Go away.', 0, 'That might hurt Kai’s feelings. Try a kind hello.'],
        ],
      ],
      [
        'Nice to meet you! Do you like the playground?',
        [
          ['Yes! I like the slide. Do you?', 1, 'You answered and asked back. Super!'],
          ['No.', 0, 'You can say more. "No, I like the swings."'],
          ['(walk away)', 0, 'Try answering first. Then say goodbye if you need space.'],
        ],
      ],
    ],
  },
  {
    id: 'join',
    t: 'Joining a game',
    e: '⚽',
    turns: [
      [
        '(Some children are playing with a ball.)',
        [
          ['Can I play too?', 1, 'Asking is the best way to join!'],
          ['(grab the ball)', 0, 'Grabbing can upset friends. Ask first.'],
          ['(stand and stare)', 0, 'They may not know you want to play. Try asking.'],
        ],
      ],
      [
        'Sure! You can be on my team.',
        [
          ['Thank you! What are the rules?', 1, 'Great. Asking the rules helps everyone.'],
          ['I will do it my way.', 0, 'Games are more fun when we follow the rules together.'],
          ['(say nothing)', 0, 'A thank you feels nice.'],
        ],
      ],
    ],
  },
  {
    id: 'fav',
    t: 'Talking about what I love',
    e: '💛',
    turns: [
      [
        'What do you like to do?',
        [
          ['I like {int}. What about you?', 1, 'You shared and asked back. That is a real conversation!'],
          ['I will not tell you.', 0, 'It is okay to share a little. Try one thing you like.'],
          ['(talk for a very long time)', 0, 'Share a little, then let your friend talk too.'],
        ],
      ],
      [
        'I like drawing! I draw every day.',
        [
          ['Cool! What do you draw?', 1, 'Great question that shows you are listening.'],
          ['I do not care.', 0, 'That could hurt. Try a kind question.'],
          ['(change to your topic right away)', 0, 'First ask about their topic, then share yours.'],
        ],
      ],
    ],
  },
  {
    id: 'again',
    t: 'When I do not understand',
    e: '🤔',
    turns: [
      [
        'Let us go to the library after lunch, okay?',
        [
          ['Sorry, can you say that again, please?', 1, 'Asking again is smart and polite.'],
          ['(nod, but you did not understand)', 0, 'It is okay to ask. Everyone needs help sometimes.'],
          ['(get upset)', 0, 'Take a breath. You can ask them to say it again.'],
        ],
      ],
      [
        'Sure. I said, we go to the library after lunch.',
        [
          ['Oh, I see. Thank you!', 1, 'Now you understand. Well done.'],
          ['That is not what you said!', 0, 'It is kind to say thank you for repeating.'],
          ['(walk away)', 0, 'Say thank you first.'],
        ],
      ],
    ],
  },
  {
    id: 'turn',
    t: 'Taking turns',
    e: '🔄',
    turns: [
      [
        'It is my turn now. Please wait.',
        [
          ['Okay, I will wait.', 1, 'Waiting is hard. You did it!'],
          ['No, it is MY turn!', 0, 'Take a breath. Your turn will come.'],
          ['(take it)', 0, 'Wait for your turn. It will come soon.'],
        ],
      ],
      [
        'Thanks for waiting! Your turn now.',
        [
          ['Thank you!', 1, 'Kind words make friends.'],
          ['Finally.', 0, 'Try saying thank you instead.'],
          ['(say nothing)', 0, 'A thank you feels nice.'],
        ],
      ],
    ],
  },
  {
    id: 'bye',
    t: 'Saying goodbye',
    e: '🙌',
    turns: [
      [
        'I have to go home now.',
        [
          ['Bye! See you tomorrow.', 1, 'A kind goodbye.'],
          ['(walk away without a word)', 0, 'A goodbye lets your friend know you saw them.'],
          ['Do not go!', 0, 'It is hard, but friends need to go home too.'],
        ],
      ],
      [
        'Bye! That was fun.',
        [
          ['Yes, it was fun! Bye!', 1, 'Lovely ending.'],
          ['(look at the floor)', 0, 'A small wave is enough.'],
          ['No it was not.', 0, 'Try something kind.'],
        ],
      ],
    ],
  },
];

export const LIFE = [
  {
    id: 'morning',
    t: 'Morning routine',
    e: '🌅',
    steps: [
      ['🛏️', 'Get out of bed'],
      ['🚽', 'Go to the toilet'],
      ['🪥', 'Brush my teeth'],
      ['🧼', 'Wash my face'],
      ['👕', 'Get dressed'],
      ['🥣', 'Eat breakfast'],
    ],
  },
  {
    id: 'teeth',
    t: 'Brushing teeth',
    e: '🪥',
    steps: [
      ['🪥', 'Put a little toothpaste on the brush'],
      ['😁', 'Brush the front teeth'],
      ['🦷', 'Brush the back teeth'],
      ['👅', 'Brush my tongue'],
      ['💧', 'Spit and rinse'],
      ['🧻', 'Wipe my mouth'],
    ],
  },
  {
    id: 'hands',
    t: 'Washing hands',
    e: '🧼',
    steps: [
      ['🚰', 'Turn on the water'],
      ['🧴', 'Add soap'],
      ['👏', 'Rub hands for 20 seconds'],
      ['💦', 'Rinse the soap off'],
      ['🚰', 'Turn off the water'],
      ['🧻', 'Dry my hands'],
    ],
  },
  {
    id: 'dress',
    t: 'Getting dressed',
    e: '👕',
    steps: [
      ['🩲', 'Underwear'],
      ['👕', 'Shirt'],
      ['👖', 'Trousers'],
      ['🧦', 'Socks'],
      ['👟', 'Shoes'],
      ['🪞', 'Check in the mirror'],
    ],
  },
  {
    id: 'bag',
    t: 'Packing my school bag',
    e: '🎒',
    steps: [
      ['📚', 'Books'],
      ['✏️', 'Pencil case'],
      ['🍎', 'Snack'],
      ['💧', 'Water bottle'],
      ['📒', 'Homework'],
      ['🎒', 'Close the bag'],
    ],
  },
  {
    id: 'eat',
    t: 'Mealtime',
    e: '🍽️',
    steps: [
      ['🧼', 'Wash my hands'],
      ['🪑', 'Sit at the table'],
      ['🍽️', 'Eat slowly with my spoon'],
      ['🥛', 'Drink some water'],
      ['🙂', 'Say "Thank you"'],
      ['🍽️', 'Put my plate in the sink'],
    ],
  },
  {
    id: 'tidy',
    t: 'Tidying up',
    e: '🧹',
    steps: [
      ['🧸', 'Toys in the box'],
      ['📚', 'Books on the shelf'],
      ['👕', 'Clothes in the basket'],
      ['🗑️', 'Rubbish in the bin'],
      ['✨', 'Look at the clean room'],
    ],
  },
  {
    id: 'road',
    t: 'Crossing the road',
    e: '🚸',
    steps: [
      ['🛑', 'Stop at the kerb'],
      ['👀', 'Look left, right, left'],
      ['🚦', 'Wait for the green person'],
      ['🤝', 'Hold a grown-up hand'],
      ['🚶', 'Walk, do not run'],
    ],
  },
  {
    id: 'help',
    t: 'Asking for help',
    e: '🙋',
    steps: [
      ['⏸️', 'Stop and breathe'],
      ['👀', 'Find a safe grown-up'],
      ['🙋', 'Say, "Excuse me, I need help."'],
      ['🗣️', 'Say what is wrong'],
      ['🙂', 'Say "Thank you"'],
    ],
  },
  {
    id: 'snack',
    t: 'Buying a snack',
    e: '🛒',
    steps: [
      ['🪙', 'Hold my money'],
      ['🍪', 'Choose my snack'],
      ['🧍', 'Stand in line'],
      ['🙋', 'Say, "Hello, please."'],
      ['🪙', 'Give the money'],
      ['🙂', 'Say "Thank you"'],
    ],
  },
  {
    id: 'bed',
    t: 'Bedtime',
    e: '🌙',
    steps: [
      ['🛁', 'Wash or shower'],
      ['🪥', 'Brush my teeth'],
      ['👕', 'Put on pyjamas'],
      ['📖', 'Read a story'],
      ['💡', 'Lights off'],
      ['😴', 'Sleep well'],
    ],
  },
];

export function init() {
  Object.assign(OBJ, {
    trains: '🚂',
    robots: '🤖',
    art: '🎨',
    building: '🧱',
    football: '⚽',
    cooking: '🍳',
    nature: '🌳',
    heroes: '🦸',
    dancing: '💃',
    games: '🎮',
  });
}
