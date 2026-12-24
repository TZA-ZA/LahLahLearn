const J_LSND = {
  a: 'a, like apple',
  b: 'buh',
  c: 'kuh',
  d: 'duh',
  e: 'eh, like egg',
  f: 'fff',
  g: 'guh',
  h: 'hhh',
  i: 'ih, like insect',
  j: 'juh',
  k: 'kuh',
  l: 'lll',
  m: 'mmm',
  n: 'nnn',
  o: 'o, like octopus',
  p: 'puh',
  q: 'kwuh',
  r: 'rrr',
  s: 'sss',
  t: 'tuh',
  u: 'uh, like umbrella',
  v: 'vvv',
  w: 'wuh',
  x: 'ks',
  y: 'yuh',
  z: 'zzz',
};

/* ---- why it is right, why it is wrong, and a hint (no answer is taken away) ---- */
const SHAPE_FACT = {
  circle: 'A circle is round and has no corners.',
  square: 'A square has 4 sides that are all the same.',
  triangle: 'A triangle has 3 sides and 3 corners.',
  star: 'A star has 5 points.',
  heart: 'A heart is round at the top and pointy at the bottom.',
  diamond: 'A diamond has 4 sides and stands on a point.',
  oval: 'An oval is like a stretched circle.',
  rectangle: 'A rectangle has 4 sides: 2 long and 2 short.',
  hexagon: 'A hexagon has 6 sides.',
  moon: 'A moon shape is curved like a smile.',
};

const COL_THING = {
  red: 'an apple',
  blue: 'the sky',
  yellow: 'the sun',
  green: 'grass',
  purple: 'grapes',
  orange: 'an orange',
  pink: 'a flamingo',
};

export const plainT = h =>
  String(h || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function jxExplain(t, cur, pickedT, rightT) {
  /* newer questions bring their own explanation */
  if (cur.x) return cur.x;
  const P = plainT(cur.p),
    num = x => +x;
  let why = '',
    wrong = '',
    hint = '';
  if (t === 'count') {
    const m = /(\d+) \+ (\d+)/.exec(P);
    if (m) {
      why = `${m[1]} + ${m[2]} = ${rightT}. Start at ${m[1]} and count on ${m[2]} more.`;
      hint = `Start at ${m[1]}, then count on with your fingers.`;
    } else {
      why = `There are ${rightT}. Touch each one and count.`;
      hint = 'Touch each one with your finger and count out loud.';
    }
    if (pickedT != null) {
      const d = num(pickedT) - num(rightT);
      wrong = `${pickedT} is ${Math.abs(d)} too ${d > 0 ? 'many' : 'few'}.`;
    }
  } else if (t === 'bigger') {
    if (/[0-9]/.test(rightT)) {
      const big = /BIGGER/i.test(P);
      why = `${rightT} is ${big ? 'bigger' : 'smaller'}. When we count, ${big ? rightT + ' comes later' : rightT + ' comes first'}.`;
      hint = 'Count up from 1. The number you say later is bigger.';
      if (pickedT != null) wrong = `${pickedT} is ${big ? 'smaller' : 'bigger'} than ${rightT}.`;
    } else {
      why = 'Look at how much space each one takes.';
      hint = 'Compare their sizes side by side.';
      wrong = 'Look again at the sizes.';
    }
  } else if (t === 'order') {
    why = 'Numbers go from the smallest to the biggest.';
    hint = 'Find the smallest number first. Then the next one.';
    wrong = pickedT != null ? `${pickedT} is not next. Which number is the smallest one left?` : '';
  } else if (t === 'shapes') {
    const k = (/Find the (\w+)/.exec(P) || [])[1];
    why = SHAPE_FACT[k] || 'Look at the sides and corners.';
    hint = SHAPE_FACT[k] || 'Count the sides and corners.';
    if (pickedT) wrong = `That one is a ${pickedT}. ${SHAPE_FACT[pickedT] || ''}`;
  } else if (t === 'colours') {
    const k = ((/Tap the (\w+)/i.exec(P) || [])[1] || '').toLowerCase();
    why = `${k} like ${COL_THING[k] || 'this'}.`;
    hint = `Think of ${COL_THING[k] || 'something ' + k}.`;
    if (pickedT) wrong = `That balloon is ${pickedT}, like ${COL_THING[pickedT] || 'something else'}.`;
  } else if (t === 'shadow') {
    why = 'The shadow has the same outline.';
    hint = 'Look at the outline: ears, tail, legs.';
    wrong = 'That shadow has a different outline.';
  } else if (t === 'letters') {
    why = `Big ${rightT.toUpperCase()} and little ${rightT.toLowerCase()} are the same letter.`;
    hint = 'Big and little letters make the same sound.';
    if (pickedT) wrong = `${pickedT} is a different letter.`;
  } else if (t === 'sounds') {
    const w = (/^(\S+ )?(\w+) starts with/.exec(P) || [])[2] || '',
      sd = J_LSND[String(rightT).toLowerCase()] || String(rightT).toLowerCase();
    why = `${w} starts with ${rightT}. ${rightT} says ${sd}. ${sd}… ${w.toLowerCase()}.`;
    hint = `Say ${w} slowly. Listen to the very first sound.`;
    if (pickedT) wrong = `${w} does not start with ${pickedT}.`;
  } else if (t === 'spell') {
    why = 'Each letter matches a sound in the word.';
    hint = 'Say the word slowly and listen for each sound.';
    if (pickedT) wrong = `${pickedT} is not the next letter. Say the word again slowly.`;
  } else if (t === 'opp') {
    const w = (/opposite of (\w+)/i.exec(P) || [])[1] || '';
    why = `${rightT} is the opposite of ${w.toLowerCase()}.`;
    hint = 'Opposites are as different as can be, like hot and cold.';
    if (pickedT) wrong = `${pickedT} is not the opposite of ${w.toLowerCase()}.`;
  } else if (t === 'odd') {
    why = 'The others belong together. This one does not.';
    hint = 'Find what the others have in common.';
    wrong = 'That one goes with the others. Look for the one that is different.';
  } else if (t === 'pattern') {
    why = 'The pattern repeats, so this comes next.';
    hint = 'Say the pattern out loud and keep going.';
    wrong = 'That breaks the pattern. Say it out loud from the start.';
  } else if (t === 'world') {
    why = `${rightT} is kind to people, animals or our planet.`;
    hint = 'Which choice is kind and safe?';
    if (pickedT) wrong = `${pickedT} is not a kind choice.`;
  } else if (t === 'feelings') {
    why = `That face looks ${rightT}.`;
    hint = 'Look at the eyes and the mouth.';
    if (pickedT) wrong = `That face looks ${pickedT}.`;
  }
  return { why, wrong, hint };
}
