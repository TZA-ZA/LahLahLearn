/* "Where does it hurt?" A friend to point at, for children who find it hard to say. The device says the sentence, and one more
   tap tells the family. Used by the talking board, the calm corner and Pip. */
import { type CSSProperties, useState } from 'react';
import { allowSay, say } from '../../app/voice/say.js';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import { lineOf } from '../kit/voice';
import type { Three } from '../pip/text';
import { family } from './family';
import type { Outcome } from './tell';
import type { Part } from './words';
import './hurt.css';
import './strings';

/** x, y, width and height as parts of the picture, 0 to 100 */
type Spot = [x: number, y: number, w: number, h: number];
export const SPOTS: { part: Part | ''; say: Three; at: Spot[] }[] = [
  { part: 'head', say: ['My head hurts.', 'Kepala saya sakit.', '我的头痛。'], at: [[33, 6, 34, 14]] },
  {
    part: 'ear',
    say: ['My ear hurts.', 'Telinga saya sakit.', '我的耳朵痛。'],
    at: [
      [15, 3, 17, 13],
      [68, 3, 17, 13],
    ],
  },
  {
    part: 'eye',
    say: ['My eye hurts.', 'Mata saya sakit.', '我的眼睛痛。'],
    at: [
      [29, 20, 17, 10],
      [54, 20, 17, 10],
    ],
  },
  { part: 'tooth', say: ['My tooth hurts.', 'Gigi saya sakit.', '我的牙齿痛。'], at: [[36, 30.5, 28, 9.5]] },
  { part: 'throat', say: ['My throat hurts.', 'Tekak saya sakit.', '我的喉咙痛。'], at: [[33, 40.5, 34, 8]] },
  { part: 'chest', say: ['My chest hurts.', 'Dada saya sakit.', '我的胸口痛。'], at: [[33, 49.5, 34, 11]] },
  { part: 'tummy', say: ['My tummy hurts.', 'Perut saya sakit.', '我的肚子痛。'], at: [[32, 61.5, 36, 14]] },
  {
    part: 'arm',
    say: ['My arm or hand hurts.', 'Tangan saya sakit.', '我的手痛。'],
    at: [
      [8, 48, 18, 25],
      [74, 48, 18, 25],
    ],
  },
  {
    part: 'leg',
    say: ['My leg or foot hurts.', 'Kaki saya sakit.', '我的脚痛。'],
    at: [
      [27, 78, 21, 20],
      [52, 78, 21, 20],
    ],
  },
  { part: 'back', say: ['My back hurts.', 'Belakang saya sakit.', '我的背痛。'], at: [] },
  { part: '', say: ['I feel sick.', 'Saya tidak sihat.', '我不舒服。'], at: [] },
];
const NOTE: Record<Outcome, string> = {
  sent: 'I have told your family.',
  again: 'I have told your family.',
  later: 'I will tell your family when the internet is back.',
  here: 'I have left a note for your family.',
};

export function WhereHurts({ first }: { first?: Part }) {
  const [on, setOn] = useState<Part | '' | null>(first ?? null),
    [note, setNote] = useState<Outcome | 'busy' | null>(null);
  const now = SPOTS.find(s => s.part === on);
  const pick = (s: (typeof SPOTS)[number]): void => {
    setOn(s.part);
    setNote(null);
    const line = lineOf(s.say);
    // saying it is the point, so it speaks even when other sounds are off
    allowSay(2500 + line.length * 150);
    say(line);
  };
  const tell = (): void => {
    if (!now || note) return;
    setNote('busy');
    void family.tell('pain', now.part).then(setNote);
  };
  return (
    <div className="hw">
      <h2>{t('Where does it hurt?')}</h2>
      <div className="hw-body">
        <Friend />
        {SPOTS.flatMap(s =>
          s.at.map(([x, y, w, h], i) => (
            <button
              key={s.part + i}
              type="button"
              className={'hw-spot' + (on === s.part ? ' on' : '')}
              style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` } as CSSProperties}
              // two ears, two arms: one of them is enough for the keyboard and a screen reader
              {...(i ? { tabIndex: -1, 'aria-hidden': true } : { 'aria-label': lineOf(s.say), 'aria-pressed': on === s.part })}
              onClick={() => pick(s)}
            />
          )),
        )}
      </div>
      <div className="hw-more">
        {SPOTS.filter(s => !s.at.length).map(s => (
          <button key={s.part} type="button" className={on === s.part ? 'on' : ''} aria-pressed={on === s.part} onClick={() => pick(s)}>
            {lineOf(s.say)}
          </button>
        ))}
      </div>
      <p className="hw-line" aria-live="polite">
        {now ? lineOf(now.say) : t('Tap the place.')}
      </p>
      {now &&
        (note && note !== 'busy' ? (
          <p className="hw-told" role="status">
            <Icon name="check" size={20} />
            <span>
              {t(NOTE[note])} {t('Show this to a grown-up.')}
            </span>
          </p>
        ) : (
          <button type="button" className="btn pri lg" disabled={note === 'busy'} onClick={tell}>
            <Icon name="bell" size={20} />
            {t('Tell my family')}
          </button>
        ))}
    </div>
  );
}

/** a friend who stands still and looks at the child */
function Friend() {
  return (
    <svg viewBox="0 0 300 430" aria-hidden="true">
      <defs>
        <linearGradient id="hwFur" x2="0" y2="1">
          <stop stopColor="#f8b45c" />
          <stop offset="1" stopColor="#ee9436" />
        </linearGradient>
        <linearGradient id="hwTop" x2="0" y2="1">
          <stop stopColor="#46b39a" />
          <stop offset="1" stopColor="#2f8f7a" />
        </linearGradient>
        <linearGradient id="hwLeg" x2="0" y2="1">
          <stop stopColor="#4a6fb3" />
          <stop offset="1" stopColor="#365691" />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="416" rx="92" ry="11" fill="#1d314018" />
      {/* legs and shoes */}
      <rect x="99" y="316" width="44" height="86" rx="21" fill="url(#hwLeg)" />
      <rect x="157" y="316" width="44" height="86" rx="21" fill="url(#hwLeg)" />
      <ellipse cx="117" cy="403" rx="29" ry="15" fill="#ffd45e" />
      <ellipse cx="183" cy="403" rx="29" ry="15" fill="#ffd45e" />
      {/* arms */}
      <rect x="64" y="206" width="36" height="98" rx="18" fill="url(#hwTop)" transform="rotate(20 82 214)" />
      <rect x="200" y="206" width="36" height="98" rx="18" fill="url(#hwTop)" transform="rotate(-20 218 214)" />
      <circle cx="51" cy="300" r="19" fill="#f6ab52" />
      <circle cx="249" cy="300" r="19" fill="#f6ab52" />
      {/* the trunk, with a round tummy */}
      <rect x="90" y="184" width="120" height="152" rx="48" fill="url(#hwTop)" />
      <ellipse cx="150" cy="294" rx="45" ry="34" fill="#e9f6ee" />
      {/* the head */}
      <circle cx="71" cy="42" r="28" fill="url(#hwFur)" />
      <circle cx="229" cy="42" r="28" fill="url(#hwFur)" />
      <circle cx="71" cy="44" r="15" fill="#ffd9b0" />
      <circle cx="229" cy="44" r="15" fill="#ffd9b0" />
      <ellipse cx="150" cy="100" rx="97" ry="82" fill="url(#hwFur)" />
      <path d="M150 20v26M128 25l5 21M172 25l-5 21" stroke="#a9551c" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M57 88h22M56 108h20M243 88h-22M244 108h-20" stroke="#a9551c" strokeWidth="7" strokeLinecap="round" />
      <circle cx="113" cy="106" r="15" fill="#3a2418" />
      <circle cx="187" cy="106" r="15" fill="#3a2418" />
      <circle cx="118" cy="101" r="5" fill="#fff" />
      <circle cx="192" cy="101" r="5" fill="#fff" />
      <ellipse cx="150" cy="146" rx="39" ry="26" fill="#fff3e2" />
      <path d="M142 130h16l-8 9z" fill="#e2695a" />
      <path d="M133 152q17 13 34 0" stroke="#7a3d1c" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="86" cy="134" r="11" fill="#f58f79" opacity=".55" />
      <circle cx="214" cy="134" r="11" fill="#f58f79" opacity=".55" />
      {/* a scarf shows where the throat is */}
      <rect x="99" y="178" width="102" height="26" rx="13" fill="#ffd45e" />
      <path d="M176 196l18 34-20 5-10-35z" fill="#f4bf3a" />
    </svg>
  );
}
