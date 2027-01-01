/** The same sentence without calling the child by name: a cheer with a name at the end is the same cheer without it.
    A sentence that talks about the child stays as it is. */
export function nameless(text: string, name: string): string {
  if (!name || !text.includes(name)) return text;
  const n = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    hello =
      'Hi|Hello|Hey|Good (?:morning|afternoon|evening|night|job)|Welcome(?: back)?|Well done|Great(?: job| work)?|Bye|Goodbye|Thank you|Thanks|See you(?: soon| again| tomorrow)?';
  return text
    .replace(new RegExp(`,\\s*${n}(?=\\s*[.!?…,])`, 'g'), '')
    .replace(new RegExp(`\\b(${hello})\\s+${n}(?=\\s*[.!?…])`, 'g'), '$1')
    .replace(new RegExp(`(^|[.!?…]\\s+)${n}[,!]\\s*(\\p{L})`, 'gu'), (_, a: string, b: string) => a + b.toUpperCase());
}
