// POST { competition_id, child_id, level, nickname, country, answers } — marks a child's competition entry.
// The questions are made again here from the competition's seed and marked against the answers, so nobody can send
// in a score. One entry for each child in each competition; sending again returns the first result.
import { HttpError, json, readJson, serveJson } from '../_shared/http.ts';
import { adminClient, requireUser, roleIn } from '../_shared/clients.ts';
import { isNickname, type Level, makeSet, mark, SET_SIZE, type Topic } from '../_shared/questions.ts';

interface Body {
  competition_id?: unknown;
  child_id?: unknown;
  level?: unknown;
  nickname?: unknown;
  country?: unknown;
  answers?: unknown;
}

export const handler = serveJson(async req => {
  if (req.method !== 'POST') throw new HttpError(405, 'Use POST.');
  const { user, db } = await requireUser(req);
  const b = await readJson<Body>(req);
  if (typeof b.competition_id !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.competition_id)) throw new HttpError(400, 'Missing competition.');
  if (typeof b.child_id !== 'string' || !/^[A-Za-z0-9_-]{3,40}$/.test(b.child_id)) throw new HttpError(400, 'Missing child.');
  if (b.level !== 1 && b.level !== 2 && b.level !== 3) throw new HttpError(400, 'Choose an age group.');
  if (!isNickname(b.nickname)) throw new HttpError(400, 'Please pick one of the nicknames.');
  if (typeof b.country !== 'string' || !/^[A-Z]{2}$/.test(b.country)) throw new HttpError(400, 'Please choose a country.');
  if (!Array.isArray(b.answers) || b.answers.length !== SET_SIZE || !b.answers.every(x => Number.isInteger(x) && x >= 0 && x < 8)) {
    throw new HttpError(400, 'Please finish all the questions first.');
  }

  const admin = adminClient();
  const { data: ok } = await admin.rpc('rate_ok', { p_bucket: 'challenge_entry', p_limit: 30, p_seconds: 3600, p_who: user.id });
  if (ok === false) throw new HttpError(429, 'That is a lot at once. Please wait a little and try again.');

  const { data: child } = await admin.from('children').select('family_id').eq('id', b.child_id).maybeSingle();
  if (!child || (await roleIn(db, child.family_id)) !== 'parent') throw new HttpError(403, 'This child is not on your account.');
  const { data: c } = await admin
    .from('competitions')
    .select('id, topic, seed, starts_on, ends_on, cancelled_at')
    .eq('id', b.competition_id)
    .maybeSingle();
  if (!c || c.cancelled_at) throw new HttpError(404, 'This competition is not open.');
  const now = Date.now();
  if (now < Date.parse(c.starts_on + 'T00:00:00Z') || now >= Date.parse(c.ends_on + 'T00:00:00Z') + 864e5) {
    throw new HttpError(409, 'This competition is not open today.');
  }

  const stars = mark(makeSet(c.seed, c.topic as Topic, b.level as Level), b.answers);
  const { error } = await admin.from('competition_entries').insert({
    competition_id: c.id,
    child_id: b.child_id,
    family_id: child.family_id,
    level: b.level,
    nickname: b.nickname,
    country: b.country,
    stars,
    answers: b.answers,
  });
  if (error && error.code !== '23505') throw new HttpError(500, 'Could not save this entry. Please try again.');
  const { data: saved } = await admin
    .from('competition_entries')
    .select('stars, nickname, country, level')
    .eq('competition_id', c.id)
    .eq('child_id', b.child_id)
    .single();
  return json({ ok: true, first: !error, ...saved });
});
