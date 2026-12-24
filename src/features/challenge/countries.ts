import { language } from '../kit/app';
import { locale } from '../kit/i18n';
import world from './data/world.json';

/* places without families of their own */
const EMPTY = new Set(['AQ', 'BV', 'GS', 'HM', 'IO', 'TF', 'UM']);
export const CODES = Object.keys(world.land).filter(c => /^[A-Z]{2}$/.test(c) && !EMPTY.has(c));

let names: { lang: string; of: Intl.DisplayNames } | null = null;
export function countryName(code: string): string {
  if (!names || names.lang !== language()) names = { lang: language(), of: new Intl.DisplayNames([locale(), 'en'], { type: 'region' }) };
  try {
    return names.of.of(code) ?? code;
  } catch {
    return code;
  }
}

export const countryList = (): { code: string; name: string }[] =>
  CODES.map(code => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, locale()));

const ZONES: Record<string, string> = {
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Kuching': 'MY',
  'Asia/Singapore': 'SG',
  'Asia/Yangon': 'MM',
  'Asia/Rangoon': 'MM',
  'Asia/Jakarta': 'ID',
  'Asia/Makassar': 'ID',
  'Asia/Jayapura': 'ID',
  'Asia/Bangkok': 'TH',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Saigon': 'VN',
  'Asia/Manila': 'PH',
  'Asia/Brunei': 'BN',
  'Asia/Shanghai': 'CN',
  'Asia/Hong_Kong': 'HK',
  'Asia/Taipei': 'TW',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Colombo': 'LK',
  'Asia/Dhaka': 'BD',
  'Asia/Karachi': 'PK',
  'Asia/Kathmandu': 'NP',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Africa/Cairo': 'EG',
  'Africa/Lagos': 'NG',
  'Africa/Nairobi': 'KE',
  'Africa/Johannesburg': 'ZA',
  'Europe/London': 'GB',
  'Europe/Dublin': 'IE',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Istanbul': 'TR',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Pacific/Auckland': 'NZ',
};
/** A first guess from the clock and language of the device. The family can always change it. */
export function guessCountry(): string {
  const z = ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone];
  if (z) return z;
  for (const l of navigator.languages ?? []) {
    const r = /-([A-Z]{2})$/.exec(l)?.[1];
    if (r && CODES.includes(r)) return r;
  }
  return 'MY';
}
