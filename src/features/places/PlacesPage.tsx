import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { go, signedIn, store, toast } from '../kit/app';
import { friendly } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import { useLoad } from '../kit/load';
import { Dialog, Empty, Icon } from '../kit/ui';
import { openGrown } from '../grownups/frame';
import {
  directions,
  type Filter,
  findSpot,
  type Found,
  type Help,
  type Kind,
  loadClinics,
  loadPlaces,
  NO_FILTER,
  type Place,
  type Runs,
  search,
  type Spot,
  tel,
  type Type,
} from './data';
import { more } from './live';
import './places.css';
import './strings';

const MapView = lazy(() => import('./MapView').then(m => ({ default: m.MapView })));

const KINDS: { id: Kind; name: string }[] = [
  { id: 'hospital', name: 'Hospital' },
  { id: 'autism', name: 'Autism centre' },
  { id: 'down', name: 'Down syndrome centre' },
  { id: 'learning', name: 'Dyslexia centre' },
  { id: 'mind', name: 'Mental health centre' },
  { id: 'clinic', name: 'Government clinic' },
  { id: 'live', name: 'From the live map' },
];
const RUNS: { id: Runs; name: string }[] = [
  { id: 'gov', name: 'Government' },
  { id: 'private', name: 'Private' },
  { id: 'charity', name: 'Charity' },
];
const HELPS: { id: Help; name: string }[] = [
  { id: 'assess', name: 'Check-ups and assessment' },
  { id: 'speech', name: 'Speech and language' },
  { id: 'ot', name: 'Everyday skills (occupational therapy)' },
  { id: 'physio', name: 'Movement (physiotherapy)' },
  { id: 'early', name: 'Early learning programme' },
  { id: 'psych', name: 'Feelings and behaviour (psychology)' },
  { id: 'learn', name: 'Reading and learning help' },
  { id: 'work', name: 'Work skills for teenagers' },
];
const ABOUT: Record<Type, string> = {
  spec: 'A government hospital with specialist doctors. Ask for the children’s clinic (paediatrics). They can check your child and send you on to therapy.',
  teach: 'A teaching hospital. Ask for the children’s clinic (paediatrics). They can check your child and send you on to therapy.',
  child: 'A hospital for women and children. Ask for the children’s clinic (paediatrics).',
  district: 'A district hospital without specialists. They can see your child first and send you to a bigger one.',
  mind: 'A hospital for mental health. Ask what they offer for children and teenagers.',
  rehab: 'A rehabilitation hospital with physiotherapy and occupational therapy. Ask from which age they see children.',
  private: 'A private hospital. Ask for a children’s doctor (paediatrician), and what a first visit costs.',
};
const DISTANCES = [10, 25, 50, 100];
const ASK = [
  'Do you see children of this age?',
  'Do we need a letter from a doctor first?',
  'How long is the wait for a first visit?',
  'What does the first visit cost?',
  'Which languages do you speak?',
  'Can my child see the room before the visit?',
];
const nameOf = <T extends string>(list: { id: T; name: string }[], id: T): string => t(list.find(x => x.id === id)!.name);
const far = (n: number, rough?: boolean): string =>
  rough ? (n < 5 ? t('under 5 km') : t('about {n} km', { n: Math.round(n / 5) * 5 })) : n < 1 ? t('under 1 km') : `${Math.round(n)} km`;

function PlacesPage() {
  const data = useLoad(loadPlaces, 'places');
  const [clinics, setClinics] = useState<Place[]>([]);
  const [f, setF] = useState<Filter>(NO_FILTER);
  const [from, setFrom] = useState<Spot | null>(() => store.get<Spot | null>('ll.spot', null));
  const [saved, setSaved] = useState<string[]>(() => store.get<string[]>('ll.places', []));
  const [extra, setExtra] = useState<Place[]>([]);
  const [open, setOpen] = useState('');
  const [show, setShow] = useState(12);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [wide] = useState(() => matchMedia('(min-width: 981px)').matches);
  const rows = useRef<HTMLUListElement>(null);

  // the long list of clinics is fetched when it is of use: once there is a place to start from, or when it is asked for
  useEffect(() => {
    if ((from || f.kind === 'clinic') && !clinics.length)
      loadClinics()
        .then(setClinics)
        .catch(() => undefined);
  }, [from, f.kind, clinics.length]);
  const first = useMemo(
    () => (from && clinics.length && !f.kind && !f.saved ? search(clinics, NO_FILTER, from, [])[0] : undefined),
    [clinics, from, f.kind, f.saved],
  );

  const found = useMemo(() => {
    if (f.kind === 'clinic') return search(clinics, f, from, saved);
    const own = [...(data.data?.places ?? []), ...(f.saved ? clinics.filter(c => saved.includes(c.name)) : [])];
    const names = new Set(own.map(p => p.name.toLowerCase()));
    return search([...own, ...extra.filter(p => !names.has(p.name.toLowerCase()))], f, from, saved);
  }, [data.data, clinics, extra, f, from, saved]);
  const nearest = found.find(x => x.place.kind !== 'live')?.km ?? null;
  const abroad = !!from && nearest !== null && nearest > 250;

  const start = (s: Spot | null) => {
    setFrom(s);
    setExtra([]);
    setOpen('');
    setShow(12);
    store.set('ll.spot', s);
  };
  const pick = useCallback((id: string) => setOpen(id), []);
  useEffect(() => {
    if (!open) return;
    const i = found.findIndex(x => x.place.id === open);
    const n = requestAnimationFrame(() => {
      if (i >= show) setShow(i + 4);
      requestAnimationFrame(() =>
        rows.current?.querySelector('[data-open="true"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
      );
    });
    return () => cancelAnimationFrame(n);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when another place is opened
  }, [open]);

  const look = async () => {
    if (!from) return;
    setBusy(true);
    try {
      const got = await more(from);
      setExtra(got);
      toast(got.length ? t('{n} more places found', { n: got.length }) : t('The live map has nothing more here.'));
    } catch (e) {
      toast(navigator.onLine ? t('The live map is busy. Please try again in a minute.') : friendly(e));
    }
    setBusy(false);
  };
  const keep = (name: string) => {
    const next = saved.includes(name) ? saved.filter(x => x !== name) : [...saved, name];
    setSaved(next);
    store.set('ll.places', next);
  };
  const on = Object.entries(f).filter(([, v]) => v).length;
  const map = (
    <Suspense fallback={<div className="pl-map" />}>
      <MapView found={found} from={from} open={open} onOpen={pick} />
    </Suspense>
  );

  return (
    <>
      <Where from={from} onStart={start} />
      <div className="pl-filters" role="group" aria-label={t('Filters')}>
        <Choose
          label={t('Kind of place')}
          any={t('Every kind of place')}
          value={f.kind}
          list={KINDS.filter(k => k.id !== 'live' || extra.length)}
          onChange={kind => setF({ ...f, kind })}
        />
        <Choose label={t('Help you need')} any={t('Any help')} value={f.help} list={HELPS} onChange={help => setF({ ...f, help })} />
        <Choose label={t('Run by')} any={t('Run by anyone')} value={f.runs} list={RUNS} onChange={runs => setF({ ...f, runs })} />
        <label className={f.within ? 'on' : ''}>
          <span className="fx-sr">{t('Distance')}</span>
          <select value={f.within} disabled={!from} onChange={e => setF({ ...f, within: Number(e.target.value) })}>
            <option value={0}>{from ? t('Any distance') : t('Distance: choose a place first')}</option>
            {DISTANCES.map(d => (
              <option key={d} value={d}>
                {t('Within {n} km', { n: d })}
              </option>
            ))}
          </select>
        </label>
        <button aria-pressed={f.saved} onClick={() => setF({ ...f, saved: !f.saved })}>
          <Icon name="heart" size={16} /> {t('Saved')}
        </button>
        {on > 0 && (
          <button className="clear" onClick={() => setF(NO_FILTER)}>
            {t('Clear')}
          </button>
        )}
      </div>
      {!wide && (
        <div className="pl-switch" role="radiogroup" aria-label={t('Show as')}>
          <button role="radio" aria-checked={view === 'list'} onClick={() => setView('list')}>
            {t('List')}
          </button>
          <button role="radio" aria-checked={view === 'map'} onClick={() => setView('map')}>
            {t('Map')}
          </button>
        </div>
      )}
      {data.err && (
        <div className="fx-note" role="alert">
          <b>{data.err}</b>
          <button className="btn sm" onClick={() => void data.again()}>
            {t('Try again')}
          </button>
        </div>
      )}
      <div className="pl-two">
        {(wide || view === 'list' || open) && (
          <div className="pl-side">
            <p className="pl-count" aria-live="polite">
              {data.data && (found.length === 1 ? t('1 place') : t('{n} places', { n: found.length }))}
              {from && ' · ' + t('nearest first, from {place}', { place: from.label })}
            </p>
            {abroad && (
              <div className="fx-note">
                <b>{t('Our own list covers Malaysia so far.')}</b>
                <span>{t('For where you are, look on the live map below.')}</span>
              </div>
            )}
            {data.data && !found.length && (
              <Empty
                title={t('Nothing fits all of that')}
                action={
                  <button className="btn sm" onClick={() => setF(NO_FILTER)}>
                    {t('Clear the filters')}
                  </button>
                }
              >
                {t('Try a longer distance or another kind of help.')}
              </Empty>
            )}
            {first && first.km! < 60 && (
              <section className="pl-first" aria-label={t('A good first step')}>
                <small>{t('A good first step')}</small>
                <b>{first.place.name}</b>
                <p>
                  {t('Your nearest government clinic, {far}. They check how children grow and develop, and can send you to a hospital.', {
                    far: far(first.km!),
                  })}
                </p>
                <Reach p={first.place} />
              </section>
            )}
            <ul ref={rows} className="pl-list">
              {(!wide && view === 'map' ? found.filter(x => x.place.id === open) : found.slice(0, show)).map(x => (
                <Row
                  key={x.place.id}
                  x={x}
                  open={x.place.id === open}
                  saved={saved.includes(x.place.name)}
                  help={f.help}
                  onOpen={() => setOpen(open === x.place.id ? '' : x.place.id)}
                  onKeep={() => keep(x.place.name)}
                  onAsk={() => setAsk(true)}
                />
              ))}
            </ul>
            {found.length > show && view === 'list' && (
              <button className="btn" onClick={() => setShow(show + 12)}>
                {t('Show more')}
              </button>
            )}
            {from && (
              <div className="pl-live">
                <button className="btn" disabled={busy} onClick={() => void look()}>
                  <Icon name="search" size={17} /> {busy ? t('Looking') : t('Look for more on the live map')}
                </button>
                <p className="fx-small">
                  {t(
                    'This asks OpenStreetMap for therapy places within 12 km. It gets your rough position and nothing else. We have not checked what it finds.',
                  )}
                </p>
              </div>
            )}
          </div>
        )}
        {(wide || view === 'map') && <div className="pl-right">{map}</div>}
      </div>
      <div className="gu-example">
        <p>
          <b>{t('Prefer to write first?')}</b> {t('In Messages you can invite your own therapist or ask one who works online.')}
        </p>
        <button className="btn sm" onClick={() => go(signedIn() ? 'chat-online' : 'chat')}>
          {t('Therapists online')}
        </button>
      </div>
      {data.data && (
        <p className="fx-small pl-note">
          {t(
            'Call before you go. Addresses and phone numbers come from the Ministry of Health’s open data and the pages named with each place, read on {day}. Where only the postcode is known, the distance says “about”. No place pays to be here.',
            {
              day: new Date(data.data.checked + 'T12:00:00').toLocaleDateString(locale(), {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }),
            },
          )}
        </p>
      )}
      {ask && (
        <Dialog label={t('Good questions for the phone')} onClose={() => setAsk(false)}>
          <h2>{t('Good questions for the phone')}</h2>
          <ol className="pl-ask">
            {ASK.map(q => (
              <li key={q}>{t(q)}</li>
            ))}
          </ol>
        </Dialog>
      )}
    </>
  );
}

function Choose<T extends string>({
  label,
  any,
  value,
  list,
  onChange,
}: {
  label: string;
  any: string;
  value: T | '';
  list: { id: T; name: string }[];
  onChange: (v: T | '') => void;
}) {
  return (
    <label className={value ? 'on' : ''}>
      <span className="fx-sr">{label}</span>
      <select value={value} onChange={e => onChange(e.target.value as T | '')}>
        <option value="">{any}</option>
        {list.map(x => (
          <option key={x.id} value={x.id}>
            {t(x.name)}
          </option>
        ))}
      </select>
    </label>
  );
}

/* ---------- where to start from ---------- */

function Where({ from, onStart }: { from: Spot | null; onStart: (s: Spot | null) => void }) {
  const [text, setText] = useState(from?.label ?? '');
  const [hits, setHits] = useState<Spot[]>([]);
  const [at, setAt] = useState(0);
  const [asking, setAsking] = useState(false);
  const type = async (x: string) => {
    setText(x);
    setAt(0);
    try {
      setHits(await findSpot(x));
    } catch {
      setHits([]);
    }
  };
  const choose = (s: Spot) => {
    setText(s.label);
    setHits([]);
    onStart(s);
  };
  const here = () => {
    if (!('geolocation' in navigator)) return toast(t('This device cannot tell where it is. Type your town.'));
    setAsking(true);
    navigator.geolocation.getCurrentPosition(
      p => {
        setAsking(false);
        // two decimals are about a kilometre: enough to sort a list, and all that is kept on this device
        choose({
          lat: Math.round(p.coords.latitude * 100) / 100,
          lon: Math.round(p.coords.longitude * 100) / 100,
          label: t('where you are'),
        });
      },
      e => {
        setAsking(false);
        toast(
          e.code === 1
            ? t('Location is switched off for this site. Type your town or postcode.')
            : t('Your position could not be found. Type your town or postcode.'),
        );
      },
      { maximumAge: 600000, timeout: 12000 },
    );
  };
  return (
    <form
      className="pl-where"
      onSubmit={e => {
        e.preventDefault();
        if (hits[at]) choose(hits[at]);
      }}
    >
      <div className="pl-box">
        <Icon name="pin" size={19} />
        <input
          value={text}
          role="combobox"
          aria-expanded={hits.length > 0}
          aria-controls="pl-hits"
          aria-autocomplete="list"
          aria-label={t('Your town or postcode')}
          placeholder={t('Your town or postcode')}
          autoComplete="off"
          onChange={e => void type(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setAt(Math.min(hits.length - 1, at + 1));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setAt(Math.max(0, at - 1));
            }
            if (e.key === 'Escape') setHits([]);
          }}
        />
        {from && (
          <button
            type="button"
            className="pl-x"
            aria-label={t('Clear')}
            onClick={() => {
              setText('');
              setHits([]);
              onStart(null);
            }}
          >
            <Icon name="x" size={15} />
          </button>
        )}
        {hits.length > 0 && (
          <ul id="pl-hits" role="listbox">
            {hits.map((h, i) => (
              <li key={h.label} role="option" aria-selected={i === at} onPointerDown={e => (e.preventDefault(), choose(h))}>
                {h.label}
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="button" className="btn pri" disabled={asking} onClick={here}>
        <Icon name="compass" size={18} /> {asking ? t('Looking') : t('Near me')}
      </button>
    </form>
  );
}

/* ---------- one place ---------- */

function Row(props: {
  x: Found;
  open: boolean;
  saved: boolean;
  help: Help | '';
  onOpen: () => void;
  onKeep: () => void;
  onAsk: () => void;
}) {
  const { x, open, saved, help, onOpen, onKeep, onAsk } = props;
  const p = x.place;
  return (
    <li className={open ? 'open' : ''} data-open={open}>
      <button className="pl-head" aria-expanded={open} onClick={onOpen}>
        <span>
          <b>{p.name}</b>
          <small>
            {nameOf(KINDS, p.kind)}
            {p.runs && ', ' + nameOf(RUNS, p.runs).toLowerCase()}
            {p.state && ' · ' + t(p.state)}
          </small>
        </span>
        {x.km !== null && <em>{far(x.km, p.rough)}</em>}
      </button>
      {x.ask && help && <p className="pl-maybe">{t('Ask if they offer this: {help}', { help: nameOf(HELPS, help) })}</p>}
      {open && (
        <div className="pl-more">
          {p.address && <p>{p.address}</p>}
          <p>
            {p.type
              ? t(ABOUT[p.type])
              : p.kind === 'mind'
                ? t('A community mental health centre of the Ministry of Health. Ask what they offer for children and parents.')
                : p.kind === 'clinic'
                  ? t('Doctors and nurses here check how children grow and develop, and can send you to a hospital.')
                  : p.help.map(h => nameOf(HELPS, h)).join(', ')}
          </p>
          {p.hours && (
            <p>
              <Icon name="clock" size={15} /> {p.hours}
            </p>
          )}
          <div className="fx-row">
            <Reach p={p} />
            {p.email && (
              <a className="btn sm" href={'mailto:' + p.email}>
                <Icon name="mail" size={16} /> {t('Email')}
              </a>
            )}
            {p.web && (
              <a className="btn sm" href={p.web} target="_blank" rel="noopener noreferrer">
                {t('Website')}
              </a>
            )}
            <button className="btn sm" aria-pressed={saved} onClick={onKeep}>
              <Icon name="heart" size={16} /> {saved ? t('Saved') : t('Save')}
            </button>
            <button className="btn sm ghost" onClick={onAsk}>
              {t('What to ask')}
            </button>
          </div>
          <p className="fx-small">
            {p.kind === 'live' ? t('Not checked by us. From') : t('From')}{' '}
            {p.sources.map((s, i) => (
              <span key={s.url}>
                {i > 0 && ', '}
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.who}
                </a>
              </span>
            ))}
          </p>
        </div>
      )}
    </li>
  );
}

function Reach({ p }: { p: Place }) {
  return (
    <span className="fx-row">
      {p.phone && (
        <a className="btn pri sm" href={tel(p.phone)}>
          <Icon name="phone" size={16} /> {p.phone}
        </a>
      )}
      <a className="btn sm" href={directions(p)} target="_blank" rel="noopener noreferrer">
        <Icon name="compass" size={16} /> {t('Directions')}
      </a>
    </span>
  );
}

export function open(): void {
  openGrown(
    'places',
    t('Find help'),
    t('Real hospitals, clinics and centres for check-ups, therapy and learning support.'),
    <PlacesPage />,
  );
}
