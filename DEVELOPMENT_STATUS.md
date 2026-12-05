# Development status

Legend: [x] done · [~] partly done · [ ] not started. Update after every task.

## Phase 1 — Foundation and repair
- [x] Next.js 16 + TypeScript + Tailwind 4 project (`mystery-app`), pinned dependencies
- [x] Romantic-noir design system (`globals.css`): palette, grain, vignette, paper, seals, fingerprints, reduced motion, high contrast
- [x] Landing page: animated desk scene with parallax, three steps, featured cases, two-phone explainer, duration, privacy, FAQ, final CTA
- [x] PWA: manifest, icons generated at build (`scripts/icons.mjs`), offline shell service worker
- [x] Optional Sentry (`NEXT_PUBLIC_SENTRY_DSN`)

## Phase 2 — Case schema and engine
- [x] Zod case schema with referential checks (`src/schemas/case.ts`)
- [x] Logic validator: two-player dependence, opportunity, reachability, red herrings, spoilers, privacy simulation, length (`src/game-engine/validate.ts`)
- [x] Server-only case registry, auto-generated from folders (`scripts/sync-cases.mjs`); invalid cases are excluded with readable errors
- [x] Authoritative reducer: lobby, briefing, 3 rounds, 4 challenge types, hints, timeline, notebook, accusation, second attempt (`src/game-engine/reducer.ts`)
- [x] Scoring and ranks (`src/scoring/score.ts`)
- [x] Case-authoring guide (`src/cases/README.md`)
- [ ] Case JSON import/export with validation (no script/HTML execution)

## Phase 3 — Library and progress
- [x] Case folders in the lobby with difficulty filter, “coming soon” sealed folders
- [x] Completions saved per couple in Supabase (`completions`, spoiler-free)
- [ ] Full library page: featured, recent, beginner, hardest, cozy/travel/party, played/unplayed, favourites, search, sort
- [ ] Couple profile: nickname, favourites, history, best score, streak, badges, weekly pick, Surprise Us, Continue Last Investigation, Avoid played
- [ ] Completed stamp + shared score on folders
- [ ] Optional account linking (Supabase anonymous → email)

## Phase 4 — Multiplayer and privacy
- [x] Supabase: `rooms`, `completions`, `srv_*` functions behind a server secret, RLS without client policies, 24 h cleanup (`pg_cron`)
- [x] Create/join with six-character codes (no 0/O/1/I), collision retry, room-full, expired, invalid-code states
- [x] Anonymous identity persisted on device → refresh/reconnect recovery
- [x] Realtime version pings + presence (partner status, joint hold); 20 s safety refetch
- [x] Private clues, suspect marks, challenge answers and theories never sent to the other phone before their reveal (tested)
- [x] Duplicate-tab protection, connection pill, “Connection restored”, offline-paused moves
- [x] Demo mode (no env): in-memory rooms for local play/tests
- [ ] Rate limiting on room creation

## Phase 5 — Cases (3 of 12)
- [x] Death on the Midnight Express (beginner · handwriting/forgery)
- [x] The Last Toast at Belladonna Manor (intermediate · guilty knowledge/photographs)
- [x] Murder Behind the Final Curtain (advanced · cue-sheet timing/costumes)
- [ ] The Missing Minute at Hotel Azure
- [ ] The Masquerade's Silent Guest
- [ ] A Fatal Course at Table Seven
- [ ] The Secret Beneath Gallery Nine
- [ ] The Lighthouse Keeper's Final Signal
- [ ] The Locked Room at Wintermere
- [ ] The Vanishing Violinist
- [ ] Midnight at the Observatory
- [ ] The Poisoned Page

## Phase 6 — Case Workshop
- [ ] Admin-only workshop route (form editor for suspects, rounds, clues, interviews, timeline, hints, solution)
- [ ] Save draft, preview as Player One / Two, logic + spoiler validation, export, publish, duplicate
- [ ] Published cases stored in Supabase and merged into the registry
- [ ] Server-side AI case-generation endpoint (drafts only, key never in frontend)

## Phase 7 — Quality
- [x] Unit tests: 15 (cases valid, privacy per phone, full playthroughs, disagreement + second attempt, hints, timeline)
- [x] Playwright: two-browser full playthrough on 390px and 360px phones; invalid/expired codes
- [x] Type-check, lint (0 errors), production build
- [~] Accessibility: labels, focus rings, radio semantics, status regions, reduced motion, high contrast; needs a screen-reader pass
- [ ] Live two-phone test on the deployed site

## Live
- Supabase project `irilqeatkjjnwxzaeqdp` (ap-south-1), migration `rooms_core` applied
- Anonymous sign-ins must be enabled in the Supabase dashboard
- Vercel project `mystery-app`: pending deploy

## Next task
Deploy to Vercel and test two phones live, then Phase 5 (remaining nine cases) and Phase 3 (library + progress).
