/* Real hospitals, centres and clinics, and the sums behind "near you". The lists are in public/assets/places.
   Government places come from the open data of the Ministry of Health Malaysia, the others from the public pages
   named with each place. Nothing here is invented. */

export type Kind = 'hospital' | 'autism' | 'down' | 'learning' | 'mind' | 'clinic' | 'live';
/** what kind of hospital: with specialist doctors, teaching, for children, small district, mental health, rehabilitation, private */
export type Type = 'spec' | 'teach' | 'child' | 'district' | 'mind' | 'rehab' | 'private';
export type Runs = 'gov' | 'private' | 'charity';
export type Help = 'assess' | 'speech' | 'ot' | 'physio' | 'early' | 'psych' | 'learn' | 'work';

export interface Place {
  id: string;
  name: string;
  kind: Kind;
  type?: Type;
  runs: Runs | null;
  state: string;
  address: string;
  phone?: string;
  email?: string;
  web?: string;
  hours?: string;
  help: Help[];
  lat: number;
  lon: number;
  /** the position is only the middle of its postcode */
  rough?: boolean;
  sources: { who: string; url: string }[];
}
export interface Spot {
  lat: number;
  lon: number;
  label: string;
}
export interface Filter {
  kind: Kind | '';
  runs: Runs | '';
  help: Help | '';
  within: number;
  saved: boolean;
}
export const NO_FILTER: Filter = { kind: '', runs: '', help: '', within: 0, saved: false };

interface Raw {
  checked: string;
  sources: Record<string, [string, string]>;
  places: {
    n: string;
    k: Kind;
    t?: Type;
    s: Runs;
    st: string;
    a: string;
    p?: string;
    e?: string;
    h?: string;
    sv: Help[];
    y: number;
    x: number;
    ap?: 1;
    src: string[];
  }[];
}
interface RawClinics {
  source: [string, string];
  states: string[];
  clinics: [name: string, address: string, phone: string | 0, lat: number, lon: number, state: number][];
}
interface Codes {
  towns: string[];
  codes: Record<string, [town: number, lat: number, lon: number]>;
}

const json = async <T>(file: string): Promise<T> => {
  const r = await fetch('assets/places/' + file);
  if (!r.ok) throw new Error('network ' + r.status);
  return (await r.json()) as T;
};

let list: Promise<{ checked: string; places: Place[] }> | null = null;
export function loadPlaces(): Promise<{ checked: string; places: Place[] }> {
  list ??= json<Raw>('my.json')
    .then(d => ({
      checked: d.checked,
      places: d.places.map((p, i) => ({
        id: 'p' + i,
        name: p.n,
        kind: p.k,
        type: p.t,
        runs: p.s,
        state: p.st,
        address: p.a,
        phone: p.p,
        email: p.e,
        hours: p.h,
        help: p.sv,
        lat: p.y,
        lon: p.x,
        rough: !!p.ap,
        sources: p.src.map(s => ({ who: d.sources[s]![0], url: d.sources[s]![1] })),
      })),
    }))
    .catch(e => {
      list = null;
      throw e;
    });
  return list;
}

let clinics: Promise<Place[]> | null = null;
/** Every government clinic in the country: a good first step, and usually the nearest one. */
export function loadClinics(): Promise<Place[]> {
  clinics ??= json<RawClinics>('my-clinics.json')
    .then(d =>
      d.clinics.map(([name, address, phone, lat, lon, state], i) => ({
        id: 'c' + i,
        name,
        kind: 'clinic' as const,
        runs: 'gov' as const,
        state: d.states[state]!,
        address,
        phone: phone || undefined,
        help: ['assess' as const],
        lat,
        lon,
        sources: [{ who: d.source[0], url: d.source[1] }],
      })),
    )
    .catch(e => {
      clinics = null;
      throw e;
    });
  return clinics;
}

let codes: Promise<Codes> | null = null;
/** Towns and postcodes that fit what someone types. All on this device: nothing is sent anywhere. */
export async function findSpot(text: string, max = 6): Promise<Spot[]> {
  codes ??= json<Codes>('my-postcodes.json').catch(e => {
    codes = null;
    throw e;
  });
  const d = await codes;
  const q = text.trim().toLowerCase();
  if (q.length < 2) return [];
  if (/^\d+$/.test(q))
    return Object.entries(d.codes)
      .filter(([c]) => c.startsWith(q))
      .slice(0, max)
      .map(([c, [i, lat, lon]]) => ({ lat, lon, label: `${c} ${d.towns[i]!}` }));
  const hits = d.towns
    .map((name, i) => ({ name, i, at: name.toLowerCase().indexOf(q) }))
    .filter(x => x.at >= 0)
    .sort((a, b) => a.at - b.at || a.name.length - b.name.length)
    .slice(0, max);
  return hits.flatMap(h => {
    const all = Object.values(d.codes).filter(c => c[0] === h.i);
    if (!all.length) return [];
    return [{ lat: all.reduce((s, c) => s + c[1], 0) / all.length, lon: all.reduce((s, c) => s + c[2], 0) / all.length, label: h.name }];
  });
}

/** Kilometres between two points on the globe */
export function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Does a place offer this help? A hospital that does not say so is worth a phone call. */
export function offers(p: Place, help: Help): 'yes' | 'ask' | 'no' {
  if (p.help.includes(help)) return 'yes';
  if (p.kind === 'live') return 'ask';
  return (p.kind === 'hospital' || p.kind === 'clinic') && ['assess', 'speech', 'ot', 'physio', 'psych'].includes(help) ? 'ask' : 'no';
}

export interface Found {
  place: Place;
  km: number | null;
  ask: boolean;
}
export function search(places: readonly Place[], f: Filter, from: Spot | null, saved: readonly string[]): Found[] {
  const out: Found[] = [];
  for (const place of places) {
    if (f.kind && place.kind !== f.kind) continue;
    if (f.runs && place.runs !== f.runs) continue;
    if (f.saved && !saved.includes(place.name)) continue;
    const has = f.help ? offers(place, f.help) : 'yes';
    if (has === 'no') continue;
    const far = from ? km(from, place) : null;
    if (far !== null && f.within && far > f.within) continue;
    out.push({ place, km: far, ask: has === 'ask' });
  }
  return out.sort(
    (a, b) =>
      Number(a.ask) - Number(b.ask) ||
      (a.km ?? 0) - (b.km ?? 0) ||
      a.place.state.localeCompare(b.place.state) ||
      a.place.name.localeCompare(b.place.name),
  );
}

/** Directions by name and address, so the map app finds the building itself. */
export const directions = (p: Place): string =>
  'https://www.google.com/maps/dir/?api=1&destination=' +
  encodeURIComponent(p.kind === 'live' ? `${p.lat},${p.lon}` : `${p.name}, ${p.address}, Malaysia`);
export const tel = (phone: string): string => {
  const d = phone.replace(/[^\d+]/g, '');
  return 'tel:' + (d.startsWith('0') ? '+60' + d.slice(1) : d);
};
