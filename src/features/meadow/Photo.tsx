/* The picture from the photo corner, in a frame with the name and the date. */
import { useEffect, useState } from 'react';
import { firstName } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { Dialog, Icon } from '../kit/ui';

export function Photo({ src, onClose }: { src: string; onClose: () => void }) {
  const [done, setDone] = useState('');
  useEffect(() => {
    let here = true;
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 1000;
      const x = c.getContext('2d')!;
      x.fillStyle = '#fffdf7';
      x.fillRect(0, 0, c.width, c.height);
      const w = 1120,
        h = 800,
        k = Math.max(w / im.width, h / im.height);
      x.save();
      x.beginPath();
      x.roundRect(40, 40, w, h, 26);
      x.clip();
      x.drawImage(im, 40 + (w - im.width * k) / 2, 40 + (h - im.height * k) / 2, im.width * k, im.height * k);
      x.restore();
      x.fillStyle = '#24332c';
      x.textAlign = 'left';
      x.textBaseline = 'middle';
      x.font = '700 58px Fredoka, "Noto Sans SC", system-ui, sans-serif';
      x.fillText(firstName() ? t('{name} in the meadow', { name: firstName() }) : t('In the meadow'), 56, 915, 780);
      x.textAlign = 'right';
      x.font = '500 34px Fredoka, "Noto Sans SC", system-ui, sans-serif';
      x.fillStyle = '#5a6b62';
      x.fillText(new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }), 1144, 918, 340);
      if (here) setDone(c.toDataURL('image/jpeg', 0.92));
    };
    im.src = src;
    return () => {
      here = false;
    };
  }, [src]);
  return (
    <Dialog label={t('Your picture')} onClose={onClose} className="mw-photo">
      {done && <img src={done} alt={t('Your picture')} width={1200} height={1000} />}
      <div className="fx-row">
        <a className="btn pri" href={done} download="LahLahLearn meadow.jpg">
          <Icon name="download" size={18} /> {t('Save the picture')}
        </a>
        <button className="btn" onClick={onClose}>
          {t('Back to the meadow')}
        </button>
      </div>
    </Dialog>
  );
}
