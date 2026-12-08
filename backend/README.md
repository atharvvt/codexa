# CodeSpace backend

FastAPI + SQLAlchemy 2 + Alembic on PostgreSQL 15. Code execution goes through Judge0, server-side only.

## Run locally

```bash
cd backend
source .venv/bin/activate
cp .env.example .env          # first time only; set DATABASE_URL password and JWT_SECRET
alembic upgrade head
python -m app.scripts.sync_languages
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

## Auth

- Login and register set an **httpOnly** cookie (`SESSION_COOKIE_NAME`, default `codespace_session`) holding the JWT. `POST /api/v1/users/logout` clears it.
- The cookie is `SameSite=Lax`. Set `COOKIE_SECURE=true` in production (HTTPS only).
- A `Authorization: Bearer <jwt>` header still works for scripts and API clients. The cookie wins when both are sent.

## GitHub OAuth (workspace)

1. Create an OAuth App at https://github.com/settings/developers  
   - Homepage: `http://localhost:3000`  
   - Callback: `http://localhost:8000/api/v1/github/callback` (must match `GITHUB_OAUTH_REDIRECT_URI`)
2. Put `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and a Fernet key in `.env`:

```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

3. Scopes default to `read:user user:email repo`. Restart uvicorn after changing env.
4. **Connect GitHub** on `/projects` links an existing account. **Continue with GitHub** on `/login` signs in or creates an account.
5. Linked projects can **Commit**, create a **branch**, or **Push to new repo**. **ZIP** downloads project files without GitHub.

Access tokens are Fernet-encrypted in `github_connections` and never returned by the API. Re-connect after adding scopes so GitHub grants `user:email`.

## Scripts

| Command | Purpose |
| ------- | ------- |
| `python -m app.scripts.sync_languages` | Map platform languages to the configured Judge0 instance's IDs. Re-run after changing `JUDGE0_BASE_URL` |
| `python -m app.scripts.prune_executions` | Retention: clears `executions.ip_hash` after `EXECUTION_IP_HASH_RETENTION_HOURS` (24) and deletes rows older than `EXECUTION_RETENTION_DAYS` (30) |

### Scheduling retention (daily)

cron (`crontab -e`):

```cron
15 3 * * * cd /path/to/codexa/backend && .venv/bin/python -m app.scripts.prune_executions >> /tmp/codespace-prune.log 2>&1
```

On macOS you can use a launchd agent with the same command instead. In production, run it as a scheduled job (platform cron, or a worker once Redis exists).
