# CodeSpace — Implementation Status

Last updated: 2026-12-07

This is the ground truth for what exists in the repo **right now**. Read this before starting new work so nothing done in the background is missed.

---

## Overall phase

| Phase | Status |
| ----- | ------ |
| Phase 0 — Foundation | **Done** |
| Phase 1 — Working compiler (Monaco + Judge0 Run) | **Done** (theme toggle, responsive layout) |
| Phase 2 — Accounts / cloud UX | **Cloud save done** (save, open, auto-save, continue, rename/visibility/delete); share links next |
| Phase 3 — GitHub workspace | Placeholder only |
| Phase 4 — Monetization | Docs only |
| Phase 5 — Advanced | Not started |

---

## Locked technical stack

| Layer | Choice | Status |
| ----- | ------ | ------ |
| Frontend | Next.js App Router + React + TypeScript + Tailwind | Feature structure + compiler UI |
| Editor | Monaco | Wired on `/compiler` |
| Backend | Python + FastAPI | Health, auth, projects, execute |
| Database | PostgreSQL 15 (Homebrew local) | Live: `compiler_platform` |
| ORM / migrations | SQLAlchemy 2 + Alembic + psycopg 3 | Applied through `c3f8e9a1b2d4` |
| Auth (API) | Email/password + Argon2 + JWT | Working |
| Execution | Judge0 public CE | `POST /api/v1/execute` live |
| Object storage | S3 later | Source in Postgres |
| Redis | Later | Not installed |

---

## Backend — execution path

| Piece | Location |
| ----- | -------- |
| Judge0 client | `app/services/judge0.py` |
| Language sync | `app/services/language_sync.py` + `python -m app.scripts.sync_languages` |
| Execute service | `app/services/execution_service.py` |
| Route | `POST /api/v1/execute` (`app/api/v1/execute.py`) |
| Anonymous runs | `executions.user_id` nullable; `ip_hash` for rate limits |
| Public languages | `GET /api/v1/languages` omits Judge0 IDs |

**Verified:** Python `print("hi")` → stdout `hi\n`, status `completed`, DB row with `user_id IS NULL`.

**Sync after changing Judge0 URL:**

```bash
cd backend && source .venv/bin/activate && python -m app.scripts.sync_languages
```

### Other working APIs

| Method | Path | Notes |
| ------ | ---- | ----- |
| GET | `/api/v1/health` | DB + `judge0_configured` |
| GET | `/api/v1/languages` | Active platform languages |
| POST | `/api/v1/users/register` | Argon2 |
| POST | `/api/v1/users/login` | JWT |
| GET | `/api/v1/users/me` | Bearer |
| CRUD | `/api/v1/projects` (+ files) | Ownership checks |
| GET | `/api/v1/executions` | Authenticated history |

### Not implemented yet

- Guest session cookies
- Self-hosted Judge0 Docker Compose
- Redis queue / workers
- Share links, GitHub OAuth, subscriptions

---

## Frontend

```text
src/app/(marketing|auth|app)/   routes
src/shared/api|ui|config         HTTP + primitives
src/features/auth|compiler|projects|dashboard
```

| Route | Status |
| ----- | ------ |
| `/` | Landing |
| `/compiler` | Anonymous playground: Monaco, language select, stdin, Run, theme toggle. Signed-in users get **Save** (creates a project) and a **Continue** link to the last opened project |
| `/compiler/[projectId]` | Loads a project, locks its language, auto-saves the entry file 1s after typing stops (owner only; read-only for public viewers) |
| `/login`, `/signup` | Working |
| `/projects` | Protected list with rename, public/private toggle, delete (with confirm) |
| `/dashboard` | Protected; "Continue where you left off" card for the most recently updated project |

### Frontend pieces by feature

| Feature | Key files |
| ------- | --------- |
| `compiler` | `ui/CompilerWorkspace` IDE layout: `ActivityBar`, `Explorer` (xl+), file tab + `LanguageSelect` + Run, `CodeEditor` (custom Monaco themes), `StdinPanel` / `OutputPanel` side column (md+), `StatusBar`; `application/useRunCode`, `useLanguages` |
| `compiler` stdin hints | `domain/stdinHints.ts`: the Input panel flags code that reads stdin (`input()`, `Scanner`, `scanf`, `cin`, `fmt.Scan`, …) while Input is empty. Output explains EOF errors after a run with no input. Judge0 is non-interactive, so all input must be entered before Run |
| `auth` forms | Errors render inline (no uncaught rejection); `PasswordInput` has a show/hide toggle |
| `shared` | `theme/ThemeProvider` (app-wide dark/light), `ui/ThemeToggle`, `Logo`, `NavTabs`, `PageContainer` |
| `projects` | `ui/PlaygroundCompiler`, `ProjectCompiler`, `SaveProjectButton`, `ContinueProjectLink`, `ProjectList`, `ProjectCard`; `application/useAutoSave`, `useProjectDetail`, `useCreateProject`, `useUpdateProject`, `useProjectList` |
| `auth` | `AuthProvider`, `AuthNav` (header shows user + logout or sign-in links) |
| `dashboard` | `DashboardHome` |

### Browser storage keys

| Key | Purpose |
| --- | ------- |
| `codespace.access_token` | JWT (move to httpOnly cookie before production) |
| `codespace.theme` | `dark` (default) / `light`, applied to the whole site before hydration |
| `codespace.last_project_id` | Powers the Continue link; cleared when the project is deleted or no longer accessible |

**Verified (2026-12-07):** `tsc --noEmit` and `eslint .` clean. API flow: register → login → create project → PATCH file (auto-save) → reload shows new content → rename + make public → anonymous GET 200 → execute with `project_id` → delete 204 → GET 404. All app routes return 200 from the dev server.

---

## Docs / rules

Vision, features, architecture, database, roadmap, monetization, decisions, frontend structure, next steps, this file. Cursor rules under `.cursor/rules/`.

---

## Local runtime

```bash
brew services start postgresql@15
cd backend && source .venv/bin/activate
alembic upgrade head
python -m app.scripts.sync_languages
uvicorn app.main:app --reload --port 8000

# other terminal
cd frontend && npm run dev
```

Secrets: `backend/.env` only. Template: `backend/.env.example`.
