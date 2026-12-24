import { useCallback, useEffect, useRef, useState } from 'react';
import { friendly } from './cloud';

/** Load something for a screen: keeps the last answer while a new one is on its way, and never shows an old answer for a new question. */
export function useLoad<T>(load: () => Promise<T>, key: string): { data: T | null; err: string; again: () => Promise<void> } {
  const [got, setGot] = useState<{ key: string; data: T | null; err: string }>({ key: '', data: null, err: '' });
  const now = useRef({ load, key, n: 0 });
  useEffect(() => {
    now.current.load = load;
    now.current.key = key;
  });
  const again = useCallback(async () => {
    const n = ++now.current.n,
      k = now.current.key;
    try {
      const data = await now.current.load();
      if (n === now.current.n) setGot({ key: k, data, err: '' });
    } catch (e) {
      if (n === now.current.n) setGot(g => ({ key: k, data: g.key === k ? g.data : null, err: friendly(e) }));
    }
  }, []);
  useEffect(() => {
    const first = setTimeout(() => void again(), 0);
    const back = () => !document.hidden && void again();
    document.addEventListener('visibilitychange', back);
    return () => {
      clearTimeout(first);
      document.removeEventListener('visibilitychange', back);
    };
  }, [again, key]);
  return { data: got.key === key ? got.data : null, err: got.key === key ? got.err : '', again };
}
