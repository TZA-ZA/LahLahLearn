import { useEffect, useState } from 'react';
import type { Pack } from '../../sw/files';
import { canKeep, look } from './packs';

/** False only when there is no internet and this part was never packed on the device. */
export function useHere(pack: Pack): boolean {
  const [here, setHere] = useState(true);
  useEffect(() => {
    let on = true;
    const check = async () => {
      const k = navigator.onLine || !canKeep() ? null : await look(pack);
      if (on) setHere(!k || k.left === 0);
    };
    void check();
    addEventListener('online', check);
    addEventListener('offline', check);
    return () => {
      on = false;
      removeEventListener('online', check);
      removeEventListener('offline', check);
    };
  }, [pack]);
  return here;
}
