/* The door to the grown-ups' pages: a PIN pad that fits every screen, three short steps to set it up, and a way back in with
   the recovery code. */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { chime, firstName, go } from '../kit/app';
import { t } from '../kit/i18n';
import { Full, Icon } from '../kit/ui';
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
      <div className="gt-dots" role="img" aria-label={t('{n} of 4 numbers', { n: pin.length })}>
        {[0, 1, 2, 3].map(i => (
          <i key={i} className={i < pin.length ? 'on' : ''} />
        ))}
      </div>
      {children}
      <div className="gt-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'].map((k, i) =>
          k ? (
            <button key={i} onClick={() => press(k)} disabled={off} aria-label={k === '<' ? t('Delete') : k}>
              {k === '<' ? <Icon name="undo" size={26} /> : k}
            </button>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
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
  const [who, setWho] = useState(0),
    [pin, setPin] = useState(''),
    [note, setNote] = useState(''),
    [busy, setBusy] = useState(false),
    [lost, setLost] = useState(false),
    [left, look] = useWait();
  const a = accounts[who]!;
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
  if (lost) return <Lost a={a} mail={who ? undefined : mail} onBack={() => setLost(false)} onOpen={onOpen} onChange={onChange} />;
  return (
    <Full className="gt" label={t('For grown-ups')}>
      <Top />
      <section>
        <h1>{t('For grown-ups')}</h1>
        <p>{t('Please enter your PIN.')}</p>
        {accounts.length > 1 && (
          <div className="gt-who" role="radiogroup" aria-label={t('Who are you?')}>
            {accounts.map((x, i) => (
              <button
                key={x.id}
                role="radio"
                aria-checked={i === who}
                onClick={() => {
                  setWho(i);
                  setPin('');
                  setNote('');
                }}
              >
                <Icon name={ROLE[x.role].icon} size={20} />
                <b>{x.name}</b>
              </button>
            ))}
          </div>
        )}
        <Pad pin={pin} onPin={p => void enter(p)} off={busy || left > 0}>
          <p className="gt-note" role="status">
            {left > 0 ? t('Too many tries. Please wait {x}.', { x: clock(left) }) : note}
          </p>
        </Pad>
        <button className="btn ghost sm" onClick={() => setLost(true)}>
          {t('I forgot my PIN')}
        </button>
      </section>
    </Full>
  );
}
const Top = () => (
  <header>
    <button
      className="fx-round"
      onClick={() => go('dashboard')}
      aria-label={t("Back to {name}'s page", { name: firstName() || t('the child') })}
    >
      <Icon name="arrow" size={22} className="flip" />
    </button>
  </header>
);

function Lost({ a, mail, onBack, onOpen, onChange }: { a: Account; onBack: () => void } & Pick<Enter, 'mail' | 'onOpen' | 'onChange'>) {
  const [code, setCode] = useState(''),
    [known, setKnown] = useState(false),
    [mailed, setMailed] = useState(false),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState(''),
    [left, look] = useWait();
  if (known)
    return (
      <NewPin
        title={t('Choose a new PIN')}
        onDone={async p => {
          const s = salt(),
            b = { ...a, salt: s, h: await lock(p, s) };
          right();
          onChange(b);
          onOpen(b);
        }}
      />
    );
  return (
    <Full className="gt" label={t('I forgot my PIN')}>
      <header>
        <button className="fx-round" onClick={onBack} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
      </header>
      <form
        onSubmit={async e => {
          e.preventDefault();
          if (left || busy) return;
          const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
          setBusy(true);
          const ok = mailed ? await mail!.check(c) : !!a.rs && !!a.rh && (await fits(c, a.rs, a.rh)).ok;
          setBusy(false);
          if (ok) return setKnown(true);
          if (wrong()) look();
          else setNote(mailed ? t('That code is not right or too old.') : t('That recovery code is not right.'));
        }}
      >
        <h1>{t('I forgot my PIN')}</h1>
        <p>
          {mailed
            ? t('We sent a code to {x}. Type it here.', { x: mail!.to })
            : t('Type the recovery code you wrote down when you set your PIN.')}
        </p>
        <label>
          <b>{mailed ? t('Code from the email') : t('Recovery code')}</b>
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
        <p className="gt-note" role="status">
          {left > 0 ? t('Too many tries. Please wait {x}.', { x: clock(left) }) : note}
        </p>
        <button className="btn pri lg" disabled={!code.trim() || left > 0 || busy}>
          {t('Next')}
        </button>
        {mail ? (
          !mailed && (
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
          )
        ) : (
          <p className="gt-small">
            {t('Without the code there is no way back in. You can delete the data of this website in your browser and start again.')}
          </p>
        )}
      </form>
    </Full>
  );
}

/** Choose four numbers, then the same ones again. */
function NewPin({
  title,
  line,
  onDone,
  onBack,
}: {
  title: string;
  line?: string;
  onDone: (pin: string) => void | Promise<void>;
  onBack?: () => void;
}) {
  const [one, setOne] = useState(''),
    [pin, setPin] = useState(''),
    [note, setNote] = useState(''),
    [busy, setBusy] = useState(false);
  const type = (p: string) => {
    setPin(p);
    setNote('');
    if (p.length < 4) return;
    if (!one) {
      if (/^(\d)\1{3}$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p)) {
        setPin('');
        return setNote(t('That one is easy to guess. Please choose another.'));
      }
      setOne(p);
      setPin('');
      return;
    }
    if (p !== one) {
      setOne('');
      setPin('');
      return setNote(t('The two were different. Please start again.'));
    }
    setBusy(true);
    void onDone(p);
  };
  return (
    <Full className="gt" label={title}>
      {onBack ? (
        <header>
          <button className="fx-round" onClick={onBack} aria-label={t('Back')}>
            <Icon name="arrow" size={22} className="flip" />
          </button>
        </header>
      ) : (
        <Top />
      )}
      <section>
        <h1>{one ? t('The same PIN again') : title}</h1>
        <p>{one ? t('So we know there is no mistake.') : (line ?? t('Four numbers that your child does not know.'))}</p>
        <Pad pin={pin} onPin={type} off={busy}>
          <p className="gt-note" role="status">
            {note}
          </p>
        </Pad>
      </section>
    </Full>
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
  const [step, setStep] = useState<'who' | 'pin' | 'code'>('who'),
    [name, setName] = useState(known),
    [role, setRole] = useState<Role>('parent'),
    [code, setCode] = useState(''),
    [copied, setCopied] = useState(false);
  if (step === 'pin')
    return (
      <NewPin
        title={t('Choose a PIN')}
        onBack={() => setStep('who')}
        onDone={async p => {
          const c = recovery(),
            s = salt(),
            rs = salt();
          onDone({ name: name.trim(), role, salt: s, h: await lock(p, s), rs, rh: await lock(c, rs) });
          right();
          setCode(c);
          setStep('code');
        }}
      />
    );
  if (step === 'code')
    return (
      <Full className="gt" label={t('Your recovery code')}>
        <section>
          <h1>{t('Your recovery code')}</h1>
          <p>{t('Write it down. You need it when you forget your PIN. It is shown only once.')}</p>
          <output className="gt-code">{code}</output>
          <div className="gt-row">
            <button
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
            <button className="btn pri" onClick={onOpen}>
              {t('I wrote it down')}
            </button>
          </div>
        </section>
      </Full>
    );
  return (
    <Full className="gt" label={t('For grown-ups')}>
      <Top />
      <form
        onSubmit={e => {
          e.preventDefault();
          if (name.trim()) setStep('pin');
        }}
      >
        <h1>{t('For grown-ups')}</h1>
        <p>{t('A PIN keeps these pages closed when your child uses this device.')}</p>
        <label>
          <b>{t('Your name')}</b>
          <input className="in" value={name} onChange={e => setName(e.target.value)} maxLength={40} autoComplete="name" />
        </label>
        {!cloud && (
          <div className="gt-who" role="radiogroup" aria-label={t('Who are you?')}>
            {(Object.keys(ROLE) as Role[]).map(r => (
              <button type="button" key={r} role="radio" aria-checked={role === r} onClick={() => setRole(r)}>
                <Icon name={ROLE[r].icon} size={20} />
                <b>{t(ROLE[r].name)}</b>
              </button>
            ))}
          </div>
        )}
        <button className="btn pri lg" disabled={!name.trim()}>
          {t('Next')}
        </button>
        {onSkip && (
          <button type="button" className="btn ghost sm" onClick={onSkip}>
            {t('Skip for now')}
          </button>
        )}
      </form>
    </Full>
  );
}
