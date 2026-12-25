import { type RefObject, useEffect, useRef } from 'react';
import { BEAT, FILMS, type FilmId } from './data';

/** Follows a looping film and tells which beat it is on, counted from the start of the step. */
export function useBeat(
  filmRef: RefObject<HTMLVideoElement | null>,
  step: number,
  id: FilmId,
  on: boolean,
  rate: number,
  tell: (beat: number) => void,
): void {
  const loops = useRef(0);
  const said = useRef(tell);
  useEffect(() => {
    said.current = tell;
  });
  // a new step counts from one, also when it shows the same film again
  useEffect(() => {
    loops.current = 0;
    if (filmRef.current) filmRef.current.currentTime = 0;
  }, [filmRef, step]);
  useEffect(() => {
    const v = filmRef.current;
    if (!v) return;
    v.playbackRate = v.defaultPlaybackRate = rate;
    if (!on) {
      v.pause();
      return;
    }
    let raf = 0,
      before = v.currentTime;
    void v.play().catch(() => undefined);
    const look = () => {
      raf = requestAnimationFrame(look);
      const now = v.currentTime;
      if (now < before - 0.5) loops.current++;
      before = now;
      said.current(loops.current * FILMS[id][0] + now / BEAT);
    };
    raf = requestAnimationFrame(look);
    return () => cancelAnimationFrame(raf);
  }, [filmRef, id, on, rate]);
}
