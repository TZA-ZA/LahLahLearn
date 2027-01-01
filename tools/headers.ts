/* What a browser may do on our pages, said once. The build writes it into every page (GitHub Pages cannot send
   headers) and into dist/_headers for Netlify. A script that somebody manages to slip into a page does not run,
   and nothing can be sent to a place that is not on this list. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { OWN_SERVICES } from '../src/app/pip/services.js';

/** the database's address, read from the public settings so the two cannot drift apart */
export function backend(): string {
  const text = readFileSync(resolve(import.meta.dirname, '../public/assets/config.js'), 'utf8');
  return /supabaseUrl:\s*'(https:\/\/[^'/]+)/.exec(text)?.[1] ?? '';
}
/** where the page "Find help" looks up clinics when a family asks for it */
const LOOKUP = ['https://overpass-api.de', 'https://overpass.kumi.systems', 'https://overpass.private.coffee'];
/** our own pages on GitHub, which hold the large files of Pip's voice (src/features/live) */
const PAGES = 'https://tza-za.github.io';
const TILES = 'https://tile.openstreetmap.org';
const FILMS = 'https://www.youtube-nocookie.com';

type Rules = Record<string, string[]>;
const text = (r: Rules): string =>
  Object.entries(r)
    .map(([k, v]) => [k, ...v].join(' '))
    .join('; ');

/** pages with the app in them */
export function appPolicy(o: { header?: boolean; also?: string[] } = {}): string {
  const db = backend();
  return text({
    'default-src': ["'self'"],
    // Google's vision library is WebAssembly; nothing here turns text into code
    'script-src': ["'self'", "'wasm-unsafe-eval'"],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', TILES],
    'font-src': ["'self'"],
    'media-src': ["'self'", 'blob:', 'data:'],
    'connect-src': [
      "'self'",
      'blob:',
      'data:',
      db,
      db.replace('https:', 'wss:'),
      PAGES,
      ...LOOKUP,
      ...OWN_SERVICES,
      ...(o.also ?? []),
    ].filter(Boolean),
    'worker-src': ["'self'", 'blob:'],
    'frame-src': ["'self'", FILMS],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    // a page cannot say these two about itself; only a header can
    ...(o.header ? { 'frame-ancestors': ["'self'"], 'upgrade-insecure-requests': [] } : {}),
  });
}

/** Takes out what only helps when somebody opens the source itself instead of the finished site (see index.html). */
export const finished = (html: string): string =>
  html.replace(/\s*<!-- Only in the source\.[^>]*-->|\s*<script data-source-only>[\s\S]*?<\/script>/g, '');

/** pages that are only text: nothing runs but the switch for light and dark (public/pages.js) */
export const plainPolicy = (): string =>
  text({
    'default-src': ["'none'"],
    'script-src': ["'self'"],
    'style-src': ["'self'"],
    'img-src': ["'self'"],
    'font-src': ["'self'"],
    'base-uri': ["'none'"],
    'form-action': ["'none'"],
  });

const DAY = 86400;
/** dist/_headers, read by Netlify */
export function headersFile(): string {
  const of = (path: string, h: Record<string, string>): string =>
    path +
    '\n' +
    Object.entries(h)
      .map(([k, v]) => `  ${k}: ${v}`)
      .join('\n');
  const keep = (days: number, more = ''): Record<string, string> => ({ 'Cache-Control': `public, max-age=${days * DAY}${more}` });
  const fresh = { 'Cache-Control': 'no-cache' };
  return (
    [
      of('/*', {
        'Content-Security-Policy': appPolicy({ header: true }),
        'Strict-Transport-Security': `max-age=${730 * DAY}; includeSubDomains; preload`,
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
        // the camera and the microphone for the helpers a parent switches on, the place for "near me", movement for shaking the tablet
        'Permissions-Policy': [
          'camera=(self)',
          'microphone=(self)',
          'geolocation=(self)',
          'accelerometer=(self)',
          'gyroscope=(self)',
          `fullscreen=(self "${FILMS}")`,
          `autoplay=(self "${FILMS}")`,
          ...['payment', 'usb', 'bluetooth', 'serial', 'hid', 'midi', 'magnetometer', 'display-capture', 'browsing-topics'].map(
            x => x + '=()',
          ),
        ].join(', '),
      }),
      // names of these files carry a mark of what is in them, so they never change
      of('/app/*', keep(365, ', immutable')),
      of('/assets/fonts/*', keep(365, ', immutable')),
      ...['assets', 'signs', 'films', 'audio', 'vision'].map(d => of(`/${d}/*`, keep(7, ', stale-while-revalidate=2592000'))),
      ...['/city/scans/*', '/city/scans-small/*', '/city/people/*', '/city/things/*', '/voice-live/*'].map(p =>
        of(p, keep(7, ', stale-while-revalidate=2592000')),
      ),
      of('/assets/config.js', fresh),
      of('/assets/partners.json', fresh),
      ...['/', '/index.html', '/journey/*', '/city/', '/city/index.html', '/sw.js', '/files.json', '/manifest.webmanifest'].map(p =>
        of(p, fresh),
      ),
      of('/admin.html', { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' }),
    ].join('\n\n') + '\n'
  );
}
