/* The islands with a type, for the newer files. */
import { ZONES } from '../world/zones.js';

export interface Isle {
  id: string;
  name: string;
  icon: string;
  c: [x: number, z: number];
  r: number;
  baby: string;
}
export const ISLES = ZONES as unknown as readonly Isle[];
export const isle = (k: number): Isle => ISLES[k]!;

export const KAMPUNG = 8,
  FOREST = 9,
  DUNES = 10;
