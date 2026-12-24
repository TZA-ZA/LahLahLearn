import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { award, child, go, goGrownUp, kidMode, progress, save, say as speak, signedIn, store, today, todayStr, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Pic } from '../kit/Pic';
import { Back, Dialog, Icon, Tabs, Toggle } from '../kit/ui';
import type { Level } from '../questions';
import { useHere } from '../offline/here';
import { pictureOf, signLang } from '../signs/library';
import { type Clip, clipById, clipSet, LETTERS } from './library';
import { partnerClips, partnersOn, setPartners } from './partners';
import { Scene } from './scenes';
import './strings';
import './clips.css';

const level = (): Level => (({ '3-4': 1, '5-6': 2, '7-8': 3 })[child()?.age ?? ''] as Level | undefined) ?? 2;
const COLOURS: Record<Clip['k'], string> = {
  sign: '#ffe0b8',
  letter: '#d9ecff',
  count: '#dff5d6',
  word: '#ffe9f0',
  story: '#d6f0f6',
  move: '#fff0b8',
  breathe: '#e3e0fb',
  face: '#ffe6cf',
  ask: '#dcf3e7',
  partner: '#eceff2',
};

// how many sets were watched today, and the clips a child wants to keep
interface Seen {
  d: string;
  n: number;
}
const seen = (): number => {
  const g = (progress()?.clips as Seen | undefined) ?? store.get<Seen>('ll.clips', { d: '', n: 0 });
  return g.d === todayStr() ? g.n : 0;
};
function addSeen() {
  const v = { d: todayStr(), n: seen() + 1 };
  const g = progress();
  if (g) {
    (g as Record<string, unknown>).clips = v;
    save();
  } else store.set('ll.clips', v);
}
const perDay = (): number => {
  const n = Number(child()?.prefs.clipSets ?? 3);
  return n >= 1 && n <= 6 ? n : 3;
};
const savedKey = () => 'll.clips.keep.' + (child()?.kid ?? 'guest');
const savedIds = (): string[] => store.get<string[]>(savedKey(), []).filter(x => typeof x === 'string');

function Feed({ clips, onEnd, onClose }: { clips: Clip[]; onEnd: (() => void) | null; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [again, setAgain] = useState(0);
  const [sound, setSound] = useState(() => store.get('ll.clips.sound', true));
  const [kept, setKept] = useState(savedIds);
  const last = clips.length - 1;

  const to = useCallback((i: number) => {
    const el = box.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, []);
  useEffect(() => {
    const el = box.current!;
    const see = new IntersectionObserver(
      list => {
        for (const e of list) if (e.isIntersecting) setAt([...el.children].indexOf(e.target));
      },
      { root: el, threshold: 0.6 },
    );
    for (const c of el.children) see.observe(c);
    el.focus({ preventScroll: true });
    document.documentElement.classList.add('fx-lock');
    return () => {
      see.disconnect();
      document.documentElement.classList.remove('fx-lock');
      try {
        speechSynthesis.cancel();
      } catch {
        /* no voice */
      }
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        if (at < last) to(at + 1);
        else onEnd?.();
      }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        if (at > 0) to(at - 1);
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [at, last, to, onEnd, onClose]);
  const say = useCallback((text: string) => void (sound && speak(text)), [sound]);
  const keep = (c: Clip) => {
    const next = kept.includes(c.id) ? kept.filter(x => x !== c.id) : [c.id, ...kept].slice(0, 60);
    setKept(next);
    store.set(savedKey(), next);
  };
  const now = clips[at]!;
  const canKeep = now.k !== 'ask' && now.k !== 'count' && now.k !== 'partner';

  return createPortal(
    <div className="fx cl-stage" data-notr="" role="dialog" aria-modal="true" aria-label={t('Clips')}>
      <ol className="cl-bars" aria-label={t('Clip {n} of {all}', { n: at + 1, all: clips.length })}>
        {clips.map((c, i) => (
          <li key={c.id + i} className={i <= at ? 'on' : ''} />
        ))}
      </ol>
      <button className="cl-close" aria-label={t('Close')} onClick={onClose}>
        <Icon name="x" size={22} />
      </button>
      <div className="cl-feed" ref={box} tabIndex={-1}>
        {clips.map((c, i) => (
          <section key={c.id + i} className="cl-clip" style={{ background: COLOURS[c.k] }} aria-hidden={i !== at} inert={i !== at}>
            <Scene key={i === at ? again : 0} c={c} on={i === at} say={say} />
          </section>
        ))}
      </div>
      <div className="cl-side">
        <button
          aria-pressed={sound}
          aria-label={t('Sound')}
          onClick={() => {
            store.set('ll.clips.sound', !sound);
            setSound(!sound);
            if (sound) speechSynthesis?.cancel?.();
          }}
        >
          <Icon name={sound ? 'vol' : 'volx'} size={24} />
        </button>
        <button aria-label={t('Watch again')} onClick={() => setAgain(again + 1)}>
          <Icon name="refresh" size={24} />
        </button>
        {canKeep && (
          <button
            className={kept.includes(now.id) ? 'on' : ''}
            aria-pressed={kept.includes(now.id)}
            aria-label={t('Keep this clip')}
            onClick={() => keep(now)}
          >
            <Icon name="heart" size={24} />
          </button>
        )}
      </div>
      <div className="cl-nav">
        <button aria-label={t('Clip before')} disabled={!at} onClick={() => to(at - 1)}>
          <Icon name="arrow" size={26} className="up" />
        </button>
        <button
          className="next"
          aria-label={at < last ? t('Next clip') : t('Finish')}
          onClick={() => (at < last ? to(at + 1) : onEnd ? onEnd() : onClose())}
        >
          <Icon name={at < last ? 'arrow' : 'check'} size={28} className={at < last ? 'down' : ''} />
        </button>
      </div>
    </div>,
    document.body,
  );
}

function Thumb({ c }: { c: Clip }) {
  if (c.k === 'sign') return <img src={pictureOf(c.lang, c.sign)} alt="" width={120} height={120} loading="lazy" />;
  if (c.k === 'letter')
    return (
      <span className="cl-th">
        <b>{c.ch}</b>
        <Pic e={LETTERS[c.ch]![1]} size={44} />
      </span>
    );
  const e =
    c.k === 'story'
      ? c.frames[c.frames.length - 1]!.pics[0]!
      : c.k === 'breathe'
        ? '🌸'
        : c.k === 'word' || c.k === 'move' || c.k === 'face'
          ? c.pic
          : '⭐';
  return (
    <span className="cl-th">
      <Pic e={e} size={74} />
    </span>
  );
}

function Settings({ onClose }: { onClose: () => void }) {
  const [n, setN] = useState(String(perDay()));
  const [on, setOn] = useState(partnersOn);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    void partnerClips().then(x => setCount(x.length));
  }, []);
  return (
    <Dialog label={t('Clips for your child')} onClose={onClose}>
      <h2>{t('Clips for your child')}</h2>
      <div className="fx-stack">
        <div className="fx-stack cl-set">
          <b>{t('Sets each day')}</b>
          <Tabs
            label={t('Sets each day')}
            small
            value={n}
            options={['1', '2', '3', '4', '6'].map(x => ({ id: x, label: x }))}
            onChange={v => {
              setN(v);
              const c = child();
              if (c) {
                c.prefs.clipSets = +v;
                save(true);
              }
            }}
          />
          <p className="fx-small">{t('A set is six clips, about three minutes. Then the page stops by itself.')}</p>
        </div>
        <Toggle
          on={on}
          onChange={v => {
            setPartners(v);
            setOn(v);
          }}
          hint={t('YouTube is contacted only when your child taps play. Its own privacy rules then apply.')}
        >
          {t('Allow clips from partner channels on YouTube')}
        </Toggle>
        {count === 0 && <p className="fx-small">{t('No channel has joined yet, so nothing from YouTube is shown now.')}</p>}
      </div>
    </Dialog>
  );
}

function Clips({ settings }: { settings: boolean }) {
  const [play, setPlay] = useState<Clip[] | null>(null);
  const [one, setOne] = useState(false);
  const [done, setDone] = useState(false);
  const [watched, setWatched] = useState(seen);
  const [open, setOpen] = useState(settings);
  const [kept, setKept] = useState(savedIds);
  const limit = perDay();
  const left = Math.max(0, limit - watched);
  // without internet, a sign that was never packed would be an empty frame
  const signs = useHere(`signs-${signLang()}`);
  const next = useMemo(() => clipSet(todayStr(), watched, level(), signLang()).filter(c => signs || c.k !== 'sign'), [watched, signs]);

  const start = async () => {
    const list = next.slice();
    if (partnersOn() && navigator.onLine) {
      const p = await partnerClips();
      const pick = p[(watched + new Date().getDate()) % Math.max(1, p.length)];
      if (pick)
        list.splice(4, 0, { k: 'partner', id: 'partner-' + pick.youtube, youtube: pick.youtube, title: pick.title, channel: pick.channel });
    }
    setOne(false);
    setDone(false);
    setPlay(list);
  };
  const end = () => {
    addSeen();
    setWatched(seen());
    if (signedIn()) {
      award(1);
      today().games++;
      touchDay();
    }
    setPlay(null);
    setDone(true);
    setKept(savedIds());
  };
  const close = () => {
    setPlay(null);
    setKept(savedIds());
  };

  return (
    <div className="wrap fx-stack cl">
      {play && <Feed clips={play} onEnd={one ? null : end} onClose={close} />}
      <Back to={signedIn() ? 'dashboard' : 'welcome'}>{t('Home')}</Back>
      <section className="cl-lobby">
        <div className="cl-say">
          <h1>{done ? t('That was a set!') : t('Clips')}</h1>
          <p>
            {left === 0
              ? t('That is all for today. New clips come tomorrow.')
              : done
                ? t('Time to stand up, stretch and look out of the window. Then you can choose.')
                : t('Six short clips to learn from. A sign, a story, a move and more.')}
          </p>
          <div className="fx-row">
            {left > 0 && (
              <button className={'btn lg ' + (done ? '' : 'pri')} onClick={() => void start()}>
                <Icon name="play" size={18} /> {done ? t('Watch another set') : t('Start')}
              </button>
            )}
            {(done || !left) && (
              <button className="btn pri lg" onClick={() => go('explore-island')}>
                {t('Go and play')}
              </button>
            )}
            {signedIn() && (
              <button className="btn ghost" onClick={() => (kidMode() ? goGrownUp('clips-settings') : setOpen(true))}>
                <Icon name="lock" size={16} /> {t('For grown-ups')}
              </button>
            )}
          </div>
          <p className="fx-small">{t('{n} of {all} sets watched today', { n: Math.min(watched, limit), all: limit })}</p>
        </div>
        <div className="cl-peek" aria-hidden="true">
          {next.slice(0, 5).map((c, i) => (
            <span key={c.id + i} style={{ background: COLOURS[c.k] }}>
              <Thumb c={c} />
            </span>
          ))}
        </div>
      </section>
      {kept.length > 0 && (
        <section className="fx-stack">
          <h2>{t('Clips you kept')}</h2>
          <div className="cl-kept">
            {kept.map(id => {
              const c = clipById(id);
              return (
                c && (
                  <button
                    key={id}
                    style={{ background: COLOURS[c.k] }}
                    aria-label={t('Watch again')}
                    onClick={() => {
                      setOne(true);
                      setPlay([c]);
                    }}
                  >
                    <Thumb c={c} />
                  </button>
                )
              );
            })}
          </div>
        </section>
      )}
      {open && <Settings onClose={() => setOpen(false)} />}
    </div>
  );
}

export function open(arg: string): void {
  mountPage(<Clips settings={arg === 'settings'} />);
}
