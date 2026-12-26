/* The door to the grown-ups' pages, as families know it: a card with a lock, a pad for the PIN, one short form to set it up,
   and a way back in with the recovery code or a code by email. */
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { chime, firstName, go } from '../kit/app';
import { t } from '../kit/i18n';
import { Icon, useBusy } from '../kit/ui';
import { fits, lock, recovery, right, salt, waiting, wrong } from './pin';
import './gate.css';
import './strings';

export type Role = 'parent' | 'teacher' | 'therapist';
export interface Account {
  id: string;
  name: string;
  role: Role;
  email?: string;
  salt: string;
  h: string;
  rs?: string;
  rh?: string;
}
const ROLE: Record<Role, { name: string; icon: string }> = {
  parent: { name: 'Parent or carer', icon: 'user' },
  teacher: { name: 'Teacher', icon: 'book' },
  therapist: { name: 'Therapist', icon: 'care' },
};

/** The page around the card: the way back to the child, and the lock on top. */
function Card(props: { title: string; line?: string; wide?: boolean; onBack?: () => void; children: ReactNode }) {
  const { title, line, wide, onBack, children } = props;
  useBusy();
  return (
    <div className="wrap stack gt">
      <div className="row">
        <button type="button" className="btn sm ghost" onClick={onBack ?? (() => go('dashboard'))}>
          <Icon name="arrow" size={15} className="flip" />{' '}
          {onBack ? t('Back') : t("Back to {name}'s page", { name: firstName() || t('the child') })}
        </button>
      </div>
      <div className={'gr-sec' + (wide ? ' wide' : '')}>
        <div className="cg-lock" aria-hidden="true">
          <Icon name="lock" size={34} />
        </div>
        <h3>{title}</h3>
        {line && <p className="muted">{line}</p>}
        {children}
      </div>
    </div>
  );
}

function Who({
  list,
  on,
  onPick,
}: {
  list: { id: string; icon: string; name: string; small?: string }[];
  on: string;
  onPick: (id: string) => void;
}) {
  return (
    <div className="cg-who" role="radiogroup" aria-label={t('Who are you?')}>
      {list.map(x => (
        <button
          type="button"
          key={x.id}
          role="radio"
          aria-checked={x.id === on}
          className={'cg-a' + (x.id === on ? ' on' : '')}
          onClick={() => onPick(x.id)}
        >
          <Icon name={x.icon} size={20} />
          <b>{x.name}</b>
          {x.small && <small>{x.small}</small>}
        </button>
      ))}
    </div>
  );
}

function Pad({ pin, onPin, off, children }: { pin: string; onPin: (pin: string) => void; off?: boolean; children?: ReactNode }) {
  const now = useRef({ pin, onPin, off });
  useEffect(() => {
    now.current = { pin, onPin, off };
  });
  const press = (k: string) => {
    const x = now.current;
    if (x.off) return;
    if (k === '<') x.onPin(x.pin.slice(0, -1));
    else if (x.pin.length < 4) x.onPin(x.pin + k);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as Element).closest?.('input')) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('<');
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  return (
    <>
      <div className="cg-dots" role="img" aria-label={t('{n} of 4 numbers', { n: pin.length })}>
        {[0, 1, 2, 3].map(i => (
          <i key={i} className={i < pin.length ? 'on' : ''} />
        ))}
      </div>
      <div className="cg-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'].map((k, i) =>
          k ? (
            <button type="button" className="cg-k" key={i} onClick={() => press(k)} disabled={off} aria-label={k === '<' ? t('Delete') : k}>
              {k === '<' ? '⌫' : k}
            </button>
          ) : (
            <i key={i} />
          ),
        )}
      </div>
      {children}
    </>
  );
}

/** Seconds until the next try, counted down. */
function useWait(): [number, () => void] {
  const [left, setLeft] = useState(waiting);
  useEffect(() => {
    if (!left) return;
    const id = window.setTimeout(() => setLeft(waiting()), 1000);
    return () => window.clearTimeout(id);
  }, [left]);
  return [left, () => setLeft(waiting())];
}
const clock = (s: number): string => (s < 120 ? t('{n} seconds', { n: s }) : t('{n} minutes', { n: Math.ceil(s / 60) }));
const Note = ({ left = 0, children }: { left?: number; children?: ReactNode }) => (
  <p className="gr-tip gt-note" role="status">
    {left > 0 ? t('Too many tries. Please wait {x}.', { x: clock(left) }) : children}
  </p>
);

/** Four numbers in a row or four times the same one are the first ones a child tries. */
const easy = (p: string): boolean => /^(\d)\1{3}$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p);
/** What is wrong with the two PINs, or nothing. */
function pinTrouble(one: string, two: string): string {
  if (!/^\d{4}$/.test(one)) return t('The PIN needs 4 numbers.');
  if (easy(one)) return t('That one is easy to guess. Please choose another.');
  return one === two ? '' : t('The PINs do not match.');
}
function PinFields({ one, two, onOne, onTwo }: { one: string; two: string; onOne: (p: string) => void; onTwo: (p: string) => void }) {
  const field = (name: string, value: string, set: (p: string) => void) => (
    <label className="stack">
      <b className="small">{name}</b>
      <input
        className="in"
        type="password"
        inputMode="numeric"
        maxLength={4}
        autoComplete="new-password"
        value={value}
        onChange={e => set(e.target.value.replace(/\D/g, ''))}
      />
    </label>
  );
  return (
    <div className="gt-two">
      {field(t('4-digit PIN'), one, onOne)}
      {field(t('Repeat PIN'), two, onTwo)}
    </div>
  );
}

/** A code by email: the way back in for somebody who lost the PIN and the recovery code. */
export interface Mail {
  to: string;
  send: () => Promise<boolean>;
  check: (code: string) => Promise<boolean>;
}
export interface Enter {
  accounts: Account[];
  mail?: Mail;
  onOpen: (a: Account) => void;
  /** the hash was made stronger, or there is a new PIN */
  onChange: (a: Account) => void;
}
export function EnterPin({ accounts, mail, onOpen, onChange }: Enter) {
  const [who, setWho] = useState(accounts[0]!.id),
    [pin, setPin] = useState(''),
    [note, setNote] = useState(''),
    [busy, setBusy] = useState(false),
    [lost, setLost] = useState(false),
    [left, look] = useWait();
  const a = accounts.find(x => x.id === who) ?? accounts[0]!;
  const enter = async (p: string) => {
    setPin(p);
    setNote('');
    if (p.length < 4) return;
    setBusy(true);
    const { ok, old } = await fits(p, a.salt, a.h);
    setBusy(false);
    if (!ok) {
      setPin('');
      if (wrong()) look();
      else setNote(t('That PIN is not right. Try again.'));
      return;
    }
    right();
    if (old) {
      const s = salt();
      onChange({ ...a, salt: s, h: await lock(p, s) });
    }
    chime(2);
    onOpen(a);
  };
  if (lost)
    return <Lost a={a} mail={a === accounts[0] ? mail : undefined} onBack={() => setLost(false)} onOpen={onOpen} onChange={onChange} />;
  return (
    <Card title={t('Who is looking?')} line={t('The Care Circle is for parents, teachers and therapists. Enter your PIN.')}>
      <Who
        list={accounts.map(x => ({ id: x.id, icon: ROLE[x.role].icon, name: x.name, small: t(ROLE[x.role].name) }))}
        on={a.id}
        onPick={id => {
          setWho(id);
          setPin('');
          setNote('');
        }}
      />
      <Pad pin={pin} onPin={p => void enter(p)} off={busy || left > 0}>
        <Note left={left}>{note}</Note>
      </Pad>
      <button type="button" className="btn ghost sm" onClick={() => setLost(true)}>
        {t('I forgot my PIN')}
      </button>
    </Card>
  );
}

function Lost({ a, mail, onBack, onOpen, onChange }: { a: Account; onBack: () => void } & Pick<Enter, 'mail' | 'onOpen' | 'onChange'>) {
  const [code, setCode] = useState(''),
    [one, setOne] = useState(''),
    [two, setTwo] = useState(''),
    [known, setKnown] = useState(false),
    [mailed, setMailed] = useState(false),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState(''),
    [left, look] = useWait();
  const check = async () => {
    const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const ok = mailed ? await mail!.check(c) : !!a.rs && !!a.rh && (await fits(c, a.rs, a.rh)).ok;
    if (ok) {
      setKnown(true);
      return setNote('');
    }
    if (wrong()) look();
    else setNote(mailed ? t('That code is not right or too old.') : t('That recovery code is not right.'));
  };
  const change = async () => {
    const bad = pinTrouble(one, two);
    if (bad) return setNote(bad);
    const s = salt(),
      b = { ...a, salt: s, h: await lock(one, s) };
    right();
    onChange(b);
    onOpen(b);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (left || busy) return;
    setBusy(true);
    await (known ? change() : check());
    setBusy(false);
  };
  return (
    <Card
      title={known ? t('Choose a new PIN') : t('I forgot my PIN')}
      line={
        known
          ? t('Four numbers that your child does not know.')
          : mailed
            ? t('We sent a code to {x}. Type it here.', { x: mail!.to })
            : t('Type the recovery code you wrote down when you set your PIN.')
      }
      onBack={onBack}
    >
      <form className="stack" onSubmit={e => void submit(e)}>
        {known ? (
          <PinFields one={one} two={two} onOne={setOne} onTwo={setTwo} />
        ) : (
          <label className="stack">
            <b className="small">{mailed ? t('Code from the email') : t('Recovery code')}</b>
            <input
              className="in"
              value={code}
              onChange={e => setCode(e.target.value)}
              maxLength={12}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </label>
        )}
        <Note left={left}>{note}</Note>
        <button className="btn pri" disabled={(!known && !code.trim()) || left > 0 || busy}>
          {known ? t('Set new PIN') : t('Next')}
        </button>
        {!known &&
          !mailed &&
          (mail ? (
            <button
              type="button"
              className="btn ghost"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const ok = await mail.send();
                setBusy(false);
                setCode('');
                if (ok) setMailed(true);
                setNote(ok ? '' : t('Please wait a minute before asking for a code.'));
              }}
            >
              <Icon name="mail" size={18} /> {t('Send a code to my email')}
            </button>
          ) : (
            <p className="muted small">
              {t('Without the code there is no way back in. You can delete the data of this website in your browser and start again.')}
            </p>
          ))}
      </form>
    </Card>
  );
}

export interface SetUp {
  /** signed in with an email: the person is known, only the name for the family is asked */
  cloud: boolean;
  name: string;
  onDone: (a: Omit<Account, 'id'>) => void;
  onOpen: () => void;
  onSkip?: () => void;
}
export function SetPin({ cloud, name: known, onDone, onOpen, onSkip }: SetUp) {
  const [name, setName] = useState(known),
    [role, setRole] = useState<Role>('parent'),
    [email, setEmail] = useState(''),
    [one, setOne] = useState(''),
    [two, setTwo] = useState(''),
    [note, setNote] = useState(''),
    [busy, setBusy] = useState(false),
    [code, setCode] = useState(''),
    [copied, setCopied] = useState(false);
  if (code)
    return (
      <div className="wrap gt">
        <div className="gr-sec">
          <div className="cg-lock" aria-hidden="true">
            ✅
          </div>
          <h3>{t('Your portal is ready')}</h3>
          <p>{t('Write down this recovery code. You will need it if you forget your PIN. It is shown only once.')}</p>
          <output className="cg-code">{code}</output>
          <div className="row">
            <button type="button" className="btn pri lg" onClick={onOpen}>
              {t('I saved it')} <Icon name="arrow" size={18} />
            </button>
            <button
              type="button"
              className="btn"
              onClick={() =>
                void navigator.clipboard
                  ?.writeText(code)
                  .then(() => setCopied(true))
                  .catch(() => undefined)
              }
            >
              <Icon name={copied ? 'check' : 'copy'} size={18} /> {copied ? t('Copied') : t('Copy')}
            </button>
          </div>
        </div>
      </div>
    );
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const n = name.trim(),
      m = email.trim();
    if (!n) return setNote(t('Please add your name.'));
    if (m && !/^\S+@\S+\.\S{2,}$/.test(m)) return setNote(t('Please check the email address, or leave it empty.'));
    const bad = pinTrouble(one, two);
    if (bad) return setNote(bad);
    setBusy(true);
    const c = recovery(),
      s = salt(),
      rs = salt();
    onDone({ name: n, role, ...(m && { email: m }), salt: s, h: await lock(one, s), rs, rh: await lock(c, rs) });
    right();
    setCode(c);
  };
  return (
    <Card
      wide
      title={cloud ? t('Set a PIN for this device') : t('Create your parent portal')}
      line={
        cloud
          ? t('You are signed in. A PIN keeps the Care Circle closed when your child uses this device.')
          : t('A PIN keeps these pages closed when your child uses this device.')
      }
    >
      <form className="stack" onSubmit={e => void submit(e)} noValidate>
        <label className="stack">
          <b className="small">{t('Your name')}</b>
          <input className="in" value={name} onChange={e => setName(e.target.value)} maxLength={40} autoComplete="name" />
        </label>
        {!cloud && (
          <>
            <Who
              list={(Object.keys(ROLE) as Role[]).map(r => ({ id: r, icon: ROLE[r].icon, name: t(ROLE[r].name) }))}
              on={role}
              onPick={r => setRole(r as Role)}
            />
            <label className="stack">
              <b className="small">{t('Email (for weekly reports)')}</b>
              <input
                className="in"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="name@example.com"
              />
            </label>
          </>
        )}
        <PinFields one={one} two={two} onOne={setOne} onTwo={setTwo} />
        <Note>{note}</Note>
        <button className="btn pri lg" disabled={busy}>
          {t('Create account')} <Icon name="arrow" size={18} />
        </button>
        {onSkip && (
          <button type="button" className="btn ghost" onClick={onSkip}>
            {t('Skip for now')}
          </button>
        )}
      </form>
    </Card>
  );
}
