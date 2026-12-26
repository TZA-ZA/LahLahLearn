/* "A copy of your data": everything the account holds, as one page that opens in any browser and can be printed.
   The same data for a computer program is inside it as a file. It is put together here, with the parent's own rights,
   so the page can never contain more than the parent may see. */
import { child, progress } from '../kit/app';
import { cloud, family, userId } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import './copy-words';

type Row = Record<string, unknown>;
interface Part {
  title: string;
  rows: Row[];
}

const esc = (x: unknown): string =>
  String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

async function parts(): Promise<Part[]> {
  const db = cloud(),
    fam = family();
  if (!db || !fam)
    return [
      { title: t('Children'), rows: [{ ...child() }] },
      { title: t('What was learned'), rows: [{ ...progress() }] },
    ];
  const out: Part[] = [];
  const get = async (title: string, table: string, column: string, value: string | string[]): Promise<Row[]> => {
    const q = db.from(table).select('*');
    const { data, error } = await (Array.isArray(value) ? q.in(column, value) : q.eq(column, value)).limit(5000);
    // a copy with a hole in it must not look complete
    if (error) throw new Error(error.message);
    out.push({ title: t(title), rows: data as Row[] });
    return data as Row[];
  };
  const me = userId()!,
    id = fam.family_id;
  await get('Your account', 'profiles', 'id', me);
  await get('Your family', 'families', 'id', id);
  const kids = (await get('Children', 'children', 'family_id', id)).map(k => String(k.id));
  await get('What was learned', 'progress', 'family_id', id);
  await get('Learning time by day', 'daily_activity', 'family_id', id);
  await get('People in the Care Circle', 'family_members', 'family_id', id);
  await get('Invites you sent', 'invites', 'family_id', id);
  await get('Alerts that a child is hurt', 'hurt_alerts', 'family_id', id);
  await get('Shared notes', 'shared_notes', 'family_id', id);
  await get('Check-ups', 'appointments', 'family_id', id);
  const chats = (await get('Chats with therapists and teachers', 'care_threads', 'family_id', id)).map(x => String(x.id));
  if (chats.length) await get('Messages', 'care_messages', 'thread_id', chats);
  await get('Therapists you asked', 'care_requests', 'family_id', id);
  await get('Classes at school', 'class_children', 'family_id', id);
  if (kids.length) {
    await get('Homework done', 'assignment_done', 'child_id', kids);
    await get('Register', 'attendance', 'child_id', kids);
  }
  await get('What helps your child', 'support_plans', 'family_id', id);
  await get('Competitions', 'competition_entries', 'family_id', id);
  await get('Hall of Fame', 'leaderboard', 'family_id', id);
  const { data, error } = await db
    .from('community_posts')
    .select('board, author_name, avatar, sticker, body, rating, created_at')
    .eq('author_id', me);
  if (error) throw new Error(error.message);
  out.push({ title: t('Posts in the community'), rows: data as Row[] });
  await get('Questions to the AI helper, counted by day', 'ai_credits', 'family_id', id);
  return out;
}

const DAY = /^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:?\d{2})$/;
function value(x: unknown): string {
  if (x === null || x === undefined || x === '') return '';
  if (typeof x === 'string')
    return esc(DAY.test(x) ? new Date(x).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' }) : x);
  if (Array.isArray(x) && x.every(y => typeof y !== 'object')) return esc(x.join(', '));
  if (typeof x === 'object')
    return `<dl>${Object.entries(x)
      .filter(([, y]) => value(y) !== '')
      .map(([k, y]) => `<dt>${esc(k)}</dt><dd>${value(y)}</dd>`)
      .join('')}</dl>`;
  return esc(x);
}

/** The page. Exported for the test. */
export function pageOf(list: Part[], now: Date): string {
  const raw = JSON.stringify(Object.fromEntries(list.map(p => [p.title, p.rows])), null, 1);
  return `<!doctype html>
<html lang="${esc(locale())}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t('Your data at LahLahLearn'))}</title>
<style>
body{max-width:860px;margin:0 auto;padding:32px 20px 80px;font:16px/1.55 system-ui,sans-serif;color:#1c2520;background:#fff}
h1{font-size:1.8rem;margin:0}h2{font-size:1.2rem;margin:40px 0 8px}
.row{padding:12px 0;border-top:1px solid #ddd}
dl{display:grid;grid-template-columns:minmax(110px,24%) 1fr;gap:4px 16px;margin:0}dt{color:#5b665f}dd{margin:0;min-width:0;overflow-wrap:anywhere;white-space:pre-line}
</style>
</head>
<body>
<h1>${esc(t('Your data at LahLahLearn'))}</h1>
<p>${esc(t('Made on {date}. Keep this file safe: it is about your child.', { date: now.toLocaleString(locale(), { dateStyle: 'long', timeStyle: 'short' }) }))}</p>
<p>${esc(t('The names of the fields are in English, as they are in our database.'))} ${esc(
    t(
      'Pictures your child drew are only on the device where they were drawn. Your password and your PIN are kept in a form that nobody can read, so they are not in this copy.',
    ),
  )}</p>
<p><a download="lahlahlearn-data.json" href="data:application/json;charset=utf-8,${encodeURIComponent(raw).replace(/'/g, '%27')}">${esc(t('The same data for a computer program'))}</a></p>
${list
  .map(
    p =>
      `<h2>${esc(p.title)}</h2>\n${p.rows.length ? p.rows.map(r => `<div class="row">${value(r)}</div>`).join('\n') : `<p>${esc(t('Nothing is kept here.'))}</p>`}`,
  )
  .join('\n')}
</body>
</html>
`;
}

export async function saveCopy(): Promise<void> {
  const now = new Date(),
    file = new Blob([pageOf(await parts(), now)], { type: 'text/html' }),
    a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = `lahlahlearn-data-${now.toISOString().slice(0, 10)}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
