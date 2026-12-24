import { cloud, family, Offline, rpc, userId } from '../kit/cloud';
import type { Api, Homework, Klass, Mark, MyClass, Notice, Person, Plan, Pupil, Register } from './types';

const db = () => {
  const c = cloud() ?? null;
  if (!c) throw new Offline();
  return c;
};
type Answer = { data: unknown; error: { message: string } | null };
const got = <T>(r: Answer): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
};

/** The school pages, talking to our database. Every table checks by itself who may see and change what. */
export const live: Api = {
  example: false,
  people: async school =>
    got<Person[]>(
      await db().from('school_members').select('user_id,role,display_name,approved').eq('school_id', school).order('created_at'),
    ),
  approve: (p_school, p_user, p_yes, p_role) => rpc('school_approve', { p_school, p_user, p_yes, p_role }),
  teacherCode: async (p_school, p_new = false) => (await rpc<{ teacher_code: string }>('school_codes', { p_school, p_new })).teacher_code,
  classes: async school =>
    got<Klass[]>(await db().from('classes').select('id,school_id,name,teacher_id,archived').eq('school_id', school).order('created_at')),
  saveClass: (school, c) =>
    rpc('class_save', { p_school: school, p_class: c.id, p_name: c.name, p_teacher: c.teacher, p_archive: c.archived ?? false }),
  classCode: (p_class, p_new = false) => rpc('class_code', { p_class, p_new }),
  families: async ids => {
    if (!ids.length) return {};
    const rows = got<{ class_id: string; family_id: string }[]>(
      await db().from('class_children').select('class_id,family_id').in('class_id', ids),
    );
    return Object.fromEntries(ids.map(id => [id, new Set(rows.filter(r => r.class_id === id).map(r => r.family_id)).size]));
  },
  pupils: p_class => rpc<Pupil[]>('class_progress', { p_class }),
  dropPupil: async (klass, child) => void got(await db().from('class_children').delete().eq('class_id', klass).eq('child_id', child)),
  register: async (ids, since) => {
    const out: Record<string, Register> = Object.fromEntries(ids.map(id => [id, {}]));
    if (!ids.length) return out;
    const rows = got<{ class_id: string; child_id: string; day: string; status: Mark }[]>(
      await db().from('attendance').select('class_id,child_id,day,status').in('class_id', ids).gte('day', since).limit(5000),
    );
    for (const r of rows) (out[r.class_id]![r.child_id] ??= {})[r.day] = r.status;
    return out;
  },
  mark: (p_class, p_day, p_marks) => rpc('attendance_save', { p_class, p_day, p_marks }),
  homework: async klass =>
    got<(Omit<Homework, 'done'> & { assignment_done: { child_id: string }[] })[]>(
      await db()
        .from('assignments')
        .select('id,title,route,note,due_on,created_at,assignment_done(child_id)')
        .eq('class_id', klass)
        .order('created_at', { ascending: false })
        .limit(40),
    ).map(({ assignment_done, ...h }) => ({ ...h, done: assignment_done.map(d => d.child_id) })),
  give: async (class_id, h) =>
    void got(
      await db()
        .from('assignments')
        .insert({ class_id, ...h }),
    ),
  dropHomework: async id => void got(await db().from('assignments').delete().eq('id', id)),
  finish: async (assignment_id, child_id) => {
    const r = await db().from('assignment_done').insert({ assignment_id, child_id });
    if (r.error && r.error.code !== '23505') throw new Error(r.error.message);
  },
  notices: async (school, klass) => {
    let q = db()
      .from('notices')
      .select('id,class_id,title,body,by_name,created_at,created_by,notice_reads(user_id)')
      .eq('school_id', school)
      .order('created_at', { ascending: false })
      .limit(40);
    if (klass) q = q.or(`class_id.is.null,class_id.eq.${klass}`);
    const me = userId();
    return got<(Omit<Notice, 'mine' | 'reads' | 'read'> & { created_by: string | null; notice_reads: { user_id: string }[] })[]>(
      await q,
    ).map(({ created_by, notice_reads, ...n }) => ({
      ...n,
      mine: created_by === me,
      reads: notice_reads.filter(x => x.user_id !== created_by).length,
      read: created_by === me || notice_reads.some(x => x.user_id === me),
    }));
  },
  post: async (school_id, class_id, n) =>
    void got(
      await db()
        .from('notices')
        .insert({ school_id, class_id, ...n }),
    ),
  dropNotice: async id => void got(await db().from('notices').delete().eq('id', id)),
  seen: async notice_id => {
    const r = await db().from('notice_reads').insert({ notice_id });
    if (r.error && r.error.code !== '23505') throw new Error(r.error.message);
  },
  plans: async ids => {
    if (!ids.length) return {};
    const rows = got<{ child_id: string; data: Plan }[]>(await db().from('support_plans').select('child_id,data').in('child_id', ids));
    return Object.fromEntries(rows.map(r => [r.child_id, r.data]));
  },
  savePlan: (p_child, p_data) => rpc('support_save', { p_child, p_data }),
  mine: async () => {
    const f = family();
    if (!f) return [];
    type Row = { child_id: string; share: boolean; classes: (Klass & { schools: { name: string } | null }) | null };
    const rows = got<Row[]>(
      await db()
        .from('class_children')
        .select('child_id,share,classes(id,school_id,name,teacher_id,archived,schools(name))')
        .eq('family_id', f.family_id)
        .order('joined_at'),
    );
    return rows
      .filter(r => r.classes && !r.classes.archived)
      .map<MyClass>(r => ({
        klass: r.classes!,
        school: r.classes!.schools?.name ?? '',
        child: { id: r.child_id, name: f.children.find(c => c.id === r.child_id)?.name.split(/\s+/)[0] ?? '' },
        share: r.share,
      }));
  },
  join: (p_code, p_child, p_share) => rpc('class_join', { p_code, p_child, p_share }),
  share: async (klass, child, share) =>
    void got(await db().from('class_children').update({ share }).eq('class_id', klass).eq('child_id', child)),
};
