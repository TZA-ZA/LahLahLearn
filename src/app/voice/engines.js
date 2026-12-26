/* Voices from a service with the family's own key: ElevenLabs, Google, Gemini or Azure. A line is only made once and then kept here. */
import { toast } from '../core/dom.js';
import { tr } from '../i18n/translate.js';
import { setPipTalk } from '../pip/config.js';
import { voxGet } from './config.js';
import { sayDevice } from './device.js';
import { sayEnded, sayPace, sayVol } from './moods.js';
import { haltOut, sayId, setSayAudio, ttsAu } from './playback.js';
import { setSayStarted } from './say.js';

const b64blob = (b, t) => {
  const bin = atob(b),
    u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type: t });
};

function pcm2wav(b64, rate) {
  const bin = atob(b64),
    n = bin.length,
    buf = new ArrayBuffer(44 + n),
    dv = new DataView(buf),
    w = (o, t) => {
      for (let i = 0; i < t.length; i++) dv.setUint8(o + i, t.charCodeAt(i));
    };
  w(0, 'RIFF');
  dv.setUint32(4, 36 + n, true);
  w(8, 'WAVEfmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true);
  dv.setUint32(28, rate * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  w(36, 'data');
  dv.setUint32(40, n, true);
  for (let i = 0; i < n; i++) dv.setUint8(44 + i, bin.charCodeAt(i));
  return new Blob([buf], { type: 'audio/wav' });
}

const xmlEsc = t => t.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

const VFETCH = {
  async eleven(t, c) {
    if (!c.key) throw new Error('Add your ElevenLabs API key in Settings.');
    const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(c.voice) + '?output_format=mp3_44100_64', {
      method: 'POST',
      headers: { 'xi-api-key': c.key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({
        text: t,
        model_id: c.model || 'eleven_multilingual_v2',
        voice_settings: { stability: 0.55, similarity_boost: 0.75, speed: 0.92 },
      }),
    });
    if (!r.ok) throw new Error('ElevenLabs said ' + r.status);
    return await r.blob();
  },
  async google(t, c) {
    if (!c.key) throw new Error('Add your Google Cloud API key in Settings.');
    const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(c.key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text: t },
        voice: { languageCode: c.voice.split('-').slice(0, 2).join('-'), name: c.voice },
        audioConfig: { audioEncoding: 'MP3', speakingRate: 0.92 },
      }),
    });
    if (!r.ok) throw new Error('Google said ' + r.status);
    const j = await r.json();
    return b64blob(j.audioContent, 'audio/mpeg');
  },
  async gemini(t, c) {
    if (!c.key) throw new Error('Add your Gemini API key in Settings.');
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(c.model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Say warmly, slowly and clearly, like a kind teacher talking to a young child: ' + t }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: c.voice } } } },
      }),
    });
    if (!r.ok) throw new Error('Gemini said ' + r.status);
    const j = await r.json(),
      p = ((((j.candidates || [])[0] || {}).content || {}).parts || []).find(x => x.inlineData);
    if (!p) throw new Error('Gemini sent no audio');
    const m = /rate=(\d+)/.exec(p.inlineData.mimeType || '');
    return pcm2wav(p.inlineData.data, m ? +m[1] : 24000);
  },
  async azure(t, c) {
    if (!c.key) throw new Error('Add your Azure Speech key in Settings.');
    const r = await fetch('https://' + encodeURIComponent(c.region || 'eastus') + '.tts.speech.microsoft.com/cognitiveservices/v1', {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': c.key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      },
      body:
        "<speak version='1.0' xml:lang='en-US'><voice name='" +
        xmlEsc(c.voice) +
        "'><prosody rate='-8%'>" +
        xmlEsc(t) +
        '</prosody></voice></speak>',
    });
    if (!r.ok) throw new Error('Azure said ' + r.status);
    return await r.blob();
  },
};

/* small on-device cache so a line is only generated (and paid for) once */
const VMEM = new Map();

let VDB = null;

function vdb() {
  if (!VDB)
    VDB = new Promise((ok, no) => {
      try {
        const q = indexedDB.open('lala-voice', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('a');
        q.onsuccess = () => ok(q.result);
        q.onerror = () => no(q.error);
      } catch (e) {
        no(e);
      }
    });
  return VDB;
}

async function vcGet(k) {
  if (VMEM.has(k)) return VMEM.get(k);
  try {
    const d = await vdb();
    return await new Promise(ok => {
      const r = d.transaction('a').objectStore('a').get(k);
      r.onsuccess = () => {
        if (r.result) VMEM.set(k, r.result);
        ok(r.result || null);
      };
      r.onerror = () => ok(null);
    });
  } catch (e) {
    return null;
  }
}

async function vcPut(k, b) {
  VMEM.set(k, b);
  if (VMEM.size > 60) VMEM.delete(VMEM.keys().next().value);
  try {
    const d = await vdb();
    d.transaction('a', 'readwrite').objectStore('a').put(b, k);
  } catch (e) {}
}

let told = 0;

/** Reads a text with the service the family chose. strict: a test, so a problem is shown and not hidden. */
export async function voxSpeak(text, strict, instead) {
  const v = voxGet(),
    eng = v.engine;
  haltOut();
  const id = sayId;
  try {
    const c = v[eng],
      key = [eng, c.voice, c.model || c.region || '', text].join('|');
    let blob = await vcGet(key);
    if (!blob) {
      blob = await VFETCH[eng](text, c);
      if (!blob || !blob.size) throw new Error('No audio came back');
      vcPut(key, blob);
    }
    if (id !== sayId) return;
    const url = URL.createObjectURL(blob),
      au = ttsAu(),
      rate = 0.85 * sayPace();
    setSayAudio(au);
    au.onplay = () => {
      setPipTalk(1);
      setSayStarted(Date.now());
    };
    au.onended = () => {
      URL.revokeObjectURL(url);
      au.playbackRate = au.defaultPlaybackRate = 1;
      if (id === sayId) sayEnded();
    };
    au.onerror = () => sayEnded();
    au.src = url;
    au.volume = sayVol();
    au.playbackRate = au.defaultPlaybackRate = rate;
    await au.play();
  } catch (e) {
    if (id !== sayId) return;
    if (strict) throw e;
    console.warn('The voice service failed:', e);
    if (Date.now() - told > 60000) {
      told = Date.now();
      toast(tr('The voice you chose does not answer. The voice of this device is used for now.'));
    }
    if (instead) instead();
    else sayDevice(text, v.device.voice);
  }
}
