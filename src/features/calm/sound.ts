/* A soft chord and the sound of breath, made in the browser. No files, very quiet. */
export interface CalmSound {
  /** `b` is how full the breath is (0 to 1), `flow` how fast the air moves */
  breath(b: number, flow: number): void;
  stop(): void;
}
export function calmSound(): CalmSound | null {
  try {
    const ctx = new AudioContext(),
      all = ctx.createGain(),
      soft = ctx.createBiquadFilter(),
      air = ctx.createGain(),
      band = ctx.createBiquadFilter();
    all.gain.value = 0;
    all.connect(ctx.destination);
    soft.type = 'lowpass';
    soft.frequency.value = 850;
    soft.connect(all);
    for (const [f, g] of [
      [98, 0.16],
      [196, 0.22],
      [293.66, 0.14],
      [392, 0.07],
    ] as const) {
      const o = ctx.createOscillator(),
        v = ctx.createGain();
      o.type = f < 100 ? 'triangle' : 'sine';
      o.frequency.value = f;
      v.gain.value = g;
      o.connect(v).connect(soft);
      o.start();
    }
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
      d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    band.type = 'bandpass';
    band.frequency.value = 700;
    band.Q.value = 0.7;
    air.gain.value = 0;
    src.connect(band).connect(air).connect(ctx.destination);
    src.start();
    all.gain.setTargetAtTime(0.07, ctx.currentTime, 1.4);
    let over = false;
    return {
      breath(b, flow) {
        if (over) return;
        const t = ctx.currentTime;
        all.gain.setTargetAtTime(0.05 + 0.05 * b, t, 0.3);
        air.gain.setTargetAtTime(Math.min(0.05, flow * 0.045), t, 0.14);
        band.frequency.setTargetAtTime(500 + 700 * b, t, 0.3);
      },
      stop() {
        if (over) return;
        over = true;
        all.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
        air.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
        setTimeout(() => void ctx.close().catch(() => undefined), 900);
      },
    };
  } catch {
    return null;
  }
}
