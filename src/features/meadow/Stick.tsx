/* For fingers: a stick to walk and a button to jump. */
import { type PointerEvent as Touch, useRef } from 'react';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import type { Moves } from './view';

export function Stick({ moves }: { moves: Moves }) {
  const knobRef = useRef<HTMLElement>(null),
    idRef = useRef<number | null>(null);
  const move = (e: Touch<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(),
      far = r.width * 0.36;
    let x = (e.clientX - r.left - r.width / 2) / far,
      y = (e.clientY - r.top - r.height / 2) / far;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    moves.steer(x, y);
    knobRef.current!.style.transform = `translate(${x * 62}%, ${y * 62}%)`;
  };
  const end = () => {
    idRef.current = null;
    moves.steer(0, 0);
    knobRef.current!.style.transform = '';
  };
  return (
    <>
      <div
        className="mh-stick"
        aria-label={t('Walk')}
        onPointerDown={e => {
          idRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={e => e.pointerId === idRef.current && move(e)}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <i ref={knobRef} />
      </div>
      <button
        className="mh-jump"
        data-nosnd
        onPointerDown={e => {
          e.preventDefault();
          moves.jump();
        }}
        onClick={e => e.detail === 0 && moves.jump()}
      >
        <Icon name="arrow" size={34} />
        <span>{t('Jump')}</span>
      </button>
    </>
  );
}
