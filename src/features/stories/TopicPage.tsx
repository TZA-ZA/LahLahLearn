import { ic } from '../../app/core/icons.js';
import { tr } from '../../app/i18n/translate.js';
import { WEMO, WTOP, wico } from '../../app/world/goals-data.js';
import { go } from '../kit/app';
import { mountPage } from '../kit/mount';
import { Book } from './Book';

interface Topic {
  id: string;
  n: string;
  ic: string;
  slides: [string, string][];
}
const PAPER = ['#d8efe4', '#fde8cf', '#dcebfa', '#f6e0ea', '#e7e4fb', '#fff1c4'];

/** An Our World topic, read like a picture book, then its quiz. */
export function open(id: string): void {
  const all = WTOP as unknown as Topic[],
    k = all.findIndex(x => x.id === id),
    x = all[k];
  if (!x) return go('world');
  const say = (s: string) => tr(s) as string;
  const art = (name: string) =>
    `<div class="st-draw" style="background:${PAPER[k % PAPER.length]}">${(WEMO as Record<string, string>)[id] ?? wico(x.ic, 120)}<span>${ic(name, 64)}</span></div>`;
  mountPage(
    <Book
      title={say(x.n)}
      leaves={x.slides.map(s => ({ art: art(s[0]), text: say(s[1]) }))}
      back="world"
      onEnd={() => go('world-quiz-' + id)}
    />,
  );
}
