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

## Step G — Phase 2 finish

**Status: done (2026-12-07)**

1. [x] Share links: `/s/[projectId]` read-only public page, Share button (confirm → public → copy link), `POST /projects/{id}/fork` + "Copy to my projects". Everything renders as React text (no `dangerouslySetInnerHTML`).
2. [x] Multi-file projects: tabs + explorer (add, rename, delete, set entrypoint), per-file auto-save. Run executes the entrypoint only.
3. [x] Stdin saved with the project (`projects.stdin`, migration `d4a7b2e9c1f3`, debounced PATCH).
4. [x] JWT moved from localStorage to the httpOnly `codespace_session` cookie; `POST /users/logout`.
5. [x] Execution log retention: `python -m app.scripts.prune_executions` (24h `ip_hash`, 30-day rows) run by cron.
6. [x] Manual matrix: 6 languages with stdin, share/fork flow, mobile layout.

---

## Step H — Phase 3 GitHub workspace

**Status: GitHub workspace done (2026-12-08); Judge0 multi-file deferred**

1. [x] Connect GitHub OAuth App on an existing CodeSpace account (`github_connections`, Fernet token encryption)
2. [x] List accessible repos + import into a private multi-file project (`POST /github/import`)
3. [x] Commit / push with preview UI (`GET/POST …/changes|commit`)
4. [x] Sign in with GitHub (account create/link; `users.github_user_id`)
5. [x] Create branch / create repo / download ZIP
6. [ ] Judge0 multi-file mode (language 89 zip) so imports across files run

## Step I — Later

| Order | Work |
| ----- | ---- |
| 1 | Ads placements outside editor (Phase 4) |
| 2 | Pro plans / usage_events |
| 3 | Redis queue if sync Judge0 timeouts become a problem (move retention into a worker) |
| 4 | S3 for large assets |

---

## Recommended sequence summary

```text
A Frontend structure + shared API
  → B Compiler UI (Monaco)
    → C Judge0 + POST /execute (+ anonymous execution decision)
      → D Wire Run E2E
        → E Auth pages
          → F Projects dashboard + auto-save      (done)
            → G Share links, multi-file, cookie auth (done)
              → H GitHub workspace (done); Judge0 multi-file next
                → I Ads / Pro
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
