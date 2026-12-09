# CodeSpace — Implementation Status

Last updated: 2026-12-08

This is the ground truth for what exists in the repo **right now**. Read this before starting new work so nothing done in the background is missed.

---

## Overall phase

| Phase | Status |
| ----- | ------ |
| Phase 0 — Foundation | **Done** |
| Phase 1 — Working compiler (Monaco + Judge0 Run) | **Done** (theme toggle, responsive layout) |
| Phase 2 — Accounts / cloud UX | **Done**: cloud save, share links + fork, multi-file projects, stdin per project, httpOnly cookie sessions, execution-log retention |
| Phase 3 — GitHub workspace | **Done** (connect, import, commit/push, branch, create repo, ZIP, Sign in with GitHub, Judge0 multi-file Run) |
| Phase 4 — Monetization | SEO language pages + ad banner placeholders shipped; live AdSense pending; Pro / usage limits deferred |
| Phase 5 — Advanced | Not started |

---

## Locked technical stack

| Layer | Choice | Status |
| ----- | ------ | ------ |
| Frontend | Next.js App Router + React + TypeScript + Tailwind | Feature structure + compiler UI |
| Editor | Monaco | Wired on `/compiler` |
| Backend | Python + FastAPI | Health, auth, projects, execute |
| Database | PostgreSQL 15 (Homebrew local) | Live: `compiler_platform` |
| ORM / migrations | SQLAlchemy 2 + Alembic + psycopg 3 | Applied through `f6c9d1e2a3b4` (`users.github_user_id`) |
| Auth (API) | Email/password + Argon2 + JWT in an httpOnly `codespace_session` cookie (Bearer header still accepted) | Working |
| Execution | Judge0 public CE | `POST /api/v1/execute` live |
| Object storage | S3 later | Source in Postgres |
| Redis | Later | Not installed |

---

## Backend — execution path

| Piece | Location |
| ----- | -------- |
| Judge0 client | `app/services/judge0.py` (single-file + language 89 `additional_files`) |
| Multi-file zip | `app/services/multifile_run.py` (path validation + per-slug compile/run scripts) |
| Language sync | `app/services/language_sync.py` + `python -m app.scripts.sync_languages` |
| Execute service | `app/services/execution_service.py` |
| Route | `POST /api/v1/execute` (`app/api/v1/execute.py`); optional `files` + `entry_path` |
| Anonymous runs | `executions.user_id` nullable; `ip_hash` for rate limits |
| Public languages | `GET /api/v1/languages` omits Judge0 IDs |

**Verified:** Python `print("hi")` → stdout `hi\n`, status `completed`, DB row with `user_id IS NULL`. Multi-file: 2+ `files` → Judge0 language 89.

**Sync after changing Judge0 URL:**

```bash
cd backend && source .venv/bin/activate && python -m app.scripts.sync_languages
```

### Other working APIs

| Method | Path | Notes |
| ------ | ---- | ----- |
| GET | `/api/v1/health` | DB + `judge0_configured` |
| GET | `/api/v1/languages` | Active platform languages |
| POST | `/api/v1/users/register` | Argon2; sets session cookie, returns user |
| POST | `/api/v1/users/login` | Sets session cookie, returns user (no token in body) |
| POST | `/api/v1/users/logout` | 204, clears the cookie |
| GET | `/api/v1/users/me` | Cookie first, then Bearer |
| CRUD | `/api/v1/projects` (+ files) | Ownership checks; `PATCH` accepts `stdin` (≤ 16000 chars) |
| POST | `/api/v1/projects/{id}/fork` | Signed in; copies a readable project (files + stdin) into a new private project |
| GET | `/api/v1/github/status` | Connected login + whether OAuth env is configured (never returns tokens) |
| GET | `/api/v1/github/connect` | Sets `github_oauth_state` cookie; `?redirect=1` redirects to GitHub (prefer this from the browser) |
| GET | `/api/v1/github/callback` | Public; exchanges code, upserts `github_connections`, redirects to `/projects?github=…` |
| DELETE | `/api/v1/github/connection` | Disconnect |
| GET | `/api/v1/github/repos` | List accessible repos for the connected account |
| POST | `/api/v1/github/import` | Import owner/repo[/path] into a new private project (bulk files; limits apply) |
| GET | `/api/v1/github/login` | Sign in with GitHub OAuth (`?redirect=1`); intent `login` |
| GET | `/api/v1/github/projects/{id}/changes` | Diff local files vs remote branch |
| POST | `/api/v1/github/projects/{id}/commit` | Git Data API commit + push |
| POST | `/api/v1/github/projects/{id}/branch` | Create branch from current tip; optional checkout |
| POST | `/api/v1/github/projects/{id}/create-repo` | Create GitHub repo + initial commit; link project |
| GET | `/api/v1/projects/{id}/zip` | Owner-only ZIP of project files |
| GET | `/api/v1/executions` | Authenticated history |

### GitHub (Phase 3 slice)

- Connect GitHub on an existing account **or** Sign in with GitHub (`users.github_user_id`, scopes include `user:email`).
- Tokens Fernet-encrypted with `GITHUB_TOKEN_ENCRYPTION_KEY`; never sent to the browser.
- Import / push limits: 80 files, 512 KiB/file, 2 MiB total; skips binaries and bulky dirs.
- Linked projects support change preview, commit/push, create branch; unlinked owners can create a new GitHub repo. ZIP download is local (no GitHub).

### Session cookie

`codespace_session`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` from `COOKIE_SECURE` (false in dev), `Max-Age` = `JWT_EXPIRE_MINUTES`. Logic in `app/api/v1/users.py` and `app/api/deps.py`. CSRF: `SameSite=Lax` plus JSON-only bodies; CORS uses explicit origins with credentials.

### Execution log retention

`python -m app.scripts.prune_executions` (`app/services/retention.py`) clears `ip_hash` on rows older than `EXECUTION_IP_HASH_RETENTION_HOURS` (24) and deletes rows older than `EXECUTION_RETENTION_DAYS` (30). Run daily via cron (see `backend/README.md`).

### Not implemented yet

- Self-hosted Judge0 Docker Compose + curated package allowlists per language (see `NEXT_STEPS.md` Step J)
- Redis queue / workers (retention runs as a cron script for now)
- Full build systems in multi-file Run (CMake, Maven, npm install); Go multi-module / binary assets
- Google OAuth, subscriptions
- Live AdSense (slots exist; publisher IDs after deploy)

---

## Frontend

```text
src/app/(marketing|auth|app)/   routes
src/shared/api|ui|config         HTTP + primitives
src/features/auth|compiler|projects|github|dashboard|marketing
```

| Route | Status |
| ----- | ------ |
| `/` | Landing with language grid + ad placeholder; marketing layout footer links |
| `/python` … `/go` | SEO language landings (unique meta, FAQ, CTA → `/compiler?lang=`) |
| `/compiler` | Anonymous playground; optional `?lang=` for MVP slugs. Signed-in users get **Save** + **Continue**. App chrome ad strip above workspace (not inside editor) |
| `/compiler/[projectId]` | Multi-file project: tabs + project explorer (add, rename, delete, set entrypoint), per-file auto-save 1s after typing stops, stdin saved with the project, **Share** button (owner) or **Copy to my projects** (others). Run sends all files when 2+ exist (Judge0 language 89) |
| `/s/[projectId]` | Public share page with a minimal header: read-only editor, all files, saved stdin (editable locally), Run, **Copy to my projects** (signed-out users go to `/login?next=/s/{id}`). Private/missing → "This project is private or doesn't exist." |
| `/login`, `/signup` | Working |
| `/projects` | Protected list with rename, public/private toggle, delete; **Connect GitHub** / **Import from GitHub** panel |
| `/dashboard` | Protected; "Continue where you left off" card for the most recently updated project |

### Frontend pieces by feature

| Feature | Key files |
| ------- | --------- |
| `compiler` | `ui/CompilerWorkspace` IDE layout: `ActivityBar`, `Explorer` (xl+, replaceable via `explorer` slot), `EditorTabs` + `LanguageSelect` + Run, `CodeEditor` (custom Monaco themes, one model per file `path`), `StdinPanel` / `OutputPanel` side column (md+), `StatusBar`. Uncontrolled for the playground; controlled (`value`, `editorKey`, `runSource`, `tabs`, `initialStdin`, `onStdinChange`) for projects. `application/useRunCode`, `useLanguages` |
| `compiler` stdin hints | `domain/stdinHints.ts`: the Input panel flags code that reads stdin (`input()`, `Scanner`, `scanf`, `cin`, `fmt.Scan`, …) while Input is empty. Output explains EOF errors after a run with no input. Judge0 is non-interactive, so all input must be entered before Run |
| `auth` forms | Errors render inline (no uncaught rejection); `PasswordInput` has a show/hide toggle; login honours `?next=` (same-origin paths only) |
| `shared` | `theme/ThemeProvider` (app-wide dark/light), `ui/ThemeToggle`, `Logo`, `NavTabs`, `PageContainer` |
| `projects` | `ui/PlaygroundCompiler`, `ProjectCompiler`, `ProjectExplorer`, `ShareButton`, `ForkButton`, `SharedProjectView`, `SaveProjectButton`, `ContinueProjectLink`, `ProjectList`, `ProjectCard`; `application/useProjectFiles` (per-file + stdin debounced saves, flush on unmount, structural file actions), `useProjectDetail`, `useCreateProject`, `useUpdateProject`, `useProjectList` |
| `github` | `data/githubApi`, `useGitHubStatus`, `useGitHubRepos`, `ConnectGitHubButton`, `ImportRepoPanel`, `GitHubCommitPanel`, `CreateRepoButton`; auth forms use `GitHubAuthButton` → `/github/login?redirect=1` |
| `auth` | `AuthProvider` (session from `GET /users/me`; no token in JS), `AuthNav` (header shows user + logout or sign-in links) |
| `dashboard` | `DashboardHome` (+ ad placeholder under header) |
| `marketing` | `domain/languageLandings`, `ui/LanguageLandingPage`; `shared/ui/AdBanner`; `app/sitemap.ts`, `app/robots.ts` |

### Browser storage keys

| Key | Purpose |
| --- | ------- |
| `codespace.access_token` | **Removed.** Deleted on load if a previous build left it; the session now lives in the httpOnly cookie |
| `codespace.theme` | `dark` (default) / `light`, applied to the whole site before hydration |
| `codespace.last_project_id` | Powers the Continue link; cleared when the project is deleted or no longer accessible |

**Verified (2026-12-07):** `tsc --noEmit` and `eslint .` clean. API flow: register → login → create project → PATCH file (auto-save) → reload shows new content → rename + make public → anonymous GET 200 → execute with `project_id` → delete 204 → GET 404. All app routes return 200 from the dev server.

**Verified (Phase 2 finish, 2026-12-07):**

- curl: register/login set an HttpOnly cookie with no token in the body; `/me` 200 with cookie, 401 without and after logout; file add/rename/delete; stdin PATCH; private project 404 anonymously, 200 once public; anonymous fork 401; another user's fork is private with both files and stdin; prune script counts.
- Stdin matrix: Python, JavaScript, Java, C, C++, Go all read stdin and complete.
- Browser: signup → save → add `utils.py` → edit both → switch tabs → Run with saved stdin → reload keeps files and stdin; Share makes the project public and copies the link; signed-out `/s/{id}` is read-only with Run; fork redirects to `/login?next=…` and back; mobile (390px) has no horizontal overflow.
- `tsc --noEmit` and `eslint .` clean.

**Verified (Phase 3 connect+import, 2026-12-08):** Migration `e5b8c3f0a2d1`; GitHub status/connect/callback/repos/import routes registered; tokens absent from status JSON; invalid callback state redirects with `github=error`; connect without OAuth env → 503. Full browser OAuth requires a GitHub OAuth App in `.env`. `tsc --noEmit` and `eslint .` clean.

**Verified (Phase 3 GitHub finish, 2026-12-08):** Migration `f6c9d1e2a3b4`; routes for login, changes, commit, branch, create-repo, zip registered in OpenAPI; `tsc --noEmit` and `eslint .` clean. End-to-end commit/create-repo needs a live GitHub OAuth token with `repo` (+ `user:email` after re-connect).

**Verified (Judge0 multi-file Run, 2026-12-08):** CE lists language 89; Python/JS/C two-file zips complete via Judge0; `POST /execute` with `files` returns multi-file stdout; path traversal rejected; single-file execute unchanged; `tsc --noEmit` and `eslint .` clean.

**Verified (Phase 4 SEO + ad slots, 2026-12-09):** Language landings + homepage grid + `AdBanner` placeholders; `/compiler?lang=` wired; `sitemap.ts` / `robots.ts` / `metadataBase`; `tsc --noEmit` and `eslint .` clean. Live AdSense still needs publisher env vars after deploy.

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
