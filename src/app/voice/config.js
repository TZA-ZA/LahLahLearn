import { lsGet, lsSet } from '../core/dom.js';

/* two voices: the one built into the device, and Kokoro, a free natural voice that runs on the device */
export const VOX = { device: { n: 'Device voice' }, kokoro: { n: 'Kokoro' } };

const VOXD = { device: { voice: '' }, kokoro: { voice: 'af_heart' } };

export function voxGet() {
  let c = {};
  try {
    c = JSON.parse(lsGet('ll.voice') || '{}') || {};
  } catch (e) {}
  const o = { engine: VOX[c.engine] ? c.engine : 'device' };
  for (const k in VOXD) o[k] = Object.assign({}, VOXD[k], c[k] || {});
  if (o.kokoro && o.kokoro.voice === 'am_eric') o.kokoro.voice = 'am_puck';
  /* the happy boy is now Puck, recorded at his natural pitch */ return o;
}

export function voxSave(o) {
  lsSet('ll.voice', JSON.stringify(o));
}
