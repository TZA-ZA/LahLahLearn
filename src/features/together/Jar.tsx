import { useMemo } from 'react';
import { t } from '../kit/i18n';

/** Everyone's stars fall into one jar, so nobody wins and nobody loses. */
export function Jar({ stars, of }: { stars: number; of: number }) {
  // the biggest stars that still let a full jar reach the top
  const { spots, size } = useMemo(() => {
    let c = 27;
    while (c > 11 && Math.ceil(of / Math.floor(116 / c)) * c * 0.86 > 88) c--;
    const cols = Math.floor(116 / c),
      left = 90 - (cols * c) / 2;
    const at = Array.from({ length: of }, (_, i) => {
      const row = Math.floor(i / cols),
        col = i % cols;
      return [left + c * (col + 0.5) + ((i * 37) % 5) - 2, 153 - c * 0.5 - row * c * 0.86 - ((i * 23) % 4), (i * 47) % 60] as const;
    });
    return { spots: at, size: c / 23 };
  }, [of]);
  return (
    <svg className="tg-jar" viewBox="0 0 180 176" role="img" aria-label={t('{n} stars in the jar', { n: stars })}>
      <path className="tg-glass" d="M40 30h100v12c14 8 20 20 20 34v66c0 14-8 22-22 22H42c-14 0-22-8-22-22V76c0-14 6-26 20-34z" />
      {spots.slice(0, stars).map(([x, y, a], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${size})`}>
          <path className="tg-star" d="M0-11 3.2-3.8 11-3 5.200 2.200 6.900 10 0 6-6.900 10-5.200 2.200-11-3-3.200-3.800z" />
        </g>
      ))}
      <rect className="tg-lid" x="34" y="14" width="112" height="20" rx="9" />
      <path className="tg-shine" d="M34 82c0-10 4-18 10-24" />
    </svg>
  );
}
