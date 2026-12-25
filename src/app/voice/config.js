import { lsGet, lsSet } from '../core/dom.js';

/* Two voices for English: Pip's own, recorded sentence by sentence, and the one built into the device.
   Pip's voice is used until a grown-up picks the other one. */
export function voxGet() {
  let c = {};
  try {
    c = JSON.parse(lsGet('ll.voice') || '{}') || {};
  } catch (e) {}
  return { engine: c.engine === 'device' ? 'device' : 'pip', device: { voice: String((c.device || {}).voice || '') } };
}

export function voxSave(o) {
  lsSet('ll.voice', JSON.stringify(o));
}
