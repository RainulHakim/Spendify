<div align="center">

# Spendify

**Log an expense from your iPhone in three taps, then see where the money actually went.**

[![CI](https://github.com/RainulHakim/Spendify/actions/workflows/ci.yml/badge.svg)](https://github.com/RainulHakim/Spendify/actions/workflows/ci.yml)
[![Live](https://img.shields.io/badge/live-spendify--gray.vercel.app-2b7bd8)](https://spendify-gray.vercel.app)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?logo=supabase&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

</div>

A personal spending and income tracker built around one idea: if logging a
purchase takes longer than paying for it, you stop logging.

- **Fast capture.** An Apple Shortcut on the home screen asks amount → category
  → card and posts it to the API. No app to open.
- **Dashboard.** Month totals, a category breakdown, budget meters and a pace
  curve against last month.
- **Overspending warnings.** It projects your pace instead of waiting for the
  total to cross the line, so you hear about it on the 8th instead of the 30th.
- **Income tracking**, with the source (Work Study, Parents, Scholarship, …).

### Engineering highlights

| Problem                                                             | Approach                                                                                                         |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Floating-point dollars drift                                        | Every amount is **integer cents**, parsed once at the edge                                                       |
| Vercel runs in UTC, so late-night purchases land in the wrong month | Month boundaries resolved in `APP_TIMEZONE`, **DST-safe**, with tests                                            |
| "80% of budget used" means different things on day 8 and day 28     | **Pace-based projection** with guards against one-off charges like rent                                          |
| Month-over-month comparisons mislead mid-month                      | **Like-for-like**: day 6 is compared against last month's day 6                                                  |
| Service-role key in a web app                                       | Browser never talks to Supabase. Every query goes through session-checked server code, with RLS on as a backstop |
| Chart colors                                                        | Validated 8-hue palette, colorblind-safe in light and dark, values always printed as text too                    |

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · Supabase (Postgres) ·
Recharts · deployed on Vercel.

---

## Setup

### 1. Create the database

1. Make a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and run it.

That creates the three tables and seeds a few starter accounts and a category
list. You can change all of it later from
the Settings page — nothing here is hardcoded.

### 2. Configure the app

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable                    | Where it comes from                                       |
| --------------------------- | --------------------------------------------------------- |
| `SUPABASE_URL`              | Supabase → Project Settings → Data API                    |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → **service_role** |
| `APP_PASSWORD`              | Anything you'll remember — this is your dashboard login   |
| `SESSION_SECRET`            | `openssl rand -base64 32`                                 |
| `SHORTCUT_TOKEN`            | `openssl rand -base64 32` (a **different** one)           |
| `APP_TIMEZONE`              | Your IANA zone, e.g. `America/New_York`                   |

> The service role key bypasses row-level security, so it stays server-side only.
> The browser never talks to Supabase directly — every read and write goes
> through Next.js server code that has already checked your session cookie, and
> the tables have RLS enabled with no policies as a backstop.

### 3. Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # money, timezone, auth and overspending logic
```

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs lint, the test
suite, a type check and a production build on every push.

### 4. Deploy

Push to GitHub, import the repo at [vercel.com](https://vercel.com), and add the
same six environment variables in **Project Settings → Environment Variables**.
The free tier is plenty.

Once it's live, set up the phone Shortcut — see **[SHORTCUT.md](SHORTCUT.md)**.
That's the part that makes this usable day to day.

---

## How things work

### Money is integer cents, always

Every amount is stored and summed as an integer number of cents. Floating-point
dollars drift once you start adding them up (`0.1 + 0.2 !== 0.3`), and a budget
app that quietly loses a cent per transaction is worse than useless. Parsing
happens once, at the edge, in `src/lib/money.ts`.

### Months are computed in your timezone, not the server's

Vercel runs in UTC. Without care, an 8pm purchase on the 31st lands in the _next_
month's totals. `src/lib/dates.ts` resolves every month boundary against
`APP_TIMEZONE`, including across daylight-saving transitions. There are tests for
both cases.

### Overspending is a projection, not a threshold

For each category, spend-to-date is divided by days elapsed and multiplied by
days in the month. If that projection lands more than 10% over the budget, it
gets flagged. Spending $80 of a $100 budget is fine on the 28th and a problem on
the 8th, and only the projection can tell those apart.

Categories with no budget set fall back to **your own trailing 3-month average**,
so the warnings work before you've configured anything. That needs at least two
prior months of data for the category, otherwise it stays quiet rather than
guessing.

Two guards keep the forecast honest. Rent and annual subscriptions arrive as one
large charge on the 1st, and extrapolating that to a full month would scream
about every fixed cost you have — so a _pace_ warning needs at least 7 days of
data and more than one purchase in the category. A category that has genuinely
crossed its budget still reports immediately, because that's measured fact
rather than forecast.

### Month-over-month is compared like-for-like

Six days into a month, total spend is obviously below all of last month. Showing
"down 1%" there would be reassuring and wrong. For an in-progress month the
Spent tile compares against last month's cumulative spend _at the same day_ —
six days against six days — and says so in the label.

### Chart colors

Categories store a palette **slot name** (`blue`, `orange`, …) rather than a hex
value, and each slot resolves to a differently-stepped color in light and dark
mode via CSS custom properties in `globals.css`. The eight hues are a validated
set: every adjacent pair clears colorblind-separation and normal-vision
thresholds in both modes. If you swap in different hexes, re-validate them rather
than eyeballing it.

The breakdown donut caps at six segments and folds the rest into "Other" — past
that a donut can't be read, and generating a ninth hue would produce two colors
nobody can tell apart. Every charted value is also printed as text beside its
swatch and in the table view under the charts, so nothing depends on
distinguishing colors.

---

## Project layout

```
src/
  app/
    (app)/            dashboard, add, transactions, settings
    api/
      quick-add/      POST — the Shortcut's write endpoint
      options/        GET  — feeds the Shortcut's menus
    login/
  components/         UI + charts
  lib/
    money.ts          cents parsing and formatting
    dates.ts          timezone-correct month math
    insights.ts       summaries and the overspending projection
    queries.ts        all database access
    dashboard.ts      one query, sliced into months
supabase/schema.sql
```

## Roadmap

- **A real home-screen widget** showing month-to-date spend: an Expo app against
  this same API. Note that iOS widgets can't contain text fields — even then,
  entry would be a button that deep-links into the app, which is why the Shortcut
  is the faster path.
- **Automatic bank imports** via Plaid. It costs money and needs business
  verification, and manual entry is genuinely better for spending awareness — but
  it's the natural upgrade if you get tired of typing.
- **Recurring transactions** for rent and subscriptions.

---

## License

[MIT](LICENSE) © Rainul Hakim
