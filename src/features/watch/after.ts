/* A fall, and then crying: the child is hurt. Safety watch sees the fall, the microphone helper hears the crying. */
const LISTEN = 60_000;

export class AfterFall {
  private at = -Infinity;
  fell(t: number): void {
    this.at = t;
  }
  /** the family knows already, or everything is fine */
  over(): void {
    this.at = -Infinity;
  }
  /** `crying` from 0 to 1. True once for each fall, as soon as the crying is clear. */
  hurt(t: number, crying: number): boolean {
    if (crying < 0.6 || t - this.at > LISTEN) return false;
    this.over();
    return true;
  }
}
