---
title: Escape Velocity
subtitle: From "I feel mediocre" to SDE-2 interviews at Indian fintech
tagline: 13 weeks. 50 designs. One jump.
owner: Arindam
start_date: 2026-12-31
end_date: 2027-03-31
applications_from: 2027-04-01
weeks: 13
hours_per_week: 15
weekly_points_target: 50
light_days:
  - { date: 2027-01-01, label: "New Year's Day" }
  - { date: 2027-03-22, label: "Holi" }
---

# Escape Velocity

> This file holds everything in the plan doc, structured so a website can be built from it.
> Part 1 is the website build guide (Cloudflare Workers + D1). Parts 2 onward are the content, in the order the site should show it.

---

# Part 1 · Website build guide

This part is written so the site can be built from it without guessing. Read sections 1 to 6 to understand what you're building and why; follow sections 7 to 22 to build it. Every rule under "Bug-proofing" exists because that bug is common in apps like this.

## 1. What you're building

**Escape Velocity** is a private study app for this plan: the steady push it takes to break out of orbit and into the next role. Tagline: "13 weeks. 50 designs. One jump." Three principles decide every trade-off:

1. **Instant.** It opens faster than you can think "I'll do it later". A repeat open shows real content in under 150 ms, even offline.
2. **One next action.** It never shows 200 tasks at once. It shows the next thing to do, a big button to start it, and a timer.
3. **Evidence, not pressure.** It shows what you've done (problems solved, designs owned, constellations lit), never a backlog or a red streak.

Constraints:

- One user (you), behind Cloudflare Access.
- Content (tasks, weeks, designs, guidance) comes from **this Markdown file**, compiled at build time.
- Your progress (ticks, notes, flashcards, timers, settings) lives in **Cloudflare D1**, with a local copy on each device.
- Main screens: **14-inch MacBook Pro M5** and **BenQ RD270Q** (27-inch, 2560×1440). Phone is a fallback.
- Theme settings: **System, Dark, Light, Paper** (an e-paper style mode).

## 2. Information architecture

### Navigation: six destinations

| Destination | Answers the question | Contains |
| --- | --- | --- |
| **Today** (home, `/`) | "What do I do right now?" | Next-up card, today's tasks, timer, evidence strip, equation of the week, constellation |
| **Weeks** (`/weeks`) | "Where am I in the plan?" | 13-week timeline; week detail; tabs for DSA track, Capstone, Interview prep |
| **Study** (`/study`) | "Which tool do I need?" | Learning loop, redraw queue, flashcards, focus timer, mock mode, envelope calculator, formula sheet, notes |
| **Library** (`/library`) | "What should I design next, and what do companies ask?" | 50 designs, machine coding list, papers, what companies ask, gap check, real systems, resources |
| **Progress** (`/progress`) | "Am I actually getting better?" | Scorecard, charts, readiness ring, Sunday review |
| **Growth** (`/growth`) | "Who am I becoming?" | Today's Growth session, the books as paths (the 48 laws by theme), scenarios, habits and anchors, Growth progress |

Secondary, never in the main nav: **Mindset** (`/mindset`, opened from your why note on Today), **Settings** (theme, export), and the **command palette** (`⌘K`), which reaches everything.

Six is deliberate: every extra nav item is a decision you make before studying. Growth is the one addition, because it is a second track with its own progress; folded into Study it would be hidden. Tools and content come to you when a task needs them (next section), so you rarely navigate at all.

### Where every part of this file appears

Every content section in Parts 2 to 6 carries a `<!-- surface: … -->` marker directly under its heading. The parser routes each section to that surface and fails the build if a section has no marker or an unknown one. Sub-sections without a marker inherit their parent's.

| Markdown section | Surface | How it appears |
| --- | --- | --- |
| Front matter | `config` | Dates, points target, light days; never rendered |
| Part 1 (this guide) | not rendered | For building only |
| Why this plan | `mindset.why-plan` | Mindset page; also the first-run screen, shown once |
| Reality check | `library.companies` | Library tab "What companies ask"; company chips on machine-coding rows link to it |
| How you'll learn (intro) | `study.loop-guide` | Learning loop intro panel, collapsible |
| The six steps | `study.loop-steps` | The steps of the loop runner tool |
| Decision card template | `study.decision-card` | The form in loop step 3; the example is the placeholder text |
| The six forces | `study.six-forces` | Checklist in loop step 1 and in mock mode |
| The maths of systems | `study.formulas` | Intro of the formula sheet |
| Your mindset | `mindset.main` | Mindset page |
| Rules for your head | `today.rules` | One rule at a time on Today, after a missed day or a minimum day |
| The routine | `today.routine` | Drives Today's morning and night blocks; shown in Today's "How my day works" popover |
| Routine rules | `today.rules` | Same rotation as above |
| Points | `progress.points-help` | "How points work" popover on Progress |
| At a glance | `weeks.timeline` | Weeks page timeline |
| Weekly tasks | `weeks.tasks` | Data: tasks on Today and in week detail |
| DSA track | `weeks.dsa` | Weeks › DSA track tab; the week's focus line in week detail |
| Capstone | `weeks.capstone` | Weeks › Capstone tab, with the capstone tasks pulled in |
| Mocks, stories and applying | `weeks.interview` | Weeks › Interview prep tab, with STAR story notes |
| Readiness checklist | `progress.readiness` | Readiness ring and checklist |
| Scorecard fields | `progress.scorecard` | Sunday review form |
| Design library | `library.designs` | Library main list |
| Machine coding problems | `library.machine-coding` | Library tab |
| Real systems to read | `library.reading` | Library tab; also offered after finishing the related design |
| Resources and sources | `library.resources` | A Sources page, a "Study" panel on each task, and each design's Library page |
| Papers | `library.papers` | Library tab "Papers", and the Friday paper tasks |
| Equation bank | `library.equations` | The formula sheet (bonus equations, the shelf), and the equation card |
| Gap check | `library.gaps` | Library tab "Gap check": the ten gaps with sketches, coverage tables, the course decision |

### Contextual surfacing: the tool comes to the task

When a task appears on Today or in week detail, its type decides what opens next to it. This is how the content blends: you never go looking for the right tool.

| Task type | Inline action | Pulls in |
| --- | --- | --- |
| `dsa` | **Start 25-min timer**; quick-log mediums and hards | Week's DSA focus; one reported problem as a suggestion |
| `boss` | **Start 40-min timer**, then open-ended | "No hints for the first hour" reminder |
| `concept`, `infra` | **Open note** for the why-question | The why-question (extracted from the task text); saving the note creates a flashcard |
| `design` | **Start learning loop** | Matching library entry (by link → design ID), its derive-it question, six forces |
| `design2` | **Start short loop** (20 min cold, read, 1 card) | Both options as buttons; your pick is saved (autonomy) |
| `lld` | **Start 90-min timer** | Company chip from the machine-coding table |
| `maths` | **Open equation card** | The derivation rendered as maths, a box for your answer, the check value behind a button, and a "derived it" tick |
| `paper` | **Open the paper page** (and a 45-minute timer) | The paper, the number to find (hidden until you try), a decision card and a note. Optional |
| `redraw` | **Open redraw queue** | Which designs are due, with your decision cards as the answer key |
| `capstone` | **Open capstone tab** | Architecture flow, current milestone |
| `mock` | **Start mock mode** | Random design and follow-up prompts |
| `story` | **Open STAR notes** | The six story prompts |
| `review` | **Start Sunday review** | Guided 5-step flow (section 5) |
| `mindset` | **Write your why** | Opens the why note editor |
| `rest` | none | Light-day copy instead of a task |

### First run

Shown once: a one-screen welcome with "Why this plan", a field for your why note (skippable, prompted again on Mon 2 Nov night as task `w01-02`), and the theme picker. Then straight to Today.

## 3. Pages

| Page | MacBook (two columns) | BenQ (three columns) |
| --- | --- | --- |
| Today | Left: next-up card, today's list, timer. Right: evidence strip, equation card, constellation | Rail · next-up and list · right panel with constellation, evidence, equation card and this week's mini-timeline |
| Weeks | Timeline across the top; week detail below | Timeline in the rail; week detail centre; track tab right |
| Study | Tool list left; active tool right | Tool list in rail; tool centre; related notes or cards right |
| Library | Filters left; list right; detail as a sheet | Filters in rail; list centre; detail panel right |
| Progress | Charts top; scorecard and readiness below | Charts centre; readiness ring and evidence right |

On phones (under 900 px), every page is a single column and Today is the only page that must feel great.

## 4. Study tools

Each tool is small, keyboard-driven, and writes through the same sync layer (section 10).

1. **Focus timer.** Presets per task type (DSA 25 min, hard 40, concept 45, LLD 90, loop steps 45/30/15/15/5). Stores the start timestamp, not a ticking counter, so reloads, sleep and background tabs never break it. When done, the tab title changes and an optional soft chime plays. DSA sessions offer "log as medium or hard" with the minutes filled in.
2. **Learning loop runner.** The six steps as a guided flow with timers. Step 1 shows the six forces checklist and the derive-it question; step 2 links the breakdown (only unlocked after step 1's timer, so you can't peek); step 3 is the decision card form; step 4 picks a random "break it" constraint; step 5 is a 5-minute "explain it out loud" timer; finishing marks the design attempted and schedules its redraws.
3. **Redraw queue.** Every attempted design is due again at +7 and +21 days. Shows due and overdue redraws, a link to open a blank Excalidraw in a new tab, and afterwards your decision cards as the answer key for a quick self-check.
4. **Why-question flashcards.** Every concept or infra task's "Why:" question becomes a card automatically; the back is your own note. Leitner boxes with intervals of 1, 3, 7, 14 and 30 days. At most 10 cards a day so it never piles up. Self-grade: again, hard, good.
5. **Notes.** Why-notes (one per concept task), design notes, STAR stories. Plain text with line breaks and auto-links; autosaves locally first. No markdown library on the client.
6. **Mock mode.** Picks a design (unseen, or one you've attempted), runs 45 minutes, and reveals a follow-up constraint at 20 and 35 minutes. Ends with a 1-to-5 self-score on requirements, API, high-level design, deep dives, trade-offs and communication; the total goes to the week's scorecard.
7. **Envelope calculator.** Daily users, actions per day, read-to-write ratio, payload size and retention in; average and peak requests per second, storage per year and bandwidth out, with every working step shown like a derivation.
8. **Formula sheet.** All 13 maths derivations on one page, printable in Paper theme.
9. **Cheat-sheet printer.** Week 12's one-page cheat sheet, compiled from your own why-notes, with an A4 print stylesheet.
10. **Command palette (`⌘K`).** Jump to any week, design or tool; "log medium 22" logs a problem; "timer 25"; "theme paper". Backed by a search index built at compile time, so there's no search library on the client.

## 5. Motivation design: why you'll want to open it

These are honest design choices, not tricks. No notifications, no guilt.

- **Speed is the first motivator.** It opens instantly from the Dock (install it as a web app: Safari's "Add to Dock" or Chrome's "Install"), so starting costs nothing.
- **One next action.** Today's hero card is the next undone task for the current block: mornings (before noon, Kolkata time) lead with DSA, nights (after 6 pm) lead with concepts, designs and infra. One big button starts it with the right timer.
- **Evidence strip.** Since day one: mediums solved without AI, designs owned (redrawn twice), flashcards mastered, constellations lit. This is the data that answers "I'm mediocre".
- **Fresh starts.** Mondays open with "New week, new constellation" and the week's theme. People are more willing to start goals at temporal landmarks like a new week; use that.
- **No backlog, ever.** After two or more missed days, Today shows "Welcome back: a 10-minute restart" (one medium) instead of a list of what you missed.
- **Kind streaks.** A streak counts weeks with at least 3 active days. A minimum day counts as active.
- **Small celebrations that scale.** A quiet tick animation; "Boss defeated" for a boss problem; a glowing constellation when a week's target is met. In Paper or reduced motion, these become a short line of text.
- **Sunday ritual.** A 5-step guided review: log the week, do the redraws, glance at points, write one fix, download a backup. It ends with the next week's theme, so Monday doesn't start cold.
- **Your why, always one click away.** The week 5 checkpoint asks you to reread and, if you want, rewrite it.

## 6. Performance architecture

The goal is "feels native". Five decisions get it there:

1. **Local-first.** Every device keeps a full copy of your state in IndexedDB. The UI always renders from it immediately, then syncs with D1 in the background. Ticks never wait for the network.
2. **App shell from a service worker.** All hashed assets are precached; repeat opens make zero network requests before first paint.
3. **Compile the content at build time.** The parser turns this Markdown into JSON with pre-rendered HTML for every section, maths rendered to MathML (KaTeX with MathML output, so the browser draws formulas with no JS and no maths fonts), and the search index. The client ships no Markdown parser, no KaTeX JS, no search library.
4. **Tiny runtime.** Preact with Signals (React's API, about a tenth of the size) and `preact-iso` for routing and lazy routes. Plain CSS with custom properties; no CSS-in-JS.
5. **Lazy everything except Today.** Study tools, Library, Progress and the constellation load on idle or on hover-intent. The constellation starts after first paint.

### Budgets (the build fails if any is exceeded)

| Metric | Budget |
| --- | --- |
| JavaScript for Today (gzipped) | 35 KB |
| CSS total (gzipped) | 15 KB |
| Web fonts | one subset monospace file, at most 25 KB; everything else uses system fonts |
| Images | none; icons are an inline SVG sprite |
| First visit, Largest Contentful Paint | under 1.0 s on desktop broadband |
| Repeat visit, meaningful content painted | under 150 ms (measured with `performance.mark`) |
| Tick to visual change | under 16 ms; Interaction to Next Paint under 50 ms |
| Layout shift | 0 |

Smaller techniques:

- `content-visibility: auto` on week sections and long lists.
- Same-document View Transitions for page changes (off in Paper and reduced motion).
- Canvas sized with device pixel ratio capped at 2; animation paused when the tab is hidden.
- Hashed assets served with long-lived immutable caching; `index.html` and the service worker never cached by the browser HTTP cache.
- Fonts: the system UI font (SF Pro on macOS) for text, a subset JetBrains Mono for IDs and numbers, and in Paper theme the serif fonts that ship with macOS (Iowan Old Style, falling back to Georgia), so even the "book" look downloads nothing.

## 7. Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Hosting | Cloudflare **Workers with static assets** (one Worker serves app and API) | Cloudflare's recommended path for new full-stack projects in 2026; one deploy, one URL |
| Frontend | **Preact + Signals + `preact-iso`**, Vite, TypeScript | React's API you already know, at a fraction of the size |
| Offline | Service worker via `vite-plugin-pwa` (precache only); IndexedDB via `idb-keyval` | Instant repeat opens; local-first state |
| API routing | Hono on the Worker | Tiny, typed, made for Workers |
| Validation | zod, shared between client and Worker | One schema, both sides |
| Database | Cloudflare **D1** (SQLite) | Free plan is far beyond this app's needs |
| Auth | Cloudflare **Access** in front of the Worker, allowing only your email | No login code to write or get wrong |
| Maths | KaTeX at build time, MathML output | Zero client JS for formulas |
| Charts | Hand-rolled SVG | No chart library; easy to theme |
| Tests | Vitest, `@cloudflare/vitest-pool-workers`, Playwright, axe-core, Lighthouse CI | Unit, Worker and D1, screens, accessibility, performance |

D1 free plan, for reference: 10 databases, 500 MB per database, 5 million rows read and 100,000 rows written per day, 50 queries per Worker invocation, 7 days of Time Travel backups. When a daily limit is hit, queries fail until the next day. This app reads a few hundred rows per sync.

## 8. Project layout

```
escape-velocity/
├─ plan/escape-velocity-plan.md          ← this file (the only content source)
├─ scripts/compile-plan.ts         ← Markdown → src/generated/*.json (fails the build on any error)
├─ shared/schemas.ts               ← zod schemas: ops, state, plan types
├─ src/
│  ├─ generated/                   ← plan-core.json, sections.json, search.json (git-ignored)
│  ├─ lib/dates.ts                 ← all date maths, nowhere else
│  ├─ lib/points.ts                ← points are computed here, never stored
│  ├─ lib/store.ts                 ← signals + IndexedDB snapshot
│  ├─ lib/sync.ts                  ← outbox, op application, background sync
│  ├─ lib/srs.ts                   ← flashcard and redraw scheduling
│  ├─ theme/                       ← tokens.css, head script, switcher
│  ├─ tools/                       ← timer, loop, redraws, flashcards, mock, envelope, formulas, notes, palette
│  └─ pages/                       ← Today, Weeks, Study, Library, Progress, Mindset, Settings
├─ worker/index.ts                 ← Hono app: /api/* only
├─ migrations/0001_init.sql
├─ tests/unit/  tests/worker/  e2e/
└─ wrangler.jsonc
```

## 9. Wrangler config

```jsonc
{
  "name": "escape-velocity",
  "main": "worker/index.ts",
  "compatibility_date": "2026-10-01",
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*"]
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "escape-velocity",
      "database_id": "<paste the id from `wrangler d1 create escape-velocity`>",
      "migrations_dir": "migrations"
    }
  ],
  "vars": { "ENVIRONMENT": "production", "PLAN_TZ": "Asia/Kolkata", "OWNER_EMAIL": "<your email>" }
}
```

If `wrangler` rejects a key, check the current Workers static-assets docs; this is the 2026 shape.

## 10. Sync model (local-first, bug-resistant)

- **Every change is an operation** with a unique `opId` (a UUID), a `type`, a full desired-state `payload`, and the client time `at`.
- The client **applies the op to its local state immediately**, saves the snapshot to IndexedDB, and appends the op to an **outbox** in IndexedDB.
- A sync loop sends the outbox to `POST /api/ops` in order, **at most 20 ops per request** (so a request stays under D1's 50-queries-per-invocation free limit).
- The Worker applies each op inside one `DB.batch`, and records its `opId` in `applied_op`. An `opId` already in that table is skipped, so **retrying a request can never apply an op twice**.
- Ops carry **desired state** ("task w04-07 is done"), never deltas ("toggle", "add one"), so replaying is always safe.
- After the outbox is empty, the client fetches `GET /api/state` and replaces its snapshot. Conflicts between two devices resolve as last-write-wins in the order the server received them, which is fine for one person.
- Sync runs on app open, on `online`, on visibility change, and every 60 seconds while visible.

Op types (a zod discriminated union):

| Type | Payload |
| --- | --- |
| `task.set` | `{ taskId, done }` |
| `week.set` | `{ week, avgMediumMin?, designScore?, redrawMisses?, lldResult?, mockScore?, fixNextWeek? }` |
| `problem.add` | `{ id, loggedOn, difficulty, minutes?, noAi, title? }` |
| `problem.delete` | `{ id }` |
| `design.set` | `{ designId, status, attemptedOn?, drawingUrl? }` |
| `decision.upsert` | `{ id, designId, decision, forcedBy, rejectedAlternative?, whatBreaks?, numbers? }` |
| `decision.delete` | `{ id }` |
| `note.upsert` | `{ id, kind, refId?, body }` |
| `flashcard.review` | `{ cardId, grade, reviewedOn }` |
| `session.add` | `{ id, kind, refId?, startedAt, endedAt, plannedMin }` |
| `setting.set` | `{ key, value }` |

IDs for new rows are UUIDs created on the client, so an offline-created note can be edited again before it ever syncs.

## 11. Database schema (`migrations/0001_init.sql`)

```sql
-- Task ticks. task_id comes from this Markdown file (e.g. 'w04-07', 'r-03').
CREATE TABLE task_progress (
  task_id    TEXT PRIMARY KEY,
  done       INTEGER NOT NULL CHECK (done IN (0, 1)),
  done_at    TEXT,
  updated_at TEXT NOT NULL
);

-- One row per week, filled on Sundays.
CREATE TABLE week_log (
  week            INTEGER PRIMARY KEY CHECK (week BETWEEN 1 AND 13),
  avg_medium_min  REAL    CHECK (avg_medium_min IS NULL OR avg_medium_min > 0),
  design_score    INTEGER CHECK (design_score IS NULL OR design_score BETWEEN 0 AND 10),
  redraw_misses   TEXT,
  lld_result      TEXT,
  mock_score      TEXT,
  fix_next_week   TEXT,
  updated_at      TEXT NOT NULL
);

-- Individual DSA problems, for stats only (counts, average time). Not used for points.
CREATE TABLE problem_log (
  id          TEXT PRIMARY KEY,                -- client UUID
  logged_on   TEXT NOT NULL,                   -- 'YYYY-MM-DD' in Asia/Kolkata
  difficulty  TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  minutes     INTEGER CHECK (minutes IS NULL OR minutes > 0),
  no_ai       INTEGER NOT NULL DEFAULT 1 CHECK (no_ai IN (0, 1)),
  title       TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX idx_problem_log_logged_on ON problem_log (logged_on);

-- Design library status. design_id comes from the ID column of the library tables.
CREATE TABLE design_status (
  design_id    TEXT PRIMARY KEY,
  status       TEXT NOT NULL CHECK (status IN ('not-started', 'attempted', 'redrawn-1', 'redrawn-2')),
  attempted_on TEXT,                           -- 'YYYY-MM-DD'; redraws due at +7 and +21 days
  drawing_url  TEXT,                           -- your Excalidraw link
  updated_at   TEXT NOT NULL
);

CREATE TABLE decision_card (
  id                   TEXT PRIMARY KEY,       -- client UUID
  design_id            TEXT NOT NULL,
  decision             TEXT NOT NULL,
  forced_by            TEXT NOT NULL,
  rejected_alternative TEXT,
  what_breaks          TEXT,
  numbers              TEXT,
  created_at           TEXT NOT NULL,
  updated_at           TEXT NOT NULL
);
CREATE INDEX idx_decision_card_design ON decision_card (design_id);

-- Why-notes, design notes, STAR stories, free notes.
CREATE TABLE note (
  id         TEXT PRIMARY KEY,                 -- client UUID
  kind       TEXT NOT NULL CHECK (kind IN ('why', 'design', 'story', 'free')),
  ref_id     TEXT,                             -- task ID for 'why', design ID for 'design'
  body       TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_note_ref ON note (kind, ref_id);

-- Flashcard state. card_id = the concept task ID its why-question came from.
CREATE TABLE flashcard_state (
  card_id      TEXT PRIMARY KEY,
  box          INTEGER NOT NULL DEFAULT 1 CHECK (box BETWEEN 1 AND 5),
  due_on       TEXT NOT NULL,                  -- 'YYYY-MM-DD'
  reviews      INTEGER NOT NULL DEFAULT 0,
  last_grade   TEXT CHECK (last_grade IS NULL OR last_grade IN ('again', 'hard', 'good')),
  updated_at   TEXT NOT NULL
);

-- Focus timer sessions, for stats.
CREATE TABLE focus_session (
  id          TEXT PRIMARY KEY,                -- client UUID
  kind        TEXT NOT NULL,                   -- task type or tool name
  ref_id      TEXT,
  started_at  TEXT NOT NULL,
  ended_at    TEXT NOT NULL,
  planned_min INTEGER NOT NULL CHECK (planned_min > 0)
);

-- Key-value settings.
CREATE TABLE settings (
  key        TEXT PRIMARY KEY CHECK (key IN ('theme', 'why_note', 'onboarded', 'chime')),
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Idempotency: every applied op, so a retried request never applies twice.
CREATE TABLE applied_op (
  op_id      TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);
```

## 12. API (all under `/api`, JSON only)

| Method and path | Body | Does |
| --- | --- | --- |
| `GET /api/state` | none | Every table in one response (a few hundred rows) |
| `POST /api/ops` | `{ "ops": [ … up to 20 … ] }` | Validates and applies ops in order, skipping already-applied `opId`s; returns `{ applied, skipped }` |
| `GET /api/export` | none | Full JSON backup of every table |

- Unknown task or design IDs in an op are rejected (the Worker bundles `plan-core.json` to check), and the whole request fails with nothing applied.
- Errors always look like `{ "error": { "code": "invalid_op", "message": "…", "opId": "…" } }` with the matching HTTP status.
- Every body is validated with the shared zod schema; unknown fields are rejected (`.strict()`).
- Every query uses `.prepare(...).bind(...)`; never build SQL with string concatenation.

## 13. Points (computed, never stored)

- **Points for a week = the sum of `+N` of every ticked task in that week.** That's the only rule.
- The problem log, flashcards and timer sessions feed stats, not points, so nothing is counted twice.
- Readiness items (`r-xx`) are worth 0 and only drive the readiness ring.
- The weekly target (50) is hidden for any week containing a `light_days` date.

## 14. Dates (the most common source of bugs)

- The plan runs in **Asia/Kolkata** time. "Today" is always a `YYYY-MM-DD` string in that zone, and **the day ends at 04:00, not at midnight**, so a late night can still finish that day's tasks: `new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now − 4 hours)`. A tick, a logged or solved problem, a session or a review made at 01:30 belongs to the day before. The week turns over on Monday at 04:00, so Sunday-night work stays in its week.
- Never do `new Date('2026-10-12')`: that string is parsed as UTC midnight and can shift a day. Convert `YYYY-MM-DD` to a day number with `Date.UTC(y, m - 1, d) / 86_400_000` and do all maths on day numbers.
- `week = floor((today − start_date) / 7) + 1`. Before `start_date`, show a countdown. After `end_date`, show "Plan complete" and the readiness ring.
- Day of week inside the plan comes from `(today − start_date) mod 7` (0 = Mon), not from `Date.getDay()`.
- Morning block = 04:00 to 12:00 Kolkata time; night block = 18:00 to 04:00 (the small hours are still the night); between them, Today shows both. After midnight, Today says it is still the day before and that the day ends at 4 am.
- The Worker stamps `updated_at` itself. Client dates (`loggedOn`, `reviewedOn`) are Kolkata `YYYY-MM-DD` strings and are validated as real dates.
- Recompute "today" when the tab becomes visible and when the day ends (the next 04:00 Kolkata), so a tab left open overnight rolls over.

## 15. Screens

| Screen | Physical | What the browser sees | Design for |
| --- | --- | --- | --- |
| MacBook Pro 14-inch M5 | 3024×1964, 254 ppi, up to 120 Hz | about 1512×982 CSS px at device pixel ratio 2 (default scaling; check System Settings › Displays) | Two columns; thin lines are crisp at 2x |
| BenQ RD270Q | 2560×1440, 27-inch, 109 ppi, 144 Hz, matte IPS | 2560×1440 CSS px at device pixel ratio 1 (at its native resolution) | Three columns; text weight 400 or more, lines at least 1 px, no 0.5 px hairlines (they vanish at 1x) |
| Phone (fallback) | varies | about 390 CSS px wide | Single column; Today must work well |

- **Breakpoints by width, not device:** under 900 px one column; 900 to 1799 px two columns; 1800 px and up three columns.
- **Line length:** body text max 72 characters; content never wider than 1680 px, centred.
- **Type scale with `clamp()`**, base 16 px at 1512 wide, up to 17 px at 2560 wide.
- **Refresh rate:** animation is time-based (delta time or CSS transitions), never frame-counted, so it's identical at 60, 120 and 144 Hz.
- **No hover-only actions;** everything is reachable by keyboard.

## 16. Themes: System, Dark, Light, Paper

The RD270Q has hardware Coding modes (Dark Theme, Light Theme, Paper Color) and an ePaper mode. The site's themes mirror them: pick the site theme that matches the monitor mode you're in.

| Token | Dark (night sky) | Light (day sky) | Paper (e-paper) |
| --- | --- | --- | --- |
| `--bg` | `#0B1020` | `#F7F8FB` | `#ECE3CD` (the desk) |
| `--surface` | `#121933` | `#FFFFFF` | `#F6EFDC` (the sheet: cards, dialogs, inputs; flat, no shadow) |
| `--text` | `#E6E9F2` | `#141826` | `#26221D` (soft ink, about 12 to 14 : 1) |
| `--text-muted` | `#9AA3BA` | `#525A70` | `#4B4338` |
| `--accent` (a warm star) | `#F5B942` | `#8A5A12` | `#26221D` with weight or underline instead of hue |
| `--line` | `#26304F` | `#DDE1EA` | `#26221D` at 1 px |
| Body font | system UI | system UI | Literata (open licence, drawn for long reading on screens), then Iowan Old Style, Georgia |
| Motion | subtle | subtle | **none** |
| Shadows, gradients, blur | sparing | sparing | **none** |
| Constellation | animated stars | ink dots on a pale star chart | static engraved star chart |

These pairs were checked: text contrast is at least 14:1 in Dark and Light, muted text at least 6.4:1, and the accent at least 5.5:1. Paper and Paper night are deliberately softer for long reading (text 11 : 1 or more, muted text 7 : 1 or more, the accent is the ink): off-white and cream grounds, dark text on light, and no pure black or white, which is what reading research on screens agrees on. Paper night is the same sheet in the dark: a warm off-black ground (`#14120E`), an off-white ink (`#E6DECB`) and a muted line.

- **No flash on load:** a tiny inline script in `<head>` reads the theme from `localStorage` and sets `data-theme` on `<html>` before first paint. The synced setting wins afterwards and updates `localStorage`.
- `System` follows `prefers-color-scheme` and listens for changes. Paper is always a manual choice.
- Set the CSS `color-scheme` property per theme so form controls and scrollbars match.
- **Never rely on colour alone.** In the monitor's ePaper mode the panel goes greyscale, so "done", "today" and "light day" also differ by icon, weight or pattern. Chart series differ by dashes or markers.
- Paper turns off all transitions and animations, uses line-height 1.68 (1.76 at night) and a slightly larger body size, keeps every border solid, and is the print stylesheet.
- `prefers-reduced-motion: reduce` disables the constellation animation and View Transitions in every theme.

## 17. Your personal touch

- **The constellation.** Your portfolio's stars run real algorithms; these do too. Each of the 13 weeks is a constellation; every ticked task lights a star. Stars are joined by edges from Kruskal's minimum spanning tree over their positions, recomputed as stars light up (a few hundred points at most, so it's instant). A week's constellation completes (a soft glow, or a bold outline in Paper) when its points reach the target. Canvas 2D, not WebGPU: light, paused when hidden, still in reduced motion.
- **Name and titles.** The site is **Escape Velocity**. Browser tab titles put the page first: "Today · Escape Velocity", "Library · Escape Velocity". The installed Dock app is named "Escape Velocity"; its icon is a single star leaving a curved orbit line, drawn as SVG so it stays crisp at both 1x and 2x. Navigation keeps plain page names (Today, Weeks, Study, Library, Progress); the personality lives in the copy, not the labels.
- **Equation of the week** on Today: the week's derivation rendered as maths, with a "derived it" tick.
- **Mock-test chart** on Progress: points per week styled like a JEE mock-score sheet. Your past weeks only.
- **Your words first:** Today opens with your why note.
- **Copy:** light, a little humorous, never mocking.
  - Minimum day: "One problem. Still counts. Tomorrow's you says thanks."
  - Boss problem: "Boss defeated."
  - Sunday: "Redraw time. Let's see what stuck."
  - Light day: "Festival mode. The stars will wait."
  - Welcome back: "No backlog here. Ten minutes and you're back."
  - Plan complete: "13 constellations. Go collect offers."
- **Keyboard:** `j`/`k` move, `x` ticks, `s` starts the task's tool, `t` jumps to today, `⌘K` palette, `1` to `4` themes, `?` shortcuts.

## 18. Bug-proofing rules

1. **The Markdown is the only content source.** The compiler **fails the build** on: zero tasks; a duplicate task or design ID; a line starting with `- [ ]` and a backtick that doesn't match the task pattern; a week heading out of order; a task whose week prefix doesn't match its heading; an unknown task type; a content section with a missing or unknown surface marker; a `design` task whose link doesn't map to a library ID.
2. **IDs are permanent.** Progress is keyed by task and design IDs, never by text or position. Rewording a task keeps its tick; a removed ID's old rows stay in D1 and the UI ignores them.
3. **Desired state, never toggles or deltas,** in every op (section 10).
4. **Idempotent server.** `applied_op` makes every op apply at most once, however many times it's retried.
5. **Optimistic UI, durable outbox.** The change shows instantly and is saved to IndexedDB before any network call; a failed sync retries with backoff and shows a quiet "saving…" dot, never a blocking error.
6. **Session expiry.** When Cloudflare Access's session expires, API calls come back as a redirect or 401 instead of JSON. Fetch with `redirect: 'manual'`; on anything that isn't JSON, keep the outbox and show "Signed out. Sign in again" with a button that reloads the page through Access.
7. **Service worker updates.** A new version shows "Update ready" with a reload button; it never swaps code under you mid-session. `index.html` and `sw.js` are never served from a long-lived cache.
8. **Timers use timestamps.** A timer is `startedAt + plannedMin`; the display is derived from the current time, so sleep, reloads and background throttling can't drift it.
9. **Points are derived,** never stored.
10. **Validate twice:** zod on the client before queuing and on the Worker before writing.
11. **Prepared statements only,** and `DB.batch` for each `POST /api/ops`.
12. **Auth is enforced in the Worker too.** Cloudflare Access protects the whole Worker (one-click: Workers & Pages › your Worker › Access), allowing only your email. The Worker also rejects any `/api/*` request without an Access identity (via its Access integration, or by verifying the `Cf-Access-Jwt-Assertion` header), so a misconfigured policy can't expose your data. A local bypass exists only when `ENVIRONMENT` is `dev`.
13. **Migrations are append-only.** Never edit an applied migration; add `0002_...sql`. Apply locally first, then remotely.
14. **Backups.** D1 Time Travel keeps 7 days on the free plan; the Sunday review also downloads `GET /api/export`.
15. **Dates follow section 14,** with no exceptions.
16. **Every page has loading, empty and error states,** and an error boundary with a retry button.
17. **No layout shift:** reserve space for charts, the constellation and the timer.
18. **Content is trusted but still escaped.** Pre-rendered HTML comes only from the build; user notes are always rendered as text, never as HTML.

## 19. Tests

| Layer | Tool | Must cover |
| --- | --- | --- |
| Compiler | Vitest | This file compiles to exactly the expected task and design counts; each failure rule in section 18.1 has a fixture that fails; every concept or infra task with "Why:" yields a flashcard; every design task maps to a design ID |
| Dates | Vitest, fake timers | Day before start; start day; Sunday to Monday; the 04:00 Kolkata rollover (22:29 vs 22:30 UTC) and midnight not ending the day; 31 Dec to 1 Jan; last day; after end; light days; morning and night blocks |
| Points and scheduling | Vitest | Week totals; light-week target hidden; readiness worth 0; redraws due at +7 and +21; Leitner boxes and the 10-card daily cap |
| Sync | Vitest | Outbox order; replay after failure; a duplicated op applied once; offline-created item edited before sync |
| Worker + D1 | `@cloudflare/vitest-pool-workers` | `POST /api/ops` happy path for every op type; unknown ID rejects the whole batch; invalid body gives 400; repeated `opId` skipped; more than 20 ops rejected; no Access identity gives 401 outside dev |
| Screens | Playwright | 1512×982 at scale 2, 2560×1440 at scale 1, 390×844 at scale 3; each in Dark, Light and Paper; screenshots against approved baselines |
| ePaper check | Playwright | Every page in Paper under a CSS greyscale filter; done, today and light day still distinguishable |
| Offline and update | Playwright | Open, go offline, tick, reload (still ticked), go online (synced); new build shows "Update ready" |
| Accessibility | axe-core | Zero serious violations in all themes |
| Performance | Lighthouse CI and bundle-size check | Every budget in section 6; the build fails if one is exceeded |

## 20. Build steps

1. Create the project: Vite with the Preact TypeScript template; add Hono, zod, `preact-iso`, `@preact/signals`, `idb-keyval`, `vite-plugin-pwa`, KaTeX (build-time only), Vitest and Playwright.
2. Copy this file to `plan/escape-velocity-plan.md`. Write `scripts/compile-plan.ts` and its tests **first**; nothing else until it compiles this file cleanly.
3. `wrangler d1 create escape-velocity`, paste the ID into `wrangler.jsonc`, add the migration, apply it locally.
4. Build the Worker (`/api/state`, `/api/ops`, `/api/export`) and its tests against local D1.
5. Build `dates`, `points`, `srs`, `store` and `sync` with their tests.
6. Build Today first (you'll open it every day), then Study tools, Weeks, Library, Progress, Mindset.
7. Add themes, the three layouts and the constellation.
8. Add the service worker, then the offline and update tests.
9. Run the whole suite; approve screenshot baselines; check the budgets.
10. Apply the migration remotely and deploy with `wrangler deploy`.
11. Turn on Cloudflare Access for the Worker, allowing only your email; check that a private window is asked to sign in.
12. Install it to the Dock on the MacBook. A custom domain needs that domain's DNS on Cloudflare; otherwise the `workers.dev` URL is fine.

## 21. Definition of done

- [ ] The compiler fails the build on a deliberately broken task line and on a section without a surface marker
- [ ] A repeat open paints real content in under 150 ms, with the network off
- [ ] Ticking on the MacBook shows on the BenQ after the next sync
- [ ] Ticking twice quickly leaves the task ticked; a retried sync applies nothing twice
- [ ] An offline tick survives a reload and syncs when back online
- [ ] An expired Access session shows "Signed out" and loses nothing
- [ ] At 00:00 Kolkata time, Today rolls to the new day without a reload
- [ ] A festival day (Kali Puja / Diwali, Sun 8 Nov) shows as a light day with no points target
- [ ] Every task type opens its inline tool
- [ ] Redraws come due at +7 and +21 days; flashcards never exceed 10 a day
- [ ] All pages pass in Dark, Light and Paper on 1512×982 and 2560×1440
- [ ] Paper has no animation, shadow or gradient anywhere
- [ ] In greyscale, done and not-done tasks are still distinguishable
- [ ] Every budget in section 6 is met

## 22. Content format reference (what the compiler reads)

- **Front matter:** `start_date`, `end_date`, `weekly_points_target`, `light_days`.
- **Surface marker:** `<!-- surface: weeks.dsa -->` on the line right after a heading. Required on every level-1 or level-2 heading in Parts 2 to 6 that has its own content before the next level-1 or level-2 heading; level-3 headings may carry one, otherwise they inherit. Allowed surfaces: `mindset.why-plan`, `mindset.main`, `library.companies`, `library.designs`, `library.machine-coding`, `library.reading`, `library.resources`, `library.papers`, `library.equations`, `library.gaps`, `study.loop-guide`, `study.loop-steps`, `study.decision-card`, `study.six-forces`, `study.formulas`, `today.rules`, `today.routine`, `progress.points-help`, `progress.readiness`, `progress.scorecard`, `weeks.timeline`, `weeks.tasks`, `weeks.dsa`, `weeks.capstone`, `weeks.interview`.
- **Week heading:** `### Week 01 · 28 Dec to 3 Jan · Theme (Diwali Sun)`
- **Task line:** ``- [ ] `w04-07` `design` `+10` Sat · text…``
  - Pattern: ``^- \[( |x)\] `((?:w\d{2})-\d{2}|r-\d{2})` `([a-z0-9]+)` `\+(\d+)` (Mon|Tue|Wed|Thu|Fri|Sat|Sun|Week) · (.+)$``
  - Types: `dsa`, `boss`, `concept`, `infra`, `design`, `design2`, `lld`, `maths`, `capstone`, `redraw`, `read`, `mock`, `story`, `career`, `mindset`, `review`, `rest`, `ai`, `ready`, `paper`
  - The box in this file is always empty; real ticks live in D1. `Week` as the day means "any day this week".
- **Why-question:** in `concept` and `infra` tasks, the text after `Why:` up to the end of the line becomes the flashcard front. Tasks without `Why:` simply get no flashcard.
- **Design link:** in `design` tasks, the first Hello Interview `problem-breakdowns` link maps to a library row by its URL; tasks that only name a derived design ("derive … yourself") map by the design's name.
- **Maths:** in `maths` tasks, `^` exponents and plain formulas are converted to MathML at build time. A maths task is **derive-first**: ``question ‖ check: the answer`` (split on the exact text ` ‖ check: `). The question is the task; the check is kept apart and the site hides it until you have tried. An empty check, or ` ‖ check: ` on any other type, fails the build.
- **Equation bank** (`library.equations`): a `### Bonus equations` table (`ID | Wk | Name | Equation | Setup and what to derive | Check (derive first) | Tied to | Task`) and a `### The shelf` table (the same without `Task`, with `Best wk` for `Wk`). The Equation cell is TeX between dollar signs, converted to MathML at build time (a formula that does not convert fails the build). A bonus row names the one `maths` task, in its own week, that carries it; that task is an extra (`optional`). A shelf equation has no task and is ticked under its own `eq-NN` id. IDs are permanent.
- **Papers** (`library.papers`): `### The schedule` is a table `Task | Wk | Paper | Link | Length | Why this week | The number to find | Anchor`. Every `paper` task needs exactly one row (matched by `Task`, same week); a row with `—` for Task is on the shelf. `★` in Anchor means a third pass. Each scheduled paper becomes a free doc on its task. `### How to read one in 45 minutes`, `### Alternates` (`Instead of | Try | Because`) and `### One honest warning` are read by heading.
- **Extras** are the `paper` tasks and the bonus equations: they are **optional**. They are listed but never the next action, never counted in "n of m done", and never needed for a light week's star. None sits in the first two weeks (a gentle start, and the Diwali week).
- **Gap check** (`library.gaps`): `### The ten gaps` is a table `ID | Gap | Task | Sketch | Why it matters | Derive it | Free sources`. Each task must be a concept or infra task (it ends in `Why:`, so it is a flashcard); `Sketch` names a drawing in `shared/sketches.ts`. Two tables whose headings contain "syllabus" (`His topic | Your plan | Status`) set the plan against a syllabus: a Status starts with `Covered`, `Partial gap`, `Gap` or `Skip`, and a gap says where it is closed (a gap ID like G4, or a design ID in backticks). A task id in any of these tables is shown as a link labelled "Week 4 · Task 7".
- **Taglines count:** the front matter's "N designs" must equal the number of designs in the library.
- **Design library rows:** tables under `# Part 5`, first column `ID` (kebab-case, permanent).
- **Machine coding rows:** the table under `## Machine coding problems actually asked`.

## 23. The Growth track (`plan/growth/*.md`)

A second, smaller track: Atomic Habits, The 48 Laws of Power, How to Win Friends and Influence People, Influence, Never Split the Difference, Deep Work, Make It Stick and a field kit, taught by doing (guess, lesson, card, scenario, try it, review), plus the habit science applied to this plan (an anchor per block, a two-minute start per task type, a coach's line per week, an identity per chapter). It is its own track: it never changes points, the weekly target, the streak, readiness or the study calendar. The design is in `docs/growth-design.md`. The content lives beside this file, one file per book, and the same compile step reads it (`scripts/lib/growth.ts`) and fails on any error:

- **A book:** `## Book · <id> · <Title> · <Author, year>` (ids: `ah`, `law`, `hf`, `inf`, `ns`, `dw`, `ms`, `fk`), then a line or two on why it is here.
- **An idea:** `### <id>-NN · <title>`, numbered from 01 in order, then `- **Field:** text` bullets (a continuation line is indented two spaces). Every idea has Group, Ask (shown before the idea), Lesson (170 words at most), Card (`front ‖ back`) and Try. Laws add Story, Use, Backfires, Spot and Counter; How to Win Friends adds Script; Influence adds Use, Spot and Counter; Never Split the Difference adds Use and Script; Atomic Habits, Deep Work and Make It Stick add Plan. There are exactly 48 laws.
- **A scenario** (under `## Scenarios`): `### sc-NN · <title>`, then Ideas (real idea ids), Kind (`choose` or `spot`), Situation, and options `- **A:** move ‖ best|ok|poor ‖ feedback`, at least three, exactly one best.
- **The programme** (`00-programme.md`): `## Anchors` (`Block | When | Cue`, one per block), `## Two-minute starts` (`Type | Start`, every task type but rest and ready), `## Coach notes` (`Wk | Note`, weeks 1 to 13), `## Identity` (`Chapter | Statement`, 1 to 4), `## Why did it fail` (`Law | Ask yourself | Fix`, four rows) and `## Path` (every idea once, in order; two a day is the pace).
- **Progress** is one table, `growth` (`migrations/0005_growth.sql`): keys `learned:<idea>`, `scenario:<sc>`, `tried:<idea>`, `kept:h<n>:<date>`. Notes under `grow:` hold your guesses, anchors, habits, identity, reflections and reviews. The Growth deck shares the flashcard table (card id = idea id) with its own daily cap of 8.

---

# Part 2 · Plan

## Why this plan
<!-- surface: mindset.why-plan -->

Thirteen weeks, Thu 31 Dec 2026 to Wed 31 Mar 2027, about 15 hours a week — built for **compounding engineering craft and career anti-fragility**. You are not running a rat race against AI or clinging to a single job title. You are building the judgment of a Staff Engineer and an Experienced Engineering Manager: grounded in primary-source research papers, first-principles systems trade-offs, verifiable proof of work, and calm execution. Interviews at top Indian fintech and product companies become a natural byproduct of that depth — and Dubai stays on the table after this jump.

The method is the one that worked for JEE: a fixed syllabus, daily practice, timed mock tests, and a score you can watch move. Confidence comes from that evidence, not before it.

What 2026–2027 interview loops actually test:

- **System design decides your level.** It now appears at mid levels too, GenAI/LLM system design is its own question category, and cost and operational thinking are graded explicitly. Over-engineering is a red flag.
- **Probabilistic engineering sits beside deterministic systems.** Top teams expect you to build around unreliable LLMs: hybrid RAG with citations, context engineering, MCP tool protocols, automated golden evals, and inference cost math.
- **AI rules differ by round.** Meta and others run AI-enabled coding rounds that grade how you verify AI output, while Amazon prohibits AI. Train both: solving without AI, and checking AI code critically like an editor-in-chief.
- **Indian product companies still run machine coding.** Flipkart's 90-minute round is eliminative and rewards working code over polished patterns.
- **Your edge is rare:** payments + distributed commerce + production AI systems (MCP, RAG, evals, probabilistic guardrails). Weeks 2, 5, 6–9 and 10 lean into it on purpose.

## Reality check: what these companies actually ask
<!-- surface: library.companies -->

Checked against published SDE-2 interview reports: the plan covers the right rounds, but machine coding was underweighted and a few fintech questions were missing. Both are fixed.

| Company | Rounds reported | Real questions |
| --- | --- | --- |
| Razorpay | Online assessment, DSA, machine coding or LLD, system design, hiring manager | Meeting rooms; an in-memory relational database with indexes and constraints; a Git-like version control system (in an assessment that allowed an AI assistant, plus MCQs on RAG, temperature, top-p and top-k); designs for a payment gateway, payouts, fraud detection, reconciliation, UPI flows, subscription billing |
| PhonePe | Machine coding, hard DSA, system design, hiring manager | A to-do manager with analytics; a multilevel LFU cache; Distribute Coins in a Binary Tree; subarrays with equal odd and even counts; a Quora-like platform; a flight aggregator; a deep dive into your current project's architecture |
| Groww | DSA, 1.5 to 2 h machine coding, system design, manager | Topological sort with cycles; a cache with pluggable eviction; a music player with shuffle; a stock market order system with a 10 ms budget; a notification system with priorities and channels |
| CRED | Machine coding, DSA, system design, hiring manager | A payment processing package from a long problem statement, with tests; two practical mediums (sliding window, heaps); Dropbox with evolving constraints |

What the reports teach, and what changed:

1. **Machine coding is the most common elimination round.** Every Saturday LLD from week 4 is now a problem one of these companies actually asked, timed, with unit tests.
2. **Extensibility is graded.** A Groww candidate was rejected because a FIFO-only cache couldn't swap eviction policies, and his stock system didn't extend to multiple exchanges. Design for change from the start; the "Break it" step trains this for HLD.
3. **Fintech questions are specific.** Payouts, fraud detection, reconciliation and settlement, UPI flows and order matching are Thursday options and in the Design library.
4. **Hiring managers dig into a system you built.** Week 10 includes a 10-minute architecture walkthrough of your Capstone checkout system (diagram, k6 bottleneck, failure-injection findings, and 10x redesign).
5. **Online assessments come first.** From week 6, alternate LeetCode contests with a 75-minute mock assessment (2 to 3 medium-hard problems).
6. **AI shows up in two ways:** as permitted tools in some assessments, and as interview content (LLM basics). Weeks 9 and 11 cover both.
7. **Two offers in these reports fell through on compensation.** Know your number and research the band before the hiring manager round.

## How you'll learn: derive, don't memorize
<!-- surface: study.loop-guide -->

You never memorize a design. Every design goes through the same six-step loop, which makes you rebuild each decision from the constraint that forced it, the way you rebuilt a maths result from first principles.

**Why this loop works.** Struggling with a problem first and studying the answer second improves conceptual understanding and transfer: a meta-analysis of 53 studies found it beat instruction-first teaching on both. A large review of study methods rated self-testing and spaced practice as high utility, asking "why is this true?" and self-explanation as moderate, and rereading and highlighting as low. So there are no passive videos and no rereading here. You always produce something first.

### The six steps
<!-- surface: study.loop-steps -->

1. **Attempt cold** (45 min). Timed, out loud, on Excalidraw, using the delivery framework: requirements, entities, API, high-level design, deep dives.
2. **Compare and ask why** (30 min). Read the breakdown. For every difference, ask: which constraint makes their choice better than mine?
3. **Write 3 decision cards** (15 min).
4. **Break it** (15 min). Change one constraint and redesign: 10x traffic, a region goes down, money must never be charged twice, or the latency budget halves.
5. **Teach it** (5 min). Explain the design out loud, or record a voice note. Wherever you stumble is what you don't understand yet.
6. **Redraw from memory** after 1 week and again after 3 weeks (Sundays, 15 min each). No notes; check afterwards.

Steps 1 to 5 happen on Saturday; step 6 happens on later Sundays.

### Decision card template
<!-- surface: study.decision-card -->

| Field | Example: holding a seat in a ticket booking system |
| --- | --- |
| Decision | Hold the chosen seat with a short-lived lock, such as a Redis key with a 10-minute TTL |
| Forced by | Buyers need minutes to pay; a database row lock held that long blocks other buyers and ties up connections |
| Rejected alternative | Lock the seat row in Postgres until payment completes |
| What breaks with it | Long-held locks, an exhausted connection pool, and seats stuck forever if a server crashes mid-payment |
| Numbers that matter | A hot concert: many thousands of buyers competing in the first minute |

### The six forces
<!-- surface: study.six-forces -->

Answer these before drawing a single box. Every design is a response to them.

1. **Read to write ratio:** decides caching, replicas and fan-out.
2. **Consistency:** where must data be exactly right (money, inventory), and where can it lag (likes, feeds)?
3. **Latency budget:** what must happen inside the request, and what can go async?
4. **Volume and growth:** data size, requests per second, peak versus average.
5. **Contention:** what do many users fight over at the same moment?
6. **Failure:** what breaks, and what does the user see when it does?

### The maths of systems
<!-- surface: study.formulas -->

One derivation a week (in the weekly tasks). Week 1's: how many characters does a short URL need for 1 billion links? 62^6 is about 57 billion, so 6 base62 characters already cover it, and 7 give about 3.5 trillion.

## Your mindset
<!-- surface: mindset.main -->

Your brain didn't stop working. It stopped running on pressure, which is what pressure-fuelled motivation does once the pressure is gone. This plan replaces that fuel instead of adding more pressure.

Self-determination theory separates **controlled motivation** (studying to avoid guilt, disappointment or consequences) from **autonomous motivation** (studying because you value it or enjoy it). A 2026 study of university students found controlling parental messages linked to lower self-determination and more distress, and reassuring, autonomy-supportive ones linked to flourishing. After years of being pushed, it is common for the engine to restart only when something is interesting in itself. That is exactly what happened with maths, and it's not a flaw in you.

| Need | What it feels like | Where it is in this plan |
| --- | --- | --- |
| Autonomy | Acting from your own reasons | Week 1: write your own "why". Each week you pick the second design from two options. You make the capstone's choices |
| Competence | Feeling yourself get better at something hard | A weekly boss problem, a maths derivation, redraws that prove what stuck, a scorecard with points |
| Relatedness | Being connected to people doing the same | A mock partner from week 3, explaining designs out loud, publishing your capstone and a blog post |

**Escaping the AI rat race: five mental shifts.** AI is rapidly commoditizing syntax generation. Competing on typing speed or framework trivia is a losing game; compete on judgment, context and ownership:

1. **Problem framing over code generation.** Challenge the premise before generating a line: turn messy ambiguity, edge cases and business constraints into crisp specs.
2. **Deterministic plus probabilistic thinking.** Traditional code is predictable; LLM systems hallucinate and drift silently. Think in guardrails, fallbacks, latency budgets and automated evals instead of manual vibe checks.
3. **Editor-in-chief taste and ruthless verification.** Treat AI as a fast, overconfident junior developer. Spot subtle races, security flaws and over-engineering quickly, and delete unnecessary complexity.
4. **End-to-end outcome ownership.** Cross boundaries (backend, infra, evals, logs, product impact) and stay accountable when production breaks.
5. **Anchor on timeless fundamentals, treat tools as disposable.** Master data modeling, concurrency, distributed systems, networking and security; adopt new AI tools without chasing every hype cycle.

**Thinking like an experienced engineering manager and Staff+ engineer.** Senior leaders don't compete on typing speed — they manage risk, alignment, economics and systems:

1. **One-way vs. two-way doors.** Slow down with RFCs, ADRs and pre-mortems on irreversible decisions (databases, public APIs, security boundaries); empower fast movement on reversible ones.
2. **Pre-mortems and systems over heroics.** Before building, assume the system failed in six months and trace why; fix policies and feedback loops instead of celebrating late-night firefighting.
3. **Business and economics lens.** Frame every technical trade-off in cost-to-serve, blast radius, error budgets and user or client impact.
4. **Write to think (RFCs and ADRs).** Influence without authority through crisp one-page proposals naming options, rejected alternatives and a clear recommendation.
5. **Career anti-fragility.** Security comes from primary-source depth (research papers), public proof of work, calm negotiation and daily compounding habits — never from clinging to a single role.

### Rules for your head
<!-- surface: today.rules -->

1. **Tasks are fine; pressure isn't.** A missed day carries no punishment, only the next task.
2. **Answer "I'm mediocre" with data.** Open the scorecard and look at the numbers, the way you'd check a proof instead of trusting a feeling.
3. **Catch the "should" voice.** Swap "I should study or I'm worthless" for the reason in your own why note.
4. **Curiosity beats coverage.** If a design makes you curious, go one level deeper, even if you cover less that week.
5. **Rest is training.** Festivals, sleep and most Friday evenings are part of the plan. A Friday paper is optional and is the first thing dropped.

This draws on motivation research; it isn't therapy. If the low feeling stays most days for two weeks or more, or spreads to sleep, appetite or things you usually enjoy, talking to a counsellor is a smart, normal step.

## The routine
<!-- surface: today.routine -->

| Slot | What you do | Time |
| --- | --- | --- |
| Mon to Fri, morning (before work) | DSA: 1 to 2 problems, timed, no AI. Review the best solution, log it in your tracker | 60 min |
| Mon, Tue, Thu, night | HLD concept of the day. Answer its why-questions in a half-page note, in your own words | 45 min |
| Wed, night | Infra track: Docker, then AWS, then Kubernetes | 45 min |
| Fri, night | Off, or one optional paper from week 3: 45 minutes, hard stop, no make-up | 0 to 45 min |
| Saturday | Design through steps 1 to 5 of the learning loop (about 2 h). LLD or machine coding: 90 min, then review | 3.5 h |
| Sunday | Boss problem (about 1 h), capstone build (2 h), redraw 2 old designs from memory (30 min), weekly review (30 min), mock interview from week 3 (W3, W5, W8, W10, then 2/wk) | about 4 h |

### Rules
<!-- surface: today.rules -->

1. **Produce first, read second.** Attempt everything yourself, then use AI or the breakdown to find your gaps.
2. **Split days.** Mornings are for DSA, nights for design. If a morning slips, do that DSA at night; just never skip both.
3. **Minimum day.** On a bad day, do one problem and stop. Never zero, never guilt.
4. **Missed a day? Nothing is lost, and nothing is stacked.** What you missed waits quietly under "Waiting for you" on Today. Take one thing when there is room, never all of it at once.
5. **Timeboxes.** Medium 25 min, hard 40 min. Stuck at the limit: take one hint, finish, and mark it for a redo in two weeks.
6. **Body first.** 7+ hours of sleep and a 20 to 30 minute walk or workout most days.
7. **Festivals are planned in, and kept light, not stopped.** New Year's Day (Fri 1 Jan) and Holi (Mon 22 Mar) have no points target, and every task planned for a festival day has a small version (shown in place of the full one). Do the small version, or one problem, or nothing: whatever is left waits for you.
8. **Core first.** Papers and bonus equations are extras: drop them before anything else. If a week overflows, cut that week's second design, never the Saturday design, the DSA or a mock.

## Points
<!-- surface: progress.points-help -->

Points measure output, never your worth. Aim for about 50 a week; skip the target in festival weeks.

| Activity | Points |
| --- | --- |
| Medium solved without AI in 25 min or less | 2 |
| Hard solved, including the boss problem | 5 |
| Saturday design through the full loop, with 3 decision cards | 10 |
| Thursday second design | 4 |
| Redraw from memory, checked against the answer | 3 each |
| Maths derivation done on paper | 3 |
| Concept or infra night, with your why-note written | 2 |
| LLD with working code | 8 |
| Capstone milestone shipped | 8 |
| Mock interview | 10 |
| Gap concept derived (isolation levels, replication, leader election and the rest), with your why-note written | 3 |
| Paper read in 45 minutes, with a decision card (4 for the three starred papers, with the redraw) | 2 |
| Bonus equation derived on paper | 1 |

---

# Part 3 · Weeks

## At a glance
<!-- surface: weeks.timeline -->

| Week | Dates | Theme | Saturday design |
| --- | --- | --- | --- |
| 1 | 31 Dec to 6 Jan | Baseline and your own "why" | Bitly |
| 2 | 7 to 13 Jan | Data foundations | None |
| 3 | 14 to 20 Jan | Partitioning | Rate Limiter |
| 4 | 21 to 27 Jan | Caching and contention | Ticketmaster |
| 5 | 28 Jan to 3 Feb | Events, async, checkpoint | Dropbox |
| 6 | 4 to 10 Feb | Payments | Payment System, or a payment gateway you derive |
| 7 | 11 to 17 Feb | Scaling reads and writes | Flash Sale |
| 8 | 18 to 24 Feb | Real-time | WhatsApp |
| 9 | 25 Feb to 3 Mar | AI systems | ChatGPT, or an agentic checkout you derive |
| 10 | 4 to 10 Mar | Feeds, search, first applications | FB News Feed |
| 11 | 11 to 17 Mar | Streams and counting | Ad Click Aggregator |
| 12 | 18 to 24 Mar | Geo and wrap-up | Uber |
| 13 | 25 to 31 Mar | Ready check | Wallet ledger, as a mock |

## Weekly tasks
<!-- surface: weeks.tasks -->

### Week 01 · 31 Dec to 6 Jan · Baseline and your own "why"

- [ ] `w01-01` `dsa` `+4` Mon · Morning: 2 timed LeetCode mediums, no AI. Note your times; this is your baseline
- [ ] `w01-02` `mindset` `+2` Mon · Night (10 min): write your "why" in 5 lines, in your own words: what kind of engineer you want to be in 2 years, and what you'll be able to do then that you can't today. Not your parents' reasons, not LinkedIn's
- [ ] `w01-03` `concept` `+2` Mon · Night: open Hello Interview's [System Design Course Home](https://www.hellointerview.com/learn/courses/system-design) (New to System Design · 59 lessons, 2/59 done) and review Unit 01 [Introduction](https://www.hellointerview.com/learn/courses/system-design/lesson/orientation/introduction) and [Delivery Framework](https://www.hellointerview.com/learn/courses/system-design/lesson/orientation/delivery). Write down the 5-phase time split on one index card: requirements & constraints (5 min), entities & API (5 min), high-level design (15 min), deep dives & trade-offs (15 min), wrap-up & failure modes (5 min). Why: why do senior candidates fail when they start drawing boxes before locking down functional boundaries and scale numbers?
- [ ] `w01-04` `dsa` `+2` Tue · Morning: 1 to 2 mediums ‖ light: 1 easy or medium warm-up, untimed
- [ ] `w01-05` `concept` `+2` Tue · Night: Unit 03 [Numbers to Know](https://www.hellointerview.com/learn/courses/system-design/lesson/thinking-in-scale/numbers-to-know) and [Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/thinking-in-scale/numbers-to-know). Why: how many requests per second can one well-tuned server and one Postgres box really handle, and why does that change when you'd shard? ‖ light: Read the latency & QPS table and answer the why-question in two lines
- [ ] `w01-06` `dsa` `+2` Wed · Morning: 1 to 2 mediums
- [ ] `w01-07` `infra` `+2` Wed · Night: Unit 02 [Networking Essentials](https://www.hellointerview.com/learn/courses/system-design/lesson/foundations/networking-essentials) and [Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/foundations/networking-essentials): DNS, TCP vs UDP, TLS, HTTP versions, L4 vs L7 load balancers. Why: why do WebSocket connections need sticky routing when plain REST calls don't?
- [ ] `w01-08` `dsa` `+2` Thu · Morning: 1 to 2 mediums
- [ ] `w01-09` `concept` `+2` Thu · Night: Unit 02 [API Design](https://www.hellointerview.com/learn/courses/system-design/lesson/foundations/api-design) and [Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/foundations/api-design), then Stripe's post on [idempotency](https://stripe.com/blog/idempotency). Why: why must the client, not the server, create the idempotency key?
- [ ] `w01-10` `dsa` `+2` Fri · Morning: 1 medium. Night off ‖ light: 1 easy or medium warm-up, untimed
- [ ] `w01-11` `design` `+10` Sat · Design #1 through the full loop: [Bitly](https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly) — pair with Course Unit 04 [Common Patterns](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-reads/patterns), [Practice: Bitly](https://www.hellointerview.com/learn/courses/system-design/practice/scaling-reads/bitly) and [Review: Bitly](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-reads/review-bitly). Attempt cold for 45 min before opening the breakdown ‖ light: Just the 45-minute cold attempt, no breakdown. Finish steps 2 to 5 next Saturday
- [ ] `w01-12` `maths` `+3` Sat · How many base62 characters cover 1 billion URLs? With random codes, roughly when do collisions start? What does that tell you about generating codes? ‖ check: 62^5 is about 916 million (too few) and 62^6 about 56.8 billion, so 6 characters. The birthday bound is about the square root of 62^7, around 1.9 million codes, so random codes need a collision check ‖ light: The first question only; the collision part can wait
- [ ] `w01-13` `lld` `+8` Sat · SOLID refresh via Hello Interview [LLD Design Principles](https://www.hellointerview.com/learn/low-level-design/in-a-hurry/design-principles) & [Parking Lot LLD](https://www.hellointerview.com/learn/low-level-design/problem-breakdowns/parking-lot), then build Parking Lot in Java (untimed): multi-floor spots (small/medium/large/EV), pluggable spot-allocation Strategy, entry Ticket + exit Fee calculator, and a thread-safe `ConcurrentHashMap` / lock guard on spot assignment with a working `main` demo and 3 unit tests ‖ light: Sketch the classes and Strategy interface on paper (20 minutes); write the code another day
- [ ] `w01-14` `boss` `+5` Sun · Boss problem: one LeetCode hard you pick yourself. No hints for the first hour ‖ light: Pick the problem and read it; give it 30 minutes with no pressure
- [ ] `w01-15` `story` `+8` Sun · Architecture RFC for an independent Payments & Checkout Gateway (2 h): the six forces, end-to-end checkout request flow, three failure modes (payment provider timeout, duplicate webhook, concurrent inventory race), and decision cards for 3 key trade-offs ‖ light: Write only the request flow and the three failure modes (45 minutes); the decision cards can wait
- [ ] `w01-16` `review` `+0` Sun · Weekly review (30 min): fill in row 1 of the scorecard ‖ light: Fill in the scorecard row (10 minutes)

### Week 02 · 7 to 13 Jan · Data foundations

DSA focus: arrays, two pointers, sliding window, prefix sums. DDIA pairing: Ch 3 (Storage & Retrieval) and Ch 7 (Transactions & Isolation).

- [ ] `w02-01` `dsa` `+8` Week · Morning DSA, Mon to Thu (log each problem in the scorecard)
- [ ] `w02-02` `concept` `+2` Mon · Unit 02 [Data Modeling](https://www.hellointerview.com/learn/courses/system-design/lesson/foundations/data-modeling) and [Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/foundations/data-modeling): normalization (3NF) vs denormalization, access-pattern-driven schemas, and soft-delete / audit columns. Why: when does denormalizing pay off, and what does it cost on every write? ‖ light: Read it and write your why-note in three lines
- [ ] `w02-03` `concept` `+2` Tue · Unit 02 [Database Indexing](https://www.hellointerview.com/learn/courses/system-design/lesson/foundations/db-indexing) and [Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/foundations/db-indexing). Why: why does an index speed reads but slow writes, and why does an LSM tree favour writes? ‖ light: Watch the first video and answer the why-question in two lines
- [ ] `w02-04` `infra` `+2` Wed · Docker basics (images, layers, containers, volumes). Build and run a small Go container. Why: why does layer order in a Dockerfile change build time? ‖ light: Watch the first video; build the container on Thursday night
- [ ] `w02-05` `concept` `+2` Thu · Unit 04 [PostgreSQL](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-reads/postgres) (also [deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/postgres)). Why: two transfers debit the same account at once under READ COMMITTED. What goes wrong, and would you fix it with SELECT FOR UPDATE, an atomic UPDATE, or SERIALIZABLE?
- [ ] `w02-06` `maths` `+3` Thu · B-tree height for 1 billion rows at fan-out 500. Why does that keep lookups fast? ‖ check: log base 500 of 10^9 is about 3.3, so 4 levels; the top levels stay cached, so most lookups cost one or two disk reads
- [ ] `w02-07` `rest` `+0` Fri · Fri to Sun: catch-up days, after New Year week. Anything still waiting goes here; if nothing is, rest
- [ ] `w02-08` `concept` `+3` Thu · Isolation levels in full: name the anomaly each level allows (dirty read, non-repeatable read, phantom, lost update, write skew), then build a write skew that SERIALIZABLE stops and snapshot isolation does not, on a wallet with a minimum balance. Read [Decoding isolation, the I in ACID](https://arpitbhayani.me/blogs/isolation) and [Why databases deadlock](https://arpitbhayani.me/blogs/database-deadlocks) only after your own answer. Why: which anomaly does each isolation level still allow, and how can two correct transactions on a wallet with a minimum balance both commit and still break the rule?
- [ ] `w02-09` `concept` `+2` Fri · Raw LLM SDKs, structured outputs and tool calling (OpenAI, Anthropic or Gemini SDK — no heavy framework yet). Build one typed extraction and one function-calling loop from scratch. Why: why should you master raw SDK structured outputs and tool calling before reaching for an agent framework?
- [ ] `w02-10` `lld` `+8` Sat · Timed 90 min (or untimed warm-up); asked at Atlassian / Razorpay (pair with Hello Interview [Concurrency: Correctness](https://www.hellointerview.com/learn/low-level-design/concurrency/correctness) & [Rate Limiter LLD](https://www.hellointerview.com/learn/low-level-design/problem-breakdowns/rate-limiter)): a thread-safe Rate Limiter in Java with pluggable Token Bucket and Sliding Window Log/Counter strategies (Strategy pattern), per-client `ConcurrentHashMap` state, injected `Clock` for deterministic unit tests, and a multithreaded burst test

### Week 03 · 14 to 20 Jan · Partitioning

DSA focus: binary search (including on the answer), heaps, intervals. DDIA pairing: Ch 6 (Partitioning & Sharding).

- [ ] `w03-01` `rest` `+0` Mon · Mon to Wed: a lighter start. Use the evenings for anything still waiting from the first two weeks, or rest
- [ ] `w03-02` `dsa` `+4` Week · Morning DSA, Thu and Fri
- [ ] `w03-03` `concept` `+2` Thu · Unit 03 [Sharding](https://www.hellointerview.com/learn/courses/system-design/lesson/thinking-in-scale/sharding) ([Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/thinking-in-scale/sharding)) and [Consistent Hashing](https://www.hellointerview.com/learn/courses/system-design/lesson/thinking-in-scale/consistent-hashing) ([Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/thinking-in-scale/consistent-hashing)): range vs hash sharding, shard-key selection, hot-key skew, and virtual nodes. Why: why does hash(key) mod N break when you add a server?
- [ ] `w03-04` `maths` `+3` Thu · You add the (N+1)th node to a consistent-hash ring. What fraction of the keys move? Why do virtual nodes even out the load? ‖ check: about 1/(N+1) of the keys; virtual nodes make each server own many small arcs, so its load averages out
- [ ] `w03-05` `design` `+10` Sat · [Rate Limiter](https://www.hellointerview.com/learn/system-design/problem-breakdowns/distributed-rate-limiter), full loop
- [ ] `w03-06` `lld` `+8` Sat · Splitwise in Java (untimed): groups, equal/exact/percentage expense splits (Strategy pattern), net balance ledger with validation, debt-simplification greedy heap algorithm, and unit tests covering rounding remainders and settled balances
- [ ] `w03-07` `boss` `+5` Sun · Boss problem
- [ ] `w03-08` `capstone` `+8` Sun · Write the capstone design doc: the checkout flow, the order and stock states, the six forces and decision cards; scaffold the Go service and Postgres with Docker Compose
- [ ] `w03-09` `redraw` `+3` Sun · Redraw: Bitly
- [ ] `w03-10` `review` `+0` Sun · Weekly review
- [ ] `w03-11` `paper` `+2` Fri · Paper: [Designing Access Methods, the RUM Conjecture](https://openproceedings.org/2016/conf/edbt/paper-12.pdf). Before reading, write your own answer to why an index speeds reads and slows writes; then check it against where the paper puts the B-tree, the LSM tree and the Bloom filter
- [ ] `w03-12` `maths` `+1` Week · Bonus equation: how many virtual nodes give a 5% load spread
- [ ] `w03-13` `concept` `+3` Wed · Zero-downtime database migrations (Expand-Contract): you have 500M rows in Postgres at 10k writes/s and must split a column and move a table without downtime. Derive the 4 phases (expand schema, dual-write, throttled backfill + parity check, cutover + contract) before reading Stripe's [Online migrations at scale](https://stripe.com/blog/online-migrations), Martin Fowler's [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html), Prisma's [Expand and contract guide](https://www.prisma.io/dataguide/types/relational/expand-and-contract-pattern), and GitHub's [gh-ost](https://github.com/github/gh-ost). Why: why do online migrations require expand, dual-write, throttled backfill, shadow-read verification and contract instead of one ALTER TABLE?
- [ ] `w03-14` `mock` `+10` Sun · Mock #0 (Warm-up, 45 min): deliver Bitly or Rate Limiter out loud on Excalidraw (pair with Course Unit 04 [Easy Live Practice · Beta](https://www.hellointerview.com/learn/courses/system-design/checkpoint/easy)) — enforce 5m scoping, 15m HLD, 20m deep dives, 5m wrap-up, then critique where you ran long

### Week 04 · 21 to 27 Jan · Caching and contention

DSA focus: graphs (BFS, DFS, topological sort, Dijkstra, union-find). DDIA pairing: Ch 7 (Transactions & Concurrency Control).

- [ ] `w04-01` `dsa` `+10` Week · Morning DSA, Mon to Fri
- [ ] `w04-02` `concept` `+2` Mon · Unit 03 [Caching](https://www.hellointerview.com/learn/courses/system-design/lesson/thinking-in-scale/caching) and [Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/thinking-in-scale/caching): cache-aside, write-through, write-behind, eviction policies (LRU/LFU/FIFO), TTL jitter, and cache stampede prevention. Why: cache-aside vs write-through: what goes stale in each, and for how long?
- [ ] `w04-03` `concept` `+2` Tue · Unit 04 [Redis](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-reads/redis) (also [deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/redis)). Why: why is single-threaded Redis so fast, and when does that become a weakness?
- [ ] `w04-04` `infra` `+2` Wed · Docker Compose, multi-stage builds, small images and container healthchecks. Containerise the capstone Go binary into a minimal runtime image with a non-root user and Postgres healthcheck. Why: why does a multi-stage build shrink image size and attack surface compared to shipping the build toolchain?
- [ ] `w04-05` `concept` `+2` Thu · Unit 07 [Dealing with Contention](https://www.hellointerview.com/learn/courses/system-design/lesson/contention/dealing-with-contention) and [Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/contention/dealing-with-contention). Why: optimistic or pessimistic locking: which fits a seat booking, and which fits a wallet debit?
- [ ] `w04-06` `maths` `+3` Thu · Little's law, L = λW. At 2,000 requests per second and 50 ms each, how many requests are in flight? How many database connections do you need? ‖ check: 100 in flight. Connections are λ times the time each request actually spends in the database, not 50 ms, so far fewer
- [ ] `w04-07` `design` `+10` Sat · [Ticketmaster](https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster), full loop — pair with Course Unit 07 [Practice: Ticketmaster](https://www.hellointerview.com/learn/courses/system-design/practice/contention/ticketmaster) and [Review: Ticketmaster](https://www.hellointerview.com/learn/courses/system-design/lesson/contention/review-ticketmaster)
- [ ] `w04-08` `lld` `+8` Sat · Timed, 2 h; asked at Groww (pair with Hello Interview [Concurrency: Coordination](https://www.hellointerview.com/learn/low-level-design/concurrency/coordination)): a thread-safe cache with pluggable eviction (LRU, LFU, FIFO via the strategy pattern) and unit tests. Uses locks, ConcurrentHashMap and ExecutorService
- [ ] `w04-09` `boss` `+5` Sun · Boss problem ‖ light: Read the problem and sketch an approach (30 minutes), no timer
- [ ] `w04-10` `capstone` `+8` Sun · Order API: Postgres schema, idempotency keys, the order state machine, and checkout checks for price, product, quantity limit and delivery pincode ‖ light: Write the Postgres schema and the order state diagram (1 hour); the endpoints can wait
- [ ] `w04-11` `redraw` `+6` Sun · Redraw: Rate Limiter, Bitly ‖ light: Redraw Rate Limiter only (15 minutes)
- [ ] `w04-12` `review` `+0` Sun · Weekly review ‖ light: Fill in the scorecard row (10 minutes)
- [ ] `w04-13` `concept` `+3` Wed · Connection pools and database proxies: Postgres allows 100 connections and you run 20 pods with a pool of 20 each. Work out the problem, then add pgbouncer in transaction mode and list what stops working. It pairs with Thursday's Little's law. Read [pgbouncer's pooling modes](https://www.pgbouncer.org/features.html) after your answer. Why: how can 20 healthy pods take Postgres down, and what does a transaction-mode pooler take away from you?
- [ ] `w04-14` `paper` `+2` Fri · Paper: [SIEVE is Simpler than LRU](https://junchengyang.com/publication/nsdi24-SIEVE.pdf). Three passes, 45 minutes. Read it before tomorrow's pluggable-eviction machine coding, then add SIEVE as a fourth policy behind the same interface (one FIFO queue, one hand pointer, one visited bit per object)
- [ ] `w04-15` `maths` `+1` Week · Bonus equation: the Zipf hit ratio when you cache only the top 1% of keys

### Week 05 · 28 Jan to 3 Feb · Events, async, checkpoint

DSA focus: DP (1D and 2D, knapsack, LIS, interval DP). DDIA pairing: Ch 11 (Stream Processing & Outbox/CDC).

- [ ] `w05-01` `dsa` `+10` Week · Morning DSA, Mon to Fri
- [ ] `w05-02` `concept` `+2` Mon · Unit 05 [Kafka](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-writes/kafka) (also [deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/kafka)). Why: why is order guaranteed only within a partition, and what partition key would you pick for payments?
- [ ] `w05-03` `concept` `+2` Tue · Unit 08 [Multi-step Processes](https://www.hellointerview.com/learn/courses/system-design/lesson/multi-step-processes/multi-step-processes) ([Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/multi-step-processes/multi-step-processes)) and [Change Data Capture](https://www.hellointerview.com/learn/system-design/deep-dives/change-data-capture). Why: why can't you write to Postgres and publish to Kafka as one step, and how does the outbox fix it?
- [ ] `w05-04` `infra` `+2` Wed · AWS IAM least-privilege roles & policies, regions and AZs, VPC public vs private subnets, Internet Gateway vs NAT Gateway, and security groups. Set a billing alarm before anything else. Why: why should databases and worker services sit in private subnets instead of public subnets even when protected by security groups?
- [ ] `w05-05` `concept` `+2` Thu · Unit 09 [Handling Large Blobs](https://www.hellointerview.com/learn/courses/system-design/lesson/large-blobs/large-blobs) ([Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/large-blobs/large-blobs)): presigned URLs, multipart uploads, chunk deduplication, CDN signed URLs, and separating metadata from bytes. Why: what load do presigned URLs take off your servers?
- [ ] `w05-06` `maths` `+3` Thu · How much downtime a year do 99.9% and 99.99% availability allow? What do two dependencies in series at 99.9% each give? Why does every extra dependency cost you? ‖ check: about 8.8 hours and 53 minutes; about 99.8% in series, because availabilities multiply
- [ ] `w05-07` `design` `+10` Sat · [Dropbox](https://www.hellointerview.com/learn/system-design/problem-breakdowns/dropbox), full loop — pair with Course Unit 09 [Practice: Dropbox](https://www.hellointerview.com/learn/courses/system-design/practice/large-blobs/dropbox) and [Review: Dropbox](https://www.hellointerview.com/learn/courses/system-design/lesson/large-blobs/review-dropbox)
- [ ] `w05-08` `lld` `+8` Sat · Timed 90 min; asked at PhonePe: a to-do manager with add, update, remove, and analytics on completed and overdue tasks, with unit tests
- [ ] `w05-09` `capstone` `+4` Sun · Add Kafka (topics `orders.created`, `payments.results`, `orders.dlq`) and Redis (with AOF persistence) to Docker Compose, plus a smoke test verifying produce/consume and cache round-trip (1 hour)
- [ ] `w05-10` `redraw` `+3` Sun · Redraw: Ticketmaster
- [ ] `w05-11` `review` `+0` Sun · Checkpoint: review five weeks of scorecard rows and Hello Interview Course progress (aim ≥30/59); lock your Wave-1 practice targets
- [ ] `w05-12` `paper` `+2` Fri · Paper: [Kora, Kafka as a multi-tenant cloud service](https://vldb.org/pvldb/vol16/p3822-povzner.pdf). One decision card on why cells cut the load from 73% to 53%, and what a tenant loses by living in one
- [ ] `w05-13` `maths` `+1` Week · Bonus equation: how many Kafka partitions
- [ ] `w05-14` `concept` `+2` Thu · Hybrid RAG and reranking: chunking strategies, BM25 keyword search plus dense vectors, Reciprocal Rank Fusion, cross-encoder reranking, citation grounding, and multi-tenant ACL **pre-filtering vs post-filtering** (never leak unauthorized chunks). Read Hello Interview's [Agentic RAG](https://www.hellointerview.com/learn/agentic-system-design/core-concepts/rag) and Anthropic's [Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval). Why: why does pure vector similarity fail on exact IDs, error codes and domain jargon, and why must ACL permission filtering run before top-k truncation or reranking?
- [ ] `w05-15` `mock` `+10` Sun · Mock #1 (Checkpoint, 45 min): deliver Ticketmaster or Dropbox out loud (pair with Course Unit 07 [Medium Live Practice · Beta](https://www.hellointerview.com/learn/courses/system-design/checkpoint/medium)), including one mid-interview constraint shift

### Week 06 · 4 to 10 Feb · Payments, your home turf

DSA focus: trees, tries, monotonic stack and queue. DDIA pairing: Ch 7 (Transactions) and Ch 9 (Consistency & Consensus). From this week, alternate contests with a 75-minute mock online assessment.

- [ ] `w06-01` `dsa` `+10` Week · Morning DSA, Mon to Fri
- [ ] `w06-02` `concept` `+2` Mon · Unit 03 [CAP Theorem](https://www.hellointerview.com/learn/courses/system-design/lesson/thinking-in-scale/cap-theorem) ([Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/thinking-in-scale/cap-theorem)), then PACELC. Why: during a network partition, what does a payment system give up, and why?
- [ ] `w06-03` `concept` `+2` Tue · [Temporal deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/temporal). Why: what does a workflow engine give you that a hand-written saga over Kafka doesn't?
- [ ] `w06-04` `infra` `+2` Wed · EC2, ECR (immutable image tags & vulnerability scans), ECS/Fargate task definitions & autoscaling, and ALB target groups, healthchecks & SIGTERM connection draining. Why: why does graceful connection draining on SIGTERM prevent 502 errors during rolling ECS/Fargate deploys?
- [ ] `w06-05` `design2` `+4` Thu · Second design (pick one; 20 min cold, then read, then 1 decision card): a UPI payment flow you derive yourself (state machine, bank callbacks, timeouts), or [Local Delivery Service](https://www.hellointerview.com/learn/system-design/problem-breakdowns/gopuff)
- [ ] `w06-06` `maths` `+3` Thu · 5 layers of services each make up to 3 attempts. In the worst case, how many calls reach the bottom service from one user request? Why do retry budgets and jitter exist? ‖ check: 3^5 = 243. Budgets cap retries as a fraction of traffic; jitter stops clients retrying in lockstep
- [ ] `w06-07` `design` `+10` Sat · [Payment System](https://www.hellointerview.com/learn/system-design/problem-breakdowns/payment-system) (also Course Unit 08 [Payment System](https://www.hellointerview.com/learn/courses/system-design/lesson/multi-step-processes/payment-system)), or derive a payment gateway like Razorpay yourself
- [ ] `w06-08` `lld` `+8` Sat · Timed 90 min; asked at CRED: a payment processing package from a long problem statement: payment methods, state transitions, retries, error handling, unit tests
- [ ] `w06-09` `boss` `+5` Sun · Boss problem
- [ ] `w06-10` `capstone` `+8` Sun · Inventory service: stock reservations with a TTL, release on failure or expiry, and no overselling when many orders race
- [ ] `w06-11` `read` `+2` Sun · Stripe's [idempotency post](https://stripe.com/blog/idempotency) again, and the [Hyperswitch](https://github.com/juspay/hyperswitch) README
- [ ] `w06-12` `redraw` `+6` Sun · Redraw: Dropbox, Rate Limiter
- [ ] `w06-13` `ai` `+2` Week · AI-fluency rep (Problem Framing): write a crisp one-page spec with edge cases and failure modes before letting an AI generate code; verify every line against the spec
- [ ] `w06-14` `review` `+0` Sun · Weekly review
- [ ] `w06-15` `concept` `+3` Mon · Circuit breakers and bulkheads: your payment provider starts taking 30 s instead of 200 ms. Trace exactly how your service dies, then show what a timeout, a retry cap, a circuit breaker and a bulkhead would each save, and what each costs you. Then read [Martin Fowler on circuit breakers](https://martinfowler.com/bliki/CircuitBreaker.html) and AWS on [timeouts, retries and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/). Why: when a payment provider slows from 200 ms to 30 s, how does your own service die, and which of a timeout, a retry cap, a circuit breaker and a bulkhead stops it?
- [ ] `w06-16` `paper` `+4` Fri · ★ Paper: [Spanner](https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf). All three passes. Redraw TrueTime from memory and explain external consistency out loud in 5 minutes. Note what two-phase commit costs as participants grow
- [ ] `w06-17` `maths` `+1` Week · Bonus equation: Spanner's commit wait and the hot-row ceiling (check the lock claim in the paper)
- [ ] `w06-18` `concept` `+3` Wed · AuthN/AuthZ and Fintech PCI-DSS security: design OAuth2 Authorization Code + PKCE, short-lived JWT access tokens + rotating refresh tokens with revocation, RBAC vs ReBAC (Google Zanzibar), and a PCI-DSS card vault using tokenization + KMS envelope encryption so your app servers stay out of CDE scope. Read [OAuth 2.0](https://oauth.net/2/), [RFC 9700](https://datatracker.ietf.org/doc/html/rfc9700), [OpenFGA concepts](https://www.openfga.dev/docs/concepts), [Stripe PCI Compliance](https://stripe.com/guides/pci-compliance) and [AWS KMS concepts](https://docs.aws.amazon.com/kms/latest/developerguide/concepts.html). Why: why can't stateless JWTs alone handle instant session revocation, and how does card tokenization keep your checkout backend out of full PCI-DSS scope?

### Week 07 · 11 to 17 Feb · Scaling reads and writes

DSA focus: mixed timed sets, 1 hard. DDIA pairing: Ch 5 (Replication) and Ch 6 (Partitioning & Hot Keys).

- [ ] `w07-01` `dsa` `+10` Week · Morning DSA, Mon to Fri
- [ ] `w07-02` `concept` `+2` Mon · Unit 04 [Scaling Reads](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-reads/scaling-reads) ([Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/scaling-reads/scaling-reads)) and [News Aggregator](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-reads/google-news): read replicas, replication lag, session/sticky-primary routing, covering indexes, and materialized views. Why: why do read replicas break "read your own writes", and how do you fix it?
- [ ] `w07-03` `concept` `+2` Tue · Unit 05 [Scaling Writes](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-writes/scaling-writes) ([Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/scaling-writes/scaling-writes)) and [Cassandra](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-writes/cassandra). Why: what makes a partition key bad, and what does a hot partition look like in production?
- [ ] `w07-04` `infra` `+2` Wed · RDS Multi-AZ standby vs read replicas, S3 storage classes & lifecycle policies, SQS (visibility timeout, long polling, DLQ) vs SNS fan-out, and CloudWatch metrics, structured logs & alarms. Why: why does SQS need a visibility timeout longer than your consumer's worst-case processing time, and when should a message move to a DLQ?
- [ ] `w07-05` `design2` `+4` Thu · Second design: [Online Auction](https://www.hellointerview.com/learn/system-design/problem-breakdowns/online-auction) (Course Unit 07 [lesson](https://www.hellointerview.com/learn/courses/system-design/lesson/contention/online-auction)) or [Web Crawler](https://www.hellointerview.com/learn/system-design/problem-breakdowns/web-crawler) (Course Unit 10 [lesson](https://www.hellointerview.com/learn/courses/system-design/lesson/long-running-tasks/web-crawler)), or an S3-like blob store you derive (multipart upload, a metadata service, erasure coding)
- [ ] `w07-06` `maths` `+3` Thu · With N = 3 replicas, why does R + W > N guarantee a read sees the latest write? ‖ check: any read set of R and write set of W must overlap in at least R + W − N replicas, and that is at least one when R + W > N
- [ ] `w07-07` `design` `+10` Sat · [Flash Sale](https://www.hellointerview.com/learn/system-design/problem-breakdowns/flash-sale) (Premium) or derive it yourself; then read [Shopify inventory reservations](https://www.hellointerview.com/learn/system-design/in-the-wild/shopify-inventory-reservations)
- [ ] `w07-08` `lld` `+8` Sat · Timed 90 min; asked at PhonePe: a multilevel cache with LFU eviction and read, write and delete across levels
- [ ] `w07-09` `boss` `+5` Sun · Boss problem
- [ ] `w07-10` `capstone` `+8` Sun · Transactional outbox, a payment service with retries and a dead-letter queue, and a mock payment provider that sends signed webhooks, sometimes late, twice or out of order
- [ ] `w07-11` `redraw` `+6` Sun · Redraw: your week 6 design, Ticketmaster
- [ ] `w07-12` `ai` `+2` Week · AI-fluency rep (Ruthless Verification): generate a concurrent module with AI, then audit every line for race conditions, connection leaks and missing idempotency
- [ ] `w07-13` `review` `+0` Sun · Weekly review
- [ ] `w07-14` `concept` `+3` Tue · Replication, RPO and RTO: set them separately for the order table and for the audit ledger, then pick the replication mode and the backup strategy each needs, and say what a failover loses. Read his [master-replica](https://arpitbhayani.me/blogs/master-replica-replication), [MySQL internals](https://arpitbhayani.me/blogs/mysql-replication-internals), [multi-master](https://arpitbhayani.me/blogs/multi-master-replication) and [leaderless](https://arpitbhayani.me/blogs/leaderless-replication) posts after your answer. Why: why do an order table and an audit ledger need different RPO and RTO, and what does each replication mode lose when the primary dies mid-settlement?
- [ ] `w07-15` `concept` `+3` Wed · Hot shards, three ways: one merchant is 40% of your writes. Fix it by splitting the key, by isolating the tenant and by shuffle sharding, and cost each in query complexity. Then read AWS on [shuffle sharding](https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding). Why: if one merchant is 40% of your writes, what do key splitting, tenant isolation and shuffle sharding each fix, and what does each cost your queries?
- [ ] `w07-16` `paper` `+4` Fri · ★ Paper: [Dynamo](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf). All three passes. Then one page: where Dynamo and Spanner disagree, and which one a wallet balance needs
- [ ] `w07-17` `maths` `+1` Week · Bonus equation: shuffle-sharding combinations and blast radius
- [ ] `w07-18` `concept` `+3` Thu · Multi-region active-active, data residency (RBI/GDPR) and conflict resolution: compare active-passive vs active-active failover, pin regional writes for residency laws, and decide where Last-Write-Wins, CRDTs or multi-region consensus (Spanner/DSQL) fit. Read [CRDT.tech](https://crdt.tech/), AWS Builders' Library on [static stability](https://aws.amazon.com/builders-library/static-stability-using-availability-zones/) and [avoiding fallback](https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/), and Martin Fowler's [Patterns of Distributed Systems](https://martinfowler.com/articles/patterns-of-distributed-systems/). Why: why can a collaborative counter or shopping cart use CRDTs across active-active regions while a wallet ledger cannot?

### Week 08 · 18 to 24 Feb · Real-time

DSA focus: mixed timed sets, 1 hard. DDIA pairing: Ch 8 (The Trouble with Distributed Systems) and Ch 9 (Consensus & Fencing).

- [ ] `w08-01` `dsa` `+10` Week · Morning DSA, Mon to Fri
- [ ] `w08-02` `concept` `+2` Mon · Unit 06 [Real-time Updates](https://www.hellointerview.com/learn/courses/system-design/lesson/realtime-updates/realtime-updates) and [Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/realtime-updates/realtime-updates). Why: polling, server-sent events or WebSockets: what does each cost the server per connected user?
- [ ] `w08-03` `concept` `+2` Tue · [API Gateway deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/api-gateway). Why: what belongs in the gateway (auth, rate limits), and what must stay inside services?
- [ ] `w08-04` `infra` `+2` Wed · Kubernetes architecture: control plane (`apiserver`, `etcd`, `scheduler`, controller manager), nodes, Pods, Deployments and Services (ClusterIP/NodePort/LoadBalancer). Run `kind` locally. Why: why does Kubernetes store all cluster state in `etcd` and make every controller reconcile desired vs actual state asynchronously?
- [ ] `w08-05` `design2` `+4` Thu · Second design: [FB Live Comments](https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-live-comments) (Unit 06 [Practice](https://www.hellointerview.com/learn/courses/system-design/practice/realtime-updates/fb-live-comments)) or [LeetCode](https://www.hellointerview.com/learn/system-design/problem-breakdowns/leetcode) (Unit 10 [Practice](https://www.hellointerview.com/learn/courses/system-design/practice/long-running-tasks/leetcode)), or an online/offline indicator you derive (heartbeats, TTLs, and a million writes a second you must find a way not to make)
- [ ] `w08-06` `maths` `+3` Thu · A Bloom filter holds 1 million items at a 1% false-positive rate. Derive the bits per item and the total size from the false-positive formula ‖ check: about 9.6 bits per item, so about 1.2 MB; the best number of hash functions, (m/n) ln 2, is about 7
- [ ] `w08-07` `design` `+10` Sat · [WhatsApp](https://www.hellointerview.com/learn/system-design/problem-breakdowns/whatsapp) (also Course Unit 06 [WhatsApp](https://www.hellointerview.com/learn/courses/system-design/lesson/realtime-updates/whatsapp)), full loop
- [ ] `w08-08` `lld` `+8` Sat · Timed 90 min; asked at Flipkart: an in-memory Task Scheduler in Java supporting one-time and recurring jobs (fixed-delay/cron), a `PriorityBlockingQueue` + worker thread pool, task cancellation, retry with backoff, and multithreaded unit tests
- [ ] `w08-09` `capstone` `+8` Sun · Handle the provider's webhooks (signature check, dedupe, out-of-order events) and send your own signed, retried webhooks to the store; add the reconciliation job for orders, payments and stock
- [ ] `w08-10` `mock` `+10` Sun · Mock #2 with a peer
- [ ] `w08-11` `redraw` `+6` Sun · Redraw: your week 7 design, Dropbox
- [ ] `w08-12` `ai` `+2` Week · AI-fluency rep (Taste & Simplification): let AI propose a solution, then delete every unnecessary abstraction or dependency until only the simplest maintainable design survives
- [ ] `w08-13` `review` `+0` Sun · Weekly review
- [ ] `w08-14` `boss` `+5` Sun · Boss problem
- [ ] `w08-15` `concept` `+3` Wed · Leader election and fencing: elect one node to run settlement, then survive a 40 s GC pause on the leader without a double write. Kubernetes' own etcd is Raft, so this is the same lesson as tonight's Kubernetes task. Answer first, then read [Raft, visualised](https://thesecretlivesofdata.com/raft/), his [Why consensus](https://arpitbhayani.me/blogs/why-consensus) and [Heartbeats](https://arpitbhayani.me/blogs/heartbeats-in-distributed-systems), Kleppmann on [locks and fencing tokens](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html), and Hello Interview's [ZooKeeper deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/zookeeper) (Premium). Why: your reconciliation job runs on 3 nodes and must run once: how do you elect the one, and what stops a leader that wakes from a 40 s pause from writing?
- [ ] `w08-16` `concept` `+3` Tue · Scaling WebSockets: 1 million sockets at 50k per node. Work out the node count, the memory, what happens on a deploy, and how a message for one user finds the one node holding that socket. Why: with 1 million connected users and 50k sockets a node, what happens on a deploy, and how does a message reach the one node holding that user's socket?
- [ ] `w08-17` `paper` `+4` Fri · ★ Paper: [Chubby](https://static.googleusercontent.com/media/research.google.com/en//archive/chubby-osdi06.pdf). All three passes. Find the sequencer and connect it to the fencing-token problem in this week's leader-election task. Why did Google ship a lock service instead of a Paxos library?
- [ ] `w08-18` `maths` `+1` Week · Bonus equation: the chance of a split vote in a Raft election
- [ ] `w08-19` `concept` `+2` Thu · Context engineering and agent memory: context rot, compaction and pruning, prompt prefix caching, episodic versus semantic memory. Read Hello Interview's [Context Engineering](https://www.hellointerview.com/learn/agentic-system-design/core-concepts/context-engineering) and Anthropic's [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents). Why: why does stuffing everything into a huge context window degrade accuracy and latency, and how do compaction and prefix caching fix it?

### Week 09 · 25 Feb to 3 Mar · AI systems, your edge

DSA focus: mixed timed sets, 1 hard.

- [ ] `w09-01` `dsa` `+10` Week · Morning DSA, Mon to Fri
- [ ] `w09-02` `concept` `+2` Mon · [Vector Databases](https://www.hellointerview.com/learn/system-design/deep-dives/vector-databases). Why: why can't a B-tree do similarity search, and what does approximate nearest-neighbour search trade away?
- [ ] `w09-03` `concept` `+2` Tue · LLM systems — workflows versus agents, ReAct and the Model Context Protocol (MCP) (plus RAG and agent tool calls): read Hello Interview's [LLM Fundamentals](https://www.hellointerview.com/learn/agentic-system-design/core-concepts/llm-fundamentals) & [Agents & Harnesses](https://www.hellointerview.com/learn/agentic-system-design/core-concepts/agents-and-harnesses), Anthropic's [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), and the [MCP introduction](https://modelcontextprotocol.io/introduction). Write decision cards for where an agentic checkout service draws the hard deterministic boundary on what an AI agent may never execute autonomously (pricing, charging, refunds), plus a 15-minute drill on LLM basics (tokens, temperature, top-p, top-k). Why: when should you build a deterministic workflow instead of an autonomous agent loop, and what problem does MCP solve for tool integrations?
- [ ] `w09-04` `infra` `+2` Wed · Kubernetes Ingress (TLS termination & path routing), ConfigMaps vs Secrets, liveness vs readiness vs startup probes, and Horizontal Pod Autoscaler (HPA). Why: why can a misconfigured liveness probe that checks a downstream database trigger a cascading restart outage while a readiness probe only stops routing traffic?
- [ ] `w09-05` `design2` `+4` Thu · Second design: [Notification System](https://www.hellointerview.com/learn/system-design/problem-breakdowns/notification-system) (Unit 08 [Practice](https://www.hellointerview.com/learn/courses/system-design/practice/multi-step-processes/notification-system)) or [Job Scheduler](https://www.hellointerview.com/learn/system-design/problem-breakdowns/job-scheduler) (both Premium; otherwise [Web Crawler](https://www.hellointerview.com/learn/system-design/problem-breakdowns/web-crawler), a deep research agent at scale, an Enterprise Hybrid RAG Assistant, or an LLM Gateway and Semantic Cache you derive)
- [ ] `w09-06` `maths` `+3` Thu · A request fans out to 100 servers, each slow 1% of the time. What is the chance at least one is slow? Why does p99 matter more than the average? ‖ check: 1 − 0.99^100, about 63%
- [ ] `w09-07` `design` `+10` Sat · [ChatGPT](https://www.hellointerview.com/learn/system-design/problem-breakdowns/chatgpt) (pair with Agentic [Support Agent](https://www.hellointerview.com/learn/agentic-system-design/problem-breakdowns/support-agent)), or derive an Agentic checkout gateway yourself (MCP tool permissions, human-in-the-loop approval thresholds, idempotent payment intents)
- [ ] `w09-08` `lld` `+8` Sat · Timed 90 min (pair with Hello Interview [Movie Ticket Booking LLD](https://www.hellointerview.com/learn/low-level-design/problem-breakdowns/bookmyshow) & [Concurrency: Scarcity](https://www.hellointerview.com/learn/low-level-design/concurrency/scarcity)): Movie Ticket Booking (BookMyShow) in Java with seat-map layout, a 5-minute TTL `SeatLockProvider`, booking state machine, and a concurrent `ExecutorService` test proving two users cannot book the same seat
- [ ] `w09-09` `boss` `+5` Sun · Boss problem
- [ ] `w09-10` `capstone` `+8` Sun · OpenTelemetry traces across deterministic and LLM steps, Prometheus and Grafana; expose a read-only MCP tool server for order/quote status; deploy on kind, then a short cloud session; tear it down afterwards
- [ ] `w09-11` `redraw` `+6` Sun · Redraw: WhatsApp, your week 6 design
- [ ] `w09-12` `ai` `+2` Week · AI-fluency rep (Eval Harness): replace manual prompt checks with a 15-case golden eval suite combining deterministic checks and an LLM-as-a-Judge rubric
- [ ] `w09-13` `review` `+0` Sun · Weekly review
- [ ] `w09-14` `infra` `+3` Wed · Load balancers that are not a single point of failure: your ALB is the single point of failure; remove it. Derive the layers from DNS down (anycast, a virtual IP with failover, health checks, then the balancing algorithm) and justify least-connections over round-robin for a payment API with variable latency. It pairs with tonight's Ingress task. Why: what balances the load balancer, and why does least-connections beat round-robin when request times vary?
- [ ] `w09-15` `paper` `+2` Fri · Paper: [vLLM and PagedAttention](https://arxiv.org/abs/2309.06180). One decision card: which operating-system idea did they borrow, and what does it save? Then use it to answer why one LLM request can cost 100 times another
- [ ] `w09-16` `maths` `+1` Week · Bonus equation: hedged requests and the tail
- [ ] `w09-17` `concept` `+2` Mon · Probabilistic engineering — evals, guardrails and LLMOps observability: Hello Interview's [Agentic Evals](https://www.hellointerview.com/learn/agentic-system-design/evals), deterministic assertions versus LLM-as-a-Judge, golden datasets, parallel input/output guardrails & prompt-injection defense ([OWASP LLM Top 10](https://genai.owasp.org/llm-top-10/)), faithfulness and recall metrics ([RAGAS](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/) / [DeepEval](https://docs.confident-ai.com/docs/getting-started)), and tracing latency and token cost in [Langfuse](https://langfuse.com/docs/evaluation/overview). Why: why do manual "vibe checks" fail in production AI systems, and how do offline golden evals plus parallel guardrails and online tracing catch silent drift and prompt injection?

### Week 10 · 4 to 10 Mar · Feeds, search, first applications

DSA focus: interview format, 2 problems in 45 min, out loud. DDIA pairing: Ch 10 (Batch Processing) and Ch 3 (Inverted Indexes).

- [ ] `w10-01` `dsa` `+10` Week · Morning DSA, Mon to Fri
- [ ] `w10-02` `concept` `+2` Mon · Unit 11 [Elasticsearch](https://www.hellointerview.com/learn/courses/system-design/lesson/proximity-services/elasticsearch) (also [deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/elasticsearch)). Why: why is search a separate system from your main database, and how do the two stay in sync?
- [ ] `w10-03` `concept` `+2` Tue · Unit 10 [Managing Long Running Tasks](https://www.hellointerview.com/learn/courses/system-design/lesson/long-running-tasks/long-running-tasks) and [Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/long-running-tasks/long-running-tasks). Why: why return 202 Accepted with a job ID instead of holding the connection open?
- [ ] `w10-04` `infra` `+2` Wed · Helm charts (`values.yaml`, templating, `helm rollback`), rolling update strategies (`maxSurge` / `maxUnavailable`), and debugging `CrashLoopBackOff` / `OOMKilled` via `kubectl logs`, `describe` and `events`. Why: why do `maxSurge` and `maxUnavailable` let a rolling deploy keep serving traffic while replacing pods, and when must a rollback be immediate?
- [ ] `w10-05` `design2` `+4` Thu · Second design: [FB Post Search](https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-post-search) or a payout system you derive (merchant payouts, bank failures, retries), or a recommendation engine you derive (candidates first, then ranking)
- [ ] `w10-06` `maths` `+3` Thu · In a simple queue, how does time in the system grow with utilisation? What is the multiplier going from 80% to 95% busy? Why do you never run a payment service near 100%? ‖ check: it grows like 1/(1 − utilisation), so from 5 times to 20 times the service time, a multiplier of 4
- [ ] `w10-07` `design` `+10` Sat · [FB News Feed](https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-news-feed), full loop — pair with Course Unit 12 [Practice: FB News Feed](https://www.hellointerview.com/learn/courses/system-design/practice/capstone/fb-news-feed) and [Review: FB News Feed](https://www.hellointerview.com/learn/courses/system-design/lesson/capstone/review-fb-news-feed)
- [ ] `w10-08` `lld` `+8` Sat · Timed 90 min; asked at Razorpay: an in-memory relational database with tables, insert, update, delete, primary keys, indexes and column constraints
- [ ] `w10-09` `capstone` `+8` Sun · k6 load test, including a flash sale where many buyers chase the last items; write up the bottleneck you found, how you fixed it, and that nothing oversold
- [ ] `w10-10` `mock` `+10` Sun · Mock #3 — spend Hello Interview Live Practice Credit #1 (Mid-Level bar, voiced whiteboard mock + hire/no-hire rubric)
- [ ] `w10-11` `career` `+4` Week · Apply to 3 to 5 practice companies; ask each recruiter for the AI policy per round
- [ ] `w10-12` `story` `+4` Week · Prepare a 10-minute whiteboard architecture walkthrough of your Capstone checkout system (diagram, k6 load-test bottleneck found and fixed, failure-injection results, and what you'd redesign at 10x traffic)
- [ ] `w10-13` `redraw` `+6` Sun · Redraw: your week 9 design, your week 7 design
- [ ] `w10-14` `ai` `+2` Week · AI-fluency rep (Guardrailed Tooling): add a read-only MCP diagnostic tool (order trace and payment-state inspector) with strict schema validation and an automated eval check to your Capstone
- [ ] `w10-15` `review` `+0` Sun · Weekly review
- [ ] `w10-16` `boss` `+5` Sun · Boss problem
- [ ] `w10-17` `paper` `+2` Fri · Paper: [Understanding Inverse Document Frequency](https://www.staff.city.ac.uk/~sbrp622/idfpapers/Robertson_idf_JDoc.pdf). Before reading, derive why a rare term should weigh more; then see which of the paper's arguments Robertson accepts and which he rejects
- [ ] `w10-18` `maths` `+1` Week · Bonus equation: Kingman's formula, and why service-time variance matters
- [ ] `w10-19` `concept` `+2` Wed · Inference economics: prefill versus decode (TTFT vs TPOT), KV-cache memory growth & roofline ridge point, continuous batching, quantization (FP8/INT4), **speculative decoding** ([Hugging Face Assisted Generation](https://huggingface.co/blog/assisted-generation)), semantic caching, and **model routing/cascading** (cheap classifier → frontier fallback via [LiteLLM](https://docs.litellm.ai/docs/)). Why: why is LLM prefill compute-bound while decode is memory-bandwidth-bound, and how do speculative decoding and model cascading cut both latency and cost per request?

### Week 11 · 11 to 17 Mar · Streams and counting

DSA focus: interview format. DDIA pairing: Ch 11 (Stream Processing, Event Time & Watermarks).

- [ ] `w11-01` `dsa` `+10` Week · Morning DSA, Mon to Fri
- [ ] `w11-02` `concept` `+2` Mon · [Flink deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/flink). Why: why does stream processing need watermarks, and what happens to late events?
- [ ] `w11-03` `concept` `+2` Tue · [Data Structures for Big Data](https://www.hellointerview.com/learn/system-design/deep-dives/data-structures-for-big-data). Why: what do HyperLogLog and count-min sketch give up, and why is it worth it?
- [ ] `w11-04` `infra` `+2` Wed · CI/CD with GitHub Actions: lint, `go test -race`, Docker Buildx layer caching, push immutable SHA tags, and gated deploy with rollback. Why: why should CI run race detection and pin immutable image SHA tags instead of overwriting `:latest`?
- [ ] `w11-05` `design2` `+4` Thu · Second design: [YouTube Top K](https://www.hellointerview.com/learn/system-design/problem-breakdowns/top-k), a real-time fraud detection system you derive (rules plus model scoring inside the payment's latency budget), or an Autonomous Code and PR Reviewer you derive (pair with Hello Interview [AI Code Review Bot](https://www.hellointerview.com/learn/agentic-system-design/problem-breakdowns/code-review-bot))
- [ ] `w11-06` `maths` `+3` Thu · A count-min sketch with width e/ε and depth ln(1/δ) overestimates by at most εN with probability 1 − δ. Size one for ε = 0.1% and δ = 1% ‖ check: width about 2,718, depth about 4.6 so 5, so about 13,600 counters
- [ ] `w11-07` `design` `+10` Sat · [Ad Click Aggregator](https://www.hellointerview.com/learn/system-design/problem-breakdowns/ad-click-aggregator) (pair with Course Unit 05 [Practice](https://www.hellointerview.com/learn/courses/system-design/practice/scaling-writes/ad-click-aggregator) and [Review](https://www.hellointerview.com/learn/courses/system-design/lesson/scaling-writes/review-ad-click-aggregator)), then read [Razorpay's anomaly detection on Amazon MSK](https://aws.amazon.com/blogs/big-data/how-razorpay-built-real-time-anomaly-detection-with-amazon-msk/)
- [ ] `w11-08` `lld` `+8` Sat · Timed 90 min; asked in a Razorpay assessment that allowed an AI assistant (review Hello Interview [AI-Enabled Coding](https://www.hellointerview.com/learn/ai-coding/overview/introduction) & [Verification & Testing](https://www.hellointerview.com/learn/ai-coding/fundamentals/verification-and-testing)): a Git-like version control system (init, add, commit, log, diff, checkout). Use an AI assistant, but verify and explain every line
- [ ] `w11-09` `capstone` `+8` Sun · CI/CD pipeline that runs a failure-injection suite (crash the consumer, send a webhook twice, time out the provider) and an automated golden eval suite for the guardrailed agentic checkout flow
- [ ] `w11-10` `story` `+4` Week · Complete Hello Interview's [Behavioral Course](https://www.hellointerview.com/learn/behavioral/course/why-the-behavioral-matters), then write your 6 STAR stories and rehearse them out loud
- [ ] `w11-11` `mock` `+20` Week · Two mocks this week
- [ ] `w11-12` `redraw` `+6` Sun · Redraw: FB News Feed, WhatsApp
- [ ] `w11-13` `review` `+0` Sun · Weekly review
- [ ] `w11-14` `boss` `+5` Sun · Boss problem
- [ ] `w11-15` `concept` `+3` Tue · Picking the store: write one decision card that chooses a store for four workloads: orders, an audit ledger, merchant analytics and a fraud graph. Include columnar and graph stores, and name the force that decides each. Read his [local versus global indexes](https://arpitbhayani.me/blogs/how-indexes-work-on-partitioned-and-sharded-data) after your answer. Why: why is the ledger not in ClickHouse, and why are the analytics not in Postgres?
- [ ] `w11-16` `paper` `+2` Fri · Paper: [Probabilistic Counting (Flajolet and Martin)](https://algo.inria.fr/flajolet/Publications/src/FlMa85.pdf), sections 1 to 3 only. Try to invent the trick first: you may keep only a few bytes and must estimate how many distinct items you saw
- [ ] `w11-17` `maths` `+1` Week · Bonus equation: HyperLogLog accuracy against memory

### Week 12 · 18 to 24 Mar · Geo and wrap-up

DSA focus: interview format. DDIA pairing: Ch 3 (Storage Engine Internals — LSM Trees & B+ Trees).

- [ ] `w12-01` `dsa` `+10` Week · Morning DSA, Mon to Fri
- [ ] `w12-02` `concept` `+2` Mon · Unit 11 [Proximity Search](https://www.hellointerview.com/learn/courses/system-design/lesson/proximity-services/proximity-search) (and [Practice: Yelp](https://www.hellointerview.com/learn/courses/system-design/practice/proximity-services/yelp)). Why: geohash or quadtree: which adapts better to a dense city next to empty countryside?
- [ ] `w12-03` `concept` `+2` Tue · [Cassandra](https://www.hellointerview.com/learn/system-design/deep-dives/cassandra) or [DynamoDB](https://www.hellointerview.com/learn/system-design/deep-dives/dynamodb) (pick one). Why: why do these stores make you design tables around your queries?
- [ ] `w12-04` `concept` `+3` Wed · Storage engines derived: build an LSM tree on paper from the single rule that writes must be sequential, deriving the memtable, the SSTable, compaction and the read amplification it causes. Then say when a B-tree wins. Read his [Bitcask](https://arpitbhayani.me/blogs/bitcask) after your answer. Why: why does an LSM tree favour writes, what does compaction cost you, and when does a B-tree win?
- [ ] `w12-05` `design2` `+4` Thu · Second design: a stock order system with a 10 ms budget (asked at Groww), a reconciliation and merchant settlement engine, or [Robinhood](https://www.hellointerview.com/learn/system-design/problem-breakdowns/robinhood)
- [ ] `w12-06` `maths` `+3` Thu · How much does each extra geohash character shrink a cell? Roughly how big is a 6-character cell? Why pick the precision from the search radius? ‖ check: each character divides a cell by 32; 6 characters is roughly 1.2 km by 0.6 km
- [ ] `w12-07` `design` `+10` Sat · [Uber](https://www.hellointerview.com/learn/system-design/problem-breakdowns/uber) (also Course Unit 11 [Uber](https://www.hellointerview.com/learn/courses/system-design/lesson/proximity-services/uber)), full loop
- [ ] `w12-08` `lld` `+8` Sat · Redo your weakest machine-coding problem timed (90 min): clean model/service/repository separation, thread-safety proof, extensible Strategy/Decorator hook, and unit tests passing on the first run
- [ ] `w12-09` `capstone` `+8` Sun · Capstone README, architecture diagram, k6 latency & oversell numbers, failure-injection results table, and a published engineering blog post covering the 3 hardest trade-offs
- [ ] `w12-10` `read` `+2` Week · Build a one-page cheat sheet of every concept from your own notes; skim Course Unit 12 [Metrics Monitoring](https://www.hellointerview.com/learn/courses/system-design/lesson/capstone/metrics-monitoring) ([Quiz](https://www.hellointerview.com/learn/courses/system-design/quiz/capstone/metrics-monitoring)) and [Incident Investigation Agent](https://www.hellointerview.com/learn/agentic-system-design/problem-breakdowns/incident-investigation-agent)
- [ ] `w12-11` `mock` `+20` Week · Two mocks this week (pair with Course Unit 12 [Hard Live Practice · Beta](https://www.hellointerview.com/learn/courses/system-design/checkpoint/hard))
- [ ] `w12-12` `career` `+2` Week · Build your tiered target list (DoorDash E4, Atlassian, Intuit, Uber, OCI, Walmart, Visa, Mastercard, Razorpay, PhonePe, Stripe) and review Hello Interview [Salary Negotiation](https://www.hellointerview.com/learn/salary-negotiation/introduction)
- [ ] `w12-13` `redraw` `+6` Sun · Redraw: Ad Click Aggregator, your week 9 design
- [ ] `w12-14` `review` `+0` Sun · Weekly review
- [ ] `w12-15` `boss` `+5` Sun · Boss problem
- [ ] `w12-16` `paper` `+2` Fri · Paper: [MyRocks](https://www.vldb.org/pvldb/vol13/p3217-matsunobu.pdf). Read it after Wednesday's LSM derivation and list every consequence of compaction you did not predict ‖ light: Skim the abstract and conclusion (15 minutes) and note two consequences of compaction
- [ ] `w12-17` `maths` `+1` Week · Bonus equation: a Snowflake-style ID and its per-node ceiling

### Week 13 · 25 to 31 Mar · Ready check

- [ ] `w13-01` `dsa` `+10` Week · Morning DSA, interview format
- [ ] `w13-02` `mock` `+10` Sat · Spend Hello Interview Live Practice Credit #2 (Senior bar): derive a wallet with a double-entry ledger as a full 45-minute voiced mock
- [ ] `w13-03` `mock` `+20` Week · Redo your 2 weakest designs from the scorecard as mocks
- [ ] `w13-04` `redraw` `+6` Sun · Redraw: Uber, FB News Feed
- [ ] `w13-05` `career` `+2` Week · Resume: lead with your Capstone checkout system (k6 latency/oversell metrics, failure-injection CI, OTel + MCP) and quantified engineering outcomes
- [ ] `w13-06` `career` `+2` Week · Ask for referrals at your target companies; research pay bands and know your number
- [ ] `w13-07` `review` `+0` Sun · Go through the readiness checklist
- [ ] `w13-08` `career` `+0` Sun · Target applications go out from Thu 1 Apr
- [ ] `w13-09` `paper` `+4` Fri · ★ Unseen-paper exam: [Aurora DSQL](https://arxiv.org/abs/2607.13276). Read it once. Then write one page: how it avoids coordination on reads, what it gives up (only write-write conflicts abort), whether your wallet write-skew example gets through, and how it differs from Spanner
- [ ] `w13-10` `paper` `+2` Sun · After Saturday's ledger mock, read [Jepsen's TigerBeetle analysis](https://jepsen.io/analyses/tigerbeetle-0.16.11). List what you got right, what you missed, and which of its guarantees you would not have thought to test
- [ ] `w13-11` `maths` `+1` Week · Bonus equation: prove the double-entry invariant

---

# Part 4 · Tracks

## DSA track
<!-- surface: weeks.dsa -->

With 750+ problems behind you, DSA is about speed and sharpness, not volume: about 6 problems a week.

| Weeks | Focus |
| --- | --- |
| 1 | Baseline: timed mixed mediums |
| 2 | Arrays, two pointers, sliding window, prefix sums |
| 3 | Binary search (including on the answer), heaps, intervals |
| 4 | Graphs: BFS, DFS, topological sort, Dijkstra, union-find |
| 5 | DP: 1D and 2D, knapsack, LIS, interval DP |
| 6 | Trees, tries, monotonic stack and queue |
| 7 to 9 | Mixed timed sets, 1 hard a week, company-tagged problems |
| 10 to 13 | Interview format: 2 problems in 45 min, explaining out loud |

- **Contests as mock tests.** A LeetCode contest every other weekend; record your rank. From week 6, alternate with a 75-minute mock online assessment of 2 to 3 medium-hard problems.
- **AI-fluency rep** once a week from week 6.
- **Reported problems** to solve in weeks 3 to 9: Distribute Coins in Binary Tree (979), Remove K Digits (402), Course Schedule II (210), Meeting Rooms II (253), subarrays with equal odd and even counts (prefix sums plus a hash map).

### The boss problem
<!-- surface: weeks.dsa -->

The boss problem is the week's one hard LeetCode problem, on Sunday. The daily mediums train speed. The boss trains staying with a problem you cannot see through yet, which is what a hard round and an assessment without AI feel like.

1. **Choose it on Saturday night (5 minutes).** A hard in the week's DSA focus, or one of the reported problems. In weeks 1 and 2 you pick freely. Write the title down so Sunday starts at once.
2. **The first hour has no hints.** Start the open-ended timer, then think, draw and try small cases. No editorial, no AI, no discussion tab. Being stuck is the training.
3. **After an hour, one hint at a time.** Take a hint about the idea, not the code (for example "think about a monotonic stack"), then give it 20 more minutes. Open the editorial last, and close it before you write the code.
4. **Afterwards, 10 minutes.** Write three lines in your own words: the pattern, the trick, and what you missed. Log it as a hard with its real minutes, and tick "without AI" only if you got no help from AI.
5. **Redo it in two weeks** if you needed a hint.

It earns +5, like any hard. It is not expected to fall every week: two honest hours and one hint is a good result. On a light day, read the problem and sketch an approach instead.

## Capstone: checkout for an online store
<!-- surface: weeks.capstone -->

One project, the checkout of an online store, that covers cloud, Docker, Kubernetes, HLD and LLD, and gives you failure stories interviewers ask for.

- **Scenario:** a buyer places an order. The system checks the cart, holds the stock, takes the payment, tells the store, and stays correct when a step fails, a message arrives twice, or a hundred buyers want the last item.
- **Language:** Go for the services; Java stays your LLD language.
- **Parts:** order API, inventory service, payment service, a mock payment provider, a webhook sender, Kafka, Postgres, Redis, a reconciliation job, an MCP tool server, a guardrailed agentic checkout endpoint, an automated eval runner.
- **Must-haves:** idempotency keys, price and product checks at checkout, quantity limits and delivery-area checks, stock reservations with a TTL, no overselling under concurrent orders, an order state machine with compensation, transactional outbox, signature checks and dedupe on the provider's webhooks, out-of-order event handling, signed outbound webhooks to the store, retries with backoff and a dead-letter queue, reconciliation across orders and payments and stock, MCP tool contracts for read/quote/cart, a deterministic policy guardrail that prevents an AI agent from bypassing price/inventory/idempotency checks, OpenTelemetry traces across both deterministic and LLM steps, an automated golden eval suite in CI, a k6 load test with a flash-sale oversell check, a failure-injection suite, CI/CD, deployment on Kubernetes.
- **Done means:** a public GitHub repo with a design doc, an architecture diagram, load-test and failure-injection findings, and a blog post on your site.
- **Cost guard:** build locally with Docker Compose and kind or k3d; use the cloud only for short sessions, with a billing alarm set on day one.

Flow: Client → Order API (Go) → Inventory service (reserves stock with a TTL) → Postgres (orders + outbox table) → outbox relay → Kafka (order events) → Payment service (consumes, retries, DLQ) → Mock PSP (charge; async webhooks back). The Order API checks the cart and idempotency keys (Redis) first. The provider's webhook confirms the order and commits the stock, or releases it. The webhook sender tells the store. A reconciliation job compares orders, payments and stock with the mock PSP.

## Mocks, stories and applying
<!-- surface: weeks.interview -->

Mocks: 1 in week 3 (warm-up), 1 in week 5 (checkpoint), 1 in week 8, 1 in week 10, then 2 a week until the applications go out.

- Peer mocks on [Aced, formerly Exponent](https://www.tryexponent.com/practice) (hosts Pramp; free monthly credits)
- Peer matching on [Codemia](https://codemia.io/) and [Practick](https://practick.io/) (free)
- Guided practice on [Hello Interview](https://www.hellointerview.com/practice/system-design)
- A friend or colleague, and an AI interviewer for extra HLD rehearsal

STAR stories (week 11):

1. An end-to-end payment/idempotency reliability problem you designed and verified
2. A concurrency or latency bottleneck you diagnosed with measurements and fixed
3. The Architecture RFC & Capstone checkout design trade-offs (from Week 1 & Week 10)
4. A failure-injection or production incident postmortem and the permanent guardrail you added
5. A technical trade-off or disagreement resolved with data, benchmarks, or a prototype
6. An ambiguous problem you framed, scoped cleanly, and shipped end-to-end

Applying: practice companies in week 10 (ask for the AI policy per round). Target list in week 12 from Indian fintech: payments infrastructure such as Razorpay, PhonePe, Juspay and BillDesk, and consumer finance such as Groww, Zerodha, Upstox and CRED. Ask NIT Durgapur batchmates and former colleagues for referrals. Target applications go out from Thu 1 Apr. Research pay bands and know your number before the hiring manager round.

## Readiness checklist
<!-- surface: progress.readiness -->

- [ ] `r-01` `ready` `+0` Week · 8 of your last 10 mediums solved in 25 min or less, without AI
- [ ] `r-02` `ready` `+0` Week · 12+ designs done through the full loop; any one deliverable in 45 min with trade-offs, cost and failure modes
- [ ] `r-03` `ready` `+0` Week · Your last 4 redraws from memory had no major misses
- [ ] `r-04` `ready` `+0` Week · You can derive a design you've never seen from the six forces, out loud, without notes
- [ ] `r-05` `ready` `+0` Week · 6+ LLD problems, the last 3 timed at 90 min with working code
- [ ] `r-06` `ready` `+0` Week · 6+ mock interviews, the last 2 rated hire or better
- [ ] `r-07` `ready` `+0` Week · Capstone deployed, with the design doc and README public
- [ ] `r-08` `ready` `+0` Week · 6 STAR stories written and rehearsed out loud

## Scorecard fields (one row per week, every Sunday)
<!-- surface: progress.scorecard -->

| Field | Type |
| --- | --- |
| Week | 1 to 13 |
| Points | computed |
| DSA solved, no AI | number |
| Avg medium time (min) | number |
| Design, self-score | 0 to 10 |
| What your redraws missed | text |
| LLD result | text |
| Mock or contest score | text |
| One fix for next week | text |

Weekly review questions: What did I finish? What was hardest, and why? What one thing changes next week?

---

# Part 5 · Design library
<!-- surface: library.designs -->

50 designs grouped by the lesson they teach. For Hello Interview designs, run Guided Practice directly in HI then mark attempted here to log 3 Decision Cards and schedule +7/+21 memory redraws. For `derive`-only India fintech and AI designs, use the local 6-step loop.

### Foundations: read scaling, IDs, blobs, geo

| ID | Design | Access | What it really teaches | Derive-it question | Week | Link |
| --- | --- | --- | --- | --- | --- | --- |
| bitly | Bitly | free | Read-heavy scaling, unique ID generation, caching, redirects | How short can codes be, and how do you keep them unique without one counter becoming the bottleneck? | 1 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly |
| dropbox | Dropbox | free | Large files: presigned URLs, chunking, sync | Why should file bytes never pass through your app servers? | 5 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/dropbox |
| yelp | Yelp | free | Geospatial indexing and search | Why can't a normal B-tree index answer "what's near me"? | Extra | https://www.hellointerview.com/learn/system-design/problem-breakdowns/yelp |
| local-delivery-service | Local Delivery Service | free | Proximity plus live inventory availability | How fresh must "in stock near you" be, and what does staleness cost? | Thu option 6 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/gopuff |
| s3-like-blob-store | S3-like blob store | derive | Multipart upload, a metadata service, durability, erasure coding | Where does 11 nines of durability actually come from, and what does the metadata service cost you? | Thu option 7 | |

### Correctness under contention: the core of fintech

| ID | Design | Access | What it really teaches | Derive-it question | Week | Link |
| --- | --- | --- | --- | --- | --- | --- |
| rate-limiter | Rate Limiter | free | Limiting algorithms, distributed counters, Redis | Why can a fixed window let through nearly double the limit at its edge, and how does a token bucket avoid it? | 3 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/distributed-rate-limiter |
| ticketmaster | Ticketmaster | free | Reservations with expiry, distributed locks | What happens when two people click the same seat in the same millisecond? | 4 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster |
| payment-system | Payment System | premium | Idempotency, state machines, webhooks, reconciliation | The provider charged the card, but your server crashed before saving. What now? | 6 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/payment-system |
| flash-sale | Flash Sale | premium | Inventory contention under extreme spikes | How do you sell 10,000 units to a million people in one minute without overselling? | 7 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/flash-sale |
| online-auction | Online Auction | premium | Ordering concurrent bids | Two bids arrive at the same moment on different servers. Who wins, and how do you know? | Thu option 7 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/online-auction |
| robinhood | Robinhood | premium | Orders against an external exchange | How do you show order status when the exchange, not you, is the source of truth? | Thu option 12 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/robinhood |
| distributed-auth-zanzibar | Distributed Auth & Permissions (OAuth2 + Zanzibar) | derive | OAuth2 PKCE, short-lived JWT + rotating refresh revocation, ReBAC graph ACLs, Zookie freshness | How do you guarantee a revoked group permission takes effect immediately at millions of checks per second? | Extra | |

### Real-time and messaging

| ID | Design | Access | What it really teaches | Derive-it question | Week | Link |
| --- | --- | --- | --- | --- | --- | --- |
| whatsapp | WhatsApp | free | WebSockets, delivery guarantees, offline users | How does a message reach a phone that was offline for three days, once, in order? | 8 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/whatsapp |
| fb-live-comments | FB Live Comments | free | Real-time fan-out, server-sent events, pub/sub | When are server-sent events enough, and when do you need WebSockets? | Thu option 8 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-live-comments |
| notification-system | Notification System | premium | Multi-channel delivery, retries, preferences | What happens to millions of queued messages when your SMS provider goes down? | Thu option 9 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/notification-system |
| online-offline-indicator | Online/offline indicator | derive | Heartbeats, TTLs, read amplification, and the cost of a cheap-looking feature | A heartbeat every 10 s from 10 million users is a million writes a second. How do you avoid writing at all? | Thu option 8 | |
| collaborative-editor-crdt | Collaborative Document Editor (OT vs. CRDTs) | derive | Operational Transformation vs CRDTs (Yjs/Automerge), WebSocket sync, cursor presence, offline merge | Two users edit the same paragraph offline and reconnect an hour later. How do both screens converge to the exact same document without losing keystrokes? | Extra | |

### Feeds and scaling reads

| ID | Design | Access | What it really teaches | Derive-it question | Week | Link |
| --- | --- | --- | --- | --- | --- | --- |
| fb-news-feed | FB News Feed | free | Fan-out on write vs on read, the celebrity problem | What breaks when one user has 50 million followers? | 10 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-news-feed |
| instagram | Instagram | premium | Feeds plus media plus read scaling | Where does the CDN's job end and your service's begin? | Extra | https://www.hellointerview.com/learn/system-design/problem-breakdowns/instagram |
| recommendation-engine | Recommendation engine | derive | Candidate generation then ranking, the offline and online split, feature freshness | Why are recommendations computed before the user asks, and which part cannot be? | Thu option 10 | |

### Counting and streams

| ID | Design | Access | What it really teaches | Derive-it question | Week | Link |
| --- | --- | --- | --- | --- | --- | --- |
| ad-click-aggregator | Ad Click Aggregator | free | Stream processing, dedupe, reconciliation | How do you count billions of clicks without double counting, and prove the totals to an advertiser? | 11 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/ad-click-aggregator |
| youtube-top-k | YouTube Top K | free | Streaming top-K, approximate counting | When is an approximate answer better than an exact one? | Thu option 11 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/top-k |
| metrics-monitoring | Metrics Monitoring | premium | Time series at very high write volume | Why don't metrics live in the same database as orders? | Extra | https://www.hellointerview.com/learn/system-design/problem-breakdowns/metrics-monitoring |
| observability-silent-failure-triage | Observability, Tracing & Silent-Failure Triage | derive | SLI/SLO error budgets, distributed tracing (OpenTelemetry), tail-based sampling, isolating silent drops without 5xx alerts | Payment success rate silently drops 3% with zero HTTP 5xx spikes. How does your telemetry pipeline isolate the culprit in under 5 minutes? | Extra | |

### Async work and pipelines

| ID | Design | Access | What it really teaches | Derive-it question | Week | Link |
| --- | --- | --- | --- | --- | --- | --- |
| job-scheduler | Job Scheduler | premium | Long-running tasks, leases, at-least-once execution | A worker dies halfway through a job. What happens to it? | Thu option 9 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/job-scheduler |
| web-crawler | Web Crawler | free | Queues, politeness, dedupe, fault tolerance | How do 1,000 workers avoid crawling the same page twice? | Thu option 7 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/web-crawler |
| youtube | YouTube | free | Upload pipeline, transcoding, CDN | Why can uploads be slow and async while playback must start fast? | Extra | https://www.hellointerview.com/learn/system-design/problem-breakdowns/youtube |
| leetcode | LeetCode | free | Running untrusted code safely, contest leaderboards | How do you run a stranger's code safely and still return a verdict in seconds? | Thu option 8 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/leetcode |
| price-tracking-service | Price Tracking Service | free | Scheduled scraping plus alerts | How do you check prices on millions of products without getting blocked? | Extra | https://www.hellointerview.com/learn/system-design/problem-breakdowns/camelcamelcamel |
| live-stream-with-cdn | Live stream with a CDN | derive | Segmenting, CDN fan-out, the latency-against-cost dial | Why is "live" about 10 s behind, and what would each second you remove cost? | Extra | |

### Search and geo at scale

| ID | Design | Access | What it really teaches | Derive-it question | Week | Link |
| --- | --- | --- | --- | --- | --- | --- |
| fb-post-search | FB Post Search | free | Inverted indexes, search at scale | Why can't you just run a LIKE query on Postgres? | Thu option 10 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-post-search |
| uber | Uber | free | Live location, proximity, matching under contention | Fifty riders want the same nearby driver. How do you give the driver to exactly one? | 12 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/uber |
| tinder | Tinder | free | Geo plus high-volume swipes plus match consistency | How do you detect a mutual like exactly once? | Extra | https://www.hellointerview.com/learn/system-design/problem-breakdowns/tinder |

### AI systems

| ID | Design | Access | What it really teaches | Derive-it question | Week | Link |
| --- | --- | --- | --- | --- | --- | --- |
| chatgpt | ChatGPT | premium | LLM serving, streamed responses, cost-aware rate limits | Where do you put the rate limit when one request can cost 100 times another? | 9 | https://www.hellointerview.com/learn/system-design/problem-breakdowns/chatgpt |
| deep-research-agent | Deep research agent at scale | derive | Agent orchestration, fan-out, per-request cost ceilings, partial results | One query becomes 200 tool calls. How do you cap cost and latency and still return something useful? | Thu option 9 | |
| enterprise-hybrid-rag | Enterprise Hybrid RAG Assistant | derive | Hybrid retrieval (BM25 + dense vectors), RRF, reranking, ACL permission filtering, citation grounding | How do you guarantee a RAG answer never leaks a document the caller cannot read, and cites the exact span it used? | Thu option 9 | |
| llm-gateway-semantic-cache | LLM Gateway and Semantic Cache | derive | Token-aware rate limiting, multi-provider failover, prompt caching, semantic caching, cost routing | One request costs 100 times another and providers throttle unpredictably. How do you route, cache and cap spend without breaking streaming? | Thu option 9 | |
| autonomous-pr-reviewer | Autonomous Code and PR Reviewer | derive | Repo context assembly, diff chunking, deterministic plus LLM guardrails, signal-to-noise suppression, offline evals | How do you stop an AI code reviewer from spamming 30 nitpicks while still catching real concurrency and security bugs? | Thu option 11 | |
| ai-eval-observability-pipeline | LLM Eval and Observability Pipeline | derive | Multi-step agent trace capture, async LLM-as-a-Judge scoring, CI regression gates, production drift alerts | Your prompt passes 5 manual tests but silently regresses on 15% of live traffic. How do you measure and gate quality automatically? | Extra | |

### Fintech designs you derive yourself

| ID | Design | Access | What it really teaches | Derive-it question | Week | Link |
| --- | --- | --- | --- | --- | --- | --- |
| payment-gateway-like-razorpay | Payment gateway like Razorpay | derive | Merchant API, routing to banks and UPI, callbacks, retries | Why does a gateway need its own payment state machine when the bank already has one? | 6 (if you skip Premium) | |
| upi-payment-flow | UPI payment flow | derive | State machines, bank callbacks, timeouts, pending states | A UPI payment has been "pending" for 3 minutes. What do you show the user, and when do you decide? | Thu option 6 | |
| agentic-checkout-gateway | Agentic checkout gateway | derive | AI agents calling commerce and payment APIs safely | Which decisions must never be left to the AI agent? | 9 (if you skip Premium) | |
| payout-system | Payout system | derive | Sending money to merchants, partial failures, retries | A bank accepted the payout but never confirmed it. Do you retry? | Thu option 10 | |
| real-time-fraud-detection | Real-time fraud detection | derive | Rules plus model scoring inside a latency budget | How do you score a payment in 50 ms when the model needs data from three systems? | Thu option 11 | |
| stock-order-system | Stock order system | derive | Low-latency queues, order matching, multiple exchanges | How do you keep a 10 ms budget, and what changes when you add a second exchange? | Thu option 12 | |
| reconciliation-and-merchant-settlement | Reconciliation and merchant settlement | derive | Matching your records with banks' records, mismatches | Your ledger and the bank's file disagree by one transaction. How do you find it, and who fixes it? | Thu option 12 | |
| wallet-with-a-double-entry-ledger | Wallet with a double-entry ledger | derive | Balances, immutability, audit trails | Why do ledgers never update a balance in place? | 13 | |
| subscription-billing-and-dunning | Subscription billing and dunning | derive | Scheduled charges, failed-payment retries, customer state | A card fails on renewal day. What happens over the next 14 days? | Extra | |
| payment-router-or-switch | Payment router or switch | derive | Choosing a provider per transaction | How do you route each payment to maximise the success rate? | Extra | |
| multi-region-active-active-ledger | Multi-Region Active-Active & Residency | derive | Active-passive vs active-active, RBI/GDPR write pinning, CRDTs vs consensus, regional failover | How do you survive an entire region loss while keeping financial data resident and consistent? | Extra | |

## Machine coding problems actually asked
<!-- surface: library.machine-coding -->

Design every one for change: a new eviction policy should be a new class, not a rewrite.

| Problem | Company | Week |
| --- | --- | --- |
| Thread-safe rate limiter with pluggable algorithms (Token Bucket, Sliding Window) | Atlassian / Razorpay | 2 |
| Thread-safe cache with pluggable eviction (LRU, LFU, FIFO) | Groww | 4 |
| To-do manager with analytics | PhonePe | 5 |
| Payment processing package from a long problem statement, with tests | CRED | 6 |
| Multilevel cache with LFU eviction | PhonePe | 7 |
| Distributed task scheduler, in-memory | Flipkart | 8 |
| In-memory relational database with indexes and constraints | Razorpay | 10 |
| Git-like version control system, with an AI assistant allowed | Razorpay | 11 |
| Music player with playlists and no-repeat shuffle | Groww | Extra |
| In-memory Pub-Sub / Message Broker (topics, consumer groups, async dispatch, DLQ) | PhonePe / Flipkart | Extra |
| Pluggable Discount & Coupon Rule Engine (Decorator / Chain of Responsibility) | Razorpay / Flipkart | Extra |

## Real systems to read after designing the related problem
<!-- surface: library.reading -->

- After Bitly and again after Payment System: [Stripe, Designing robust and predictable APIs with idempotency](https://stripe.com/blog/idempotency)
- After Flash Sale: [Shopify inventory reservations](https://www.hellointerview.com/learn/system-design/in-the-wild/shopify-inventory-reservations)
- After Flash Sale: [5 techniques Meta uses to scale a database to millions of clients](https://www.hellointerview.com/learn/system-design/in-the-wild/meta-zgateway-zippydb)
- After Job Scheduler and Ticketmaster: [ZooKeeper deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/zookeeper) (Premium)
- After Notification System and Flash Sale: [AWS, workload isolation using shuffle sharding](https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding)
- After Notification System: [How Razorpay's notification service handles increasing load](https://engineering.razorpay.com/how-razorpays-notification-service-handles-increasing-load-f787623a490f)
- After Ad Click Aggregator: [How Razorpay built real-time anomaly detection with Amazon MSK](https://aws.amazon.com/blogs/big-data/how-razorpay-built-real-time-anomaly-detection-with-amazon-msk/)
- After Payment System or the payment router: [Juspay Hyperswitch](https://github.com/juspay/hyperswitch)
- After Job Scheduler and WhatsApp: [Slack job queue](https://www.hellointerview.com/learn/system-design/in-the-wild/slack-job-queue) and [Discord message storage](https://www.hellointerview.com/learn/system-design/in-the-wild/discord-messages-scylladb)
- After WhatsApp and Cassandra: [Discord, how Discord stores trillions of messages](https://discord.com/blog/how-discord-stores-trillions-of-messages)
- After Rate Limiter and Sharding: [Stripe, online migrations at scale](https://stripe.com/blog/online-migrations)
- After FB News Feed: [Meta Engineering, TAO: the power of the graph](https://engineering.fb.com/2013/06/25/core-infra/tao-the-power-of-the-graph/)
- After Wallet with a double-entry ledger: [TigerBeetle architecture](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/ARCHITECTURE.md)

**About Premium (Active — 1-year pass).** Your Hello Interview Premium pass unlocks the full 59-lesson [System Design Course](https://www.hellointerview.com/learn/courses/system-design) (New to System Design track), [Guided Practice](https://www.hellointerview.com/practice), [Agentic System Design](https://www.hellointerview.com/learn/agentic-system-design/in-a-hurry/introduction), [Low-Level Design](https://www.hellointerview.com/learn/low-level-design/in-a-hurry/introduction), [AI-Enabled Coding](https://www.hellointerview.com/learn/ai-coding/overview/introduction), [Behavioral](https://www.hellointerview.com/learn/behavioral/course/why-the-behavioral-matters), and [Salary Negotiation](https://www.hellointerview.com/learn/salary-negotiation/introduction). Keep the golden rule: attempt every design cold before opening its breakdown, and save your 2 voiced Live Practice credits for Week 10 (Mid-Level) and Week 13 (Senior).

## Papers, one a week
<!-- surface: library.papers -->

A paper shows a real team's trade-off with the numbers attached, and no interview-prep site gives you that. Make paper reading a calm **10–15 minute daily habit** split into three light passes across the week (instead of one intimidating Friday-night block). In the plan it stays optional and the first thing dropped in an overloaded week: missing a week's paper costs nothing, while the steady habit compounds for years.

The papers form one argument, not twelve topics: measure before you add complexity (SIEVE), then **three answers to one question, how much consistency do you buy and what does it cost** (Spanner, then Dynamo, then, in week 13, Aurora DSQL), then who coordinates the coordinators (Chubby), an old trick in a new place (vLLM), why a heuristic works (IDF), approximation as a design tool (Flajolet and Martin), and an engine decision at scale (MyRocks). By March you can hold the Spanner, Dynamo and DSQL triangle in your head — alongside an AI-engineering and resilience shelf (*How Complex Systems Fail*, *Scaling Memcache at Facebook*, original *RAG*, *The Tail at Scale*, *Lost in the Middle*, *ReAct*, *Building Effective Agents*, and *LLM-as-a-Judge*). A paper never lands after the Saturday design that covers the same system, because that would spoil your cold attempt. **Week 13 is an exam:** a paper you have never seen, read once, and critiqued with only the vocabulary you built.

### How to read one in 45 minutes
<!-- surface: library.papers -->

Read each paper in **three short steps** (10–15 minutes per step, spread across the week — or in one 45-minute Friday block if you prefer):

1. **Step 1 · 10 min (Skim).** Read only the title, intro, headings, and conclusion. Understand what problem the paper solves.
2. **Step 2 · 15 min (Trade-off & Number).** Read the main sections; skip proofs. Hunt for the core trade-off and its key number, then write it as a Decision Card.
3. **Step 3 · 10 min (3-Line Takeaway).** Write 3 short lines in your own words: what problem it solves, its biggest trade-off, and where you would use or avoid it at work.
4. **Starred papers only.** Redraw the system from memory and explain it out loud in 5 minutes.

If pass 2 loses you, abandon the paper. A paper you quit is a correctly priced decision, not a failure.

### The schedule
<!-- surface: library.papers -->

★ marks the three starred papers, which get the third pass. **The number to find** is what to put on your decision card. Each was found in the paper, but confirm it yourself as you read: finding it is the exercise. A row with no task is on the shelf, with the week it fits best.

| Task | Wk | Paper | Link | Length | Why this week | The number to find | Anchor |
| --- | --- | --- | --- | --- | --- | --- | --- |
| w04-14 | 4 | SIEVE is Simpler than LRU | https://junchengyang.com/publication/nsdi24-SIEVE.pdf | about 16 pages with references | Read it the night before the eviction machine-coding problem, then add SIEVE as a fourth policy behind the same interface. It needs only a FIFO queue, one "hand" pointer and one visited bit per object | 1,559 traces; about 21% lower miss ratio than LRU on a large CDN cache; about twice the throughput of an optimised 16-thread LRU | |
| w06-16 | 6 | Spanner | https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf | 14 pages | Your Monday task asks what a payment system gives up in a partition. Spanner refuses to give anything up and shows the bill | TrueTime ε is about 4 ms most of the time; read-write transactions about 14 ms; two-phase commit grows from about 17 ms with 1 participant to about 43 ms with 50 and about 150 ms with 200 | ★ |
| w07-16 | 7 | Dynamo | https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf | 16 pages | The source of Thursday's R + W > N maths. Read it the week after Spanner on purpose: it is the opposite philosophy | (N, R, W) = (3, 2, 2) is the common configuration; the 99.9th percentile latency is around 200 ms, an order of magnitude above the average | ★ |
| w08-17 | 8 | Chubby | https://static.googleusercontent.com/media/research.google.com/en//archive/chubby-osdi06.pdf | about 16 pages | The same week as the leader-election task. Why Google built a lock service instead of giving everyone a Paxos library. It introduces **sequencers**, which are fencing tokens, so it is the primary source for the point Kleppmann makes | Why coarse-grained locks, held for hours or days? Find the sequencer and say what it protects against | ★ |
| w09-15 | 9 | vLLM and PagedAttention | https://arxiv.org/abs/2309.06180 | SOSP 2023 | Your ChatGPT design asks why one request can cost 100 times another; this is the memory-management answer, borrowed from operating-system paging | 2 to 4 times the throughput of FasterTransformer and Orca at the same latency | |
| w10-17 | 10 | Understanding Inverse Document Frequency | https://www.staff.city.ac.uk/~sbrp622/idfpapers/Robertson_idf_JDoc.pdf | about 18 pages | Monday's task asks why search is a separate system; this asks why the standard ranking heuristic works at all | Robertson rejects the information-theory and Zipf arguments and accepts the relevance-weighting one. Moderately mathematical, not heavy | |
| w11-16 | 11 | Probabilistic Counting Algorithms (Flajolet and Martin) | https://algo.inria.fr/flajolet/Publications/src/FlMa85.pdf | 28 pages: read sections 1 to 3 only | The origin of HyperLogLog. The rest is analysis you can skip. Try to invent the trick before Section 2 | Standard error is about 0.78/√m: with 64 bitmaps, roughly 10% | |
| w12-16 | 12 | MyRocks | https://www.vldb.org/pvldb/vol13/p3217-matsunobu.pdf | 14 pages | The same week as the LSM derivation. You derive an engine on paper, then see what moving a social graph onto one cost and bought | Roughly 62% smaller than compressed InnoDB; about 75% fewer bytes written to flash. Why did the bottleneck shift from IOPS to capacity? | |
| w13-09 | 13 | Aurora DSQL: Scalable, Multi-Region OLTP | https://arxiv.org/abs/2607.13276 | 9 sections (Brooker et al., AWS, July 2026) | An exam, not a lesson. It forces everything you built to work together: snapshot isolation, two-phase commit, optimistic concurrency, clocks. Marc Brooker's [design posts](https://brooker.co.za/blog/2024/12/04/inside-dsql.html) from Dec 2024 explain the same system, for after the exam | Coordination-free reads via MVCC and precision clocks; optimistic writes; about 7.4 ms p99 single-region commit; only write-write conflicts abort | ★ |
| w13-10 | 13 | Jepsen: TigerBeetle 0.16.11 | https://jepsen.io/analyses/tigerbeetle-0.16.11 | a report, not a paper | Your wallet ledger, checked against a real system: double-entry accounts and transfers, strong serializability, deterministic simulation, recovery from disk corruption. Read it after Saturday's ledger mock, never before | Jepsen found 7 crashes and 2 safety issues, and said it appeared to meet its promise of strong serializability from 0.16.30 | |
| — | 1 | How Complex Systems Fail | https://how.complexsystems.fail/ | 5 pages (Richard I. Cook) | Essential 15-minute read for thinking like a Staff engineer and experienced manager: why complex systems and AI pipelines always run in degraded mode | 18 short theses: complex systems are intrinsically hazardous, safety is an active achievement, and catastrophe requires multiple small failures aligning | |
| — | 2 | A Critique of ANSI SQL Isolation Levels | https://arxiv.org/abs/cs/0701157 | 10 pages (Berenson et al., SIGMOD 1995) | Pairs with Postgres (w02-05) and isolation levels (w02-08): proves why the ANSI SQL standard misses lost updates and write skew, and defines Snapshot Isolation vs Serializable for money and inventory systems | Snapshot Isolation prevents dirty, non-repeatable and phantom reads but still allows write skew (two concurrent transactions reading overlapping sets and writing disjoint rows) | |
| — | 4 | Scaling Memcache at Facebook | https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala | 14 pages (USENIX NSDI 2013) | Pairs with Caching (w04-02) and Redis (w04-03): production leases, thundering-herd mitigation, regional pools and stale-set protection at billions of RPS | Leases bound stale sets and cut thundering-herd DB queries by orders of magnitude across regional pools | |
| — | 5 | Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks | https://arxiv.org/abs/2005.11401 | 19 pages (Lewis et al., NeurIPS 2020) | The original RAG paper pairing parametric model memory with non-parametric dense retrieval (pairs with w05-14 Hybrid RAG) | RAG-Sequence and RAG-Token match or beat parametric-only models on open-domain QA while letting knowledge update by swapping the index without retraining | |
| — | 6 | Making Retries Safe with Idempotent APIs | https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ | 12-min engineering paper (AWS Builders' Library) | Pairs with Payment System (w06-07): the production blueprint for idempotency tokens, payload fingerprinting, atomic state transitions and expiry windows so retries never double-charge | Store the idempotency key and request hash in the same database transaction as the state mutation, returning the cached response on replay and rejecting mismatched payloads | |
| — | 6 | Zanzibar: Google's Consistent, Global Authorization System | https://www.usenix.org/conference/atc19/presentation/pang | 14 pages (Pang et al., USENIX ATC 2019) | Pairs with AuthN/AuthZ (w06-18) and Enterprise Hybrid RAG: how Google unifies ReBAC permissions across Drive, YouTube and Cloud with bounded staleness via Zookies | Trillions of ACLs, millions of QPS, under 10 ms p95 latency and 99.999% availability using Zookies backed by Spanner TrueTime | |
| — | 7 | Timeouts, Retries, and Backoff with Jitter | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | 15-min engineering paper (Marc Brooker, AWS Builders' Library) | Pairs with Flash Sale (w07-07) and Circuit Breakers (w07-14): the concrete decision rules for timeout budgets, jittered backoff and retry-budget caps across microservices and LLM calls | Unjittered retries synchronize into metastable overload; full jitter spreads load evenly and capping retries at ~10% of steady traffic stops retry amplification | |
| — | 9 | The Tail at Scale | https://research.google/pubs/the-tail-at-scale/ | 8 pages (Jeff Dean & Luiz Barroso, CACM 2013) | The primary source behind week 9's fan-out tail-latency maths (w09-06) and hedged-request equation (eq-09), directly governing multi-step AI agent SLOs | With 1% slow sub-requests across 100 servers, 63% of user requests are slow; hedged requests after the 95th percentile cut 99.9th latency from 1,800 ms to 74 ms for ~2% extra load | |
| — | 10 | Simple Testing Can Prevent Most Critical Failures | https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan | 16 pages (Yuan et al., OSDI 2014) | A Staff engineer and manager's decision anchor for where to invest reliability effort: empirical study of 198 catastrophic failures across Cassandra, HBase, HDFS and Redis | 92% of catastrophic distributed-system failures came from incorrect handling of non-fatal errors (empty catch blocks, stale error paths), and 77% were reproducible with a 3-node test | |
| — | 12 | Choose Boring Technology | https://mcfunley.com/choose-boring-technology | 12-min architecture essay (Dan McKinley) | The classic Staff/VP decision framework ("innovation tokens"): how to defend pragmatic Postgres/Redis choices in system design interviews and RFCs instead of chasing resume-driven complexity | Every team gets roughly three innovation tokens; spend them only where novelty creates core product differentiation, and keep every other layer boring with known failure modes | |
| — | 1 | Web Search for a Planet: The Google Cluster Architecture | https://storage.googleapis.com/gweb-research2023-media/pubtools/4448.pdf | a short magazine article | A gentle first paper beside Numbers to Know: the argument for commodity hardware plus replication, with the cost reasoning | A cluster of more than 15,000 commodity PCs: what do they say they gain against fewer, bigger servers? | |
| w03-11 | 3 | Designing Access Methods: The RUM Conjecture | https://openproceedings.org/2016/conf/edbt/paper-12.pdf | 6 pages | It answers the indexing why-question properly, and it is short. Bound two of read, update and memory overhead, and the third is bounded from below | Where do the B-tree, the LSM tree and the Bloom filter sit in the conjecture? | |
| w05-12 | 5 | Kora: A Cloud-Native Event Streaming Platform for Kafka | https://vldb.org/pvldb/vol16/p3822-povzner.pdf | 13 pages | The Kafka task, run as a multi-tenant service. Cells restrict each tenant to a few brokers: blast-radius thinking you will reuse in week 7 | A 24-broker cluster with 6-broker cells ran at 53% load against 73% without cells; the 99.99% multi-zone SLA | |
| — | 5 | Lost in the Middle: How Language Models Use Long Contexts | https://arxiv.org/abs/2307.03172 | 18 pages (Liu et al., TACL 2024) | Pairs with Hybrid RAG (w05-14): proves why dumping 20 retrieved docs into a prompt degrades accuracy when the answer sits in the middle | U-shaped accuracy curve: over 20 percentage points lost when the key document moves from the start or end into the middle of 20 retrieved passages | |
| — | 8 | ReAct: Synergizing Reasoning and Acting in Language Models | https://arxiv.org/abs/2210.03629 | 15 pages (Yao et al., ICLR 2023) | The origin of the Reason, Act, Observe agent loop before frameworks wrapped it | Interleaving reasoning traces with environment actions cuts hallucination on multi-hop QA compared to chain-of-thought alone | |
| — | 9 | Building Effective Agents | https://www.anthropic.com/engineering/building-effective-agents | Engineering blueprint (Anthropic) | The clearest production taxonomy of workflows (chaining, routing, parallelization, evaluator-optimizer) versus autonomous agents | Start with the simplest composable pattern; reserve autonomous agent loops for open-ended problems whose step count cannot be hardcoded | |
| — | 9 | Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena | https://arxiv.org/abs/2306.05685 | 16 pages (Zheng et al., NeurIPS 2023) | Pairs with Probabilistic Evals (w09-17): shows when an LLM judge matches humans and names the three biases you must control | Strong LLM judges reach over 80% agreement with human preferences (matching human-to-human agreement), but suffer position, verbosity and self-enhancement biases | |

### Alternates, if one does not grip you
<!-- surface: library.papers -->

Quit and switch: do not push through. These are on Arpit Bhayani's list, but his shelf links are private files, so search the title; most are on the authors' sites.

| Instead of | Try | Because |
| --- | --- | --- |
| Spanner | Epoxy: ACID Transactions Across Diverse Data Stores | Your actual problem: one transaction across Postgres, Kafka and a provider |
| Dynamo | Millions of Tiny Databases | The best paper on blast radius, and it pairs with the hot-shard task |
| Chubby | Firecracker, or The Bloom Paradox | Firecracker is how you would run untrusted code, that week's LeetCode option |
| IDF | Zanzibar | Permissions at commerce scale: the core ReBAC blueprint behind modern multi-tenant ACLs |
| Flajolet and Martin | Isolation Forest, or Gorilla | Isolation Forest is the algorithm behind the fraud-detection design you derive |
| vLLM | Lost in the Middle (TACL 2023) | About long-context agents: models do worst when the relevant fact sits in the middle of a long context |

### One honest warning
<!-- surface: library.papers -->

Arpit reads a paper a week because it is his craft and he has done it for years. You have interviews in March and 15 hours a week. If a paper ever competes with a mock, a machine-coding problem or the capstone, the paper loses. The goal is not to match his shelf. It is that by March you have read eleven papers properly, can hold Spanner, Dynamo and DSQL against each other, and have a decision card for each. Almost no SDE-2 candidate can say that.

## Equation bank: derive it on paper
<!-- surface: library.equations -->

The Thursday equation is the part of this plan that fits how you learn best, so there are more of them, every one tied to a design, task or paper you are already doing that week. **Every derivation hides its answer** until you have tried. The routine is the same each time: write down the shape you expect before you calculate, derive it on paper, reveal the check value, and if you are off by more than 5%, find the error. That last step is the learning; do not skip it by copying the answer.

- **Bonus equation** (+1, 15 minutes, any day, skippable): one in most weeks, always tied to what you are reading or designing. There are none in the first two weeks.
- **The shelf** (optional, unscored): 25 more, each with its best week. Use one on a day you want a win. Tick it when you have done it.
- **These are models, not measurements.** Three are simplified on purpose (balls in bins, two followers, independent failures). Say which assumption you are making out loud, because that is exactly what a good interviewer probes.

### Bonus equations
<!-- surface: library.equations -->

| ID | Wk | Name | Equation | Setup and what to derive | Check (derive first) | Tied to | Task |
| --- | --- | --- | --- | --- | --- | --- | --- |
| eq-03 | 3 | Virtual nodes and load spread | $\sigma_{\text{load}} \approx \dfrac{1}{\sqrt{V}}$ | With V virtual nodes per server, load is roughly balls in bins. How many virtual nodes get the load spread below 5%? Below 1%? | V = 400 for 5%; V = 10,000 for 1%. A model, not a guarantee: check it against a quick simulation | Consistent hashing (w03-03, w03-04) | w03-12 |
| eq-04 | 4 | Zipf hit ratio | $\text{hit ratio} = \dfrac{H(m)}{H(N)}, \quad H(n) = \sum_{i=1}^{n} \dfrac{1}{i}$ | Keys follow a Zipf distribution (exponent 1) over N = 1,000,000. If you cache only the top 0.1%, 1% or 10% of the keys, what fraction of requests hit? | 52%, 68% and 84%. Use H(n) ≈ ln n + 0.577 to do it by hand | Caching (w04-02) and the SIEVE paper (w04-14) | w04-15 |
| eq-05 | 5 | Kafka partitions | $\text{partitions} \ge \max\!\left(\dfrac{t}{p}, \dfrac{t}{c}\right)$ | A topic must carry t = 100 MB/s. One partition produces at most p = 10 MB/s and one consumer reads at most c = 5 MB/s. How many partitions? Why must you also think about future growth before you pick one? | max(10, 20) = 20 partitions | Kafka (w05-02) and the Kora paper (on the shelf) | w05-13 |
| eq-06 | 6 | Spanner commit wait | $\text{commit wait} \ge 2\varepsilon$ | Spanner makes a transaction wait until its timestamp is guaranteed to be in the past. With ε = 4 ms, how long is the wait? If a row's lock is held through that wait, how many commits a second can one hot row take? Verify the lock claim in section 4.2.1 of the paper | a wait of about 8 ms, so a hot-row ceiling of about 125 commits a second. The paper confirms the 2ε wait; the lock part is for you to check | Spanner (w06-16) | w06-17 |
| eq-07 | 7 | Shuffle-sharding combinations | $\text{shards} = \dbinom{n}{k}$ | Route 53 style shuffle sharding: 8 workers with shards of 2, then 2,048 workers with shards of 4. How many distinct shards? What is the chance two random customers share all their workers, and at least one? | C(8,2) = 28; C(2048,4) = 730,862,190,080 (the "730 billion"); two customers share all four with probability 1.4 × 10⁻¹² and at least one with probability 0.78% | Hot shards (w07-15) and AWS on shuffle sharding | w07-17 |
| eq-08 | 8 | Raft split vote | $P(\text{split}) = 1 - \left(1 - \dfrac{\delta}{W}\right)^{2}$ | Raft followers pick election timeouts uniformly in a window of width W = 150 ms (the paper uses 150 to 300 ms). If two time out within δ = 10 ms of each other, the votes can split. What is the chance? Why does widening the window help? | about 12.9% for two followers, and 24.9% if δ = 20 ms. A simplified model of the paper's randomisation argument | Leader election (w08-15) and Chubby (w08-17) | w08-18 |
| eq-09 | 9 | Hedged requests | $P(\text{both slow}) = p^{2}$ | Each request is slow with probability 1%. You send a second "hedge" request only after the first has been outstanding longer than the 95th percentile. What is the chance both are slow? How much extra load do you add? | 0.01² = 0.0001, and about 5% extra load. In the Tail at Scale benchmark, a hedge after 10 ms cut the 99.9th percentile of a 1,000-value read from 1,800 ms to 74 ms for 2% more requests | Tail latency (w09-06) and vLLM (w09-15) | w09-16 |
| eq-10 | 10 | Kingman's formula | $E[W_q] \approx \dfrac{\rho}{1-\rho} \cdot \dfrac{c_a^{2} + c_s^{2}}{2} \cdot \tau$ | At ρ = 0.9 with Poisson arrivals (c_a² = 1), compare steady service times (c_s² = 0), exponential (c_s² = 1) and bursty (c_s² = 4). Express each in multiples of the mean service time τ | 4.5τ, 9τ and 22.5τ. Variance in service time matters as much as utilisation | Queueing (w10-06) | w10-18 |
| eq-11 | 11 | HyperLogLog accuracy | $\text{standard error} \approx \dfrac{1.04}{\sqrt{m}}$ | HyperLogLog with m registers. What accuracy does m = 16,384 give, and how many bytes at 6 bits per register? The original paper uses m = 2,048 with 5-bit registers: what does that give? | m = 16,384: 0.81% in 12,288 bytes. m = 2,048: 2.3% in 1,280 bytes (the paper rounds to "about 2% in 1.5 kB") | Flajolet and Martin (w11-16) and the HyperLogLog paper | w11-17 |
| eq-13 | 13 | Double-entry invariant | $\sum \text{debits} - \sum \text{credits} = 0$ | Prove that if every journal entry is balanced, then after any sequence of entries, in any order, the books balance. Then say which two failure modes would break it in a real system | Induction on the number of entries. The two breakers: a partial write (an entry half applied, so atomicity) and an unbalanced entry slipping past validation | The wallet ledger mock (w13-02) and the TigerBeetle report (w13-10) | w13-11 |
| eq-20 | 12 | Snowflake ID ceiling | $\text{IDs per ms per node} = 2^{12}$ | A Snowflake-style ID has 41 bits of milliseconds, 10 bits of machine and 12 bits of sequence. Work out the per-node ceiling a second, the number of machines, and how long before the timestamp wraps | 4,096 a millisecond, so 4,096,000 a second per node; 1,024 machines; 2^41 ms is about 69.7 years | Distributed IDs, from Bitly (w01-11), and the storage-engines task (w12-04) | w12-17 |

### The shelf
<!-- surface: library.equations -->

| ID | Best wk | Name | Equation | Setup and what to derive | Check (derive first) | Tied to |
| --- | --- | --- | --- | --- | --- | --- |
| eq-01 | 1 | Requests per second | $\text{rps} = \dfrac{\text{requests per day}}{86{,}400}$ | 1 billion requests a day, evenly spread, then with a 3x peak. Why is "about 10^5 seconds in a day" the most useful number in system design? | about 11,574 a second on average; about 34,700 at a 3x peak | Numbers to Know (w01-05) |
| eq-02 | 2 | LSM levels and read cost | $L = \left\lceil \log_T\!\left(\dfrac{\text{data}}{\text{memtable}}\right) \right\rceil$ | An LSM tree with size ratio T = 10, a 64 MB memtable and 1 TB of data: how many levels? Then, with a 1% Bloom-filter false-positive rate per level, how many wasted disk reads does a missing key cost on average, with and without the filters? | log10(10^12 / 64 × 10^6) is about 4.2, so 5 levels; wasted reads are about 5 × 0.01 = 0.05 with filters against about 5 without | The RUM paper (on the shelf) and the LSM derivation (w12-04) |
| eq-12 | 7 | Durability: copies against erasure coding | $P(\text{loss}) = \sum_{k > m} \dbinom{n}{k}\, q^{k} (1-q)^{n-k}$ | An S3-like store: each shard fails at a 2% annual rate and is repaired in one day. Compare 3x replication (lost only if all 3 fail in a window) with erasure coding of 14 shards that tolerates 4 losses. Chance of loss per year? | 3x replication: about 6 × 10⁻¹¹ a year (roughly 10 nines). 14 shards, tolerating 4: about 3.6 × 10⁻¹⁶ (over 15 nines). Both assume independent failures, and correlated failures dominate real losses: that is the real answer to where 11 nines come from | The S3-like blob store design and replication (w07-14) |
| eq-14 | 7 | Availability of replicas | $A_{2\text{ of }3} = 3a^{2}(1-a) + a^{3}$ | Three replicas, each 99.9% available and independent. Compare "any one is enough", "any two are needed", and three dependencies in a series | 99.9999999%; 99.9997%; 99.7%. "Any two" costs about three and a half nines against "any one" | Replication (w07-14) |
| eq-15 | 8 | Heartbeat timeout | $T = \mu \ln\!\left(\dfrac{1}{P}\right)$ | Heartbeat delays are exponential with mean μ. What timeout T makes a false "node is dead" verdict happen with probability 10⁻⁶? 10⁻⁹? | T = 13.8μ and T = 20.7μ. Each extra nine of confidence costs about 2.3μ of waiting | Leader election (w08-15) and the online/offline indicator design |
| eq-17 | 9 | One queue or many | $W_q = \dfrac{C(c, A)}{c\mu - \lambda}, \quad A = \dfrac{\lambda}{\mu}$ | At 80% utilisation and a mean service time of 1, compare one shared queue feeding c servers with c independent queues, for c = 2, 4 and 8. Why does least-connections beat round-robin? | Separate queues wait 4.0 each. A shared queue waits 1.78 (c = 2), 0.75 (c = 4) and 0.29 (c = 8): 2.2, 5.4 and 14 times better | Load balancers (w09-14) |
| eq-16 | 10 | Universal scalability law | $C(N) = \dfrac{N}{1 + \alpha(N-1) + \beta N(N-1)}, \quad N^{*} = \sqrt{\dfrac{1-\alpha}{\beta}}$ | Derive N*, the point where more workers reduce throughput. With α = 0.05 and β = 0.001, find N*, C(16) and C(64), and compare Amdahl's ceiling (β = 0) | N* = 30.8 with C(N*) ≈ 9.04; C(16) ≈ 8.04; C(64) ≈ 7.82; Amdahl's ceiling is 1/α = 20. C(64) < C(16): you added 48 workers and got slower | Connection pools (w04-13) |
| eq-18 | 4 | Busy connections | $\text{busy} = \lambda \cdot W_{\text{db}}$ | Postgres allows 100 connections. 20 pods each hold a pool of 20. Compute the overcommit. Then at 2,000 queries a second and 5 ms each, how many connections are truly busy, and how many do you provision at 70% utilisation? | 400 against 100, 4 times over; 10 busy; about 14 provisioned. Your 400 are almost all idle | Connection pools (w04-13) |
| eq-19 | 3 | Token bucket against fixed window | $\text{most in any window of length } t = b + r\,t$ | A token bucket with a bucket of b = 100 and a refill of r = 10 a second. The most requests it can pass in 1 s, and in 60 s? Then a fixed window limit of 600 a minute: the most it can pass across a boundary in a 60 s span? | 110 and 700. The fixed window can pass 1,200 in a 60 s span straddling the boundary: nearly double. This is the design's own derive-it question | The rate limiter design (w03-05) |
| eq-21 | 6 | Trying providers in turn | $P(\text{success}) = 1 - \prod_i (1 - p_i)$ | Your payment router tries three providers in turn, succeeding 92%, 90% and 85% of the time. What is the combined success rate? Which assumption makes this number lie during a bank-wide outage? | 99.88%. It assumes the providers fail independently; during a shared upstream outage they fail together, so the real figure is worse | The payment router and the Payment System design (w06-07) |
| eq-22 | 13 | Loan EMI | $\text{EMI} = \dfrac{P\, r\,(1+r)^{n}}{(1+r)^{n} - 1}$ | A ₹1,00,000 loan at 12% a year, reducing balance, over 12 months (r = 1% a month). The EMI, the total paid and the interest. Why should money never be held in floating point? | ₹8,884.88 a month; ₹1,06,618.55 in total; ₹6,618.55 interest. Hold money as integer paise or fixed-point decimals, never floats | The lending side of Indian fintech, and the wallet ledger mock (w13-02) |
| eq-23 | 9 | KV-cache memory per request | $\text{KV bytes} = 2 \cdot L \cdot n_{\text{kv}} \cdot d_{\text{head}} \cdot S \cdot b$ | A 70B-class GQA model has L = 80 layers, n_kv = 8 KV heads, d_head = 128, FP16 (b = 2 bytes). Compute KV-cache size for one request at S = 32,768 tokens. How many concurrent requests fit in 40 GB of free GPU VRAM? | 2 × 80 × 8 × 128 × 32,768 × 2 ≈ 10.7 GB per request, so at most 3 concurrent 32k-token requests fit in 40 GB VRAM. That is why PagedAttention and GQA exist | vLLM (w09-15) and inference economics (w10-19) |
| eq-24 | 9 | Prompt-cache cost saving | $\text{cost} = \dfrac{T_{\text{in}}(1 - h + h c) p_{\text{in}} + T_{\text{out}} p_{\text{out}}}{10^{6}}$ | An agent handles 100,000 turns a day with T_in = 8,000 input tokens ($3/M) and T_out = 500 output tokens ($15/M). Compare daily cost with no caching (h = 0) against an 80% prefix-cache hit rate (h = 0.8) priced at c = 0.1× | No cache: $2,400 input + $750 output = $3,150/day. With 80% cache hit: $672 input + $750 output = $1,422/day — a 55% daily bill drop | Context engineering (w08-19) and LLM gateway |
| eq-25 | 1 | Birthday paradox for distributed IDs | $P(\text{collision}) \approx 1 - e^{-k^{2}/(2N)}$ | Compare 64-bit random IDs ($N = 2^{64}$) against UUIDv4 ($N = 2^{122}$). Roughly how many IDs k produce a 1% chance of collision? A 50% chance? | Using $k \approx \sqrt{2N \ln(1/(1-p))}$: 64-bit hits 1% at ~610M IDs and 50% at ~5.1B IDs; UUIDv4 needs ~10^17 IDs for 1%. That is why random 64-bit IDs are unsafe without coordination | Distributed IDs (w01-12) and Bitly (w01-11) |
| eq-26 | 2 | B-tree vs LSM write amplification | $\text{WA}_{\text{B-tree}} = \dfrac{P_{\text{page}}}{S_{\text{row}}}, \quad \text{WA}_{\text{LSM}} \approx T \cdot L$ | Updating a single 100 B row in a 4 KB B-tree page vs a leveled LSM tree with size ratio T = 10 and L = 4 levels (ignoring WAL). Compare byte amplification per logical write | B-tree: 4,096 / 100 ≈ 41× (random page rewrite, or 100% if full-page image logged). Leveled LSM: ~T × L / 2 to T × L ≈ 20× to 40× sequential across compactions — sequential I/O makes LSM win writes | Database indexing (w02-03) and storage engines (w12-04) |
| eq-27 | 3 | Online migration backfill window | $t_{\text{backfill}} = \dfrac{N_{\text{rows}}}{R_{\text{backfill}}}$ | A Postgres primary handles 15k writes/s peak, serves 10k live writes/s, and you cap total load at 80% (12k/s). How long to backfill 500M rows? What happens if live traffic rises to 14k/s? | Budget = 2,000 rows/s → 500M / 2,000 = 250,000 s ≈ 69.4 hours (~2.9 days). At 14k/s live, throttled backfill pauses entirely so migrations must be resumable and checkpointed | Zero-downtime migrations (w03-13) |
| eq-28 | 4 | Cache stampede & XFetch early refresh | $t_{\text{now}} - \Delta \beta \ln(\text{rand}) \ge t_{\text{expiry}}$ | A hot key gets 5,000 RPS and takes Δ = 200 ms to recompute from Postgres. How many redundant DB queries fire if TTL expires cold? With XFetch (β = 1), why does only one caller typically recompute early? | Cold expiry: 5,000 × 0.2 = 1,000 simultaneous DB queries! With XFetch, $-\Delta \beta \ln(\text{rand})$ grows exponentially near expiry so the earliest unlucky request refreshes the cache while others keep reading the live value | Caching (w04-02) and Scaling Memcache |
| eq-29 | 5 | TCP Bandwidth-Delay Product | $\text{BDP} = B \times \text{RTT}$ | Compute BDP for a 10 Gbps cross-continent link with 120 ms RTT. If the sender only uses a 64 KB TCP receive window, what is the maximum achievable throughput regardless of link speed? | BDP = (10 × 10⁹ / 8) × 0.12 = 150 MB in flight. With a 64 KB window: 65,536 × 8 / 0.12 ≈ 4.37 Mbps — just 0.04% of the 10 Gbps pipe! That is why TCP window scaling and regional replication matter | Networking (w01-07) and Kafka replication (w05-02) |
| eq-30 | 6 | Full-jitter exponential backoff spread | $E[\text{wait}_k] = \dfrac{\min(C,\, b \cdot 2^{k})}{2}$ | 10,000 clients fail simultaneously with base b = 100 ms and cap C = 6.4 s. Compare arrival rate on retry k = 4 with plain exponential backoff versus full jitter. When does wait saturate? | Plain backoff: all 10,000 hit in one spike at t = 1.6 s. Full jitter: uniform over [0, 1.6 s] → ~6,250 req/s smoothed with mean 0.8 s. Cap C hits at k = 6 (100 × 64 = 6,400 ms) | Circuit breakers and retries (w06-15) |
| eq-31 | 7 | Raft quorum availability: 3 vs 5 nodes | $A_{q\text{ of }N} = \sum_{k=q}^{N} \dbinom{N}{k} a^{k}(1-a)^{N-k}$ | Each node has availability a = 0.99 independently. Compute majority quorum availability for N = 3 (q = 2) and N = 5 (q = 3). What write-latency price do you pay for 5 nodes? | N = 3: 3(0.99²)(0.01) + 0.99³ ≈ 99.97% (~2.6 h/yr down). N = 5: 10(0.99³)(0.01²) + 5(0.99⁴)(0.01) + 0.99⁵ ≈ 99.999% (~5.2 min/yr down). Writes wait for the 3rd-fastest node instead of 2nd-fastest | Leader election (w08-15) and multi-region consensus (w07-18) |
| eq-32 | 8 | Bloom filter optimal hash count proof | $k^{*} = \dfrac{m}{n}\ln 2, \quad p \approx (0.6185)^{m/n}$ | Starting from $p \approx (1 - e^{-kn/m})^k$, differentiate $\ln p$ with respect to k to derive $k^*$. How many extra bits per item cut the false-positive rate by 10×? | Setting $d(\ln p)/dk = 0$ gives $e^{-kn/m} = 1/2$, so $k^* = (m/n)\ln 2$. Each 10× reduction costs $\log_{1/0.6185}(10) \approx 4.78$ extra bits per item | Bloom filter (w08-06) |
| eq-33 | 9 | LLM decode Roofline & batch ridge point | $\text{AI}_{\text{decode}} \approx B\text{ FLOPs/byte}, \quad B^{*} = \dfrac{\text{FLOPS}_{\max}}{\text{BW}_{\text{HBM}}}$ | For an H100 GPU (989 TFLOPS FP16, 3.35 TB/s HBM3), find the batch-size ridge point B* where decode shifts from memory-bandwidth-bound to compute-bound. What is compute utilization at batch B = 1? | B* = 989 / 3.35 ≈ 295 (ignoring KV-cache reads). At B = 1, arithmetic intensity is ~1 FLOP/byte, so GPU compute utilization is ~0.34% — that is why continuous batching dramatically lowers cost per token | Inference economics (w10-19) and vLLM (w09-15) |
| eq-34 | 9 | Speculative decoding speedup | $E[\text{tokens}] = \dfrac{1 - \alpha^{\gamma+1}}{1 - \alpha}$ | A small draft model proposes γ = 5 tokens per step at cost c = 0.1× of one target forward pass, with per-token acceptance α = 0.8. Find expected accepted tokens per verify and net speedup | $E[\text{tokens}] = (1 - 0.8^6) / 0.2 \approx 3.69$ tokens. Step cost = 1 + 5 × 0.1 = 1.5 target passes → speedup ≈ 3.69 / 1.5 ≈ 2.46× with mathematically identical output distribution | Inference economics (w10-19) |
| eq-35 | 10 | Vector HNSW RAM & quantization scaling | $\text{RAM} \approx N \cdot (d \cdot b + 8 M)$ | Size RAM for N = 10M vectors of dimension d = 1,536 with HNSW degree M = 16 (ignoring OS overhead) under FP32 (b = 4), INT8 (b = 1) and binary quantization (b = 1/8) | Graph links = 10M × 128 B = 1.28 GB. Vectors: FP32 = 61.44 GB (~62.7 GB total), INT8 = 15.36 GB (~16.6 GB total), binary = 1.92 GB (~3.2 GB total). Quantization buys a 19× RAM drop | Vector databases (w09-02) and Hybrid RAG (w05-14) |
| eq-36 | 11 | Poisson 99.9th-percentile burst headroom | $C_{99.9} \approx \lambda + 3.09\sqrt{\lambda}$ | Under Poisson arrivals (mean = variance = λ), compare the 99.9th-percentile 1-second burst ratio $C_{99.9}/\lambda$ for a small service (λ = 100 RPS) against a large one (λ = 10,000 RPS) | Small: 100 + 30.9 = 131 RPS (1.31× average). Large: 10,000 + 309 = 10,309 RPS (1.03× average). Small microservices and per-tenant shards need much higher percentage headroom | Load balancing (w09-14) and hot shards (w07-15) |

## Gap check: what the plan was missing
<!-- surface: library.gaps -->

Checked on 6 Oct 2026 against both published outlines of Arpit Bhayani's courses, and against this plan. The plan already covers most of both syllabi, and the interview-facing parts better: his Beginners course is roughly 85% inside it, and his Masterclass design list roughly 80% inside the design library. What it missed was a cluster of **distributed-systems mechanics** that he teaches and Hello Interview has no pages for: circuit breakers, leader election and consensus, replication and recovery, connection pools, storage-engine internals, hot-shard handling, and load balancers that are not a single point of failure. Those are 10 concept gaps, about 6 hours in all. Each is now a task in weeks 2 to 12 that ends in a why-question (so it becomes a flashcard), with free sources, mostly his own blogs, and 5 designs were added to the library. You do not need to buy either course before January: see the end.

### The ten gaps
<!-- surface: library.gaps -->

Each has a derive-it question in your usual style. Answer it before you read.

| ID | Gap | Task | Sketch | Why it matters | Derive it | Free sources |
| --- | --- | --- | --- | --- | --- | --- |
| G1 | Circuit breakers and failure isolation | w06-15 | circuit-breaker | When a payment provider slows down, your checkout must fail fast instead of holding every thread | Your payment provider starts taking 30 s instead of 200 ms. Trace exactly how your service dies, then show which of a timeout, a retry cap, a circuit breaker and a bulkhead would have saved it, and what each costs you | [Martin Fowler, Circuit Breaker](https://martinfowler.com/bliki/CircuitBreaker.html); AWS, [Timeouts, retries and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) |
| G2 | Leader election, consensus and fencing | w08-15 | leader-fencing | Whoever runs the settlement job must be exactly one node, and a paused node must not keep acting as leader | Your reconciliation cron runs on 3 nodes and must run once. Design the election. Now your leader pauses for 40 s in GC, the others elect a new one, and the old leader wakes up and writes. What stops the double write? | [Raft visualised](https://thesecretlivesofdata.com/raft/); his [Why consensus](https://arpitbhayani.me/blogs/why-consensus) and [Heartbeats](https://arpitbhayani.me/blogs/heartbeats-in-distributed-systems); Kleppmann on [distributed locking and fencing tokens](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html); Hello Interview's [ZooKeeper deep dive](https://www.hellointerview.com/learn/system-design/deep-dives/zookeeper) (Premium) |
| G3 | Replication, redundancy and recovery | w07-14 | replication-rpo-rto | An interviewer will ask what happens when your primary database dies mid-settlement | Define your RPO and RTO for an order table and for an audit ledger. They differ. Pick the replication mode and backup strategy each needs, and say what you lose in a failover | His [master-replica](https://arpitbhayani.me/blogs/master-replica-replication), [MySQL replication internals](https://arpitbhayani.me/blogs/mysql-replication-internals), [multi-master](https://arpitbhayani.me/blogs/multi-master-replication) and [leaderless](https://arpitbhayani.me/blogs/leaderless-replication) posts |
| G4 | Isolation levels, properly | w02-08 | write-skew | This is the single most common deep dive in Indian fintech interviews, and the Postgres task only grazes it | Name the anomaly each level allows: dirty read, non-repeatable read, phantom, write skew, lost update. Then build a write skew that SERIALIZABLE stops and snapshot isolation does not, using a wallet with a minimum-balance rule | His [Decoding isolation, the I in ACID](https://arpitbhayani.me/blogs/isolation) and [Why databases deadlock](https://arpitbhayani.me/blogs/database-deadlocks) |
| G5 | Connection pools and database proxies | w04-13 | connection-pool | The most common real production outage in a Spring Boot or Go service, and it pairs with the Little's law maths you already have | Postgres allows 100 connections, you run 20 pods with a pool of 20 each. Compute the problem. Now add pgbouncer in transaction mode: what breaks that worked before? | [pgbouncer pooling modes](https://www.pgbouncer.org/features.html); the connection-pool exercise in his [Go exercises repo](https://github.com/addi-11/system-design-excercises) |
| G6 | Storage engine internals, derived | w12-04 | lsm-tree | "Why does this database favour writes?" is answerable only from the engine | Build an LSM tree on paper from one rule, that writes must be sequential. Derive the memtable, the SSTable, the need for compaction and the read amplification it causes. Then say when a B-tree wins | His [Bitcask](https://arpitbhayani.me/blogs/bitcask); the LSM and B+ tree exercises in the repo above |
| G7 | Picking the database, including columnar and graph | w11-15 | row-column | You will be asked why the ledger is not in ClickHouse and why analytics are not in Postgres | Write a one-page decision card choosing a store for four workloads: orders, audit ledger, merchant analytics, fraud graph. Give the force that decides each | ClickHouse's [columnar database FAQ](https://clickhouse.com/docs/faq/general/columnar-database); his [Local vs global indexes](https://arpitbhayani.me/blogs/how-indexes-work-on-partitioned-and-sharded-data) |
| G8 | Scaling WebSockets | w08-16 | websocket-scale | The plan chooses between polling, SSE and WebSockets but never scales the chosen one | 1 million connected users, each node holds 50k sockets. Work out the node count, the memory, what happens on a deploy, and how a message for one user reaches the one node holding that socket | The SSE and broker exercises in the repo above |
| G9 | Hot shards, three ways | w07-15 | hot-shards | In payments one merchant is always 40% of your traffic | One merchant ID is 40% of writes. Fix it three ways: split the key, isolate the tenant, and shuffle-shard. Say what each costs in query complexity | AWS, [Shuffle sharding](https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding) |
| G10 | Load balancers that are not a single point of failure | w09-14 | load-balancer | "And what balances the load balancer?" is a standard follow-up | Your ALB is the single point of failure. Remove it. Derive the layers from DNS down: anycast, a virtual IP with failover, health checks, then the balancing algorithm. Explain why least-connections beats round-robin for a payment API with variable latency | The load-balancer and consistent-hashing exercises in the repo above |

### Beginners syllabus against your plan
<!-- surface: library.gaps -->

| His topic | Your plan | Status |
| --- | --- | --- |
| What is system design, how to approach it | The delivery framework (w01-03) | Covered |
| Relational databases | Postgres (w02-02, w02-05) | Covered |
| Database isolation levels | Postgres only touches it (w02-05) | **Partial gap → G4** |
| Scaling databases | w07-02, w07-03 | Covered |
| Sharding and partitioning | w03-03, w03-04 | Covered |
| Non-relational databases | Cassandra or DynamoDB (w12-03) | Covered |
| Picking the right database | Implied, never explicit | **Partial gap → G7** |
| Understanding and populating caches | w04-02, w04-03 | Covered |
| Caching at different architecture levels | Browser and CDN layers are thin | **Partial gap → G7** |
| Message queues, Kafka | w05-02 | Covered |
| Real-time PubSub | w08-02 | Covered |
| Load balancers | L4 against L7 only (w01-07) | **Gap → G10** |
| Circuit breakers | Not present | **Gap → G1** |
| Data redundancy and recovery | Not present | **Gap → G3** |
| Leader election for auto-recovery | Not present | **Gap → G2** |
| Bloom filters | w08-06 | Covered |
| Consistent hashing | w03-03 | Covered |
| Communication protocols | w01-07, w08-02 | Covered |
| Blob storage and S3 | w05-05 and Dropbox | Covered (S3 internals → `s3-like-blob-store`) |
| Introduction to big data | w11-03 | Covered |
| E-commerce product listing | Your Capstone checkout system | Covered |
| Tinder feed | `tinder` | Covered |
| Notifications | `notification-system` | Covered |
| Twitter trends | `youtube-top-k` | Covered |
| URL shortener | `bitly` | Covered |
| API rate limiter | `rate-limiter` | Covered |
| Realtime abuse masker | Not present | Skip: niche, low interview value |
| Web crawler | `web-crawler` | Covered |
| GitHub Gists | Not present | Skip: Dropbox teaches the same |
| Fraud detection | `real-time-fraud-detection` | Covered |
| Recommendation engine | Not present | **Gap → `recommendation-engine`** |

### Masterclass syllabus against your plan
<!-- surface: library.gaps -->

| His topic | Your plan | Status |
| --- | --- | --- |
| Online/offline indicator | Not present | **Gap → `online-offline-indicator`** |
| Connection pools and DB proxies | Little's law only (w04-06) | **Gap → G5** |
| Caching issues at scale | w04-02, w04-03 | Covered (thundering herd → G1) |
| Async processing, Kafka | w05-02 | Covered |
| Communication paradigms, log streamer | w08-02 | Covered |
| Pessimistic and optimistic locking | w04-05 | Covered |
| Remote and distributed locks | Ticketmaster | Covered (fencing tokens → G2) |
| Columnar, graph, wide-column stores | Wide-column only | **Partial gap → G7** |
| Slack realtime text | WhatsApp | Covered |
| Scaling WebSockets | w08-02 is about choice, not scale | **Gap → G8** |
| Load balancers, not a SPoF | Not present | **Gap → G10** |
| Leader election, consistent reads | Not present | **Gap → G2** |
| CDN in live streaming | `youtube` only | **Partial gap → `live-stream-with-cdn`** |
| Photos upload at scale, private photos | Dropbox, Instagram | Covered |
| HashTag counter | `youtube-top-k` | Covered |
| RAG over 10M docs | w09-02, w09-03 | Covered |
| Deep research agent at scale | Not present | **Gap → `deep-research-agent`** |
| Word dictionary without a DB | Not present | Skip, or use as a boss problem |
| Designing S3 | Blobs covered, internals not | **Gap → `s3-like-blob-store`** |
| Multi-tiered orders for Amazon | Your capstone | Covered |
| LSM trees ground up | Named in w02-03, never derived | **Gap → G6** |
| Event ingestion at scale | Ad Click Aggregator | Covered |
| Distributed ID generators | Inside `bitly` | **Partial gap → G6** |
| Three ways to handle hot shards | w07-03 names the problem | **Gap → G9** |
| Cricbuzz text commentary | FB Live Comments | Covered |
| Distributed task scheduler | `job-scheduler` and w08-08 | Covered |
| Flash sale | `flash-sale` | Covered |
| Impressions counting | Ad Click Aggregator | Covered |
| Ride hailing | `uber` | Covered |

### What you are still missing
<!-- surface: library.gaps -->

His courses are high-level design only. Three things matter more for your March target than any topic above:

1. **Machine coding is the eliminator.** Your plan already has 11 real problems from Atlassian, Groww, PhonePe, CRED, Flipkart and Razorpay. No course teaches that. Do not trade a Saturday machine-coding slot for a concept task.
2. **Mocks out loud.** You have 9 scheduled, starting in Week 3 (warm-up) and Week 5 (checkpoint). They are the thinnest-looking and highest-yield part of the plan. Protect them.
3. **Your own Capstone & RFC.** Your independent Payments & Checkout Gateway RFC and full Capstone (with k6 load tests, failure injection, OTel and MCP) are the only things on your CV nobody else has. One hour making them sharper beats one hour on another textbook design.

If a week overflows because of the extra tasks, cut that week's second design, never the Saturday design or the DSA.

### Should you buy a course?
<!-- surface: library.gaps -->

Facts, checked on 6 Oct 2026 on his own pages.

| | System Design for Beginners | System Design Masterclass |
| --- | --- | --- |
| Price | ₹19,999 (about $299) | ₹49,999 (about $699), recordings ₹49,998 |
| Format | Self-paced, 35 recorded sessions, bi-weekly doubt sessions | 6 weeks live, Sat and Sun 9 am to 12 pm IST, 40+ hours |
| Stated audience | Students and under 2 years of experience | SDE-2, SDE-3 and above, 2+ years |
| Next cohort | Self-paced, any time | Aug 2026 closed; Jan 2027 dates not announced |
| Access | Lifetime | Lifetime |

**Beginners: no.** It is aimed at under 2 years, and 85% of it is already in your plan at interview depth. You would be paying ₹20,000 to re-learn caching and Kafka.

**Masterclass: not before March.** The design list overlaps about 80% with your library, so you would be paying mainly for his implementation angle. The January cohort dates are not announced, which puts it after your 11 Jan application date. And 40 hours of weekend sessions collide with your Saturday design and Sunday capstone slots, the highest-value hours in the plan. It would be worth it after you land the jump, as depth rather than interview prep: being walked through building each system in Go with someone answering your questions is the one thing free material does not give you.

**The free substitute is the ten gaps above:** his [100+ blogs](https://arpitbhayani.me/blogs/) and 250+ YouTube videos cover the theory behind most of his syllabi, and the [exercises repo](https://github.com/addi-11/system-design-excercises) gives you the code. Reviews could not be checked properly (one forum blocked the check), so judge it from his free videos: if 10 of them do not grip you, a ₹50,000 version of them will not either.

---

# Part 6 · Resources and sources
<!-- surface: library.resources -->

| Track | Use |
| --- | --- |
| HLD | [Hello Interview](https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction): core concepts, key technologies, patterns, question breakdowns |
| HLD depth | [Designing Data-Intensive Applications, 2nd edition](https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/) (Kleppmann and Riccomini, 2026), read after answering each week's why-questions |
| Real systems | Stripe, Razorpay, Juspay and Hello Interview's "In the Wild" posts |
| LLD | Hello Interview's LLD track + your own Java |
| DSA | LeetCode + your existing tracker |
| Cloud cert (optional, after March) | [AWS Solutions Architect Associate, SAA-C03](https://www.learnersink.com/blog/aws-saa-vs-saa-c03-changes) |
| AI Engineering | [AI Engineering by Chip Huyen](https://github.com/chiphuyen/aie-book): evaluation, RAG, agents, finetuning and inference optimization |
| Interactive Labs | [Fanout.sh](https://fanout.sh): back-of-the-envelope, RAG chunking, KV-cache, tokenizer and agent control-room labs |
| AI Roadmaps | [roadmap.sh AI Engineer](https://roadmap.sh/ai-engineer) and [AI Agents](https://roadmap.sh/ai-agents) |
| Production Recipes | [OpenAI Cookbook](https://cookbook.openai.com/) and [Anthropic Engineering](https://www.anthropic.com/engineering/building-effective-agents) |
| Mocks | [Aced](https://www.tryexponent.com/practice), [Codemia](https://codemia.io/), [Practick](https://practick.io/) |
| Distributed-systems code | [Go exercises from Arpit Bhayani's course](https://github.com/addi-11/system-design-excercises): runnable connection pools, LSM and B+ trees, Bitcask, two-phase commit, consistent hashing, ID generators, SSE brokers, a toy CDN and HLS streaming |
| Papers | One a week from week 3: the schedule, the three-pass method and the shelf are in the Library, under Papers |

Sources:

- [Hello Interview: Introduction](https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction), [How to Prepare](https://www.hellointerview.com/learn/system-design/in-a-hurry/how-to-prepare), [Delivery Framework](https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery), [Common Patterns](https://www.hellointerview.com/learn/system-design/in-a-hurry/patterns), [Question Breakdowns](https://www.hellointerview.com/learn/system-design/in-a-hurry/problem-breakdowns)
- [Sinha and Kapur (2021), When problem solving followed by instruction works](https://journals.sagepub.com/doi/10.3102/00346543211019105)
- [Dunlosky et al., Strengthening the Student Toolbox](https://www.aft.org/ae/fall2013/dunlosky)
- [Parental motivational messages, self-determination and wellbeing (Springer, 2026)](https://link.springer.com/article/10.1007/s10212-026-01182-2)
- [Razorpay SDE-2 interview (GeeksforGeeks)](https://www.geeksforgeeks.org/interview-experiences/razorpay-interview-experience-for-sde2-2-3-years-experienced/), [Razorpay SDE-2 assessment (InterviewExperiences.in)](https://interviewexperiences.in/experience/razorpay/razorpay-sde2-interview), [Razorpay interview guide 2026 (HireStepX)](https://hirestepx.com/blog/razorpay-interview-questions-2026)
- [PhonePe SDE-2 (Roundz)](https://roundz.substack.com/p/interview-experience-174-phonepe-sde2), [PhonePe SDE (GeeksforGeeks)](https://www.geeksforgeeks.org/interview-experiences/phonepe-interview-experience-for-sde-2-5-years-experienced/)
- [Groww SDE-II 2025 (LeetCode Discuss)](https://leetcode.com/discuss/post/6683943/groww-sde-ii-bengaluru-april25-by-a2sh8u-1nvq/), [Groww SDE-2 offer (LeetCode Discuss)](https://leetcode.com/discuss/interview-experience/2159197/Groww-or-SDE-2-or-Bangalore-Offer/)
- [CRED SDE-2 (Medium)](https://medium.com/@indraneel.ghosh1998/cred-sde-2-interview-experience-offer-16cf6d9fcf6c)
- [System Design Interviews at Google, Amazon, and Meta: The 2026 Guide](https://www.designgurus.io/blog/system-design-interviews-at-google-meta-amazon), [System Design Interviews Changed in 2026](https://designgurus.substack.com/p/system-design-interviews-changed)
- [Can You Use AI in a Coding Interview? The 2026 Rules](https://devsunite.com/blog/can-you-use-ai-in-a-coding-interview-the-2026-rules)
- [Flipkart Interview Process](https://www.finalroundai.com/blog/flipkart-interview-process), [Flipkart SDE 2 interview experience](https://leetcode.com/discuss/post/7591327/)
- [Best Fintech Companies to Work at in India 2026](https://hirestepx.com/blog/best-fintech-companies-india-2026)
- [Kali Puja](https://en.wikipedia.org/wiki/Kali_Puja)

## Study resources: docs, videos, free and premium
<!-- surface: library.resources -->

Use them in this order: watch the video for the idea, answer the why-question yourself, then skim the doc for what it adds. For designs, watch only after your own 45-minute cold attempt. Each video shows its length, and the long courses (Docker, Kubernetes, AWS) link straight to the chapter you need. Concept && Coding and Chai aur Code are in Hindi.

### Resources by week

| Week | Day | Topic | Design ID | Kind | Access | Title | Source | Link | Min |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Mon | Interview framework | — | doc | free | Delivery Framework | Hello Interview | https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery | — |
| 1 | Mon | Interview framework | — | doc | free | Introduction | Hello Interview | https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction | — |
| 1 | Mon | Interview framework | — | video | free | How to Answer System Design Interview Questions (Complete Guide) | Aced (formerly Exponent) | https://www.youtube.com/watch?v=L9TfZdODuFQ | 7 |
| 1 | Mon | DSA: a timed medium | — | video | free | How to solve a Google coding interview question | Life at Google | https://www.youtube.com/watch?v=Ti5vfu9arXQ | 26 |
| 1 | Tue | Numbers to know | — | doc | partial | Numbers to Know | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/numbers-to-know | — |
| 1 | Tue | Numbers to know | — | doc | free | Interactive latency numbers | Colin Scott | https://colin-scott.github.io/personal_website/research/interactive_latency.html | — |
| 1 | Tue | Numbers to know | — | video | free | Latency Numbers Programmer Should Know | ByteByteGo | https://www.youtube.com/watch?v=FqR5vESuKe0 | 6 |
| 1 | Wed | Networking essentials | — | doc | free | Networking Essentials | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/networking-essentials | — |
| 1 | Wed | Networking essentials | — | video | free | The OSI Model by Example | Hussein Nasser | https://www.youtube.com/watch?v=eNF9z5JNl-A | 31 |
| 1 | Wed | Networking essentials | — | video | free | Networking Essentials for System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=SHkbPm1Wrno | 68 |
| 1 | Thu | API design | — | doc | free | API Design | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/api-design | — |
| 1 | Thu | API design | — | doc | free | Designing robust and predictable APIs with idempotency | Stripe | https://stripe.com/blog/idempotency | — |
| 1 | Thu | API design | — | video | free | API Design in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=DQ57zYedMdQ | 29 |
| 1 | Sat | Bitly | bitly | doc | free | Design a URL shortener like Bitly | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly | — |
| 1 | Sat | Bitly | bitly | video | free | Beginner System Design Interview: Design Bitly | Hello Interview | https://www.youtube.com/watch?v=iUU4O1sWtJA | 60 |
| 1 | Sat | LLD: parking lot | — | doc | free | LLD Delivery Framework | Hello Interview | https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery | — |
| 1 | Sat | LLD: parking lot | — | repo | free | Parking lot problem and Java solution | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/parking-lot.md | — |
| 1 | Sat | LLD: parking lot | — | video | free | L04: Parking Lot LLD | CodeNCode | https://www.youtube.com/watch?v=wIo7igW3sW4 | 39 |
| 1 | Sat | LLD: parking lot | — | video | free | Design a Parking Garage (full mock) | Aced (formerly Exponent) | https://www.youtube.com/watch?v=NtMvNh0WFVM | 30 |
| 1 | Sat | LLD: how the round runs | — | video | free | Low-Level Design Interview: Design an Elevator | Hello Interview | https://www.youtube.com/watch?v=fODT0ldeBiU | 61 |
| 1 | Sat | Maths: base62 and collisions | — | video | free | Hash Collisions and the Birthday Paradox | Computerphile | https://www.youtube.com/watch?v=jsraR-el8_o | 14 |
| 1 | Sat | Maths: base62 and collisions | — | doc | free | Birthday problem (collision probability derivation) | Wikipedia | https://en.wikipedia.org/wiki/Birthday_problem | — |
| 1 | Sun | Story: design doc | — | video | free | What Is a Design Doc in Software Engineering? (full example) | Clément Mihailescu | https://www.youtube.com/watch?v=bgHL41e7vgI | 16 |
| 2 | Mon | Data modeling | — | doc | free | Data Modeling | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/data-modeling | — |
| 2 | Mon | Data modeling | — | video | free | Data Modeling in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=TUcPS6dsWx4 | 31 |
| 2 | Tue | Database indexing | — | doc | partial | Database Indexing (B-trees free; LSM, hash, geo, inverted locked) | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/db-indexing | — |
| 2 | Tue | Database indexing | — | doc | free | Use The Index, Luke | Markus Winand | https://use-the-index-luke.com/ | — |
| 2 | Tue | Database indexing | — | video | free | DB Indexing in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=BHCSL_ZifI0 | 14 |
| 2 | Tue | Database indexing | — | video | free | How databases store your data: B-trees vs LSM trees | ByteMonk | https://www.youtube.com/watch?v=Q9xD4J3tezw | 11 |
| 2 | Wed | Docker basics | — | video | free | Docker explained step by step (a 13-minute first look) | ByteMonk | https://www.youtube.com/watch?v=KOwxqhFUgts | 13 |
| 2 | Wed | Docker basics | — | doc | free | Docker: Get started | Docker docs | https://docs.docker.com/get-started/ | — |
| 2 | Wed | Docker basics | — | video | free | Docker Tutorial for Beginners: concepts, install, commands, debugging (first hour) | TechWorld with Nana | https://www.youtube.com/watch?v=3c-iBn73dDE | 67 |
| 2 | Thu | PostgreSQL | — | doc | partial | PostgreSQL deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/postgres | — |
| 2 | Thu | PostgreSQL | — | doc | free | Transaction isolation | PostgreSQL docs | https://www.postgresql.org/docs/current/transaction-iso.html | — |
| 2 | Thu | PostgreSQL | — | video | free | you won't forget how postgres works after this | Hussein Nasser | https://www.youtube.com/watch?v=q9jixKv4h2I | 27 |
| 2 | Thu | Maths: B-tree height | — | video | free | Understanding B-Trees | Spanning Tree | https://www.youtube.com/watch?v=K1a2Bk8NrYQ | 13 |
| 2 | Thu | Maths: B-tree height | — | doc | free | Use The Index, Luke (B-tree anatomy and height) | Markus Winand | https://use-the-index-luke.com/ | — |
| 2 | Sat | LLD: thread-safe rate limiter | — | repo | free | LLD problems with Java solutions (Strategy pattern) | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/tree/main/problems | — |
| 2 | Sat | LLD: thread-safe rate limiter | — | doc | free | Rate limiting algorithms explained | SystemDesign.one | https://systemdesign.one/system-design-interview-cheatsheet/ | — |
| 2 | Sat | LLD: thread-safe rate limiter | — | video | free | How rate limiting and throttling protect your API server | ByteMonk | https://www.youtube.com/watch?v=_qNHROq0pGk | 7 |
| 2 | Thu | Isolation levels and write skew | — | video | free | Transaction Isolation Levels | Bharath Thippireddy | https://www.youtube.com/watch?v=CTCAo89fcQw | 5 |
| 2 | Thu | Isolation levels and write skew | — | video | free | Snapshot Isolation | Jordan has no life | https://www.youtube.com/watch?v=Tgpa9TrxsfU | 7 |
| 2 | Thu | Isolation levels and write skew | — | video | free | Serializable Snapshot Isolation | Jordan has no life | https://www.youtube.com/watch?v=4TAKYRzm_dA | 8 |
| 2 | Thu | Isolation levels and write skew | — | doc | free | Decoding isolation, the I in ACID | Arpit Bhayani | https://arpitbhayani.me/blogs/isolation | — |
| 2 | Thu | Isolation levels and write skew | — | doc | free | Why databases deadlock | Arpit Bhayani | https://arpitbhayani.me/blogs/database-deadlocks | — |
| 2 | Thu | Isolation levels and write skew | — | video | free | Everything you need to know about Read Uncommitted isolation | Arpit Bhayani | https://www.youtube.com/watch?v=AiPGbVjl3JY | 10 |
| 2 | Thu | Isolation levels and write skew | — | video | free | Understanding the phantom reads problem, with hands-on examples | Arpit Bhayani | https://www.youtube.com/watch?v=n_t0IO0mq5Q | 13 |
| 2 | Week | DSA: arrays, two pointers, sliding window, prefix sums | — | video | free | Introduction to Sliding Window and 2 Pointers | take U forward (Striver) | https://www.youtube.com/watch?v=9kdHxplyl5I | 37 |
| 2 | Week | DSA: arrays, two pointers, sliding window, prefix sums | — | video | free | Prefix Sum in 4 minutes | AlgoMaster | https://www.youtube.com/watch?v=yuws7YK0Yng | 4 |
| 3 | Thu | Sharding | — | doc | free | Sharding | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/sharding | — |
| 3 | Thu | Sharding | — | video | free | Sharding in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=L521gizea4s | 31 |
| 3 | Thu | Consistent hashing | — | doc | free | Consistent Hashing | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/consistent-hashing | — |
| 3 | Thu | Consistent hashing | — | video | free | What is Consistent Hashing and Where is it used? | Gaurav Sen | https://www.youtube.com/watch?v=zaRkONvyGr8 | 11 |
| 3 | Thu | Consistent hashing | — | video | free | Consistent Hashing: Easy Explanation | Hello Interview | https://www.youtube.com/watch?v=vccwdhfqIrI | 7 |
| 3 | Thu | Maths: consistent-hash ring | — | video | free | Consistent Hashing (the ring and virtual nodes) | ByteByteGo | https://www.youtube.com/watch?v=UF9Iqmg94tk | 8 |
| 3 | Thu | Maths: consistent-hash ring | — | doc | free | Consistent hashing explained | SystemDesign.one | https://systemdesign.one/consistent-hashing-explained/ | — |
| 3 | Wed | Zero-downtime database migrations (expand-contract backfill) | — | video | free | How GitHub sharded their databases without downtime | Arpit Bhayani | https://www.youtube.com/watch?v=Tq1fif3rcnQ | 20 |
| 3 | Wed | Zero-downtime database migrations (expand-contract backfill) | — | video | free | How Shopify avoids hot shards by moving data across databases without any downtime | Arpit Bhayani | https://www.youtube.com/watch?v=7v-wrJjcg4k | 21 |
| 3 | Wed | Zero-downtime database migrations (expand-contract backfill) | — | doc | free | Online migrations at scale | Stripe Engineering | https://stripe.com/blog/online-migrations | — |
| 3 | Wed | Zero-downtime database migrations (expand-contract backfill) | — | doc | free | Parallel Change (Expand and Contract) | Martin Fowler | https://martinfowler.com/bliki/ParallelChange.html | — |
| 3 | Wed | Zero-downtime database migrations (expand-contract backfill) | — | doc | free | Expand and contract pattern for schema changes | Prisma Data Guide | https://www.prisma.io/dataguide/types/relational/expand-and-contract-pattern | — |
| 3 | Wed | Zero-downtime database migrations (expand-contract backfill) | — | repo | free | gh-ost: triggerless online schema migration for MySQL | GitHub | https://github.com/github/gh-ost | — |
| 3 | Sat | Rate Limiter | rate-limiter | video | free | How rate limiting and throttling protect your API server | ByteMonk | https://www.youtube.com/watch?v=_qNHROq0pGk | 7 |
| 3 | Sat | Rate Limiter | rate-limiter | doc | free | Design a distributed rate limiter | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/distributed-rate-limiter | — |
| 3 | Sat | Rate Limiter | rate-limiter | video | free | Design a Distributed Rate Limiter | Hello Interview | https://www.youtube.com/watch?v=MIJFyUPG4Z4 | 56 |
| 3 | Sat | LLD: Splitwise | — | repo | free | Splitwise LLD problem and Java solution | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/splitwise.md | — |
| 3 | Sat | LLD: Splitwise | — | video | free | L15: Splitwise LLD | CodeNCode | https://www.youtube.com/watch?v=DtCkzn9JiFY | 60 |
| 3 | Sat | LLD: Splitwise | — | video | free | Splitwise Low Level Design in Java | Shubh Patel | https://www.youtube.com/watch?v=2QvlBrhLLHc | 47 |
| 3 | Sun | Mock: warm-up delivery | — | video | free | How to Answer System Design Interview Questions (Complete Guide) | Aced (formerly Exponent) | https://www.youtube.com/watch?v=L9TfZdODuFQ | 7 |
| 3 | Sun | Mock: warm-up delivery | — | doc | free | Delivery Framework | Hello Interview | https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery | — |
| 3 | Sun | Capstone: design doc and scaffold | — | doc | free | Docker Compose overview | Docker docs | https://docs.docker.com/compose/ | — |
| 3 | Sun | Capstone: design doc and scaffold | — | video | free | What Is a Design Doc in Software Engineering? (full example) | Clément Mihailescu | https://www.youtube.com/watch?v=bgHL41e7vgI | 16 |
| 3 | Sun | Capstone: design doc and scaffold | — | video | free | Build a CRUD REST API in Go with Postgres, Docker and Docker Compose | Francesco Ciulla | https://www.youtube.com/watch?v=aLVJY-1dKz8 | 52 |
| 3 | Week | DSA: binary search, heaps, intervals | — | video | free | Binary Search introduction | take U forward (Striver) | https://www.youtube.com/watch?v=MHf6awe89xw | 33 |
| 3 | Week | DSA: binary search, heaps, intervals | — | video | free | Binary Search on the answer: Aggressive Cows | take U forward (Striver) | https://www.youtube.com/watch?v=R_Mfw4ew-Vo | 27 |
| 3 | Week | DSA: binary search, heaps, intervals | — | video | free | Merge Overlapping Intervals | take U forward (Striver) | https://www.youtube.com/watch?v=IexN60k62jo | 23 |
| 3 | Week | DSA: binary search, heaps, intervals | — | video | free | Heap, Heapify and Priority Queues | Abdul Bari | https://www.youtube.com/watch?v=HqPJF2L5h9U | 51 |
| 4 | Mon | Caching | — | doc | free | Caching | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/caching | — |
| 4 | Mon | Caching | — | video | free | Caching in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=1NngTUYPdpI | 30 |
| 4 | Mon | Caching | — | video | free | REST API caching strategies every developer must know | ByteMonk | https://www.youtube.com/watch?v=TV-xsNjbx_g | 12 |
| 4 | Tue | Redis | — | video | free | Why is Redis insanely fast? | ByteMonk | https://www.youtube.com/watch?v=KRwpzG7l4a0 | 9 |
| 4 | Tue | Redis | — | doc | free | Redis deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/redis | — |
| 4 | Tue | Redis | — | video | free | Redis Deep Dive | Hello Interview | https://www.youtube.com/watch?v=fmT5nlEkl3U | 31 |
| 4 | Wed | Docker Compose, small images | — | doc | free | Multi-stage builds | Docker docs | https://docs.docker.com/build/building/multi-stage/ | — |
| 4 | Wed | Docker Compose, small images | — | doc | free | Docker Compose overview | Docker docs | https://docs.docker.com/compose/ | — |
| 4 | Wed | Docker Compose, small images | — | video | free | Docker Compose: running multiple services | TechWorld with Nana | https://www.youtube.com/watch?v=3c-iBn73dDE&t=5389s | 12 |
| 4 | Wed | Docker Compose, small images | — | video | free | Dockerfile: building your own image | TechWorld with Nana | https://www.youtube.com/watch?v=3c-iBn73dDE&t=6122s | 22 |
| 4 | Wed | Connection pools and pgbouncer | — | video | free | Connection Pooling in PostgreSQL with NodeJS (performance numbers) | Hussein Nasser | https://www.youtube.com/watch?v=GTeCtIoV2Tw | 12 |
| 4 | Wed | Connection pools and pgbouncer | — | video | free | PgBouncer Tutorial | Code with Lucian | https://www.youtube.com/watch?v=ddKm7a7xOpk | 19 |
| 4 | Wed | Connection pools and pgbouncer | — | doc | free | pgbouncer features: the three pooling modes | pgbouncer | https://www.pgbouncer.org/features.html | — |
| 4 | Wed | Connection pools and pgbouncer | — | repo | free | System design exercises in Go: the connection-pool exercise | Arpit Bhayani's course | https://github.com/addi-11/system-design-excercises | — |
| 4 | Wed | Connection pools and pgbouncer | — | video | free | PostgreSQL connection management and the per-client process model | Arpit Bhayani | https://www.youtube.com/watch?v=o7qLKfILuD8 | 9 |
| 4 | Thu | Dealing with contention | — | video | free | Optimistic locking clearly explained (Java and SQL) | ByteMonk | https://www.youtube.com/watch?v=d41JuPT_Wls | 7 |
| 4 | Thu | Dealing with contention | — | doc | partial | Dealing with Contention | Hello Interview | https://www.hellointerview.com/learn/system-design/patterns/dealing-with-contention | — |
| 4 | Thu | Dealing with contention | — | doc | free | Common Patterns summary | Hello Interview | https://www.hellointerview.com/learn/system-design/in-a-hurry/patterns | — |
| 4 | Thu | Dealing with contention | — | video | free | Concurrency Control in Distributed Systems: optimistic and pessimistic locking (Hindi) | Concept && Coding | https://www.youtube.com/watch?v=D3XhDu--uoI | 65 |
| 4 | Thu | Dealing with contention | — | video | free | Pessimistic vs optimistic concurrency control | Hussein Nasser | https://www.youtube.com/watch?v=I8IlO0hCSgY | 16 |
| 4 | Thu | Maths: Little's law | — | video | free | Little's Law explained | Operations & Supply Chain | https://www.youtube.com/watch?v=r_T8veWYrEA | 6 |
| 4 | Thu | Maths: Little's law | — | video | free | Little's Law at the Ice Cream Van (from Little himself) | Gary Little | https://www.youtube.com/watch?v=raRpbsWQBCo | 2 |
| 4 | Thu | Maths: Little's law | — | doc | free | Little's law (queueing theory) | Wikipedia | https://en.wikipedia.org/wiki/Little%27s_law | — |
| 4 | Fri | Paper: SIEVE | — | video | free | SIEVE is Simpler than LRU (the authors' talk) | USENIX NSDI 2024 | https://www.youtube.com/watch?v=IcnBckIhJnM | 18 |
| 4 | Sat | Ticketmaster | ticketmaster | doc | free | Design a ticket booking site like Ticketmaster | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster | — |
| 4 | Sat | Ticketmaster | ticketmaster | video | free | Design Ticketmaster | Hello Interview | https://www.youtube.com/watch?v=fhdPyoO6aXI | 59 |
| 4 | Sat | LLD: cache with pluggable eviction | — | repo | free | LRU cache problem and Java solution | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/lru-cache.md | — |
| 4 | Sat | LLD: cache with pluggable eviction | — | video | free | L10: LRU Cache | CodeNCode | https://www.youtube.com/watch?v=vV_H_TDeYlU | 36 |
| 4 | Sat | LLD: cache with pluggable eviction | — | video | free | Low-level design of a cache: eviction policies and multithreading | codeWithAryan | https://www.youtube.com/watch?v=8qcxn7eJdw4 | 67 |
| 4 | Sun | Capstone: order API and idempotency | — | video | free | Build a robust payments service using idempotency keys | Arpit Bhayani | https://www.youtube.com/watch?v=m6DtqSb1BDM | 17 |
| 4 | Sun | Capstone: order API and idempotency | — | video | free | Idempotency: what it is and how to implement it | Alex Hyett | https://www.youtube.com/watch?v=XAccGbtl3Z8 | 8 |
| 4 | Sun | Capstone: order API and idempotency | — | video | free | Idempotency and intelligent retry (PayPal) | ByteMonk | https://www.youtube.com/watch?v=S3nq_Iq4eMI | 10 |
| 4 | Sun | Capstone: order API and idempotency | — | doc | free | Idempotent requests (API reference) | Stripe | https://docs.stripe.com/api/idempotent_requests | — |
| 4 | Week | DSA: graphs | — | video | free | Introduction to Graphs | take U forward (Striver) | https://www.youtube.com/watch?v=M3_pLsDdeuU | 14 |
| 4 | Week | DSA: graphs | — | video | free | BFS traversal | take U forward (Striver) | https://www.youtube.com/watch?v=-tgVpUgsQ5k | 20 |
| 4 | Week | DSA: graphs | — | video | free | Topological sort (DFS) | take U forward (Striver) | https://www.youtube.com/watch?v=5lZ0iJMrUMk | 13 |
| 4 | Week | DSA: graphs | — | video | free | Dijkstra with a priority queue | take U forward (Striver) | https://www.youtube.com/watch?v=V6H1qAeB-l4 | 23 |
| 4 | Week | DSA: graphs | — | video | free | Disjoint set (union-find) | take U forward (Striver) | https://www.youtube.com/watch?v=aBxjDBC4M1U | 42 |
| 5 | Mon | Kafka | — | video | free | Event-driven architecture: how Netflix and Uber handle billions of events | ByteMonk | https://www.youtube.com/watch?v=hrvx8Nv9eQA | 9 |
| 5 | Mon | Kafka | — | doc | free | Kafka deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/kafka | — |
| 5 | Mon | Kafka | — | video | free | Kafka System Design Deep Dive | Hello Interview | https://www.youtube.com/watch?v=DU8o-OTeoCc | 44 |
| 5 | Tue | Multi-step processes | — | doc | partial | Multi-step Processes | Hello Interview | https://www.hellointerview.com/learn/system-design/patterns/multi-step-processes | — |
| 5 | Tue | Multi-step processes | — | doc | free | Saga pattern | microservices.io | https://microservices.io/patterns/data/saga.html | — |
| 5 | Tue | Multi-step processes | — | video | free | Applying the Saga Pattern (Caitie McCaffrey) | GOTO Conferences | https://www.youtube.com/watch?v=xDuwrtwYHu8 | 34 |
| 5 | Tue | Multi-step processes | — | video | free | Distributed Transactions: 2-phase commit vs Saga | Hello Interview | https://www.youtube.com/watch?v=DOFflggE_0Q | 15 |
| 5 | Tue | Multi-step processes | — | video | free | Saga pattern: distributed transactions in microservices | ByteMonk | https://www.youtube.com/watch?v=d2z78guUR4g | 17 |
| 5 | Tue | Change data capture | — | doc | premium | Change Data Capture deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/change-data-capture | — |
| 5 | Tue | Change data capture | — | doc | free | Transactional outbox | microservices.io | https://microservices.io/patterns/data/transactional-outbox.html | — |
| 5 | Tue | Change data capture | — | doc | free | Debezium documentation | Debezium | https://debezium.io/documentation/ | — |
| 5 | Tue | Change data capture | — | video | free | What is the Transactional Outbox Pattern? | Confluent | https://www.youtube.com/watch?v=5YLpjPmsPCA | 6 |
| 5 | Tue | Change data capture | — | video | free | What is the Dual Write Problem? | Confluent | https://www.youtube.com/watch?v=FpLXCBr7ucA | 6 |
| 5 | Wed | AWS basics | — | doc | free | What is IAM? | AWS docs | https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html | — |
| 5 | Wed | AWS basics | — | doc | free | What is Amazon VPC? | AWS docs | https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html | — |
| 5 | Wed | AWS basics | — | video | free | AWS Cloud Practitioner course: Identity (IAM) | freeCodeCamp | https://www.youtube.com/watch?v=NhDYbskXRgc&t=31378s | 46 |
| 5 | Wed | AWS basics | — | video | free | AWS Cloud Practitioner course: Global infrastructure (regions and AZs) | freeCodeCamp | https://www.youtube.com/watch?v=NhDYbskXRgc&t=7592s | 42 |
| 5 | Wed | AWS basics | — | video | free | AWS Cloud Practitioner course: Networking (VPC) | freeCodeCamp | https://www.youtube.com/watch?v=NhDYbskXRgc&t=25828s | 22 |
| 5 | Thu | Large blobs | — | doc | partial | Handling Large Blobs | Hello Interview | https://www.hellointerview.com/learn/system-design/patterns/large-blobs | — |
| 5 | Thu | Large blobs | — | doc | free | Uploading objects with presigned URLs | AWS docs | https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html | — |
| 5 | Thu | Large blobs | — | video | free | Why should you use S3 presigned URLs? | Enlear Academy | https://www.youtube.com/watch?v=ctnD5Uzx65w | 18 |
| 5 | Thu | Large blobs | — | video | free | Object Storage in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=RvaMHMxHjp4 | 13 |
| 5 | Thu | Maths: availability nines | — | video | free | Design Patterns for High Availability: what gets you 99.999% uptime? | Gaurav Sen | https://www.youtube.com/watch?v=LdvduBxZRLs | 13 |
| 5 | Thu | Maths: availability nines | — | doc | free | AWS Well-Architected Reliability Pillar | AWS docs | https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html | — |
| 5 | Sat | Dropbox | dropbox | doc | free | Design Dropbox | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/dropbox | — |
| 5 | Sat | Dropbox | dropbox | video | free | Design Dropbox or Google Drive | Hello Interview | https://www.youtube.com/watch?v=_UZ1ngy-kOI | 58 |
| 5 | Sat | LLD: to-do manager | — | repo | free | Task management system LLD (Java) | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/task-management-system.md | — |
| 5 | Sat | LLD: to-do manager | — | video | free | Low-Level Design Interview: design Amazon Locker | Hello Interview | https://www.youtube.com/watch?v=s6nGkoGJhXk | 51 |
| 5 | Sun | Capstone: Kafka and Redis in Compose | — | doc | free | Docker Compose overview | Docker docs | https://docs.docker.com/compose/ | — |
| 5 | Sun | Capstone: Kafka and Redis in Compose | — | video | free | Kafka Crash Course: hands-on project | TechWorld with Nana | https://www.youtube.com/watch?v=B7CwU_tNYIE | 68 |
| 5 | Sun | Mock: checkpoint mock | — | video | free | How to Prepare for System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=Ru54dxzCyD0 | 18 |
| 5 | Sun | Mock: checkpoint mock | — | doc | free | System Design Primer (review checklist) | GitHub | https://github.com/donnemartin/system-design-primer | — |
| 5 | Sun | Capstone: Kafka and Redis in Compose | — | video | free | Complete local setup to learn Redis (Hindi) | Chai aur Code | https://www.youtube.com/watch?v=UEm0mHeXdxk | 19 |
| 5 | Week | DSA: dynamic programming | — | video | free | Introduction to Dynamic Programming | take U forward (Striver) | https://www.youtube.com/watch?v=tyB0ztf0DNY | 34 |
| 5 | Week | DSA: dynamic programming | — | video | free | 0/1 Knapsack | take U forward (Striver) | https://www.youtube.com/watch?v=GqOmJHQZivw | 41 |
| 5 | Week | DSA: dynamic programming | — | video | free | Longest Increasing Subsequence | take U forward (Striver) | https://www.youtube.com/watch?v=ekcwMsSIzVc | 25 |
| 6 | Mon | CAP and PACELC | — | doc | free | CAP Theorem | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem | — |
| 6 | Mon | CAP and PACELC | — | video | free | CAP Theorem in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=VdrEq0cODu4 | 14 |
| 6 | Mon | Circuit breakers and bulkheads | — | video | free | Circuit Breaker Pattern in Microservices | ByteMonk | https://www.youtube.com/watch?v=dJI2saoM5_k | 10 |
| 6 | Mon | Circuit breakers and bulkheads | — | video | free | Bulkhead Pattern Explained: Resilience in Microservices Architecture | ByteMonk | https://www.youtube.com/watch?v=2I3-lbnMXec | 7 |
| 6 | Mon | Circuit breakers and bulkheads | — | video | free | Top 5 Microservices Resilience Patterns | ByteMonk | https://www.youtube.com/watch?v=RfPNuaj5Ax0 | 7 |
| 6 | Mon | Circuit breakers and bulkheads | — | doc | free | Circuit Breaker | Martin Fowler | https://martinfowler.com/bliki/CircuitBreaker.html | — |
| 6 | Mon | Circuit breakers and bulkheads | — | doc | free | Timeouts, retries and backoff with jitter | AWS Builders' Library | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | — |
| 6 | Mon | Circuit breakers and bulkheads | — | video | free | How to safely and gracefully handle timeouts in microservices | Arpit Bhayani | https://www.youtube.com/watch?v=Hxja4crycBg | 24 |
| 6 | Tue | Temporal | — | doc | free | Temporal deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/temporal | — |
| 6 | Tue | Temporal | — | video | free | Temporal in 7 minutes | Temporal | https://www.youtube.com/watch?v=2HjnQlnA5eY | 7 |
| 6 | Tue | Temporal | — | video | free | Maxim Fateev on Durable Execution with Temporal (SE Radio 596) | IEEE Computer Society | https://www.youtube.com/watch?v=fMh2ZYJST0E | 69 |
| 6 | Wed | AWS compute | — | doc | free | What is Amazon ECS? (Fargate and task definitions) | AWS docs | https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html | — |
| 6 | Wed | AWS compute | — | video | free | AWS Cloud Practitioner course: EC2 | freeCodeCamp | https://www.youtube.com/watch?v=NhDYbskXRgc&t=27136s | 52 |
| 6 | Wed | AuthN/AuthZ and fintech PCI-DSS security (OAuth2, PKCE, Zanzibar, KMS tokenization) | distributed-auth-zanzibar | video | free | OAuth 2 Explained In Simple Terms | ByteByteGo | https://www.youtube.com/watch?v=ZV5yTm4pT8g | 5 |
| 6 | Wed | AuthN/AuthZ and fintech PCI-DSS security (OAuth2, PKCE, Zanzibar, KMS tokenization) | distributed-auth-zanzibar | video | free | OAuth is Broken Without This — Meet PKCE | ByteMonk | https://www.youtube.com/watch?v=5FrA0UzV1Aw | 10 |
| 6 | Wed | AuthN/AuthZ and fintech PCI-DSS security (OAuth2, PKCE, Zanzibar, KMS tokenization) | distributed-auth-zanzibar | doc | free | OAuth 2.0 overview | oauth.net | https://oauth.net/2/ | — |
| 6 | Wed | AuthN/AuthZ and fintech PCI-DSS security (OAuth2, PKCE, Zanzibar, KMS tokenization) | distributed-auth-zanzibar | doc | free | RFC 9700: OAuth 2.0 Security Best Current Practice | IETF | https://datatracker.ietf.org/doc/html/rfc9700 | — |
| 6 | Wed | AuthN/AuthZ and fintech PCI-DSS security (OAuth2, PKCE, Zanzibar, KMS tokenization) | distributed-auth-zanzibar | doc | free | OpenFGA concepts (Zanzibar-style ReBAC) | OpenFGA | https://www.openfga.dev/docs/concepts | — |
| 6 | Wed | AuthN/AuthZ and fintech PCI-DSS security (OAuth2, PKCE, Zanzibar, KMS tokenization) | distributed-auth-zanzibar | doc | free | Authorization Code Flow with PKCE | Auth0 docs | https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce | — |
| 6 | Wed | AuthN/AuthZ and fintech PCI-DSS security (OAuth2, PKCE, Zanzibar, KMS tokenization) | distributed-auth-zanzibar | doc | free | PCI compliance guide (tokenization and scope) | Stripe | https://stripe.com/guides/pci-compliance | — |
| 6 | Wed | AuthN/AuthZ and fintech PCI-DSS security (OAuth2, PKCE, Zanzibar, KMS tokenization) | distributed-auth-zanzibar | doc | free | AWS KMS concepts (envelope encryption) | AWS docs | https://docs.aws.amazon.com/kms/latest/developerguide/concepts.html | — |
| 6 | Wed | AWS compute | — | video | free | AWS Cloud Practitioner course: Containers (ECS, ECR) | freeCodeCamp | https://www.youtube.com/watch?v=NhDYbskXRgc&t=34811s | 11 |
| 6 | Thu | UPI flow (option) | upi-payment-flow | doc | free | Unified Payments Interface (UPI) | ByteByteGo | https://bytebytego.com/guides/unified-payments-interface-upi-in-india/ | — |
| 6 | Thu | UPI flow (option) | upi-payment-flow | video | free | System Design of UPI Payments | Piyush Garg | https://www.youtube.com/watch?v=fqySz1Me2pI | 25 |
| 6 | Thu | Local Delivery Service (option) | local-delivery-service | doc | free | Design a local delivery service like Gopuff | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/gopuff | — |
| 6 | Thu | Local Delivery Service (option) | local-delivery-service | video | free | Design Local Delivery Service (GoPuff) | Tomer Ben David | https://www.youtube.com/watch?v=hJWmfPUuNCQ | 31 |
| 6 | Thu | Local Delivery Service (option) | local-delivery-service | video | free | Design a delivery system like Zomato | Gaurav Sen | https://www.youtube.com/watch?v=nHh3DnjnPig | 26 |
| 6 | Thu | Maths: retries and jitter | — | video | free | Circuit breaker pattern in microservices | ByteMonk | https://www.youtube.com/watch?v=dJI2saoM5_k | 10 |
| 6 | Thu | Maths: retries and jitter | — | video | free | Top 5 microservices resilience patterns | ByteMonk | https://www.youtube.com/watch?v=RfPNuaj5Ax0 | 7 |
| 6 | Thu | Maths: retries and jitter | — | doc | free | Timeouts, retries and backoff with jitter | Amazon Builders' Library | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | — |
| 6 | Fri | Paper: Spanner | — | video | free | Distributed Systems 8.2: Google's Spanner | Martin Kleppmann | https://www.youtube.com/watch?v=oeycOVX70aE | 19 |
| 6 | Sat | Payment System | payment-system | video | free | Payment gateway, payment processor and payment security explained | ByteMonk | https://www.youtube.com/watch?v=hWQCiO04CXk | 7 |
| 6 | Sat | Payment System | payment-system | video | free | System design: global payment processing (PayPal) | ByteMonk | https://www.youtube.com/watch?v=7MXV7RfNtv0 | 22 |
| 6 | Sat | Payment System | payment-system | doc | premium | Payment System (requirements and outline free) | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/payment-system | — |
| 6 | Sat | Payment System | payment-system | doc | free | Payment System | ByteByteGo | https://bytebytego.com/guides/payment-system/ | — |
| 6 | Sat | Payment System | payment-system | doc | free | How to Avoid Double Payment | ByteByteGo | https://bytebytego.com/guides/how-to-avoid-double-payment/ | — |
| 6 | Sat | Payment System | payment-system | doc | free | Reconciliation in Payment | ByteByteGo | https://bytebytego.com/guides/reconciliation-in-payment/ | — |
| 6 | Sat | Payment System | payment-system | doc | free | Avoiding double payments in a distributed payments system | Airbnb Engineering | https://medium.com/airbnb-engineering/avoiding-double-payments-in-a-distributed-payments-system-2981f6b070bb | — |
| 6 | Sat | Payment System | payment-system | video | free | Design a Payment System | Code with Lucian | https://www.youtube.com/watch?v=olfaBgJrUBI | 32 |
| 6 | Sat | Payment System | payment-system | video | free | Build a robust payments service using idempotency keys | Arpit Bhayani | https://www.youtube.com/watch?v=m6DtqSb1BDM | 17 |
| 6 | Sun | Payments reading | payment-system | repo | free | Hyperswitch, open-source payments switch | Juspay | https://github.com/juspay/hyperswitch | — |
| 6 | Sun | Payments reading | payment-system | video | free | Designing idempotent API endpoints for payments at Stripe | Arpit Bhayani | https://www.youtube.com/watch?v=J2IcD9FZvZU | 14 |
| 6 | Sun | Payments reading | payment-system | video | free | What is payment orchestration? (what Hyperswitch is for) | Juspay Hyperswitch | https://www.youtube.com/watch?v=soGqIo9KxsM | 5 |
| 6 | Sun | Payments reading | payment-system | video | free | Idempotency and intelligent retry (PayPal) | ByteMonk | https://www.youtube.com/watch?v=S3nq_Iq4eMI | 10 |
| 6 | Sun | Capstone: inventory reservations | — | doc | free | PostgreSQL MVCC (row locking and concurrency) | PostgreSQL docs | https://www.postgresql.org/docs/current/mvcc.html | — |
| 6 | Sun | Capstone: inventory reservations | — | video | free | How a distributed lock works, with Redis | ByteMonk | https://www.youtube.com/watch?v=qY4MfWv01pI | 10 |
| 6 | Sun | Capstone: inventory reservations | — | video | free | Design Ticketmaster (seat reservations with a TTL) | Hello Interview | https://www.youtube.com/watch?v=fhdPyoO6aXI | 59 |
| 6 | Week | DSA: trees, tries, monotonic stack | — | video | free | Introduction to Trees | take U forward (Striver) | https://www.youtube.com/watch?v=_ANrF3FJm7I | 10 |
| 6 | Week | DSA: trees, tries, monotonic stack | — | video | free | Implement a Trie | take U forward (Striver) | https://www.youtube.com/watch?v=dBGUmUQhjaM | 31 |
| 6 | Week | DSA: trees, tries, monotonic stack | — | video | free | Next Greater Element (monotonic stack) | take U forward (Striver) | https://www.youtube.com/watch?v=e7XQLtOQM3I | 18 |
| 6 | Week | DSA: trees, tries, monotonic stack | — | video | free | Monotonic Stack in 6 minutes | AlgoMaster | https://www.youtube.com/watch?v=DtJVwbbicjQ | 7 |
| 7 | Mon | Scaling reads | — | doc | partial | Scaling Reads | Hello Interview | https://www.hellointerview.com/learn/system-design/patterns/scaling-reads | — |
| 7 | Mon | Scaling reads | — | video | free | 7 must-know strategies to scale your database | ByteByteGo | https://www.youtube.com/watch?v=_1IKwnbscQU | 9 |
| 7 | Tue | Scaling writes | — | doc | partial | Scaling Writes | Hello Interview | https://www.hellointerview.com/learn/system-design/patterns/scaling-writes | — |
| 7 | Tue | Scaling writes | — | doc | free | Sharding (free, covers partition keys and hot spots) | Hello Interview | https://www.hellointerview.com/learn/system-design/core-concepts/sharding | — |
| 7 | Tue | Scaling writes | — | video | free | Database Sharding and Partitioning | Arpit Bhayani | https://www.youtube.com/watch?v=wXvljefXyEo | 24 |
| 7 | Tue | Replication, RPO and RTO | — | video | free | Database Replication Explained (in 5 Minutes) | Aced (formerly Exponent) | https://www.youtube.com/watch?v=bI8Ry6GhMSE | 5 |
| 7 | Tue | Replication, RPO and RTO | — | video | free | The Ultimate Guide to Disaster Recovery: RTO, RPO and Failover | ByteMonk | https://www.youtube.com/watch?v=OmASCUJEVy8 | 11 |
| 7 | Tue | Replication, RPO and RTO | — | doc | free | Master-replica replication | Arpit Bhayani | https://arpitbhayani.me/blogs/master-replica-replication | — |
| 7 | Tue | Replication, RPO and RTO | — | doc | free | MySQL replication internals | Arpit Bhayani | https://arpitbhayani.me/blogs/mysql-replication-internals | — |
| 7 | Tue | Replication, RPO and RTO | — | doc | free | Multi-master replication | Arpit Bhayani | https://arpitbhayani.me/blogs/multi-master-replication | — |
| 7 | Tue | Replication, RPO and RTO | — | doc | free | Leaderless replication | Arpit Bhayani | https://arpitbhayani.me/blogs/leaderless-replication | — |
| 7 | Tue | Replication, RPO and RTO | — | video | free | How Bitbucket reduced master database load by 50% and solved read-your-write consistency | Arpit Bhayani | https://www.youtube.com/watch?v=sbDVs71wIVk | 19 |
| 7 | Tue | Replication, RPO and RTO | — | video | free | GitHub outage: how databases are managed in production | Arpit Bhayani | https://www.youtube.com/watch?v=4mVJQJbw6Vw | 24 |
| 7 | Wed | AWS: RDS, S3, SQS, SNS, CloudWatch | — | doc | free | What is Amazon RDS? | AWS docs | https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Welcome.html | — |
| 7 | Wed | AWS: RDS, S3, SQS, SNS, CloudWatch | — | doc | free | What is Amazon SQS? | AWS docs | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html | — |
| 7 | Wed | AWS: RDS, S3, SQS, SNS, CloudWatch | — | video | free | AWS Cloud Practitioner course: Storage services (S3) | freeCodeCamp | https://www.youtube.com/watch?v=NhDYbskXRgc&t=21757s | 38 |
| 7 | Wed | AWS: RDS, S3, SQS, SNS, CloudWatch | — | video | free | AWS Cloud Practitioner course: Databases (RDS) | freeCodeCamp | https://www.youtube.com/watch?v=NhDYbskXRgc&t=24015s | 30 |
| 7 | Wed | AWS: RDS, S3, SQS, SNS, CloudWatch | — | video | free | AWS SQS vs SNS vs EventBridge: when to use what | Be A Better Dev | https://www.youtube.com/watch?v=RoKAEzdcr7k | 23 |
| 7 | Wed | AWS: RDS, S3, SQS, SNS, CloudWatch | — | video | free | AWS Cloud Practitioner course: Logging (CloudWatch) | freeCodeCamp | https://www.youtube.com/watch?v=NhDYbskXRgc&t=39213s | 14 |
| 7 | Wed | Hot shards and shuffle sharding | — | video | free | How Shopify avoids hot shards by moving data across databases without any downtime | Arpit Bhayani | https://www.youtube.com/watch?v=7v-wrJjcg4k | 21 |
| 7 | Wed | Hot shards and shuffle sharding | — | video | free | Fault isolation using shuffle sharding | Conf42 SRE 2021 (Andrew Robinson) | https://www.youtube.com/watch?v=Ag0Yn7CzYSY | 15 |
| 7 | Wed | Hot shards and shuffle sharding | — | doc | free | Workload isolation using shuffle sharding | AWS | https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding | — |
| 7 | Wed | Hot shards and shuffle sharding | — | video | free | How GitHub sharded their databases without downtime | Arpit Bhayani | https://www.youtube.com/watch?v=Tq1fif3rcnQ | 20 |
| 7 | Thu | Online Auction (option) | online-auction | doc | free | Online auction system LLD & design | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/online-auction-system.md | — |
| 7 | Thu | Online Auction (option) | online-auction | doc | premium | Online Auction | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/online-auction | — |
| 7 | Thu | Online Auction (option) | online-auction | video | free | Senior/Staff Mock Interview: Design Online Auction | Hello Interview | https://www.youtube.com/watch?v=o8nSXW-B7Rw | 63 |
| 7 | Thu | Online Auction (option) | online-auction | video | free | Online Auction & Bidding Service | System Design Fight Club | https://www.youtube.com/watch?v=g8XqFuDkga0 | 29 |
| 7 | Thu | Multi-region active-active, data residency and CRDTs conflict resolution | multi-region-active-active-ledger | video | free | CRDTs - Stop Worrying About Write Conflicts | Jordan has no life | https://www.youtube.com/watch?v=FG5Varj1Ows | 16 |
| 7 | Thu | Multi-region active-active, data residency and CRDTs conflict resolution | multi-region-active-active-ledger | video | free | Should Both Regions Handle Traffic? (Active-Active vs Active-Passive) | Engineering Systems | https://www.youtube.com/watch?v=tfxp6eqyR80 | 7 |
| 7 | Thu | Multi-region active-active, data residency and CRDTs conflict resolution | multi-region-active-active-ledger | doc | free | CRDT.tech (conflict-free replicated data types) | CRDT.tech | https://crdt.tech/ | — |
| 7 | Thu | Multi-region active-active, data residency and CRDTs conflict resolution | multi-region-active-active-ledger | doc | free | Static stability using Availability Zones | AWS Builders' Library | https://aws.amazon.com/builders-library/static-stability-using-availability-zones/ | — |
| 7 | Thu | Multi-region active-active, data residency and CRDTs conflict resolution | multi-region-active-active-ledger | doc | free | Avoiding fallback in distributed systems | AWS Builders' Library | https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/ | — |
| 7 | Thu | Multi-region active-active, data residency and CRDTs conflict resolution | multi-region-active-active-ledger | doc | free | Patterns of Distributed Systems | Martin Fowler | https://martinfowler.com/articles/patterns-of-distributed-systems/ | — |
| 7 | Thu | Web Crawler (option) | web-crawler | doc | free | Design a web crawler | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/web-crawler | — |
| 7 | Thu | Web Crawler (option) | web-crawler | video | free | Design a Web Crawler | Hello Interview | https://www.youtube.com/watch?v=krsuaUp__pM | 65 |
| 7 | Thu | Maths: quorum | — | video | free | Distributed Systems 5.2: Quorums | Martin Kleppmann | https://www.youtube.com/watch?v=uNxl3BFcKSA | 10 |
| 7 | Thu | Maths: quorum | — | doc | free | Patterns of Distributed Systems (Quorum & Replication) | Martin Fowler | https://martinfowler.com/articles/patterns-of-distributed-systems/ | — |
| 7 | Fri | Paper: Dynamo | — | video | free | Dynamo: Why Amazon Ditched SQL | Jordan has no life | https://www.youtube.com/watch?v=TtrmHQCGbb0 | 49 |
| 7 | Fri | Paper: Dynamo | — | video | free | Amazon DynamoDB: paper explained | Arpit Bhayani | https://www.youtube.com/watch?v=LnqKfLcszEg | 93 |
| 7 | Sat | Flash Sale | flash-sale | doc | premium | Flash Sale | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/flash-sale | — |
| 7 | Sat | Flash Sale | flash-sale | doc | free | Shopify inventory reservations | Hello Interview | https://www.hellointerview.com/learn/system-design/in-the-wild/shopify-inventory-reservations | — |
| 7 | Sat | Flash Sale | flash-sale | video | free | Senior Mock Interview: Design an e-commerce platform | Hello Interview | https://www.youtube.com/watch?v=RuGY_1pap74 | 72 |
| 7 | Sat | LLD: multilevel cache | — | repo | free | LRU cache problem and Java solution | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/lru-cache.md | — |
| 7 | Sun | Capstone: outbox, retries and signed webhooks | — | video | free | What is the Transactional Outbox Pattern? | Confluent | https://www.youtube.com/watch?v=5YLpjPmsPCA | 6 |
| 7 | Sun | Capstone: outbox, retries and signed webhooks | — | video | free | The Outbox Pattern is seriously underrated | Software Developer Diaries | https://www.youtube.com/watch?v=7Js-4GuNogM | 16 |
| 7 | Sun | Capstone: outbox, retries and signed webhooks | — | doc | free | Receive Stripe events in your webhook endpoint | Stripe | https://docs.stripe.com/webhooks | — |
| 7 | Week | DSA: timed mixed sets | — | video | free | How to solve a Google coding interview question | Life at Google | https://www.youtube.com/watch?v=Ti5vfu9arXQ | 26 |
| 8 | Mon | Real-time updates | — | video | free | How WebSockets work (vs polling and long polling) | ByteMonk | https://www.youtube.com/watch?v=pnj3Jbho5Ck | 5 |
| 8 | Mon | Real-time updates | — | doc | partial | Real-time Updates | Hello Interview | https://www.hellointerview.com/learn/system-design/patterns/realtime-updates | — |
| 8 | Mon | Real-time updates | — | doc | free | Server-sent events | MDN | https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events | — |
| 8 | Mon | Real-time updates | — | video | free | Server-Sent Events Crash Course | Hussein Nasser | https://www.youtube.com/watch?v=4HlNv1qpZFY | 30 |
| 8 | Mon | Real-time updates | — | video | free | How WebSockets work: deep dive (the handshake) | ByteMonk | https://www.youtube.com/watch?v=G0_e02DdH7I | 10 |
| 8 | Tue | API gateway | — | doc | free | API Gateway deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/api-gateway | — |
| 8 | Tue | API gateway | — | doc | free | API Gateway 101 | ByteByteGo | https://bytebytego.com/guides/api-gateway-101/ | — |
| 8 | Tue | API gateway | — | video | free | API Gateways in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=7-6F3b14baA | 6 |
| 8 | Tue | API gateway | — | video | free | API Gateway and microservices architecture (Hindi) | Concept && Coding | https://www.youtube.com/watch?v=dkgxvnk8cWw | 23 |
| 8 | Tue | API gateway | — | video | free | API gateway vs load balancer | ByteMonk | https://www.youtube.com/watch?v=_ErhwTPSpws | 9 |
| 8 | Tue | Scaling WebSockets | — | video | free | How to scale WebSockets to millions of connections | Ably Realtime | https://www.youtube.com/watch?v=vXJsJ52vwAA | 14 |
| 8 | Tue | Scaling WebSockets | — | repo | free | System design exercises in Go: the SSE and broker exercises | Arpit Bhayani's course | https://github.com/addi-11/system-design-excercises | — |
| 8 | Tue | Scaling WebSockets | — | video | free | Why and how Trello moved from RabbitMQ to Kafka for WebSocket real-time updates | Arpit Bhayani | https://www.youtube.com/watch?v=LJzS6dUV-GE | 23 |
| 8 | Wed | Kubernetes basics | — | video | free | From zero to Kubernetes hero: pods, clusters, scaling (5 min) | ByteMonk | https://www.youtube.com/watch?v=Dwufy7QtZR0 | 6 |
| 8 | Wed | Kubernetes basics | — | doc | free | Kubernetes concepts | Kubernetes docs | https://kubernetes.io/docs/concepts/ | — |
| 8 | Wed | Kubernetes basics | — | video | free | Kubernetes course: main components and architecture | TechWorld with Nana | https://www.youtube.com/watch?v=X48VuDVv0do&t=320s | 29 |
| 8 | Wed | Kubernetes basics | — | video | free | Kubernetes course: minikube, kubectl and YAML | TechWorld with Nana | https://www.youtube.com/watch?v=X48VuDVv0do&t=2087s | 41 |
| 8 | Wed | Leader election and fencing | — | video | free | How Leader Election works in Distributed Systems | ByteMonk | https://www.youtube.com/watch?v=TzwiGTbUSHg | 4 |
| 8 | Wed | Leader election and fencing | — | video | free | Understand Raft without breaking your brain | ankush | https://www.youtube.com/watch?v=IujMVjKvWP4 | 9 |
| 8 | Wed | Leader election and fencing | — | video | free | How a distributed lock works, with Redis | ByteMonk | https://www.youtube.com/watch?v=qY4MfWv01pI | 10 |
| 8 | Wed | Leader election and fencing | — | doc | free | Raft, visualised | The Secret Lives of Data | https://thesecretlivesofdata.com/raft/ | — |
| 8 | Wed | Leader election and fencing | — | doc | free | Why consensus | Arpit Bhayani | https://arpitbhayani.me/blogs/why-consensus | — |
| 8 | Wed | Leader election and fencing | — | doc | free | Heartbeats in distributed systems | Arpit Bhayani | https://arpitbhayani.me/blogs/heartbeats-in-distributed-systems | — |
| 8 | Wed | Leader election and fencing | — | doc | free | How to do distributed locking (fencing tokens) | Martin Kleppmann | https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html | — |
| 8 | Wed | Leader election and fencing | — | doc | premium | ZooKeeper deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/zookeeper | — |
| 8 | Wed | Leader election and fencing | — | video | free | LCR algorithm for leader election in distributed systems | Arpit Bhayani | https://www.youtube.com/watch?v=NDBJr37dBzc | 14 |
| 8 | Wed | Leader election and fencing | — | video | free | HS algorithm for leader election in distributed systems | Arpit Bhayani | https://www.youtube.com/watch?v=inzQQm-kXCo | 19 |
| 8 | Thu | FB Live Comments (option) | fb-live-comments | doc | free | Design FB Live Comments | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-live-comments | — |
| 8 | Thu | FB Live Comments (option) | fb-live-comments | video | free | Design Live Comments | Hello Interview | https://www.youtube.com/watch?v=LjLx0fCd1k8 | 56 |
| 8 | Thu | LeetCode (option) | leetcode | doc | free | Design LeetCode | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/leetcode | — |
| 8 | Thu | LeetCode (option) | leetcode | video | free | Design LeetCode (Online Judge) | Hello Interview | https://www.youtube.com/watch?v=1xHADtekTNg | 64 |
| 8 | Thu | Maths: Bloom filter | — | video | free | Bloom Filters | ByteByteGo | https://www.youtube.com/watch?v=V3pzxngeLqw | 6 |
| 8 | Thu | Maths: Bloom filter | — | doc | free | Bloom filter (derivation and optimal hash count) | Wikipedia | https://en.wikipedia.org/wiki/Bloom_filter | — |
| 8 | Thu | Maths: Bloom filter | — | video | free | Bloom Filters explained by example | Hussein Nasser | https://www.youtube.com/watch?v=gBygn3cVP80 | 9 |
| 8 | Thu | Maths: Bloom filter | — | video | free | How big tech checks your username in milliseconds (Bloom filters, tries and Redis in one design) | ByteMonk | https://www.youtube.com/watch?v=_l5Q5kKHtR8 | 11 |
| 8 | Fri | Paper: Chubby | — | video | free | Camille Fournier on the Chubby lock service | PapersWeLove | https://www.youtube.com/watch?v=kX9Z0F-eTt4 | 45 |
| 8 | Sat | WhatsApp | whatsapp | video | free | Chat app: WhatsApp and Messenger system design | ByteMonk | https://www.youtube.com/watch?v=xyLO8ZAk2KE | 10 |
| 8 | Sat | WhatsApp | whatsapp | doc | free | Design WhatsApp | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/whatsapp | — |
| 8 | Sat | WhatsApp | whatsapp | video | free | Design WhatsApp | Hello Interview | https://www.youtube.com/watch?v=cr6p0n0N-VA | 58 |
| 8 | Sat | LLD: task scheduler | — | repo | free | LLD problems with Java solutions | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design | — |
| 8 | Sun | Mock: how to prepare | — | video | free | How to Prepare for System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=Ru54dxzCyD0 | 18 |
| 8 | Sun | Capstone: webhooks and reconciliation | — | video | free | Implementing signature verification for webhooks | Hookdeck | https://www.youtube.com/watch?v=I2ZYUulreI4 | 11 |
| 8 | Sun | Capstone: webhooks and reconciliation | — | video | free | HMAC explained | Jan Goebel | https://www.youtube.com/watch?v=MKn3cxFNN1I | 7 |
| 8 | Sun | Capstone: webhooks and reconciliation | — | doc | free | Receive Stripe events in your webhook endpoint (signatures, retries, duplicates) | Stripe | https://docs.stripe.com/webhooks | — |
| 8 | Week | DSA: timed mixed sets | — | video | free | How to solve a Google coding interview question | Life at Google | https://www.youtube.com/watch?v=Ti5vfu9arXQ | 26 |
| 9 | Mon | Vector databases | — | doc | partial | Vector Databases deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/vector-databases | — |
| 9 | Mon | Vector databases | — | doc | free | What is a vector database | Pinecone | https://www.pinecone.io/learn/vector-database/ | — |
| 9 | Mon | Vector databases | — | video | free | What is a Vector Database? | IBM Technology | https://www.youtube.com/watch?v=gl1r1XV0SLw | 10 |
| 9 | Mon | Vector databases | — | video | free | Vector databases simply explained (embeddings and indexes) | AssemblyAI | https://www.youtube.com/watch?v=dN0lsF2cvm4 | 4 |
| 9 | Mon | Vector databases | — | video | free | Vector database search: the HNSW algorithm | Redis | https://www.youtube.com/watch?v=cZyTZ-EMskI | 13 |
| 2 | Fri | Raw LLM SDKs and tool calling | — | video | free | Embeddings, vector databases, agents, RAG and MCP: how modern AI systems work | ByteMonk | https://www.youtube.com/watch?v=PByDzuOrkek | 10 |
| 2 | Fri | Raw LLM SDKs and tool calling | — | doc | free | OpenAI Cookbook (raw SDK structured outputs and tool calling) | OpenAI | https://cookbook.openai.com/ | — |
| 2 | Fri | Raw LLM SDKs and tool calling | — | doc | free | AI Engineer Roadmap | roadmap.sh | https://roadmap.sh/ai-engineer | — |
| 5 | Thu | Hybrid RAG and reranking | enterprise-hybrid-rag | video | free | How to build a scalable RAG system for AI apps (full architecture) | ByteMonk | https://www.youtube.com/watch?v=4KiiKQ9RVvA | 16 |
| 5 | Thu | Hybrid RAG and reranking | enterprise-hybrid-rag | doc | free | Contextual Retrieval (BM25 + dense + reranking) | Anthropic Engineering | https://www.anthropic.com/engineering/contextual-retrieval | — |
| 5 | Thu | Hybrid RAG and reranking | enterprise-hybrid-rag | doc | free | AI Engineering book resources (RAG and retrieval) | Chip Huyen | https://github.com/chiphuyen/aie-book | — |
| 5 | Thu | Hybrid RAG and reranking | enterprise-hybrid-rag | doc | free | Interactive RAG chunking and retrieval lab | Fanout.sh | https://fanout.sh | — |
| 8 | Thu | Context engineering and agent memory | — | video | free | AI agent system design explained | Aishwarya Srinivasan | https://www.youtube.com/watch?v=mwN75EiGfCE | 27 |
| 8 | Thu | Context engineering and agent memory | — | doc | free | Effective context engineering for AI agents | Anthropic Engineering | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | — |
| 8 | Thu | Context engineering and agent memory | — | doc | free | AI Agents Roadmap | roadmap.sh | https://roadmap.sh/ai-agents | — |
| 9 | Mon | Probabilistic engineering: evals and LLMOps | ai-eval-observability-pipeline | video | free | AI agent system design explained | Aishwarya Srinivasan | https://www.youtube.com/watch?v=mwN75EiGfCE | 27 |
| 9 | Mon | Probabilistic engineering: evals and LLMOps | ai-eval-observability-pipeline | doc | free | OWASP Top 10 for LLM Applications | OWASP | https://genai.owasp.org/llm-top-10/ | — |
| 9 | Mon | Probabilistic engineering: evals and LLMOps | ai-eval-observability-pipeline | doc | free | RAGAS available metrics (faithfulness and recall) | RAGAS docs | https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/ | — |
| 9 | Mon | Probabilistic engineering: evals and LLMOps | ai-eval-observability-pipeline | doc | free | DeepEval getting started (LLM unit tests & CI) | DeepEval docs | https://docs.confident-ai.com/docs/getting-started | — |
| 9 | Mon | Probabilistic engineering: evals and LLMOps | ai-eval-observability-pipeline | doc | free | Langfuse evaluation overview | Langfuse docs | https://langfuse.com/docs/evaluation/overview | — |
| 9 | Mon | Probabilistic engineering: evals and LLMOps | ai-eval-observability-pipeline | doc | free | AI Engineering book resources (evaluation methodology) | Chip Huyen | https://github.com/chiphuyen/aie-book | — |
| 9 | Tue | LLM systems | — | doc | free | Building effective agents | Anthropic Engineering | https://www.anthropic.com/engineering/building-effective-agents | — |
| 9 | Tue | LLM systems | — | doc | free | Model Context Protocol (MCP) introduction | MCP | https://modelcontextprotocol.io/introduction | — |
| 9 | Tue | LLM systems | — | video | free | AI agent system design explained | Aishwarya Srinivasan | https://www.youtube.com/watch?v=mwN75EiGfCE | 27 |
| 9 | Tue | LLM systems | — | video | free | Embeddings, vector databases, agents, RAG and MCP: how modern AI systems work | ByteMonk | https://www.youtube.com/watch?v=PByDzuOrkek | 10 |
| 9 | Tue | LLM systems | — | video | free | How to build a scalable RAG system for AI apps (full architecture) | ByteMonk | https://www.youtube.com/watch?v=4KiiKQ9RVvA | 16 |
| 9 | Wed | Ingress, config, probes, HPA | — | doc | free | Kubernetes Ingress concepts | Kubernetes docs | https://kubernetes.io/docs/concepts/services-networking/ingress/ | — |
| 9 | Wed | Ingress, config, probes, HPA | — | doc | free | Horizontal Pod Autoscaling (HPA) | Kubernetes docs | https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/ | — |
| 9 | Wed | Ingress, config, probes, HPA | — | video | free | Kubernetes course: ConfigMap and Secret in the MongoDB demo | TechWorld with Nana | https://www.youtube.com/watch?v=X48VuDVv0do&t=4576s | 30 |
| 9 | Wed | Ingress, config, probes, HPA | — | video | free | Kubernetes course: Ingress explained | TechWorld with Nana | https://www.youtube.com/watch?v=X48VuDVv0do&t=7312s | 22 |
| 9 | Wed | Load balancers and single points of failure | — | video | free | How to avoid a single point of failure in distributed systems | Gaurav Sen | https://www.youtube.com/watch?v=-BOysyYErLY | 7 |
| 9 | Wed | Load balancers and single points of failure | — | video | free | Top 6 Load Balancing Algorithms Every Developer Should Know | ByteByteGo | https://www.youtube.com/watch?v=dBmxNsS3BGE | 5 |
| 9 | Wed | Load balancers and single points of failure | — | repo | free | System design exercises in Go: load balancers and consistent hashing | Arpit Bhayani's course | https://github.com/addi-11/system-design-excercises | — |
| 9 | Wed | Load balancers and single points of failure | — | video | free | Load balancers are not magic: dissecting the Atlassian outage | Arpit Bhayani | https://www.youtube.com/watch?v=KwGyA6B7qrI | 13 |
| 9 | Wed | Load balancers and single points of failure | — | video | free | What are L4 load balancers and how do they work? | Arpit Bhayani | https://www.youtube.com/watch?v=RcarDmgWezY | 18 |
| 9 | Wed | Load balancers and single points of failure | — | video | free | How Google designed highly available load balancers using anycast | Arpit Bhayani | https://www.youtube.com/watch?v=WjT253DBlXk | 45 |
| 9 | Thu | Notification System (option) | notification-system | doc | premium | Notification System | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/notification-system | — |
| 9 | Thu | Notification System (option) | notification-system | doc | free | Design a scalable notification service | AlgoMaster | https://blog.algomaster.io/p/design-a-scalable-notification-service | — |
| 9 | Thu | Notification System (option) | notification-system | doc | free | How Razorpay's notification service handles increasing load | Razorpay Engineering | https://engineering.razorpay.com/how-razorpays-notification-service-handles-increasing-load-f787623a490f | — |
| 9 | Thu | Notification System (option) | notification-system | video | free | System Design Interview: Notification Service | System Design Interview | https://www.youtube.com/watch?v=bBTPZ9NdSk8 | 25 |
| 9 | Thu | Notification System (option) | notification-system | video | free | Notification Service at Scale (1 Billion/Day), mock interview | Intervue | https://www.youtube.com/watch?v=lQar05ZOq7g | 58 |
| 9 | Thu | Notification System (option) | notification-system | video | free | Notification service system design (billions of users) | codeKarle | https://www.youtube.com/watch?v=CUwt9_l0DOg | 21 |
| 9 | Thu | Notification System (option) | notification-system | video | free | Publisher-subscriber pattern | ByteMonk | https://www.youtube.com/watch?v=algmP8MGeL4 | 9 |
| 9 | Thu | Job Scheduler (option) | job-scheduler | doc | premium | Job Scheduler | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/job-scheduler | — |
| 9 | Thu | Job Scheduler (option) | job-scheduler | doc | free | Slack job queue | Hello Interview | https://www.hellointerview.com/learn/system-design/in-the-wild/slack-job-queue | — |
| 9 | Thu | Job Scheduler (option) | job-scheduler | video | free | Job Scheduler: System Design Interview | interviewing.io | https://www.youtube.com/watch?v=Bt6mVg5ivyQ | 64 |
| 9 | Thu | Maths: tail latency | — | video | free | Percentile tail latency explained (95%, 99%) | Hussein Nasser | https://www.youtube.com/watch?v=3JdQOExKtUY | 6 |
| 9 | Thu | Maths: tail latency | — | doc | free | The Tail at Scale (Dean & Barroso) | Google Research | https://research.google/pubs/the-tail-at-scale/ | — |
| 9 | Thu | Maths: tail latency | — | video | free | Achieving rapid response times in large online services (Jeff Dean) | O'Reilly | https://www.youtube.com/watch?v=1-3Ahy7Fxsc | 28 |
| 9 | Fri | Paper: vLLM and PagedAttention | — | video | free | What is vLLM? Efficient AI inference for large language models | IBM Technology | https://www.youtube.com/watch?v=McLdlg5Gc9s | 5 |
| 9 | Fri | Paper: vLLM and PagedAttention | — | video | free | Fast LLM Serving with vLLM and PagedAttention | Anyscale | https://www.youtube.com/watch?v=5ZlavKF_98U | 32 |
| 9 | Sat | ChatGPT | chatgpt | doc | premium | ChatGPT | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/chatgpt | — |
| 9 | Sat | ChatGPT | chatgpt | doc | free | Anatomy of a high-throughput LLM inference system | vLLM | https://vllm.ai/blog/2025-09-05-anatomy-of-vllm | — |
| 9 | Sat | ChatGPT | chatgpt | video | free | Design ChatGPT, mock interview | Aced (formerly Exponent) | https://www.youtube.com/watch?v=I9-PUPYZyiw | 35 |
| 9 | Sat | LLD: movie ticket booking | — | repo | free | Movie ticket booking LLD and Java solution | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/movie-ticket-booking-system.md | — |
| 9 | Sat | LLD: movie ticket booking | — | video | free | LLD of BookMyShow (Hindi) | Concept && Coding | https://www.youtube.com/watch?v=wCyzvDn3Pp8 | 36 |
| 9 | Sun | Capstone: observability | — | doc | free | OpenTelemetry Go getting started | OpenTelemetry docs | https://opentelemetry.io/docs/languages/go/getting-started/ | — |
| 9 | Sun | Capstone: observability | — | video | free | Distributed tracing in microservices | ByteMonk | https://www.youtube.com/watch?v=XYvQHjWJJTE | 7 |
| 9 | Sun | Capstone: observability | — | video | free | OpenTelemetry Go tutorial: tracing with Grafana and Tempo | Anton Putra | https://www.youtube.com/watch?v=ZIN7H00ulQw | 13 |
| 9 | Week | DSA: timed mixed sets | — | video | free | Mock Google coding interview with a Meta intern | NeetCode | https://www.youtube.com/watch?v=46dZH7LDbf8 | 47 |
| 10 | Mon | Elasticsearch | — | video | free | Elasticsearch in 10 minutes | ByteMonk | https://www.youtube.com/watch?v=6k6-OeWZTYY | 9 |
| 10 | Mon | Elasticsearch | — | doc | free | Elasticsearch deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/elasticsearch | — |
| 10 | Mon | Elasticsearch | — | video | free | Elasticsearch from the bottom up | EuroPython 2014 | https://www.youtube.com/watch?v=PpX7J-G2PEo | 37 |
| 10 | Mon | Elasticsearch | — | video | free | Elasticsearch Deep Dive | Hello Interview | https://www.youtube.com/watch?v=PuZvF2EyfBM | 44 |
| 10 | Tue | Long-running tasks | — | doc | partial | Managing Long Running Tasks | Hello Interview | https://www.hellointerview.com/learn/system-design/patterns/long-running-tasks | — |
| 10 | Tue | Long-running tasks | — | doc | free | Slack job queue | Hello Interview | https://www.hellointerview.com/learn/system-design/in-the-wild/slack-job-queue | — |
| 10 | Tue | Long-running tasks | — | video | free | System Design Interview: Distributed Message Queue | System Design Interview | https://www.youtube.com/watch?v=iJLL-KPqBpM | 26 |
| 10 | Tue | Long-running tasks | — | video | free | Message Queues in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=1ISRd0bS714 | 27 |
| 10 | Wed | Inference economics | llm-gateway-semantic-cache | doc | free | Assisted generation & speculative decoding | Hugging Face | https://huggingface.co/blog/assisted-generation | — |
| 10 | Wed | Inference economics | llm-gateway-semantic-cache | doc | free | LiteLLM proxy & model routing docs | LiteLLM | https://docs.litellm.ai/docs/ | — |
| 10 | Wed | Inference economics | llm-gateway-semantic-cache | video | free | What is vLLM? Efficient AI inference for large language models | IBM Technology | https://www.youtube.com/watch?v=McLdlg5Gc9s | 5 |
| 10 | Wed | Inference economics | — | video | free | Fast LLM Serving with vLLM and PagedAttention | Anyscale | https://www.youtube.com/watch?v=5ZlavKF_98U | 32 |
| 10 | Wed | Inference economics | — | doc | free | Anatomy of a high-throughput LLM inference system | vLLM | https://vllm.ai/blog/2025-09-05-anatomy-of-vllm | — |
| 10 | Wed | Inference economics | — | doc | free | Inference memory and KV-cache lab | Fanout.sh | https://fanout.sh | — |
| 10 | Wed | Helm | — | doc | free | Helm docs | Helm | https://helm.sh/docs/ | — |
| 10 | Wed | Helm | — | video | free | What is Helm in Kubernetes? | TechWorld with Nana | https://www.youtube.com/watch?v=-ykwb1d0DXU | 14 |
| 10 | Thu | FB Post Search (option) | fb-post-search | doc | free | Design FB Post Search | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-post-search | — |
| 10 | Thu | FB Post Search (option) | fb-post-search | video | free | Design FB Post Search | Hello Interview | https://www.youtube.com/watch?v=l38XL9914fs | 68 |
| 10 | Thu | Maths: queues and utilisation | — | video | free | Queueing theory (simple) | Liz Thompson | https://www.youtube.com/watch?v=ch0MRQcZSUE | 9 |
| 10 | Thu | Maths: queues and utilisation | — | doc | free | Kingman's formula (queue wait and variance) | Wikipedia | https://en.wikipedia.org/wiki/Kingman%27s_formula | — |
| 10 | Thu | Maths: queues and utilisation | — | doc | free | Using load shedding to avoid overload | Amazon Builders' Library | https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/ | — |
| 10 | Fri | Paper: Understanding Inverse Document Frequency | — | video | free | Term Frequency Inverse Document Frequency (TF-IDF) explained | DataMListic | https://www.youtube.com/watch?v=zLMEnNbdh4Q | 9 |
| 10 | Fri | Paper: Understanding Inverse Document Frequency | — | video | free | Inverted index: the data structure behind search engines | Arpit Bhayani | https://www.youtube.com/watch?v=iHHqnyThrqE | 15 |
| 10 | Sat | FB News Feed | fb-news-feed | video | free | Twitter timeline architecture: fanout (the feed idea in 5 minutes) | ByteMonk | https://www.youtube.com/watch?v=FEkXjNFrL1o | 6 |
| 10 | Sat | FB News Feed | fb-news-feed | doc | free | Design FB News Feed | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-news-feed | — |
| 10 | Sat | FB News Feed | fb-news-feed | video | free | Design FB News Feed | Hello Interview | https://www.youtube.com/watch?v=Qj4-GruzyDU | 26 |
| 10 | Sat | LLD: in-memory database | — | repo | free | LLD problems with Java solutions | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design | — |
| 10 | Sun | Capstone: load test | — | doc | free | Grafana k6 load testing docs | Grafana k6 | https://grafana.com/docs/k6/latest/ | — |
| 10 | Sun | Capstone: load test | — | video | free | How to do performance testing with k6 | Alex Hyett | https://www.youtube.com/watch?v=ghuo8m7AXEM | 10 |
| 10 | Sun | Mock: watch one first | — | video | free | Senior mock interview: design an e-commerce platform | Hello Interview | https://www.youtube.com/watch?v=RuGY_1pap74 | 72 |
| 10 | Week | Story: architecture walkthrough | — | video | free | System Design Interview: a step-by-step guide | ByteByteGo | https://www.youtube.com/watch?v=i7twT3x5yv8 | 10 |
| 10 | Week | DSA: interview format | — | video | free | Mock Google coding interview with a Meta intern | NeetCode | https://www.youtube.com/watch?v=46dZH7LDbf8 | 47 |
| 11 | Mon | Flink and stream processing | — | doc | partial | Flink deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/flink | — |
| 11 | Mon | Flink and stream processing | — | doc | free | Event time, watermarks and streams concepts | Confluent docs | https://docs.confluent.io/platform/current/streams/concepts.html | — |
| 11 | Mon | Flink and stream processing | — | video | free | Event Time and Watermarks | Ververica | https://www.youtube.com/watch?v=QVDJFZVHZ3c | 12 |
| 11 | Tue | Big-data data structures | — | doc | premium | Data Structures for Big Data | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/data-structures-for-big-data | — |
| 11 | Tue | Big-data data structures | — | doc | free | Probabilistic data types (Bloom, HyperLogLog, count-min, top-k) | Redis docs | https://redis.io/docs/latest/develop/data-types/probabilistic/ | — |
| 11 | Tue | Big-data data structures | — | doc | free | Count-min sketch: the art and science of estimating stuff | Redis | https://redis.io/blog/count-min-sketch-the-art-and-science-of-estimating-stuff/ | — |
| 11 | Tue | Big-data data structures | — | video | free | Data Structures for Big Data: Bloom filters, count-min sketch, HyperLogLog | Hello Interview | https://www.youtube.com/watch?v=IgyU0iFIoqM | 26 |
| 11 | Tue | Big-data data structures | — | video | free | HyperLogLog: Facebook's algorithm to count distinct elements | Gaurav Sen | https://www.youtube.com/watch?v=eV1haPUt0NU | 11 |
| 11 | Tue | Picking the store: columnar and graph | — | video | free | How to choose the right database? | ByteByteGo | https://www.youtube.com/watch?v=kkeFE6iRfMM | 7 |
| 11 | Tue | Picking the store: columnar and graph | — | video | free | What is a columnar database? (vs row-oriented) | Anton Putra | https://www.youtube.com/watch?v=1MnvuNg33pA | 8 |
| 11 | Tue | Picking the store: columnar and graph | — | doc | free | What is a columnar database? | ClickHouse docs | https://clickhouse.com/docs/faq/general/columnar-database | — |
| 11 | Tue | Picking the store: columnar and graph | — | doc | free | How indexes work on partitioned and sharded data | Arpit Bhayani | https://arpitbhayani.me/blogs/how-indexes-work-on-partitioned-and-sharded-data | — |
| 11 | Tue | Picking the store: columnar and graph | — | video | free | How indexes work in distributed databases, their trade-offs and challenges | Arpit Bhayani | https://www.youtube.com/watch?v=eQ3eNd5WbH8 | 16 |
| 11 | Wed | CI/CD with GitHub Actions | — | doc | free | GitHub Actions docs | GitHub | https://docs.github.com/en/actions | — |
| 11 | Wed | CI/CD with GitHub Actions | — | video | free | GitHub Actions Tutorial: basic concepts and CI/CD with Docker | TechWorld with Nana | https://www.youtube.com/watch?v=R8_veQiYBjI | 32 |
| 11 | Thu | YouTube Top K (option) | youtube-top-k | doc | free | Design YouTube's Top K videos | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/top-k | — |
| 11 | Thu | YouTube Top K (option) | youtube-top-k | video | free | Top-K System Design Interview Breakdown | Hello Interview | https://www.youtube.com/watch?v=y-tA2NW4LNY | 92 |
| 11 | Thu | YouTube Top K (option) | youtube-top-k | video | free | Top K Problem (Heavy Hitters) | System Design Interview | https://www.youtube.com/watch?v=kx-XDoPjoHw | 36 |
| 11 | Thu | Maths: count-min sketch | — | video | free | Count-min sketch: counting a stream of data | Tech Dummies | https://www.youtube.com/watch?v=ibxXO-b14j4 | 20 |
| 11 | Thu | Maths: count-min sketch | — | doc | free | Count–min sketch (error bounds derivation) | Wikipedia | https://en.wikipedia.org/wiki/Count%E2%80%93min_sketch | — |
| 11 | Fri | Paper: Probabilistic Counting (Flajolet and Martin) | — | video | free | Hyperloglog and Cardinality Estimation | Arpit Bhayani | https://www.youtube.com/watch?v=tOsb-tFoPCg | 13 |
| 11 | Fri | Paper: Probabilistic Counting (Flajolet and Martin) | — | video | free | HyperLogLog: Facebook's algorithm to count distinct elements | Gaurav Sen | https://www.youtube.com/watch?v=eV1haPUt0NU | 11 |
| 11 | Sat | Ad Click Aggregator | ad-click-aggregator | doc | free | Design an ad click aggregator | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/ad-click-aggregator | — |
| 11 | Sat | Ad Click Aggregator | ad-click-aggregator | video | free | Design an Ad Click Aggregator | Hello Interview | https://www.youtube.com/watch?v=Zcv_899yqhI | 62 |
| 11 | Sat | Ad Click Aggregator | ad-click-aggregator | doc | free | How Razorpay built real-time anomaly detection with Amazon MSK | AWS Big Data Blog | https://aws.amazon.com/blogs/big-data/how-razorpay-built-real-time-anomaly-detection-with-amazon-msk/ | — |
| 11 | Sat | LLD: Git-like version control | — | repo | free | LLD problems with Java solutions | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design | — |
| 11 | Sun | Capstone: failure injection in CI | — | repo | free | Toxiproxy (TCP fault injection proxy) | Shopify | https://github.com/Shopify/toxiproxy | — |
| 11 | Sun | Capstone: failure injection in CI | — | doc | free | DeepEval getting started (golden eval gate in CI) | DeepEval docs | https://docs.confident-ai.com/docs/getting-started | — |
| 11 | Sun | Capstone: failure injection in CI | — | video | free | Chaos engineering with Toxiproxy | Diego Pacheco | https://www.youtube.com/watch?v=GVLQPE11Re0 | 14 |
| 11 | Sun | Capstone: failure injection in CI | — | video | free | GitHub Actions: basic concepts and a CI/CD pipeline with Docker | TechWorld with Nana | https://www.youtube.com/watch?v=R8_veQiYBjI | 32 |
| 11 | Week | Story: your six STAR stories | — | video | free | Behavioral interview: common questions broken down | Hello Interview | https://www.youtube.com/watch?v=CAda15Tawlg | 67 |
| 11 | Week | Story: your six STAR stories | — | video | free | Behavioral interview discussion with an ex-Meta hiring committee member | Hello Interview | https://www.youtube.com/watch?v=bBvPQZmPXwQ | 40 |
| 11 | Week | Mocks: watch a full one first | — | video | free | Design ChatGPT, mock interview | Aced (formerly Exponent) | https://www.youtube.com/watch?v=I9-PUPYZyiw | 35 |
| 11 | Week | DSA: interview format | — | video | free | Mock Google coding interview with a Meta intern | NeetCode | https://www.youtube.com/watch?v=46dZH7LDbf8 | 47 |
| 12 | Mon | Proximity search | — | doc | free | Proximity Search deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/proximity-search | — |
| 12 | Mon | Proximity search | — | video | free | Geohashing and QuadTree Explained | DevMonk | https://www.youtube.com/watch?v=eBuHWBSu18Y | 21 |
| 12 | Mon | Proximity search | — | video | free | Proximity Search and Geospatial Indexes Explained | Hello Interview | https://www.youtube.com/watch?v=dQXdSxn7d1g | 17 |
| 12 | Tue | Cassandra (pick one) | — | doc | free | Cassandra deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/cassandra | — |
| 12 | Tue | Cassandra (pick one) | — | video | free | Cassandra Deep Dive | Hello Interview | https://www.youtube.com/watch?v=TD3-INhm60Q | 30 |
| 12 | Tue | DynamoDB (pick one) | — | doc | free | DynamoDB deep dive | Hello Interview | https://www.hellointerview.com/learn/system-design/deep-dives/dynamodb | — |
| 12 | Tue | DynamoDB (pick one) | — | video | free | DynamoDB Deep Dive | Hello Interview | https://www.youtube.com/watch?v=2X2SO3Y-af8 | 23 |
| 12 | Wed | Storage engines: LSM trees and B-trees | — | video | free | The Secret Sauce Behind NoSQL: LSM Tree | ByteByteGo | https://www.youtube.com/watch?v=I6jB0nM9SKU | 8 |
| 12 | Wed | Storage engines: LSM trees and B-trees | — | video | free | How Databases Actually Store Your Data (B-Trees vs LSM Trees) | ByteMonk | https://www.youtube.com/watch?v=Q9xD4J3tezw | 11 |
| 12 | Wed | Storage engines: LSM trees and B-trees | — | doc | free | Bitcask | Arpit Bhayani | https://arpitbhayani.me/blogs/bitcask | — |
| 12 | Wed | Storage engines: LSM trees and B-trees | — | repo | free | System design exercises in Go: LSM tree, B+ tree and Bitcask | Arpit Bhayani's course | https://github.com/addi-11/system-design-excercises | — |
| 12 | Wed | Storage engines: LSM trees and B-trees | — | video | free | Bitcask explained: a log-structured fast key-value store | Arpit Bhayani | https://www.youtube.com/watch?v=0WI_tJRUMqM | 16 |
| 12 | Wed | Storage engines: LSM trees and B-trees | — | video | free | Why do databases store data in B+ trees? | Arpit Bhayani | https://www.youtube.com/watch?v=09E-tVAUqQw | 30 |
| Extra | — | Terraform (optional) | — | doc | free | Terraform tutorials | HashiCorp | https://developer.hashicorp.com/terraform/tutorials | — |
| Extra | — | Terraform (optional) | — | video | free | Terraform explained in 15 mins | TechWorld with Nana | https://www.youtube.com/watch?v=l5k1ai_GBDE | 18 |
| 12 | Thu | Robinhood (option) | robinhood | video | free | What really happens when you buy a stock? | ByteMonk | https://www.youtube.com/watch?v=4wvIU0O1xro | 7 |
| 12 | Thu | Robinhood (option) | robinhood | doc | premium | Robinhood | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/robinhood | — |
| 12 | Thu | Robinhood (option) | robinhood | doc | free | Low-latency stock exchange | ByteByteGo | https://bytebytego.com/guides/guides/low-latency-stock-exchange/ | — |
| 12 | Thu | Robinhood (option) | robinhood | doc | free | The LMAX Architecture | Martin Fowler | https://martinfowler.com/articles/lmax.html | — |
| 12 | Thu | Robinhood (option) | robinhood | video | free | Design Robinhood: System Design Interview | interviewing.io | https://www.youtube.com/watch?v=q3H4pHuMBBM | 65 |
| 12 | Thu | Robinhood (option) | robinhood | video | free | Inside a real high-frequency trading system | ByteMonk | https://www.youtube.com/watch?v=iwRaNYa8yTw | 11 |
| 12 | Thu | Maths: geohash precision | — | video | free | Geohash: deep intuitive understanding in under 7 minutes | Jim O'Flaherty | https://www.youtube.com/watch?v=UaMzra18TD8 | 7 |
| 12 | Thu | Maths: geohash precision | — | doc | free | Geohash (grid subdivision and precision table) | Wikipedia | https://en.wikipedia.org/wiki/Geohash | — |
| 12 | Thu | Maths: geohash precision | — | doc | free | H3 hexagonal hierarchical spatial index docs | Uber H3 | https://h3geo.org/docs/ | — |
| 12 | Fri | Paper: MyRocks | — | video | free | MyRocks at Facebook and a Roadmap | Percona | https://www.youtube.com/watch?v=Hd-sT7DmzKM | 12 |
| 12 | Sat | Uber | uber | doc | free | Design a ride-sharing service like Uber | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/uber | — |
| 12 | Sat | Uber | uber | video | free | Design Uber | Hello Interview | https://www.youtube.com/watch?v=lsKU38RKQSo | 63 |
| 12 | Sat | Uber | uber | video | free | Uber system design: WebSockets and event-driven architecture | ByteMonk | https://www.youtube.com/watch?v=2WYjtfRyHzQ | 19 |
| 12 | Sun | Capstone: README, diagram and blog post | — | doc | free | Architecture patterns & RFC guide | Martin Fowler | https://martinfowler.com/articles/patterns-of-distributed-systems/ | — |
| 12 | Sun | Capstone: README, diagram and blog post | — | video | free | What Is a Design Doc in Software Engineering? (full example) | Clément Mihailescu | https://www.youtube.com/watch?v=bgHL41e7vgI | 16 |
| 12 | Week | Mocks: watch a full one first | — | video | free | Design Robinhood, mock interview | interviewing.io | https://www.youtube.com/watch?v=q3H4pHuMBBM | 65 |
| 12 | Week | DSA: interview format | — | video | free | Google coding interview with a Google software engineer | Sajjaad Khader | https://www.youtube.com/watch?v=Ebyesd3mPAA | 27 |
| 13 | Sat | Mock: wallet and double-entry ledger | — | video | free | Double-entry accounting in 2 minutes | Accounting Stuff | https://www.youtube.com/watch?v=cjO8qHM5Wjg | 4 |
| 13 | Sat | Mock: wallet and double-entry ledger | — | video | free | Banking Ledger: system design interview | interviewing.io | https://www.youtube.com/watch?v=AfkWaDALUsM | 63 |
| 13 | Sat | Mock: wallet and double-entry ledger | — | video | free | Design a Payment System | Code with Lucian | https://www.youtube.com/watch?v=olfaBgJrUBI | 32 |
| 13 | Week | DSA: interview format | — | video | free | Mock Google coding interview with a Meta intern | NeetCode | https://www.youtube.com/watch?v=46dZH7LDbf8 | 47 |
| 4–11 | Sat | LLD solutions | — | doc | partial | LLD problem breakdowns (requirements free, solutions locked) | Hello Interview | https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery | — |
| 4–11 | Sat | LLD solutions | — | repo | free | LLD problems with Java solutions | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design | — |
| 4–11 | Sat | LLD solutions | — | video | free | Concurrency in Low-Level Design Interviews | Hello Interview | https://www.youtube.com/watch?v=d8rmosXttTE | 22 |
| 4–11 | Sat | LLD solutions | — | video | free | Low-Level Design Interview: design Amazon Locker | Hello Interview | https://www.youtube.com/watch?v=s6nGkoGJhXk | 51 |
| 4–11 | Sat | LLD in Java | — | video | free | Concept && Coding LLD playlists (Hindi) | Concept && Coding | https://www.youtube.com/@ConceptAndCodingByShrayansh/playlists | — |
| Extra | — | YouTube | youtube | doc | free | Design YouTube | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/youtube | — |
| Extra | — | YouTube | youtube | video | free | Design YouTube | Hello Interview | https://www.youtube.com/watch?v=IUrQ5_g3XKs | 43 |
| Extra | — | Tinder | tinder | doc | free | Design Tinder | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/tinder | — |
| Extra | — | Tinder | tinder | video | free | Design Tinder | Hello Interview | https://www.youtube.com/watch?v=18Fg5Akhkqw | 73 |
| Extra | — | Instagram | instagram | doc | premium | Instagram | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/instagram | — |
| Extra | — | Instagram | instagram | doc | free | Design Instagram | AlgoMaster | https://algomaster.io/learn/system-design-interviews/design-instagram | — |
| Extra | — | Instagram | instagram | video | free | Designing INSTAGRAM: System Design of News Feed | Gaurav Sen | https://www.youtube.com/watch?v=QmX2NPkJTKg | 24 |
| Extra | — | Instagram | instagram | video | free | Instagram system design | ByteMonk | https://www.youtube.com/watch?v=YoS5cp0cirM | 17 |
| Extra | — | Metrics Monitoring | metrics-monitoring | doc | premium | Metrics Monitoring | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/metrics-monitoring | — |
| Extra | — | Metrics Monitoring | metrics-monitoring | doc | free | Prometheus overview (how a metrics system is built) | Prometheus docs | https://prometheus.io/docs/introduction/overview/ | — |
| Extra | — | Metrics Monitoring | metrics-monitoring | video | free | Design Metrics Monitoring & Alerting System | TechPrep | https://www.youtube.com/watch?v=T-8DgGQ7wUo | 21 |
| Extra | — | Metrics Monitoring | metrics-monitoring | video | free | How do time series databases work? | Hello Interview | https://www.youtube.com/watch?v=Qd76ZmfRs_Q | 37 |
| Extra | — | Paper: Designing Access Methods: The RUM Conjecture | — | video | free | Understanding database trade-offs: the RUM conjecture, paper explained | Arpit Bhayani | https://www.youtube.com/watch?v=ZxvulmKXIto | 8 |
| Extra | — | Reading papers | — | video | free | My process of reading, understanding and remembering research papers | Arpit Bhayani | https://www.youtube.com/watch?v=V5-KxHdmbDo | 14 |
| Extra | — | Yelp (geo search) | yelp | doc | free | H3 geospatial indexing docs | Uber H3 | https://h3geo.org/docs/ | — |
| Extra | — | Yelp (geo search) | yelp | video | free | Proximity Search and Geospatial Indexes Explained | Hello Interview | https://www.youtube.com/watch?v=dQXdSxn7d1g | 17 |
| Extra | — | S3-like blob store | s3-like-blob-store | doc | free | What is Amazon S3? (storage, durability, multipart) | AWS docs | https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html | — |
| Extra | — | S3-like blob store | s3-like-blob-store | video | free | Object Storage in System Design Interviews | Hello Interview | https://www.youtube.com/watch?v=RvaMHMxHjp4 | 13 |
| Extra | — | Online/offline indicator | online-offline-indicator | doc | free | Implementing health checks (heartbeats and TTLs) | AWS Builders' Library | https://aws.amazon.com/builders-library/implementing-health-checks/ | — |
| Extra | — | Online/offline indicator | online-offline-indicator | video | free | How WebSockets work (vs polling and long polling) | ByteMonk | https://www.youtube.com/watch?v=pnj3Jbho5Ck | 5 |
| Extra | — | Recommendation engine | recommendation-engine | doc | free | TAO: the power of the graph (offline/online serving) | Meta Engineering | https://engineering.fb.com/2013/06/25/core-infra/tao-the-power-of-the-graph/ | — |
| Extra | — | Recommendation engine | recommendation-engine | video | free | Design FB News Feed | Hello Interview | https://www.youtube.com/watch?v=Qj4-GruzyDU | 26 |
| Extra | — | Price tracking service | price-tracking-service | doc | free | System Design Primer (async scrapers and queues) | GitHub | https://github.com/donnemartin/system-design-primer | — |
| Extra | — | Price tracking service | price-tracking-service | video | free | Design a Web Crawler | Hello Interview | https://www.youtube.com/watch?v=krsuaUp__pM | 65 |
| Extra | — | Live stream with a CDN | live-stream-with-cdn | doc | free | Design YouTube (video segments and CDN fan-out) | Hello Interview | https://www.hellointerview.com/learn/system-design/problem-breakdowns/youtube | — |
| Extra | — | Live stream with a CDN | live-stream-with-cdn | video | free | Design YouTube | Hello Interview | https://www.youtube.com/watch?v=IUrQ5_g3XKs | 43 |
| Extra | — | Deep research agent | deep-research-agent | doc | free | How we built our multi-agent research system | Anthropic Engineering | https://www.anthropic.com/engineering/multi-agent-research-system | — |
| Extra | — | Deep research agent | deep-research-agent | video | free | AI agent system design explained | Aishwarya Srinivasan | https://www.youtube.com/watch?v=mwN75EiGfCE | 27 |
| Extra | — | Autonomous PR reviewer | autonomous-pr-reviewer | doc | free | Building effective agents (evaluator-optimizer loops) | Anthropic Engineering | https://www.anthropic.com/research/building-effective-agents | — |
| Extra | — | Autonomous PR reviewer | autonomous-pr-reviewer | video | free | AI agent system design explained | Aishwarya Srinivasan | https://www.youtube.com/watch?v=mwN75EiGfCE | 27 |
| Extra | — | Payment gateway | payment-gateway-like-razorpay | doc | free | PaymentIntents lifecycle and state machine | Stripe docs | https://docs.stripe.com/payments/paymentintents/lifecycle | — |
| Extra | — | Payment gateway | payment-gateway-like-razorpay | doc | free | How to avoid double payments | Airbnb Engineering | https://medium.com/airbnb-engineering/avoiding-double-payments-in-a-distributed-payments-system-2981f6b070bb | — |
| Extra | — | Payment gateway | payment-gateway-like-razorpay | video | free | Payment gateway, payment processor and payment security explained | ByteMonk | https://www.youtube.com/watch?v=hWQCiO04CXk | 7 |
| Extra | — | Agentic checkout gateway | agentic-checkout-gateway | doc | free | Model Context Protocol (MCP) introduction | MCP | https://modelcontextprotocol.io/introduction | — |
| Extra | — | Agentic checkout gateway | agentic-checkout-gateway | doc | free | OWASP Top 10 for LLM Applications | OWASP | https://genai.owasp.org/llm-top-10/ | — |
| Extra | — | Agentic checkout gateway | agentic-checkout-gateway | video | free | Embeddings, vector databases, agents, RAG and MCP | ByteMonk | https://www.youtube.com/watch?v=PByDzuOrkek | 10 |
| Extra | — | Payout system | payout-system | doc | free | Payouts overview (async settlement and failures) | Stripe docs | https://docs.stripe.com/payouts | — |
| Extra | — | Payout system | payout-system | video | free | System design: global payment processing (PayPal) | ByteMonk | https://www.youtube.com/watch?v=7MXV7RfNtv0 | 22 |
| Extra | — | Real-time fraud detection | real-time-fraud-detection | doc | free | Stripe Radar overview (rules + ML scoring budget) | Stripe docs | https://docs.stripe.com/radar | — |
| Extra | — | Real-time fraud detection | real-time-fraud-detection | doc | free | How Razorpay built real-time anomaly detection with Amazon MSK | AWS Big Data Blog | https://aws.amazon.com/blogs/big-data/how-razorpay-built-real-time-anomaly-detection-with-amazon-msk/ | — |
| Extra | — | Real-time fraud detection | real-time-fraud-detection | video | free | How Razorpay and streaming pipelines detect anomalies | ByteMonk | https://www.youtube.com/watch?v=hrvx8Nv9eQA | 9 |
| Extra | — | Stock order system | stock-order-system | doc | free | The LMAX Architecture | Martin Fowler | https://martinfowler.com/articles/lmax.html | — |
| Extra | — | Stock order system | stock-order-system | video | free | Inside a real high-frequency trading system | ByteMonk | https://www.youtube.com/watch?v=iwRaNYa8yTw | 11 |
| Extra | — | Reconciliation and settlement | reconciliation-and-merchant-settlement | doc | free | Reconciliation in Payment | ByteByteGo | https://bytebytego.com/guides/reconciliation-in-payment/ | — |
| Extra | — | Reconciliation and settlement | reconciliation-and-merchant-settlement | video | free | Design a Payment System | Code with Lucian | https://www.youtube.com/watch?v=olfaBgJrUBI | 32 |
| Extra | — | Double-entry wallet ledger | wallet-with-a-double-entry-ledger | doc | free | Accounting Patterns (double-entry narrative) | Martin Fowler | https://martinfowler.com/eaaDev/AccountingNarrative.html | — |
| Extra | — | Double-entry wallet ledger | wallet-with-a-double-entry-ledger | doc | free | TigerBeetle architecture (immutable ledger engine) | TigerBeetle | https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/ARCHITECTURE.md | — |
| Extra | — | Double-entry wallet ledger | wallet-with-a-double-entry-ledger | video | free | Banking Ledger: system design interview | interviewing.io | https://www.youtube.com/watch?v=AfkWaDALUsM | 63 |
| Extra | — | Subscription billing and dunning | subscription-billing-and-dunning | doc | free | Subscriptions billing overview and retries | Stripe docs | https://docs.stripe.com/billing/subscriptions/overview | — |
| Extra | — | Subscription billing and dunning | subscription-billing-and-dunning | video | free | Idempotency and intelligent retry (PayPal) | ByteMonk | https://www.youtube.com/watch?v=S3nq_Iq4eMI | 10 |
| Extra | — | Payment router or switch | payment-router-or-switch | repo | free | Hyperswitch, open-source payments switch | Juspay | https://github.com/juspay/hyperswitch | — |
| Extra | — | Payment router or switch | payment-router-or-switch | video | free | What is payment orchestration? (what Hyperswitch is for) | Juspay Hyperswitch | https://www.youtube.com/watch?v=soGqIo9KxsM | 5 |
| Extra | — | LLD: Pub-Sub / Message Broker | — | repo | free | In-memory Pub-Sub system LLD (Java) | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/pub-sub-system.md | — |
| Extra | — | LLD: Digital Wallet | — | repo | free | Digital wallet service LLD (Java) | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/digital-wallet-service.md | — |
| Extra | — | LLD: Music Player | — | repo | free | Music streaming service LLD (Java) | awesome-low-level-design | https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/music-streaming-service.md | — |
| Extra | — | URL Shortener guide | bitly | doc | free | URL shortening system design | SystemDesign.one | https://systemdesign.one/url-shortening-system-design/ | — |
| Extra | — | WhatsApp storage at scale | whatsapp | doc | free | How Discord stores trillions of messages | Discord Engineering | https://discord.com/blog/how-discord-stores-trillions-of-messages | — |
| Extra | — | Queue backlogs resilience | — | doc | free | Avoiding insurmountable queue backlogs | AWS Builders' Library | https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/ | — |
| Extra | — | Collaborative editor (CRDTs) | collaborative-editor-crdt | doc | free | CRDT.tech: Conflict-free Replicated Data Types overview | CRDT.tech | https://crdt.tech/ | — |
| Extra | — | Collaborative editor (CRDTs) | collaborative-editor-crdt | doc | free | Operational Transformation vs CRDTs explained | Martin Kleppmann | https://martin.kleppmann.com/2020/07/06/crdt-hard-parts-hydra.html | — |
| Extra | — | Collaborative editor (CRDTs) | collaborative-editor-crdt | video | free | CRDTs: The Hard Parts | Martin Kleppmann | https://www.youtube.com/watch?v=x7drE24geUw | 48 |
| Extra | — | Observability and tracing | observability-silent-failure-triage | doc | free | OpenTelemetry observability primer (traces, metrics, logs) | OpenTelemetry | https://opentelemetry.io/docs/concepts/observability-primer/ | — |
| Extra | — | Observability and tracing | observability-silent-failure-triage | doc | free | Service Level Objectives and Error Budgets (Google SRE Book) | Google SRE | https://sre.google/sre-book/service-level-objectives/ | — |
| Extra | — | Observability and tracing | observability-silent-failure-triage | video | free | Event-Driven Architecture: How Netflix and Uber Handle Billions of Events | ByteMonk | https://www.youtube.com/watch?v=hrvx8Nv9eQA | 9 |

### Free channels, and when to use each

| Channel | Use for | Weeks | Start with |
| --- | --- | --- | --- |
| Hello Interview | Design walkthroughs, core concepts and mocks (default) | All | https://www.youtube.com/@hello_interview |
| ByteByteGo | Quick visual refreshers; free payments and fintech guides | All | https://bytebytego.com/guides/payment-and-fintech/ |
| Hussein Nasser | Postgres, networking, real-time protocols | 1, 2, 8 | https://www.youtube.com/watch?v=q9jixKv4h2I |
| System Design Interview | Classic deep walkthroughs (queues, Top K, notifications) | 9–11 | https://www.youtube.com/watch?v=kx-XDoPjoHw |
| TechWorld with Nana | Docker, Kubernetes, Helm, GitHub Actions, Terraform | Every Wednesday | https://www.youtube.com/watch?v=3c-iBn73dDE |
| Aced (formerly Exponent) | Full mock interviews to watch before your own | 8+ | https://www.youtube.com/watch?v=L9TfZdODuFQ |
| ByteMonk | Short visual explainers: payments (PayPal), saga, Redis, WebSockets, circuit breaker, HFT | 2–12 | https://www.youtube.com/watch?v=7MXV7RfNtv0 |
| take U forward (Striver) | DSA by topic: arrays, binary search, graphs, DP, trees | 2–6 | https://www.youtube.com/watch?v=9kdHxplyl5I |
| Arpit Bhayani | Start here for most concept nights: isolation, replication, leader election, load balancers, storage engines, hot shards, and his paper walkthroughs (his links are listed first on every task) | 2–12 | https://www.youtube.com/watch?v=m6DtqSb1BDM |
| Computerphile, Martin Kleppmann | Intuition for the Thursday maths (collisions, quorums) | 1, 7 | https://www.youtube.com/watch?v=uNxl3BFcKSA |
| CodeNCode, Concept && Coding | LLD in Java | Every Saturday LLD | https://www.youtube.com/watch?v=wIo7igW3sW4 |
| Fanout.sh | Interactive labs: capacity, RAG chunking, KV-cache, tokenizer, agent control room | 2, 5, 8–10 | https://fanout.sh |
| roadmap.sh | Free AI Engineer, AI Agents and System Design skill trees | All | https://roadmap.sh/ai-engineer |
| Anthropic Engineering | Production blueprints for workflows, agents and context engineering | 8–9 | https://www.anthropic.com/engineering/building-effective-agents |
| SystemDesign.one | Free visual system design case studies and cheat sheets | All | https://systemdesign.one/ |
| Jordan has no life | DDIA deep dives, isolation levels, Dynamo, CRDTs | 2, 7 | https://www.youtube.com/@jordanhasnolife5163 |
| AWS Builders' Library | Production resilience: idempotency, retries, backoff, static stability, backlogs | 4–10 | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ |
| Stripe Engineering | Idempotency, webhooks, online migrations, PCI compliance, payouts | 1, 3, 6, 8 | https://stripe.com/blog/online-migrations |

Rule: start with one resource per topic (the first video), add the others only if it did not click, and always after your own attempt.
