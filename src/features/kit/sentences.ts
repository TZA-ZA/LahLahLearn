/* Recorded lines are kept sentence by sentence, so the same "Tap each one." serves every question. */

const SHORT = /(?:^|\s)(?:Mr|Mrs|Ms|Dr|No|St)\.$/;
/** Splits a text where a reader takes a breath. Prices and short forms ("RM2.50", "Dr. Lim") stay whole. */
export function sentences(text: string): string[] {
  const out: string[] = [];
  for (const x of text
    .replace(/([.!?…]["'”’)]?)\s+/g, '$1\n')
    .replace(/([。！？]["”’]?)(?=.)/g, '$1\n')
    .split('\n')) {
    const s = x.trim();
    if (!/[\p{L}\p{N}]/u.test(s)) continue;
    if (out.length && SHORT.test(out[out.length - 1]!)) out[out.length - 1] += ' ' + s;
    else out.push(s);
  }
  return out;
}

/** Six letters and digits that stand for a sentence. Capitals, quotes and a full stop make no difference to how it sounds. */
export function voiceId(sentence: string): string {
  const s = sentence
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”"()]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s.,:;…]+$/, '')
    .trim();
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  return ((a >>> 0) % 2176782336).toString(36).padStart(6, '0');
}
