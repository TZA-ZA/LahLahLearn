# LahLahLearn

A learning app for children aged 3 to 8 who learn in their own way, and for the grown-ups around them. It runs in the browser on a phone, tablet or laptop, in English, Bahasa Melayu and Chinese. Hand signs come in English, Malay, Chinese and Tamil.

Live site: https://lahlahlearn.com

## What is in it

Children have 38 short lessons in three classes (Seed, Sprout and Bloom), 17 stories, calm games, a 3D World, a 3D Journey across twelve islands, films for hand signs and move breaks, a calm corner and Pip, a helper that answers questions. They can dress up Pip, join the world challenge and play with friends they know.

Families, teachers and therapists have the Care Circle: progress, a weekly report, check-ups, guides on supporting a child, a list of real therapy centres in Malaysia, chat with therapists our team has checked, and pages for schools with classes, attendance and tasks.

When a child tells Pip, or shows with a picture, that something or somebody hurts them, the parents get an alert in the app and by email. When it is a grown-up at home no alert goes out by itself; Pip shows the child who else can help. The rules are in `src/features/hurt`.

The calm helpers and Safety watch use the camera on the device itself. No picture leaves it.

## Run it

You need Node 22 or newer.

```bash
npm ci
npm run dev      # http://localhost:5173
npm run check    # types, code style, tests and the build, the same as on GitHub
npm run preview  # shows the finished build
```

Without a backend everything stays on the device, which is enough to try nearly all of it. Accounts, friends, schools and chat need the server described in [BACKEND.md](BACKEND.md).

## How the code is laid out

| Folder | What it holds |
| --- | --- |
| `src/app` | The pages, accounts, saving, languages and sound |
| `src/features` | The newer parts, one folder each, in React and strict TypeScript |
| `src/journey` | The 3D Journey, a page of its own built on three.js |
| `src/sw` | The service worker for offline use |
| `src/admin` | The team page |
| `supabase` | Database, server functions and their tests |
| `tests` | Tests for the app, run by Vitest. `tests/real` has body points of recorded falls for Safety watch |
| `tools` | What the build uses: plain pages, security headers, offline list, recorded voice |
| `public` | Pictures, films, sounds and camera models |

## Languages

The words of `src/app` are in `src/app/i18n`. The newer parts keep theirs in files called `strings.ts` or `words.ts`. A test fails when a sentence has no Malay or Chinese.

## Team

Thant Zaw Aung, Fatima Abdullah and Chelsea Choo Minshe, students at Sunway University.

## Made with

React, three.js, Leaflet, supabase-js and MediaPipe. Fonts: Lexend, Fredoka and Patrick Hand (SIL Open Font License). Maps: OpenStreetMap. Pip's voice is made by a computer with Supertonic 3 (model: BigScience Open RAIL-M, see [public/voice-live](public/voice-live/NOTICE.txt)) and ONNX Runtime (MIT); the boy's recordings were made with Kokoro (Apache 2.0). Please report security problems as described in [SECURITY.md](SECURITY.md).
