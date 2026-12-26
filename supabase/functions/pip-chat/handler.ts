// POST { family_id, message, history?, mode?, model?: "quick"|"smart"|"deep", memory?: string[], child?: {...} } -> { reply, left, cost } | { credits_out, left } | { limited } | { offline }
// POST { family_id, action: "balance" } -> { left, allow, bonus }
// Pip answers most questions in the app, without a server. This is for the rest. The AI key stays here, and each answer spends credits.
import { env, HttpError, json, optionalEnv, readJson, serveJson } from '../_shared/http.ts';
import { adminClient, requireUser, roleIn } from '../_shared/clients.ts';
import { childLine, fit, flag, prepared, RULES, turns } from './prompt.ts';

/** YYYY-MM-DD in the app's time zone (same as dayStr in _shared/report.ts) */
const dayStr = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: Deno.env.get('APP_TIMEZONE') || 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);

interface Tier {
  cost: number;
  model: () => string;
  room: number;
  more: Record<string, unknown>;
}
export const MODELS: Record<string, Tier> = {
  quick: { cost: 1, model: () => optionalEnv('PIP_MODEL') ?? 'claude-haiku-5-5', room: 700, more: { thinking: { type: 'disabled' } } },
  // these two think first; what they think counts towards the room they have
  smart: {
    cost: 3,
    model: () => optionalEnv('PIP_MODEL_SMART') ?? 'claude-sonnet-5-6',
    room: 2500,
    more: { output_config: { effort: 'low' } },
  },
  deep: {
    cost: 8,
    model: () => optionalEnv('PIP_MODEL_DEEP') ?? 'claude-opus-5-6',
    room: 5000,
    more: { output_config: { effort: 'medium' } },
  },
};
export const ALLOW: Record<string, number> = { free: 0, family: 1000 };

export const handler = serveJson(async req => {
  if (req.method !== 'POST') throw new HttpError(405, 'Use POST.');
  const { db, user } = await requireUser(req);
  const b = await readJson<{
    family_id?: string;
    message?: string;
    history?: unknown;
    mode?: string;
    model?: string;
    memory?: unknown;
    child?: unknown;
    action?: string;
  }>(req);
  if (typeof b.family_id !== 'string' || !(await roleIn(db, b.family_id))) throw new HttpError(403, 'You are not in this family.');
  const message = String(b.message ?? '')
    .trim()
    .slice(0, 500);
  if (!message && b.action !== 'balance') throw new HttpError(400, 'Say something to Pip first.');

  const admin = adminClient();
  const { data: fam } = await admin.from('families').select('plan, features').eq('id', b.family_id).maybeSingle();
  // Essentials families get the Family allowance only when they added Pip AI
  const allow = ALLOW[fam?.plan === 'family' || fam?.plan === 'school' || (fam?.plan === 'learn' && fam?.features?.ai) ? 'family' : 'free'];
  const month = new Date().toISOString().slice(0, 7);
  const spendNow = (cost: number) => admin.rpc('ai_spend', { p_family: b.family_id, p_month: month, p_allow: allow, p_cost: cost });
  if (b.action === 'balance') {
    const { data } = await spendNow(0);
    return json({ left: data?.left ?? allow, allow, bonus: data?.bonus ?? 0 });
  }
  const calm = prepared(message);
  if (calm) {
    const { data } = await spendNow(0);
    return json({ reply: calm, left: data?.left ?? allow, cost: 0, safety: true });
  }
  // No AI key on the server: say so (and log it) before any credits are taken.
  if (!optionalEnv('ANTHROPIC_API_KEY')) {
    console.error(
      "pip-chat: the ANTHROPIC_API_KEY secret is not set, so Pip's helper cannot think. Add it under Edge Functions > Secrets.",
    );
    const { data } = await spendNow(0);
    return json({ offline: true, left: data?.left ?? allow });
  }
  // One person can ask 12 times a minute. (rate_ok comes with the December migration; without it the daily limit still holds.)
  const { data: pace, error: noPace } = await admin.rpc('rate_ok', { p_bucket: 'pip', p_limit: 12, p_seconds: 60, p_who: user.id });
  if (!noPace && pace === false) return json({ limited: true });
  const tier = MODELS[String(b.model ?? 'quick')] ?? MODELS.quick;
  const limit = Number(optionalEnv('AI_DAILY_LIMIT') ?? 200);
  const day = dayStr(new Date());
  const { data: use } = await admin.from('ai_usage').select('requests').eq('family_id', b.family_id).eq('day', day).maybeSingle();
  if ((use?.requests ?? 0) >= limit) return json({ limited: true });
  const { data: spend, error: se } = await spendNow(tier.cost);
  if (se) throw new HttpError(500, "Could not check Pip's credits.");
  if (!spend?.ok) return json({ credits_out: true, left: spend?.left ?? 0 });
  await admin.from('ai_usage').upsert({ family_id: b.family_id, day, requests: (use?.requests ?? 0) + 1 });

  // From here on credits are taken, so any failure gives them back. The app then answers by itself.
  const giveBack = async (why: string) => {
    console.error('pip-chat failed:', why);
    await admin.rpc('ai_add_bonus', { p_family: b.family_id, p_n: tier.cost });
    return json({ offline: true, left: (spend.left ?? 0) + tier.cost });
  };
  const mode = String(b.mode ?? '');
  let r: Response;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: AbortSignal.timeout(40_000),
      headers: { 'x-api-key': env('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: tier.model(),
        max_tokens: tier.room,
        ...tier.more,
        system: [
          { type: 'text', text: RULES, cache_control: { type: 'ephemeral' } },
          { type: 'text', text: childLine(b.child, b.memory, mode) },
        ],
        messages: turns(b.history, message),
      }),
    });
  } catch (e) {
    return await giveBack('network ' + String(e));
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return await giveBack('anthropic ' + r.status + ' ' + (data?.error?.message ?? ''));
  if (data.stop_reason === 'refusal') return await giveBack('the model declined');
  // deno-lint-ignore no-explicit-any
  const text = (data.content ?? [])
    .filter((c: any) => c.type === 'text')
    .map((c: any) => c.text)
    .join('');
  const { hurt, text: words } = flag(text);
  const reply = fit(words, data.stop_reason === 'max_tokens');
  if (hurt) {
    // help costs nothing
    await admin.rpc('ai_add_bonus', { p_family: b.family_id, p_n: tier.cost });
    return json({ reply: reply ?? '', hurt, left: (spend.left ?? 0) + tier.cost, cost: 0 });
  }
  if (!reply) return await giveBack(text ? 'the answer was not fit for a child' : 'empty answer');
  return json({ reply, left: spend.left, cost: tier.cost });
});
