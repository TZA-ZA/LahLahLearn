# Backend

The server side is a Supabase project in Singapore: a Postgres database, sign-in, live updates and twelve small functions. The address and the public key are in `public/assets/config.js`. That key is meant to be public. What anybody may read or change is decided by the rules in the database.

## Putting a new version online

The order matters, because the new site calls functions that the old server does not have.

1. Database: `supabase db push`. The files in `supabase/migrations` carry the same version numbers as the live database, so only new files run.
2. Functions: `supabase functions deploy --use-api`.
3. Site: push to `main`. Netlify builds with `npm run build` and serves `dist`. GitHub Pages does the same through `.github/workflows/site.yml` once Settings > Pages > Source is "GitHub Actions".

Steps 1 and 2 can also be started by hand under Actions > Backend > Run workflow.

## Settings on the server

Functions read a setting from the function secrets first and from Supabase Vault (`app.<NAME>`) second.

| Name | What it is for |
| --- | --- |
| `ANTHROPIC_API_KEY` | Pip's answers. Without it Pip uses his own books. |
| `PIP_MODEL`, `AI_DAILY_LIMIT` | Which model Pip uses and how many answers a family gets a day |
| `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Sending mail through Gmail. `SMTP_PASS` is a Gmail app password. |
| `RESEND_API_KEY` | Sending mail through Resend. It is used first when it is set. |
| `ADMIN_EMAILS` | Who can open the team page, separated by commas |
| `ALLOWED_ORIGINS`, `SITE_URL` | Which sites may call the functions, and the address in emails |
| `CRON_SECRET` | Lets the daily timer start the weekly reports |

Keys belong only there. Never put one into this repository.

## Settings in the Supabase dashboard

- Authentication > URL Configuration: site address `https://lahlahlearn.com`, and as redirect addresses `https://lahlahlearn.com/**`, `https://lahlahlearn.netlify.app/**` and `https://tza-za.github.io/LahLahLearn/**`.
- Authentication > Emails: "Confirm signup" and "Magic link" must contain `{{ .Token }}`, because the app asks for the code. A forgotten password uses "Magic link" too.
- Authentication > SMTP: connect a mail service. The built-in one sends only a few mails an hour.
- Authentication > Attack Protection: switch on leaked password protection (needs the Pro plan).
- Google and Apple: once they are switched on under Sign In / Providers, their buttons appear in the app by themselves.

`scripts/supabase-configure.mjs` sets most of this in one go.

## What the server does by itself

- 01:00 UTC every day: weekly reports for the families who chose that day.
- 19:17 UTC every day: clears what the privacy policy promises to clear (counters after 2 days, the mail log and the alerts that a child is hurt after 90, security events after 180, letters after 2 years).
- Every action that could be abused has a limit: sign-up mails, invitations, friend codes, messages, posts, challenge entries, Pip's answers and the feedback form.

Payments are off. `billing` and `stripe-webhook` only answer that they are switched off.

## Tests

```bash
bash supabase/tests/local/start.sh                 # a fresh local copy: Postgres, PostgREST, functions
python3 supabase/tests/test_rls.py                 # who may read and change what
python3 supabase/tests/test_together.py            # friends, schools, challenge, chat, limits
python3 supabase/tests/test_upgrade.py             # families who are already there keep everything
cd supabase/tests && node functions.test.mjs       # the server functions, with fake mail and a fake AI service
```

They need Postgres, Deno, the PostgREST program and the Python package `psycopg`. Nothing in them touches the live server.
