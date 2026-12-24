/* Homework on the child's own page: one row, one big button. */
import { useEffect, useState } from 'react';
import { award, child, chime, go, sayIfOn, store } from '../kit/app';
import { cloud } from '../kit/cloud';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { Pic } from '../kit/Pic';
import { Icon } from '../kit/ui';
import { ago } from './example';
import { live } from './live';
import './school.css';
import './strings';

interface Item {
  id: string;
  title: string;
  route: string;
  note: string;
  from: string;
}
const KEY = 'll.hw.';
const LATER = 'll.hw.done';

/** What was finished without internet is told to the teacher later. */
async function tellLater(): Promise<void> {
  const list = store.get<[string, string][]>(LATER, []);
  if (!list.length || !navigator.onLine) return;
  const left: [string, string][] = [];
  for (const x of list) await live.finish(...x).catch(() => left.push(x));
  store.set(LATER, left);
}

async function find(kid: string): Promise<Item[]> {
  await tellLater();
  const mine = (await live.mine()).filter(m => m.child.id === kid);
  const all = await Promise.all(
    mine.map(async m =>
      (await live.homework(m.klass.id))
        .filter(h => !h.done.includes(kid) && (h.due_on ?? h.created_at.slice(0, 10)) >= ago(14))
        .map(h => ({ id: h.id, title: h.title, route: h.route, note: h.note, from: m.klass.name })),
    ),
  );
  return all.flat().slice(0, 3);
}

function Strip({ kid }: { kid: string }) {
  const [list, setList] = useState<Item[]>(() => store.get<Item[]>(KEY + kid, []));
  const [done, setDone] = useState('');
  useEffect(() => {
    let here = true;
    find(kid)
      .then(l => {
        store.set(KEY + kid, l);
        if (here) setList(l);
      })
      .catch(() => undefined);
    return () => {
      here = false;
    };
  }, [kid]);
  const h = list[0];
  if (!h) return null;
  const finish = async () => {
    setDone(h.id);
    award(10);
    chime(5, true);
    sayIfOn(t('Well done!'));
    try {
      await live.finish(h.id, kid);
    } catch {
      store.set(LATER, [...store.get<[string, string][]>(LATER, []), [h.id, kid]]);
    }
    setTimeout(() => {
      const left = list.filter(x => x.id !== h.id);
      store.set(KEY + kid, left);
      setList(left);
      setDone('');
    }, 1600);
  };
  return (
    <section className="sc-strip" aria-label={t('Homework')}>
      <Pic e={done ? '🌟' : '📝'} size={64} />
      <div>
        <small>{t('From your teacher')}</small>
        <b>{done ? t('Well done!') : t(h.title)}</b>
      </div>
      {!done && (
        <>
          <button className="btn pri lg" onClick={() => go(h.route)}>
            {t('Start')}
          </button>
          <button className="btn lg" onClick={() => void finish()}>
            <Icon name="check" size={19} /> {t('I did it')}
          </button>
        </>
      )}
    </section>
  );
}

/** Called each time the child's page is drawn. Families without a class never load anything. */
export function strip(host: HTMLElement | null, onLeave: (() => void)[]): void {
  const c = child();
  if (host && c && cloud()) mountIn(host, <Strip kid={c.kid} />, onLeave);
}
