/* The page for the LahLahLearn team: what waits for an answer first, then the numbers, then the settings of Pip's AI. */
import '../app/frame-guard';
import './admin.css';
import type { Session } from '@supabase/supabase-js';
import { type FormEvent, type ReactNode, StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Chart } from './Chart';
import { ask, day, type Desk, num, rpc, sb, type Setting, type Stats, type Therapist } from './data';

const words = (e: unknown): string => (e instanceof Error ? e.message : String(e));

function Login() {
  const [mail, setMail] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async (e: FormEvent) => {
    e.preventDefault();
    if (!sb) return;
    setBusy(true);
    setNote('');
    if (!sent) {
      const { error } = await sb.auth.signInWithOtp({ email: mail.trim(), options: { shouldCreateUser: false } });
      // the same answer for every address, so this page does not tell who is in the team
      if (error && /rate|seconds/i.test(error.message)) setNote('Please wait a minute and try again.');
      else setSent(true);
    } else {
      const { error } = await sb.auth.verifyOtp({ email: mail.trim(), token: code.replace(/\D/g, ''), type: 'email' });
      if (error) setNote('That code is not right or has expired.');
    }
    setBusy(false);
  };
  return (
    <form className="t-login" onSubmit={go}>
      <h1>{sent ? 'Check your email' : 'Team login'}</h1>
      <p>{sent ? `If ${mail} belongs to the team, a code is on its way.` : 'We send a code to your email.'}</p>
      {sent ? (
        <input
          value={code}
          onChange={e => setCode(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={10}
          aria-label="Code"
          autoFocus
          required
        />
      ) : (
        <input value={mail} onChange={e => setMail(e.target.value)} type="email" autoComplete="email" aria-label="Email" required />
      )}
      <p className="t-err" role="alert">
        {note}
      </p>
      <button className="pri" disabled={busy}>
        {sent ? 'Log in' : 'Send the code'}
      </button>
      {sent && (
        <button type="button" onClick={() => setSent(false)}>
          Use a different email
        </button>
      )}
    </form>
  );
}

/** Loads something and shows a line while it is loading or when it fails. */
function Load<T>({ what, children }: { what: () => Promise<T>; children: (data: T, again: () => void) => ReactNode }) {
  const [data, setData] = useState<T | null>(null);
  const [note, setNote] = useState('');
  const load = useCallback(() => {
    what().then(
      d => {
        setData(d);
        setNote('');
      },
      e => setNote(words(e)),
    );
  }, [what]);
  useEffect(load, [load]);
  if (data === null) return <p className={note ? 't-err' : 't-dim'}>{note || 'Loading…'}</p>;
  return (
    <>
      {note && <p className="t-err">{note}</p>}
      {children(data, load)}
    </>
  );
}

/** A button that does one thing on the server, then lets the list load again. */
function Do({ run, then, children, pri }: { run: () => Promise<unknown>; then: () => void; children: ReactNode; pri?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  return (
    <>
      <button
        type="button"
        className={pri ? 'pri' : ''}
        disabled={busy}
        onClick={() => {
          setBusy(true);
          run()
            .then(then, e => setNote(words(e)))
            .finally(() => setBusy(false));
        }}
      >
        {children}
      </button>
      {note && <small className="t-err">{note}</small>}
    </>
  );
}

const therapists = () => rpc<Therapist[]>('therapists_waiting');
const desk = () => rpc<Desk>('team_desk');
const stats = () => ask<Stats>('admin-stats');
const settings = () => ask<{ settings: Setting[] }>('admin-settings');

function Waiting() {
  return (
    <>
      <Load what={therapists}>
        {(list, again) => (
          <section className="t-box">
            <h2>Therapists to check ({list.length})</h2>
            {list.length === 0 ? (
              <p className="t-dim">Nobody is waiting.</p>
            ) : (
              <>
                <p className="t-dim">
                  Look the number up in the register of the organisation they name, and make sure that the name is the same. Families can
                  write to everybody you say yes to.
                </p>
                <ul className="t-list">
                  {list.map(p => (
                    <li key={p.user_id}>
                      <div>
                        <b>{p.name}</b>
                        <span>{p.title}</span>
                        <span>
                          {p.reg_body}, number {p.reg_no}
                        </span>
                        <span>
                          {p.email}, since {day(p.created_at)}
                        </span>
                      </div>
                      <div className="t-do">
                        <Do pri run={() => rpc('therapist_check', { p_user: p.user_id, p_ok: true })} then={again}>
                          Yes, checked
                        </Do>
                        <Do run={() => rpc('therapist_check', { p_user: p.user_id, p_ok: false })} then={again}>
                          No
                        </Do>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
      </Load>
      <Load what={desk}>
        {(d, again) => (
          <>
            <section className="t-box">
              <h2>Reported posts ({d.posts.length})</h2>
              {d.posts.length === 0 && <p className="t-dim">Nothing was reported.</p>}
              <ul className="t-list">
                {d.posts.map(p => (
                  <li key={p.id}>
                    <div>
                      <b>{p.author_name}</b>
                      <span className="t-text">{p.body}</span>
                      <span>
                        {p.board === 'kids' ? 'Children' : 'Parents'}, {day(p.created_at)}, reported {p.reports} times
                        {p.hidden && ', hidden now'}
                      </span>
                    </div>
                    <div className="t-do">
                      <Do pri run={() => rpc('post_check', { p_id: p.id, p_keep: true })} then={again}>
                        It is fine
                      </Do>
                      <Do run={() => rpc('post_check', { p_id: p.id, p_keep: false })} then={again}>
                        Delete it
                      </Do>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="t-box">
              <h2>Messages ({d.feedback.length})</h2>
              {d.feedback.length === 0 && <p className="t-dim">No new messages.</p>}
              <ul className="t-list">
                {d.feedback.map(m => (
                  <li key={m.id}>
                    <div>
                      <b>
                        {m.name || 'Somebody'} ({m.kind})
                      </b>
                      <span className="t-text">{m.message}</span>
                      <span>
                        {day(m.created_at)}
                        {m.email && (
                          <>
                            , <a href={`mailto:${encodeURIComponent(m.email)}`}>{m.email}</a>
                          </>
                        )}
                      </span>
                    </div>
                    <div className="t-do">
                      <Do run={() => rpc('feedback_done', { p_id: m.id })} then={again}>
                        Done
                      </Do>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="t-box">
              <h2>Stopped by the limits this week</h2>
              {d.stopped.length === 0 ? (
                <p className="t-dim">Nothing. A sudden long list here can mean that somebody is trying something.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>What</th>
                      <th className="n">Times</th>
                      <th>Last</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.stopped.map(x => (
                      <tr key={x.kind + x.what}>
                        <td>{[x.kind, x.what].filter(Boolean).join(': ').replaceAll('_', ' ')}</td>
                        <td className="n">{num(x.n)}</td>
                        <td>{new Date(x.last).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}
      </Load>
    </>
  );
}

const TILES = [
  ['families', 'Families'],
  ['children', 'Children'],
  ['active_today', 'Active today'],
  ['active_7d', 'Active this week'],
  ['minutes_7d', 'Minutes this week'],
  ['teachers', 'Teachers'],
  ['therapists', 'Therapists'],
  ['invites_pending', 'Invites waiting'],
];
function Numbers() {
  const [q, setQ] = useState('');
  return (
    <Load what={stats}>
      {d => {
        const s = q.trim().toLowerCase(),
          list = d.families.filter(f => !s || `${f.name ?? ''} ${f.email}`.toLowerCase().includes(s));
        return (
          <>
            <dl className="t-kpi">
              {TILES.map(([k, name]) => (
                <div key={k}>
                  <dt>{name}</dt>
                  <dd>{num(d.totals[k!])}</dd>
                </div>
              ))}
            </dl>
            <Chart days={d.daily} />
            <section className="t-box">
              <div className="t-row">
                <h2>Families ({list.length})</h2>
                <input
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  type="search"
                  placeholder="Name or email"
                  aria-label="Find a family"
                />
              </div>
              <div className="t-wide">
                <table>
                  <thead>
                    <tr>
                      <th>Family</th>
                      <th>Email</th>
                      <th className="n">Children</th>
                      <th>Plan</th>
                      <th className="n">Minutes this week</th>
                      <th>Last active</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map(f => (
                      <tr key={f.id}>
                        <td>{f.name || 'No name'}</td>
                        <td>{f.email}</td>
                        <td className="n">{f.children}</td>
                        <td>{f.plan}</td>
                        <td className="n">{num(f.minutes_7d)}</td>
                        <td>{f.last_active ? day(f.last_active) : 'Not yet'}</td>
                        <td>{day(f.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <p className="t-dim">
              Weekly reports are on in {num(d.totals.weekly_reports_on)} families. Emails in the last 7 days:{' '}
              {Object.entries(d.emails_7d)
                .map(([k, n]) => `${k.replaceAll('_', ' ').replace(':', ' ')} ${n}`)
                .join(', ') || 'none'}
              .
            </p>
          </>
        );
      }}
    </Load>
  );
}

function OneSetting({ s, saved }: { s: Setting; saved: (all: Setting[]) => void }) {
  const [v, setV] = useState(s.secret ? '' : s.preview);
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);
  const send = (value: string) => {
    setNote('Saving…');
    ask<{ settings: Setting[] }>('admin-settings', { name: s.name, value }).then(
      d => {
        setNote(value ? 'Saved.' : 'Removed.');
        setSure(false);
        if (s.secret) setV('');
        saved(d.settings);
      },
      e => setNote(words(e)),
    );
  };
  return (
    <form
      className="t-set"
      onSubmit={e => {
        e.preventDefault();
        if (v.trim()) send(v.trim());
      }}
    >
      <label htmlFor={s.name}>
        <b>{s.label}</b>
        <span className="t-dim">
          {s.hint} {s.set ? `Now ${s.preview} (${s.source}).` : 'Not set.'}
        </span>
      </label>
      <div>
        <input
          id={s.name}
          type={s.secret ? 'password' : 'text'}
          autoComplete="off"
          spellCheck={false}
          value={v}
          placeholder={s.secret && s.set ? 'Paste a new key to replace it' : ''}
          onChange={e => setV(e.target.value)}
        />
        <button className="pri">Save</button>
        {s.set && s.source === 'admin page' && (
          <button type="button" onClick={() => (sure ? send('') : setSure(true))}>
            {sure ? 'Tap again to remove' : 'Remove'}
          </button>
        )}
      </div>
      <small role="status">{note}</small>
    </form>
  );
}
function Ai() {
  const [now, setNow] = useState<Setting[] | null>(null);
  return (
    <section className="t-box">
      <h2>Pip&rsquo;s AI</h2>
      <p className="t-dim">
        The key is stored encrypted in Supabase and never shown again, only its last four characters. A secret of the same name in the
        Supabase dashboard wins over the one here.
      </p>
      <Load what={settings}>{d => (now ?? d.settings).map(s => <OneSetting key={s.name} s={s} saved={setNow} />)}</Load>
    </section>
  );
}

const TABS = [
  ['desk', 'To do', Waiting],
  ['numbers', 'Numbers', Numbers],
  ['ai', 'Pip’s AI', Ai],
] as const;
function Team() {
  const [who, setWho] = useState<Session | null | undefined>(undefined);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('desk');
  useEffect(() => {
    if (!sb) return;
    void sb.auth.getSession().then(({ data }) => setWho(data.session));
    const { data } = sb.auth.onAuthStateChange((_, s) => setWho(s));
    return () => data.subscription.unsubscribe();
  }, []);
  const Page = TABS.find(x => x[0] === tab)![2];
  return (
    <>
      <header>
        <img src="assets/img/logo.webp" alt="LahLahLearn" width="125" height="60" />
        {who && (
          <>
            <nav aria-label="Pages">
              {TABS.map(([id, name]) => (
                <button key={id} type="button" aria-current={id === tab ? 'page' : undefined} onClick={() => setTab(id)}>
                  {name}
                </button>
              ))}
            </nav>
            <span className="t-dim">{who.user.email}</span>
            <button
              type="button"
              onClick={() => {
                setTab('desk');
                void sb?.auth.signOut({ scope: 'local' });
              }}
            >
              Log out
            </button>
          </>
        )}
      </header>
      <main>
        {!sb ? (
          <p className="t-err">The address of the database is missing in assets/config.js.</p>
        ) : who === undefined ? (
          <p className="t-dim">Loading…</p>
        ) : who ? (
          <Page />
        ) : (
          <Login />
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById('team')!).render(
  <StrictMode>
    <Team />
  </StrictMode>,
);
