/* ---- every question explains itself: why the right answer is right, why a wrong pick is wrong, and a hint that keeps all choices ---- */
export function explainQ(q, picked) {
  const T = s =>
      String(s || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&[a-z]+;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    pr = T(q.prompt),
    sp = T(q.spoken),
    vis = T(q.vis),
    all = pr + ' ' + sp + ' ' + vis;
  const ro = q.opts.find(o => o.id === q.ans) || {},
    R = T(ro.label),
    Pk = picked == null ? null : T(picked),
    n = x => parseFloat(String(x).replace(/[^\d.-]/g, ''));
  if (q.why || q.hint) return { why: q.why || '', wrong: Pk ? q.wrongWhy || `${Pk} is not the best answer here.` : '', hint: q.hint || '' };
  let m;
  const diff = () => {
    if (Pk == null || isNaN(n(Pk)) || isNaN(n(R))) return '';
    const d = n(Pk) - n(R);
    return d ? `${Pk} is ${Math.abs(d)} too ${d > 0 ? 'many' : 'few'}.` : '';
  };
  if ((m = /(\d+) \+ \? = (\d+)/.exec(all)) || (m = /(\d+) plus what makes (\d+)/.exec(all)))
    return {
      why: `${m[2]} − ${m[1]} = ${R}, so ${m[1]} + ${R} = ${m[2]}.`,
      wrong: Pk ? `${m[1]} + ${Pk} = ${+m[1] + n(Pk)}, not ${m[2]}.` : '',
      hint: `Start at ${m[1]} and count up to ${m[2]}.`,
    };
  if ((m = /(\d+) \+ (\d+)/.exec(all)))
    return {
      why: `${m[1]} + ${m[2]} = ${R}. Start at ${m[1]} and count on ${m[2]}.`,
      wrong: diff(),
      hint: `Start at ${m[1]}, then count on ${m[2]} more.`,
    };
  if ((m = /(\d+) [−-] (\d+)/.exec(all)))
    return { why: `${m[1]} take away ${m[2]} leaves ${R}.`, wrong: diff(), hint: `Start at ${m[1]} and count back ${m[2]}.` };
  if ((m = /(\d+) groups of (\d+)/.exec(all)))
    return {
      why: `${m[1]} groups of ${m[2]} is ${Array.from({ length: +m[1] }, (_, i) => (i + 1) * m[2]).join(', ')}. That makes ${R}.`,
      wrong: diff(),
      hint: `Count in ${m[2]}s, ${m[1]} times.`,
    };
  if ((m = /You have (\d+) ringgit\. It costs (\d+)/.exec(sp)))
    return {
      why: `RM${m[1]} − RM${m[2]} = ${R}.`,
      wrong: Pk ? `${Pk} is not right. Take the price away from the money you have.` : '',
      hint: 'Take the price away from the money you have.',
    };
  if ((m = /It is (\d+) (\d+)\. The bus comes/.exec(sp)))
    return {
      why: `From ${m[1]}:${m[2]} to the next o'clock is ${60 - m[2]} minutes.`,
      wrong: Pk ? 'Count the minutes up to 60.' : '',
      hint: 'There are 60 minutes in one hour.',
    };
  if ((m = /has (\d+) \w+\. \w+ gets (\d+) more/.exec(all)))
    return { why: `${m[1]} + ${m[2]} = ${R}. "More" means add.`, wrong: diff(), hint: '"More" means add.' };
  if ((m = /has (\d+) \w+\. \w+ gives away (\d+)/.exec(all)))
    return { why: `${m[1]} − ${m[2]} = ${R}. "Gives away" means take away.`, wrong: diff(), hint: '"Gives away" means take away.' };
  if (/How many can you count|How many/.test(pr))
    return { why: `There are ${R}. Touch each one and count.`, wrong: diff(), hint: 'Touch each one and count out loud.' };
  if (/What comes next/.test(pr) && /\d/.test(vis)) {
    const ns = (vis.match(/\d+/g) || []).map(Number),
      d = ns[1] - ns[0];
    return {
      why: `It goes up by ${d} each time, so next is ${R}.`,
      wrong: Pk ? `${Pk} breaks the rule. Each step adds ${d}.` : '',
      hint: 'How much does it go up each time?',
    };
  }
  if ((m = /after (\w)\b/.exec(all)))
    return {
      why: `In the alphabet, ${m[1]} is followed by ${R}.`,
      wrong: Pk ? `${Pk} does not come right after ${m[1]}.` : '',
      hint: 'Sing the ABC song up to that letter.',
    };
  if (/Which one is a letter/.test(pr))
    return {
      why: `${R} is a letter from A to Z.`,
      wrong: Pk ? `${Pk} is not a letter.` : '',
      hint: 'Letters are A to Z. Numbers and shapes are not letters.',
    };
  if (/starts with/.test(pr))
    return {
      why: 'Say each word slowly and listen to the first sound.',
      wrong: Pk ? 'That one starts with a different sound.' : '',
      hint: 'Say each word slowly. Listen to the very first sound.',
    };
  if (/capital letter|right way/.test(all))
    return {
      why: 'A sentence starts with a capital letter and ends with a full stop.',
      wrong: Pk ? 'Check the first letter and the end of the sentence.' : '',
      hint: 'Look for a capital letter at the start and a full stop at the end.',
    };
  if (/question mark|is a question/.test(all))
    return {
      why: `"${R}" asks something, and ends with a question mark.`,
      wrong: Pk ? `"${Pk}" tells us something. It does not ask.` : '',
      hint: 'A question asks something. Look for the ? mark.',
    };
  if (/right order/.test(all))
    return {
      why: 'Read it out loud: the right order sounds like real talking.',
      wrong: Pk ? 'Read it out loud. Does it sound right?' : '',
      hint: 'It starts with a capital letter and sounds right out loud.',
    };
  if (/already happened|Yesterday|Last (night|week)/.test(all))
    return {
      why: `It already happened, so we say "${R}".`,
      wrong: Pk ? `"${Pk}" is for now, not for the past.` : '',
      hint: 'For things that already happened, many words end in -ed.',
    };
  if (/action|doing word|verb/.test(all))
    return {
      why: `"${R}" is what someone does.`,
      wrong: Pk ? `"${Pk}" is not an action.` : '',
      hint: 'A verb is a doing word: run, eat, sing.',
    };
  if (/naming word|noun/.test(all))
    return {
      why: `"${R}" names a thing.`,
      wrong: Pk ? `"${Pk}" does not name a person, place or thing.` : '',
      hint: 'A noun is a person, place or thing.',
    };
  if (/describing word|adjective/.test(all))
    return {
      why: `"${R}" tells us what something is like.`,
      wrong: Pk ? `"${Pk}" does not describe.` : '',
      hint: 'A describing word tells us what something is like.',
    };
  if (/joins two ideas|joining word/.test(all))
    return {
      why: `"${R}" links the ideas together.`,
      wrong: Pk ? `"${Pk}" does not fit the link here.` : '',
      hint: 'Joining words: and, then, next, finally, because.',
    };
  if (/opposite/.test(all))
    return {
      why: `${R} is the opposite.`,
      wrong: Pk ? `${Pk} is not the opposite.` : '',
      hint: 'Opposites are as different as can be, like hot and cold.',
    };
  if (/mean|same as/.test(all))
    return {
      why: `It means "${R}".`,
      wrong: Pk ? `"${Pk}" means something else.` : '',
      hint: 'Read the whole sentence. The other words are clues.',
    };
  if (/Which word fits/.test(pr))
    return {
      why: `"${R}" makes the sentence make sense.`,
      wrong: Pk ? `Read it with "${Pk}". It does not sound right.` : '',
      hint: 'Read the sentence with each word. Which one sounds right?',
    };
  if (/feel/.test(all))
    return {
      why: `Think about what happened. That would feel ${R}.`,
      wrong: Pk ? `${Pk} does not match what happened.` : '',
      hint: 'Look at what happened, or at the eyes and mouth.',
    };
  if (/belong|odd one/.test(all))
    return {
      why: 'The others go together. This one is different.',
      wrong: Pk ? `${Pk} goes with the others.` : '',
      hint: 'Find what the others have in common.',
    };
  if (/taller|finished|heavier|lightest|tallest|last\?/.test(all))
    return {
      why: `Put them in order one step at a time: the answer is ${R}.`,
      wrong: Pk ? `Check each clue again. ${Pk} does not fit all of them.` : '',
      hint: 'Line them up in order, one clue at a time.',
    };
  if (/first sentence|essay|ending/.test(all))
    return {
      why: `"${R}" tells the reader clearly what it is about.`,
      wrong: Pk ? 'That one is too short or does not tell us what it is about.' : '',
      hint: 'A good sentence is clear and complete.',
    };
  if (/stranger|lost|fire alarm|honest|hurts their knee|homework/.test(all))
    return {
      why: `${R}: that keeps everyone safe and is the right thing to do.`,
      wrong: Pk ? `${Pk} could be unsafe or unkind.` : '',
      hint: 'Which choice is safe, honest and kind?',
    };
  if (/picture|word is this|called|Find the word/.test(all))
    return { why: `It is "${R}".`, wrong: Pk ? `"${Pk}" is a different word.` : '', hint: 'Look at the picture and say each word slowly.' };
  if (/Find the|Which one is/.test(pr))
    return { why: `That is the ${R}.`, wrong: Pk ? 'That is a different one. Look again.' : '', hint: 'Look at each one carefully.' };
  return {
    why: R ? `The answer is ${R}.` : '',
    wrong: Pk ? `${Pk} is not the best answer.` : '',
    hint: 'Read it again slowly. Think about each choice.',
  };
}
