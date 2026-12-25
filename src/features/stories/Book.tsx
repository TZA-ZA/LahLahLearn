import { useCallback, useEffect, useRef, useState } from 'react';
import { calmOpen } from '../../app/billing/trial.js';
import { sfxPop } from '../../app/sound/effects.js';
import { go, hear, REDUCED, store } from '../kit/app';
import { t } from '../kit/i18n';
import { Full, Icon } from '../kit/ui';
import { stopSay, tell } from '../kit/voice';
import './stories.css';
import './strings';

export interface Leaf {
  /** a film in films/books */
  film?: string;
  /** a drawing, for pages without a film */
  art?: string;
  text: string;
}
const KEEP = 'll.stories';

function Picture({ leaf, live }: { leaf: Leaf; live: boolean }) {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (live) void v.current?.play().catch(() => undefined);
    else v.current?.pause();
  }, [live]);
  if (!leaf.film) return <div className="st-art" dangerouslySetInnerHTML={{ __html: leaf.art ?? '' }} />;
  return (
    <video
      ref={v}
      className="st-art"
      src={`films/books/${leaf.film}.mp4`}
      poster={`films/books/${leaf.film}.webp`}
      width={768}
      height={500}
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
    />
  );
}

/** A picture book: one moving picture and one sentence at a time. Pages turn like paper. */
export function Book(props: { title: string; leaves: Leaf[]; back: string; from?: number; only?: boolean; onEnd: () => void }) {
  const { title, leaves, back, only, onEnd } = props;
  const [at, setAt] = useState(props.from ?? 0);
  const [turn, setTurn] = useState<{ leaf: Leaf; way: 1 | -1 } | null>(null);
  const [read, setRead] = useState(() => store.get<{ read?: boolean }>(KEEP, {}).read !== false);
  const [said, setSaid] = useState(false);
  const down = useRef<number | null>(null);
  const leaf = leaves[at]!;

  const flip = useCallback(
    (way: 1 | -1) => {
      stopSay();
      if (only && way === 1) return onEnd();
      if (way === 1 && at === leaves.length - 1) return onEnd();
      if (only || at + way < 0) return;
      sfxPop();
      if (!REDUCED) setTurn({ leaf: way === 1 ? leaves[at]! : leaves[at - 1]!, way });
      setSaid(false);
      setAt(at + way);
    },
    [at, leaves, onEnd, only],
  );

  // read the page, then turn it after a quiet moment
  const forward = useRef(flip);
  useEffect(() => {
    forward.current = flip;
  });
  useEffect(() => {
    if (!read) return;
    let wait = 0;
    const words = at === 0 && !only ? `${title}. ${leaf.text}` : leaf.text;
    const quiet = tell(words, () => {
      setSaid(true);
      if (!only) wait = window.setTimeout(() => !calmOpen && !document.hidden && forward.current(1), 2600);
    });
    return () => {
      window.clearTimeout(wait);
      quiet();
    };
  }, [at, read, leaf, title, only]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') forward.current(1);
      else if (e.key === 'ArrowLeft') forward.current(-1);
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);

  return (
    <Full className="st" label={title}>
      <header className="st-top">
        <button className="fx-round" onClick={() => go(back)} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <ol className="st-dots" aria-label={t('Page {n} of {m}', { n: at + 1, m: leaves.length })}>
          {leaves.map((_, k) => (
            <li key={k} className={k === at ? 'on' : k < at ? 'was' : ''} />
          ))}
        </ol>
        <button
          className={'st-read' + (read ? ' on' : '')}
          aria-pressed={read}
          onClick={() => {
            store.set(KEEP, { read: !read });
            setRead(!read);
          }}
        >
          <Icon name={read ? 'vol' : 'volx'} size={20} /> <span>{t('Read to me')}</span>
        </button>
      </header>
      <div
        className="st-book"
        onPointerDown={e => (down.current = e.clientX)}
        onPointerUp={e => {
          const d = e.clientX - (down.current ?? e.clientX);
          down.current = null;
          if (Math.abs(d) > 48) flip(d < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (down.current = null)}
      >
        <article className="st-page" key={at}>
          <Picture leaf={leaf} live={!(turn && turn.way === -1)} />
          <p aria-live="polite">{leaf.text}</p>
        </article>
        {turn && (
          <article
            className={'st-page st-turn ' + (turn.way === 1 ? 'away' : 'home')}
            key={'t' + at}
            aria-hidden="true"
            onAnimationEnd={() => setTurn(null)}
          >
            <Picture leaf={turn.leaf} live={false} />
            <p>{turn.leaf.text}</p>
          </article>
        )}
      </div>
      <nav className="st-keys">
        <button className="fx-round" disabled={only || !at} onClick={() => flip(-1)} aria-label={t('Page before')}>
          <Icon name="arrow" size={24} className="flip" />
        </button>
        <button className="fx-round" onClick={() => hear(leaf.text)} aria-label={t('Hear it again')}>
          <Icon name="vol" size={24} />
        </button>
        <button
          className={'fx-round go' + (said || !read ? ' ready' : '')}
          onClick={() => flip(1)}
          aria-label={only ? t('Back to the question') : t('Next page')}
        >
          <Icon name="arrow" size={32} />
        </button>
      </nav>
      {!only && leaves[at + 1]?.film && <link rel="preload" as="video" type="video/mp4" href={`films/books/${leaves[at + 1]!.film}.mp4`} />}
    </Full>
  );
}
