import { lsGet, lsSet } from '../core/dom.js';

/* ===== voices: Pip's recorded girl and boy voice, the voice of the device, or a service with the family's own key ===== */
export const VOX = {
  device: { n: 'Device voice', d: 'Built in, works offline' },
  kokoro: { n: 'Pip', d: 'Recorded, a girl or a boy' },
  eleven: { n: 'ElevenLabs', d: 'Most expressive' },
  google: { n: 'Google Chirp 3 HD', d: 'Natural and affordable' },
  gemini: { n: 'Gemini Flash TTS', d: 'Warm and steerable' },
  azure: { n: 'Azure Neural', d: 'Has a child voice' },
};

const VOXD = {
  device: { voice: '' },
  kokoro: { voice: 'af_heart' },
  eleven: { key: '', voice: '21m00Tcm4TlvDq8ikWAM', model: 'eleven_multilingual_v2' },
  google: { key: '', voice: 'en-US-Chirp3-HD-Leda' },
  gemini: { key: '', voice: 'Kore', model: 'gemini-2.5-flash-preview-tts' },
  azure: { key: '', region: 'eastus', voice: 'en-US-AnaNeural' },
};

export const VOXL = {
  google: ['Leda', 'Aoede', 'Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir', 'Orus'].map(n => ['en-US-Chirp3-HD-' + n, n]),
  gemini: ['Kore', 'Leda', 'Zephyr', 'Aoede', 'Puck', 'Charon'].map(n => [n, n]),
  azure: [
    ['en-US-AnaNeural', 'Ana (child)'],
    ['en-US-AvaMultilingualNeural', 'Ava'],
    ['en-US-JennyNeural', 'Jenny'],
    ['en-US-AriaNeural', 'Aria'],
    ['en-US-GuyNeural', 'Guy'],
    ['en-GB-SoniaNeural', 'Sonia (UK)'],
  ],
  eleven: [
    ['21m00Tcm4TlvDq8ikWAM', 'Rachel'],
    ['EXAVITQu4vr4xnSDxMaL', 'Sarah'],
    ['AZnzlk1XvdvUeBnXmlld', 'Domi'],
    ['MF3mGyEYCl7XYWbV9V6O', 'Elli'],
    ['ErXwobaYiN019PkySvjV', 'Antoni'],
  ],
};

export function voxGet() {
  let c = {};
  try {
    c = JSON.parse(lsGet('ll.voice') || '{}') || {};
  } catch (e) {}
  /* until a grown-up picks a voice, Pip's own recorded one is used */
  const o = { engine: VOX[c.engine] ? c.engine : 'kokoro' };
  for (const k in VOXD) o[k] = Object.assign({}, VOXD[k], c[k] || {});
  if (o.kokoro.voice !== 'am_puck') o.kokoro.voice = 'af_heart';
  return o;
}

export function voxSave(o) {
  lsSet('ll.voice', JSON.stringify(o));
}
