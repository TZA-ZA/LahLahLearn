import { pixOf } from '../../app/learn/pixels.js';

/** One of the app's soft 3D pictures, chosen by its emoji. Give a label when the picture carries the meaning. */
export function Pic({ e, size = 64, label, className }: { e: string; size?: number; label?: string; className?: string }) {
  const src = pixOf(e) as string;
  const cls = 'fx-pic' + (className ? ' ' + className : '');
  if (!src)
    return (
      <span className={cls} style={{ fontSize: size * 0.8 }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
        {e}
      </span>
    );
  return <img className={cls} src={src} alt={label ?? ''} width={size} height={size} draggable={false} decoding="async" />;
}
