/* The microphone helper's ear for crying. The model (4 MB) and its library (6 MB) are fetched only when a grown-up switches the
   helper on, from our own site. It works in a worker on this device; the sound never leaves it. */
import { type Answer, type Heard, heardIn, WANTED } from '../calm/cry';

interface Reply {
  id: number;
  ok?: boolean;
  heard?: Answer[];
  problem?: string;
}
export class Ears {
  private n = 0;
  private waiting = new Map<number, (r: Reply | null) => void>();
  private constructor(private worker: Worker) {
    worker.onmessage = (e: MessageEvent<Reply>) => {
      this.waiting.get(e.data.id)?.(e.data);
      this.waiting.delete(e.data.id);
    };
    worker.onerror = () => this.close();
  }
  /** Null when this device cannot do it, or the files cannot be fetched. Everything else goes on working without it. */
  static async open(): Promise<Ears | null> {
    let ears: Ears | null = null;
    try {
      ears = new Ears(new Worker(new URL('hearing/worker.js', document.baseURI)));
      const r = await ears.ask({ names: WANTED });
      if (r?.ok) return ears;
      console.warn('ears', r?.problem);
    } catch (e) {
      console.warn('ears', e);
    }
    ears?.close();
    return null;
  }
  private ask(what: object, move: Transferable[] = []): Promise<Reply | null> {
    const id = ++this.n;
    return new Promise(done => {
      this.waiting.set(id, done);
      this.worker.postMessage({ id, ...what }, move);
    });
  }
  /** Still thinking about the last second? Then the next one is left out. */
  get busy(): boolean {
    return this.waiting.size > 0;
  }
  /** `sound` is one second, `rate` its samples a second. The sound is handed over, not copied. */
  async hear(sound: Float32Array<ArrayBuffer>, rate: number): Promise<Heard | null> {
    const r = await this.ask({ sound, rate }, [sound.buffer]);
    return r?.heard ? heardIn(r.heard) : null;
  }
  close(): void {
    this.worker.terminate();
    this.waiting.forEach(done => done(null));
    this.waiting.clear();
  }
}
