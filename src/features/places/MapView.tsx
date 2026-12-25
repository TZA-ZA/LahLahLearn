import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { icon, REDUCED } from '../kit/app';
import { t } from '../kit/i18n';
import type { Found, Spot } from './data';
import { joinClose, type Dot } from './group';

const HOME: L.LatLngBoundsLiteral = [
  [0.9, 99.6],
  [7.3, 119.2],
];

/** The map. Places close together are drawn as one round number that opens when it is pressed. */
export function MapView({ found, from, open, onOpen }: { found: Found[]; from: Spot | null; open: string; onOpen: (id: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pins = useRef<L.LayerGroup | null>(null);
  const me = useRef<L.Marker | null>(null);
  const now = useRef({ found, open, onOpen });
  const draw = useRef<() => void>(() => undefined);

  useEffect(() => {
    const m = L.map(host.current!, {
      zoomControl: false,
      attributionControl: true,
      fadeAnimation: !REDUCED,
      zoomAnimation: !REDUCED,
      markerZoomAnimation: !REDUCED,
    }).fitBounds(HOME);
    m.attributionControl.setPrefix(false);
    L.control.zoom({ position: 'bottomright', zoomInTitle: t('Closer'), zoomOutTitle: t('Further away') }).addTo(m);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(m);
    pins.current = L.layerGroup().addTo(m);
    map.current = m;
    draw.current = () => {
      const { found, open, onOpen } = now.current;
      const z = m.getZoom(),
        cell = z >= 13 ? 1 : 52;
      const groups = new Map<string, Dot<Found>>();
      const same = new Map<string, number>();
      // only what is on the screen, so that a thousand clinics stay quick
      const seen = m.getBounds().pad(0.4);
      for (const f of found) {
        let { lat, lon } = f.place;
        if (z > 8 && !seen.contains([lat, lon])) continue;
        // several places share a postcode: set them around it so each one can be pressed
        const k = lat + ',' + lon,
          n = same.get(k) ?? 0;
        same.set(k, n + 1);
        if (n && z >= 13) {
          lat += Math.sin(n * 2.4) * 0.0016 * Math.sqrt(n);
          lon += Math.cos(n * 2.4) * 0.0016 * Math.sqrt(n);
        }
        const p = m.project([lat, lon], z);
        const key = f.place.id === open ? 'open' : z >= 13 ? f.place.id : `${Math.floor(p.x / cell)}:${Math.floor(p.y / cell)}`;
        const g = groups.get(key);
        if (g) {
          g.x += p.x;
          g.y += p.y;
          g.list.push(f);
        } else groups.set(key, { x: p.x, y: p.y, list: [f] });
      }
      pins.current!.clearLayers();
      const dots = [...groups].map(([key, g]) => ({ key, x: g.x / g.list.length, y: g.y / g.list.length, list: g.list }));
      // the place that is open always keeps its own pin
      const drawn =
        z >= 13
          ? dots
          : [
              ...dots.filter(d => d.key === 'open'),
              ...joinClose<Found>(
                dots.filter(d => d.key !== 'open'),
                46,
              ),
            ];
      for (const g of drawn) {
        const n = g.list.length,
          at = m.unproject([g.x, g.y], z),
          one = g.list[0]!.place;
        const mark =
          n > 1
            ? L.marker(at, {
                title: t('{n} places', { n }),
                icon: L.divIcon({ className: 'pl-many', html: `<b>${n}</b>`, iconSize: [42, 42] }),
              }).on('click', () =>
                m.fitBounds(L.latLngBounds(g.list.map(f => [f.place.lat, f.place.lon] as [number, number])).pad(0.3), {
                  maxZoom: Math.max(13, z + 2),
                }),
              )
            : L.marker(at, {
                title: one.name,
                zIndexOffset: one.id === open ? 900 : 0,
                icon: L.divIcon({
                  className: 'pl-pin k-' + one.kind + (one.id === open ? ' open' : ''),
                  html: icon(
                    one.kind === 'hospital' || one.kind === 'clinic'
                      ? 'care'
                      : one.kind === 'learning'
                        ? 'book'
                        : one.kind === 'live'
                          ? 'pin'
                          : 'heart',
                    17,
                  ),
                  iconSize: [34, 34],
                }),
              }).on('click', () => onOpen(one.id));
        mark.addTo(pins.current!);
      }
    };
    m.on('moveend', () => draw.current());
    const size = new ResizeObserver(() => m.invalidateSize());
    size.observe(host.current!);
    return () => {
      size.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    now.current = { found, open, onOpen };
    draw.current();
  }, [found, open, onOpen]);

  // look at the nearest places when a start is chosen, and at the open place when one is pressed in the list
  const near = found
    .slice(0, 6)
    .map(f => f.place.id)
    .join();
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    me.current?.remove();
    me.current = null;
    if (!from) return;
    me.current = L.marker([from.lat, from.lon], {
      title: from.label,
      interactive: false,
      icon: L.divIcon({ className: 'pl-me', iconSize: [22, 22] }),
    }).addTo(m);
    const pts = now.current.found.slice(0, 6).map(f => [f.place.lat, f.place.lon] as [number, number]);
    m.fitBounds(L.latLngBounds([[from.lat, from.lon], ...pts]).pad(0.2), { maxZoom: 13 });
  }, [from, near]);
  useEffect(() => {
    const m = map.current,
      p = now.current.found.find(f => f.place.id === open)?.place;
    if (!m || !p) return;
    if (!m.getBounds().pad(-0.12).contains([p.lat, p.lon]) || m.getZoom() < 10)
      m.flyTo([p.lat, p.lon], Math.max(12, m.getZoom()), { animate: !REDUCED, duration: 0.8 });
  }, [open]);

  return <div ref={host} className="pl-map" role="region" aria-label={t('Map of the places in the list')} />;
}
