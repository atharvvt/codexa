# CodeSpace — Development Roadmap

Principle: **Launch Phase 1 first.** Use real usage to prioritize later phases.

Detailed status: [`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md)  
Ordered next work: [`NEXT_STEPS.md`](./NEXT_STEPS.md)  
Frontend layout: [`FRONTEND_STRUCTURE.md`](./FRONTEND_STRUCTURE.md)

---

## Phase 0 — Foundation

**Status: complete (2026-12-07)**

- [x] Product docs (vision, features, architecture, monetization, decisions)
- [x] Cursor project rules
- [x] Monorepo: Next.js frontend + FastAPI backend
- [x] PostgreSQL 15 local DB `compiler_platform` + role `compiler_app`
- [x] SQLAlchemy 2 models + Alembic migrations (6 MVP tables)
- [x] Language seed (Judge0 CE ids for 6 languages)
- [x] User register/login/me (Argon2 + JWT)
- [x] Project + file CRUD with ownership checks
- [x] Execution list endpoint (no Judge0 submit yet)
- [x] Frontend feature-folder structure documented + scaffolded

**Exit criteria met:** Empty frontend runs; health-check API talks to Postgres.

---

## Phase 1 — Working compiler

**Status: complete (2026-12-07)**

Goal: Anyone can open the site and run code without signup.

- [x] Frontend structure + `shared/api` client (Step A)
- [x] Compiler workspace UI + Monaco (Step B)
- [x] Judge0 Phase 1 = public CE + language sync CLI
- [x] Nullable `executions.user_id` (Option A) + `ip_hash`
- [x] Backend `POST /api/v1/execute` (Step C)
- [x] Wire Run end-to-end (Step D) — stdin, stdout/stderr, time/memory
- [x] Dark/light editor theme preference (localStorage)
- [x] Responsive layout (editor stacks above stdin/output below `lg`)

**Exit criteria (core):** Anonymous Run works via backend → Judge0. Verified with Python `print("hi")`.

---

## Phase 2 — User accounts and cloud

**Status: done (2026-12-07); only OAuth remains, moved alongside Phase 3 GitHub work**

- [x] Auth UI (login/signup) + AuthProvider + AuthNav
- [x] My Projects list with rename, visibility toggle, delete
- [x] Save buffer as project from compiler
- [x] Auto-save while editing (1s debounce)
- [x] Continue where you left off / open in compiler (`/compiler/[projectId]`)
- [x] Shareable URL (`/s/[projectId]`) + "Copy to my projects" fork
- [x] Multi-file projects (tabs, explorer, entrypoint); Run executes the entrypoint
- [x] Stdin saved with the project
- [x] httpOnly cookie session (no token in localStorage) + logout endpoint
- [x] Execution log retention script (24h IP hash, 30-day rows)
- [x] GitHub OAuth complement (Sign in with GitHub + Connect); Google still later

**Exit criteria:** Logged-in user returns days later and recovers last project.

---

## Phase 3 — GitHub workspace

**Status: done (2026-12-08)**

- [x] Connect GitHub (OAuth App) on an existing account
- [x] Import repositories (list + import into private project)
- [x] Browse repo files (via imported multi-file project editor)
- [x] Multi-file editing (done in Phase 2 for cloud projects)
- [x] Commit + push with preview / create branch
- [x] Create repo from project
- [x] Download ZIP
- [x] Sign in with GitHub (account create/link)
- [x] Judge0 multi-file runs (language 89 zip + compile/run scripts when 2+ files)
- [ ] Google/GitHub OAuth as the only login (email/password still available)

---

## Phase 4 — Monetization and growth

**Status: SEO + banner slots shipped (2026-12-09); live AdSense pending publisher IDs**

- [x] SEO language pages (`/python`, `/cpp`, … + sitemap/robots + `/compiler?lang=`)
- [x] Banner ad placeholders outside editor (homepage, language pages, app chrome, dashboard; never Monaco / Run / output)
- [ ] AdSense (or equivalent) after public deploy + `NEXT_PUBLIC_ADSENSE_*`
- Deferred: usage / daily execution limits (rejected for free editor UX)
- Deferred: Pro subscription + `subscriptions` / `usage_events` tables

---

## Phase 4b / infra — Self-hosted Judge0 + curated packages

**Status: planned in `NEXT_STEPS.md` Step J**

- [ ] Docker Compose self-hosted Judge0 (leave public CE)
- [ ] Custom image with curated allowlists per language (Python/JS/Java/C/C++/Go)
- [ ] Sync languages + document packages on SEO pages / missing-module UX
- [ ] No per-run `pip`/`npm` install from user manifests

## Phase 5 — Advanced capabilities

AI, live HTML preview, SQL/API playgrounds, collaboration, embed SDK — demand-driven.

---

## Current open decisions

| Decision | Owner |
| -------- | ----- |
| Production Judge0 host | You (later; re-sync languages) |
| Production Postgres host | You (later) |
| Brand name / audience confirmation | You |
