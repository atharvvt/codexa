# CodeSpace

Multi-language online developer playground: run code in the browser, save to the cloud, and work with GitHub — built as a product, not just a compiler demo.

## Status (2026-12-07)

**Phase 1 is done and Phase 2 cloud save works locally.** Anyone can run code on `/compiler` without signing up. Signed-in users can save a buffer as a project, reopen it at `/compiler/[projectId]` with auto-save, continue the last project, and rename, publish, or delete projects. Next: share links and multi-file editing.

See [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) and [`docs/NEXT_STEPS.md`](docs/NEXT_STEPS.md).

## What exists today

| Area | Done | Not done |
| ---- | ---- | -------- |
| Docs + Cursor rules | Yes | — |
| Postgres 15 + MVP tables | Yes | GitHub/subscription tables |
| Auth + project/file CRUD | Yes | OAuth |
| `POST /api/v1/execute` + Judge0 CE | Yes | Self-hosted Judge0 |
| Language sync CLI | Yes | — |
| `/compiler` Monaco + Run + theme toggle | Yes | Multi-file tree |
| Cloud save, auto-save, continue, project actions | Yes | Share links |
| Login/signup + protected projects | Yes | OAuth, httpOnly cookie session |

## Docs

| Doc | Purpose |
| --- | ------- |
| [Implementation status](docs/IMPLEMENTATION_STATUS.md) | Exact inventory of what is built |
| [Next steps](docs/NEXT_STEPS.md) | Ordered checklist (A→G) |
| [Frontend structure](docs/FRONTEND_STRUCTURE.md) | Feature layout + import rules |
| [Product vision](docs/PRODUCT_VISION.md) | Positioning |
| [Feature spec](docs/FEATURE_SPEC.md) | P0–P2 scope |
| [Architecture](docs/ARCHITECTURE.md) | System design |
| [Database design](docs/DATABASE_DESIGN.md) | PostgreSQL 15 schema |
| [Roadmap](docs/ROADMAP.md) | Phases |
| [Monetization](docs/MONETIZATION.md) | Ads + freemium |
| [Decisions](docs/DECISIONS.md) | Decision log |

## Monorepo layout

```text
codexa/
  docs/
  frontend/                 Next.js App Router
    src/app/                Routes + layouts only
    src/shared/             HTTP client, ui primitives, env
    src/features/           auth, projects, compiler, dashboard
  backend/                  FastAPI + SQLAlchemy + Alembic
  .cursor/rules/
```

## Prerequisites

- Node.js 22+ (`export PATH="$HOME/.local/node/bin:$PATH"` on this machine if needed)
- Python 3.11+
- Homebrew PostgreSQL 15 (`brew services start postgresql@15`)

## Quick start

### Database

```bash
brew services start postgresql@15
cd backend
source .venv/bin/activate
alembic upgrade head
python -m app.scripts.sync_languages
```

### Backend

Ensure `backend/.env` includes `JUDGE0_BASE_URL=https://ce.judge0.com` (see `.env.example`).

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

- API docs: http://localhost:8000/docs  
- Health: http://localhost:8000/api/v1/health  
- Execute: `POST /api/v1/execute` with `{ "language_slug": "python", "source": "print(1)" }`

Never commit `.env`.

### Frontend

```bash
cd frontend
cp .env.example .env.local   # optional
npm install
npm run dev
```

Open http://localhost:3000/compiler and click **Run**.

## Decisions still open

1. Production Judge0 host (self-hosted recommended) — re-run `sync_languages` after switching
2. Production PostgreSQL host
3. Confirm brand name / audience

## License

TBD. Judge0 is GPL-3.0 — review before distribution choices.
