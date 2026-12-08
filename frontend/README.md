# CodeSpace frontend

Next.js App Router UI for CodeSpace.

## Structure

See [`../docs/FRONTEND_STRUCTURE.md`](../docs/FRONTEND_STRUCTURE.md).

```text
src/app/         routes + layouts
src/features/    auth, compiler, projects, dashboard
src/shared/      api client, ui primitives, env
```

## Develop

```bash
export PATH="$HOME/.local/node/bin:$PATH"   # if needed
npm install
npm run dev
```

Requires the FastAPI backend on `http://localhost:8000` (or set `NEXT_PUBLIC_API_BASE_URL` in `.env.local`).

## Current UI state

| Route | Status |
| ----- | ------ |
| `/` | Landing |
| `/compiler` | Anonymous playground: Run via backend, theme toggle; Save + Continue when signed in |
| `/compiler/[projectId]` | Multi-file project: tabs + explorer (add, rename, delete, set entrypoint), per-file auto-save 1s after typing, saved stdin, Share (owner) or Copy to my projects. Run executes the entrypoint |
| `/s/[projectId]` | Public share page: read-only editor, Run, Copy to my projects (sends signed-out users to `/login?next=…`) |
| `/login`, `/signup` | Email/password + Continue with GitHub; login honours `?next=` |
| `/projects` | Protected; rename, public/private toggle, delete; Connect GitHub + Import from GitHub |
| `/dashboard` | Protected; "Continue where you left off" card |

## Auth and browser storage

The session is an httpOnly `codespace_session` cookie set by the backend; every request uses `credentials: "include"` and JavaScript never sees the token. `AuthProvider` reads the user from `GET /users/me`.

| localStorage key | Purpose |
| ---------------- | ------- |
| `codespace.theme` | `dark` / `light` |
| `codespace.last_project_id` | Continue link |
| `codespace.access_token` | Removed; deleted on load if an old build left it |

## Checks

```bash
./node_modules/.bin/tsc --noEmit
npm run lint    # ignores .next/ build output
```
