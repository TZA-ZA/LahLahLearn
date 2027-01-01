/* What the screens may ask the game to do. */
import type { Dress } from '../people/crowd';
import type { Town } from '../town/build';
import type { CourseName } from './courses';
import type { CitySave } from './save';

export type Show =
  { what: 'car'; kind: string; paint: number } | { what: 'boat'; kind: string } | { what: 'home'; id: string } | { what: 'me' } | null;
export interface City {
  readonly save: CitySave;
  readonly town: Town;
  readonly map: HTMLCanvasElement;
  me(): { x: number; z: number };
  /** writes the save */
  keep(): void;
  earn(n: number): void;
  pay(n: number): boolean;
  /** shows a car, a boat or a home in the real city behind the sheet */
  show(what: Show): void;
  way(place: string | null): void;
  readonly goalId: string | null;
  bus(place: string): void;
  course(name: CourseName): void;
  job(name: 'post' | 'park'): void;
  /** the job or course that runs now */
  readonly busy: string | null;
  /** sits in a car, boat or plane */
  readonly riding: boolean;
  /** the browser saves power and shows fewer pictures than the chip could draw */
  held(): boolean;
  stop(): void;
  /** starts a skill for real life, or shows the way home first */
  skill(id: string): void;
  sleep(): void;
  bring(kind: string): boolean;
  bought(what: 'car' | 'boat' | 'home', id: string): void;
  dress(d: Dress): void;
  set(): void;
  say(text: string): void;
  /** the child asked to hear it: always */
  hear(text: string): void;
  /** a lesson is finished */
  done(lesson: string): void;
  tell(text: string, secs?: number): void;
  sound: { tap(): void; right(): void; wrong(): void; win(): void; coin(): void; door(): void };
  open(name: string): void;
  close(): void;
}
