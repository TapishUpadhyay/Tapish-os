# ⚡ TAPISH OS

A personal life operating system. Notion is the brain — this app only reads
and writes. No data is duplicated anywhere else.

Built from the plan in `richtext_converted_to_markdown.md`: Next.js 15 +
TypeScript + Tailwind, reading/writing a 7-database Notion workspace, deployed
free on Vercel.

```
Notion (source of truth)
        │
        ▼
  Tapish OS (Next.js, this repo)
        │
        ▼
   Your phone / desktop
```

## What's in this repo (Phase 1 / MVP)

This ships the foundation from the plan: **Dashboard** (Current Mission, Next
Mission, daily progress, today's tasks, health strip, quick capture). It does
**not** yet include Telegram notifications, XP/gamification write-back, PWA,
or the n8n automation layer — those are Phase 2–4, scoped below, and are
straightforward to add on top of this foundation once Phase 1 is live and
you're using it daily.

```
tapish-os/
├── app/
│   ├── page.tsx              → dashboard page
│   ├── layout.tsx            → fonts, metadata
│   ├── globals.css           → design tokens (see "Design" below)
│   └── api/
│       ├── schedule/         → GET  today's schedule + current/next mission
│       ├── tasks/            → GET  today's open tasks
│       ├── tasks/[id]/complete/ → POST mark a task Done in Notion
│       ├── health/           → GET  today's health entry
│       ├── fitness/          → GET  recent lifts + next Push/Pull/Legs day
│       └── inbox/            → POST quick-capture into the Inbox database
├── components/                → Dashboard + one component per card
├── lib/
│   ├── notion.ts              → the ONLY file that talks to the Notion API
│   ├── xp.ts                  → level/XP math (Phase 2)
│   └── utils.ts                → formatting helpers
├── types/index.ts              → shared types, mirrors the Notion schema below
└── .env.example
```

## 1. Notion workspace — already set up ✅

The full schema below has already been created in your workspace, under a
new page called **⚡ TAPISH OS — App** (kept separate from your existing
minimal TAPISH OS page so nothing there was touched):

<https://app.notion.com/p/3a8a52cdfc7681ec8d1ac236043ddf11>

7 databases live inside it: 📅 Weekly Schedule, ⭐ Master Tasks, 🏋 Fitness
Tracker, ❤️ Health Tracker, 🏆 Character, 📥 Inbox, 📖 Knowledge — matching
the schema below exactly, data source IDs already filled into `.env.local`.

One thing to know: **Master Tasks → Status** uses Notion's default option
casing — `Not started`, `In progress`, `Done` (lowercase) — not the
Title Case you might expect. The code already matches this.

### 📅 Weekly Schedule
| Property | Type | Notes |
|---|---|---|
| Activity | Title | |
| Day | Select | Monday … Sunday |
| Start Time | Date | include time |
| End Time | Date | include time |
| Category | Select | Fitness, College, Work, Creative, Study, Task C, Personal |
| Notes | Text | |

### ⭐ Master Tasks
| Property | Type | Notes |
|---|---|---|
| Task | Title | |
| Type | Select | Study, FL Studio, Task C, Research, Personal |
| Project | Text | |
| Status | Status | Not Started / In Progress / Done |
| Priority | Select | Low, Medium, High |
| Deadline | Date | |
| Notes | Text | |

### 🏋 Fitness Tracker
| Property | Type |
|---|---|
| Exercise | Title |
| Workout | Select — Push, Pull, Legs |
| Sets | Number |
| Reps | Number |
| Weight | Number |
| Date | Date |
| Notes | Text |

### ❤️ Health Tracker
| Property | Type |
|---|---|
| Date | Date |
| Sleep | Number (hours) |
| Water | Number (liters) |
| Protein | Number (grams) |
| Steps | Number |
| Weight | Number (kg) |
| Notes | Text |

### 🏆 Character (Phase 2 — schema only for now)
Level, XP, and per-skill (Athlete / Scholar / Creator / Builder / Discipline)
progress. The app computes this from Fitness + Master Tasks rather than
storing it separately — see `lib/xp.ts`. Create the database now so the id is
ready when Phase 2 lands.

### 📥 Inbox
| Property | Type |
|---|---|
| Name | Title | the quick-capture text lands here |

### 📖 Knowledge
Freeform — Programming / AI / College / FL Studio / Fitness / Career /
Resources. Not wired into the app yet; browse it directly in Notion for now.

## 2. Create the Notion integration & connect it

1. Go to <https://www.notion.so/my-integrations> → **New integration**.
2. Name it `Tapish OS`, pick your workspace, save. Copy the **Internal
   Integration Token** — paste it into `.env.local` as `NOTION_TOKEN`.
3. Open **⚡ TAPISH OS — App** in Notion → `•••` menu → **Connections** →
   add the `Tapish OS` integration. This shares all 7 databases inside it
   with the app in one step.

## 3. Data source IDs — already filled in ✅

`.env.local` in this project already has every `NOTION_DB_*` value set,
pulled directly from the databases created in step 1. You only need to add
`NOTION_TOKEN` from step 2 above.

(For reference, or if you ever add more databases: Notion's September 2025
API update means databases now sit on top of "data sources", and reads/writes
target the data source id, not the id in the database's URL. Ask the
integration directly if you need to look one up:

```bash
curl -s -X GET "https://api.notion.com/v1/databases/<DATABASE_ID_FROM_URL>" \
  -H "Authorization: Bearer <NOTION_TOKEN>" \
  -H "Notion-Version: 2025-09-03" | grep -A2 data_sources
```
)

## 4. Configure and run locally

```bash
# .env.local already has the NOTION_DB_* ids — just add NOTION_TOKEN
npm install
npm run dev
```

Open <http://localhost:3000>. The dashboard polls every 30 seconds so it
stays in sync with Notion without a manual refresh; hitting "complete" on a
task writes straight back to the Master Tasks database.

## 5. Deploy (free, on Vercel)

```bash
npx vercel
```

Or connect this GitHub repo at <https://vercel.com/new> and add the same
environment variables from `.env.local` in the Vercel project settings.

## 6. Push this to GitHub

```bash
cd tapish-os
git init
git add .
git commit -m "TAPISH OS — Phase 1 MVP"
git branch -M main
git remote add origin https://github.com/TapishUpadhyay/tapish-os.git
git push -u origin main
```

(Create the empty `tapish-os` repo on GitHub first, or swap the remote for
whatever name you want.)

## Google Fit sync (optional)

Steps and sleep can sync into Health Tracker automatically. No connector for
this exists in Claude's tool directory, so this is self-serve — here's the
full path, code's already written:

**1. Google Cloud setup**
1. https://console.cloud.google.com → new project (e.g. "Tapish OS")
2. **APIs & Services → Library** → enable **Fitness API**
3. **APIs & Services → OAuth consent screen** → External → add scopes
   `fitness.activity.read`, `fitness.sleep.read`, `fitness.body.read` → add
   yourself as a test user
4. **APIs & Services → Credentials** → Create Credentials → OAuth client ID
   → type **Desktop app** → copy the Client ID + Client Secret

**2. Get a refresh token (one-time, run locally — never on a server)**

Option A: set the values in `.env.local` first, then run the helper script:
```bash
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
node scripts/get-google-refresh-token.js
```

Option B: on Windows PowerShell, set the vars in the current shell and run:
```powershell
$env:GOOGLE_CLIENT_ID = "your_client_id"
$env:GOOGLE_CLIENT_SECRET = "your_client_secret"
node scripts/get-google-refresh-token.js
```

The script opens a URL, you sign in, and it prints:
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REFRESH_TOKEN`.
Copy all three values into `.env.local`. The refresh token does not expire
until you revoke it in your Google Account's connected-apps settings.

**3. Test it**
```bash
npm run dev
curl http://localhost:3000/api/sync/google-fit
```
Should return `{"ok":true,"steps":...,"sleepHours":...}` and you'll see
today's row appear/update in Health Tracker.

**4. Automate it**
`vercel.json` already schedules this to run daily at 7 AM once deployed —
Vercel sends `CRON_SECRET` as a Bearer token automatically if that env var
is set, so add a random string as `CRON_SECRET` in your Vercel project
settings (any local testing without it just skips the auth check).

**Note:** Google Fit doesn't track water or protein — those stay manual
entries in Health Tracker. `upsertTodayHealth` only overwrites the fields
you pass it, so the sync won't wipe anything you've logged by hand.



## Design

Flight-deck / mission-control HUD, matched to the "mission" language used
throughout the plan (Current Mission, Next Mission). Deep graphite-navy base,
phosphor-amber for the active/live state, cold cyan for secondary data.
JetBrains Mono carries headers and data (matches your VS Code Dark+ habit
from tapish.online's Engineer mode), Inter carries longer body text. The
signature element is the corner-bracket "HUD lock" frame on the Current
Mission card — see `.hud-brackets` in `app/globals.css` if you want to reuse
it elsewhere.

## Roadmap (from the original plan)

**Phase 2 — done ✅** XP + levels now write back to the Character database
live: completing a Master Task awards XP (via `lib/notion.ts` `awardTaskXp`)
to the running total and to the matching skill bar (Study/Research →
Scholar, FL Studio → Creator, Task C → Builder, Personal → Discipline).
Athlete is computed live from how many rows exist in the Fitness Tracker, so
logging a workout in Notion moves that bar without a separate "log workout"
button. The dashboard's Character card shows level, progress to next level,
and all 5 skill bars. The Fitness card shows the next day in the Push → Pull
→ Legs rotation, derived from your most recent logged workout.

Not yet built from Phase 2: streaks, health charts, countdown timers.

**Phase 3** — Telegram bot notifications at each schedule block, browser
push notifications, calendar sync, weekly stats/heatmaps. Since Notion has no
native automation, this needs something polling for changes — n8n
(self-hosted or free tier) is the most powerful free option; Pipedream is the
simpler one if n8n feels like overkill.

**Phase 4** — PWA (installable, offline mode, home-screen widgets), voice
commands, an AI assistant panel (OpenRouter has free models) that can read
"what's next" and reschedule blocks in Notion on request.

## Notes on scope

The original chat plan sized this at 50–80 components / 20+ pages —
startup-scale. This repo is the real, working Phase 1 slice: it builds
clean (`npm run build` passes, `tsc --noEmit` is clean, ESLint is clean), and
every screen it has is wired to live Notion data, nothing mocked. Phases 2–4
build on the same `lib/notion.ts` pattern — one function per read/write,
typed, in one place — so extending it should stay straightforward.
