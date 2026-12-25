/* A sheet for the wall: every step with its picture, a box to tick and the child's name. */
import { firstName } from '../kit/app';
import { t } from '../kit/i18n';
import { lineOf } from '../kit/voice';
import { ABOUT, type Choice, type Part, type Routine } from './data';

const el = (tag: string, text = '', cls = ''): HTMLElement => {
  const x = document.createElement(tag);
  if (text) x.textContent = text;
  if (cls) x.className = cls;
  return x;
};
const picture = (src: string): HTMLImageElement => {
  const i = new Image();
  i.src = src;
  i.alt = '';
  return i;
};

async function print(sheet: HTMLElement): Promise<void> {
  sheet.id = 'lfPrint';
  sheet.setAttribute('data-notr', '');
  document.body.append(sheet);
  await Promise.all([...sheet.querySelectorAll('img')].map(i => i.decode().catch(() => undefined)));
  const root = document.documentElement;
  root.classList.add('lf-printing');
  const end = () => {
    root.classList.remove('lf-printing');
    sheet.remove();
  };
  addEventListener('afterprint', end, { once: true });
  window.print();
}

export function printSteps(r: Routine): void {
  const sheet = el('div');
  sheet.append(el('h1', lineOf(r.name)), el('p', firstName()));
  const list = el('ol');
  r.steps.forEach((s, i) => {
    const li = el('li');
    li.append(picture(`assets/scenes/${s.pic}.webp`), el('b', `${i + 1}. ${lineOf(s.text)}`), el('i'));
    list.append(li);
  });
  sheet.append(list);
  void print(sheet);
}

/** One page about the child, for a teacher, a therapist or a grandparent. */
export function printAbout(picked: (part: Part) => Choice[]): void {
  const sheet = el('div', '', 'me');
  sheet.append(el('h1', t('All about {name}', { name: firstName() || t('me') })));
  for (const part of ABOUT) {
    const list = picked(part.id);
    if (!list.length) continue;
    const box = el('section'),
      row = el('ol');
    for (const [, pic, name] of list) {
      const li = el('li');
      li.append(picture(`assets/things/${pic}.webp`), el('b', lineOf(name)));
      row.append(li);
    }
    box.append(el('h2', lineOf(part.name)), row);
    sheet.append(box);
  }
  void print(sheet);
}
