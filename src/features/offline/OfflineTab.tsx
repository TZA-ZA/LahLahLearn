import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { cloudAway } from '../../app/cloud/client.js';
import { cloudSend, cloudWaiting } from '../../app/cloud/storage.js';
import type { Pack } from '../../sw/files';
import { cloud } from '../kit/cloud';
import { language, toast } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { boyVoice } from '../kit/recorded';
import { Icon } from '../kit/ui';
import './offline.css';
import { canKeep, chosen, choose, holdOn, type Kept, look, remove, save, space } from './packs';
import { install } from './start';
import './strings';

interface Thing {
  id: Pack;
  name: string;
  hint: string;
  icon: string;
  colour: string;
}
const SIGNS: Thing[] = [
  { id: 'signs-en', name: 'Hand signs in English', hint: 'All sign clips, letters and numbers', icon: 'hand', colour: '#f2a08a' },
  { id: 'signs-ms', name: 'Hand signs in Malay', hint: 'All sign clips, letters and numbers', icon: 'hand', colour: '#f2a08a' },
  { id: 'signs-zh', name: 'Hand signs in Chinese', hint: 'All sign clips, letters and numbers', icon: 'hand', colour: '#f2a08a' },
  { id: 'signs-ta', name: 'Hand signs in Tamil', hint: 'All sign clips, letters and numbers', icon: 'hand', colour: '#f2a08a' },
];
export const things = (): Thing[] => {
  const signs = [...SIGNS].sort((a, b) => Number(b.id.endsWith(language())) - Number(a.id.endsWith(language())));
  return [
    {
      id: 'films',
      name: 'Moving pictures',
      hint: 'For stories, dances and move breaks. Without them the pictures stand still.',
      icon: 'reel',
      colour: '#8fc7e8',
    },
    {
      id: boyVoice() ? 'voice-boy' : 'voice',
      name: 'Pip’s recorded voice',
      hint: 'Questions, stories and letter sounds in English',
      icon: 'vol',
      colour: '#a9d8a0',
    },
    signs[0]!,
    {
      id: 'city',
      name: '3D City',
      hint: 'The town, its streets and people. For children in the Bloom class.',
      icon: 'home',
      colour: '#8fb4dc',
    },
    { id: 'music', name: 'Music', hint: 'The quiet tunes in the background', icon: 'play', colour: '#f6cf6b' },
    {
      id: 'camera',
      name: 'Camera and microphone helpers',
      hint: 'For practising signs, Safety watch and hearing a child cry',
      icon: 'eye',
      colour: '#c3b1e8',
    },
    ...signs.slice(1),
  ];
};
const mb = (n: number): string => (n < 1e6 ? '1 MB' : `${Math.round(n / 1e6)} MB`);

type State = Record<string, Kept>;

export function OfflineTab() {
  const list = things();
  const [kept, setKept] = useState<State | null>(null);
  const [part, setPart] = useState<Record<string, number>>({});
  const [used, setUsed] = useState<number | null>(null);
  const [wait, setWait] = useState(cloudWaiting());
  const [away, setAway] = useState(!navigator.onLine || cloudAway());
  const [offer, setOffer] = useState(!!install.offer);
  const stops = useRef(new Map<string, AbortController>());
  const ids = ['core', 'learn', ...list.map(x => x.id)].join();

  const refresh = useCallback(async () => {
    const all = await Promise.all(ids.split(',').map(async p => [p, await look(p as Pack)] as const));
    setKept(Object.fromEntries(all));
    setUsed(await space());
  }, [ids]);

  useEffect(() => {
    if (!canKeep()) return;
    const again = () => {
      setWait(cloudWaiting());
      setAway(!navigator.onLine || cloudAway());
      setOffer(!!install.offer);
      void refresh();
    };
    const events = ['packs:change', 'sync:change', 'net:change', 'online', 'offline'];
    events.forEach(e => addEventListener(e, again));
    queueMicrotask(again);
    return () => events.forEach(e => removeEventListener(e, again));
  }, [refresh]);

  async function pack(id: Pack) {
    const stop = new AbortController();
    stops.current.set(id, stop);
    choose(id, true);
    holdOn();
    setPart(p => ({ ...p, [id]: 0.02 }));
    try {
      await save(id, { signal: stop.signal, onStep: v => setPart(p => ({ ...p, [id]: v })) });
    } catch {
      if (!stop.signal.aborted)
        toast(navigator.onLine ? t('That stopped half-way. Press again to go on.') : t('There is no internet connection right now.'));
    }
    stops.current.delete(id);
    setPart(p => Object.fromEntries(Object.entries(p).filter(([k]) => k !== id)));
    await refresh();
  }
  async function unpack(id: Pack) {
    stops.current.get(id)?.abort();
    choose(id, false);
    await remove(id);
    await refresh();
  }

  if (!canKeep())
    return (
      <div className="card fx-stack">
        <h2>{t('Learn without internet')}</h2>
        <p>{t('This browser cannot keep lessons on the device. Try Chrome, Edge or Safari, and not in a private window.')}</p>
      </div>
    );

  const base = kept && (['core', 'learn'] as const).map(k => kept[k]!),
    ready = !!base && base.every(k => k.all > 0 && !k.left),
    baseSize = base ? base.reduce((n, k) => n + k.size, 0) : 0,
    has = (id: Pack) => !!kept?.[id] && kept[id].all > 0 && !kept[id].left,
    packed = list.filter(x => has(x.id) || part[x.id] !== undefined);

  return (
    <div className="off-tab">
      <section className="card off-trip">
        <div className="off-say">
          <h2>{t('Pack for a trip')}</h2>
          <p>
            {t(
              'In the car, on a plane or anywhere without internet, your child can go on learning. Stars and progress are saved on this device and sent to your account later.',
            )}
          </p>
          {wait > 0 && (
            <p className="off-wait">
              <Icon name="cloud" size={18} />
              <span>{away ? t('Some learning is waiting for the internet.') : t('Some learning is being sent to your account.')}</span>
              {!away && cloud() && (
                <button className="btn sm" onClick={() => void cloudSend()}>
                  {t('Send now')}
                </button>
              )}
            </p>
          )}
        </div>
        <div
          className="off-case"
          role="img"
          aria-label={t('In the suitcase: {list}', { list: [t('Lessons and stories'), ...packed.map(x => t(x.name))].join(', ') })}
        >
          <div className="off-lid" />
          <div className="off-in">
            {[...packed].reverse().map(x => (
              <i key={x.id} style={{ '--c': x.colour, '--p': part[x.id] ?? 1 } as CSSProperties}>
                <Icon name={x.icon} size={15} />
                <span>{t(x.name)}</span>
              </i>
            ))}
            <i className={ready ? '' : 'soft'} style={{ '--c': 'var(--mint, #cfe9d8)', '--p': 1 } as CSSProperties}>
              <Icon name="book" size={15} />
              <span>{t('Lessons and stories')}</span>
            </i>
          </div>
        </div>
      </section>

      <section className="card off-list">
        <Row
          name={t('Lessons and stories')}
          hint={ready ? t('Always packed, together with 3D World and 3D Journey') : t('Being packed by itself while you use the app')}
          icon="book"
          size={baseSize}
          state={ready ? 'always' : 'soon'}
        />
        {list.map(x => (
          <Row
            key={x.id}
            name={t(x.name)}
            hint={t(x.hint)}
            icon={x.icon}
            size={kept?.[x.id]?.size ?? 0}
            part={part[x.id]}
            state={part[x.id] !== undefined ? 'going' : has(x.id) ? 'in' : 'out'}
            half={chosen().includes(x.id) && !!kept?.[x.id]?.got}
            onPack={() => void pack(x.id)}
            onStop={() => stops.current.get(x.id)?.abort()}
            onUnpack={() => void unpack(x.id)}
          />
        ))}
        {used !== null && (
          <p className="fx-small">{t('LahLahLearn uses {n} on this device. Use Wi-Fi for the bigger things.', { n: mb(used) })}</p>
        )}
      </section>

      <section className="card fx-stack">
        <h2>{t('Put LahLahLearn on the home screen')}</h2>
        {matchMedia('(display-mode: standalone)').matches ? (
          <p>{t('Done. You opened it from there.')}</p>
        ) : offer ? (
          <>
            <p>{t('It opens like any other app, without the browser around it.')}</p>
            <button
              className="btn pri"
              onClick={() => {
                const o = install.offer;
                install.offer = null;
                void o?.prompt().then(() => setOffer(false));
              }}
            >
              <Icon name="phone" size={17} /> {t('Add to home screen')}
            </button>
          </>
        ) : (
          <ul className="off-how">
            <li>{t('iPhone and iPad: open this page in Safari, press Share, then “Add to Home Screen”.')}</li>
            <li>{t('Android: open the menu of your browser, then “Add to home screen” or “Install app”.')}</li>
            <li>{t('Mac and Windows: Chrome and Edge show an install button at the end of the address bar.')}</li>
          </ul>
        )}
      </section>

      <section className="card flat fx-stack">
        <h2>{t('These still need the internet')}</h2>
        <ul className="off-how">
          <li>{t('Free questions to Pip. Without internet, Pip gives simple answers.')}</li>
          <li>{t('Friends, messages, school news and the world challenge')}</li>
          <li>{t('Clips from other channels, and the map of places')}</li>
          <li>{t('Logging in on a new device')}</li>
        </ul>
      </section>
    </div>
  );
}

function Row(p: {
  name: string;
  hint: string;
  icon: string;
  size: number;
  state: 'always' | 'soon' | 'in' | 'out' | 'going';
  part?: number;
  half?: boolean;
  onPack?: () => void;
  onStop?: () => void;
  onUnpack?: () => void;
}) {
  return (
    <div className="off-row">
      <Icon name={p.icon} size={20} />
      <div>
        <b>{p.name}</b>
        <small>{p.hint}</small>
        {p.state === 'going' && <progress value={p.part ?? 0} max={1} aria-label={p.name} />}
      </div>
      <em>{p.size ? mb(p.size) : ''}</em>
      {p.state === 'always' || p.state === 'in' ? (
        <span className="off-ok">
          <Icon name="check" size={16} /> {t('Packed')}
          {p.state === 'in' && (
            <button className="btn sm ghost off-un" onClick={p.onUnpack} aria-label={t('Take out {name}', { name: p.name })}>
              <Icon name="x" size={15} />
            </button>
          )}
        </span>
      ) : p.state === 'soon' ? (
        <span className="off-ok soft">{t('Packing')}</span>
      ) : p.state === 'going' ? (
        <button className="btn sm" onClick={p.onStop}>
          {t('Stop')}
        </button>
      ) : (
        <button className="btn sm pri" onClick={p.onPack} disabled={!p.size}>
          {p.half ? t('Go on') : t('Pack')}
        </button>
      )}
    </div>
  );
}

let leave: (() => void) | null = null;
/** Drawn inside the settings panel of the first version of the app. */
export function show(box: HTMLElement): void {
  leave?.();
  box.innerHTML = '';
  leave = mountIn(box, <OfflineTab />);
}
