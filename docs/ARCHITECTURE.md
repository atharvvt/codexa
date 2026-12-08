# CodeSpace — Technical Architecture

## Guiding rule

**Do not build language compilers.** Build a platform that talks to a sandboxed execution engine.

## High-level system

```
┌─────────────────────────────┐
│  Frontend (Next.js / React) │
│  Monaco · Auth UI · Output  │
└──────────────┬──────────────┘
               │ HTTPS (session / JWT)
┌──────────────▼──────────────┐
│  Backend (Python / FastAPI) │
│  Auth · Projects · Limits   │
│  Execution orchestration    │
└──┬─────────┬─────────┬──────┘
   │         │         │
   ▼         ▼         ▼
   ▼         ▼         ▼
 PostgreSQL  S3 later   Redis later
 (local 15)  (files)    (queues)
               │
               ▼
        Judge0 (sandbox)
               │
               ▼
        GitHub API (App / OAuth)
```

## Recommended stack (planning default)

| Layer | Technology | Notes |
| ----- | ---------- | ----- |
| Frontend | Next.js + React + TypeScript | App Router preferred |
| Editor | Monaco Editor | Editor only — not a compiler |
| UI | Tailwind CSS + shadcn/ui | Consistent, fast to build |
| Backend | Python + FastAPI | Execution proxy, projects API |
| Database | PostgreSQL 15 + SQLAlchemy 2 + Alembic | Local Homebrew now; managed Postgres later |
| Auth | FastAPI JWT + Argon2 cookie session; GitHub connect **and** Sign in with GitHub | Sessions stay on the API; JS never sees the token |
| File storage | PostgreSQL `project_files` now; S3-compatible later | Metadata stays in Postgres |
| Execution | Judge0 | Self-host or CE API |
| Cache / queues | Redis later | Not in the MVP; add with async execution |
| GitHub | OAuth App: connect, import, commit/push, branch, create repo, Sign in | Tokens encrypted at rest; never to browser |
| Hosting | Vercel (frontend) + cloud VM/container (API + Judge0) | Split concerns |

## Run flow (click Run)

1. User writes code in the browser.
2. Frontend `POST`s `{ language_id, source, stdin }` to FastAPI.
3. Backend authenticates (optional), validates payload size/language, checks rate limits.
4. Backend submits job to Judge0 with resource limits.
5. Backend polls or waits for Judge0 result (with timeout).
6. Backend stores execution metadata (optional) and returns sanitized result.
7. Frontend renders stdout, stderr, status, time, memory.

**Hard rule:** Browser never calls Judge0 with platform credentials.

For multi-file projects (2+ files), the frontend sends `files` + `entry_path`. The backend builds a zip with generated `compile`/`run` scripts and submits Judge0 **language 89** (`additional_files`). Single-file / playground Run still uses the mapped language ID and `source_code`.

## Session flow (cookie auth)

1. `POST /api/v1/users/login` (or `/register`) verifies the password and sets `codespace_session`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` when `COOKIE_SECURE=true`, `Max-Age` = `JWT_EXPIRE_MINUTES`. The body is the user, never the token.
2. The frontend sends every request with `credentials: "include"`. `AuthProvider` calls `GET /users/me` on load to learn who is signed in.
3. `app/api/deps.py` reads the cookie first and falls back to `Authorization: Bearer` so `/docs` and API clients still work.
4. `POST /api/v1/users/logout` clears the cookie.
5. CSRF: `SameSite=Lax` plus JSON-only request bodies block cross-site form posts. CORS lists explicit origins with `allow_credentials=True` (never `*`).

## Sharing

Public projects are readable by anyone via `GET /projects/{id}`; the frontend renders them at `/s/{id}` with a read-only editor and Run. `POST /projects/{id}/fork` copies a readable project into a new private project for the signed-in user. Shared content and output render only as React text nodes (no `dangerouslySetInnerHTML`).

## GitHub workspace

1. **Connect:** signed-in user → `GET /github/connect?redirect=1` → callback intent `connect` → upsert `github_connections` (+ `users.github_user_id`).
2. **Sign in:** `/login` or `/signup` → `GET /github/login?redirect=1` → callback intent `login` → find/create user, set session cookie, upsert connection → `/projects?github=signed_in`.
3. **Import:** `POST /github/import` creates a private project + files and stores `github_owner|repo|branch`.
4. **Commit:** `GET …/changes` diffs local vs remote; `POST …/commit` uses the Git Data API (blobs/tree/commit/ref). Optional `POST …/branch` and `POST …/create-repo` for unlinked projects.
5. **ZIP:** `GET /projects/{id}/zip` streams owned project files (no GitHub).

## Security baseline

| Control | Requirement |
| ------- | ----------- |
| Sandbox | Isolate all user code in Judge0 (or equivalent) |
| Resource limits | CPU, memory, wall time, output size |
| Network | Restrict outbound network from execution sandboxes |
| Rate limits | Per IP and per user; stricter for anonymous |
| Auth secrets | Server-only env vars; never `NEXT_PUBLIC_` for Judge0 keys |
| Content | Sanitize displayed output; consider XSS in shared snippets |
| Abuse | CAPTCHA / progressive challenges if abuse spikes |
| License | Review Judge0 GPL-3.0 implications for hosting/modification |

## API surface (initial sketch)

| Method | Path | Purpose |
| ------ | ---- | ------- |
| `POST` | `/api/v1/execute` | Submit code for execution |
| `GET` | `/api/v1/languages` | Supported languages + engine IDs |
| `GET` | `/api/v1/projects` | List user projects |
| `POST` | `/api/v1/projects` | Create project |
| `GET` | `/api/v1/projects/{id}` | Get project + files |
| `PATCH` | `/api/v1/projects/{id}` | Update metadata / files |
| `DELETE` | `/api/v1/projects/{id}` | Delete project |
| `POST` | `/api/v1/projects/{id}/fork` | Copy a public/own project into my projects (sharing = making a project public) |
| `POST` | `/api/v1/users/logout` | Clear the session cookie |
| `GET` | `/api/v1/github/status` | Connection status (no tokens) |
| `GET` | `/api/v1/github/connect` | Link GitHub on an existing account |
| `GET` | `/api/v1/github/login` | Sign in with GitHub |
| `GET` | `/api/v1/github/callback` | OAuth callback → frontend redirect |
| `DELETE` | `/api/v1/github/connection` | Disconnect |
| `GET` | `/api/v1/github/repos` | List importable repos |
| `POST` | `/api/v1/github/import` | Import repo/path into a project |
| `GET` | `/api/v1/github/projects/{id}/changes` | Diff vs remote |
| `POST` | `/api/v1/github/projects/{id}/commit` | Commit & push |
| `POST` | `/api/v1/github/projects/{id}/branch` | Create branch |
| `POST` | `/api/v1/github/projects/{id}/create-repo` | Create repo + initial push |
| `GET` | `/api/v1/projects/{id}/zip` | Download project ZIP |

Exact paths may live under Next.js route handlers that proxy to FastAPI, or FastAPI may be the sole API — decide at scaffolding time.

## Frontend structure (proposed)

```
frontend/
  app/                 # Next.js App Router
  components/
    editor/            # Monaco wrappers
    output/            # stdout/stderr panels
    projects/          # workspace UI
  lib/
    api.ts             # typed API client
    auth.ts
  styles/
```

## Backend structure (proposed)

```
backend/
  app/
    main.py
    api/               # routers
    core/              # config, security, limits
    services/
      judge0.py
      projects.py
      github.py
    models/            # ORM / schemas (after DB choice)
    schemas/           # Pydantic request/response
  tests/
```

## Environment variables (names only)

| Variable | Side | Purpose |
| -------- | ---- | ------- |
| `JUDGE0_BASE_URL` | Backend | Execution API base |
| `JUDGE0_AUTH_TOKEN` | Backend | Judge0 auth if required |
| `DATABASE_URL` | Backend | After DB choice |
| `REDIS_URL` | Backend | Cache / limits |
| `GITHUB_CLIENT_ID` / `SECRET` | Backend | OAuth |
| `GITHUB_APP_*` | Backend | App integration (Phase 3) |
| `NEXTAUTH_SECRET` or equivalent | Both | Session |
| `ADSENSE_CLIENT` | Frontend | Public publisher id only |

## Deployment notes

- Keep Judge0 on infrastructure you control or a trusted CE provider.
- Frontend can be static/SSR on Vercel; API needs longer request timeouts for compile/run.
- Consider async job pattern (submit → poll) if synchronous run exceeds gateway timeouts.

## Pending architecture choices

1. Production PostgreSQL host (managed service preferred).
2. Production Judge0 host (Phase 1 uses public CE; re-run language sync after switching).
3. Whether Next.js server routes proxy FastAPI or the browser calls FastAPI directly (browser → FastAPI today).
