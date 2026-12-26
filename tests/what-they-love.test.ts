/* What a child loves comes from the sign-up. It is shown in the settings, on "All about me" and in the talks. */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { newG } from '../src/app/core/progress.js';
import { set_G, set_P } from '../src/app/core/state.js';
import { INT_L, TALK_SC, intWord } from '../src/app/grow/scenes.js';
import { init as readLang, loadLists, tr } from '../src/app/i18n/translate.js';
import { setSetTab, settingsPanel } from '../src/app/account/settings.js';
import { growStart, init as growPages } from '../src/app/grow/grow.js';

const speak = (lang: string) => {
  localStorage.setItem('ll.lang', lang);
  readLang();
};
const child = (interests: string[], more: object = {}) =>
  set_P({ name: 'Mei', firstName: 'Mei', att: 3, tone: 'gentle', interests, prefs: {}, age: '5-6', ...more });
const settings = (): HTMLElement => {
  const box = document.querySelector<HTMLElement>('#page')!;
  setSetTab('learn');
  settingsPanel(box, () => undefined);
  return box;
};

beforeAll(async () => {
  await loadLists();
  growPages();
});
beforeEach(() => {
  speak('en');
  set_G(newG({}));
  document.body.innerHTML = '<main id="main"><section id="page"></section></main><div id="overlay"></div><div id="toast"></div>';
  vi.stubGlobal('scrollTo', () => undefined);
});
afterEach(() => speak('en'));

describe('what a child loves', () => {
  it('is shown in words, not in short names', () => {
    child(['trains', 'art']);
    expect(settings().textContent).toContain('Loves trains, drawing');
  });
  it('stays text, whatever somebody put there', () => {
    child(['<img src=x onerror=1>', 'trains'], { att: '<b class="evil">3</b>' });
    const box = settings();
    expect(box.querySelector('img[src="x"], .evil')).toBeNull();
    expect(box.textContent).toContain('Loves trains');
  });
  it('does not break the page when something is no longer on the list', () => {
    child(['gone', 'trains']);
    growStart('int');
    expect(document.querySelector('#page')!.textContent).toContain('Pip will use trains in your lessons.');
  });
  it('is told in Malay and Chinese', () => {
    const line = () => {
      child(['trains', 'sea']);
      return [...settings().querySelectorAll('p')].map(p => tr(p.textContent)).find(x => /3/.test(x!));
    };
    speak('ms');
    expect(line()).toBe('Pelajaran 3 minit · Pip lembut dan tenang · Suka kereta api, laut');
    speak('zh');
    expect(line()).toBe('3分钟课程 · Pip 温柔安静 · 喜欢火车、大海');
  });
  it('has no English word in a Malay or Chinese talk', () => {
    const left: string[] = [];
    for (const lang of ['ms', 'zh'])
      for (const [k, , name] of INT_L) {
        speak(lang);
        child([k!]);
        for (const x of JSON.stringify(TALK_SC).match(/"[^"]*\{int\}[^"]*"/g) ?? []) {
          const line = tr((JSON.parse(x) as string).replace('{me}', 'Mei').replace('{int}', intWord()));
          if (new RegExp(`\\b${name}\\b`, 'i').test(line) || /\b(I|like|love|too|you|do)\b/i.test(line)) left.push(`${lang}: ${line}`);
        }
      }
    expect(left).toEqual([]);
  });
});
