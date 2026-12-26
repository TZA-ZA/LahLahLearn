// POST { family_id, child_id, kind, answered?, detail?, urgent?, lang?, at? } -> { sent, to, saved?, again? }
// Two kinds of alerts:
//  * Safety watch: fall, cries (a fall and then crying), still, slump, away, help, hits, okay. Told to the parents and the emergency contacts saved for this child.
//  * a child says that it hurts: pain, person, words. Told to the parents only, and kept for them in hurt_alerts.
// Only addresses the family saved are used, and only words from text.ts: nothing from the request gets into an email.
import { esc, HttpError, isEmail, json, plainName, readJson, serveJson, TZ } from '../_shared/http.ts';
import { adminClient, requireUser, roleIn, within } from '../_shared/clients.ts';
import { layout, sendMail } from '../_shared/email.ts';
import { contactsLine, detailOf, HURT, type Hurt, hurtLetter, langOf, type Letter, SAW, type Saw, timeLine, watchLetter } from './text.ts';

const MINUTE = 60_000;
interface Body {
  family_id?: string;
  child_id?: string;
  kind?: string;
  answered?: boolean;
  detail?: string;
  urgent?: boolean;
  lang?: string;
  /** when it happened, for an alert that had to wait for the internet */
  at?: string;
}
type Contact = { n?: string; p?: string; e?: string };

export const handler = serveJson(async req => {
  if (req.method !== 'POST') throw new HttpError(405, 'Use POST.');
  const { db } = await requireUser(req);
  const b = await readJson<Body>(req);
  if (typeof b.family_id !== 'string' || !(await roleIn(db, b.family_id))) throw new HttpError(403, 'You are not in this family.');
  if (typeof b.child_id !== 'string' || !/^[A-Za-z0-9_-]{3,40}$/.test(b.child_id)) throw new HttpError(400, 'Missing child.');
  const admin = adminClient(),
    family = b.family_id,
    childId = b.child_id,
    lang = langOf(b.lang);

  const { data: child } = await admin
    .from('children')
    .select('profile, display_name')
    .eq('id', childId)
    .eq('family_id', family)
    .maybeSingle();
  if (!child) throw new HttpError(404, 'Child not found.');
  const name = plainName(child.profile?.name || child.display_name) || { en: 'Your child', ms: 'Anak anda', zh: '您的孩子' }[lang];
  const contacts: Contact[] = Array.isArray(child.profile?.safety?.contacts) ? child.profile.safety.contacts : [];

  const parents = async (): Promise<string[]> => {
    const { data: members } = await admin.from('family_members').select('user_id').eq('family_id', family).eq('role', 'parent');
    const ids = (members ?? []).map(m => m.user_id);
    const { data } = ids.length ? await admin.from('profiles').select('email').in('id', ids) : { data: [] };
    return (data ?? []).map(p => p.email);
  };
  const mail = async (list: unknown[], x: Letter, at: Date, phones = ''): Promise<{ sent: boolean; to: number }> => {
    const to = [...new Set(list.filter(isEmail).map(e => e.toLowerCase()))].slice(0, 8);
    if (!to.length) return { sent: false, to: 0 };
    const time = timeLine(lang, at, TZ()),
      p = (s: string): string => `<p style="margin:0 0 12px">${esc(s)}</p>`;
    const html = layout(
      x.subject,
      `<p style="font-size:17px;margin:0 0 12px"><b>${esc(x.line)}</b></p>${p(time)}${x.more.map(p).join('')}` +
        (x.steps.length
          ? `<ol style="margin:0 0 12px;padding-left:22px">${x.steps.map(s => `<li style="margin:0 0 8px">${esc(s)}</li>`).join('')}</ol>`
          : '') +
        phones +
        `<p style="margin:16px 0 0;font-size:12px;color:#6c746d">${esc(x.foot)}</p>`,
    );
    const text = [x.line, time, ...x.more, ...x.steps.map((s, i) => `${i + 1}. ${s}`), '', x.foot].join('\n');
    const r = await sendMail(admin, { to, subject: x.subject, html, text, kind: 'safety', familyId: family });
    return { sent: r.sent, to: to.length };
  };

  /* ---------- a child says that it hurts ---------- */
  if ((HURT as readonly string[]).includes(String(b.kind))) {
    const kind = b.kind as Hurt,
      detail = detailOf(kind, b.detail),
      urgent = b.urgent === true,
      now = Date.now(),
      told = typeof b.at === 'string' ? Date.parse(b.at) : NaN,
      at = Number.isFinite(told) && told < now + 5 * MINUTE ? Math.min(told, now) : now;
    if (now - at > 24 * 60 * MINUTE) return json({ sent: false, old: true });
    await within(admin, 'hurt', 12, 3600, childId);
    const near = (m: number): string => new Date(at + m * MINUTE).toISOString();
    const { data: same } = await admin
      .from('hurt_alerts')
      .select('id')
      .eq('child_id', childId)
      .eq('kind', kind)
      .eq('detail', detail)
      .gte('created_at', near(-10))
      .lte('created_at', near(10))
      .limit(1);
    if (same?.length) return json({ sent: false, again: true });
    const { error } = await admin
      .from('hurt_alerts')
      .insert({ family_id: family, child_id: childId, kind, detail, urgent, created_at: new Date(at).toISOString() });
    if (error) console.error('hurt alert not kept', error.message);
    const r = await mail(await parents(), hurtLetter(kind, detail, urgent, lang, name), new Date(at));
    if (error && !r.sent) throw new HttpError(500, 'The alert could not be sent. Please try again.');
    return json({ ...r, saved: !error });
  }

  /* ---------- Safety watch ---------- */
  const kind = b.kind === 'okay' ? 'okay' : Object.hasOwn(SAW, String(b.kind)) ? (b.kind as Saw) : 'fall';
  const { count } = await admin
    .from('email_log')
    .select('id', { count: 'exact', head: true })
    .eq('family_id', family)
    .eq('kind', 'safety')
    .gte('created_at', new Date(Date.now() - 10 * MINUTE).toISOString());
  if ((count ?? 0) >= 20) return json({ sent: false, limited: true });
  const phones = contacts
    .filter(c => c?.p)
    .map(c => `${esc(c.n || 'Contact')}: <a href="tel:${esc(String(c.p).replace(/[^\d+]/g, ''))}">${esc(c.p)}</a>`)
    .join('<br>');
  const list = kind === 'hits' ? await parents() : [...(await parents()), ...contacts.map(c => c?.e)];
  return json(
    await mail(
      list,
      watchLetter(kind, b.answered, lang, name),
      new Date(),
      kind !== 'okay' && kind !== 'hits' && phones ? `<p style="margin:0 0 12px">${esc(contactsLine(lang))}<br>${phones}</p>` : '',
    ),
  );
});
