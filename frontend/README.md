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
| `/compiler/[projectId]` | Open a saved project; auto-save 1s after typing (owner only) |
| `/login`, `/signup` | Working against backend auth APIs |
| `/projects` | Protected; rename, public/private toggle, delete |
| `/dashboard` | Protected; "Continue where you left off" card |

## Checks

```bash
./node_modules/.bin/tsc --noEmit
npm run lint    # ignores .next/ build output
```
