/* The page for the LahLahLearn team: the numbers, then what waits for an answer, then the settings of Pip's AI. */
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
    <form className="login" onSubmit={go}>
      <h1>{sent ? 'Check your email' : 'Sign in'}</h1>
      <p className="muted">
        {sent ? `If ${mail} belongs to the team, a code is on its way.` : 'For the LahLahLearn team. We email you a sign-in code.'}
      </p>
      {sent ? (
        <input
          key="code"
          value={code}
          onChange={e => setCode(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={10}
          placeholder="12345678"
          aria-label="Code"
          autoFocus
          required
        />
      ) : (
        <input
          key="mail"
          value={mail}
          onChange={e => setMail(e.target.value)}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-label="Email"
          required
        />
      )}
      <p className="err" role="alert">
        {note}
      </p>
      <button className="pri" disabled={busy}>
        {sent ? 'Continue' : 'Email me a code'}
      </button>
      {sent && (
        <button type="button" onClick={() => setSent(false)}>
          Use a different email
        </button>
      )}
    </form>
  );
}

/** Loads something and shows a line while it is loading or when it fails. no: the heading when the whole page is refused. */
function Load<T>({ what, no, children }: { what: () => Promise<T>; no?: string; children: (data: T, again: () => void) => ReactNode }) {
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
  if (data === null)
    return note && no ? (
      <div className="card login">
        <h1>{no}</h1>
        <p className="muted">{note}</p>
      </div>
    ) : (
      <p className={note ? 'err' : 'muted'}>{note || 'Loading…'}</p>
    );
  return (
    <>
      {note && <p className="err">{note}</p>}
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
      {note && <small className="err">{note}</small>}
    </>
  );
}

const therapists = () => rpc<Therapist[]>('therapists_waiting');
const desk = () => rpc<Desk>('team_desk');
const stats = () => ask<Stats>('admin-stats');
const settings = () => ask<{ settings: Setting[] }>('admin-settings');

/** What waits for somebody of the team: therapists to check, reported posts, messages, and what the limits stopped. */
function Waiting() {
  return (
    <>
      <h2 id="todo">Therapists to check</h2>
      <Load what={therapists}>
        {(list, again) => (
          <div className="card">
            <p className="muted small">
              {list.length
                ? 'Look the number up in the register of the organisation they name, and make sure that the name is the same. Families can write to everybody you say yes to.'
                : 'Nobody is waiting.'}
            </p>
            {list.map(p => (
              <div className="todo" key={p.user_id}>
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
                <div className="do">
                  <Do pri run={() => rpc('therapist_check', { p_user: p.user_id, p_ok: true })} then={again}>
                    Yes, checked
                  </Do>
                  <Do run={() => rpc('therapist_check', { p_user: p.user_id, p_ok: false })} then={again}>
                    No
                  </Do>
                </div>
              </div>
            ))}
          </div>
        )}
      </Load>
      <Load what={desk}>
        {(d, again) => (
          <>
            <h2>Reported posts</h2>
            <div className="card">
              {d.posts.length === 0 && <p className="muted small">Nothing was reported.</p>}
              {d.posts.map(p => (
                <div className="todo" key={p.id}>
                  <div>
                    <b>{p.author_name}</b>
                    <p>{p.body}</p>
                    <span>
                      {p.board === 'kids' ? 'Children' : 'Parents'}, {day(p.created_at)}, reported {p.reports} times
                      {p.hidden && ', hidden now'}
                    </span>
                  </div>
                  <div className="do">
                    <Do pri run={() => rpc('post_check', { p_id: p.id, p_keep: true })} then={again}>
                      It is fine
                    </Do>
                    <Do run={() => rpc('post_check', { p_id: p.id, p_keep: false })} then={again}>
                      Delete it
                    </Do>
                  </div>
                </div>
              ))}
            </div>
            <h2>Messages</h2>
            <div className="card">
              {d.feedback.length === 0 && <p className="muted small">No new messages.</p>}
              {d.feedback.map(m => (
                <div className="todo" key={m.id}>
                  <div>
                    <b>
                      {m.name || 'Somebody'} ({m.kind})
                    </b>
                    <p>{m.message}</p>
                    <span>
                      {day(m.created_at)}
                      {m.email && (
                        <>
                          , <a href={`mailto:${encodeURIComponent(m.email)}`}>{m.email}</a>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="do">
                    <Do run={() => rpc('feedback_done', { p_id: m.id })} then={again}>
                      Done
                    </Do>
                  </div>
                </div>
              ))}
            </div>
            <h2>Stopped by the limits this week</h2>
            <div className="card tw">
              {d.stopped.length === 0 ? (
                <p className="muted small">Nothing. A sudden long list here can mean that somebody is trying something.</p>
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
            </div>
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
const PLANS = [
  ['free', 'Free'],
  ['trial', 'On trial'],
  ['essentials', 'Essentials'],
  ['family', 'Family'],
  ['school', 'School'],
];
function Numbers({ d }: { d: Stats }) {
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase(),
    list = d.families.filter(f => !s || `${f.name ?? ''} ${f.email}`.toLowerCase().includes(s));
  return (
    <>
      <dl className="kpis">
        {TILES.map(([k, name]) => (
          <div className="kpi" key={k}>
            <dt>{name}</dt>
            <dd>{num(d.totals[k!])}</dd>
          </div>
        ))}
      </dl>
      <h2>Last 30 days</h2>
      <Chart days={d.daily} />
      <h2>Plans</h2>
      <div className="plans">
        {PLANS.filter(([k]) => k !== 'essentials' || d.plans[k]).map(([k, name]) => (
          <div className="card" key={k}>
            <span className="muted small">{name}</span>
            <b>{num(d.plans[k!])}</b>
          </div>
        ))}
      </div>
      <h2>Families</h2>
      <div className="tools">
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          type="search"
          placeholder="Search name or email"
          aria-label="Search families"
        />
        <span className="muted small">{list.length} shown</span>
      </div>
      <div className="card tw list">
        <table>
          <thead>
            <tr>
              <th>Family</th>
              <th>Email</th>
              <th className="n">Children</th>
              <th>Plan</th>
              <th className="n">Min. this week</th>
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
                <td>
                  <span className={'tag ' + (f.plan === 'family' ? 'family' : '')}>{f.plan}</span>
                </td>
                <td className="n">{num(f.minutes_7d)}</td>
                <td>{f.last_active ? day(f.last_active) : 'Not yet'}</td>
                <td>{day(f.created_at)}</td>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <td colSpan={7} className="muted">
                  No families here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="muted small foot">
        Weekly reports on: {num(d.totals.weekly_reports_on)} · Emails in the last 7 days:{' '}
        {Object.entries(d.emails_7d)
          .map(([k, n]) => `${k.replaceAll('_', ' ').replace(':', ' ')} ${n}`)
          .join(', ') || 'none'}{' '}
        · Updated {new Date(d.generated_at).toLocaleString('en-GB')}
      </p>
    </>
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
      className="ai-r"
      onSubmit={e => {
        e.preventDefault();
        if (v.trim()) send(v.trim());
      }}
    >
      <label htmlFor={s.name}>
        <b>{s.label}</b>
        <span className="muted small">
          {s.hint}
          {s.set ? (
            <>
              {' · Now: '}
              <code>{s.preview}</code> ({s.source})
            </>
          ) : (
            ' · Not set'
          )}
        </span>
      </label>
      <div className="ai-in">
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
            {sure ? 'Press again to remove' : 'Remove'}
          </button>
        )}
      </div>
      <p className="err" role="status">
        {note}
      </p>
    </form>
  );
}
function Ai() {
  const [now, setNow] = useState<Setting[] | null>(null);
  return (
    <>
      <h2>Pip AI settings</h2>
      <div className="card">
        <p className="muted small">
          Paste the API key for Pip&rsquo;s AI here. It is stored encrypted in Supabase Vault and is never shown again, only its last 4
          characters. A function secret with the same name in the Supabase dashboard takes priority.
        </p>
        <Load what={settings}>{d => (now ?? d.settings).map(s => <OneSetting key={s.name} s={s} saved={setNow} />)}</Load>
      </div>
    </>
  );
}

function Team() {
  const [who, setWho] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    if (!sb) return;
    void sb.auth.getSession().then(({ data }) => setWho(data.session));
    const { data } = sb.auth.onAuthStateChange((_, s) => setWho(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <>
      <header>
        <div className="brand">
          <img src="assets/img/logo.webp" alt="" />
          <div>
            LahLahLearn<small>Admin</small>
          </div>
        </div>
        {who && (
          <div className="who">
            <span className="muted small">{who.user.email}</span>
            <button type="button" onClick={() => void sb?.auth.signOut({ scope: 'local' })}>
              Sign out
            </button>
          </div>
        )}
      </header>
      <main>
        {!sb ? (
          <p className="err">The address of the database is missing in assets/config.js.</p>
        ) : who === undefined ? (
          <p className="muted">Loading…</p>
        ) : who ? (
          <Load what={stats} no="No access" key={who.user.id}>
            {d => (
              <>
                <Numbers d={d} />
                <Waiting />
                <Ai />
              </>
            )}
          </Load>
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
