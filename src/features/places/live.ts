/* More places from OpenStreetMap, asked for only when somebody presses the button. OpenStreetMap gets a rough
   position (about one kilometre) and nothing else. Anyone can edit that map, so these places are marked as not checked. */
import type { Help, Place, Spot } from './data';

const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

export interface Element {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const KINDS: Record<string, Help> = {
  speech_therapist: 'speech',
  occupational_therapist: 'ot',
  physiotherapist: 'physio',
  psychotherapist: 'psych',
  counselling: 'psych',
  audiologist: 'assess',
};

export function query(lat: number, lon: number, metres: number): string {
  const near = `(around:${metres},${lat.toFixed(2)},${lon.toFixed(2)})`;
  return `[out:json][timeout:20];(${[
    `nwr["healthcare"~"^(speech_therapist|occupational_therapist|physiotherapist|psychotherapist|rehabilitation|audiologist|counselling)$"]["name"]${near};`,
    `nwr["social_facility:for"~"disabled|child"]["name"]${near};`,
    `nwr["name"~"autis|speech therap|occupational therap|terapi|dalam komuniti|special needs|dyslexia|disleksia|down syndrome|spastic",i]${near};`,
    `nwr["amenity"="hospital"]["name"]${near};`,
  ].join('')});out center tags 60;`;
}

export function toPlaces(els: Element[]): Place[] {
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const e of els) {
    const g = e.tags ?? {},
      name = g['name:en'] || g.name,
      at = e.center ?? (e.lat !== undefined && e.lon !== undefined ? { lat: e.lat, lon: e.lon } : null);
    if (!name || !at || seen.has(name.toLowerCase())) continue;
    // food, shops and massage parlours can have "therapy" in their names too
    if (
      /massage|spa\b|reflexolog|beauty|hair|restaurant|cafe/i.test(name) ||
      g.shop ||
      g.leisure === 'spa' ||
      g.amenity === 'restaurant' ||
      g.amenity === 'cafe'
    )
      continue;
    seen.add(name.toLowerCase());
    const word = /speech/i.test(name) ? 'speech' : /occupational/i.test(name) ? 'ot' : KINDS[g.healthcare ?? ''];
    out.push({
      id: e.type + e.id,
      name,
      kind: 'live',
      runs:
        g['operator:type'] === 'government' || g['operator:type'] === 'public'
          ? 'gov'
          : g['operator:type'] === 'private'
            ? 'private'
            : g['operator:type'] === 'ngo'
              ? 'charity'
              : null,
      state: g['addr:state'] ?? '',
      address: [g['addr:housenumber'], g['addr:street'], g['addr:postcode'], g['addr:city']].filter(Boolean).join(' '),
      phone: g.phone ?? g['contact:phone'],
      web: [g.website, g['contact:website']].find(w => w?.startsWith('http')),
      hours: g.opening_hours,
      help: word ? [word] : [],
      lat: at.lat,
      lon: at.lon,
      sources: [{ who: 'OpenStreetMap', url: `https://www.openstreetmap.org/${e.type}/${e.id}` }],
    });
  }
  return out;
}

export async function more(at: Spot, kmAround = 12): Promise<Place[]> {
  let last: unknown;
  for (const url of SERVERS) {
    const stop = new AbortController();
    const clock = setTimeout(() => stop.abort(), 22000);
    try {
      const r = await fetch(url, {
        method: 'POST',
        body: new URLSearchParams({ data: query(at.lat, at.lon, kmAround * 1000) }),
        signal: stop.signal,
      });
      if (!r.ok) throw new Error('busy ' + r.status);
      return toPlaces(((await r.json()) as { elements: Element[] }).elements);
    } catch (e) {
      last = e;
    } finally {
      clearTimeout(clock);
    }
  }
  throw last;
}
