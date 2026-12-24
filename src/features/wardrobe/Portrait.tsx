import { useEffect, useState } from 'react';
import type { Kind, Wear } from '../../shared/outfits';
import { portrait } from './stage';

/** A picture of a buddy in its clothes. The 3D library is fetched only when a picture is needed. */
export function Portrait({ kind, wear, size = 120, label = '' }: { kind: Kind; wear: Wear; size?: number; label?: string }) {
  const key = kind + JSON.stringify(wear);
  const [pic, setPic] = useState({ key: '', url: '' });
  useEffect(() => {
    let live = true;
    import('three')
      .then(T => portrait(T, kind, wear, size > 180 ? 480 : 320))
      .then(url => live && setPic({ key, url }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key stands for kind and wear
  }, [key, size]);
  return (
    <span className="fx-portrait" style={{ width: size, height: size }}>
      {pic.key === key && pic.url && <img src={pic.url} alt={label} width={size} height={size} draggable={false} />}
    </span>
  );
}
