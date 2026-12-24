import { useMemo } from 'react';
import { t } from '../kit/i18n';
import { countryName } from './countries';
import world from './data/world.json';

const LAND = world.land as Record<string, number[]>;
const dots = (list: number[], r: number) => {
  let d = '';
  for (let i = 0; i < list.length; i += 2) {
    const x = list[i]! + 0.5 - r,
      y = list[i + 1]! + 0.5;
    d += `M${x.toFixed(2)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }
  return d;
};
const centre = (list: number[]) => {
  let x = 0,
    y = 0;
  for (let i = 0; i < list.length; i += 2) {
    x += list[i]!;
    y += list[i + 1]!;
  }
  const n = list.length / 2;
  // the dot closest to the middle, so the ring is always on land
  let best = 0,
    d = Infinity;
  for (let i = 0; i < list.length; i += 2) {
    const e = Math.hypot(list[i]! - x / n, list[i + 1]! - y / n);
    if (e < d) {
      d = e;
      best = i;
    }
  }
  return [list[best]! + 0.5, list[best + 1]! + 0.5] as const;
};

/** Every country as dots. The ones that took part are lit, and yours has a ring around it. */
export function WorldMap({ lit, home }: { lit: string[]; home?: string }) {
  const land = useMemo(() => dots(Object.values(LAND).flat(), 0.3), []);
  const on = lit.filter(c => LAND[c]);
  const at = home && LAND[home] ? centre(LAND[home]) : null;
  const label = on.length
    ? t('Lit up on the map: {list}', { list: on.map(countryName).join(', ') })
    : t('A map of the world. No country is lit up yet.');
  return (
    <svg className="wm" viewBox={`0 0 ${world.cols} ${world.rows}`} role="img" aria-label={label}>
      <path className="wm-land" d={land} />
      {on.map((c, i) => (
        <path
          key={c}
          className="wm-on"
          style={{ animationDelay: `${Math.min(i, 24) * 60}ms` }}
          d={dots(LAND[c]!, LAND[c]!.length < 5 ? 0.7 : 0.42)}
        />
      ))}
      {at && <circle className="wm-home" cx={at[0]} cy={at[1]} r={2.6} />}
    </svg>
  );
}
