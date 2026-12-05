# Two of a Kind — Date Night Mysteries (`mystery-app`)

A cooperative murder-mystery for two phones. One player creates a room, the other joins with a six-character
code; each phone gets different private clues, and the couple must talk to solve the case.

Stack: Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn-style components on Radix · Motion ·
Supabase (Postgres, Realtime, Anonymous Auth) · Zustand · TanStack Query · Zod · Vitest · Playwright ·
optional Sentry · PWA.

## How the multiplayer works

- **Server-authoritative.** Every move goes to `POST /api/rooms/[code]`; the reducer in
  `src/game-engine/reducer.ts` validates it (Zod) and applies the rules. Rooms are saved with optimistic
  concurrency (`version`), so two simultaneous moves never desync.
- **Privacy.** Case files (with private clues and solutions) are imported only on the server
  (`server-only`). Each phone receives a view built by `canSee()` in `src/game-engine/view.ts`: only its own
  private items, and partner choices only after both have answered. The `rooms` table has RLS with no client
  policies; only `srv_*` functions with the server secret can touch it.
- **Realtime.** After each save Postgres sends a content-free ping (`realtime.send`) on `room:<code>`;
  phones refetch their own view. Presence carries live status ("Examining evidence") and the joint hold.
- **Identity.** Supabase anonymous sign-in, persisted on the device, so a refresh reconnects as the same
  detective. Inactive rooms are deleted after 24 h by `pg_cron`; results go to `completions` (history).

## Run locally

```bash
npm install
npm run dev          # demo mode if no Supabase env: rooms in memory, open two browser windows
npm test             # engine, case validation, privacy and scoring tests
npm run typecheck
npm run build && npx playwright test   # two-browser end-to-end playthrough (demo mode)
```

## Connect Supabase

1. Create a project; enable **Authentication → Sign In / Providers → Allow anonymous sign-ins**.
2. Generate a secret: `openssl rand -hex 32`. Put its SHA-256 into
   `supabase/migrations/20261205000000_rooms_core.sql` and run that migration.
3. Copy `.env.example` to `.env.local` and fill in the URL, publishable key and `SERVER_SECRET`.
4. On Vercel, add the same three variables (`SERVER_SECRET` as sensitive).

## Adding cases

See `src/cases/README.md`. Drop a folder into `src/cases/`, run `npm test`, play it.

Progress and remaining phases: `DEVELOPMENT_STATUS.md`.
