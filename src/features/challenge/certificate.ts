/* A certificate drawn on the device. The child's name is typed or taken from this device and is never sent anywhere. */
import { buddy } from '../../app/core/buddy.js';
import type { Kind } from '../../shared/outfits';
import { firstName } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { SET_SIZE } from '../questions';
import { portrait } from '../wardrobe/stage';
import { wearing } from '../wardrobe/wear';
import type { Entry } from './api';
import { countryName } from './countries';
import type { Competition } from './week';

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

export async function drawCertificate(x: { c: Competition; entry: Entry; topic: string; name?: string }): Promise<HTMLCanvasElement> {
  const W = 1754,
    H = 1240;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const head = getComputedStyle(document.documentElement).getPropertyValue('--f-d') || 'sans-serif',
    body = getComputedStyle(document.documentElement).getPropertyValue('--f-b') || 'sans-serif';
  await document.fonts?.load(`700 60px ${head}`).catch(() => undefined);
  g.fillStyle = '#fffdf5';
  g.fillRect(0, 0, W, H);
  // a border of beads, one colour for each of the ten questions
  const beads = ['#f2705d', '#f7a944', '#ffd34d', '#8ecf6a', '#3fae72', '#46b5c4', '#4d8fe0', '#8571d6', '#d072b8', '#e8879c'];
  const bead = (px: number, py: number, k: number) => {
    g.fillStyle = beads[k % 10]!;
    g.beginPath();
    g.arc(px, py, 15, 0, 7);
    g.fill();
  };
  let k = 0;
  for (let px = 70; px <= W - 70; px += 53.8) bead(px, 60, k++);
  for (let py = 112; py <= H - 110; py += 53) bead(W - 70, py, k++);
  for (let px = W - 70; px >= 69; px -= 53.8) bead(px, H - 60, k++);
  for (let py = H - 112; py >= 110; py -= 53) bead(70, py, k++);

  g.textAlign = 'left';
  g.fillStyle = '#1b6b45';
  g.font = `600 40px ${body}`;
  const title = x.c.kind === 'hosted' ? x.c.title : t('World challenge');
  g.fillText(title + (x.c.week ? '  ·  ' + x.c.week : ''), 700, 250);
  g.fillStyle = '#12301f';
  const name = x.name || firstName() || x.entry.nickname;
  let size = 128;
  do g.font = `700 ${size}px ${head}`;
  while (g.measureText(name).width > 900 && (size -= 6) > 40);
  g.fillText(name, 696, 410);
  g.font = `500 46px ${body}`;
  const lines = [t('finished all ten questions about'), x.topic];
  g.fillText(lines[0]!, 700, 510);
  g.font = `700 64px ${head}`;
  g.fillText(lines[1]!, 700, 596);
  g.font = `500 42px ${body}`;
  g.fillStyle = '#4a5f53';
  g.fillText(`${x.entry.stars} / ${SET_SIZE} ${t('right on the first try')}`, 700, 690);
  g.fillText(
    countryName(x.entry.country) +
      ', ' +
      new Date(x.entry.at).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }),
    700,
    752,
  );
  try {
    const T = await import('three');
    const pic = await load(await portrait(T, buddy() as Kind, wearing(), 640));
    g.fillStyle = '#ffe9a8';
    g.beginPath();
    g.arc(400, 560, 250, 0, 7);
    g.fill();
    g.drawImage(pic, 130, 250, 540, 540);
  } catch {
    /* no 3D on this device: the certificate is fine without the picture */
  }
  try {
    const logo = await load('assets/img/logo-full.webp');
    const h = 150,
      w = (logo.width / logo.height) * h;
    g.drawImage(logo, W - 150 - w, H - 300, w, h);
  } catch {
    /* fine without the logo */
  }
  return cv;
}

export async function saveCertificate(x: { c: Competition; entry: Entry; topic: string; name?: string }): Promise<void> {
  const cv = await drawCertificate(x);
  const blob = await new Promise<Blob | null>(r => cv.toBlob(r, 'image/png'));
  if (!blob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `LahLahLearn ${x.c.week ?? x.c.title}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
