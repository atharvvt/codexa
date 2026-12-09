# Open decisions log

Use this file to record product/architecture choices as you make them.

| Date | Decision | Choice | Notes |
| ---- | -------- | ------ | ----- |
| 2026-12-07 | Product name (working) | CodeSpace | Confirm or rename |
| 2026-12-07 | Cloud + GitHub | Essential | Confirmed by product owner |
| 2026-12-07 | Database | PostgreSQL 15 | Local Homebrew now; managed Postgres in production |
| 2026-12-07 | ORM / migrations | SQLAlchemy 2 + Alembic + psycopg 3 | Six MVP tables in Alembic |
| 2026-12-07 | Auth provider | FastAPI + JWT + Argon2 (`pwdlib`) | Google/GitHub OAuth still later |
| 2026-12-07 | Object storage | Deferred | Source stays in `project_files` until S3 |
| 2026-12-07 | Judge0 hosting (Phase 1) | Public CE (`https://ce.judge0.com`) | Swap URL later + `sync_languages` |
| 2026-12-07 | Anonymous executions | Option A — nullable `user_id` | Guest sessions deferred |
| 2026-12-07 | Language IDs | Platform `id`/`slug` + mapped `judge0_language_id` | Sync from configured Judge0 `/languages` |
| 2026-12-07 | Primary audience | Provisional: both students + developers | Confirm |
| 2026-12-07 | Experience depth | Provisional: start simple → grow to IDE | Confirm |
| 2026-12-07 | Business model | Provisional: branded commercial (ads + Pro) | Confirm |
| 2026-12-07 | Frontend architecture | Next.js App Router + `features/*` + `shared/*` | Adapted from Vite feature layout; not Vite |
| 2026-12-07 | Anonymous compiler route | `/compiler` stays public | `/projects` + `/dashboard` protected |
| 2026-12-07 | Visual design | IDE-style workspace, dark by default, lime accent | Activity bar, explorer, file tab, input/output side panels, status bar. Simplified from an IDE reference |
| 2026-12-07 | Theming | App-wide `dark` class + CSS variable tokens (`bg`, `surface`, `elevated`, `line`, `fg`, `muted`, `accent`) | One toggle themes the page and Monaco. Use tokens instead of hard-coded `zinc-*` colors |
| 2026-12-07 | Multi-file Run | (superseded 2026-12-08) Entrypoint-only | Replaced by language 89 when 2+ files |
| 2026-12-07 | Session storage | httpOnly `codespace_session` cookie (SameSite=Lax) replaces localStorage JWT | Bearer header still accepted for `/docs`/API clients. `COOKIE_SECURE=true` in production |
| 2026-12-07 | Sharing | Share = make project public + `/s/{id}` link; fork creates a private copy | No separate share-token table; private projects stay 404 to others |
| 2026-12-07 | Stdin persistence | Nullable `projects.stdin` column | Simpler than a magic file; copied on fork |
| 2026-12-07 | Execution retention | Clear `ip_hash` after 24h, delete rows after 30 days, via cron script | Worker later with Redis |
| 2026-12-08 | GitHub Phase 3 slice | Connect OAuth App on existing accounts + import repos; email/password stays primary login | Sign in with GitHub and commit/push deferred. Tokens Fernet-encrypted; scopes `read:user repo` |
| 2026-12-08 | GitHub OAuth start | Browser uses top-level `GET /github/connect?redirect=1` | Cross-origin `fetch` would not reliably set the API-origin state cookie on localhost |
| 2026-12-08 | GitHub commit strategy | Git Data API (blobs → tree with `base_tree` → commit → update ref); delete remote text paths missing locally | Contents API too weak for multi-file workspace commits |
| 2026-12-08 | Sign in with GitHub | Same OAuth App; intent cookie `login` vs `connect`; link/create user via `github_user_id` + email | Scopes `read:user user:email repo`. Password login still available for accounts with a password |
| 2026-12-08 | Judge0 multi-file | Language 89 when client sends 2+ files; generated compile/run scripts per slug | Single-file / playground still uses mapped language IDs. Client sends in-memory files (unsaved edits). Limits: no CMake/Maven/npm; Go same-package; no binaries |
| 2026-12-09 | Phase 4 monetization | Banner ads outside editor + SEO language pages; no usage-limit monetization; Pro deferred | Free Run UX stays ungated. Details and build/deploy/ads steps in `MONETIZATION.md` |
| 2026-12-09 | Curated Run libraries | Self-hosted Judge0 Docker image with fixed allowlists per language; no per-run pip/npm | Package lists and Step J in `NEXT_STEPS.md`. Public CE cannot host custom packages. |

Production database host (Neon, RDS, DigitalOcean, or other managed PostgreSQL) is still open. Redis stays out until execution needs a queue. Production Judge0 should be self-hosted with curated packages (Step J) — re-run language sync after switching.
