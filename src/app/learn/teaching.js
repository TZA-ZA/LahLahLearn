import { CABC } from './card-bank.js';
import { shp } from './generators.js';
import { faceSVG, si, tw } from './scene-icons.js';

export let TEACH;

const chips = a => `<div class="tv-chips">${a.map(x => `<span>${x}</span>`).join('')}</div>`;

const dots = n => `<span class="tv-dots">${'<i></i>'.repeat(n)}</span>`;

export function init() {
  /* Teaching cards: [title, what Pip says, picture] for every lesson */
  TEACH = {
    's-add': [
      ['Adding puts things together', '2 apples and 1 more apple make 3 apples.', tw('2 + 1 = 3')],
      ['Count on', 'Start with the bigger number, then count on: 5… 6, 7.', tw('5 + 2', '5… 6, 7')],
    ],
    's-take': [
      ['Taking away', 'When some go away, we have fewer. 5 birds, 2 fly away, 3 are left.', tw('5 − 2 = 3')],
      ['Count what is left', 'Cross out the ones that go, then count the rest.', chips(['5', '−2', '=3'])],
    ],
    's-vocab': [
      ['Every thing has a name', 'The more names we know, the more we can say.', chips(['🌈 rainbow', '🚀 rocket', '🪜 ladder'])],
      ['Say it and point', 'Point at things around you and say their names.', si('pencil')],
    ],
    's-mean': [
      ['Words have meanings', 'Huge means very big. Tiny means very small.', tw('huge = very big')],
      ['Opposites', 'Some words mean the opposite: hot and cold, up and down.', chips(['hot ↔ cold', 'up ↔ down', 'open ↔ closed'])],
    ],
    'p-sum': [
      ['Numbers to 20', 'After 10 comes 11, 12… up to 20. 10 and 5 make 15.', tw('10 + 5 = 15')],
      ['The missing number', '4 + ? = 9. Count up from 4 to 9: that is 5.', tw('4 + 5 = 9')],
    ],
    'p-groups': [
      ['Equal groups', '3 groups of 2 is 2, 4, 6. That makes 6.', tw('3 × 2 = 6', '3 groups of 2')],
      ['Skip counting', 'Count in twos: 2, 4, 6, 8. Count in fives: 5, 10, 15.', chips(['2, 4, 6', '5, 10, 15'])],
    ],
    'p-parts': [
      ['Naming words', 'A noun is a person, place or thing: girl, school, ball.', chips(['girl', 'school', 'ball'])],
      ['Doing words', 'A verb is an action: run, eat, sing.', chips(['run', 'eat', 'sing'])],
      ['Who it is about', 'In "The dog runs", the sentence is about the dog.', `<p class="tv-s"><mark>The dog</mark> runs.</p>`],
    ],
    'p-wordmean': [
      ['Same meaning', 'Some words mean almost the same: big and large, glad and happy.', chips(['big = large', 'glad = happy'])],
      [
        'Use the clues',
        'Read the whole sentence. The other words help you guess a new word.',
        `<p class="tv-s">The puppy was <mark>exhausted</mark> after the long walk.</p>`,
      ],
    ],
    'p-tense': [
      ['Things that already happened', 'For yesterday, many words get -ed: play → played.', tw('play → played')],
      ['Special words', 'Some words change: go → went, eat → ate, make → made.', chips(['go → went', 'eat → ate', 'make → made'])],
    ],
    'b-essay': [
      ['An essay has three parts', 'A beginning, a middle and an end.', chips(['Beginning', 'Middle', 'End'])],
      [
        'Start strong',
        'The first sentence tells the reader what it is about.',
        `<p class="tv-s"><mark>My best day was the day we went to the beach.</mark></p>`,
      ],
      [
        'Join your ideas',
        'Use first, next, then and finally. Use because to give reasons.',
        chips(['First', 'Next', 'Then', 'Finally', 'because']),
      ],
    ],
    'b-life': [
      ['Money', 'If you pay more than the price, you get change back. RM10 − RM7 = RM3.', tw('RM10 − RM7 = RM3')],
      ['Time', 'There are 60 minutes in one hour. From 7:45 to 8:00 is 15 minutes.', tw('60 minutes = 1 hour')],
      ['Staying safe', 'Never go with a stranger. Tell a grown-up you trust.', si('hands')],
    ],
    'b-logic': [
      ['Look for the rule', '2, 4, 6, 8… each time it goes up by 2. So next is 10.', tw('2, 4, 6, 8, 10')],
      ['Odd one out', 'Find what most things share. The one that does not fit is the odd one out.', chips(['🍎', '🍌', '🚗'])],
      ['Think step by step', 'If Ali is taller than Ben, and Ben is taller than Cai, then Ali is the tallest.', tw('Ali > Ben > Cai')],
    ],
    's-write': [
      [
        'Letters are made of lines',
        'Some letters have straight lines, like L and T. Some have curves, like C and O.',
        chips(['L', 'T', 'C', 'O']),
      ],
      [
        'Hold your pencil gently',
        'Hold it between your thumb and your pointing finger. Rest it on your middle finger. Keep your hand soft.',
        si('pencil'),
      ],
      [
        'Start at the green dot',
        'Each line has a number. Start with line 1 at the dot and go the way the arrow shows. Top to bottom, left to right.',
        tw('A', '1 → 2 → 3'),
      ],
    ],
    's-abc': [
      [
        'This is the alphabet',
        'The alphabet has 26 letters, from A to Z. We use these letters to write every word.',
        `<div class="tv-abc">${CABC.map(l => `<span>${l}</span>`).join('')}</div>`,
      ],
      [
        'Big and small letters',
        'Every letter has a big one and a small one. Big A and small a are the same letter.',
        chips(['A a', 'B b', 'C c', 'D d']),
      ],
      [
        'Letters go in order',
        'A comes first, then B, then C. Z is the very last letter. Singing the ABC song helps us remember.',
        tw('A → B → C → … → Z'),
      ],
    ],
    's-sounds': [
      [
        'Letters make sounds',
        'Every letter has a name and a sound. The letter B says buh, like at the start of ball.',
        tw('B b', 'says “buh”'),
      ],
      [
        'Listen to the first sound',
        'Say sun slowly: sss-un. The first sound is sss, so sun starts with S.',
        tw('<u>s</u>un', 'starts with S'),
      ],
      [
        'Try some more',
        'Cat starts with C. Dog starts with D. Fish starts with F. What does your name start with?',
        chips(['<u>c</u>at', '<u>d</u>og', '<u>f</u>ish']),
      ],
    ],
    's-words': [
      ['Letters make words', 'When we put letters together, they make a word. C, A and T make cat.', tw('c + a + t = cat')],
      ['Sound it out', 'Say each sound, then say them faster and faster: d… o… g… dog!', tw('d · o · g', 'dog')],
      ['Words have meanings', 'Every word means something. The word sun means the bright sun in the sky.', si('earth') + tw('sun')],
    ],
    's-count': [
      [
        'Numbers tell us how many',
        'We use numbers to count things. One, two, three, four, five.',
        `<div class="tv-num">${[1, 2, 3, 4, 5].map(n => `<div><b>${n}</b>${dots(n)}</div>`).join('')}</div>`,
      ],
      ['Count one by one', 'Touch each thing once and say the next number. Do not skip any and do not count one twice.', tw('1, 2, 3, 4…')],
      [
        'Counting to ten',
        'After five come six, seven, eight, nine and ten. Ten is the same as all your fingers.',
        chips(['6', '7', '8', '9', '10']),
      ],
    ],
    's-colshape': [
      [
        'Colours',
        'Red like an apple, yellow like the sun, blue like the sea and green like the leaves.',
        `<div class="tv-sw">${[
          ['red', '#ef5a5a'],
          ['yellow', '#ffd25e'],
          ['blue', '#5ab4ea'],
          ['green', '#5cbf7f'],
        ]
          .map(c => `<div><i style="background:${c[1]}"></i>${c[0]}</div>`)
          .join('')}</div>`,
      ],
      [
        'Shapes',
        'A circle is round. A square has four sides the same size. A triangle has three sides.',
        `<div class="tv-sh">${shp({ t: 'circle', c: 'sun' })}${shp({ t: 'square', c: 'coral' })}${shp({ t: 'tri', c: 'brand' })}</div>`,
      ],
      [
        'Shapes are everywhere',
        'A wheel is a circle. A window can be a square. A slice of pizza is a triangle.',
        chips(['wheel = circle', 'window = square', 'pizza = triangle']),
      ],
    ],
    's-feel': [
      [
        'Everyone has feelings',
        'Feelings are how we feel inside. All feelings are okay to have.',
        `<div class="tv-faces">${faceSVG('happy')}${faceSVG('sad')}</div>`,
      ],
      [
        'Feeling words',
        'Happy, sad, angry and scared are feeling words. Our face often shows how we feel.',
        `<div class="tv-faces">${['happy', 'sad', 'angry', 'scared'].map(m => `<div>${faceSVG(m)}<small>${m}</small></div>`).join('')}</div>`,
      ],
      ['Say how you feel', 'When you say “I feel sad”, grown-ups can help you. Then take a slow, deep breath.', tw('I feel ___')],
    ],
    'p-sight': [
      [
        'Little words are everywhere',
        'Small words like is, the, a, my and at are in almost every sentence.',
        chips(['is', 'the', 'a', 'my', 'at', 'can']),
      ],
      [
        'Find the missing word',
        'Read the sentence and think which word makes sense. The sun ___ hot. The sun is hot!',
        `<p class="tv-s">The sun <u>is</u> hot.</p>`,
      ],
      ['Read it again', 'After you choose, read the whole sentence again. Does it sound right?', tw('Read → choose → read again')],
    ],
    'p-readpic': [
      [
        'A sentence tells us something',
        'The bird can fly. This sentence tells us what the bird can do.',
        `<p class="tv-s">The bird can fly.</p>`,
      ],
      [
        'Who and what',
        'Find who the sentence is about, the bird, and what happens, it can fly.',
        `<p class="tv-s"><mark>The bird</mark> <mark class="b">can fly</mark>.</p>`,
      ],
      ['Make a picture in your head', 'Read slowly and imagine it. Then find the picture that matches.', tw('Read · imagine · match')],
    ],
    'p-order': [
      [
        'Words go in order',
        '“I like apples” makes sense. “Apples like I” sounds silly.',
        `<p class="tv-s">I like apples. ✓</p><p class="tv-s tv-x">Apples like I. ✗</p>`,
      ],
      [
        'Who comes first',
        'Most sentences start with who: I, we, the dog. Then comes what they do.',
        `<p class="tv-s"><mark>The dog</mark> runs to the park.</p>`,
      ],
      ['Check it', 'Read your sentence out loud. If it sounds right, it probably is!', tw('Say it out loud')],
    ],
    'p-capital': [
      [
        'Start with a capital',
        'Every sentence starts with a big letter, like The, My or We.',
        `<p class="tv-s"><mark>M</mark>y cat is soft.</p>`,
      ],
      ['End with a full stop', 'A full stop shows that the sentence is finished.', `<p class="tv-s">My cat is soft<mark>.</mark></p>`],
      [
        'Names get capitals too',
        'Names of people and places always start with a capital letter: Ali, Mia, Malaysia.',
        chips(['Ali', 'Mia', 'Malaysia']),
      ],
    ],
    'p-ask': [
      ['Asking questions', 'We ask a question when we want to know something.', `<p class="tv-s">Where is my hat?</p>`],
      [
        'Question words',
        'Who, what, where, when, why and how help us ask questions.',
        chips(['Who', 'What', 'Where', 'When', 'Why', 'How']),
      ],
      ['The question mark', 'A question ends with a question mark instead of a full stop.', tw('?', 'question mark')],
    ],
    'p-story': [
      ['Number stories', 'A number story uses words to tell a sum. Sam has 3 balloons and gets 2 more.', tw('3 + 2 = 5')],
      ['More means add', 'Words like more, gets and together tell us to add.', chips(['more', 'gets', 'together', 'in all'])],
      ['Left means take away', 'Words like gives away, eats and left tell us to take away. 5 take away 2 leaves 3.', tw('5 − 2 = 3')],
    ],
    'p-feels': [
      [
        'People in stories have feelings',
        'Characters in stories feel things, just like us.',
        `<div class="tv-faces">${faceSVG('happy')}${faceSVG('sad')}${faceSVG('scared')}</div>`,
      ],
      [
        'Look for clues',
        "If Mia's ice cream falls on the floor, we can guess she feels sad. What happened is the clue.",
        `<p class="tv-s">Mia's ice cream <mark>fell</mark>. → sad</p>`,
      ],
      ['Being kind', 'When someone feels sad, we can help. Say kind words, or share.', si('hands')],
    ],
    'b-water': [
      [
        'The Global Goals',
        'Countries all over the world agreed on 17 goals to make life better for people and our planet.',
        si('earth') + tw('17 Global Goals'),
      ],
      [
        'Goal 6: Clean water',
        'Everyone needs clean water to drink, cook and wash. Some children still walk a long way to fetch it.',
        si('drop'),
      ],
      [
        'How you can help',
        'Turn off the tap while you brush your teeth, and never throw rubbish into rivers or drains.',
        chips(['Turn off the tap', 'Keep rivers clean']),
      ],
    ],
    'b-food': [
      ['Goal 2: No hunger', 'Every person should have enough healthy food to eat every day.', si('apple')],
      [
        'Goal 3: Good health',
        'Fruit and vegetables, clean hands and good sleep help our bodies grow strong.',
        chips(['Eat fruit', 'Wash hands', 'Sleep well']),
      ],
      ['How you can help', 'Take only what you can finish, and share food with people who need it.', si('hands')],
    ],
    'b-planet': [
      ['Earth is our home', 'Our planet gives us air, water and food. We need to take care of it.', si('earth')],
      ['Goals 12 and 13', 'Use less, reuse things and recycle. Saving energy helps stop the Earth getting too hot.', si('recycle')],
      [
        'How you can help',
        'Switch off lights you are not using, walk or cycle, and plant trees.',
        chips(['Lights off', 'Walk or cycle', 'Plant a tree']),
      ],
    ],
    'b-ocean': [
      ['Goal 14: Life below water', 'The ocean is home to fish, turtles, whales and colourful coral.', si('fish')],
      [
        'Plastic hurts the sea',
        'Turtles can think plastic bags are food. Plastic in the sea can make them very sick.',
        tw('No plastic in the sea'),
      ],
      [
        'How you can help',
        'Use less plastic and always take your rubbish home from the beach.',
        chips(['Use a bottle again', 'Take rubbish home']),
      ],
    ],
    'b-land': [
      ['Goal 15: Life on land', 'Forests are home to many animals, like the orangutans of Malaysia.', si('tree')],
      ['Every creature helps', 'Bees carry pollen from flower to flower, so plants can grow fruit.', si('bee')],
      [
        'How you can help',
        'Protect trees, leave wild animals in peace and keep parks clean.',
        chips(['Protect trees', 'Keep parks clean']),
      ],
    ],
    'b-together': [
      ['Goal 4: School for everyone', 'Every child, everywhere, should be able to go to school and learn.', si('school')],
      ['Goals 5 and 10: Fair for all', 'Girls and boys, and people from every place, deserve the same chances.', si('hands')],
      [
        'Goal 16: Peace',
        'We solve problems with words, take turns and include everyone.',
        chips(['Use kind words', 'Take turns', 'Include everyone']),
      ],
    ],
    'b-readw': [
      ['Read like a detective', 'First read the whole story. Then read the question.', tw('Story → question')],
      [
        'Find the clue',
        'The answer is often hidden in the story. Look for the words that match the question.',
        `<p class="tv-s">Omar <mark>turns off the tap</mark>.</p>`,
      ],
      ['Think why', 'Ask yourself: why did they do that? How does it help our world?', si('earth')],
    ],
  };
}
