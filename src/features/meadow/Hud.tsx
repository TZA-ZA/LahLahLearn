/* What lies on top of the 3D World: a way back, one card at the top, a map and a menu. On a phone also a stick and a jump button.
   There is only one place for words. It says where to go next, or what to do at the place where the buddy stands. */
import { type ReactElement, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ISLDECO, set_ISLDECO } from '../../app/rewards/treasures.js';
import { go, hear, say, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Pic } from '../kit/Pic';
import { Icon } from '../kit/ui';
import { BookSheet } from './BookSheet';
import { type Find, portraits } from './finds';
import '../kit/screen.css';
import './hud.css';
import { MapSheet, picOf } from './MapSheet';
import { MenuSheet } from './MenuSheet';
import { Photo } from './Photo';
import { Stick } from './Stick';
import { Things } from './Things';
import { type Moves, view } from './view';
import { cards, type Button } from './world';

export type Sheet = 'map' | 'menu' | 'book' | 'things' | null;
type Extra = { k: 'found'; f: Find; isNew: boolean } | { k: 'photo'; src: string } | null;

export function hud(moves: Moves): { el: ReactElement; found(f: Find, isNew: boolean): void; photo(src: string): void } {
  let extra: Extra = null;
  const hears = new Set<() => void>();
  const set = (e: Extra) => {
    extra = e;
    hears.forEach(f => f());
  };
  const on = (f: () => void) => {
    hears.add(f);
    return () => hears.delete(f);
  };
  return {
    el: <Hud moves={moves} on={on} get={() => extra} set={set} />,
    found: (f, isNew) => {
      set({ k: 'found', f, isNew });
      sayIfOn(t(f.text));
    },
    photo: src => set({ k: 'photo', src }),
  };
}

const coarse = matchMedia('(pointer: coarse)');
/** Fingers or a mouse? A laptop with a touch screen gets the stick with the first touch. */
function useTouch(): boolean {
  const [on, setOn] = useState(coarse.matches);
  useEffect(() => {
    if (on) return;
    const f = (e: PointerEvent) => e.pointerType === 'touch' && setOn(true);
    addEventListener('pointerdown', f, true);
    return () => removeEventListener('pointerdown', f, true);
  }, [on]);
  return on;
}

function Hud(p: { moves: Moves; on: (f: () => void) => () => void; get: () => Extra; set: (e: Extra) => void }) {
  const { moves, on, get, set } = p,
    v = useSyncExternalStore(view.on, view.get),
    card = useSyncExternalStore(cards.on, cards.get),
    extra = useSyncExternalStore(on, get),
    touch = useTouch(),
    [sheet, setSheet] = useState<Sheet>(() => (ISLDECO ? 'things' : null));

  // a treasure chest sent the child here to put something down
  useEffect(() => void set_ISLDECO(false), []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as Element).closest?.('input,textarea') || e.ctrlKey || e.metaKey) return;
      if (e.key.toLowerCase() === 'm') setSheet(s => (s === 'map' ? null : 'map'));
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  // the small "found it" note leaves by itself
  useEffect(() => {
    if (extra?.k !== 'found') return;
    const id = setTimeout(() => set(null), 8000);
    return () => clearTimeout(id);
  }, [extra, set]);

  const stop = v.stop === null ? null : v.stops[v.stop];
  let slot: ReactNode;
  if (extra?.k === 'found') slot = <Found f={extra.f} isNew={extra.isNew} onClose={() => set(null)} />;
  else if (card)
    slot = (
      <Slot pic={card.pic && <Pic e={card.pic} size={56} />} title={card.title} text={card.say} marks={card.marks} buttons={card.buttons} />
    );
  else if (stop)
    slot = (
      <Slot
        pic={<img src={picOf(stop.place)} alt="" />}
        title={stop.name}
        text={t('Game {n} of {all} today', { n: v.stop! + 1, all: v.stops.length })}
        buttons={[{ label: t('Play'), act: () => moves.play(), main: true, icon: 'arrow' }]}
      />
    );
  else if (v.near)
    slot = (
      <Slot
        pic={<img src={picOf(v.near.place)} alt="" />}
        title={v.near.name}
        text={v.near.say}
        buttons={[{ label: t('Go in'), act: () => moves.enter(), main: true, icon: 'arrow' }]}
      />
    );
  else slot = <Goal moves={moves} openMap={() => setSheet('map')} />;

  return (
    <div className={'mh' + (touch ? ' touch' : '')}>
      <button className="mh-r mh-back" aria-label={t('Back')} onClick={() => go('room-play')}>
        <Icon name="arrow" size={26} />
      </button>
      <div className="mh-right">
        <button className="mh-r" aria-label={t('Map')} onClick={() => setSheet('map')}>
          <Icon name="compass" size={27} />
        </button>
        <button className="mh-r" aria-label={t('Menu')} onClick={() => setSheet('menu')}>
          <Icon name="dots" size={27} />
        </button>
      </div>
      <div className="mh-slot">{slot}</div>
      <Stars n={v.stars} />
      {touch && <Stick moves={moves} />}

      {sheet === 'map' && <MapSheet moves={moves} onClose={() => setSheet(null)} />}
      {sheet === 'menu' && <MenuSheet moves={moves} open={setSheet} />}
      {sheet === 'book' && <BookSheet onClose={() => setSheet(null)} />}
      {sheet === 'things' && <Things moves={moves} onClose={() => setSheet(null)} />}
      {extra?.k === 'photo' && <Photo src={extra.src} onClose={() => set(null)} />}
    </div>
  );
}

/** Where to go next: a picture, a name and one button. */
function Goal({ moves, openMap }: { moves: Moves; openMap: () => void }) {
  const v = useSyncExternalStore(view.on, view.get);
  if (!v.stops.length) return null;
  if (v.way)
    return (
      <section className="mh-goal" aria-live="polite">
        <img src={picOf(v.way.place)} alt="" />
        <span>
          <small>{t('On the way to')}</small>
          <b>{v.way.name}</b>
        </span>
        <button className="mh-go stop" onClick={() => moves.halt()}>
          <Icon name="x" size={20} /> <span>{t('Stop')}</span>
        </button>
      </section>
    );
  const s = v.stops[v.next];
  if (!s)
    return (
      <section className="mh-goal done">
        <span>
          <small>
            <Dots />
          </small>
          <b>{t('All three games done today!')}</b>
        </span>
        <button className="mh-go" onClick={openMap}>
          <Icon name="compass" size={22} /> <span>{t('Look around')}</span>
        </button>
      </section>
    );
  return (
    <section className="mh-goal">
      <img src={picOf(s.place)} alt="" />
      <span>
        <small>
          <Dots />
        </small>
        <b>{s.name}</b>
      </span>
      <button className="mh-go" onClick={() => moves.goStop()}>
        <span>{t('Go')}</span> <Icon name="arrow" size={22} />
      </button>
    </section>
  );
}
function Dots() {
  const v = useSyncExternalStore(view.on, view.get);
  return (
    <span className="mh-dots" role="img" aria-label={t('{n} of {all} games done today', { n: v.next, all: v.stops.length })}>
      {v.stops.map((s, i) => (
        <i key={s.place + i} className={s.done ? 'on' : i === v.next ? 'now' : ''} />
      ))}
    </span>
  );
}

function Slot(p: {
  pic?: ReactNode;
  title: string;
  text: string;
  marks?: { text?: string; on: boolean; colour?: string }[];
  buttons?: Button[];
}) {
  return (
    <section className="mh-card" aria-live="polite">
      {p.pic && <span className="mh-pic">{p.pic}</span>}
      <div className="mh-say">
        <b>{p.title}</b>
        <p>{p.text}</p>
      </div>
      <button
        className="mh-hear"
        aria-label={t('Hear it')}
        onClick={() => (say(p.title + '. ' + p.text) === false ? hear(p.title + '. ' + p.text) : undefined)}
      >
        <Icon name="vol" size={20} />
      </button>
      {!!p.marks?.length && (
        <ol className="mh-marks">
          {p.marks.map((m, i) => (
            <li key={i} className={m.on ? 'on' : ''} style={m.colour ? { ['--c' as string]: m.colour } : undefined}>
              {m.text}
            </li>
          ))}
        </ol>
      )}
      {!!p.buttons?.length && (
        <div className="mh-acts">
          {p.buttons.map(b => (
            <button key={b.label} className={'btn' + (b.main ? ' pri' : '')} onClick={b.act}>
              {b.icon && b.icon !== 'arrow' && <Icon name={b.icon} size={18} />} {b.label}{' '}
              {b.icon === 'arrow' && <Icon name="arrow" size={18} />}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function Found({ f, isNew, onClose }: { f: Find; isNew: boolean; onClose: () => void }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let here = true;
    void import('three').then(T => here && setSrc(portraits(T, [f.id])[f.id] ?? ''));
    return () => {
      here = false;
    };
  }, [f]);
  return (
    <aside className="mh-card found" role="status">
      <span className="mh-pic">{src && <img src={src} alt="" />}</span>
      <div className="mh-say">
        <small>{isNew ? t('New in your book') : t('You found it again')}</small>
        <b>{t(f.name)}</b>
        <p>{t(f.text)}</p>
      </div>
      <button className="mh-hear" aria-label={t('Close')} onClick={onClose}>
        <Icon name="x" size={18} />
      </button>
    </aside>
  );
}

/** The stars of the day show for a moment when one is picked up. */
function Stars({ n }: { n: number }) {
  const [shown, setShown] = useState(false),
    lastRef = useRef(n);
  useEffect(() => {
    const more = n > lastRef.current;
    lastRef.current = n;
    if (!more) return;
    const a = setTimeout(() => setShown(true), 0),
      b = setTimeout(() => setShown(false), 2800);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [n]);
  if (!shown) return null;
  return (
    <div className="mh-stars" role="status" aria-label={t('{n} of 5 stars today', { n })}>
      <Icon name="star" size={24} />
      <b data-notr>{Math.min(n, 5)} / 5</b>
    </div>
  );
}
