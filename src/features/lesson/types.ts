/* What a lesson is made of. Texts are [English, Bahasa Melayu, Chinese]; plain strings stay the same in every language. */
export type T3 = readonly [string, string, string];
export type Txt = T3 | string;

/** Something to look at: one or more pictures, a colour, a shape, a word, a clock or money. */
export interface Look {
  /** a picture from assets/things */
  pic?: string;
  /** how many of that picture */
  n?: number;
  /** how many of them are crossed out */
  out?: number;
  /** a picture from assets/scenes */
  scene?: string;
  /** a film from films/books */
  film?: string;
  /** an emoji with a soft 3D picture */
  emo?: string;
  /** a short film from somewhere else, for example a hand sign */
  clip?: { src: string; poster: string; label: string };
  /** a face from assets/faces */
  face?: string;
  /** a colour swatch */
  col?: string;
  shape?: 'circle' | 'square' | 'triangle' | 'rectangle' | 'star' | 'heart';
  /** words shown large */
  text?: Txt;
  clock?: { h: number; half?: boolean };
  /** money in sen */
  money?: number;
  /** drawn smaller or larger than usual */
  size?: number;
}
export interface Opt extends Look {
  /** what is read out loud when the text is not enough */
  say?: Txt;
}
interface Base {
  q: Txt;
  show?: Look;
  hint?: Txt;
}
export type Task =
  | (Base & { k: 'pick'; /** the first one is right */ opts: Opt[] })
  | (Base & { k: 'count'; pic: string; n: number })
  | (Base & { k: 'give'; pic: string; n: number; of: number })
  | (Base & { k: 'add'; pic: string; a: number; b: number })
  | (Base & { k: 'take'; pic: string; n: number; out: number })
  | (Base & { k: 'sort'; bins: Opt[]; items: { o: Opt; in: number }[] })
  | (Base & { k: 'match'; pairs: [Opt, Opt][] })
  | (Base & { k: 'order'; items: Opt[] })
  | (Base & { k: 'build'; parts: string[]; extra?: string[]; join?: string })
  | (Base & { k: 'pay'; sen: number })
  | (Base & { k: 'clock'; h: number; half?: boolean })
  | (Base & { k: 'find'; items: { o: Opt; ok: boolean }[] })
  | (Base & { k: 'trace'; ch: string });
export type Make = () => Task;

/** The six learning areas of Malaysia's Preschool Curriculum 2026. */
export type Area = 'social' | 'body' | 'values' | 'language' | 'create' | 'think';

export interface Unit {
  id: string;
  name: T3;
  /** what the child can do afterwards, for grown-ups */
  goal: T3;
  area: Area;
  /** the picture on the path, from assets/rooms or assets/scenes */
  pic: string;
  /** which skill it counts for in the Care Circle */
  skill: 'num' | 'read' | 'pat' | 'feel' | 'know' | 'life';
  look: { show: Look; text: T3 }[];
  play: Make[];
  ask: Make[];
  /** something small to do away from the screen */
  real: T3;
}
