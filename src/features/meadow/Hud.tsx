import { type ReactElement, useEffect, useState, useSyncExternalStore } from 'react';
import { firstName, hear, say, sayIfOn } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { Pic } from '../kit/Pic';
import { Dialog, Icon } from '../kit/ui';
import { book, type Find, FINDS, portraits } from './finds';
import './meadow.css';
import { cards } from './world';

type Extra = { k: 'found'; f: Find; isNew: boolean } | { k: 'photo'; src: string } | { k: 'book' } | null;

export function hud(): { el: ReactElement; found(f: Find, isNew: boolean): void; photo(src: string): void } {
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
    el: <Hud on={on} get={() => extra} set={set} />,
    found: (f, isNew) => {
      set({ k: 'found', f, isNew });
      sayIfOn(t(f.text));
    },
    photo: src => set({ k: 'photo', src }),
  };
}

function Hud({ on, get, set }: { on: (f: () => void) => () => void; get: () => Extra; set: (e: Extra) => void }) {
  const card = useSyncExternalStore(cards.on, cards.get),
    extra = useSyncExternalStore(on, get),
    [pics, setPics] = useState<Record<string, string>>({}),
    count = Object.keys(book()).length;

  // cards stand just above the buttons at the bottom of the screen, whatever its size
  useEffect(() => {
    const stage = document.getElementById('x3st'),
      dock = document.getElementById('dock');
    if (!stage || !dock) return;
    const place = () => {
      const a = stage.getBoundingClientRect(),
        b = dock.getBoundingClientRect();
      if (a.height && b.height)
        stage.style.setProperty('--over-dock', `${Math.max(16, ((a.bottom - b.top) * stage.offsetHeight) / a.height + 12)}px`);
    };
    const see = new ResizeObserver(place);
    see.observe(stage);
    see.observe(dock);
    place();
    return () => see.disconnect();
  }, []);

  // the small "found it" note leaves by itself
  useEffect(() => {
    if (extra?.k !== 'found') return;
    const id = setTimeout(() => set(null), 9000);
    return () => clearTimeout(id);
  }, [extra, set]);

  // portraits are drawn once, when they are first needed
  const want = extra?.k === 'found' ? extra.f.id : extra?.k === 'book' ? 'all' : '';
  useEffect(() => {
    if (!want) return;
    const ids = (want === 'all' ? FINDS.map(f => f.id) : [want]).filter(i => !pics[i]);
    if (!ids.length) return;
    let here = true;
    void import('three').then(T => {
      if (here) setPics(p => ({ ...p, ...portraits(T, ids) }));
    });
    return () => {
      here = false;
    };
  }, [want, pics]);

  return (
    <>
      <button
        className="mw-book"
        onClick={() => set({ k: 'book' })}
        aria-label={t('Explorer’s book, {n} of {all} found', { n: count, all: FINDS.length })}
      >
        <Icon name="book" size={19} />
        <span>
          {count}/{FINDS.length}
        </span>
      </button>

      {extra?.k === 'found' && (
        <aside className="mw-found" role="status">
          <span className="mw-thing">{pics[extra.f.id] ? <img src={pics[extra.f.id]} alt="" width={96} height={96} /> : null}</span>
          <div>
            <small>{extra.isNew ? t('New in your book') : t('You found it again')}</small>
            <b>{t(extra.f.name)}</b>
            <p>{t(extra.f.text)}</p>
          </div>
          <button className="mw-x" aria-label={t('Close')} onClick={() => set(null)}>
            <Icon name="x" size={16} />
          </button>
        </aside>
      )}

      {card && extra?.k !== 'found' && (
        <section className="mw-card" aria-live="polite">
          {card.pic && <Pic e={card.pic} size={56} />}
          <div className="mw-say">
            <b>{card.title}</b>
            <p>{card.say}</p>
          </div>
          <button className="mw-hear" aria-label={t('Hear it')} onClick={() => (say(card.say) === false ? hear(card.say) : undefined)}>
            <Icon name="vol" size={18} />
          </button>
          {card.marks && card.marks.length > 0 && (
            <ol className="mw-marks">
              {card.marks.map((m, i) => (
                <li key={i} className={m.on ? 'on' : ''} style={m.colour ? { ['--c' as string]: m.colour } : undefined}>
                  {m.text}
                </li>
              ))}
            </ol>
          )}
          {card.buttons && card.buttons.length > 0 && (
            <div className="mw-acts">
              {card.buttons.map(b => (
                <button key={b.label} className={'btn' + (b.main ? ' pri' : '')} onClick={b.act}>
                  {b.icon && <Icon name={b.icon} size={18} />} {b.label}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {extra?.k === 'book' && (
        <Dialog label={t('Explorer’s book')} onClose={() => set(null)} wide className="mw-pages">
          <h2>{t('Explorer’s book')}</h2>
          <p>{t('Five small things hide in the meadow every day. Look for the sparkles.')}</p>
          <ul>
            {FINDS.map(f => {
              const has = !!book()[f.id];
              return (
                <li key={f.id} className={has ? 'has' : ''}>
                  <span className="mw-thing">{pics[f.id] && <img src={pics[f.id]} alt="" width={110} height={110} />}</span>
                  <b>{has ? t(f.name) : '?'}</b>
                  {has ? <p>{t(f.text)}</p> : <p className="fx-small">{t('Not found yet')}</p>}
                  {has && (
                    <button
                      className="mw-hear"
                      aria-label={t('Hear about the {name}', { name: t(f.name) })}
                      onClick={() => hear(t(f.text))}
                    >
                      <Icon name="vol" size={16} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Dialog>
      )}

      {extra?.k === 'photo' && <Photo src={extra.src} onClose={() => set(null)} />}
    </>
  );
}

function Photo({ src, onClose }: { src: string; onClose: () => void }) {
  const [done, setDone] = useState('');
  useEffect(() => {
    let here = true;
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 1000;
      const x = c.getContext('2d')!;
      x.fillStyle = '#fffdf7';
      x.fillRect(0, 0, c.width, c.height);
      const w = 1120,
        h = 800,
        k = Math.max(w / im.width, h / im.height);
      x.save();
      x.beginPath();
      x.roundRect(40, 40, w, h, 26);
      x.clip();
      x.drawImage(im, 40 + (w - im.width * k) / 2, 40 + (h - im.height * k) / 2, im.width * k, im.height * k);
      x.restore();
      x.fillStyle = '#24332c';
      x.textAlign = 'left';
      x.textBaseline = 'middle';
      x.font = '700 58px Fredoka, "Noto Sans SC", system-ui, sans-serif';
      x.fillText(firstName() ? t('{name} in the meadow', { name: firstName() }) : t('In the meadow'), 56, 915, 780);
      x.textAlign = 'right';
      x.font = '500 34px Fredoka, "Noto Sans SC", system-ui, sans-serif';
      x.fillStyle = '#5a6b62';
      x.fillText(new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }), 1144, 918, 340);
      if (here) setDone(c.toDataURL('image/jpeg', 0.92));
    };
    im.src = src;
    return () => {
      here = false;
    };
  }, [src]);
  return (
    <Dialog label={t('Your picture')} onClose={onClose} className="mw-photo">
      {done && <img src={done} alt={t('Your picture')} width={1200} height={1000} />}
      <div className="fx-row">
        <a className="btn pri" href={done} download="LahLahLearn meadow.jpg">
          <Icon name="download" size={18} /> {t('Save the picture')}
        </a>
        <button className="btn" onClick={onClose}>
          {t('Back to the meadow')}
        </button>
      </div>
    </Dialog>
  );
}
