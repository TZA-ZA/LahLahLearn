import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { go, REDUCED, signedIn } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn, mountPage } from '../kit/mount';
import { Back, Icon, Tabs } from '../kit/ui';
import {
  clipOf,
  friendOf,
  type Group,
  groupOf,
  hasSign,
  learned,
  pictureOf,
  setSignLang,
  sign,
  SIGN_LANGS,
  signIds,
  signLang,
  type SignLang,
} from './library';
import { useHere } from '../offline/here';
import { NotHere } from '../offline/NotHere';
import { Quiz } from './Quiz';
import { SignLearn } from './SignLearn';
import './signs.css';
import './strings';

const TABS: { id: Group; name: string }[] = [
  { id: 'words', name: 'Words' },
  { id: 'feel', name: 'Feelings' },
  { id: 'letters', name: 'Letters' },
  { id: 'numbers', name: 'Numbers' },
];

function Card({ lang, id, done, onOpen }: { lang: SignLang; id: string; done: boolean; onOpen: (id: string) => void }) {
  const s = sign(lang, id);
  const [play, setPlay] = useState(false);
  const wait = useRef(0);
  const symbol = s.group === 'letters' || s.group === 'numbers';
  const mean = t(s.meaning);
  useEffect(() => () => clearTimeout(wait.current), []);
  return (
    <button
      className={'sg-card' + (done ? ' done' : '')}
      aria-label={[symbol ? s.word : mean, !symbol && s.word !== mean ? s.word : '', done ? t('Learned') : ''].filter(Boolean).join('. ')}
      onClick={() => onOpen(id)}
      onPointerEnter={e => {
        if (e.pointerType !== 'mouse' || REDUCED) return;
        wait.current = window.setTimeout(() => setPlay(true), 140);
      }}
      onPointerLeave={() => {
        clearTimeout(wait.current);
        setPlay(false);
      }}
    >
      <span className="sg-pic">
        <img src={pictureOf(lang, id)} alt="" width={400} height={400} loading="lazy" decoding="async" />
        {play && <video src={clipOf(lang, id)} muted loop autoPlay playsInline />}
        {done && (
          <i className="sg-star">
            <Icon name="star" size={18} />
          </i>
        )}
      </span>
      <b lang={lang}>{s.word}</b>
      {!symbol && s.word !== mean && <small>{mean}</small>}
    </button>
  );
}

function SignsPage({ first }: { first: Group }) {
  const [lang, setLang] = useState(signLang);
  const [open, setOpen] = useState<string | null>(null);
  const [marks, setMarks] = useState(0);
  const here = useHere(`signs-${lang}`);
  const ids = useMemo(() => signIds(first), [first]);
  const l = SIGN_LANGS.find(x => x.id === lang)!;
  const mine = learned(lang);
  const count = ids.filter(id => mine[id]).length;
  const choose = (next: SignLang) => {
    setSignLang(next);
    setLang(next);
  };
  const refresh = useCallback(() => setMarks(n => n + 1), []);
  return (
    <div className="wrap sg" data-marks={marks}>
      <div className="sg-top">
        <Back to="room-learn" />
        <h1>{t('Hand signs')}</h1>
      </div>
      <div className="sg-langs" role="radiogroup" aria-label={t('Sign language')}>
        {SIGN_LANGS.map(x => (
          <button key={x.id} role="radio" aria-checked={x.id === lang} className={'sg-lang ' + x.id} onClick={() => choose(x.id)}>
            <img src={friendOf(x.id)} alt="" width={480} height={480} />
            <span>
              <b lang={x.id}>{x.name}</b>
              <small>{t(x.full)}</small>
            </span>
          </button>
        ))}
      </div>
      <p className="sg-full">{t(l.full)}</p>
      <div className="sg-bar">
        <Tabs
          label={t('What to sign')}
          value={first}
          options={TABS.map(x => ({ id: x.id, label: t(x.name) }))}
          onChange={k => go('signs-' + k)}
        />
        {signedIn() && (
          <p className="sg-count" role="status">
            <Icon name="star" size={18} /> {t('{n} of {all} learned', { n: count, all: ids.length })}
          </p>
        )}
        {signedIn() && here && (
          <button className="btn" onClick={() => go('signs-quiz')}>
            <Icon name="game" size={20} /> {t('Quiz')}
          </button>
        )}
      </div>
      <NotHere pack={`signs-${lang}`} />
      {here && (
        <div className={'sg-grid ' + first}>
          {ids.map(id => (
            <Card key={id} lang={lang} id={id} done={!!mine[id]} onOpen={setOpen} />
          ))}
        </div>
      )}
      <p className="sg-src">
        {t(l.source)}{' '}
        <a href={l.link} target="_blank" rel="noreferrer noopener">
          {l.link.replace(/^https:\/\/(www\.)?/, '')}
        </a>{' '}
        {t('Signs can differ between places and families. A Deaf teacher is the best person to check them with.')}
      </p>
      {open && <SignLearn lang={lang} id={open} list={ids} onMove={setOpen} onClose={() => setOpen(null)} onLearned={refresh} />}
    </div>
  );
}

export function open(arg: string): void {
  if (arg === 'quiz') return mountPage(<Quiz key={signLang()} lang={signLang()} />);
  const tab = (['words', 'feel', 'letters', 'numbers'] as const).find(x => x === arg) ?? 'words';
  mountPage(<SignsPage key={tab} first={tab} />);
}

/** One sign on top of whatever the child is doing, for example inside a lesson. */
export function show(id: string): void {
  if (!hasSign(id)) return;
  const One = () => {
    const [now, setNow] = useState(id);
    return <SignLearn lang={signLang()} id={now} list={signIds(groupOf(id))} onMove={setNow} onClose={() => leave()} />;
  };
  const leave = mountIn(document.body, <One />);
}
