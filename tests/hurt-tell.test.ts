/* Telling the family: once, soon, and also when the internet comes back later. */
import { describe, expect, it } from 'vitest';
import { type Post, Teller, type Ways } from '../src/features/hurt/tell';

const START = Date.parse('2026-12-26T10:00:00Z'),
  MINUTE = 60_000;
function family(o: { account?: Ways['account']; box?: { list: Post[] } } = {}) {
  const box = o.box ?? { list: [] },
    w = { t: START, online: true, sent: [] as Post[], here: [] as string[], child: 'k1' };
  const ways: Ways = {
    now: () => w.t,
    account: o.account ?? (() => ({ family: 'f1', child: w.child, lang: 'ms' })),
    send: async p => {
      await Promise.resolve();
      if (!w.online) return false;
      w.sent.push(p);
      return true;
    },
    keep: list => void (box.list = structuredClone(list)),
    kept: () => structuredClone(box.list),
    here: (kind, detail) => void w.here.push(`${kind} ${detail}`),
  };
  return { w, box, teller: new Teller(ways), ways };
}

describe('telling the family', () => {
  it('sends what happened, and not a word of the child', async () => {
    const { w, teller } = family();
    expect(await teller.tell('person', 'child')).toBe('sent');
    expect(w.sent).toEqual([{ family: 'f1', child: 'k1', kind: 'person', detail: 'child', urgent: false, lang: 'ms', at: START }]);
  });
  it('does not send the same again within ten minutes', async () => {
    const { w, teller } = family();
    await teller.tell('pain', 'tummy');
    w.t += 4 * MINUTE;
    expect(await teller.tell('pain', 'tummy')).toBe('again');
    expect(await teller.tell('pain', 'head')).toBe('sent');
    w.t += 11 * MINUTE;
    expect(await teller.tell('pain', 'tummy')).toBe('sent');
    expect(w.sent.map(p => p.detail)).toEqual(['tummy', 'head', 'tummy']);
  });
  it('sends the same again when it has become serious', async () => {
    const { w, teller } = family();
    await teller.tell('pain', 'chest');
    expect(await teller.tell('pain', 'chest', true)).toBe('sent');
    expect(w.sent.map(p => p.urgent)).toEqual([false, true]);
  });
  it('keeps two children apart', async () => {
    const { w, teller } = family();
    await teller.tell('pain', 'ear');
    w.child = 'k2';
    expect(await teller.tell('pain', 'ear')).toBe('sent');
  });
  it('waits for the internet, also when the app was closed in between', async () => {
    const { w, box, teller } = family();
    w.online = false;
    expect(await teller.tell('person', 'outside')).toBe('later');
    expect(w.sent).toEqual([]);
    const next = family({ box });
    next.w.t = START + 50 * MINUTE;
    await next.teller.flush();
    expect(next.w.sent).toMatchObject([{ kind: 'person', detail: 'outside', at: START }]);
    expect(box.list).toEqual([]);
  });
  it('keeps the ones that still do not get through, and sends each only once', async () => {
    const { w, box, teller } = family();
    w.online = false;
    await teller.tell('pain', 'leg');
    await teller.tell('pain', 'arm');
    await teller.flush();
    expect(box.list).toHaveLength(2);
    w.online = true;
    await Promise.all([teller.flush(), teller.flush()]);
    expect(w.sent.map(p => p.detail)).toEqual(['leg', 'arm']);
    expect(box.list).toEqual([]);
  });
  it('lets go of one that is older than a day', async () => {
    const { w, box, teller } = family();
    w.online = false;
    await teller.tell('words');
    expect(box.list).toHaveLength(1);
    w.online = true;
    w.t += 25 * 60 * MINUTE;
    await teller.flush();
    expect(w.sent).toEqual([]);
    expect(box.list).toEqual([]);
  });
  it('leaves a note on this device when there is no account', async () => {
    const { w, teller } = family({ account: () => null });
    expect(await teller.tell('pain', 'head')).toBe('here');
    expect(w.here).toEqual(['pain head']);
    expect(w.sent).toEqual([]);
    expect(await teller.tell('pain', 'head')).toBe('again');
  });
});
