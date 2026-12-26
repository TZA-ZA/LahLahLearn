/* Every question explains itself: why the right answer is right, why a wrong one is wrong, and a hint that keeps all choices.
   Used by the quizzes of Our world, the Global Goals and the hand signs. */
export function explainQ(q, picked) {
  const plain = s =>
      String(s || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    ask = plain(q.prompt),
    right = plain((q.opts.find(o => o.id === q.ans) || {}).label).replace(/[.…]$/, ''),
    miss = words => (picked == null ? '' : words);
  if (/^How many/.test(ask))
    return {
      why: `There are ${right}. Touch each one and count.`,
      wrong: miss('That is not the right number.'),
      hint: 'Touch each one and count out loud.',
    };
  if (/ means?…$/.test(ask))
    return {
      why: `It means "${right}".`,
      wrong: miss('That means something else.'),
      hint: 'Read the whole sentence. The other words are clues.',
    };
  return {
    why: `The answer is: ${right}.`,
    wrong: miss('That is not the best answer.'),
    hint: 'Read it again slowly. Think about each choice.',
  };
}
