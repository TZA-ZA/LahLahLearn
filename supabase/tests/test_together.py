"""Security tests for friends, play rooms, competitions, schools, chat and the rate limits.

    python3 supabase/tests/test_together.py "host=/tmp port=54329 user=postgres"
"""
import json, sys, uuid, pathlib, datetime
import psycopg

DSN = sys.argv[1] if len(sys.argv) > 1 else "host=/tmp port=54329 user=postgres"
ROOT = pathlib.Path(__file__).resolve().parents[1]
DB = "lll_together_test"
with psycopg.connect(DSN + " dbname=postgres", autocommit=True) as c:
    c.execute(f"drop database if exists {DB}")
    c.execute(f"create database {DB}")
conn = psycopg.connect(DSN + f" dbname={DB}", autocommit=True)
conn.execute((ROOT / "tests/supabase_shim.sql").read_text())
# a stand-in for Supabase Realtime, so that the channel rules are created and can be tested
conn.execute("""create schema realtime; create table realtime.messages(id bigint generated always as identity, topic text, payload jsonb);
create function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '') $$;
grant usage on schema realtime to authenticated, anon; grant select, insert on realtime.messages to authenticated, anon;
alter table realtime.messages enable row level security;""")
for f in sorted((ROOT / "migrations").glob("*.sql")):
    conn.execute(f.read_text())

ok = fail = 0
def check(name, cond):
    global ok, fail
    if cond: ok += 1
    else:
        fail += 1
        print("FAIL:", name)

users = {}
for key in ["pa", "pb", "pc", "t1", "t2", "head", "th", "stranger"]:
    uid = str(uuid.uuid4())
    conn.execute("insert into auth.users(id, email) values (%s, %s)", (uid, key + "@example.com"))
    users[key] = uid

def as_user(key):
    conn.execute("reset role")
    if key == "service":
        conn.execute("select set_config('request.jwt.claims', '', false)"); conn.execute("set role service_role"); return
    if key is None:
        conn.execute("select set_config('request.jwt.claims', '', false)"); conn.execute("set role anon"); return
    conn.execute("select set_config('request.jwt.claims', %s, false)", (json.dumps({"sub": users[key], "email": key + "@example.com", "role": "authenticated"}),))
    conn.execute("set role authenticated")

def q(sql, args=None): return conn.execute(sql, args).fetchall()
def one(sql, args=None): return q(sql, args)[0][0]
def fails(sql, args=None, like=None):
    try: conn.execute(sql, args)
    except psycopg.Error as e: return like is None or like.lower() in str(e).lower()
    return False
def owner():
    conn.execute("reset role"); conn.execute("select set_config('request.jwt.claims', '', false)")

fam = {}
kids = {"pa": ["kidA1", "kidA2"], "pb": ["kidB1"], "pc": ["kidC1"]}
for p, ks in kids.items():
    as_user(p)
    fam[p] = one("select public.ensure_family('Home', %s)", (p,))
    if isinstance(fam[p], dict): fam[p] = fam[p].get("id") or fam[p].get("family_id")
    if fam[p] is None or not str(fam[p]).count("-") == 4: fam[p] = one("select id from public.families limit 1")
    for k in ks:
        conn.execute("insert into public.children(id, family_id, display_name, profile) values (%s, %s, %s, %s)",
                     (k, fam[p], k.title() + " Longfamilyname", json.dumps({"buddy": "cloud", "diagnosis": "private words"})))
        conn.execute("insert into public.progress(child_id, family_id, data) values (%s, %s, %s)",
                     (k, fam[p], json.dumps({"pts": 12, "lessons": 3, "wear": {"on": {"hat": "crown"}}, "secret": "x"})))

# --------------------------------------------------------------- friends
as_user("stranger")
check("a stranger cannot make a code for someone's child", fails("select public.friend_code_new('kidA1')"))
as_user("pa")
code = one("select public.friend_code_new('kidA1')")["code"]
check("codes are 8 clear letters", len(code) == 8 and not set(code) & set("01OIL"))
check("codes cannot be read from the table", fails("select * from public.friend_codes"))
as_user("pb")
check("a wrong code says no", one("select public.friend_code_use('kidB1', 'AAAAAAAA')")["ok"] is False)
r = one("select public.friend_code_use('kidB1', %s)", (code[:4].lower() + " " + code[4:],))
check("the right code makes them friends", r["ok"] is True and r["friend"]["id"] == "kidA1")
check("only a first name, buddy and clothes are shown", set(r["friend"]) == {"id", "name", "buddy", "wear"} and r["friend"]["name"] == "Kida")
check("a code works once", one("select public.friend_code_use('kidB1', %s)", (code,))["ok"] is False)
check("friends are listed", [f["id"] for f in one("select public.friends_list('kidB1')")] == ["kidA1"])
as_user("pa")
check("brothers and sisters are friends without a code", {(f["id"], f["family"]) for f in one("select public.friends_list('kidA1')")} == {("kidB1", False), ("kidA2", True)})
as_user("pb")
check("other families' friends are not", fails("select public.friends_list('kidA1')"))
as_user("pc")
for _ in range(10): q("select public.friend_code_use('kidC1', 'BBBBBBBB')")
check("guessing codes is stopped after 10 tries", fails("select public.friend_code_use('kidC1', 'BBBBBBBB')", like="wait a little"))
check("guesses are really limited, not just refused once", fails("select public.friend_code_use('kidC1', 'CCCCCCCC')"))

# --------------------------------------------------------------- rooms
as_user("pa")
room = one("select public.room_open('kidA1', 'learn', 'numbers', 2)")
check("a room opens with the child inside", room["members"][0]["id"] == "kidA1" and room["topic"] == "numbers")
check("a room of a made-up kind is refused", fails("select public.room_open('kidA1', 'chat')"))
as_user("pb")
check("a friend sees the room", one("select public.friends_list('kidB1')")[0]["room"]["id"] == room["id"])
j = one("select public.room_join(%s, 'kidB1')", (room["id"],))
check("a friend can join", {m["id"] for m in j["members"]} == {"kidA1", "kidB1"})
check("someone inside can see who is there", len(one("select public.room_now(%s)", (room["id"],))["members"]) == 2)
as_user("pc")
check("someone outside cannot", one("select public.room_now(%s)", (room["id"],)) is None)
check("someone who is not a friend cannot", fails("select public.room_join(%s, 'kidC1')", (room["id"],)))
conn.execute("select set_config('realtime.topic', %s, false)", ("room:" + room["id"],))
check("and cannot send on its channel", fails("insert into realtime.messages(topic) values (%s)", ("room:" + room["id"],)))
as_user("pb")
check("a member can send on the channel", conn.execute("insert into realtime.messages(topic) values (%s)", ("room:" + room["id"],)).rowcount == 1)
check("a member can listen", one("select count(*) from realtime.messages") == 1)
as_user("pc")
check("a stranger hears nothing", one("select count(*) from realtime.messages") == 0)
conn.execute("select set_config('realtime.topic', 'room:not-a-room', false)")
check("a broken channel name is not an open door", fails("insert into realtime.messages(topic) values ('room:x')"))
conn.execute("select set_config('realtime.topic', '', false)")
as_user("pb"); q("select public.room_leave(%s, 'kidB1')", (room["id"],))
as_user("pa"); q("select public.room_leave(%s, 'kidA1')", (room["id"],))
as_user("pb")
check("an empty room closes", one("select public.room_join(%s, 'kidB1')", (room["id"],)) is None)
as_user("pa"); q("select public.friend_remove('kidA1', 'kidB1')")
as_user("pb"); check("a parent can end a friendship", one("select public.friends_list('kidB1')") == [])

# --------------------------------------------------------------- competitions
as_user(None)
w1 = one("select public.challenge_now()"); w2 = one("select public.challenge_now()")
check("visitors see one world challenge, the same each time", w1["id"] == w2["id"] and w1["open"] and w1["seed"] == w2["seed"])
as_user("pa")
check("nobody can write a score straight into the table", fails(
    "insert into public.competition_entries(competition_id, child_id, family_id, level, nickname, country, stars) values (%s, 'kidA1', %s, 1, 'Happy Tiger', 'MY', 10)", (w1["id"], fam["pa"])))
as_user("service")
conn.execute("insert into public.competition_entries(competition_id, child_id, family_id, level, nickname, country, stars) values (%s, 'kidA1', %s, 1, 'Happy Tiger', 'MY', 9)", (w1["id"], fam["pa"]))
conn.execute("insert into public.competition_entries(competition_id, child_id, family_id, level, nickname, country, stars) values (%s, 'kidB1', %s, 1, 'Kind Panda', 'MM', 7)", (w1["id"], fam["pb"]))
as_user("pb")
b = one("select public.challenge_board(%s)", (w1["id"],))
check("the board adds up countries", b["children"] == 2 and b["stars"] == 16 and {c["country"] for c in b["countries"]} == {"MY", "MM"})
check("the board has nicknames only", all(set(x) == {"nickname", "country", "stars"} for x in b["latest"]) and "kid" not in json.dumps(b).lower())
check("a family reads only its own entry", one("select count(*) from public.competition_entries") == 1)
as_user("t1")
today = datetime.date.today()
h = one("select public.challenge_host('Reading week', 'words', %s, %s, 'Sunny School')", (today, today + datetime.timedelta(days=5)))
check("a teacher can host one", len(h["code"]) == 6 and h["mine"])
check("links in a title are refused", fails("select public.challenge_host('see www.bad.com', 'words', %s, %s, 'x')", (today, today)))
check("a competition cannot run for a year", fails("select public.challenge_host('Long', 'words', %s, %s, 'x')", (today, today + datetime.timedelta(days=300))))
as_user("pa")
g = one("select public.challenge_by_code(%s)", (h["code"].lower(),))
check("a parent finds it with the code, and the code is not repeated back", g["id"] == h["id"] and g["code"] is None)
q("select public.challenge_cancel(%s)", (h["id"],))
check("only the host can cancel", one("select public.challenge_by_code(%s)", (h["code"],)) is not None)
as_user(None)
check("visitors cannot look up codes", fails("select public.challenge_by_code('ABCDEF')"))

# --------------------------------------------------------------- schools
as_user("head")
sid = one("select public.school_create('Sunny School', 'MY', 'Bandar Sunway', 'Puan Lee')")
tcode = one("select public.school_codes(%s)", (sid,))["teacher_code"]
as_user("t1")
check("a school is private", one("select count(*) from public.schools") == 0)
check("a teacher asks to join", one("select public.school_join(%s, 'Cikgu Tan')", (tcode,))["ok"])
check("but sees nothing until approved", one("select count(*) from public.schools") == 0 and one("select count(*) from public.school_members") == 1)
check("and cannot approve themselves", fails("select public.school_approve(%s, %s, true, 'staff')", (sid, users["t1"])))
check("nor by writing to the table", fails("update public.school_members set approved = true"))
as_user("head"); q("select public.school_approve(%s, %s, true)", (sid, users["t1"]))
as_user("t2"); q("select public.school_join(%s, 'Cikgu Ali')", (tcode,))
as_user("head"); q("select public.school_approve(%s, %s, true)", (sid, users["t2"]))
as_user("t1")
check("an approved teacher sees the school", one("select name from public.schools") == "Sunny School")
check("the teachers' code stays with staff", fails("select teacher_code from public.schools") and fails("select public.school_codes(%s)", (sid,)))
cls = one("select public.class_save(%s, null, 'Bright Stars')", (sid,))
ccode = one("select public.class_code(%s)", (cls,))
as_user("t2")
check("a teacher sees that another class exists, not its children or code", one("select count(*) from public.classes") == 1 and fails("select public.class_code(%s)", (cls,)) and fails("select public.class_progress(%s)", (cls,)))
as_user("pa")
check("a parent joins with the class code", one("select public.class_join(%s, 'kidA1')", (ccode,))["ok"])
check("a parent cannot add someone else's child", fails("select public.class_join(%s, 'kidB1')", (ccode,)))
as_user("pb"); q("select public.class_join(%s, 'kidB1', false)", (ccode,))
as_user("t1")
prog = {c["id"]: c for c in one("select public.class_progress(%s)", (cls,))}
check("the teacher sees progress when the parent shares it", prog["kidA1"]["stars"] == 12)
check("and only the name when the parent does not", "stars" not in prog["kidB1"] and prog["kidB1"]["share"] is False)
check("the teacher cannot open the child's profile or saved data", one("select count(*) from public.children") == 0 and one("select count(*) from public.progress") == 0)
hw = one("insert into public.assignments(class_id, title, route) values (%s, 'Letter A', 'learn-letters') returning id", (cls,))
check("homework cannot carry a web address", fails("insert into public.assignments(class_id, title, route) values (%s, 'x', 'https://bad.example')", (cls,)))
as_user("t2"); check("another teacher cannot set homework there", fails("insert into public.assignments(class_id, title, route) values (%s, 'x', 'learn')", (cls,)))
as_user("pa")
check("parents see homework", one("select count(*) from public.assignments") == 1)
q("insert into public.assignment_done(assignment_id, child_id) values (%s, 'kidA1') returning child_id", (hw,))
check("nobody can finish it for another family", fails("insert into public.assignment_done(assignment_id, child_id) values (%s, 'kidB1')", (hw,)))
as_user("pb"); check("families do not see who else finished", one("select count(*) from public.assignment_done") == 0)
as_user("pc"); check("other parents see nothing at all", one("select count(*) from public.assignments") == 0 and one("select count(*) from public.schools") == 0)
as_user("t1")
n1 = one("insert into public.notices(school_id, class_id, title, body, by_name) values (%s, %s, 'Trip', 'Bring a hat', 'Cikgu Tan') returning id", (sid, cls))
check("a teacher cannot write to the whole school", fails("insert into public.notices(school_id, title, body) values (%s, 'x', 'y')", (sid,)))
as_user("head")
q("insert into public.notices(school_id, title, body) values (%s, 'Holiday', 'School is closed on Friday') returning id", (sid,))
as_user("pa")
check("parents see both notices", one("select count(*) from public.notices") == 2)
q("insert into public.notice_reads(notice_id) values (%s) returning notice_id", (n1,))
as_user("pc"); check("others see none", one("select count(*) from public.notices") == 0)
check("and cannot mark them", fails("insert into public.notice_reads(notice_id) values (%s)", (n1,)))
as_user("t1"); check("the teacher sees who read it", one("select count(*) from public.notice_reads where notice_id = %s", (n1,)) == 1)
q("insert into public.attendance(class_id, child_id, status) values (%s, 'kidA1', 'here') returning child_id", (cls,))
q("select public.attendance_save(%s, current_date, '{\"kidA1\": \"late\", \"kidC1\": \"here\"}')", (cls,))
check("the register is saved in one go, and only for the class", q("select child_id, status from public.attendance order by 1") == [("kidA1", "late")])
check("not for made-up marks or old days", fails("select public.attendance_save(%s, current_date, '{\"kidA1\": \"dancing\"}')", (cls,)) and fails("select public.attendance_save(%s, current_date - 90, '{\"kidA1\": \"here\"}')", (cls,)))
check("attendance only for children in the class", fails("insert into public.attendance(class_id, child_id, status) values (%s, 'kidC1', 'here')", (cls,)))
as_user("pa"); check("a parent sees only their own child's attendance", one("select count(*) from public.attendance") == 1)
as_user("pb"); check("and not another child's", one("select count(*) from public.attendance") == 0)
check("or fill in a register", fails("select public.attendance_save(%s, current_date, '{\"kidB1\": \"here\"}')", (cls,)))
as_user("pa"); q("select public.support_save('kidA1', %s)", (json.dumps({"calms": ["music"]}),))
as_user("t1")
check("the teacher sees what helps a child who shares", one("select data->'calms'->>0 from public.support_plans") == "music")
check("but not for a child who does not", fails("select public.support_save('kidB1', '{}'::jsonb)"))
as_user("pa"); conn.execute("update public.class_children set share = false where child_id = 'kidA1'")
as_user("t1"); check("stopping sharing takes effect at once", one("select count(*) from public.support_plans") == 0 and "stars" not in {c["id"]: c for c in one("select public.class_progress(%s)", (cls,))}["kidA1"])
as_user("head"); q("select public.school_approve(%s, %s, false)", (sid, users["t1"]))
as_user("t1"); check("a teacher who leaves loses the class", one("select count(*) from public.classes") == 0 and fails("select public.class_progress(%s)", (cls,)))

# --------------------------------------------------------------- chat
owner()
conn.execute("insert into public.family_members(family_id, user_id, role, display_name) values (%s, %s, 'therapist', 'Dr Mei')", (fam["pa"], users["th"]))
as_user("pc"); check("another family cannot open a chat here", fails("select public.care_open(%s, %s)", (fam["pa"], users["th"])))
as_user("pa")
tid = one("select public.care_open(%s, %s)", (fam["pa"], users["th"]))
q("insert into public.care_messages(thread_id, body) values (%s, 'Hello doctor') returning id", (tid,))
check("a message cannot be sent in someone else's name", fails("insert into public.care_messages(thread_id, body, sender) values (%s, 'x', %s)", (tid, users["th"])))
as_user("th")
box = one("select public.care_inbox()")
check("the therapist sees it unread", box[0]["unread"] == 1 and box[0]["last"]["body"] == "Hello doctor" and box[0]["with"])
q("select public.care_read(%s)", (tid,)); check("and then read", one("select public.care_inbox()")[0]["unread"] == 0)
as_user("stranger"); check("a stranger sees no chats", one("select count(*) from public.care_messages") == 0 and one("select public.care_inbox()") == [])
check("and cannot write in one", fails("insert into public.care_messages(thread_id, body) values (%s, 'hi')", (tid,)))
as_user("pa")
sent = 1
try:
    for _ in range(60):
        conn.execute("insert into public.care_messages(thread_id, body) values (%s, 'spam')", (tid,)); sent += 1
except psycopg.Error as e:
    pass
check("flooding a chat stops at 40 in five minutes", sent == 40)
check("nobody can change or delete a message", fails("update public.care_messages set body = 'x'") and fails("delete from public.care_messages"))
q("select public.remove_member(%s, %s)", (fam["pa"], users["th"]))
as_user("th"); check("a therapist who is removed loses the chat", one("select public.care_inbox()") == [] and one("select count(*) from public.care_messages") == 0)

# --------------------------------------------------------------- therapists who offer help online
listing = {"name": "Mei Ling", "title": "Speech and language therapist", "services": ["speech"], "languages": ["en", "zh"], "reg_body": "Allied Health Professions Council", "reg_no": "MAHPC-1"}
as_user("t2"); check("a new therapist waits to be checked", one("select public.therapist_save(%s)", (json.dumps(listing),)) == "waiting")
check("and knows it when logging in", one("select public.my_context()")["therapist"] == "waiting")
check("nobody can check themselves", fails("select public.therapist_check(%s, true)", (users["t2"],)) and fails("update public.therapists set status = 'checked'"))
as_user("pb"); check("families do not see someone who was not checked", one("select public.therapists_find()") == [])
check("and cannot ask them", fails("select public.therapist_ask(%s, %s, 'hi')", (fam["pb"], users["t2"])))
check("or see who is waiting", fails("select public.therapists_waiting()") and one("select count(*) from public.therapists") == 0)
owner(); conn.execute("update public.profiles set is_admin = true where id = %s", (users["head"],))
as_user("head"); check("our team sees the registration", one("select public.therapists_waiting()")[0]["reg_no"] == "MAHPC-1")
q("select public.therapist_check(%s, true)", (users["t2"],))
as_user("pb"); found = one("select public.therapists_find()")
check("after the check families can find them", [t["name"] for t in found] == ["Mei Ling"] and "email" not in found[0])
check("a parent cannot ask for another family", fails("select public.therapist_ask(%s, %s, 'x')", (fam["pa"], users["t2"])))
q("select public.therapist_ask(%s, %s, 'My son is three and does not speak yet')", (fam["pb"], users["t2"]))
as_user("t2"); req = one("select public.care_requests_open()")
check("the therapist sees the request but no child yet", len(req) == 1 and one("select count(*) from public.children") == 0)
as_user("t1"); check("someone else cannot answer it", fails("select public.care_request_answer(%s, true)", (req[0]["id"],)))
as_user("t2"); tid2 = one("select public.care_request_answer(%s, true)", (req[0]["id"],))
check("saying yes opens the chat and the Care Circle", tid2 and one("select public.care_inbox()")[0]["id"] == str(tid2) and one("select count(*) from public.children") == 1)
check("a request is answered once", fails("select public.care_request_answer(%s, false)", (req[0]["id"],)))
check("changing the registration means a new check", one("select public.therapist_save(%s)", (json.dumps({**listing, "reg_no": "OTHER"}),)) == "waiting")
as_user("pc"); check("and hides the listing again", one("select public.therapists_find()") == [])
as_user("head"); check("school staff see their school when they log in", [(x["role"], x["approved"]) for x in one("select public.my_context()")["schools"]] == [("staff", True)])

# --------------------------------------------------------------- community, plan, tidying up
as_user("pa")
post = "insert into public.community_posts(board, author_name, sticker, body, rating) values (%s, %s, %s, %s, 5)"
for text in ("call me 012 345 6789", "I live at Jalan 5", "My school is SK Sunway", "write to me@example.com", "see www.example.com"):
    check(f"nothing that leads to a child: {text}", fails(post, ("kids", "M. with Pip", "star", text), like="do not share"))
for text in ("You are stupid", "shut up", "5ex", "i h@te you", "sh1t"):
    check(f"no unkind words: {text}", fails(post, ("kids", "M. with Pip", "star", text), like="kind words"))
check("a sad child is sent to a grown-up", fails(post, ("kids", "M. with Pip", "star", "I want to die"), like="grown-up you trust"))
check("no long texts from children", fails(post, ("kids", "M. with Pip", "star", "a " * 120), like="shorter"))
conn.execute(post, ("kids", "Aisha Lim, Taman Jaya", "hello", "I counted to 20 and made a badge!"))
row = q("select author_name, sticker, body, rating from public.community_posts where board = 'kids'")[0]
check(f"a child is only an initial and a buddy {row}", row == ("A friend with Pip", "spark", "I counted to 20 and made a badge!", 5))
conn.execute("delete from public.community_posts where board = 'kids'")
conn.execute(post, ("kids", "M. with Fox", "book", "I love story time!"))
check("a kind post stays as it is", q("select author_name, sticker, body from public.community_posts where board = 'kids'")[0] == ("M. with Fox", "book", "I love story time!"))
check("nobody can post as another person", fails("insert into public.community_posts(board, author_id, author_name, sticker, body) values ('kids', %s, 'x', 'star', 'x')", (users["pb"],)))
check("parents cannot post phone numbers", fails("insert into public.community_posts(board, author_name, body, rating) values ('parents', 'Mia', 'write to me 012-345 6789', 5)", like="phone"))
conn.execute("insert into public.community_posts(board, author_name, body, rating) values ('parents', 'Mia Tan', 'She uses it on my phone and asks for the calm corner by herself.', 5)")
check("a parent is a first name", one("select author_name from public.community_posts where board = 'parents'") == "Mia")
as_user(None)
check("visitors can read the boards", one("select count(body) from public.community_posts") == 2)
check("but not which account wrote a post", fails("select author_id from public.community_posts") and fails("select reports from public.community_posts"))
check("visitors cannot post", fails("insert into public.community_posts(board, author_name, sticker, body) values ('kids', 'x', 'star', 'x')"))
as_user("pb"); pid = one("select id from public.community_posts where board = 'parents'")
conn.execute("delete from public.community_posts where id = %s", (pid,))
check("nobody can delete the post of another person", one("select count(id) from public.community_posts where board = 'parents'") == 1)
check("nor change it", fails("update public.community_posts set body = 'x' where id = %s", (pid,)))
conn.execute("select public.community_report(%s)", (pid,)); conn.execute("select public.community_report(%s)", (pid,))
check("one person alone cannot hide a post", one("select count(id) from public.community_posts where board = 'parents'") == 1)
as_user("pc"); conn.execute("select public.community_report(%s)", (pid,))
check("two people can", one("select count(id) from public.community_posts where board = 'parents'") == 0)
check("only the team can look at reported posts", fails("select public.team_desk()", like="our team") and fails("select public.post_check(%s, false)", (pid,), like="our team") and fails("select public.feedback_done(1)", like="our team"))
owner(); conn.execute("insert into public.feedback(kind, name, email, message) values ('problem', 'Mia', 'mia@example.com', 'The map is empty')")
as_user("head"); desk = one("select public.team_desk()")
check("the team sees the hidden post and the message", desk["posts"][0]["id"] == str(pid) and desk["posts"][0]["hidden"] and desk["feedback"][0]["message"] == "The map is empty")
check("and what the limits stopped", any(x["kind"] == "rate_limit" for x in desk["stopped"]))
check("but not who wrote the post", "author_id" not in desk["posts"][0])
conn.execute("select public.post_check(%s, true)", (pid,)); conn.execute("select public.feedback_done(%s)", (desk["feedback"][0]["id"],))
desk = one("select public.team_desk()")
check("a post that is fine comes back", desk["posts"] == [] and one("select count(id) from public.community_posts where board = 'parents'") == 1)
check("a finished message leaves the desk", desk["feedback"] == [])
as_user("pc"); conn.execute("select public.community_report(%s)", (pid,))
as_user("head"); check("it can be reported again", one("select public.team_desk()")["posts"][0]["reports"] == 1)
conn.execute("select public.post_check(%s, false)", (pid,))
check("a bad post goes for good", one("select count(id) from public.community_posts where board = 'parents'") == 0)
owner(); conn.execute("delete from public.feedback"); as_user("pc")
check("a new family starts on the free plan, as before", q("select plan, plan_status from public.families where id = %s", (fam["pc"],))[0] == ("free", "none"))
owner()
conn.execute("insert into public.email_log(kind, to_email, status, created_at) values ('test', 'a@example.com', 'sent', now() - interval '91 days'), ('test', 'b@example.com', 'sent', now() - interval '89 days')")
conn.execute("insert into public.feedback(kind, message, created_at) values ('idea', 'old', now() - interval '3 years'), ('idea', 'new', now())")
conn.execute("insert into public.hurt_alerts(family_id, child_id, kind, detail, created_at) values (%s, 'kidA1', 'pain', 'head', now() - interval '91 days'), (%s, 'kidA1', 'pain', 'tummy', now() - interval '89 days')", (fam["pa"], fam["pa"]))
conn.execute("select public.tidy_limits()")
check("alerts that a child is hurt are cleared after 90 days", q("select detail from public.hurt_alerts") == [("tummy",)])
conn.execute("delete from public.hurt_alerts")
check("old emails and letters are cleared as the privacy policy says", q("select to_email from public.email_log where kind = 'test'") == [("b@example.com",)] and one("select count(*) from public.feedback") == 1)

# --------------------------------------------------------------- closed doors
for t in ["rate_hits", "security_events", "friend_codes", "friendships", "play_rooms", "play_room_members", "competitions"]:
    as_user("pa"); check(f"{t} cannot be read directly", fails(f"select * from public.{t}"))
for f in ["public.log_security('x')", "public.rate_ok('x', 1, 60)", "public.new_code(8)", "public.child_card('kidB1')", "public.tidy_limits()", "public.get_app_settings()"]:
    as_user("pa"); check(f"{f} is for the server only", fails(f"select {f}"))
as_user(None)
for f in ["friends_list('kidA1')", "care_inbox()", "challenge_mine()", "my_context()", "class_progress(gen_random_uuid())"]:
    check(f"visitors cannot call {f}", fails(f"select public.{f}"))
owner()
check("limits are written to the security log", one("select count(*) from public.security_events where kind = 'rate_limit'") >= 2)
missing = q("""select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity""")
check(f"every table has row level security {missing}", not missing)
loose = q("""select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prosecdef
             and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) x where x like 'search_path=%')""")
check(f"every privileged function has a fixed search path {loose}", not loose)
anon_fn = {r[0] for r in q("""select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')""")}
check(f"visitors can call only the open functions {anon_fn}", anon_fn == {"challenge_now", "challenge_board", "treasure_status", "launch_signup"})
left = [tuple(r) for r in q("""select t.relname, r.role, k.cmd from pg_class t join pg_namespace n on n.oid = t.relnamespace
  cross join unnest(array['anon', 'authenticated']) r(role) cross join unnest(array['TRUNCATE', 'REFERENCES', 'TRIGGER']) k(cmd)
  where n.nspname = 'public' and t.relkind = 'r' and has_table_privilege(r.role, t.oid, k.cmd)""")]
check(f"nobody in a browser may empty a table {left[:3]}", not left)
unruled = [tuple(r) for r in q("""select t.relname, r.role, k.cmd from pg_class t join pg_namespace n on n.oid = t.relnamespace
  cross join unnest(array['anon', 'authenticated']) r(role) cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE']) k(cmd)
  where n.nspname = 'public' and t.relkind = 'r' and has_table_privilege(r.role, t.oid, k.cmd) and not exists (
    select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.relname and p.cmd in (k.cmd, 'ALL') and p.roles && array[r.role::name, 'public'::name])""")]
check(f"every right on a table has a rule that limits it {unruled[:3]}", not unruled)
print(f"{ok} passed, {fail} failed")
sys.exit(1 if fail else 0)
