# The Wellness Diary

A personal, multi-user wellness, nutrition and fitness diary with **Chic Chic**, a white and caramel shih tzu AI coach.
English and French, chosen per user. Every user creates an account and enters their own profile and data.

## What's inside

- **Today**: Day N since each user's start date, check-in (sleep, energy, mood, soreness, stress, steps, weight), protein and water rings, workout, cycle phase estimate, habits, countdowns (birthday, wedding, Christmas, New Year's Eve and any custom date), recommendations, weekly progress.
- **Coach (Chic Chic)**: chat with photos. Every message automatically includes the user's diary: today's meals, hydration, check-in, cycle estimate and symptoms, planned and recent workouts, habits, last 7 days, recent journal entries, upcoming occasions and beauty appointments, beauty goals and the last weekly report. Chic Chic can log food, drinks and check-in values you mention. Safety rules: no skipping meals, restriction or compensatory exercise; labelled as not medical advice.
- **Food journal**: 7 meal slots, time, portion, photo, optional calories and macros, edit/delete, and **"Photograph a dish"**: photo (plate, packaging or label) to an estimated calories/macros range with a confidence level, which you review and save.
- **Hydration**: 150/250/330/500/750 ml and custom, water/tea/matcha/coffee/milk/electrolytes, visual progress, optional reminders.
- **Habits**: emoji habits, daily check-off, streaks and best streak, weekly grid.
- **Fitness**: lower body & glutes, upper body & back, core, full body, Reformer Pilates, walking, recovery. Line-art visual per exercise, how-to cues, sets/reps/weight/completion, "last time" and progression hints, automatic gentle adaptation from sleep, energy, soreness, stress and cycle symptoms, history and strength charts.
- **Cycle**: calendar with period, spotting, flow and symptoms; cautious phase estimate and predicted dates; flags that may warrant a doctor.
- **Beauty planner**, **Special occasions** (with "ask Chic Chic for a plan"), **Journal** (with Chic Chic's review), **Progress** (weight trend, strength, protein, hydration, sleep, energy, consistency, symptoms, measurements, private progress photos, weekly reports created automatically).
- **Settings**: edit everything from onboarding, language, password change, **JSON export** (with or without photos) and **account deletion**.

## Privacy & security

- Passwords hashed with bcrypt; sessions are random tokens (stored hashed) in httpOnly, SameSite cookies, Secure in production.
- All health data, chat history and photos are **encrypted at rest with AES-256-GCM** (`DATA_ENCRYPTION_KEY`).
- Login/sign-up rate limiting, same-origin checks on every write, strict per-user access on every query, security headers.
- Coach messages are sent to the Anthropic API to generate replies.

## Run it locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local      # add your ANTHROPIC_API_KEY
npm run dev                     # http://localhost:3000
```

Without an API key everything works except Chic Chic (the app shows a notice).

## Deploy

The app uses SQLite plus an encrypted photo folder, so it needs a host with a **persistent disk** (e.g. Railway, Render, Fly.io, or any small VPS). Set `ANTHROPIC_API_KEY`, `DATA_ENCRYPTION_KEY` and `DATA_DIR` (pointing at the persistent volume), then:

```bash
npm run build && npm start
```

Serve it over HTTPS. Back up `DATA_DIR` and keep `DATA_ENCRYPTION_KEY` safe.

### Railway (recommended)

1. New project, Deploy from GitHub repo, pick this repository (the included `Dockerfile` and `railway.json` are used automatically).
2. Add a **Volume** to the service, mounted at `/data`.
3. Variables: `ANTHROPIC_API_KEY`, `DATA_ENCRYPTION_KEY` (`openssl rand -base64 32`), `DATA_DIR=/data`.
4. Settings, Networking, Generate Domain. Open it and create your account.

## Tech

Next.js 16 (App Router), React 19, Tailwind CSS 4, SQLite (better-sqlite3), Zod, Anthropic TypeScript SDK (default `claude-haiku-5-5`, set `ANTHROPIC_MODEL` to change it; streaming, tool use for journal logging, structured output for photo estimates).
