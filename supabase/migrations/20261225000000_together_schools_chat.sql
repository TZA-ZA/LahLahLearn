-- Friends and play rooms, competitions, schools, therapist chat, and the limits that keep them safe.
--
-- Rules used everywhere below:
--   * every table has row level security, and tables without a policy are reached only through functions
--   * children never type to each other: rooms carry moves and picture reactions, never text
--   * a child is shown to other families by first name, buddy and clothes only
--   * anything that could be guessed (codes) or flooded (messages, codes, rooms) is rate limited

-- ================================================================ limits and the security log

create table public.rate_hits (
  bucket  text not null check (char_length(bucket) <= 40),
  who     text not null check (char_length(who) <= 80),
  slot    timestamptz not null,
  n       integer not null default 1,
  primary key (bucket, who, slot)
);
alter table public.rate_hits enable row level security;
revoke all on public.rate_hits from anon, authenticated;

create table public.security_events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  user_id     uuid,
  kind        text not null check (char_length(kind) <= 40),
  detail      jsonb not null default '{}'::jsonb
);
create index security_events_time on public.security_events (created_at desc);
alter table public.security_events enable row level security;
revoke all on public.security_events from anon, authenticated;

create or replace function public.log_security(p_kind text, p_detail jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.security_events (user_id, kind, detail) values (auth.uid(), left(p_kind, 40), coalesce(p_detail, '{}'::jsonb));
$$;

-- Who is calling: the signed-in person, or a one-way mark of the network address for visitors.
create or replace function public.caller_key() returns text
language plpgsql stable security definer set search_path = public, extensions as $$
declare h jsonb; ip text;
begin
  if auth.uid() is not null then return auth.uid()::text; end if;
  begin h := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then h := null; end;
  ip := split_part(coalesce(h->>'cf-connecting-ip', h->>'x-forwarded-for', 'unknown'), ',', 1);
  return 'ip:' || left(encode(digest(ip || to_char(now(), 'YYYY-MM'), 'sha256'), 'hex'), 24);
end $$;

-- Counts one action and says whether it is still within the limit. Windows are fixed slots of p_seconds.
create or replace function public.rate_ok(p_bucket text, p_limit integer, p_seconds integer, p_who text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare k text := coalesce(p_who, public.caller_key()); s timestamptz; c integer;
begin
  s := to_timestamp(floor(extract(epoch from now()) / p_seconds) * p_seconds);
  insert into public.rate_hits as r (bucket, who, slot) values (p_bucket, k, s)
  on conflict (bucket, who, slot) do update set n = r.n + 1 returning n into c;
  -- written on the last allowed call: a refused call is rolled back, and its log line with it
  if c = p_limit then
    perform public.log_security('rate_limit', jsonb_build_object('bucket', p_bucket));
  end if;
  return c <= p_limit;
end $$;

create or replace function public.rate_check(p_bucket text, p_limit integer, p_seconds integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.rate_ok(p_bucket, p_limit, p_seconds) then
    raise exception 'That is a lot at once. Please wait a little and try again.' using errcode = 'P0429';
  end if;
end $$;

-- What is no longer needed is cleared every night. The privacy policy (src/features/legal/privacy.ts) promises these times.
create or replace function public.tidy_limits() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.rate_hits where slot < now() - interval '2 days';
  delete from public.security_events where created_at < now() - interval '180 days';
  delete from public.email_log where created_at < now() - interval '90 days';
  delete from public.hurt_alerts where created_at < now() - interval '90 days';
  delete from public.delete_codes where expires_at < now() - interval '1 day';
  delete from public.feedback where created_at < now() - interval '2 years';
  delete from public.friend_codes where expires_at < now();
  delete from public.play_rooms where closed_at < now() - interval '1 day' or created_at < now() - interval '2 days';
end $$;

-- letters and numbers that cannot be mixed up (no 0, O, 1, I, L)
create or replace function public.new_code(p_len integer) returns text
language plpgsql volatile security definer set search_path = public, extensions as $$
declare a constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea := gen_random_bytes(p_len); o text := '';
begin
  for i in 0..p_len - 1 loop o := o || substr(a, 1 + get_byte(b, i) % length(a), 1); end loop;
  return o;
end $$;

-- ================================================================ friends

-- A name that other families see is one first name: no numbers, no signs, never long. So it cannot carry a message, a link or a phone number.
create or replace function public.first_name(p text) returns text
language sql immutable set search_path = public as $$
  select coalesce(nullif(left(regexp_replace(split_part(btrim(regexp_replace(coalesce(p, ''), '[[:space:]]+', ' ', 'g')), ' ', 1), '[^[:alpha:]''-]', '', 'g'), 20), ''), 'Friend')
$$;

-- What another family may see about a child.
create or replace function public.child_card(cid text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', c.id,
    'name', public.first_name(coalesce(nullif(c.profile->>'firstName', ''), c.display_name)),
    'buddy', case when c.profile->>'buddy' in ('pip', 'cloud', 'fox') then c.profile->>'buddy' else 'pip' end,
    'wear', coalesce((select p.data->'wear'->'on' from public.progress p where p.child_id = c.id), '{}'::jsonb))
  from public.children c where c.id = cid
$$;

create table public.friend_codes (
  code        text primary key check (code ~ '^[A-Z2-9]{8}$'),
  child_id    text not null references public.children(id) on delete cascade,
  family_id   uuid not null references public.families(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '2 days'
);
create index friend_codes_child on public.friend_codes (child_id);
create index friend_codes_family on public.friend_codes (family_id);
alter table public.friend_codes enable row level security;
revoke all on public.friend_codes from anon, authenticated;

create table public.friendships (
  id          uuid primary key default gen_random_uuid(),
  child_a     text not null references public.children(id) on delete cascade,
  child_b     text not null references public.children(id) on delete cascade,
  family_a    uuid not null references public.families(id) on delete cascade,
  family_b    uuid not null references public.families(id) on delete cascade,
  created_at  timestamptz not null default now(),
  check (child_a < child_b),
  unique (child_a, child_b)
);
create index friendships_b on public.friendships (child_b);
create index friendships_family_a on public.friendships (family_a);
create index friendships_family_b on public.friendships (family_b);
alter table public.friendships enable row level security;
revoke all on public.friendships from anon, authenticated;

-- brothers and sisters on one account are friends without a code
create or replace function public.are_friends(x text, y text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.friendships where child_a = least(x, y) and child_b = greatest(x, y))
      or (x <> y and public.child_family(x) = public.child_family(y))
$$;

-- A parent makes a code for one child. It works once, for two days.
create or replace function public.friend_code_new(p_child text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid := public.child_family(p_child); c text;
begin
  if fid is null or not public.is_parent(fid) then raise exception 'Only a parent can do this.'; end if;
  perform public.rate_check('friend_code_new', 10, 86400);
  delete from public.friend_codes where child_id = p_child or expires_at < now();
  c := public.new_code(8);
  insert into public.friend_codes (code, child_id, family_id) values (c, p_child, fid);
  return jsonb_build_object('code', c, 'expires_at', now() + interval '2 days');
end $$;

-- The other parent types it in. Ten tries an hour, so codes cannot be guessed.
create or replace function public.friend_code_use(p_child text, p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid := public.child_family(p_child); f public.friend_codes%rowtype;
begin
  if fid is null or not public.is_parent(fid) then raise exception 'Only a parent can do this.'; end if;
  perform public.rate_check('friend_code_use', 10, 3600);
  delete from public.friend_codes
   where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) and expires_at > now() and child_id <> p_child
  returning * into f;
  if f.code is null then return jsonb_build_object('ok', false); end if;
  if (select count(*) from public.friendships where p_child in (child_a, child_b)) >= 30 then
    raise exception 'This child already has 30 friends.';
  end if;
  insert into public.friendships (child_a, child_b, family_a, family_b)
  values (least(p_child, f.child_id), greatest(p_child, f.child_id),
          case when p_child < f.child_id then fid else f.family_id end,
          case when p_child < f.child_id then f.family_id else fid end)
  on conflict (child_a, child_b) do nothing;
  return jsonb_build_object('ok', true, 'friend', public.child_card(f.child_id));
end $$;

create or replace function public.friend_remove(p_child text, p_friend text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_parent(public.child_family(p_child)) then raise exception 'Only a parent can do this.'; end if;
  delete from public.friendships where child_a = least(p_child, p_friend) and child_b = greatest(p_child, p_friend);
end $$;

-- ================================================================ play rooms

create table public.play_rooms (
  id           uuid primary key default gen_random_uuid(),
  mode         text not null check (mode in ('learn', 'world', 'journey')),
  topic        text not null default 'mix' check (topic ~ '^[a-z-]{1,20}$'),
  level        smallint not null default 1 check (level between 1 and 3),
  seed         integer not null default (floor(random() * 2147483646))::integer,
  host_child   text not null references public.children(id) on delete cascade,
  host_family  uuid not null references public.families(id) on delete cascade,
  created_at   timestamptz not null default now(),
  closed_at    timestamptz
);
create index play_rooms_host on public.play_rooms (host_child) where closed_at is null;
create index play_rooms_family on public.play_rooms (host_family);
alter table public.play_rooms enable row level security;
revoke all on public.play_rooms from anon, authenticated;

create table public.play_room_members (
  room_id    uuid not null references public.play_rooms(id) on delete cascade,
  child_id   text not null references public.children(id) on delete cascade,
  family_id  uuid not null references public.families(id) on delete cascade,
  last_seen  timestamptz not null default now(),
  primary key (room_id, child_id)
);
create index play_room_members_child on public.play_room_members (child_id, last_seen desc);
create index play_room_members_family on public.play_room_members (family_id);
alter table public.play_room_members enable row level security;
revoke all on public.play_room_members from anon, authenticated;

create or replace function public.room_json(p_room uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', r.id, 'mode', r.mode, 'topic', r.topic, 'level', r.level, 'seed', r.seed, 'host', r.host_child,
    'members', coalesce((select jsonb_agg(public.child_card(m.child_id)) from public.play_room_members m where m.room_id = r.id), '[]'::jsonb))
  from public.play_rooms r where r.id = p_room
$$;

create or replace function public.in_room(p_room uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.play_room_members m join public.play_rooms r on r.id = m.room_id
                 where m.room_id = p_room and r.closed_at is null and public.is_member(m.family_id))
$$;

create or replace function public.room_open(p_child text, p_mode text, p_topic text default 'mix', p_level integer default 1) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid := public.child_family(p_child); rid uuid;
begin
  if fid is null or not public.is_parent(fid) then raise exception 'This child is not on your account.'; end if;
  perform public.rate_check('room_open', 30, 3600);
  update public.play_rooms set closed_at = now() where host_child = p_child and closed_at is null;
  delete from public.play_room_members where child_id = p_child;
  insert into public.play_rooms (mode, topic, level, host_child, host_family) values (p_mode, coalesce(p_topic, 'mix'), p_level, p_child, fid) returning id into rid;
  insert into public.play_room_members (room_id, child_id, family_id) values (rid, p_child, fid);
  return public.room_json(rid);
end $$;

-- Only a friend of someone already inside can come in, and a room holds four.
create or replace function public.room_join(p_room uuid, p_child text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid := public.child_family(p_child);
begin
  if fid is null or not public.is_parent(fid) then raise exception 'This child is not on your account.'; end if;
  perform public.rate_check('room_join', 60, 3600);
  perform 1 from public.play_rooms where id = p_room and closed_at is null for update;
  if not found then return null; end if;
  if not exists (select 1 from public.play_room_members m where m.room_id = p_room and (m.child_id = p_child or public.are_friends(m.child_id, p_child))) then
    raise exception 'Only friends can join this room.';
  end if;
  if (select count(*) from public.play_room_members where room_id = p_room and child_id <> p_child) >= 4 then raise exception 'This room is full.'; end if;
  delete from public.play_room_members where child_id = p_child and room_id <> p_room;
  insert into public.play_room_members (room_id, child_id, family_id) values (p_room, p_child, fid)
  on conflict (room_id, child_id) do update set last_seen = now();
  return public.room_json(p_room);
end $$;

create or replace function public.room_beat(p_room uuid, p_child text) returns void
language sql security definer set search_path = public as $$
  update public.play_room_members set last_seen = now()
   where room_id = p_room and child_id = p_child and public.is_member(family_id);
$$;

create or replace function public.room_leave(p_room uuid, p_child text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(public.child_family(p_child)) then raise exception 'This child is not on your account.'; end if;
  delete from public.play_room_members where room_id = p_room and child_id = p_child;
  update public.play_rooms set closed_at = now()
   where id = p_room and closed_at is null and not exists (select 1 from public.play_room_members where room_id = p_room);
end $$;

-- A child's friends, and the room each one is in right now (seen in the last minute and a half).
create or replace function public.friends_list(p_child text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_member(public.child_family(p_child)) then raise exception 'This child is not on your account.'; end if;
  return coalesce((
    select jsonb_agg(public.child_card(q.friend) || jsonb_build_object('since', q.created_at, 'family', q.family, 'room',
      (select jsonb_build_object('id', r.id, 'mode', r.mode, 'topic', r.topic) from public.play_room_members m join public.play_rooms r on r.id = m.room_id
        where m.child_id = q.friend and r.closed_at is null and m.last_seen > now() - interval '90 seconds' limit 1)) order by q.created_at)
    from (select case when child_a = p_child then child_b else child_a end as friend, created_at, false as family
          from public.friendships where p_child in (child_a, child_b)
          union all
          select c.id, c.created_at, true from public.children c where c.family_id = public.child_family(p_child) and c.id <> p_child) q), '[]'::jsonb);
end $$;

-- Who is in the room now. Names and clothes always come from here, never from another player's device.
create or replace function public.room_now(p_room uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.in_room(p_room) then public.room_json(p_room) end
$$;

-- Realtime: only people in the room can listen or send on its private channel.
do $$ begin
  if to_regclass('realtime.messages') is not null then
    execute $p$create policy "room members listen" on realtime.messages for select to authenticated
      using (realtime.topic() like 'room:%' and public.in_room(nullif(split_part(realtime.topic(), ':', 2), '')::uuid))$p$;
    execute $p$create policy "room members send" on realtime.messages for insert to authenticated
      with check (realtime.topic() like 'room:%' and public.in_room(nullif(split_part(realtime.topic(), ':', 2), '')::uuid))$p$;
  end if;
end $$;

-- ================================================================ competitions

create table public.competitions (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('world', 'hosted')),
  week          text unique check (week ~ '^\d{4}-W\d{2}$'),
  code          text unique check (code ~ '^[A-Z2-9]{6}$'),
  title         text not null check (char_length(title) between 1 and 60),
  topic         text not null check (topic in ('mix', 'numbers', 'words', 'patterns', 'nature', 'feelings', 'world')),
  seed          integer not null,
  starts_on     date not null,
  ends_on       date not null,
  host_user     uuid references auth.users(id) on delete cascade,
  host_name     text not null default '' check (char_length(host_name) <= 60),
  created_at    timestamptz not null default now(),
  cancelled_at  timestamptz,
  check (ends_on >= starts_on and ends_on <= starts_on + 62),
  check ((kind = 'world') = (week is not null)),
  check ((kind = 'hosted') = (code is not null))
);
create index competitions_host on public.competitions (host_user);
alter table public.competitions enable row level security;
revoke all on public.competitions from anon, authenticated;

create table public.competition_entries (
  id              uuid primary key default gen_random_uuid(),
  competition_id  uuid not null references public.competitions(id) on delete cascade,
  child_id        text not null references public.children(id) on delete cascade,
  family_id       uuid not null references public.families(id) on delete cascade,
  level           smallint not null check (level between 1 and 3),
  nickname        text not null check (nickname ~ '^[A-Z][a-z]+ [A-Z][a-z]+$' and char_length(nickname) <= 30),
  country         text not null check (country ~ '^[A-Z]{2}$'),
  stars           smallint not null check (stars between 0 and 10),
  answers         jsonb not null default '[]'::jsonb,
  created_at      timestamptz not null default now(),
  unique (competition_id, child_id)
);
create index competition_entries_child on public.competition_entries (child_id);
create index competition_entries_family on public.competition_entries (family_id);
alter table public.competition_entries enable row level security;
revoke all on public.competition_entries from anon, authenticated;
grant select on public.competition_entries to authenticated;
-- entries are written by the `challenge` function, which marks the answers itself
create policy "families see their entries" on public.competition_entries for select to authenticated using (public.is_member(family_id));

create or replace function public.competition_json(c public.competitions) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', c.id, 'kind', c.kind, 'week', c.week, 'code', case when c.host_user = auth.uid() then c.code end, 'title', c.title, 'topic', c.topic,
    'seed', c.seed, 'starts_on', c.starts_on, 'ends_on', c.ends_on, 'host_name', c.host_name, 'mine', c.host_user is not null and c.host_user = auth.uid(),
    'open', c.cancelled_at is null and now() >= c.starts_on and now() < c.ends_on + 1)
$$;

-- This week's world challenge. The same for everyone; a new one starts every Monday (UTC).
-- Topic and seed come from the week number alone, so the app can work them out by itself when it is offline
-- (src/features/challenge/week.ts has the same two lines).
create or replace function public.challenge_now() returns jsonb
language plpgsql security definer set search_path = public as $$
declare w text := to_char(now() at time zone 'utc', 'IYYY-"W"IW'); d date := date_trunc('week', now() at time zone 'utc')::date; c public.competitions%rowtype;
  topics constant text[] := array['numbers', 'words', 'nature', 'patterns', 'feelings', 'world', 'mix'];
begin
  select * into c from public.competitions where week = w;
  if c.id is null then
    insert into public.competitions (kind, week, title, topic, seed, starts_on, ends_on)
    values ('world', w, 'World challenge', topics[1 + (extract(week from d)::int % 7)], to_char(d, 'IYYYIW')::int, d, d + 6)
    on conflict (week) do nothing;
    select * into c from public.competitions where week = w;
  end if;
  return public.competition_json(c);
end $$;

create or replace function public.challenge_by_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.competitions%rowtype;
begin
  if auth.uid() is null then raise exception 'Please log in.'; end if;
  perform public.rate_check('challenge_code', 20, 3600);
  select * into c from public.competitions where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) and cancelled_at is null;
  if c.id is null then return null; end if;
  return public.competition_json(c);
end $$;

create or replace function public.challenge_host(p_title text, p_topic text, p_starts date, p_ends date, p_host text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.competitions%rowtype;
begin
  if auth.uid() is null then raise exception 'Please log in.'; end if;
  perform public.rate_check('challenge_host', 10, 86400);
  if (select count(*) from public.competitions where host_user = auth.uid() and cancelled_at is null and ends_on >= current_date) >= 10 then
    raise exception 'You already have 10 competitions open.';
  end if;
  if (p_title || p_host) ~* '(@|https?://|www\.|\d{7,})' then raise exception 'Please leave out links, emails and phone numbers.'; end if;
  insert into public.competitions (kind, code, title, topic, seed, starts_on, ends_on, host_user, host_name)
  values ('hosted', public.new_code(6), btrim(p_title), p_topic, 1 + floor(random() * 2147483645)::int, p_starts, p_ends, auth.uid(), btrim(coalesce(p_host, '')))
  returning * into c;
  return public.competition_json(c);
end $$;

create or replace function public.challenge_cancel(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.competitions set cancelled_at = now() where id = p_id and host_user = auth.uid();
$$;

create or replace function public.challenge_mine() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(public.competition_json(c) || jsonb_build_object('entries', (select count(*) from public.competition_entries e where e.competition_id = c.id)) order by c.starts_on desc), '[]'::jsonb)
  from public.competitions c where c.host_user = auth.uid() and c.cancelled_at is null
$$;

-- Countries by how many children took part and how many stars they made together. No child is ranked by name:
-- the list of nicknames is only the most recent ones, with a ribbon each.
create or replace function public.challenge_board(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'children', (select count(*) from public.competition_entries where competition_id = p_id),
    'stars', (select coalesce(sum(stars), 0) from public.competition_entries where competition_id = p_id),
    'countries', coalesce((select jsonb_agg(jsonb_build_object('country', q.country, 'children', q.n, 'stars', q.s) order by q.s desc, q.n desc)
      from (select country, count(*) n, sum(stars) s from public.competition_entries where competition_id = p_id group by country) q), '[]'::jsonb),
    'latest', coalesce((select jsonb_agg(jsonb_build_object('nickname', q.nickname, 'country', q.country, 'stars', q.stars) order by q.created_at desc)
      from (select nickname, country, stars, created_at from public.competition_entries where competition_id = p_id order by created_at desc limit 24) q), '[]'::jsonb))
$$;

-- ================================================================ schools

create table public.schools (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 2 and 80),
  country       text not null default 'MY' check (country ~ '^[A-Z]{2}$'),
  town          text not null default '' check (char_length(town) <= 60),
  teacher_code  text not null unique check (teacher_code ~ '^[A-Z2-9]{8}$'),
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now()
);
create table public.school_members (
  school_id     uuid not null references public.schools(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  role          text not null check (role in ('staff', 'teacher')),
  display_name  text not null check (char_length(display_name) between 1 and 80),
  approved      boolean not null default false,
  created_at    timestamptz not null default now(),
  primary key (school_id, user_id)
);
create index school_members_user on public.school_members (user_id);
create table public.classes (
  id          uuid primary key default gen_random_uuid(),
  school_id   uuid not null references public.schools(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  teacher_id  uuid references auth.users(id) on delete set null,
  join_code   text not null unique check (join_code ~ '^[A-Z2-9]{6}$'),
  created_at  timestamptz not null default now(),
  archived    boolean not null default false
);
create index classes_school on public.classes (school_id);
create index classes_teacher on public.classes (teacher_id);
create table public.class_children (
  class_id    uuid not null references public.classes(id) on delete cascade,
  child_id    text not null references public.children(id) on delete cascade,
  family_id   uuid not null references public.families(id) on delete cascade,
  share       boolean not null default true,
  joined_at   timestamptz not null default now(),
  primary key (class_id, child_id)
);
create index class_children_child on public.class_children (child_id);
create index class_children_family on public.class_children (family_id);
create table public.assignments (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 80),
  route       text not null check (route ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  note        text not null default '' check (char_length(note) <= 400),
  due_on      date,
  created_by  uuid references auth.users(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index assignments_class on public.assignments (class_id, created_at desc);
create index assignments_by on public.assignments (created_by);
create table public.assignment_done (
  assignment_id  uuid not null references public.assignments(id) on delete cascade,
  child_id       text not null references public.children(id) on delete cascade,
  done_at        timestamptz not null default now(),
  primary key (assignment_id, child_id)
);
create index assignment_done_child on public.assignment_done (child_id);
create table public.notices (
  id          uuid primary key default gen_random_uuid(),
  school_id   uuid not null references public.schools(id) on delete cascade,
  class_id    uuid references public.classes(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 100),
  body        text not null check (char_length(body) between 1 and 2000),
  by_name     text not null default '' check (char_length(by_name) <= 80),
  created_by  uuid references auth.users(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index notices_school on public.notices (school_id, created_at desc);
create index notices_class on public.notices (class_id);
create index notices_by on public.notices (created_by);
create table public.notice_reads (
  notice_id  uuid not null references public.notices(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  read_at    timestamptz not null default now(),
  primary key (notice_id, user_id)
);
create index notice_reads_user on public.notice_reads (user_id);
create table public.attendance (
  class_id   uuid not null references public.classes(id) on delete cascade,
  child_id   text not null references public.children(id) on delete cascade,
  day        date not null default current_date,
  status     text not null check (status in ('here', 'late', 'away', 'sick')),
  marked_by  uuid references auth.users(id) on delete set null default auth.uid(),
  primary key (class_id, child_id, day)
);
create index attendance_child on public.attendance (child_id);
create index attendance_by on public.attendance (marked_by);
-- "What helps this child": written by parents and the people who support the child
create table public.support_plans (
  child_id    text primary key references public.children(id) on delete cascade,
  family_id   uuid not null references public.families(id) on delete cascade,
  data        jsonb not null default '{}'::jsonb check (pg_column_size(data) < 20000),
  updated_by  uuid references auth.users(id) on delete set null,
  updated_at  timestamptz not null default now()
);
create index support_plans_family on public.support_plans (family_id);
create index support_plans_by on public.support_plans (updated_by);

create or replace function public.school_role(sid uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from public.school_members where school_id = sid and user_id = auth.uid() and approved
$$;
create or replace function public.class_school(cid uuid) returns uuid
language sql stable security definer set search_path = public as $$ select school_id from public.classes where id = cid $$;
-- staff see every class of their school, teachers see the classes they teach
create or replace function public.runs_class(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.classes c join public.school_members m on m.school_id = c.school_id and m.user_id = auth.uid() and m.approved
                 where c.id = cid and (m.role = 'staff' or c.teacher_id = auth.uid()))
$$;
create or replace function public.family_in_class(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.class_children k where k.class_id = cid and public.is_member(k.family_id))
$$;
create or replace function public.family_in_school(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.class_children k join public.classes c on c.id = k.class_id where c.school_id = sid and public.is_member(k.family_id))
$$;
create or replace function public.teaches_child(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.class_children k where k.child_id = cid and k.share and public.runs_class(k.class_id))
$$;

do $$ declare t text; begin
  foreach t in array array['schools','school_members','classes','class_children','assignments','assignment_done','notices','notice_reads','attendance','support_plans'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;
-- the code that lets a teacher in is for staff only, so it is not in the readable columns
revoke select on public.schools from authenticated;
grant select (id, name, country, town, created_at) on public.schools to authenticated;
revoke select on public.classes from authenticated;
grant select (id, school_id, name, teacher_id, created_at, archived) on public.classes to authenticated;

create policy "school people and families see the school" on public.schools for select to authenticated
  using (public.school_role(id) is not null or public.family_in_school(id));
create policy "people in a school see each other" on public.school_members for select to authenticated
  using (user_id = auth.uid() or public.school_role(school_id) is not null);
create policy "leave a school" on public.school_members for delete to authenticated using (user_id = auth.uid() and role = 'teacher');
grant delete on public.school_members to authenticated;
create policy "see classes" on public.classes for select to authenticated using (public.school_role(school_id) is not null or public.family_in_class(id));
create policy "see children in class" on public.class_children for select to authenticated using (public.runs_class(class_id) or public.is_member(family_id));
create policy "parents choose what is shared" on public.class_children for update to authenticated using (public.is_parent(family_id)) with check (public.is_parent(family_id));
create policy "parents leave a class" on public.class_children for delete to authenticated using (public.is_parent(family_id) or public.runs_class(class_id));
grant update (share), delete on public.class_children to authenticated;
create policy "see homework" on public.assignments for select to authenticated using (public.runs_class(class_id) or public.family_in_class(class_id));
create policy "teachers give homework" on public.assignments for insert to authenticated with check (public.runs_class(class_id) and created_by = auth.uid());
create policy "teachers remove homework" on public.assignments for delete to authenticated using (public.runs_class(class_id));
grant insert (class_id, title, route, note, due_on), delete on public.assignments to authenticated;
create policy "see finished homework" on public.assignment_done for select to authenticated
  using (public.is_member(public.child_family(child_id)) or public.runs_class((select a.class_id from public.assignments a where a.id = assignment_id)));
create policy "families finish homework" on public.assignment_done for insert to authenticated
  with check (public.is_member(public.child_family(child_id)) and exists (select 1 from public.assignments a join public.class_children k on k.class_id = a.class_id
              where a.id = assignment_id and k.child_id = assignment_done.child_id));
grant insert (assignment_id, child_id) on public.assignment_done to authenticated;
create policy "see notices" on public.notices for select to authenticated
  using (public.school_role(school_id) = 'staff' or (class_id is null and (public.school_role(school_id) is not null or public.family_in_school(school_id)))
         or (class_id is not null and (public.runs_class(class_id) or public.family_in_class(class_id))));
create policy "write notices" on public.notices for insert to authenticated
  with check (created_by = auth.uid() and case when class_id is null then public.school_role(school_id) = 'staff'
              else public.runs_class(class_id) and public.class_school(class_id) = school_id end);
create policy "remove notices" on public.notices for delete to authenticated using (created_by = auth.uid() or public.school_role(school_id) = 'staff');
grant insert (school_id, class_id, title, body, by_name), delete on public.notices to authenticated;
create policy "see who read" on public.notice_reads for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.notices n where n.id = notice_id and (n.created_by = auth.uid() or public.school_role(n.school_id) = 'staff')));
create policy "mark as read" on public.notice_reads for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.notices n where n.id = notice_id));
grant insert (notice_id) on public.notice_reads to authenticated;
create policy "see attendance" on public.attendance for select to authenticated using (public.runs_class(class_id) or public.is_member(public.child_family(child_id)));
create policy "take attendance" on public.attendance for insert to authenticated
  with check (public.runs_class(class_id) and marked_by = auth.uid() and exists (select 1 from public.class_children k where k.class_id = attendance.class_id and k.child_id = attendance.child_id));
create policy "correct attendance" on public.attendance for update to authenticated using (public.runs_class(class_id)) with check (public.runs_class(class_id));
grant insert (class_id, child_id, day, status), update (status) on public.attendance to authenticated;
create policy "see what helps" on public.support_plans for select to authenticated using (public.is_member(family_id) or public.teaches_child(child_id));

create or replace function public.support_save(p_child text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare fid uuid := public.child_family(p_child);
begin
  if fid is null or not (public.is_member(fid) or public.teaches_child(p_child)) then raise exception 'You cannot change this.'; end if;
  perform public.rate_check('support_save', 60, 3600);
  insert into public.support_plans (child_id, family_id, data, updated_by) values (p_child, fid, p_data, auth.uid())
  on conflict (child_id) do update set data = excluded.data, updated_by = auth.uid(), updated_at = now();
end $$;

create or replace function public.school_create(p_name text, p_country text, p_town text, p_me text) returns uuid
language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if auth.uid() is null then raise exception 'Please log in.'; end if;
  perform public.rate_check('school_create', 3, 86400);
  insert into public.schools (name, country, town, teacher_code, created_by) values (btrim(p_name), p_country, btrim(coalesce(p_town, '')), public.new_code(8), auth.uid()) returning id into sid;
  insert into public.school_members (school_id, user_id, role, display_name, approved) values (sid, auth.uid(), 'staff', btrim(p_me), true);
  return sid;
end $$;

-- A teacher asks to join with the school's code; someone on the staff has to say yes.
create or replace function public.school_join(p_code text, p_me text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.schools%rowtype;
begin
  if auth.uid() is null then raise exception 'Please log in.'; end if;
  perform public.rate_check('school_join', 10, 3600);
  select * into s from public.schools where teacher_code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if s.id is null then return jsonb_build_object('ok', false); end if;
  insert into public.school_members (school_id, user_id, role, display_name) values (s.id, auth.uid(), 'teacher', btrim(p_me)) on conflict do nothing;
  return jsonb_build_object('ok', true, 'school', s.name);
end $$;

create or replace function public.school_approve(p_school uuid, p_user uuid, p_yes boolean, p_role text default 'teacher') returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.school_role(p_school) is distinct from 'staff' then raise exception 'Only school staff can do this.'; end if;
  if p_user = auth.uid() then raise exception 'Someone else on the staff has to change this.'; end if;
  if p_yes then update public.school_members set approved = true, role = case when p_role = 'staff' then 'staff' else 'teacher' end where school_id = p_school and user_id = p_user;
  else delete from public.school_members where school_id = p_school and user_id = p_user;
       update public.classes set teacher_id = null where school_id = p_school and teacher_id = p_user; end if;
end $$;

create or replace function public.school_codes(p_school uuid, p_new boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if public.school_role(p_school) is distinct from 'staff' then raise exception 'Only school staff can do this.'; end if;
  if p_new then update public.schools set teacher_code = public.new_code(8) where id = p_school; end if;
  select teacher_code into c from public.schools where id = p_school;
  return jsonb_build_object('teacher_code', c);
end $$;

create or replace function public.class_save(p_school uuid, p_class uuid, p_name text, p_teacher uuid default null, p_archive boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid := p_class; r text := public.school_role(p_school);
begin
  if r is null then raise exception 'You are not part of this school.'; end if;
  if p_teacher is not null and not exists (select 1 from public.school_members where school_id = p_school and user_id = p_teacher and approved) then raise exception 'That teacher is not in this school.'; end if;
  if cid is null then
    perform public.rate_check('class_new', 30, 86400);
    insert into public.classes (school_id, name, teacher_id, join_code) values (p_school, btrim(p_name), case when r = 'staff' then p_teacher else auth.uid() end, public.new_code(6)) returning id into cid;
  else
    if not public.runs_class(cid) or public.class_school(cid) <> p_school then raise exception 'You cannot change this class.'; end if;
    update public.classes set name = btrim(p_name), archived = p_archive, teacher_id = case when r = 'staff' then p_teacher else teacher_id end where id = cid;
  end if;
  return cid;
end $$;

-- The whole register in one go: {"child id": "here" | "late" | "away" | "sick"}
create or replace function public.attendance_save(p_class uuid, p_day date, p_marks jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.runs_class(p_class) then raise exception 'You cannot change this class.'; end if;
  if p_day > current_date + 1 or p_day < current_date - 60 then raise exception 'That day cannot be changed any more.'; end if;
  insert into public.attendance (class_id, child_id, day, status, marked_by)
  select p_class, k.child_id, p_day, m.value, auth.uid() from jsonb_each_text(p_marks) m join public.class_children k on k.class_id = p_class and k.child_id = m.key
  on conflict (class_id, child_id, day) do update set status = excluded.status, marked_by = excluded.marked_by;
end $$;

create or replace function public.class_code(p_class uuid, p_new boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.runs_class(p_class) then raise exception 'You cannot see this code.'; end if;
  if p_new then update public.classes set join_code = public.new_code(6) where id = p_class; end if;
  select join_code into c from public.classes where id = p_class;
  return c;
end $$;

create or replace function public.class_join(p_code text, p_child text, p_share boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.classes%rowtype; fid uuid := public.child_family(p_child);
begin
  if fid is null or not public.is_parent(fid) then raise exception 'Only a parent can do this.'; end if;
  perform public.rate_check('class_join', 10, 3600);
  select * into c from public.classes where join_code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) and not archived;
  if c.id is null then return jsonb_build_object('ok', false); end if;
  if (select count(*) from public.class_children where class_id = c.id) >= 60 then raise exception 'This class is full.'; end if;
  insert into public.class_children (class_id, child_id, family_id, share) values (c.id, p_child, fid, p_share)
  on conflict (class_id, child_id) do update set share = excluded.share;
  return jsonb_build_object('ok', true, 'class', c.name, 'school', (select name from public.schools where id = c.school_id));
end $$;

-- How each child in a class is doing. Children whose parents keep progress private are listed without numbers.
create or replace function public.class_progress(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.runs_class(p_class) then raise exception 'You cannot see this class.'; end if;
  return coalesce((select jsonb_agg(public.child_card(k.child_id) || jsonb_build_object('share', k.share) || case when k.share then jsonb_build_object(
      'minutes', (select coalesce(round(sum(d.seconds) / 60.0), 0) from public.daily_activity d where d.child_id = k.child_id and d.day > current_date - 7),
      'days', (select count(*) from public.daily_activity d where d.child_id = k.child_id and d.day > current_date - 7 and d.seconds > 60),
      'last', (select max(d.day) from public.daily_activity d where d.child_id = k.child_id and d.seconds > 0),
      'lessons', coalesce((p.data->>'lessons')::int, 0), 'stars', coalesce((p.data->>'pts')::int, 0),
      'mastery', coalesce(p.data->'mastery', '{}'::jsonb), 'signs', coalesce(p.data->'sg', '{}'::jsonb)) else '{}'::jsonb end order by k.joined_at)
    from public.class_children k left join public.progress p on p.child_id = k.child_id where k.class_id = p_class), '[]'::jsonb);
end $$;

-- ================================================================ chat between a family and the people who support the child

create table public.care_threads (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null references public.families(id) on delete cascade,
  helper       uuid not null references auth.users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_at      timestamptz not null default now(),
  unique (family_id, helper)
);
create index care_threads_helper on public.care_threads (helper);
create table public.care_messages (
  id          bigint generated always as identity primary key,
  thread_id   uuid not null references public.care_threads(id) on delete cascade,
  sender      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  kind        text not null default 'text' check (kind in ('text', 'report', 'visit')),
  body        text not null check (char_length(btrim(body)) between 1 and 2000),
  data        jsonb check (data is null or pg_column_size(data) < 8000),
  created_at  timestamptz not null default now(),
  read_at     timestamptz
);
create index care_messages_thread on public.care_messages (thread_id, id desc);
create index care_messages_sender on public.care_messages (sender);
alter table public.care_threads enable row level security;
alter table public.care_messages enable row level security;
revoke all on public.care_threads, public.care_messages from anon, authenticated;
grant select on public.care_threads, public.care_messages to authenticated;
grant insert (thread_id, kind, body, data) on public.care_messages to authenticated;

-- The parents of the family, and the helper while they are still in that Care Circle.
create or replace function public.in_thread(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.care_threads t where t.id = tid
    and (public.is_parent(t.family_id) or (t.helper = auth.uid() and public.member_role(t.family_id) in ('therapist', 'teacher'))))
$$;
create policy "people in the chat" on public.care_threads for select to authenticated using (public.in_thread(id));
create policy "read the chat" on public.care_messages for select to authenticated using (public.in_thread(thread_id));
create policy "write in the chat" on public.care_messages for insert to authenticated with check (sender = auth.uid() and public.in_thread(thread_id));

create or replace function public.care_message_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.rate_check('care_message', 40, 300);
  update public.care_threads set last_at = now() where id = new.thread_id;
  return new;
end $$;
create trigger care_message_guard before insert on public.care_messages for each row execute function public.care_message_guard();

create or replace function public.care_open(p_family uuid, p_helper uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  if not (public.is_parent(p_family) or (p_helper = auth.uid() and public.member_role(p_family) in ('therapist', 'teacher'))) then raise exception 'You are not in this Care Circle.'; end if;
  if not exists (select 1 from public.family_members where family_id = p_family and user_id = p_helper and role in ('therapist', 'teacher')) then raise exception 'That person is not in this Care Circle.'; end if;
  insert into public.care_threads (family_id, helper) values (p_family, p_helper) on conflict (family_id, helper) do update set last_at = public.care_threads.last_at returning id into tid;
  return tid;
end $$;

create or replace function public.care_read(p_thread uuid) returns void
language sql security definer set search_path = public as $$
  update public.care_messages set read_at = now() where thread_id = p_thread and sender <> auth.uid() and read_at is null and public.in_thread(p_thread);
$$;

create or replace function public.care_inbox() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'family_id', t.family_id, 'helper', t.helper, 'last_at', t.last_at,
      'with', case when t.helper = auth.uid() then coalesce((select nullif(f.name, '') from public.families f where f.id = t.family_id), 'Family')
              else (select nullif(m.display_name, '') from public.family_members m where m.family_id = t.family_id and m.user_id = t.helper) end,
      'role', (select m.role from public.family_members m where m.family_id = t.family_id and m.user_id = t.helper),
      'last', (select jsonb_build_object('body', left(m.body, 120), 'kind', m.kind, 'mine', m.sender = auth.uid(), 'at', m.created_at) from public.care_messages m where m.thread_id = t.id order by m.id desc limit 1),
      'unread', (select count(*) from public.care_messages m where m.thread_id = t.id and m.sender <> auth.uid() and m.read_at is null)) order by t.last_at desc), '[]'::jsonb)
  from public.care_threads t where public.in_thread(t.id)
$$;

-- ================================================================ therapists who offer help online

-- Anyone can ask to be listed. Families only ever see people our team has checked (name, registration body and number).
create table public.therapists (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 80),
  title       text not null check (char_length(title) between 2 and 80),
  services    text[] not null check (cardinality(services) between 1 and 7 and services <@ array['assess','speech','ot','physio','early','psych','learn']),
  languages   text[] not null check (cardinality(languages) between 1 and 6 and languages <@ array['en','ms','zh','ta','my','sign']),
  country     text not null default 'MY' check (country ~ '^[A-Z]{2}$'),
  town        text not null default '' check (char_length(town) <= 60),
  about       text not null default '' check (char_length(about) <= 600),
  reg_body    text not null check (char_length(reg_body) between 2 and 120),
  reg_no      text not null check (char_length(reg_no) between 2 and 40),
  taking      boolean not null default true,
  status      text not null default 'waiting' check (status in ('waiting', 'checked', 'refused')),
  checked_by  uuid references auth.users(id) on delete set null,
  checked_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index therapists_status on public.therapists (status);
create index therapists_checked_by on public.therapists (checked_by);
create table public.care_requests (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  helper      uuid not null references public.therapists(user_id) on delete cascade,
  note        text not null default '' check (char_length(note) <= 600),
  status      text not null default 'waiting' check (status in ('waiting', 'yes', 'no')),
  created_at  timestamptz not null default now(),
  answered_at timestamptz,
  unique (family_id, helper)
);
create index care_requests_helper on public.care_requests (helper, status);
alter table public.therapists enable row level security;
alter table public.care_requests enable row level security;
revoke all on public.therapists, public.care_requests from anon, authenticated;
grant select on public.therapists, public.care_requests to authenticated;
create policy "see your own listing" on public.therapists for select to authenticated using (user_id = auth.uid());
create policy "see your own requests" on public.care_requests for select to authenticated using (helper = auth.uid() or public.is_parent(family_id));

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  -- the same people as in the admin functions: a flag on the profile, or an email in the ADMIN_EMAILS setting
  select auth.uid() is not null and (coalesce((select is_admin from public.profiles where id = auth.uid()), false)
    or exists (select 1 from auth.users u, unnest(string_to_array(coalesce(public.get_app_settings()->>'ADMIN_EMAILS', ''), ',')) x
               where u.id = auth.uid() and btrim(x) <> '' and lower(btrim(x)) = lower(u.email)))
$$;

-- Changing a name, a title or a registration sends the listing back to be checked again.
create or replace function public.therapist_save(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare st text; a text[] := array(select jsonb_array_elements_text(coalesce(p->'services', '[]'))); l text[] := array(select jsonb_array_elements_text(coalesce(p->'languages', '[]')));
begin
  if auth.uid() is null then raise exception 'Please log in.'; end if;
  perform public.rate_check('therapist_save', 20, 86400);
  if (p->>'about') ~* '(https?://|www\.)' then raise exception 'Please leave links out of the text about you.'; end if;
  insert into public.therapists as t (user_id, name, title, services, languages, country, town, about, reg_body, reg_no, taking)
  values (auth.uid(), btrim(p->>'name'), btrim(p->>'title'), a, l, coalesce(p->>'country', 'MY'), btrim(coalesce(p->>'town', '')), btrim(coalesce(p->>'about', '')),
          btrim(p->>'reg_body'), btrim(p->>'reg_no'), coalesce((p->>'taking')::boolean, true))
  on conflict (user_id) do update set name = excluded.name, title = excluded.title, services = excluded.services, languages = excluded.languages, country = excluded.country,
    town = excluded.town, about = excluded.about, reg_body = excluded.reg_body, reg_no = excluded.reg_no, taking = excluded.taking,
    status = case when (t.name, t.title, t.reg_body, t.reg_no) is distinct from (excluded.name, excluded.title, excluded.reg_body, excluded.reg_no) then 'waiting' else t.status end
  returning status into st;
  return st;
end $$;

create or replace function public.therapists_find() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.user_id, 'name', t.name, 'title', t.title, 'services', t.services, 'languages', t.languages, 'country', t.country, 'town', t.town,
      'about', t.about, 'reg_body', t.reg_body, 'reg_no', t.reg_no, 'checked_at', t.checked_at::date) order by t.checked_at desc), '[]'::jsonb)
  from public.therapists t where t.status = 'checked' and t.taking and auth.uid() is not null
$$;

create or replace function public.therapist_ask(p_family uuid, p_helper uuid, p_note text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_parent(p_family) then raise exception 'Only a parent can do this.'; end if;
  perform public.rate_check('therapist_ask', 6, 86400);
  if not exists (select 1 from public.therapists where user_id = p_helper and status = 'checked' and taking) then raise exception 'This person is not taking new families now.'; end if;
  insert into public.care_requests (family_id, helper, note) values (p_family, p_helper, btrim(coalesce(p_note, '')))
  on conflict (family_id, helper) do update set note = excluded.note, status = 'waiting', created_at = now(), answered_at = null where public.care_requests.status = 'no';
end $$;

-- Saying yes puts the therapist into the family's Care Circle and opens the chat.
create or replace function public.care_request_answer(p_id uuid, p_yes boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.care_requests%rowtype; tid uuid;
begin
  select * into r from public.care_requests where id = p_id and helper = auth.uid() and status = 'waiting' for update;
  if r.id is null then raise exception 'This request is not open any more.'; end if;
  if not exists (select 1 from public.therapists where user_id = auth.uid() and status = 'checked') then raise exception 'Your listing has to be checked first.'; end if;
  update public.care_requests set status = case when p_yes then 'yes' else 'no' end, answered_at = now() where id = p_id;
  if not p_yes then return null; end if;
  insert into public.family_members (family_id, user_id, role, display_name, email)
  select r.family_id, auth.uid(), 'therapist', t.name, (select email from public.profiles where id = auth.uid()) from public.therapists t where t.user_id = auth.uid()
  on conflict do nothing;
  insert into public.care_threads (family_id, helper) values (r.family_id, auth.uid()) on conflict (family_id, helper) do update set last_at = now() returning id into tid;
  return tid;
end $$;

create or replace function public.care_requests_open() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'family', coalesce(nullif(f.name, ''), 'Family'), 'note', r.note, 'at', r.created_at) order by r.created_at), '[]'::jsonb)
  from public.care_requests r join public.families f on f.id = r.family_id where r.helper = auth.uid() and r.status = 'waiting'
$$;

create or replace function public.therapists_waiting() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only our team can see this.'; end if;
  return coalesce((select jsonb_agg(to_jsonb(t) || jsonb_build_object('email', (select email from public.profiles where id = t.user_id)) order by t.created_at) from public.therapists t where t.status = 'waiting'), '[]'::jsonb);
end $$;
create or replace function public.therapist_check(p_user uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only our team can do this.'; end if;
  update public.therapists set status = case when p_ok then 'checked' else 'refused' end, checked_by = auth.uid(), checked_at = now() where user_id = p_user;
  perform public.log_security('therapist_check', jsonb_build_object('user', p_user, 'ok', p_ok));
end $$;

-- What waits for our team: messages, posts that somebody reported, and what the limits stopped in the last week.
alter table public.feedback add column if not exists done boolean not null default false;
create or replace function public.team_desk() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only our team can see this.'; end if;
  return jsonb_build_object(
    'feedback', coalesce((select jsonb_agg(to_jsonb(x)) from (select id, kind, name, email, message, page, created_at from public.feedback where not done order by created_at desc limit 60) x), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(to_jsonb(x)) from (select id, board, author_name, body, rating, reports, hidden, created_at from public.community_posts where reports > 0 or hidden order by hidden desc, created_at desc limit 60) x), '[]'::jsonb),
    'stopped', coalesce((select jsonb_agg(to_jsonb(x)) from (select kind, coalesce(detail->>'bucket', '') as what, count(*) as n, max(created_at) as last from public.security_events where created_at > now() - interval '7 days' and kind not in ('post_check', 'therapist_check') group by 1, 2 order by 3 desc limit 40) x), '[]'::jsonb));
end $$;
create or replace function public.feedback_done(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only our team can do this.'; end if;
  update public.feedback set done = true where id = p_id;
end $$;
-- The team looked at a reported post: it stays (and can be reported again later), or it goes.
create or replace function public.post_check(p_id uuid, p_keep boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only our team can do this.'; end if;
  if p_keep then
    update public.community_posts set reports = 0, hidden = false where id = p_id;
    delete from public.community_reports where post_id = p_id;
  else
    delete from public.community_posts where id = p_id;
  end if;
  perform public.log_security('post_check', jsonb_build_object('post', p_id, 'keep', p_keep));
end $$;

-- What the app loads at login, now with the schools a person works in, so a teacher or therapist does not need a child profile.
create or replace function public.my_context() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'user_id', auth.uid(),
    'email', (select email from public.profiles where id = auth.uid()),
    'is_admin', coalesce((select is_admin from public.profiles where id = auth.uid()), false),
    'therapist', (select t.status from public.therapists t where t.user_id = auth.uid()),
    'schools', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'country', s.country, 'town', s.town, 'role', m.role, 'approved', m.approved) order by m.created_at)
      from public.school_members m join public.schools s on s.id = m.school_id where m.user_id = auth.uid()), '[]'::jsonb),
    'memberships', coalesce((
      select jsonb_agg(jsonb_build_object(
        'family_id', f.id, 'role', m.role, 'owner', f.owner_id = auth.uid(),
        'family_name', f.name, 'plan', public.effective_plan(f), 'plan_status', f.plan_status,
        'features', f.features,
        'trial_started_at', f.trial_started_at, 'trial_ends_at', f.trial_ends_at,
        'billing_cycle', f.billing_cycle, 'paid_children', f.paid_children,
        'current_period_end', f.current_period_end, 'cancel_at_period_end', f.cancel_at_period_end,
        'has_subscription', f.stripe_subscription_id is not null,
        'children', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.display_name) order by c.created_at)
                              from public.children c where c.family_id = f.id), '[]'::jsonb))
        order by (m.role = 'parent') desc, m.created_at)
      from public.family_members m join public.families f on f.id = m.family_id
      where m.user_id = auth.uid()), '[]'::jsonb)
  )
$$;

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.care_messages;
  end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('lll-tidy-limits', '17 19 * * *', 'select public.tidy_limits()');
  end if;
end $$;

-- ================================================================ children share pictures, never words

-- Kids' corner can be read by everybody, so the sentence and the name are written here and not by the app.
create or replace function public.kids_picture(p_sticker text) returns text
language sql immutable set search_path = public as $$
  select case p_sticker
    when 'star' then 'I finished a lesson!' when 'book' then 'I love story time!' when 'spark' then 'I learned something new'
    when 'heart' then 'I feel happy today' when 'draw' then 'I drew a picture!' when 'brave' then 'I was brave today'
    when 'trophy' then 'I passed my class test!' when 'globe' then 'I played in 3D World' end
$$;
create or replace function public.community_check() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.board = 'kids' then
    new.body := public.kids_picture(new.sticker);
    if new.body is null then raise exception 'Please pick a picture.'; end if;
    new.avatar := case when new.avatar in ('pip', 'cloud', 'fox') then new.avatar else 'pip' end;
    new.author_name := 'A friend with ' || initcap(new.avatar);
    new.rating := null;
  elsif new.body ~* '(\d[\d\s-]{6,}\d|@|https?://|www\.|whatsapp|instagram|tiktok|telegram|snapchat)' then
    raise exception 'Please do not share phone numbers, emails or links.';
  end if;
  if (select count(*) from public.community_posts where author_id = new.author_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'That is a lot of posts today. Please try again tomorrow.';
  end if;
  return new;
end $$;
-- visitors read the posts but not who (which account) wrote them, and hidden posts and reports stay with the team
revoke select on public.community_posts from anon, authenticated;
grant select (id, board, author_name, avatar, sticker, body, rating, created_at) on public.community_posts to anon;
grant select (id, board, author_id, author_name, avatar, sticker, body, rating, created_at) on public.community_posts to authenticated;
-- words that children typed before are taken off the page
update public.community_posts set body = coalesce(public.kids_picture(sticker), 'I learned something new'), sticker = case when public.kids_picture(sticker) is null then 'spark' else sticker end,
  author_name = 'A friend with Pip', rating = null where board = 'kids';

-- ================================================================ the Hall of Fame

-- The app sends stars, but the name comes from the child's own record, and nobody gets more stars than a child can collect.
create or replace function public.leaderboard_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare c public.children; d integer;
begin
  select * into c from public.children where id = new.child_id;
  if c.id is null then return null; end if; -- the child is not saved yet: the app sends the entry again later
  if c.family_id <> new.family_id then raise exception 'This child is not on your account.'; end if;
  d := 1 + greatest(0, current_date - c.created_at::date);
  new.name := public.first_name(coalesce(nullif(c.profile->>'firstName', ''), c.display_name));
  new.pts := least(greatest(new.pts, 0), 1000 + 100 * d);
  new.mpts := least(greatest(new.mpts, 0), new.pts, 100 * least(d, 31));
  new.gmpts := least(greatest(new.gmpts, 0), 500 * least(d, 31));
  new.streak := least(greatest(new.streak, 0), d + 30);
  new.best := least(greatest(new.best, 0), d + 30);
  new.last := left(new.last, 10);
  new.mkey := left(new.mkey, 7);
  return new;
end $$;
create trigger leaderboard_guard before insert or update on public.leaderboard for each row execute function public.leaderboard_guard();

-- the same for the child who finds the treasure of the 3D Journey, whose name everybody can read
create or replace function public.treasure_name() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.winner_name is not null and new.winner_name <> 'A young explorer' then new.winner_name := public.first_name(new.winner_name); end if;
  return new;
end $$;
create trigger treasure_name before insert or update on public.journey_treasure for each row execute function public.treasure_name();

-- Families read their own entries in the table. The list for everybody has names and stars and nothing that points to a family.
drop policy "hall of fame is visible to signed-in users" on public.leaderboard;
create policy "families see their own entry" on public.leaderboard for select to authenticated using (public.is_member(family_id));
create or replace function public.fame_board() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
    select case when public.is_member(l.family_id) then l.id end as id, l.name, l.streak, l.best, l.last, l.pts, l.mpts, l.gmpts, l.mkey
    from public.leaderboard l where auth.uid() is not null order by l.pts desc limit 200) x
$$;

-- ================================================================ while everything is free

-- A new family starts with everything switched on (START_PLAN in src/app/billing/prices.js says the same).
-- When payments begin: set these defaults back to 'free' and 'none'.
alter table public.families alter column plan set default 'family', alter column plan_status set default 'active';
-- The free week is gone: families whose week is running or ran out get the same as new families. Who chose Free keeps Free.
update public.families set plan = 'family', plan_status = 'active', trial_ends_at = null, updated_at = now()
where plan = 'free' and plan_status = 'none' and trial_ends_at is not null;

-- Earlier versions asked parents about behaviour and kept what the app concluded from it, such as "autism" or "adhd".
-- Only what helps the child stays (the app does the same in src/app/family/ways.js).
update public.children c set profile = (c.profile - array['diffs', 'traits', 'sens', 'gender', 'time', 'tone', 'abc', 'words', 'sentence', 'world'])
  || jsonb_build_object('ways', coalesce(c.profile->'ways', (
    select coalesce(jsonb_agg(w.id order by w.n), '[]'::jsonb) from (values
      (1, 'short', c.profile->'traits'->'energy' ?| array['restless', 'distracted', 'impulsive'] or c.profile->'diffs' ? 'adhd'),
      (2, 'plain', c.profile->'diffs' ?| array['autism', 'speech', 'hearing']),
      (3, 'calm', c.profile->'traits'->'react' ?| array['tantrum', 'irritable', 'meltdown', 'hit']),
      (4, 'quiet', coalesce(c.profile->'traits'->'sens', c.profile->'sens') ? 'sound'),
      (5, 'soft', coalesce(c.profile->'traits'->'sens', c.profile->'sens') ?| array['light', 'busy'])
    ) w(n, id, yes) where w.yes)))
  || case when c.profile ? 'comm' or c.profile->'traits'->>'comm' is null then '{}'::jsonb else jsonb_build_object('comm', c.profile->'traits'->'comm') end
where c.profile ?| array['diffs', 'traits', 'sens', 'gender', 'time', 'tone', 'abc', 'words', 'sentence', 'world'];

-- the weekly email in the language of the family (the app saves the language that is chosen there)
alter table public.families add column report_lang text not null default 'en' check (report_lang in ('en', 'ms', 'zh'));
grant update (report_lang) on public.families to authenticated;

-- ================================================================ who may call what

revoke all on all functions in schema public from public, anon;
revoke all on function public.log_security(text, jsonb), public.caller_key(), public.rate_ok(text, integer, integer, text), public.rate_check(text, integer, integer),
  public.tidy_limits(), public.new_code(integer), public.child_card(text), public.are_friends(text, text), public.room_json(uuid), public.competition_json(public.competitions),
  public.care_message_guard() from authenticated;
grant execute on function
  public.friend_code_new(text), public.friend_code_use(text, text), public.friend_remove(text, text), public.friends_list(text),
  public.room_open(text, text, text, integer), public.room_join(uuid, text), public.room_beat(uuid, text), public.room_leave(uuid, text), public.in_room(uuid), public.room_now(uuid),
  public.challenge_now(), public.challenge_by_code(text), public.challenge_host(text, text, date, date, text), public.challenge_cancel(uuid), public.challenge_mine(), public.challenge_board(uuid),
  public.school_role(uuid), public.class_school(uuid), public.runs_class(uuid), public.family_in_class(uuid), public.family_in_school(uuid), public.teaches_child(text),
  public.support_save(text, jsonb), public.school_create(text, text, text, text), public.school_join(text, text), public.school_approve(uuid, uuid, boolean, text), public.school_codes(uuid, boolean),
  public.class_save(uuid, uuid, text, uuid, boolean), public.attendance_save(uuid, date, jsonb), public.class_code(uuid, boolean), public.class_join(text, text, boolean), public.class_progress(uuid),
  public.in_thread(uuid), public.care_open(uuid, uuid), public.care_read(uuid), public.care_inbox(),
  public.is_admin(), public.therapist_save(jsonb), public.therapists_find(), public.therapist_ask(uuid, uuid, text), public.care_request_answer(uuid, boolean), public.care_requests_open(),
  public.therapists_waiting(), public.therapist_check(uuid, boolean), public.my_context(),
  public.team_desk(), public.feedback_done(bigint), public.post_check(uuid, boolean), public.fame_board()
to authenticated;
-- visitors can see the world challenge and its board, and the treasure and launch list as before
grant execute on function public.challenge_now(), public.challenge_board(uuid) to anon;
grant execute on function public.treasure_status(text), public.launch_signup(text, text, text) to anon, authenticated;

-- ================================================================ a child is hurt

-- A child told Pip, or showed with a picture, that something or somebody hurts them. Only the parents can read this: a teacher or a
-- therapist who helps the family can not, because it may be about them. The words of the child are never kept.
-- When a child says that it is somebody at home, nothing is written here at all (src/features/hurt).
create table public.hurt_alerts (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references public.families(id) on delete cascade,
  child_id   text not null references public.children(id) on delete cascade,
  kind       text not null check (kind in ('pain', 'person', 'words')),
  detail     text not null default '' check (detail in ('', 'head', 'eye', 'ear', 'tooth', 'throat', 'chest', 'tummy', 'back', 'arm', 'leg', 'other', 'child', 'outside', 'relative')),
  urgent     boolean not null default false,
  created_at timestamptz not null default now(),
  seen_at    timestamptz
);
create index hurt_alerts_family_idx on public.hurt_alerts(family_id, created_at desc);
alter table public.hurt_alerts enable row level security;
revoke all on public.hurt_alerts from anon, authenticated;
grant select, delete, update (seen_at) on public.hurt_alerts to authenticated;
grant select, insert, delete on public.hurt_alerts to service_role;
create policy "parents see hurt alerts" on public.hurt_alerts for select to authenticated using (public.is_parent(family_id));
create policy "parents mark hurt alerts" on public.hurt_alerts for update to authenticated using (public.is_parent(family_id)) with check (public.is_parent(family_id));
create policy "parents remove hurt alerts" on public.hurt_alerts for delete to authenticated using (public.is_parent(family_id));

-- ================================================================ rights that no rule uses

-- The row rules refuse all of this already. Without the right itself, a rule that somebody forgets later cannot open a table either.
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t.tablename);
  end loop;
end $$;
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;
revoke all on public.ai_credits, public.journey_treasure, public.launch_signups from anon;
revoke all on public.journey_treasure, public.launch_signups from authenticated;
revoke insert, update, delete on public.ai_credits, public.daily_activity from authenticated;
revoke delete on public.appointments, public.shared_notes from authenticated;
