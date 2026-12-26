/* Tells the family that a child is hurt. Only what kind of hurt it is goes out, never the words of the child.
   Without internet it waits and is sent later. The same thing is not sent again and again. */

/** pain: something hurts. person: somebody hurt the child. words: the child may want to hurt themselves */
export type Alarm = 'pain' | 'person' | 'words';
export interface Post {
  family: string;
  child: string;
  kind: Alarm;
  /** a part of the body, or who it was. Never free text */
  detail: string;
  urgent: boolean;
  lang: string;
  /** when it happened, in milliseconds */
  at: number;
}
/** What the outside world does for it. The app gives the real ones (family.ts), a test gives its own. */
export interface Ways {
  now(): number;
  /** null: there is no account, everything stays on this device */
  account(): { family: string; child: string; lang: string } | null;
  /** false when it did not get through */
  send(p: Post): Promise<boolean>;
  keep(list: Post[]): void;
  kept(): Post[];
  /** a note in the alerts of this device */
  here(kind: Alarm, detail: string): void;
}
export type Outcome = 'sent' | 'later' | 'here' | 'again';

const AGAIN = 10 * 60_000,
  A_DAY = 24 * 3_600_000;

export class Teller {
  private told = new Map<string, number>();
  private busy: Promise<void> | null = null;
  constructor(private ways: Ways) {}

  async tell(kind: Alarm, detail = '', urgent = false): Promise<Outcome> {
    const w = this.ways,
      at = w.now(),
      who = w.account(),
      key = [who?.child ?? '', kind, detail, urgent].join();
    if (at - (this.told.get(key) ?? -Infinity) < AGAIN) return 'again';
    this.told.set(key, at);
    if (!who) {
      w.here(kind, detail);
      return 'here';
    }
    const p: Post = { ...who, kind, detail, urgent, at };
    if (await this.try(p)) return 'sent';
    w.keep([...w.kept(), p]);
    return 'later';
  }

  /** Sends what had to wait. Call it when the internet is back. */
  flush(): Promise<void> {
    this.busy ??= this.empty().finally(() => (this.busy = null));
    return this.busy;
  }
  private async empty(): Promise<void> {
    const w = this.ways;
    for (const p of w.kept()) {
      if (w.now() - p.at < A_DAY && !(await this.try(p))) continue;
      // taken off one by one: something new may have been added meanwhile
      w.keep(w.kept().filter(x => !(x.at === p.at && x.kind === p.kind && x.detail === p.detail && x.child === p.child)));
    }
  }
  private try(p: Post): Promise<boolean> {
    return this.ways.send(p).catch(() => false);
  }
}
