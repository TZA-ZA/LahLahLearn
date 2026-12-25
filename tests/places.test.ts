import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { directions, findSpot, km, loadClinics, loadPlaces, NO_FILTER, offers, type Place, search, tel } from '../src/features/places/data';
import { joinClose } from '../src/features/places/group';
import { query, toPlaces } from '../src/features/places/live';

let places: Place[] = [],
  clinics: Place[] = [];
beforeAll(async () => {
  vi.stubGlobal('fetch', (u: string) => Promise.resolve(new Response(readFileSync(join(__dirname, '../public', u), 'utf8'))));
  places = (await loadPlaces()).places;
  clinics = await loadClinics();
});
const sunway = { lat: 3.07, lon: 101.6, label: 'Bandar Sunway' };

describe('finding help', () => {
  it('has real places, each with an address, a source and a position in Malaysia', () => {
    expect(places.length).toBeGreaterThan(270);
    expect(clinics.length).toBeGreaterThan(1100);
    expect(new Set(places.map(p => p.name)).size).toBe(places.length);
    for (const p of [...places, ...clinics]) {
      expect(p.address.length).toBeGreaterThan(8);
      for (const s of p.sources) expect(s.url).toMatch(/^https:\/\//);
      expect(p.lat).toBeGreaterThan(0.8);
      expect(p.lat).toBeLessThan(7.5);
      expect(p.lon).toBeGreaterThan(99.5);
      expect(p.lon).toBeLessThan(119.4);
      if (p.phone) expect(p.phone).toMatch(/^0\d{1,2}-\d{3,4} \d{3,4}$/);
      if (p.runs === 'gov') expect(p.rough ?? false).toBe(false);
    }
  });
  it('sorts by distance and keeps to it', () => {
    const near = search(places, { ...NO_FILTER, within: 25 }, sunway, []);
    expect(near.length).toBeGreaterThan(15);
    expect(near.every(x => x.km! <= 25)).toBe(true);
    expect(near.map(x => x.km)).toEqual([...near.map(x => x.km)].sort((a, b) => a! - b!));
    expect(near.slice(0, 8).map(x => x.place.name)).toContain('Sunway Medical Centre');
    expect(km({ lat: 3.139, lon: 101.687 }, { lat: 5.414, lon: 100.329 })).toBeCloseTo(294, -1);
  });
  it('filters by kind, by who runs it and by help, with hospitals to ask at the end', () => {
    expect(search(places, { ...NO_FILTER, kind: 'autism' }, null, []).every(x => x.place.kind === 'autism')).toBe(true);
    expect(search(places, { ...NO_FILTER, runs: 'gov' }, null, []).every(x => x.place.runs === 'gov')).toBe(true);
    const speech = search(places, { ...NO_FILTER, help: 'speech' }, sunway, []);
    expect(speech[0]!.ask).toBe(false);
    expect(offers(speech[0]!.place, 'speech')).toBe('yes');
    expect(speech.at(-1)!.ask).toBe(true);
    const check = search(places, { ...NO_FILTER, help: 'assess' }, null, []);
    expect(check.filter(x => !x.ask).every(x => x.place.type !== 'district')).toBe(true);
    expect(search(places, { ...NO_FILTER, saved: true }, null, ['NASOM Penang']).map(x => x.place.name)).toEqual(['NASOM Penang']);
  });
  it('finds towns and postcodes on the device', async () => {
    expect((await findSpot('47500'))[0]!.label).toMatch(/^47500 /);
    expect((await findSpot('klang'))[0]!.label).toBe('Klang');
    expect(await findSpot('k')).toEqual([]);
  });
  it('makes links that phones understand', () => {
    expect(tel('03-7832 1928')).toBe('tel:+60378321928');
    expect(directions(places[0]!)).toContain(encodeURIComponent(places[0]!.name));
  });
  it('never draws two round numbers on top of each other', () => {
    const dots = Array.from({ length: 60 }, (_, i) => ({ x: (i * 37) % 260, y: (i * 53) % 190, list: [i] }));
    const got = joinClose(dots, 46);
    for (const a of got) for (const b of got) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(46);
    expect(got.flatMap(g => g.list).sort((a, b) => a - b)).toEqual(dots.map((_, i) => i));
    expect(joinClose([{ x: 0, y: 0, list: ['a'] }], 46)).toEqual([{ x: 0, y: 0, list: ['a'] }]);
  });
  it('asks the live map with a rough position and leaves out spas', () => {
    expect(query(3.07391, 101.60711, 12000)).toContain('(around:12000,3.07,101.61)');
    const got = toPlaces([
      {
        type: 'node',
        id: 1,
        lat: 3,
        lon: 101,
        tags: { name: 'Bright Speech Therapy', healthcare: 'speech_therapist', phone: '+60 3 1234' },
      },
      { type: 'node', id: 2, lat: 3, lon: 101, tags: { name: 'Thai Massage Therapy' } },
      { type: 'way', id: 3, center: { lat: 3.1, lon: 101.1 }, tags: { name: 'Pusat Terapi Ceria', 'operator:type': 'ngo' } },
      { type: 'node', id: 4, tags: { name: 'Nowhere' } },
    ]);
    expect(got.map(p => p.name)).toEqual(['Bright Speech Therapy', 'Pusat Terapi Ceria']);
    expect(got[0]).toMatchObject({ help: ['speech'], kind: 'live' });
    expect(got[1]!.runs).toBe('charity');
  });
});
