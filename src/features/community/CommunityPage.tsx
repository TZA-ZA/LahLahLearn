/* Community: children share a picture, parents write what LahLahLearn is like, and everybody can tell us something.
   Everybody can read this page, so children never type here and grown-ups' texts are checked for personal details. */
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { CFG, CLOUD } from '../../app/cloud/client.js';
import { buddy } from '../../app/core/buddy.js';
import { ksCheck } from '../../app/pip/kind-words.js';
import { chime, child, firstName, go, kidMode, sayIfOn, signedIn, store, toast } from '../kit/app';
import { cloud, friendly } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Empty, Head, Icon, Tabs } from '../kit/ui';
import { lineOf } from '../kit/voice';
import './community.css';
import { PICTURES } from './pictures';
import './strings';

type Board = 'kids' | 'parents' | 'feedback';
interface Post {
  id: string;
  author_id?: string;
  author_name: string;
  avatar?: string | null;
  sticker: string | null;
  body: string;
  rating: number | null;
  created_at: string;
}
const NAMES: Record<string, string> = { pip: 'Pip', cloud: 'Cloud', fox: 'Fox' };
const PRIVATE = /(\d[\d\s-]{5,}\d|@|https?:\/\/|www\.|\.com\b|whatsapp|instagram|tiktok|telegram|snapchat)/i;

const ago = (iso: string): string => {
  const s = (Date.parse(iso) - Date.now()) / 1000,
    f = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
  for (const [unit, n] of [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ] as const)
    if (Math.abs(s) >= n) return f.format(Math.round(s / n), unit);
  return t('just now');
};
const online = () => cloud() ?? (CLOUD as { sb?: ReturnType<typeof cloud> }).sb ?? null;

function usePosts(board: 'kids' | 'parents'): [Post[] | null | 'away', () => void] {
  const [posts, setPosts] = useState<Post[] | null | 'away'>(null);
  const load = useCallback(() => {
    const sb = online();
    if (!sb) return queueMicrotask(() => setPosts('away'));
    void sb
      .from('community_posts')
      .select((me() ? 'author_id,' : '') + 'id,author_name,avatar,sticker,body,rating,created_at')
      .eq('board', board)
      .order('created_at', { ascending: false })
      .limit(60)
      .then(r => setPosts(r.error ? 'away' : (r.data as unknown as Post[])));
  }, [board]);
  useEffect(load, [load]);
  return [posts, load];
}
const Away = () => <Empty title={t('This page needs the internet.')} />;
const me = (): string | undefined => (CLOUD as { user?: { id: string } }).user?.id;

function Stars({ n }: { n: number }) {
  return (
    <span className="cy-stars" role="img" aria-label={t('{n} of 5 stars', { n })}>
      {[1, 2, 3, 4, 5].map(i => (
        <Icon key={i} name="star" size={18} className={i <= n ? 'on' : ''} />
      ))}
    </span>
  );
}

/** Children: one tap shares a picture. */
function Kids() {
  const [posts, load] = usePosts('kids'),
    kid = kidMode() as boolean;
  const day = new Date().toDateString(),
    [mine, setMine] = useState<string[]>(() => {
      const x = store.get<{ day?: string; list?: string[] }>('ll.shared', {});
      return x.day === day ? (x.list ?? []) : [];
    });
  const share = async (p: (typeof PICTURES)[number]) => {
    const sb = cloud();
    if (!sb || mine.includes(p.id)) return;
    const list = [...mine, p.id];
    setMine(list);
    store.set('ll.shared', { day, list });
    const who = buddy() as string;
    const { error } = await sb
      .from('community_posts')
      .insert({ board: 'kids', author_name: `A friend with ${NAMES[who] ?? 'Pip'}`, avatar: who, sticker: p.id, body: p.say[0] });
    if (error) return toast(t('That did not work. Please try again later.'));
    chime(5, true);
    sayIfOn(t('You shared a picture!'));
    load();
  };
  return (
    <>
      {kid && !!cloud() && (
        <section className="cy-pick" aria-labelledby="cyPick">
          <h2 id="cyPick">{t('What do you want to tell everybody?')}</h2>
          <div>
            {PICTURES.map(p => (
              <button key={p.id} disabled={mine.includes(p.id)} onClick={() => void share(p)}>
                <img src={`assets/${p.pic}.webp`} alt="" width={320} height={240} draggable={false} />
                <b>{lineOf(p.say)}</b>
                {mine.includes(p.id) && (
                  <i>
                    <Icon name="check" size={22} />
                  </i>
                )}
              </button>
            ))}
          </div>
        </section>
      )}
      {!kid && <p className="cy-note">{t('Children share pictures here. They cannot write, and nobody can answer them.')}</p>}
      {posts === 'away' ? (
        <Away />
      ) : posts?.length === 0 ? (
        <Empty title={t('No pictures yet.')} />
      ) : (
        <ul className="cy-wall" aria-busy={!posts}>
          {posts?.map(p => {
            const x = PICTURES.find(o => o.id === p.sticker);
            return (
              x && (
                <li key={p.id}>
                  <img src={`assets/${x.pic}.webp`} alt="" width={320} height={240} loading="lazy" draggable={false} />
                  <b>{lineOf(x.say)}</b>
                  <small>
                    {t('A friend with {name}', { name: t(NAMES[p.avatar ?? ''] ?? 'Pip') })}, {ago(p.created_at)}
                  </small>
                </li>
              )
            );
          })}
        </ul>
      )}
    </>
  );
}

/** Parents: stars and a few words. */
function Parents() {
  const [posts, load] = usePosts('parents'),
    [stars, setStars] = useState(5),
    [note, setNote] = useState(''),
    [told, setTold] = useState<string[]>([]);
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget,
      body = String(new FormData(form).get('text')).trim(),
      sb = cloud();
    if (!body) return setNote(t('Please write something first.'));
    if (ksCheck(body)) return setNote(t('Please use kind words.'));
    if (PRIVATE.test(body)) return setNote(t('Please leave out phone numbers, email addresses and links. Everybody can read this.'));
    if (!sb) return;
    const name = String((child() as { parent?: string } | null)?.parent ?? '')
      .trim()
      .split(/\s+/)[0];
    const { error } = await sb
      .from('community_posts')
      .insert({ board: 'parents', author_name: name || t('A parent'), body, rating: stars });
    if (error) return setNote(friendly(error));
    form.reset();
    setNote(t('Thank you for sharing.'));
    load();
  };
  const report = async (id: string) => {
    const r = await cloud()?.rpc('community_report', { p_id: id });
    if (!r || r.error) return toast(t('That did not work. Please try again later.'));
    setTold([...told, id]);
  };
  const remove = async (id: string) => {
    await cloud()?.from('community_posts').delete().eq('id', id);
    load();
  };
  const rated = Array.isArray(posts) ? posts.filter(p => p.rating) : [];
  return (
    <>
      {cloud() && !kidMode() ? (
        <form className="cy-form" onSubmit={e => void send(e)} noValidate>
          <h2>{t('What is LahLahLearn like for your family?')}</h2>
          <div className="cy-rate" role="radiogroup" aria-label={t('Your stars')}>
            {[1, 2, 3, 4, 5].map(n => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={n === stars}
                aria-label={t('{n} of 5 stars', { n })}
                className={n <= stars ? 'on' : ''}
                onClick={() => setStars(n)}
              >
                <Icon name="star" size={28} />
              </button>
            ))}
          </div>
          <label htmlFor="cyText">{t('Your words')}</label>
          <textarea id="cyText" name="text" className="in" rows={4} maxLength={500} />
          <small>{t('Everybody can read this, with your first name.')}</small>
          <button className="btn pri">{t('Share')}</button>
          {note && <p role="status">{note}</p>}
        </form>
      ) : (
        !signedIn() && (
          <p className="cy-note">
            {t('Everybody can read this. To write something, please log in.')}{' '}
            <button className="btn sm" onClick={() => go('auth-login')}>
              {t('Log in')}
            </button>
          </p>
        )
      )}
      {rated.length > 2 && (
        <p className="cy-sum">
          <b>{(rated.reduce((n, p) => n + p.rating!, 0) / rated.length).toLocaleString(locale(), { maximumFractionDigits: 1 })}</b>{' '}
          {t('of 5 stars, from {n} families', { n: rated.length })}
        </p>
      )}
      {posts === 'away' ? (
        <Away />
      ) : posts?.length === 0 ? (
        <Empty title={t('Nobody has written yet.')} />
      ) : (
        <ul className="cy-list" aria-busy={!posts}>
          {posts?.map(p => (
            <li key={p.id}>
              {p.rating && <Stars n={p.rating} />}
              <p>{p.body}</p>
              <small>
                {p.author_name}, {ago(p.created_at)}
              </small>
              {me() &&
                (p.author_id === me() ? (
                  <button className="btn sm ghost" onClick={() => void remove(p.id)}>
                    {t('Delete')}
                  </button>
                ) : (
                  <button className="btn sm ghost" disabled={told.includes(p.id)} onClick={() => void report(p.id)}>
                    {told.includes(p.id) ? t('Reported. We will look at it.') : t('Report')}
                  </button>
                ))}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const KINDS = [
  ['idea', 'An idea'],
  ['problem', 'A problem'],
  ['praise', 'Something good'],
  ['other', 'Something else'],
] as const;
function Feedback() {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('idea'),
    [state, setState] = useState<'' | 'busy' | 'done' | 'mail'>(''),
    [note, setNote] = useState(''),
    [words, setWords] = useState('');
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>,
      c = CFG as { supabaseUrl?: string; supabaseAnonKey?: string };
    if (!d.message?.trim()) return setNote(t('Please write something first.'));
    if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email.trim())) return setNote(t('Please check the email address.'));
    setNote('');
    setWords(d.message);
    setState('busy');
    try {
      const r = await fetch(c.supabaseUrl!.replace(/\/$/, '') + '/functions/v1/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: c.supabaseAnonKey ?? '' },
        body: JSON.stringify({ ...d, kind, page: 'app' }),
      });
      const j = (await r.json()) as { ok?: boolean; error?: string };
      if (j.ok) return setState('done');
      setNote(j.error ?? '');
      setState('');
    } catch {
      setState('mail');
    }
  };
  if (state === 'done') return <Empty title={t('Thank you! We read every message.')} />;
  return (
    <form className="cy-form" onSubmit={e => void send(e)} noValidate>
      <h2>{t('Tell us something')}</h2>
      <Tabs label={t('What is it about?')} value={kind} onChange={setKind} options={KINDS.map(([id, x]) => ({ id, label: t(x) }))} />
      <label hidden>
        <input name="bot-field" tabIndex={-1} autoComplete="off" />
      </label>
      <label htmlFor="cyMsg">{t('Your message')}</label>
      <textarea id="cyMsg" name="message" className="in" rows={5} maxLength={2000} />
      <label htmlFor="cyMail">{t('Your email address, if you would like an answer')}</label>
      <input id="cyMail" name="email" type="email" className="in" autoComplete="email" maxLength={120} />
      <button className="btn pri" disabled={state === 'busy'}>
        {t('Send')}
      </button>
      {note && <p role="alert">{note}</p>}
      {state === 'mail' && (
        <p role="alert">
          {t('We could not send it from here.')}{' '}
          <a href={`mailto:lahlahlearn@gmail.com?subject=${encodeURIComponent('LahLahLearn: ' + kind)}&body=${encodeURIComponent(words)}`}>
            {t('Send it by email')}
          </a>
        </p>
      )}
    </form>
  );
}

function Community({ first }: { first: Board }) {
  const kid = kidMode() as boolean,
    [at, setAt] = useState<Board>(kid ? 'kids' : first);
  return (
    <div className="wrap cy">
      <Head title={kid ? t('Show and tell') : t('Community')} back={kid ? 'together' : undefined}>
        {kid
          ? t('Hi {name}! Tap a picture to share it.', { name: firstName() })
          : t('What children share, what families say, and a way to write to us.')}
      </Head>
      {!kid && (
        <Tabs
          label={t('Community')}
          value={at}
          onChange={setAt}
          options={[
            { id: 'parents', label: t('Families') },
            { id: 'kids', label: t('Kids’ corner') },
            { id: 'feedback', label: t('Write to us') },
          ]}
        />
      )}
      {at === 'kids' ? <Kids /> : at === 'parents' ? <Parents /> : <Feedback />}
    </div>
  );
}

export function open(arg: string): void {
  mountPage(<Community key={arg} first={(['kids', 'parents', 'feedback'] as const).find(x => x === arg) ?? 'parents'} />);
}
