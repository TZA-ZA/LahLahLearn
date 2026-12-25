"""What happens to families who are already there when the database file of December 2026 runs.
python3 test_upgrade.py ["host=/tmp port=54329 user=postgres"]  Builds the database as it is live, fills it, then updates it."""
import json, sys
from pathlib import Path
import psycopg

DSN = sys.argv[1] if len(sys.argv) > 1 else "host=/tmp port=54329 user=postgres"
DB, ROOT, NEW = "lll_upgrade", Path(__file__).resolve().parent.parent, "20261225"
with psycopg.connect(DSN + " dbname=postgres", autocommit=True) as c:
    c.execute(f"drop database if exists {DB} with (force)")
    c.execute(f"create database {DB}")
db = psycopg.connect(DSN + f" dbname={DB}", autocommit=True)
db.execute((ROOT / "tests/supabase_shim.sql").read_text())
files = sorted((ROOT / "migrations").glob("*.sql"))
for f in files:
    if not f.name.startswith(NEW):
        db.execute(f.read_text())

ok = fail = 0


def check(name, yes):
    global ok, fail
    ok, fail = (ok + 1, fail) if yes else (ok, fail + 1)
    if not yes:
        print("FAIL", name)


one = lambda sql, *a: db.execute(sql, a).fetchone()[0]

# a family of November: two children, one with the long questionnaire, one who started before it
user = one("insert into auth.users(email) values ('amina@example.com') returning id")
db.execute("select set_config('request.jwt.claims', %s, false)", (json.dumps({"sub": str(user), "email": "amina@example.com"}),))
family = one("select public.ensure_family('Family Lim', 'Amina')")
long = {
    "name": "Aisha Lim", "firstName": "Aisha", "vx": 1, "read": "letters", "gender": "girl", "tone": "gentle", "time": "any",
    "diffs": ["autism", "adhd"], "sens": ["light"], "interests": ["sea"], "prefs": {"voice": False, "big": True},
    "traits": {"react": ["meltdown"], "energy": ["restless"], "social": ["alone"], "routine": ["sleep"], "sens": ["light", "sound"], "comm": "cards"},
}  # fmt: skip
db.execute("insert into public.children(id, family_id, display_name, profile) values ('kaisha', %s, 'Aisha Lim', %s)", (family, json.dumps(long)))
db.execute("insert into public.children(id, family_id, display_name, profile) values ('kben', %s, 'Ben Lim', %s)", (family, json.dumps({"name": "Ben Lim", "read": "pre", "comm": "words", "prefs": {}})))
db.execute("insert into public.progress(child_id, family_id, data) values ('kaisha', %s, %s)", (family, json.dumps({"pts": 41, "lessons": 9, "mins": {"2026-11-20": 600}})))
db.execute("insert into public.community_posts(board, author_id, author_name, sticker, body) values ('kids', %s, 'Aisha', 'star', 'my number is in my bag')", (user,))
db.execute("insert into public.community_posts(board, author_id, author_name, body, rating) values ('parents', %s, 'Amina', 'She asks for the calm corner by herself.', 5)", (user,))
# two more families: one whose free week ran out, one that chose the Free plan
week = {}
for mail, name in (("over@example.com", "Family Over"), ("chose@example.com", "Family Chose")):
    u = one("insert into auth.users(email) values (%s) returning id", mail)
    db.execute("select set_config('request.jwt.claims', %s, false)", (json.dumps({"sub": str(u), "email": mail}),))
    week[name] = one("select public.ensure_family(%s, 'Parent')", name)
    db.execute("select public.start_trial(%s)", (week[name],))
db.execute("select public.demo_set_plan(%s, 'free')", (week["Family Chose"],))
db.execute("update public.families set trial_ends_at = now() - interval '3 days' where id = %s", (week["Family Over"],))
had = {t: one(f"select count(*) from public.{t}") for t in ("children", "progress", "families", "family_members", "community_posts")}

for f in files:
    if f.name.startswith(NEW):
        db.execute(f.read_text())

now = {t: one(f"select count(*) from public.{t}") for t in had}
check(f"nothing is lost {had} {now}", had == now)
p = one("select profile from public.children where id = 'kaisha'")
check(f"what helps is kept {p.get('ways')}", p["ways"] == ["short", "plain", "calm", "quiet", "soft"] and p["comm"] == "cards")
check("what was concluded about the child is gone", not any(w in json.dumps(p) for w in ("autism", "adhd", "meltdown", "gender", "traits", "social")))
check("the rest of the profile stays", p["interests"] == ["sea"] and p["prefs"]["big"] is True and p["name"] == "Aisha Lim")
ben = one("select profile from public.children where id = 'kben'")
check("a short profile stays as it is", ben == {"name": "Ben Lim", "read": "pre", "comm": "words", "prefs": {}})
check("the progress stays", one("select data->>'pts' from public.progress where child_id = 'kaisha'") == "41")
plan = lambda name: one("select public.effective_plan(f) from public.families f where id = %s", week[name])
check("nobody is locked out because the free week ran out", plan("Family Over") == "family")
check("who chose Free keeps Free", plan("Family Chose") == "free")
check("typed posts of children become pictures", one("select body from public.community_posts where board = 'kids'") == "I finished a lesson!")
check("posts of parents stay", one("select body from public.community_posts where board = 'parents'").startswith("She asks"))
db.execute("select set_config('request.jwt.claims', %s, false)", (json.dumps({"sub": str(user), "email": "amina@example.com", "role": "authenticated"}),))
db.execute("set role authenticated")
ctx = one("select public.my_context()")
check("the family logs in and finds both children", len(ctx["memberships"][0]["children"]) == 2)
db.execute("reset role")
print(f"{ok} passed, {fail} failed")
sys.exit(1 if fail else 0)
