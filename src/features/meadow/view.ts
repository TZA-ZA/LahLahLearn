/* What the 3D World tells its buttons, and what the buttons may ask the 3D World to do. */
export interface Stop {
  /** the place where the game is */
  place: string;
  name: string;
  done: boolean;
}
export interface View {
  /** today's trail: three games in three places */
  day: number;
  stops: Stop[];
  /** the stop that is next, or the number of stops when all are done */
  next: number;
  /** where the buddy is walking to by itself */
  way: { place: string; name: string } | null;
  /** the buddy stands at this stop of today's trail */
  stop: number | null;
  /** the place in the middle of the world that the buddy stands at */
  near: { place: string; name: string; say: string } | null;
  /** stars picked up today, of five */
  stars: number;
}
export interface Spot {
  id: string;
  name: string;
  x: number;
  z: number;
  group: 'play' | 'learn' | 'rest';
}
export interface Moves {
  spots(): Spot[];
  goStop(k?: number): void;
  goTo(id: string): void;
  halt(): void;
  play(): void;
  enter(): void;
  jump(): void;
  /** -1 to 1 in both directions, 0 and 0 to stand still */
  steer(x: number, y: number): void;
  buddy(name: string): void;
  /** something from the treasure chests: wear it, call it, or put it down here */
  wear(): void;
  pal(): void;
  put(id: string): void;
  takeAway(id: string): void;
}

const empty: View = { day: 1, stops: [], next: 0, way: null, stop: null, near: null, stars: 0 };
let now: View = empty;
const hears = new Set<() => void>();
export const view = {
  get: (): View => now,
  set(v: Partial<View>): void {
    now = { ...now, ...v };
    hears.forEach(f => f());
  },
  reset(): void {
    now = empty;
  },
  on(f: () => void): () => void {
    hears.add(f);
    return () => hears.delete(f);
  },
};
