// A small stand-in for Supabase Realtime, for tests only: private channels (checked with the real database rules),
// broadcast, presence, and new rows of care_messages.
type Json = Record<string, any>;
interface Sock {
  ws: WebSocket;
  v2: boolean;
  claims: Json | null;
  topics: Map<string, { cfg: Json; subs: { id: number; table: string; filter?: string }[]; join: string | null; meta?: Json; key: string }>;
}
const socks = new Set<Sock>();
let seq = 1;

export function realtime(req: Request, sql: any, verify: (t: string) => Promise<Json | null>) {
  const u = new URL(req.url);
  const { socket: ws, response } = Deno.upgradeWebSocket(req);
  const me: Sock = { ws, v2: u.searchParams.get('vsn') === '2.0.0', claims: null, topics: new Map() };
  const send = (s: Sock, topic: string, event: string, payload: Json, ref: string | null = null) => {
    if (s.ws.readyState !== 1) return;
    const join = s.topics.get(topic)?.join ?? null;
    s.ws.send(JSON.stringify(s.v2 ? [join, ref, topic, event, payload] : { topic, event, payload, ref, join_ref: join }));
  };
  const asUser = (claims: Json | null, f: (t: any) => Promise<any>) =>
    sql.begin(async (t: any) => {
      await t`select set_config('request.jwt.claims', ${JSON.stringify(claims ?? {})}, true)`;
      await t.unsafe(`set local role ${claims?.sub ? 'authenticated' : 'anon'}`);
      return await f(t);
    });
  const state = (topic: string) => {
    const o: Json = {};
    for (const s of socks) {
      const t = s.topics.get(topic);
      if (t?.meta) (o[t.key] ??= { metas: [] }).metas.push(t.meta);
    }
    return o;
  };
  const tell = (topic: string, event: string, payload: Json, not?: Sock) => {
    for (const s of socks) if (s !== not && s.topics.has(topic)) send(s, topic, event, payload);
  };
  const drop = (topic: string) => {
    const t = me.topics.get(topic);
    if (!t) return;
    me.topics.delete(topic);
    if (t.meta) tell(topic, 'presence_diff', { joins: {}, leaves: { [t.key]: { metas: [t.meta] } } });
  };
  ws.onopen = () => socks.add(me);
  ws.onclose = () => {
    for (const t of [...me.topics.keys()]) drop(t);
    socks.delete(me);
  };
  ws.onmessage = async ev => {
    let topic: string, event: string, payload: Json, ref: string | null, join: string | null;
    if (typeof ev.data !== 'string') {
      // binary broadcast of protocol 2: kind, sizes, then join, ref, topic, event, metadata, payload
      const b = new Uint8Array(ev.data instanceof ArrayBuffer ? ev.data : await (ev.data as Blob).arrayBuffer());
      const [, a, c, d, e, m, enc] = b;
      const T = new TextDecoder();
      let p = 7;
      const take = (n: number) => T.decode(b.slice(p, (p += n)));
      join = take(a);
      ref = take(c);
      topic = take(d);
      const name = take(e);
      take(m);
      event = 'broadcast';
      payload = { type: 'broadcast', event: name, payload: enc === 1 ? JSON.parse(T.decode(b.slice(p))) : b.slice(p) };
    } else {
      const m = JSON.parse(ev.data);
      if (Array.isArray(m)) [join, ref, topic, event, payload] = m;
      else (({ topic, event, payload, ref } = m), (join = m.join_ref ?? ref));
    }
    const reply = (status: string, response: Json = {}) => send(me, topic, 'phx_reply', { status, response }, ref);
    if (event === 'heartbeat') return reply('ok');
    if (event === 'access_token') return;
    if (event === 'phx_leave') {
      drop(topic);
      return reply('ok');
    }
    if (event === 'phx_join') {
      const cfg = payload.config ?? {};
      me.claims = payload.access_token ? await verify(payload.access_token) : null;
      if (cfg.private) {
        const room = /^realtime:room:([0-9a-f-]{36})$/.exec(topic)?.[1];
        const ok = room && me.claims?.sub && (await asUser(me.claims, t => t`select public.in_room(${room}::uuid) ok`))[0]?.ok;
        if (!ok) return reply('error', { reason: 'Unauthorized: You do not have permissions to read from this Channel topic: ' + topic });
      }
      const subs = (cfg.postgres_changes ?? []).map((x: Json) => ({ ...x, id: seq++ }));
      me.topics.set(topic, { cfg, subs, join: join ?? ref, key: cfg.presence?.key || crypto.randomUUID() });
      reply('ok', { postgres_changes: subs });
      if (subs.length)
        send(me, topic, 'system', { status: 'ok', extension: 'postgres_changes', channel: topic, message: 'Subscribed to PostgreSQL' });
      return send(me, topic, 'presence_state', state(topic));
    }
    const t = me.topics.get(topic);
    if (!t) return;
    if (event === 'broadcast') {
      tell(topic, 'broadcast', payload, t.cfg.broadcast?.self ? undefined : me);
      if (t.cfg.broadcast?.ack) reply('ok');
      return;
    }
    if (event === 'presence') {
      const before = t.meta;
      if (payload.event === 'track') {
        t.meta = { ...payload.payload, phx_ref: String(seq++) };
        tell(topic, 'presence_diff', { joins: { [t.key]: { metas: [t.meta] } }, leaves: before ? { [t.key]: { metas: [before] } } : {} });
      } else if (before) {
        t.meta = undefined;
        tell(topic, 'presence_diff', { joins: {}, leaves: { [t.key]: { metas: [before] } } });
      }
      return reply('ok');
    }
  };
  // new chat messages, sent only to people whom the database lets read them
  return response;
}

let last = 0;
export async function newMessages(sql: any) {
  const rows = await sql`select * from public.care_messages where id > ${last} order by id`;
  for (const row of rows) {
    last = Number(row.id);
    for (const s of socks)
      for (const [topic, t] of s.topics)
        for (const sub of t.subs) {
          if (sub.table !== 'care_messages' || !s.claims?.sub) continue;
          const seen = await sql.begin(async (x: any) => {
            await x`select set_config('request.jwt.claims', ${JSON.stringify(s.claims)}, true)`;
            await x.unsafe('set local role authenticated');
            return (await x`select 1 from public.care_messages where id = ${row.id}`).length;
          });
          if (!seen) continue;
          const record = {
            ...row,
            id: Number(row.id),
            created_at: row.created_at.toISOString(),
            read_at: row.read_at?.toISOString() ?? null,
          };
          const columns = Object.entries({
            id: 'int8',
            thread_id: 'uuid',
            sender: 'uuid',
            kind: 'text',
            body: 'text',
            data: 'jsonb',
            created_at: 'timestamptz',
            read_at: 'timestamptz',
          }).map(([name, type]) => ({ name, type }));
          const p = {
            ids: [sub.id],
            data: {
              schema: 'public',
              table: 'care_messages',
              type: 'INSERT',
              commit_timestamp: record.created_at,
              columns,
              record,
              errors: null,
            },
          };
          s.ws.send(
            JSON.stringify(
              s.v2 ? [t.join, null, topic, 'postgres_changes', p] : { topic, event: 'postgres_changes', payload: p, ref: null },
            ),
          );
        }
  }
}
