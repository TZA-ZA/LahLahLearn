import type { Kind, Wear } from '../../shared/outfits';

export type Role = 'staff' | 'teacher';
export type Mark = 'here' | 'late' | 'away' | 'sick';

export interface School {
  id: string;
  name: string;
  country: string;
  town: string;
  role: Role;
  approved: boolean;
}
export interface Person {
  user_id: string;
  role: Role;
  display_name: string;
  approved: boolean;
}
export interface Klass {
  id: string;
  school_id: string;
  name: string;
  teacher_id: string | null;
  archived: boolean;
}
/** A child in a class. Numbers are there only when the parents share progress. */
export interface Pupil {
  id: string;
  name: string;
  buddy: Kind;
  wear: Wear;
  share: boolean;
  minutes?: number;
  days?: number;
  last?: string | null;
  lessons?: number;
  stars?: number;
  mastery?: Record<string, number>;
  signs?: Record<string, Record<string, number>>;
}
export interface Homework {
  id: string;
  title: string;
  route: string;
  note: string;
  due_on: string | null;
  created_at: string;
  done: string[];
}
export interface Notice {
  id: string;
  class_id: string | null;
  title: string;
  body: string;
  by_name: string;
  created_at: string;
  mine: boolean;
  /** families who opened it: known to the writer and to school staff */
  reads: number;
  read: boolean;
}
/** What helps one child, in the words of the people who know them */
export interface Plan {
  first?: string;
  tags?: string[];
  likes?: string;
  hard?: string;
  helps?: string;
  tells?: string;
  upset?: string;
}
export interface MyClass {
  klass: Klass;
  school: string;
  child: { id: string; name: string };
  share: boolean;
}
/** child id -> day -> mark */
export type Register = Record<string, Record<string, Mark>>;

export interface Api {
  example: boolean;
  people(school: string): Promise<Person[]>;
  approve(school: string, user: string, yes: boolean, role: Role): Promise<void>;
  teacherCode(school: string, fresh?: boolean): Promise<string>;
  classes(school: string): Promise<Klass[]>;
  saveClass(school: string, c: { id: string | null; name: string; teacher: string | null; archived?: boolean }): Promise<string>;
  classCode(klass: string, fresh?: boolean): Promise<string>;
  families(classes: string[]): Promise<Record<string, number>>;
  pupils(klass: string): Promise<Pupil[]>;
  dropPupil(klass: string, child: string): Promise<void>;
  register(classes: string[], since: string): Promise<Record<string, Register>>;
  mark(klass: string, day: string, marks: Record<string, Mark>): Promise<void>;
  homework(klass: string): Promise<Homework[]>;
  give(klass: string, h: { title: string; route: string; note: string; due_on: string | null }): Promise<void>;
  dropHomework(id: string): Promise<void>;
  finish(id: string, child: string): Promise<void>;
  notices(school: string, klass: string | null): Promise<Notice[]>;
  post(school: string, klass: string | null, n: { title: string; body: string; by_name: string }): Promise<void>;
  dropNotice(id: string): Promise<void>;
  seen(id: string): Promise<void>;
  plans(children: string[]): Promise<Record<string, Plan>>;
  savePlan(child: string, plan: Plan): Promise<void>;
  mine(): Promise<MyClass[]>;
  join(code: string, child: string, share: boolean): Promise<{ ok: boolean; class?: string; school?: string }>;
  share(klass: string, child: string, on: boolean): Promise<void>;
}
