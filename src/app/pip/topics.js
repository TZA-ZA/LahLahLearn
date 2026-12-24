import { memRecallAll } from './memory.js';

export const PIP_SMART =
  " You know this child's learning (below). Link answers to their current lesson and classes when it helps, use their interests in examples, and pitch things just right for their level. For maths, show the steps with small numbers and objects. For reading, sound words out (c-a-t). Praise effort, not only right answers. Facts must be correct; if you are not sure, say so simply.";

export const PIP_TOPICS = [
  /* things young children often ask: one true fact, one picture they can imagine, one small question */
  [/\b(do you )?remember\b|\bwhat do you know about me\b/, [() => memRecallAll()]],
  /* a full brain: pause the lesson, one slow breath, and the child chooses what happens next */
  [
    /^\s*(?:(\w)\1{4,}|[asdfghjkl;]{6,}|[qwertyuiop]{6,}|[zxcvbnm]{6,})\s*$|\bi('?m| am) (so )?(dumb|stupid)\b|\bi hate this\b|\btoo hard\b|\bi can'?t do (it|this)\b|\bno,? no,? no\b/,
    [
      "It sounds like your brain feels full right now. That is okay. Let's do one slow balloon breath: breathe in through your nose, then blow out slowly. You are the boss of your learning. Do you want 1. something very easy, or 2. a quiet break?",
    ],
  ],
  [
    /where does the sun go|sun.*at night|why.*(get|is it) dark at night/,
    [
      'The sun stays in the same place in space. Our Earth spins slowly, like a big ball. When our side turns away from the sun, it is night, so we can sleep. Do you like daytime or nighttime more?',
    ],
  ],
  [
    /moon.*(change|shape)|why.*moon.*(banana|half|small)/,
    [
      'The moon is always a round ball of rock. The sun shines on it, and as the moon goes around the Earth we see a different part lit up. Sometimes it looks full and round, sometimes thin like a banana. Have you seen the moon lately?',
    ],
  ],
  [
    /why.*(grass|leaves).*green|why.*leaves.*fall|leaves.*(fall|change colou?r)/,
    [
      'Leaves have a green helper inside that catches sunlight to make food for the plant. When the weather gets cold, some trees rest and drop their leaves, like taking off a heavy coat. Have you seen red or yellow leaves?',
    ],
  ],
  [
    /how.*fish.*breathe|fish.*under ?water.*breathe|\bgills?\b/,
    [
      'People breathe air with lungs. Fish have gills on the sides of their heads. Gills take the air out of the water, so fish can swim all day. Want to pretend to swim like a fish?',
    ],
  ],
  [
    /why.*bees?.*sting|are (bugs|insects) bad/,
    [
      'Bees only sting when they feel scared. Most of the time they are busy helping flowers grow by carrying yellow pollen. If you stay calm and still, a bee usually flies away. Do you like ladybirds or butterflies more?',
    ],
  ],
  [
    /can animals talk|what.*(dog|cat).*thinking|do animals talk/,
    [
      'Animals cannot say our words, so they talk with sounds and their bodies. A dog wagging its tail is often happy. A cat purring feels safe and cosy. What is your favourite animal?',
    ],
  ],
  [
    /why.*tummy.*(rumble|noise)|why do we (poo|poop|fart)|\bfart\b|\bburp\b/,
    [
      'Your tummy squeezes food along to give you energy, and that can make rumbly sounds. After your body takes the good parts from food, the leftovers come out as poo. Bodies are funny! What is your favourite healthy snack?',
    ],
  ],
  [
    /\bhiccups?\b|why.*sneeze|why.*yawn/,
    [
      'A sneeze blows tickly dust out of your nose very fast. Hiccups happen when your breathing muscle gives a small jump. A slow sip of water often helps hiccups stop. Have you had hiccups today?',
    ],
  ],
  [
    /why.*(bright lights?|scratchy|tags?|clothes).*(bother|hurt|feel)|why.*(noises?|sounds?).*bother/,
    [
      'Every brain notices sounds, lights and clothes in its own way. For some people the volume feels extra high. Headphones, sunglasses or soft clothes are smart ways to help your body feel okay. What clothes feel softest to you?',
    ],
  ],
  [
    /why is (talking|reading|sitting still|it) hard for me|why can'?t i (read|talk|sit still)/,
    [
      'Every brain is made in its own pattern, like fingerprints. Some brains love to move, some think in pictures, and some need more practice with words. Needing help is okay. It is how your brain learns. What do you love doing?',
    ],
  ],
  [
    /why do i feel (mad|sad|scared|worried|angry)|why.*feelings?/,
    [
      'Feelings tell you what you need. Mad can mean something feels unfair. Scared means you want to feel safe. All feelings are okay to have. What helps you feel calm: hugging a pillow, or slow breaths?',
    ],
  ],
  [
    /how (do|can) i make a friend|how.*join.*game|can i play too/,
    [
      "Joining a game takes one small step. Walk near, smile, and say: 'Hi! That looks fun. Can I play too?' If they say no, that is okay. We can find another game. Want to practise saying it now?",
    ],
  ],
  [
    /why.*(yell|shout)(ed)? at me|why.*(was|is) (someone|he|she) mean/,
    [
      'Sometimes people shout when they are tired or upset. It is not your fault. Nobody is allowed to hurt you. If someone is unkind, walk away and tell a grown-up you trust.',
    ],
  ],
  [
    /\bdie\b|\bdied\b|\bdying\b|\bdead\b|why.*get old/,
    [
      'All living things grow older over many years. When a body is very old or very sick and stops working, that is called dying. It is okay to feel sad and miss them. Talking to your mum, dad or a grown-up you trust can help.',
    ],
  ],
  [
    /why.*(learn|do) (math|maths|numbers)/,
    [
      'Numbers help us share snacks fairly, count the minutes to playtime, and build bridges and games. Want to try a quick counting puzzle?',
    ],
  ],
  [
    /why.*letters?.*(different )?sounds?/,
    [
      'We have 26 letters but use more than 40 sounds when we talk. So some letters make more than one sound, like C in cat and C in circle. Want to play a letter sound game?',
    ],
  ],
  [
    /how (do|does).*(computers?|tablets?|\bai\b|robots?) work/,
    [
      'Computers do not have brains or feelings. People write step-by-step instructions called code that tell the computer what to show and say. What do you like to do on a tablet?',
    ],
  ],
  [
    /are you (a )?real|are you a (person|human|robot)/,
    [
      'I am a computer learning helper made by people at LahLahLearn. I do not have a body or real feelings, so I am not a human. I love helping you learn. Your real friends are people like your family, classmates and teachers.',
    ],
  ],
  [
    /swallow(ed)? (gum|a seed|seeds|watermelon)/,
    [
      "Don't worry! A watermelon will not grow in your tummy. Gum and seeds travel safely through your body and come out in the toilet later. Silly, right?",
    ],
  ],
  [
    /(are|is) (monsters?|ghosts?|dragons?) real/,
    [
      'Monsters and ghosts are pretend, made up for stories and cartoons. They cannot come into your room. Real dragons do not breathe fire, but big lizards called Komodo dragons are real! Do you like friendly pretend dragons?',
    ],
  ],
  [
    /why can'?t (people|we|i) fly/,
    [
      'Birds have very light bones and wide wings that push on the air. People are too heavy and have no wings, so people made aeroplanes and helicopters to fly. Would you ride a plane or a rocket?',
    ],
  ],
  [
    /biggest number/,
    [
      'There is no biggest number! Numbers go on forever. After a million and a billion, you can always add one more. Can you count to 10 with me?',
    ],
  ],
  [
    /why is the sky blue|sky.*blue/,
    [
      'Sunlight has all the colours inside it. The air bounces the blue light around the most, so the sky looks blue. What colour is the sky at sunset?',
    ],
  ],
  [
    /\brainbows?\b/,
    [
      'A rainbow comes when the sun shines through raindrops. Each drop splits the light into red, orange, yellow, green, blue, indigo and violet. Have you seen one?',
    ],
  ],
  [
    /\bwhy.*rain|where.*rain come|\bclouds?\b/,
    [
      'Water from the sea goes up into the sky as tiny drops. They join into clouds, and when the drops get heavy they fall as rain. Do you like rainy days?',
    ],
  ],
  [
    /\bthunder|\blightning\b/,
    [
      'Lightning is a giant spark in the clouds, and thunder is the loud boom it makes. It can sound scary, but you are safe inside. Shall we count slowly to five together?',
    ],
  ],
  [
    /\bsun\b.*(hot|big|far)|how big is the sun|\bthe sun\b/,
    ['The sun is a huge ball of very hot gas. It is so big that a million Earths could fit inside! It gives us light and keeps us warm.'],
  ],
  [
    /\bmoon\b/,
    [
      'The moon goes around the Earth. It does not make its own light. It shines because the sun lights it up. Can you see the moon tonight?',
    ],
  ],
  [
    /\bstars?\b.*(sky|night|twinkle)|\bwhy.*twinkle/,
    ['Stars are faraway suns. They look tiny because they are very, very far away. They twinkle because the air moves their light around.'],
  ],
  [
    /\bplanets?\b|\bspace\b|\bastronaut|\brocket/,
    [
      'There are 8 planets that go around our sun. We live on Earth, the third one. Astronauts ride rockets to go to space. Which planet would you visit?',
    ],
  ],
  [
    /\bdinosaurs?\b|\bt-?rex\b/,
    [
      'Dinosaurs lived a very long time ago, before people. Some were as tall as a house, like Brachiosaurus, and some were as small as a chicken. Which dinosaur do you like?',
    ],
  ],
  [
    /\bhow.*(plants?|flowers?|trees?) grow|\bseeds?\b/,
    [
      'A seed needs soil, water and sunlight. First a tiny root grows down, then a little green shoot grows up. Would you like to grow a bean in a cup?',
    ],
  ],
  [
    /\bwhy.*(eat|vegetables?|food)|\bhealthy\b/,
    ['Food is fuel for your body, like petrol for a car. Fruit and vegetables help you grow strong and stay well. What fruit do you like?'],
  ],
  [
    /\bbrush.*teeth|\bteeth\b/,
    [
      'We brush our teeth two times a day, in the morning and at night. It washes away the sugar that can make little holes. Brush for as long as a short song!',
    ],
  ],
  [
    /\bwash.*hands|\bgerms?\b/,
    [
      'Germs are tiny, too small to see. Washing hands with soap and water for 20 seconds sends them away. Sing happy birthday two times while you wash!',
    ],
  ],
  [
    /\bwhy.*sleep|\bbedtime\b|\bnot sleepy\b/,
    [
      'Sleep helps your body grow and your brain remember what you learned today. A calm routine helps: bath, teeth, a story, then lights off.',
    ],
  ],
  [
    /\bscared of the dark|\bafraid of the dark|\bdark\b.*scar/,
    [
      'Lots of children feel that way. The dark is the same room, just without the light. A small night light and a cuddly toy can help. You are safe.',
    ],
  ],
  [
    /\bloud\b|\btoo noisy\b|\bnoise\b/,
    ["Loud sounds can feel too big. You can cover your ears, or ask a grown-up for a quiet place. Let's take one slow breath together."],
  ],
  [
    /\bmake friends?\b|\bno friends\b|\bfriends?\b.*(play|be)/,
    [
      "A good way to make a friend is to smile and say, 'Can I play too?' Sharing and taking turns helps a lot. Who do you like to play with?",
    ],
  ],
  [
    /\bshar(e|ing)\b|\btake turns?\b/,
    ["Sharing means we both get a turn. You can say, 'You go first, then me.' It makes playing more fun for everyone."],
  ],
  [
    /\bsomeone (hit|hurt|pushed)|\bbull(y|ied|ying)\b|\bmean to me\b/,
    ["I'm sorry that happened. That is not okay. Please tell a grown-up you trust right now, like a parent or teacher. They can help you."],
  ],
  [
    /\bi('?m| am) hurt\b|\bit hurts\b|\bbleeding\b|\bi fell\b/,
    ["Oh no. Please tell a grown-up near you right now so they can help you feel better. I'm here with you."],
  ],
  [
    /\bworried\b|\bnervous\b|\banxious\b|\bscared\b/,
    [
      "Feeling worried is okay. Let's breathe in slowly, 1, 2, 3, and out, 1, 2, 3. A grown-up you trust can help too. What is worrying you?",
    ],
  ],
  [
    /\bhari raya\b|\braya\b/,
    [
      'Hari Raya Aidilfitri comes after the month of Ramadan. Families wear new clothes, visit each other, say sorry and eat ketupat and rendang.',
    ],
  ],
  [
    /\bchinese new year\b|\bang ?pau\b|\blion dance\b/,
    ['Chinese New Year welcomes the new year with red decorations, lion dances, mandarin oranges and red packets called ang pau.'],
  ],
  [
    /\bdeepavali\b|\bdiwali\b/,
    ['Deepavali is the festival of lights. Families light little oil lamps, make colourful kolam pictures and share sweets.'],
  ],
  [/\bchristmas\b/, ['At Christmas many families decorate a tree, sing songs and give presents to the people they love.']],
  [
    /\bmalaysia\b/,
    [
      'Malaysia has 13 states and 3 federal territories. Kuala Lumpur has the tall Petronas Twin Towers, and our forests have orangutans and hornbills.',
    ],
  ],
  [
    /\bhow (do|does).*(planes?|aeroplanes?) fly\b|\bplanes?\b/,
    ['A plane flies because its wings are shaped to push air down as it moves fast. The air pushes the plane up. Zoom!'],
  ],
  [
    /\bboats?\b.*float|\bwhy.*float\b|\bsink\b/,
    ['Things float when they push away enough water. A big boat is shaped like a bowl, so it can float. Try it with a bowl in the bath!'],
  ],
  [
    /\bcars?\b.*(go|move|work)|\bengine\b/,
    ["A car's engine turns the wheels. Electric cars use a big battery instead of petrol. Which kind of car do you like?"],
  ],
  [
    /\belephants?\b/,
    [
      'Elephants are the biggest animals on land. They use their trunk to smell, drink and pick things up, like a long nose and hand together!',
    ],
  ],
  [
    /\bwhales?\b|\bsharks?\b|\bocean\b|\bsea\b/,
    [
      'The blue whale is the biggest animal that ever lived. It is even bigger than the biggest dinosaur! Most of the ocean is deep and dark.',
    ],
  ],
  [
    /\bbutterfl(y|ies)\b|\bcaterpillar/,
    ['A caterpillar eats and eats, then makes a cosy case called a chrysalis. Inside it changes, and out comes a butterfly!'],
  ],
  [
    /\bwhat.*(day|date) is it|\bwhat time\b/,
    [() => 'Today is ' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + '.'],
  ],
  [/\bhow old are you\b/, ["I'm a learning buddy, so I don't have birthdays like you. But I love every day I learn with you!"]],
  [
    /\bdo you (love|like) me\b|\bare you my friend\b/,
    ["Yes! I'm your learning friend, and I'm happy every time we learn together. Your family and friends love you too."],
  ],
  [
    /\btell me a joke\b|\bjoke\b/,
    ["Why did the banana go to the doctor? Because it wasn't peeling well!", 'What do you call a sleeping dinosaur? A dino-snore!'],
  ],
  [/\bsing\b|\bsong\b/, ['Twinkle, twinkle, little star. Shall we sing it together slowly? You start!']],
  [
    /\bwhat('?s| is) your name\b|\bwho are you\b/,
    ["I'm Pip! I'm your learning friend. What's your name?", 'My name is Pip. I love learning new things with you!'],
  ],
  [
    /\bhow are you\b|\bhow('?r| are) you doing\b/,
    ["I'm feeling happy and calm today, thank you for asking! How are you feeling?", "I'm good, like a sunny day! How about you?"],
  ],
  [
    /\bcolou?rs?\b/,
    [
      "My favourite colour is green, like my tummy! What's your favourite colour?",
      'Colours are everywhere — red, blue, yellow, green. Can you find something red near you?',
    ],
  ],
  [
    /\bshapes?\b|\bcircle\b|\bsquare\b|\btriangle\b/,
    [
      'A circle is round with no corners. A square has four matching sides. Which shape do you like best?',
      'Shapes are all around us! A window might be a square, a ball is a circle.',
    ],
  ],
  [
    /\bcount(ing)?\b|\bnumbers?\b|\bhow many\b/,
    ["Let's count together! 1, 2, 3... can you count to 5 with me?", 'Numbers help us count things, like how many toys you have.'],
  ],
  [
    /\banimals?\b|\bdog\b|\bcat\b|\bbunny\b|\brabbit\b|\bfox\b/,
    [
      "I love animals! A bunny hops and a fox has a bushy tail. What's your favourite animal?",
      'Animals are wonderful. Some fly, some swim, some hop like me!',
    ],
  ],
  [
    /\bsad\b|\bupset\b|\bangry\b|\bmad\b|\bfrustrat/,
    [
      "It's okay to feel that way sometimes. Would you like to take a calm breath with me?",
      "I'm here with you. Feelings come and go, like clouds in the sky.",
    ],
  ],
  [/\bhappy\b|\bexcited\b|\byay\b/, ["Yay! I'm happy too when you're happy!", "That's wonderful! Happy feelings are nice to share."]],
  [
    /\btired\b|\bsleepy\b|\btired\b/,
    ["Resting is important. Maybe it's time for a little break?", 'If you feel tired, a short rest can help you feel better.'],
  ],
  [/\bthank(s| you)\b/, ["You're so welcome, friend!", 'Anytime! I love helping you learn.']],
  [
    /\bbye\b|\bgoodbye\b|\bsee you\b/,
    ["Bye for now! I'll be right here when you come back.", 'See you soon, friend! Great job learning today.'],
  ],
  [
    /\bwhy\b/,
    [
      "That's a great 'why' question! Things often happen because of a reason — what do you think it could be?",
      "Good question! Let's think about it together, one small step at a time.",
    ],
  ],
  [
    /\bletters?\b|\balphabet\b|\bread(ing)?\b/,
    ['Letters make words! A is for apple. What letter does your name start with?', 'Reading is like magic — tiny marks turn into stories!'],
  ],
];
