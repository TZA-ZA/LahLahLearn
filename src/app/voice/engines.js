import { toast } from '../core/dom.js';
import { VOX, voxGet } from './config.js';
import { sayDevice } from './device.js';
import { sayEnded, sayMood, sayPace, sayVol } from './moods.js';
import { sayAudio, sayId, sayNote, setSayAudio, setSayId, setSayNote, vpkGet } from './playback.js';
import { sayStarted, setSayStarted } from './say.js';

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

let KOK = null;

export const KSTAT = { state: 'idle', pct: 0, t: 0, cb: null };

const KST = {};

const KSP = { af_heart: 0.8, am_puck: 0.92 };

/* no pitch lifting: shifting a voice makes it sound robotic */
export const KNAME = {
  af_heart: 'Heart (happy girl)',
  am_puck: 'Puck (happy boy)',
  am_eric: 'Eric',
  bf_alice: 'Alice (UK girl)',
  af_jessica: 'Jessica',
  af_sarah: 'Sarah',
  bf_lily: 'Lily (UK girl)',
};

export function kokoroGet() {
  if (KOK) return KOK;
  if (KSTAT.state === 'error' && Date.now() - KSTAT.t < 60000)
    return Promise.reject(new Error('The voice could not be downloaded a moment ago.'));
  KSTAT.state = 'loading';
  KSTAT.pct = 0;
  KSTAT.cb && KSTAT.cb();
  KOK = (async () => {
    const m = await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');
    const k = await m.KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: p => {
        if (p && p.status === 'progress' && /onnx/.test(p.file || '')) {
          KSTAT.pct = p.progress || 0;
          KSTAT.cb && KSTAT.cb();
        }
      },
    });
    KSTAT.state = 'ready';
    KSTAT.cb && KSTAT.cb();
    return k;
  })().catch(e => {
    KOK = null;
    KSTAT.state = 'error';
    KSTAT.t = Date.now();
    KSTAT.cb && KSTAT.cb();
    throw e;
  });
  return KOK;
}

export function voxStatusTxt() {
  const v = voxGet();
  if (v.engine !== 'kokoro') return '';
  const st = KSTAT;
  if (st.state === 'ready') return 'Voice ready. It keeps working without internet.';
  if (st.state === 'loading')
    return (
      'Downloading the voice' +
      (st.pct ? ' (' + Math.round(st.pct) + '%)' : '…') +
      ' (about 90 MB, one time). The device voice speaks until it is ready.'
    );
  if (st.state === 'error') return 'Could not download the voice. Check your internet connection. The device voice is used for now.';
  return 'The voice downloads the first time it is used (about 90 MB, one time).';
}

const VFETCH = {
  async kokoro(t, c) {
    const k = await kokoroGet(),
      vv = c.voice || 'af_heart',
      r = Math.pow(2, (KST[vv] || 0) / 12),
      a = await k.generate(t, { voice: vv, speed: (KSP[vv] || 0.85) / r });
    return a.toBlob ? a.toBlob() : new Blob([a.toWav()], { type: 'audio/wav' });
  },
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

export async function voxSpeak(text, strict) {
  const v = voxGet(),
    eng = v.engine,
    id = setSayId(sayId + 1);
  if (eng === 'device') {
    if (!sayDevice(text) && strict) throw new Error('This device cannot read aloud here.');
    return;
  }
  try {
    try {
      speechSynthesis.cancel();
    } catch (e) {}
    if (sayAudio) {
      try {
        sayAudio.pause();
      } catch (e) {}
      setSayAudio(null);
    }
    const c = v[eng],
      key = [eng, c.voice, c.model || c.region || '', text].join('|');
    const packed = eng === 'kokoro' ? vpkGet(c.voice, text) : null;
    let blob = packed ? null : await vcGet(key);
    if (!packed && !blob && eng === 'kokoro' && KSTAT.state !== 'ready') {
      kokoroGet().catch(() => {});
      if (!strict) {
        sayDevice(text, v.device.voice);
        return;
      }
    }
    if (!packed && !blob) {
      blob = await VFETCH[eng](text, c);
      if (!blob || !blob.size) throw new Error('No audio came back');
      vcPut(key, blob);
    }
    if (id !== sayId) return;
    const au = new Audio(packed || URL.createObjectURL(blob)),
      rate = eng === 'kokoro' && !packed ? Math.pow(2, (KST[c.voice] || 0) / 12) : 1;
    const md = sayMood,
      keep = rate === 1,
      base = (packed && c.voice === 'am_puck' ? 1 : keep ? 0.85 : rate * 0.88) * sayPace(),
      pr = md ? base * md.speed : base;
    au.volume = sayVol();
    au.preservesPitch = keep;
    au.mozPreservesPitch = keep;
    au.webkitPreservesPitch = keep;
    au.defaultPlaybackRate = pr;
    au.playbackRate = pr;
    setSayAudio(au);
    au.addEventListener('play', () => {
      setSayStarted(Date.now());
    });
    au.onended = () => {
      if (!packed)
        try {
          URL.revokeObjectURL(au.src);
        } catch (e) {}
      sayEnded();
    };
    au.onerror = () => sayEnded();
    await au.play();
  } catch (e) {
    if (id !== sayId) return;
    if (strict) throw e;
    console.warn('Voice engine failed:', e);
    if (Date.now() - sayNote > 60000) {
      setSayNote(Date.now());
      toast('Could not use the ' + VOX[eng].n + ' voice. Using the device voice.');
    }
    sayDevice(text, v.device.voice);
  }
}
