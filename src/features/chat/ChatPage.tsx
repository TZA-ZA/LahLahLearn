/* Messages between a family and the therapists and teachers in its Care Circle. Children cannot open this page. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { setCareTab } from '../../app/care/portal.js';
import { CLOUD } from '../../app/cloud/client.js';
import { SKN } from '../../app/core/state.js';
import { child, go, store, toast } from '../kit/app';
import { call, cloud, family, friendly, userId } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import { useLoad } from '../kit/load';
import { Dialog, Empty, Icon } from '../kit/ui';
import { begin, openGrown } from '../grownups/frame';
import * as api from './api';
import type { Message, Report, Thread, Visit } from './api';
import { Directory, Listing, Requests } from './Online';
import './chat.css';
import './strings';

const SKILL = SKN as Record<string, string>;
const time = (iso: string) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
const dayOf = (iso: string) => new Date(iso).toDateString();
function day(iso: string): string {
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return t('Today');
  if (d.toDateString() === new Date(Date.now() - 864e5).toDateString()) return t('Yesterday');
  return d.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
}
const when = (iso: string) =>
  new Date(iso).toLocaleString(locale(), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

interface Person {
  key: string;
  helper: string;
  family: string;
  name: string;
  role: 'therapist' | 'teacher' | null;
  thread: Thread | null;
}
const EMPTY = { threads: [] as Thread[], team: [] as api.Helper[] };

function ChatPage({ arg }: { arg: string }) {
  if (!cloud())
    return (
      <Empty
        title={t('Messages need an account')}
        action={
          CLOUD.on ? (
            <button className="btn pri" onClick={() => begin('chat')}>
              {t('Log in or make a free account')}
            </button>
          ) : undefined
        }
      >
        {t('With an account you can write to the therapists and teachers of your child, and they can answer from their own phone.')}
      </Empty>
    );
  return <Inbox arg={arg} />;
}

function Inbox({ arg }: { arg: string }) {
  const me = userId()!;
  const [view, setView] = useState<'chat' | 'online' | 'listing'>(arg === 'online' ? 'online' : arg === 'offer' ? 'listing' : 'chat');
  const all = useLoad(async () => ({ threads: await api.inbox(), team: await api.helpers() }), 'inbox');
  const [open, setOpen] = useState<string | null>(null);
  const { threads, team } = all.data ?? EMPTY;
  const parent = !!family() && !CLOUD.readonly;
  const people: Person[] = threads.map(x => ({
    key: x.id,
    helper: x.helper,
    family: x.family_id,
    name: x.with || t('Family'),
    role: x.helper === me ? null : x.role,
    thread: x,
  }));
  if (parent)
    for (const h of team)
      if (!threads.some(x => x.helper === h.user_id && x.family_id === family()!.family_id))
        people.push({
          key: h.user_id,
          helper: h.user_id,
          family: family()!.family_id,
          name: h.display_name || t('Therapist'),
          role: h.role,
          thread: null,
        });
  const now = people.find(p => p.key === open);
  const therapist = !!(CLOUD.ctx as { therapist?: string } | null)?.therapist;

  // new messages arrive on their own; the slower look every half minute covers a lost connection
  const heard = useRef<(m: Message) => void>(() => undefined);
  const again = all.again;
  useEffect(() => {
    const stop = api.listen(
      m => {
        heard.current(m);
        void again();
      },
      m => heard.current(m),
    );
    const every = setInterval(() => !document.hidden && void again(), 30000);
    return () => {
      stop();
      clearInterval(every);
    };
  }, [again]);

  const start = async (p: Person) => {
    if (p.thread) return setOpen(p.key);
    try {
      const id = await api.openThread(p.family, p.helper);
      await again();
      setOpen(id);
    } catch (e) {
      toast(friendly(e));
    }
  };

  if (view === 'online') return <Directory team={team} onBack={() => setView('chat')} onChanged={() => void again()} />;
  if (view === 'listing') return <Listing onBack={() => setView('chat')} />;
  return (
    <>
      {therapist && (
        <Requests
          onYes={async id => {
            await again();
            setOpen(id);
          }}
        />
      )}
      {all.err && <p className="fx-err">{all.err}</p>}
      {all.data && !people.length ? (
        <Nobody parent={parent} therapist={therapist} onOnline={() => setView('online')} onListing={() => setView('listing')} />
      ) : (
        <div className={'ct' + (now ? ' has' : '')}>
          <nav className="ct-list" aria-label={t('People')}>
            <ul>
              {people.map(p => (
                <li key={p.key}>
                  <button aria-current={p.key === open || undefined} onClick={() => void start(p)}>
                    <span className="ct-ini" aria-hidden="true">
                      {p.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span>
                      <b>{p.name}</b>
                      <small>
                        {p.thread?.last
                          ? (p.thread.last.mine ? t('You') + ': ' : '') +
                            (p.thread.last.kind === 'text'
                              ? p.thread.last.body
                              : p.thread.last.kind === 'report'
                                ? t('A week in numbers')
                                : t('A time to meet'))
                          : p.role === 'teacher'
                            ? t('Teacher')
                            : p.role
                              ? t('Therapist')
                              : t('Family')}
                      </small>
                    </span>
                    {!!p.thread?.unread && p.key !== open && <em aria-label={t('{n} new', { n: p.thread.unread })}>{p.thread.unread}</em>}
                  </button>
                </li>
              ))}
            </ul>
            <div className="ct-more">
              {parent && (
                <>
                  <button className="btn sm" onClick={() => setView('online')}>
                    {t('Find a therapist online')}
                  </button>
                  <button className="btn sm ghost" onClick={invite}>
                    {t('Invite someone by email')}
                  </button>
                </>
              )}
              {therapist && (
                <button className="btn sm ghost" onClick={() => setView('listing')}>
                  {t('My listing')}
                </button>
              )}
            </div>
          </nav>
          {now?.thread ? (
            <Conversation
              key={now.key}
              person={now}
              thread={now.thread}
              parent={parent}
              heardRef={heard}
              onBack={() => setOpen(null)}
              onRead={() => void again()}
            />
          ) : (
            <div className="ct-none">
              <Icon name="chat" size={40} />
              <p>{t('Choose someone on the left to read and write.')}</p>
            </div>
          )}
        </div>
      )}
      <p className="fx-small">
        {t(
          'Not for emergencies. In danger call 999 in Malaysia. For worries about a child’s safety, Talian Kasih answers day and night on 15999.',
        )}
      </p>
    </>
  );
}

const invite = () => {
  setCareTab('team');
  go('care');
};

function Nobody(props: { parent: boolean; therapist: boolean; onOnline: () => void; onListing: () => void }) {
  if (!props.parent)
    return (
      <Empty
        title={props.therapist ? t('No families yet') : t('Nobody to write to yet')}
        action={
          <button className="btn pri" onClick={props.onListing}>
            {props.therapist ? t('My listing') : t('I am a therapist: offer help here')}
          </button>
        }
      >
        {props.therapist
          ? t('When a family asks for you, the request appears here. Families can also invite you by email.')
          : t('Families can invite you to their Care Circle by email. Then you can write to each other here.')}
      </Empty>
    );
  return (
    <div className="ct-doors">
      <button onClick={props.onOnline}>
        <Icon name="search" size={26} />
        <b>{t('Find a therapist online')}</b>
        <span>{t('People our team has checked, who answer families here.')}</span>
      </button>
      <button onClick={invite}>
        <Icon name="mail" size={26} />
        <b>{t('Invite your own therapist or teacher')}</b>
        <span>{t('They get a link by email and write to you from their own phone or computer.')}</span>
      </button>
      <button onClick={() => go('places')}>
        <Icon name="pin" size={26} />
        <b>{t('Find a place near you')}</b>
        <span>{t('Hospitals and centres with address and phone number.')}</span>
      </button>
    </div>
  );
}

/* ---------- one conversation ---------- */

/** Links open only for video calls people know. Anything else stays plain text, so nobody is sent to a trick page. */
const SAFE = /^https:\/\/(meet\.google\.com|([a-z0-9-]+\.)?zoom\.us|teams\.(microsoft|live)\.com)\//;
function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(/(https:\/\/\S+)/).map((x, i) =>
        SAFE.test(x) ? (
          <a key={i} href={x} target="_blank" rel="noopener noreferrer">
            {t('Open the video call')}
          </a>
        ) : (
          x
        ),
      )}
    </>
  );
}

type Local = Message & { state?: 'sending' | 'failed' };
/* messages on their way have a number below zero until the database gives them a real one */
let waiting = 0;
const nextId = () => --waiting;

function Conversation(props: {
  person: Person;
  thread: Thread;
  parent: boolean;
  heardRef: React.RefObject<(m: Message) => void>;
  onBack: () => void;
  onRead: () => void;
}) {
  const { person, thread, parent, heardRef, onBack, onRead } = props;
  const me = userId()!;
  const draftKey = 'll.draft.' + thread.id;
  const [list, setList] = useState<Local[] | null>(null);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');
  const [text, setText] = useState(() => store.get<string>(draftKey, ''));
  const [meet, setMeet] = useState(false);
  const [help, setHelp] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const field = useRef<HTMLTextAreaElement>(null);
  const tell = useRef(onRead);
  useEffect(() => {
    tell.current = onRead;
  });

  const load = useCallback(async () => {
    try {
      const got = await api.messages(thread.id);
      setMore(got.length === 40);
      setList(l => [...got, ...(l ?? []).filter(x => x.state)]);
      setErr('');
      await api.read(thread.id);
      tell.current();
    } catch (e) {
      setErr(friendly(e));
    }
  }, [thread.id]);
  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    const every = setInterval(() => !document.hidden && stick.current && void load(), 20000);
    heardRef.current = m => {
      if (m.thread_id !== thread.id) return;
      setList(l => {
        if (l?.some(x => x.id === m.id)) return l.map(x => (x.id === m.id ? { ...x, read_at: m.read_at } : x));
        return l && m.sender !== me ? [...l, m] : l;
      });
      if (!document.hidden && m.sender !== me && !m.read_at) void api.read(thread.id).catch(() => undefined);
    };
    return () => {
      clearTimeout(first);
      clearInterval(every);
      heardRef.current = () => undefined;
    };
  }, [load, heardRef, thread.id, me]);
  useLayoutEffect(() => {
    if (stick.current && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [list]);
  useEffect(() => store.set(draftKey, text), [draftKey, text]);

  const put = async (body: string, kind: api.Kind = 'text', data: Report | Visit | null = null, again?: number) => {
    const id = again ?? nextId();
    const mine: Local = {
      id,
      thread_id: thread.id,
      sender: me,
      kind,
      body,
      data,
      created_at: new Date().toISOString(),
      read_at: null,
      state: 'sending',
    };
    stick.current = true;
    setList(l => [...(l ?? []).filter(x => x.id !== id), mine]);
    try {
      const m = await api.send(thread.id, body, kind, data);
      setList(l => (l ?? []).filter(x => x.id !== m.id).map(x => (x.id === id ? m : x)));
      tell.current();
    } catch (e) {
      setList(l => (l ?? []).map(x => (x.id === id ? { ...x, state: 'failed' } : x)));
      toast(friendly(e));
    }
  };
  const submit = () => {
    const x = text.trim();
    if (!x) return;
    setText('');
    if (field.current) field.current.style.height = '';
    void put(x);
  };
  const w = parent && child() ? api.week() : null;
  const lastMine = list?.filter(m => m.sender === me && !m.state).at(-1);

  return (
    <section className="ct-talk" aria-label={person.name}>
      <header>
        <button className="sc-step ct-back" onClick={onBack} aria-label={t('Back')}>
          <Icon name="arrow" size={17} className="flip" />
        </button>
        <div>
          <b>{person.name}</b>
          <small>
            {parent ? t('Both parents and {name} can read this.', { name: person.name }) : t('The parents of this family can read this.')}
          </small>
        </div>
        <button className="btn sm ghost" onClick={() => setHelp(true)}>
          {t('Report')}
        </button>
      </header>
      <div
        ref={box}
        className="ct-box"
        tabIndex={0}
        role="log"
        aria-label={t('Messages')}
        onScroll={e => {
          const b = e.currentTarget;
          stick.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60;
        }}
      >
        {err && !list && (
          <div className="fx-note">
            <b>{err}</b>
            <button className="btn sm" onClick={() => void load()}>
              {t('Try again')}
            </button>
          </div>
        )}
        {more && (
          <button
            className="btn sm ghost ct-older"
            onClick={async () => {
              const b = box.current!;
              const h = b.scrollHeight;
              const old = await api.messages(thread.id, list![0]!.id).catch(() => []);
              setMore(old.length === 40);
              stick.current = false;
              setList(l => [...old, ...(l ?? [])]);
              requestAnimationFrame(() => (b.scrollTop += b.scrollHeight - h));
            }}
          >
            {t('Earlier messages')}
          </button>
        )}
        {list && !list.length && <p className="ct-hello">{t('Say hello, and what you would like to talk about.')}</p>}
        {list?.map((m, i) => {
          const mine = m.sender === me;
          const first = !i || dayOf(list[i - 1]!.created_at) !== dayOf(m.created_at);
          return (
            <div key={m.id} className={'ct-m' + (mine ? ' me' : '')}>
              {first && <h3>{day(m.created_at)}</h3>}
              <div className={'ct-b k-' + m.kind}>
                {m.kind === 'text' && (
                  <p>
                    <Words text={m.body} />
                  </p>
                )}
                {m.kind === 'report' && <Numbers r={m.data as Report} />}
                {m.kind === 'visit' && (
                  <Meet
                    v={m.data as Visit}
                    mine={mine}
                    parent={parent}
                    person={person}
                    agreed={list.some(x => x.kind === 'visit' && (x.data as Visit).ok && (x.data as Visit).when === (m.data as Visit).when)}
                    onYes={v => void put(t('Yes, {when} works for me.', { when: when(v.when) }), 'visit', v)}
                  />
                )}
              </div>
              <small>
                {m.state === 'sending' ? (
                  t('Sending')
                ) : m.state === 'failed' ? (
                  <button className="ct-retry" onClick={() => void put(m.body, m.kind, m.data, m.id)}>
                    {t('Not sent. Tap to try again.')}
                  </button>
                ) : (
                  time(m.created_at) + (m === lastMine && m.read_at ? ' · ' + t('Seen') : '')
                )}
              </small>
            </div>
          );
        })}
      </div>
      <form
        className="ct-write"
        onSubmit={e => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="fx-row">
          {w && (
            <button type="button" className="btn sm" onClick={() => void put(t('A week in numbers'), 'report', w)}>
              <Icon name="chart" size={15} /> {t('Send {name}’s week', { name: w.name })}
            </button>
          )}
          <button type="button" className="btn sm" onClick={() => setMeet(true)}>
            <Icon name="calendar" size={15} /> {t('Suggest a time')}
          </button>
        </div>
        <div className="ct-line">
          <textarea
            ref={field}
            rows={1}
            maxLength={2000}
            value={text}
            aria-label={t('Message')}
            placeholder={t('Write a message')}
            onChange={e => {
              setText(e.target.value);
              e.target.style.height = '';
              e.target.style.height = Math.min(170, e.target.scrollHeight + 3) + 'px';
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) {
                e.preventDefault();
                submit();
              }
            }}
          />
          <button className="btn pri" disabled={!text.trim()}>
            {t('Send')}
          </button>
        </div>
      </form>
      {meet && (
        <Suggest
          onClose={() => setMeet(false)}
          onSend={v => {
            setMeet(false);
            void put(t('A time to meet'), 'visit', v);
          }}
        />
      )}
      {help && <Problem thread={thread.id} onClose={() => setHelp(false)} />}
    </section>
  );
}

function Numbers({ r }: { r: Report }) {
  return (
    <div className="ct-card">
      <b>{t('{name}, the last seven days', { name: r.name })}</b>
      <dl>
        <div>
          <dt>{t('Minutes')}</dt>
          <dd>{r.minutes}</dd>
        </div>
        <div>
          <dt>{t('Days')}</dt>
          <dd>{r.days}</dd>
        </div>
        <div>
          <dt>{t('Lessons so far')}</dt>
          <dd>{r.lessons}</dd>
        </div>
      </dl>
      {r.best && SKILL[r.best] && <p>{t('Going well: {skill}', { skill: t(SKILL[r.best]!) })}</p>}
      {r.practise && SKILL[r.practise] && <p>{t('Needs practice: {skill}', { skill: t(SKILL[r.practise]!) })}</p>}
    </div>
  );
}

function Meet(props: { v: Visit; mine: boolean; parent: boolean; person: Person; agreed: boolean; onYes: (v: Visit) => void }) {
  const { v, mine, parent, person, agreed, onYes } = props;
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());
  const past = new Date(v.when).getTime() < now;
  return (
    <div className="ct-card">
      <b>{when(v.when)}</b>
      <p>
        {v.ok && <Icon name="check" size={16} />} {v.ok ? t('Agreed') + ', ' : ''}
        {v.mode === 'online' ? t('Online') : t('In person')}
      </p>
      {!mine && !past && !agreed && (
        <button
          className="btn sm pri"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              // only the family can put it in the child's check-ups; a therapist answers with a message
              if (parent) await api.book(v.when, person.name, person.helper, v.mode);
              onYes({ ...v, ok: true });
              if (parent) toast(t('Saved in Check-ups'));
            } catch (e) {
              toast(friendly(e));
              setBusy(false);
            }
          }}
        >
          {t('That works')}
        </button>
      )}
    </div>
  );
}

const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

function Suggest({ onClose, onSend }: { onClose: () => void; onSend: (v: Visit) => void }) {
  const [at, setAt] = useState(() => {
    const d = new Date(Date.now() + 864e5);
    while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1);
    d.setHours(10, 0, 0, 0);
    return local(d);
  });
  const [mode, setMode] = useState<Visit['mode']>('online');
  const [min] = useState(() => local(new Date()));
  return (
    <Dialog label={t('Suggest a time')} onClose={onClose}>
      <h2>{t('Suggest a time')}</h2>
      <form
        className="fx-stack"
        onSubmit={e => {
          e.preventDefault();
          onSend({ when: new Date(at).toISOString(), mode });
        }}
      >
        <label className="fx-field">
          {t('Date and time')}
          <input type="datetime-local" value={at} min={min} onChange={e => setAt(e.target.value)} data-autofocus />
        </label>
        <div className="fx-row" role="radiogroup" aria-label={t('Where')}>
          {(['online', 'person'] as const).map(m => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              className={'btn sm' + (mode === m ? ' pri' : '')}
              onClick={() => setMode(m)}
            >
              {m === 'online' ? t('Online') : t('In person')}
            </button>
          ))}
        </div>
        {mode === 'online' && (
          <p className="fx-small">
            {t(
              'For a video call, send a Google Meet, Zoom or Teams link as a message. Other links are shown as text only, to keep trick pages out.',
            )}
          </p>
        )}
        <button className="btn pri" disabled={!at || at < min}>
          {t('Send')}
        </button>
      </form>
    </Dialog>
  );
}

function Problem({ thread, onClose }: { thread: string; onClose: () => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Dialog label={t('Report a problem')} onClose={onClose}>
      <h2>{t('Report a problem')}</h2>
      <form
        className="fx-stack"
        onSubmit={async e => {
          e.preventDefault();
          setBusy(true);
          try {
            await call('feedback', { kind: 'problem', message: text.trim(), page: 'chat ' + thread });
            toast(t('Thank you. Our team will look at it.'));
            onClose();
          } catch (x) {
            toast(friendly(x));
          }
          setBusy(false);
        }}
      >
        <p className="fx-small">
          {t(
            'Tell us if someone asks for money, passwords or private photos, or writes something that worries you. You can remove a person from your Care Circle at any time, under Care team.',
          )}
        </p>
        <label className="fx-field">
          {t('What happened?')}
          <textarea rows={4} maxLength={1500} value={text} onChange={e => setText(e.target.value)} data-autofocus />
        </label>
        <button className="btn pri" disabled={busy || text.trim().length < 5}>
          {t('Send to the LahLahLearn team')}
        </button>
      </form>
    </Dialog>
  );
}

export function open(arg: string): void {
  openGrown('chat', t('Messages'), t('Write with the therapists and teachers who support your child.'), <ChatPage arg={arg} />);
}
