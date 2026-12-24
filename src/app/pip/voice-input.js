import { $, $$, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';

/* ---- the "thinking" bubble ---- */
export const AI_THINK = ['Pip is thinking', 'Finding simple words', 'Almost ready'];

export function aiLoader() {
  return `<div class="tpb pip tpload" id="tpload" role="status" aria-label="Pip is thinking"><span class="ai-orb" aria-hidden="true"><i></i><i></i><i></i></span><span class="ai-shim" id="aiShim">${AI_THINK[0]}</span></div>`;
}

/* ---- voice input: tap to talk, see your voice as a moving wave, check the words, then send ---- */
export function voiceRec(host, { onSend }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const N = 40;
  let mode = 'idle',
    rec = null,
    stream = null,
    ac = null,
    an = null,
    raf = 0,
    t0 = 0,
    tick = 0,
    text = '',
    interim = '',
    samples = Array(N + 1).fill(0.12),
    take = [];
  host.innerHTML = `<div class="vr" data-m="idle"><div class="vr-wave" aria-hidden="true"><div class="vr-row">${Array.from({ length: N + 1 }, () => '<i></i>').join('')}</div></div>
    <div class="vr-info"><span class="vr-dot" aria-hidden="true"></span><span class="vr-time tn">00:00</span><span class="vr-txt" aria-live="polite"></span></div>
    <div class="vr-acts"><button class="btn sm ghost" data-vr="x">${ic('x', 14)} Discard</button><button class="btn sm pri" data-vr="send">Send ${ic('arrow', 14)}</button></div></div>`;
  const root = $('.vr', host),
    bars = $$('.vr-row i', root),
    row = $('.vr-row', root),
    time = $('.vr-time', root),
    txt = $('.vr-txt', root);
  const setM = m => {
    mode = m;
    root.dataset.m = m;
    host.hidden = m === 'idle';
  };
  const paint = lv => bars.forEach((b, i) => (b.style.transform = `scaleY(${(lv[i] || 0.12).toFixed(3)})`));
  const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    time.textContent = fmt((now - t0) / 1000);
    let lv;
    if (an) {
      const buf = new Uint8Array(an.fftSize);
      an.getByteTimeDomainData(buf);
      let s = 0;
      for (const v of buf) {
        const x = (v - 128) / 128;
        s += x * x;
      }
      lv = Math.min(1, 0.12 + Math.sqrt(s / buf.length) * 4.5);
    } else {
      const t = now / 1000,
        sp = Math.abs(Math.sin(t * Math.PI * 4.4 + Math.sin(t * 1.7) * 2));
      lv = 0.12 + (interim || text ? 0.55 : 0.25) * sp * (0.65 + Math.random() * 0.35);
    }
    tick += 1;
    if (tick % 4 === 0) {
      samples.shift();
      samples.push(lv);
      take.push(lv);
    }
    row.style.transform = `translateX(${(-(tick % 4) / 4) * 5}px)`;
    paint(samples);
  };
  const stopAudio = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    try {
      stream && stream.getTracks().forEach(t => t.stop());
    } catch (e) {}
    stream = null;
    try {
      ac && ac.close();
    } catch (e) {}
    ac = null;
    an = null;
  };
  const review = () => {
    if (mode !== 'rec') return;
    stopAudio();
    try {
      rec && rec.stop();
    } catch (e) {}
    row.style.transform = '';
    const lv = Array.from({ length: N + 1 }, (_, i) => {
      const a = Math.floor((i / (N + 1)) * take.length),
        b = Math.max(a + 1, Math.floor(((i + 1) / (N + 1)) * take.length));
      return Math.max(0.12, ...take.slice(a, b));
    });
    paint(lv);
    const say = (text + ' ' + interim).trim();
    setM('review');
    txt.textContent = say || 'I did not catch that. Try again?';
    $('[data-vr=send]', root).disabled = !say;
  };
  const start = async () => {
    if (!SR) {
      toast('Voice typing is not available in this browser.');
      return false;
    }
    text = '';
    interim = '';
    take = [];
    samples = Array(N + 1).fill(0.12);
    txt.textContent = 'Listening...';
    setM('rec');
    t0 = performance.now();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const src = ac.createMediaStreamSource(stream);
      an = ac.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
    } catch (e) {
      an = null;
    }
    try {
      rec = new SR();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = e => {
        let fin = '',
          im = '';
        for (const r of e.results) {
          if (r.isFinal) fin += r[0].transcript;
          else im += r[0].transcript;
        }
        text = fin;
        interim = im;
        txt.textContent = (fin + ' ' + im).trim() || 'Listening...';
      };
      rec.onend = () => {
        if (mode === 'rec') review();
      };
      rec.onerror = () => {
        if (mode === 'rec') review();
      };
      rec.start();
    } catch (e) {
      rec = null;
    }
    loop();
    return true;
  };
  $('[data-vr=x]', root).onclick = () => {
    setM('idle');
    paint(Array(N + 1).fill(0.12));
  };
  $('[data-vr=send]', root).onclick = () => {
    const t = (text + ' ' + interim).trim();
    setM('idle');
    if (t) onSend(t);
  };
  setM('idle');
  return {
    toggle: async () => {
      if (mode === 'rec') {
        review();
        return 'review';
      }
      const ok = await start();
      return ok ? 'rec' : 'idle';
    },
    mode: () => mode,
    stop: () => {
      stopAudio();
      try {
        rec && rec.abort();
      } catch (e) {}
      setM('idle');
    },
  };
}
