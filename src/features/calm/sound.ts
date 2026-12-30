/* A soft chord and the sound of breath, made in the browser. No files, very quiet. */
export interface CalmSound {
  /** `b` is how full the breath is (0 to 1), `flow` how fast the air moves, `out` which way */
  breath(b: number, flow: number, out: boolean): void;
  stop(): void;
}
export function calmSound(): CalmSound | null {
  try {
    const ctx = new AudioContext(),
      all = ctx.createGain(),
      soft = ctx.createBiquadFilter(),
      air = ctx.createGain(),
      nose = ctx.createBiquadFilter(),
      mouth = ctx.createBiquadFilter(),
      noseOn = ctx.createGain(),
      mouthOn = ctx.createGain();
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
    // moving air has more low sound than high. In goes through the nose, thin and bright; out through the mouth, warm and round
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
      d = noise.getChannelData(0);
    let p0 = 0,
      p1 = 0,
      p2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      p0 = 0.99765 * p0 + w * 0.099046;
      p1 = 0.963 * p1 + w * 0.2965164;
      p2 = 0.57 * p2 + w * 1.0526913;
      d[i] = (p0 + p1 + p2 + w * 0.1848) * 0.24;
    }
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    nose.type = 'bandpass';
    nose.frequency.value = 1500;
    nose.Q.value = 0.9;
    mouth.type = 'bandpass';
    mouth.frequency.value = 520;
    mouth.Q.value = 0.55;
    noseOn.gain.value = 0;
    mouthOn.gain.value = 0;
    air.gain.value = 0;
    src.connect(nose).connect(noseOn).connect(air);
    src.connect(mouth).connect(mouthOn).connect(air);
    air.connect(ctx.destination);
    src.start();
    all.gain.setTargetAtTime(0.07, ctx.currentTime, 1.4);
    let over = false;
    return {
      breath(b, flow, out) {
        if (over) return;
        const t = ctx.currentTime;
        all.gain.setTargetAtTime(0.05 + 0.05 * b, t, 0.3);
        air.gain.setTargetAtTime(Math.min(1, flow * 1.5), t, 0.12);
        noseOn.gain.setTargetAtTime(out ? 0 : 0.13, t, 0.1);
        mouthOn.gain.setTargetAtTime(out ? 0.12 : 0, t, 0.1);
        nose.frequency.setTargetAtTime(1250 + 700 * b, t, 0.2);
        mouth.frequency.setTargetAtTime(380 + 320 * b, t, 0.2);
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
