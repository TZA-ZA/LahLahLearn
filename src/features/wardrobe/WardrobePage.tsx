import { useEffect, useRef, useState } from 'react';
import type * as Three from 'three';
import { BUD_NEED, BUDDIES, buddy, budOpen, setBuddyPref } from '../../app/core/buddy.js';
import { type Item, type Kind, type Slot, WARDROBE, type Wear } from '../../shared/outfits';
import { firstName, toast } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Back, Icon, Tabs } from '../kit/ui';
import { picture, Stage } from './stage';
import { putOn, stars, wearing } from './wear';
import './strings';
import './wardrobe.css';

const SLOTS: { id: Slot; name: string }[] = [
  { id: 'outfit', name: 'Clothes' },
  { id: 'hat', name: 'Hats' },
  { id: 'face', name: 'Glasses' },
  { id: 'back', name: 'On the back' },
];
const PEGS = ['#ffe3a8', '#cfe9d6', '#cfe3f6', '#f9d3da', '#e2d8f6'];

function Tile({
  T,
  kind,
  item,
  on,
  have,
  onPick,
}: {
  T: typeof Three;
  kind: Kind;
  item: Item;
  on: boolean;
  have: number;
  onPick: () => void;
}) {
  const [src, setSrc] = useState('');
  const locked = have < item.stars;
  useEffect(() => {
    let live = true;
    picture(T, kind, item).then(u => live && setSrc(u));
    return () => {
      live = false;
    };
  }, [T, kind, item]);
  return (
    <button className={'wd-item' + (on ? ' on' : '') + (locked ? ' locked' : '')} aria-pressed={on} onClick={onPick}>
      <span className="wd-pic">{src && <img src={src} alt="" width={200} height={200} />}</span>
      <b>{t(item.name)}</b>
      {item.place && <small>{t(item.place)}</small>}
      {locked && (
        <i className="wd-need">
          <Icon name="star" size={14} /> {item.stars}
        </i>
      )}
    </button>
  );
}

function Wardrobe({ T }: { T: typeof Three }) {
  const box = useRef<HTMLDivElement>(null),
    stage = useRef<Stage | null>(null);
  const [kind, setKind] = useState<Kind>(() => buddy() as Kind);
  const [slot, setSlot] = useState<Slot>('outfit');
  const [wear, setWear] = useState<Wear>(wearing);
  const [peg, setPeg] = useState(0);
  const have = stars();
  const now = WARDROBE.find(x => x.id === wear[slot]);

  useEffect(() => {
    const s = new Stage(T, box.current!);
    stage.current = s;
    return () => {
      stage.current = null;
      s.close();
    };
  }, [T]);
  useEffect(() => stage.current?.show(kind, wear), [kind, wear]);

  const pick = (item: Item) => {
    if (have < item.stars) return toast(t('{n} more stars to open this. Stars come from lessons.', { n: item.stars - have }));
    setWear(putOn(item.slot, wear[item.slot] === item.id ? null : item.id));
  };
  const choose = (k: Kind) => {
    if (!budOpen(k)) return toast(t('{n} more stars to meet this friend.', { n: (BUD_NEED as Record<Kind, number>)[k] - have }));
    setBuddyPref(k);
    setKind(k);
  };
  const surprise = () => {
    let next = wear;
    for (const s of SLOTS) {
      const open = WARDROBE.filter(x => x.slot === s.id && x.stars <= have);
      const none = s.id !== 'outfit' && Math.random() < 0.45;
      next = putOn(s.id, none ? null : open[Math.floor(Math.random() * open.length)]!.id);
    }
    setWear(next);
    setPeg(p => (p + 1) % PEGS.length);
  };
  const save = () => {
    const a = document.createElement('a');
    a.href = stage.current!.picture(PEGS[peg]!);
    a.download = `${firstName() || 'my'}-buddy.png`;
    a.click();
    toast(t('Picture saved on this device.'));
  };

  return (
    <div className="wrap wd">
      <div className="wd-top">
        <Back to="dashboard" />
        <h1>{t('Dress up')}</h1>
        <p className="wd-stars">
          <Icon name="star" size={20} /> {t('{n} stars', { n: have })}
        </p>
      </div>
      <div className="wd-main">
        <section className="wd-room" style={{ background: PEGS[peg] }} aria-label={t('Your buddy')}>
          <div ref={box} className="wd-stage" role="img" aria-label={t('Your buddy in 3D. Drag to turn.')} />
          <div className="wd-turn">
            <button aria-label={t('Turn left')} onClick={() => stage.current?.spin(-0.9)}>
              <Icon name="arrow" size={20} className="flip" />
            </button>
            <button aria-label={t('Turn right')} onClick={() => stage.current?.spin(0.9)}>
              <Icon name="arrow" size={20} />
            </button>
          </div>
          <div className="wd-who" role="radiogroup" aria-label={t('Choose a buddy')}>
            {(BUDDIES as [Kind, string][]).map(([k, n]) => {
              const open = budOpen(k);
              return (
                <button key={k} role="radio" aria-checked={k === kind} className={open ? '' : 'locked'} onClick={() => choose(k)}>
                  {t(n)}
                  {!open && (
                    <i>
                      <Icon name="star" size={13} /> {(BUD_NEED as Record<Kind, number>)[k]}
                    </i>
                  )}
                </button>
              );
            })}
          </div>
        </section>
        <section className="wd-shelf">
          <Tabs
            label={t('What to wear')}
            value={slot}
            options={SLOTS.map(s => ({ id: s.id, label: t(s.name) }))}
            onChange={setSlot}
            small
          />
          <div className="wd-about" role="status">
            {now ? (
              <>
                <b>
                  {t(now.name)}
                  {now.place && <span> · {t(now.place)}</span>}
                </b>
                {now.about && <p>{t(now.about)}</p>}
              </>
            ) : (
              <p>{t('Tap something to put it on. Tap it again to take it off.')}</p>
            )}
          </div>
          <div className="wd-grid">
            {WARDROBE.filter(x => x.slot === slot)
              .sort((a, b) => a.stars - b.stars)
              .map(x => (
                <Tile key={x.id} T={T} kind={kind} item={x} on={wear[slot] === x.id} have={have} onPick={() => pick(x)} />
              ))}
          </div>
        </section>
      </div>
      <div className="wd-do">
        <button className="btn sun" onClick={surprise}>
          {t('Surprise me')}
        </button>
        <button className="btn" onClick={save}>
          {t('Save a picture')}
        </button>
        <button
          className="btn ghost"
          onClick={() => {
            SLOTS.forEach(s => putOn(s.id, null));
            setWear({});
          }}
        >
          {t('Take it all off')}
        </button>
        <p className="fx-small">{t('Your buddy wears this in the 3D World and the 3D Journey too.')}</p>
      </div>
    </div>
  );
}

function Loader() {
  const [T, setT] = useState<typeof Three | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    import('three').then(setT, () => setBad(true));
  }, []);
  if (T) return <Wardrobe T={T} />;
  return bad ? (
    <div className="wrap">
      <div className="fx-note" role="alert">
        <b>{t('The wardrobe could not open.')}</b>
        <span>{t('Check your internet connection, then try again.')}</span>
      </div>
    </div>
  ) : (
    <div className="wrap fx-wait" role="status">
      <i />
      <i />
      <i />
    </div>
  );
}

export const open = (): void => mountPage(<Loader />);
