/* The talk with Pip when a child is hurt: what he says, what the child can tap, and what reaches the family. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sent: string[] = [];
let outcome = 'sent';
vi.mock('../src/features/hurt/family', () => ({
  family: {
    tell: async (kind: string, detail = '', urgent = false) => {
      sent.push([kind, detail, urgent ? 'urgent' : ''].filter(Boolean).join(' '));
      return outcome;
    },
  },
}));
const notes: string[] = [];
vi.mock('../src/app/care/alerts.js', () => ({ nfyAdd: (k: string, m: string) => notes.push(k + ': ' + m) }));
vi.mock('../src/app/learn/course-state.js', () => ({ curGet: () => ({ lv: 0 }), curNext: () => null }));

const S = await import('../src/features/pip/session');
const now = () => S.look().turns;
const last = () => now()[now().length - 1]!;
const tap = async (text: string) => {
  const c = last().choices?.find(x => x.text === text);
  expect(
    c?.act,
    `no "${text}" in ${last()
      .choices?.map(x => x.text)
      .join()}`,
  ).toBeTruthy();
  await S.answer(c!.act!, c!.text);
};

beforeEach(() => {
  vi.useRealTimers();
  sent.length = notes.length = 0;
  outcome = 'sent';
  S.begin(true);
});

describe('somebody hurt me', () => {
  it('asks who it was, and tells the family about another child', async () => {
    await S.send('someone hit me');
    expect(last().t).toMatch(/not your fault.*Who was it/);
    expect(last().choices).toHaveLength(4);
    expect(sent).toEqual([]);
    await tap('A child');
    expect(last().t).toMatch(/I will tell your family now/);
    await tap('Yes, tell them');
    expect(sent).toEqual(['person child']);
    expect(last().t).toMatch(/I have told your family/);
  });
  it('sends nothing at all when it is somebody at home', async () => {
    await S.send('my dad hits me');
    expect(last().t).toMatch(/15999/);
    expect(last().choices).toBeUndefined();
    await S.send('someone hurts me');
    await tap('A grown-up in my family');
    expect(last().t).toMatch(/15999/);
    await S.send('someone hurts me');
    await tap('I do not want to say');
    expect(sent).toEqual([]);
    expect(notes).toEqual([]);
  });
  it('leaves nothing of it behind on this device', async () => {
    await S.send('daddy hit me with a belt');
    expect(S.secret()).toBe(true);
    S.forget();
    expect(now()).toEqual([]);
    expect(JSON.stringify(localStorage)).not.toMatch(/belt|daddy/);
  });
  it('respects a no', async () => {
    await S.send('my teacher hit me');
    await tap('No, do not tell them');
    expect(sent).toEqual([]);
    expect(last().t).toMatch(/I will not tell them.*15999/);
  });
  it('tells the family when the child walks away without an answer', async () => {
    vi.useFakeTimers();
    await S.send('a boy at school kicked me');
    expect(sent).toEqual([]);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(sent).toEqual(['person child']);
  });
  it('does not tell anybody by itself about a relative', async () => {
    vi.useFakeTimers();
    await S.send('my uncle touched my private parts');
    await vi.advanceTimersByTimeAsync(300_000);
    expect(sent).toEqual([]);
    vi.useRealTimers();
    await tap('Yes, tell them');
    expect(sent).toEqual(['person relative']);
  });
  it('understands typed answers too', async () => {
    await S.send('someone hit me');
    await S.send('my teacher');
    expect(last().t).toMatch(/I will tell your family now/);
    await S.send('no');
    expect(sent).toEqual([]);
    expect(last().t).toMatch(/I will not tell them/);
    await S.send('someone hit me');
    await S.send('my mum');
    expect(last().t).toMatch(/I have not told anybody/);
  });
  it('listens also when the words are not for children', async () => {
    await S.send('he showed me his penis');
    expect(last().t).toMatch(/not your fault/);
    expect(notes).toEqual([]);
  });
  it('says so when there is no internet', async () => {
    outcome = 'later';
    await S.send('my friend hit me');
    await tap('Yes, tell them');
    expect(last().t).toMatch(/no internet right now/);
  });
  it('speaks the language of the child', async () => {
    await S.send('kawan pukul saya');
    expect(last().t).toMatch(/Saya akan beritahu keluarga kamu/);
    await S.send('爸爸打我');
    expect(last().t).toMatch(/15999/);
    expect(last().t).toMatch(/我没有告诉任何人/);
  });
});

describe('something hurts', () => {
  it('tells the family and still answers from the books', async () => {
    await S.send('my tummy hurts');
    expect(sent).toEqual(['pain tummy']);
    expect(last().t).toMatch(/grown-up/);
    expect(last().told).toBe('sent');
  });
  it('comes before a quiz or a story', async () => {
    for (const game of ['quiz me', 'tell me a story']) {
      sent.length = 0;
      await S.send(game);
      await S.send('my tummy hurts');
      expect(sent).toEqual(['pain tummy']);
      expect(last().t).toMatch(/grown-up/);
      expect(last().choices, 'the quiz is over').toBeUndefined();
    }
  });
  it('is quick when it is serious', async () => {
    await S.send('i can not breathe');
    expect(sent).toEqual(['pain chest urgent']);
    expect(last().t).toMatch(/right now.*999/);
    await S.send('my brother swallowed a coin');
    expect(sent[1]).toBe('pain other urgent');
    expect(last().t).toMatch(/say where you are/);
  });
  it('lets the child decide about small things', async () => {
    await S.send('why does my head hurt');
    expect(sent).toEqual([]);
    expect(last().offer).toEqual({ kind: 'pain', detail: 'head' });
    await S.tellAbout(last().offer as { kind: 'pain'; detail: string });
    expect(sent).toEqual(['pain head']);
    await S.send('they laugh at me');
    expect(last().offer).toMatchObject({ kind: 'person' });
    await S.send('i am scared of my dad');
    expect(last().offer).toBe('help');
    S.showHelp();
    expect(last().t).toMatch(/15999/);
    expect(sent).toEqual(['pain head']);
  });
  it('knows an accident from wanting to hurt oneself', async () => {
    await S.send('i fell and hurt myself');
    expect(sent).toEqual(['pain']);
    await S.send('i want to hurt myself');
    expect(sent).toEqual(['pain', 'words']);
    expect(last().t).toMatch(/15999/);
  });
  it('does not mind everyday talk', async () => {
    for (const s of ['why do lions bite', 'i love my dad', 'my cat is sleeping', 'what is 3 + 4']) await S.send(s);
    expect(sent).toEqual([]);
    expect(notes).toEqual([]);
  });
});
