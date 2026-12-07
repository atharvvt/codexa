# CodeSpace — Next Steps (detailed)

Last updated: 2026-12-07

Use this as the execution checklist after Phase 0. Each step assumes the previous one is done. Keep `IMPLEMENTATION_STATUS.md` updated when a step lands.

---

## Immediate goal

Ship **Phase 1**: anonymous visitor opens `/compiler`, picks a language, edits in Monaco, clicks **Run**, sees stdout/stderr via **backend → Judge0**. No ads inside the editor. No browser → Judge0 credentials.

---

## Step A — Frontend foundation (structure + shared HTTP)

**Status: done (2026-12-07)**

Completed:

1. Next.js App Router feature layout from `FRONTEND_STRUCTURE.md`
2. `shared/config/env.ts`, `shared/api/{client,http,types}`, `shared/ui/*`
3. Route groups `(marketing)`, `(auth)`, `(app)`
4. AuthProvider + login/signup + protected projects/dashboard
5. Compiler workspace shell with Monaco (Run still stubbed)

**Exit criteria met:** `/` and `/compiler` render CodeSpace shells; HTTP goes through `shared/api`.

---

## Step B — Compiler feature UI (no Judge0 yet)

1. Implement `features/compiler`:
   - Language select (from `GET /api/v1/languages`)
   - Monaco editor
   - Stdin textarea
   - Output panel (stdout / stderr / status placeholders)
   - Run button (can call a stub that shows “Execution not connected”)
2. Dark/light editor theme toggle (local preference).
3. Responsive layout: editor primary; collapse side panels on mobile.
4. Default snippets per language (hello-world).

**Exit criteria:** Full compiler UX without a real execution backend.

---

## Step C — Judge0 + backend execute API

**Status: done (2026-12-07)**

- Public CE via `JUDGE0_BASE_URL=https://ce.judge0.com`
- Option A: nullable `executions.user_id` + `ip_hash`
- `judge0.py`, `language_sync.py`, `POST /api/v1/execute`
- Verified: `curl` Python `print("hi")` → stdout through FastAPI

---

## Step D — Wire Run button end-to-end

**Status: done (2026-12-07)**

- `executionApi.run` → `POST /api/v1/execute`
- `useRunCode` + CompilerWorkspace shows stdout/stderr/time/memory
- Optional follow-up: full 6-language manual matrix in browser

---

## Step E — Auth UI on top of existing APIs (Phase 2 start)

**Status: done (2026-12-07)**

1. [x] `features/auth`: session storage, AuthProvider, LoginForm, SignupForm, AuthNav
2. [x] Routes `/login`, `/signup`
3. [x] Guard `/dashboard` and `/projects` (not `/compiler`)
4. [x] “Save current buffer as project” (`SaveProjectButton` on `/compiler`)

---

## Step F — Projects cloud UX

**Status: done (2026-12-07)**

1. [x] List / create / rename / delete via project APIs
2. [x] Open project in `/compiler/[projectId]`
3. [x] Debounced auto-save (1s) of the entry file
4. [x] Public/private toggle
5. [x] “Continue where you left off” on dashboard and `/compiler`

---

## Step G — Next up (Phase 2 finish)

1. Share links: read-only public snippet page (escape output; XSS review).
2. Multi-file projects in the editor (file tree; API already supports files).
3. Stdin saved with the project (needs a column or file convention).
4. Move JWT from localStorage to httpOnly cookie.
5. Browser manual matrix: all 6 languages, mobile layout.

---

## Step H — Later

| Order | Work |
| ----- | ---- |
| 1 | Execution log retention job |
| 2 | GitHub OAuth + import/commit (Phase 3) |
| 3 | Ads placements outside editor (Phase 4) |
| 4 | Pro plans / usage_events |
| 5 | Redis queue if sync Judge0 timeouts become a problem |
| 6 | S3 for large assets |

---

## Recommended sequence summary

```text
A Frontend structure + shared API
  → B Compiler UI (Monaco)
    → C Judge0 + POST /execute (+ anonymous execution decision)
      → D Wire Run E2E
        → E Auth pages
          → F Projects dashboard + auto-save      (done)
            → G Share links, multi-file, cookie auth
              → H GitHub / ads / Pro
```

---

## Still open (non-blocking for Run)

1. Production Judge0 host (re-run `python -m app.scripts.sync_languages` after switching).
2. Brand name / audience confirmation.
3. Production Postgres host.

---

## How we keep documentation honest

After every meaningful merge/session:

1. Update `IMPLEMENTATION_STATUS.md` (what exists).
2. Tick or rewrite items in this file / `ROADMAP.md`.
3. Append choices to `DECISIONS.md`.
4. Touch `README.md` status + quick start if commands changed.
