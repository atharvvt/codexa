# CodeSpace — Database Design

**Locked:** PostgreSQL 15. Local Homebrew for development. Managed PostgreSQL for production later. Object storage (S3-compatible) is deferred; source code lives in PostgreSQL for now.

ORM: SQLAlchemy 2. Migrations: Alembic. Driver: psycopg 3. Application role: `compiler_app`. Database name: `compiler_platform`.

## MVP tables

| Table | Purpose |
| ----- | ------- |
| `users` | Accounts. Argon2 `password_hash` (nullable for GitHub-only users), optional unique `github_user_id` |
| `languages` | Platform `id` + `slug`; `judge0_language_id` is a provider mapping |
| `projects` | Owner, default language, `private` or `public`, nullable `stdin` text (≤ 16000 chars via API; migration `d4a7b2e9c1f3`); optional `github_owner` / `github_repo` / `github_branch` after import |
| `project_files` | Path and source content. Unique `(project_id, file_path)` |
| `executions` | Run history + `source_snapshot` JSONB. `user_id` nullable (Option A) |

| `github_connections` | One OAuth connection per user; Fernet-encrypted access token (never returned by the API) |

Later, not created yet: `subscriptions`, `usage_events`.

## Relationships

- A user owns many projects. Deleting a user cascades projects and files.
- A project has many files. Deleting a project cascades files.
- Deleting a project sets `executions.project_id` to null so history can remain.
- Executions reference a language always; `user_id` may be `NULL` for anonymous runs.
- Anonymous rate limiting uses hashed `ip_hash` (never store raw IPs).

`users.email` is unique case-insensitively (`lower(email)`).

## Language identity vs Judge0 IDs

- **Platform identity:** `languages.id` and `languages.slug` (stable).
- **Provider mapping:** `languages.judge0_language_id` + `version` (refreshable).

Whenever `JUDGE0_BASE_URL` changes (CE → self-hosted, etc.):

```bash
cd backend
source .venv/bin/activate
python -m app.scripts.sync_languages
```

The sync fetches Judge0 `/languages` and remaps active MVP slugs (`python`, `java`, `c`, `cpp`, `javascript`, `go`) by name heuristics. Public `GET /languages` does **not** expose Judge0 IDs.

## Local connection

`DATABASE_URL` in `backend/.env` (not committed):

```
postgresql+psycopg://compiler_app:<password>@localhost:5432/compiler_platform
```

```bash
cd backend
source .venv/bin/activate
alembic upgrade head
python -m app.scripts.sync_languages
```

## Execution retention

`python -m app.scripts.prune_executions` (logic in `app/services/retention.py`):

| Setting | Default | Effect |
| ------- | ------- | ------ |
| `EXECUTION_IP_HASH_RETENTION_HOURS` | 24 | Set `executions.ip_hash` to `NULL` on older rows (the hash is only needed for the per-minute rate limit) |
| `EXECUTION_RETENTION_DAYS` | 30 | Delete older `executions` rows, including stdout/stderr and `source_snapshot` |

Run it daily from cron or launchd (see `backend/README.md`). It moves into a worker once Redis exists.

## Migrations

| Revision | Change |
| -------- | ------ |
| `fc2cc1b1b5b6` | MVP tables (users, languages, projects, project_files, executions) |
| `b7e1a2c4d9f0` | Seed MVP languages |
| `c3f8e9a1b2d4` | Nullable `executions.user_id` + `ip_hash` (anonymous runs) |
| `d4a7b2e9c1f3` | `projects.stdin` |
| `e5b8c3f0a2d1` | `github_connections` + `projects.github_owner|repo|branch` |
| `f6c9d1e2a3b4` | `users.github_user_id` (unique, nullable) |

## Follow-ups

- Guest sessions if anonymous history across visits is needed later.
- GitHub tokens are Fernet-encrypted in `github_connections.access_token_encrypted` (not plaintext in the DB).
