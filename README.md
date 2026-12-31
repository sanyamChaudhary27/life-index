# Life Index

**Where do you stand in the story of us?**

**Live app:** https://life-index-sigma.vercel.app

Life Index is a full-stack web app that places you among everyone alive right now. Enter your birth date, optional minute, time zone, country of birth and the group you want to compare with, and get a live seniority rank — how many living people were born before you — built from UN World Population Prospects 2024 data. Create an account to track your rank over time, see your rank through your whole life, inspect humanity's age shape, and explore what-if scenarios.

Stack: Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS v4 · better-sqlite3 locally / libSQL (Turso) hosted · bcryptjs · Zod.

---

## Quick start

```bash
npm install
npm run dev
# open http://localhost:3000
```

Production build:

```bash
npm run build
npm start
# over plain HTTP locally, set ALLOW_INSECURE_COOKIES=true first (or use HTTPS)
```

The demographic model data ships in `public/model/v1/`, so the app runs without rebuilding the dataset. Locally, accounts are stored in SQLite at `data/app.db` (created automatically on first use).

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_PATH` | `./data/app.db` | Local SQLite database location |
| `TURSO_DATABASE_URL` | unset | libSQL/Turso URL (`libsql://…`). When set, the app uses the remote database instead of local SQLite — required on serverless hosts such as Vercel, where the filesystem is ephemeral. Also accepts `LIBSQL_DATABASE_URL`, or `DATABASE_URL` with a `libsql://` scheme. |
| `TURSO_AUTH_TOKEN` | unset | Auth token for the remote libSQL database (also `LIBSQL_AUTH_TOKEN` / `DATABASE_AUTH_TOKEN`). |
| `ALLOW_INSECURE_COOKIES` | unset | In production, session cookies are `Secure` (HTTPS only). Set to `true` for plain-HTTP demos. |

### Deploying to Vercel

`next.config.ts` traces `public/model/v1/**` into the serverless functions (`outputFileTracingIncludes`) so the demographic model is available at runtime. Connect a Turso (libSQL) database — for example through the Vercel Marketplace integration — and the integration's `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` variables are picked up automatically. The schema is created and migrated on first query, so no separate migration step is needed.

---

## What's inside

| Route | Access | What it does |
| --- | --- | --- |
| `/` | Public | Landing page with a live global observatory and a no-account quick rank check |
| `/register`, `/login` | Public | Email + password accounts (bcrypt, httpOnly session cookies) |
| `/app` | Account | Onboarding (first visit) then dashboard: live rank, nanosecond age clock, daily climb, timing margin, since-birth summary, world snapshot, precision panel, **dynamic discoveries deck**, rank-through-life chart, age pyramid, life-in-numbers, tracked journey, saved-moment dossiers |
| `/app/explore` | Account | What-if studio (another date, minute, time zone, country or comparison group) and "A year of birthdays" landscape chart |
| `/app/account` | Account | Edit birth details, display name and password; export data as JSON; delete the account |
| `/methodology` | Public | Every formula, data source, model assumption, limitation and privacy detail |

### Key features

- **Live seniority rank** — `1 + number of people alive born strictly before you`, for the World and your birth country, each for everyone / women / men. Rank #1 is the oldest living person. A mirrored youth rank is shown too.
- **Honest precision** — a recorded minute gives a ±30 s birth window, an unknown time gives ±12 h. The 95% timing margin is `0.475 × births-per-second × windowSeconds`, computed for your cohort and shown wherever a rank appears.
- **Nanosecond age clock** — elapsed time since your birth instant, synced to the server with an NTP-style exchange, with the measured clock accuracy displayed alongside.
- **Rank through life** — your seniority rank at every birthday since 1950, with hover details and a table of how many people ahead of you have died.
- **Daily climb & tracked journey** — one snapshot saved per local day you visit, with change since the previous snapshot.
- **Dynamic discoveries** — a deck of 16+ computed "whoa" findings that travel with you: the crowd of babies born on your birth day, how many people share your birth minute (and how many drew their last breath in it), you vs the median human and the median person in your birth country, your daily climb pace ("one place every 0.6 seconds"), places climbed since birth, net world growth while you've been alive, your birth-year club's survival rate, the 100+ club then vs now, the world's under-15 share then vs now, home vs worldwide percentiles, your country's growth and population rank, one instant on clocks around the world, your ride around the Sun, leap-day birthdays and more. Every finding compares big counts to real countries ("about as many people as live in Iceland today"), carries a footnote, is ordered by surprise weight, features a hero card with category filters, *Next discovery* and *Surprise me*, and recomputes as the world moves. The same engine powers the landing-page quick preview (top 3), every what-if scenario (4 findings) and saved-moment dossiers.
- **Saved moments with full dossiers** — bookmark any past date (and optional time) since you were born with an occasion name and optional note. Each snapshot freezes the complete dashboard as of that exact instant: all six rank variants with a scope (world / birth country) and comparison-group (everyone / women / men) toggle, older/younger split, daily climb, timing margin, world population, births, deaths and net growth that day, since-birth totals, the rank-through-life chart up to that moment, the age pyramid, life in numbers, and that moment's own discoveries in past-tense wording. Every moment gets a copyable reference ID (like `LM-7K2F-9QXA`) and opens from its card. Times are local to your birthplace; a blank time means midday (12:00). Saved moments are listed on the dashboard, included in the JSON export, and cleared if birth details change. Rows saved before dossiers existed are rebuilt on read from their stored instant (or via an automatic `detail_json` column migration).
- **Humanity by age** — the world's single-year age structure aggregated into five-year bands, highlighting your own cohort.
- **Since you arrived** — world population at your birth, births and deaths since, and how many times the population has grown.
- **Life in numbers** — days alive, orbits around the Sun, leap days lived, full moons, heartbeats, breaths and hours slept (with clearly labelled illustrative rates).
- **What-if studio** — recomputes everything for imagined birth details against today's population; quick nudges for ±1 year / ±1 hour; six-variant comparison grid; delta versus the real you.
- **A year of birthdays** — pick any year from 1900 to today and any population; see the seniority rank today of someone born on each day of that year, with hover readout and the spread a year of births is worth.
- **Accounts & data rights** — display name and password changes (which sign out other sessions), full JSON export, password-confirmed deletion.

---

## How the model works

Full detail lives on `/methodology`; the short version:

1. **Data** — UN World Population Prospects 2024, medium variant. For 238 locations (237 countries/areas + World), annual 1950–2100 series: Jan 1 population, Jul 1 population, births, deaths, and Jul 1 population by single year of age and sex (0–99 plus 100+).
2. **Population at instant `t`** — Jan 1 stock plus `(births − deaths) × year fraction`.
3. **Older at each Jul 1 anchor** — exact age `a = (anchor − birth) / 365.2425 days`. All living people in single-year buckets older than `floor(a)` are older; the rest of the person's own bucket is split uniformly: `(1 − f) × P[k]`. The 100+ bucket is treated as uniform on `[100, 110)`.
4. **Between anchors** — linear interpolation, with an exact knot at the birth instant when birth falls inside the current anchor interval (`older(b) = population(b) − 1`). Counts are clamped so `older + younger = population − 1` and older is monotone non-increasing in time.
5. **Timing margin** — `0.475 × birthsPerSecond × windowSeconds`, with `windowSeconds = 60` for a recorded minute and `86_400` for an unknown time. UN model uncertainty is additional and documented.
6. **Live counters** — annual births/deaths spread uniformly across the year; they are model estimates, not a real-time feed (none exists globally).

The engine (`src/lib/engine.ts`) is pure TypeScript with no I/O and is unit-tested (`src/lib/__tests__/engine.test.ts`).

---

## Project layout

```
scripts/build_model.py       WPP CSV → public/model/v1/*.json pipeline (writes manifest with checksums)
public/model/v1/             Built demographic model (index + one JSON per location)
src/lib/
  engine.ts                  Pure demographic engine & rank math
  model.ts                   Loads/caches the built model + peers.json
  snapshot.ts                Assembles per-person snapshots (variants, trajectory, pyramid, facts)
  discoveries.ts             Pure dynamic "whoa" findings engine (16+ findings, country-size comparisons)
  discovery-types.ts         Shared discovery types + category labels (client-safe)
  insights.ts                Server-only wrapper that computes discoveries for a snapshot
  time.ts                    IANA time-zone helpers (historical DST via Intl)
  profile.ts / db.ts         SQLite schema, users, profiles, snapshots, saved moments (full dossier JSON)
  moments.ts                 Saved-moment validation, past-date snapshot builder, dossier hydration, reference IDs
  auth.ts                    Sessions (hashed tokens in httpOnly cookies), bcrypt
  validation.ts              Zod schemas
  rate-limit.ts / http.ts    In-memory rate limiting, JSON + same-origin helpers
  format.ts / nav.ts         Formatting and safe redirect helpers
src/app/
  page.tsx                   Landing page
  login/ register/           Auth pages
  app/                       Dashboard, Explore (what-if + year landscape), Account
  methodology/               Public methodology
  api/                       time, rank/{preview,now,landscape}, auth/*, profile, moments/*, account/*
src/components/              Shared + feature UI components
```

### API summary

| Method | Endpoint | Notes |
| --- | --- | --- |
| `GET` | `/api/time` | Server clock for NTP-style sync |
| `POST` | `/api/rank/preview` | Stateless rank snapshot + dynamic discoveries for arbitrary birth details (`includeTrajectory: false` for lightweight calls) |
| `GET` | `/api/rank/now` | Current snapshot + refreshed discoveries for the signed-in user's profile |
| `GET` | `/api/rank/landscape?year=&countryId=` | Daily seniority ranks across one year (1900–current year) |
| `POST` | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Account sessions |
| `POST` | `/api/profile` | Save birth details; clears tracked snapshots and saved moments when details change |
| `GET` / `POST` | `/api/moments` | List saved moments / save a past-date snapshot (`occasion`, `date`, optional `time` and `note`). Each moment carries `detail` (the complete frozen dashboard snapshot) and `discoveries` (findings as of that instant, worded in past tense) |
| `POST` | `/api/moments/delete` | Remove a saved moment by its reference ID |
| `POST` | `/api/account/name`, `/api/account/password`, `/api/account/delete` | Account management |
| `GET` | `/api/account/export` | JSON download of the account, profile, snapshots and saved moments |

State-changing endpoints enforce a same-origin check and are rate limited. Session cookies are `httpOnly`, `sameSite=lax`, and `Secure` in production unless `ALLOW_INSECURE_COOKIES=true`.

---

## Rebuilding the demographic model (optional)

Requires Python 3 with `pandas` and `numpy`, and network access to population.un.org.

```bash
npm run model:build
```

Downloads the WPP 2024 CSVs into `data/raw/` (gitignored), validates totals, and rewrites `public/model/v1/` — including `peers.json`, a lightweight population table for all 237 places used to compare birth-day crowds and other findings to real countries. The built model is committed so this is only needed to refresh or change the pipeline.

---

## Testing & checks

```bash
npm run typecheck   # tsc --noEmit
npm test            # vitest run (engine, validation and discovery unit tests)
npm run build       # production build
```

---

## Data & attribution

United Nations, Department of Economic and Social Affairs, Population Division (2024). *World Population Prospects 2024, Online Edition.* CC BY 3.0 IGO. https://population.un.org/wpp/

Life Index is an independent project and is not affiliated with the United Nations. Ranks are statistical estimates, not civil-registry records, and should not be used for legal, medical or financial decisions.
