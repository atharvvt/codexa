# CodeSpace — Next Steps (detailed)

Last updated: 2026-12-09 (Step J curated Judge0 packages)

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
2. [x] Multi-file projects: tabs + explorer (add, rename, delete, set entrypoint), per-file auto-save. (Multi-file Judge0 Run landed in Step H.)
3. [x] Stdin saved with the project (`projects.stdin`, migration `d4a7b2e9c1f3`, debounced PATCH).
4. [x] JWT moved from localStorage to the httpOnly `codespace_session` cookie; `POST /users/logout`.
5. [x] Execution log retention: `python -m app.scripts.prune_executions` (24h `ip_hash`, 30-day rows) run by cron.
6. [x] Manual matrix: 6 languages with stdin, share/fork flow, mobile layout.

---

## Step H — Phase 3 GitHub workspace

**Status: done (2026-12-08)**

1. [x] Connect GitHub OAuth App on an existing CodeSpace account (`github_connections`, Fernet token encryption)
2. [x] List accessible repos + import into a private multi-file project (`POST /github/import`)
3. [x] Commit / push with preview UI (`GET/POST …/changes|commit`)
4. [x] Sign in with GitHub (account create/link; `users.github_user_id`)
5. [x] Create branch / create repo / download ZIP
6. [x] Judge0 multi-file mode (language 89 zip + compile/run scripts) when Run sends 2+ files

## Step I — Phase 4 growth / ads

| Order | Work |
| ----- | ---- |
| 1 | [x] SEO language pages (6 MVP slugs + sitemap; see `MONETIZATION.md`) |
| 2 | [x] Banner slots outside editor (homepage / language pages / app chrome / dashboard) |
| 3 | AdSense (or equivalent) after public deploy + env publisher IDs |
| Later | Pro plans / `usage_events` (deferred; no usage-limit monetization) |
| Later | Redis queue if sync Judge0 timeouts become a problem |
| Later | S3 for large assets |

## Step J — Self-hosted Judge0 Docker + curated packages

**Status: planned (not implemented).** Public CE (`ce.judge0.com`) cannot install per-user `pip`/`npm` packages. Curated libraries require a **self-hosted Judge0** image with packages **baked in** (Programiz-style allowlist: clear error naming what’s available).

### Implementation outline

1. Add `docker/` (or `infra/judge0/`) Compose stack for Judge0 server + workers + Redis/db as required by upstream.
2. Custom compilers / Judge0 image: install curated packages into the **same interpreters** Judge0’s language configs use (not a random system Python).
3. Point CodeSpace `JUDGE0_BASE_URL` (+ auth) at that host; run `python -m app.scripts.sync_languages`.
4. Document allowlists on SEO language pages + show a friendly message when stderr is `ModuleNotFoundError` / equivalent.
5. **Do not** accept arbitrary `requirements.txt` / `package.json` installs at Run time (security + cold-start); only image rebuilds add packages.

### Curated package allowlists (MVP targets)

Plus each language’s **standard library**. Keep the set small; grow only with intentional image rebuilds.

#### Python (`python`)

Inspired by common online playgrounds (e.g. Programiz). Install via `pip` into Judge0’s Python:

| Package | Notes |
| ------- | ----- |
| `numpy` | Arrays / numerics |
| `pandas` | Tables |
| `scipy` | Scientific |
| `scikit-learn` | ML basics (`sklearn`) |
| `matplotlib` | Plotting |
| `seaborn` | Statistical plots |
| `pillow` | Images (`PIL`) |
| `requests` | HTTP client |
| `beautifulsoup4` + `soupsieve` + `lxml` | HTML/XML parsing |
| `openpyxl` + `et-xmlfile` + `xlrd` | Excel |
| `pyyaml` | YAML |
| `sympy` | Symbolic math |
| `networkx` | Graphs |
| `plotly` | Interactive plots (if sandbox can render/export) |
| `jinja2` + `markupsafe` | Templating |
| `rich` | Terminal formatting |
| `tabulate` | Tables as text |
| `tqdm` | Progress bars |
| `termcolor` | Colored text |
| `pytz` | Time zones |
| `statsmodels` | Stats models |
| `imbalanced-learn` | Imbalanced datasets |
| `sklearn-compat` | Only if required by pinned `scikit-learn` stack |

Optional later: `flask` (no long-running servers—scripts only).

#### JavaScript (`javascript`)

Global or shared `NODE_PATH` / preinstalled modules in the image (not per-run `npm install`):

| Package | Notes |
| ------- | ----- |
| `lodash` | Utilities |
| `underscore` | Utilities (optional if lodash covers needs) |
| `axios` | HTTP |
| `uuid` | IDs |
| `dayjs` | Dates |
| `mathjs` | Math |
| `cheerio` | HTML parse (server-like) |
| `csv-parse` / `csv-stringify` | CSV |
| `js-yaml` | YAML |

Stdlib + built-ins remain primary. No full `npm install` from user manifests.

#### Java (`java`)

JARs on a fixed classpath used by compile/run (or fat libs in the image):

| Library | Notes |
| ------- | ----- |
| Gson or Jackson | JSON |
| Apache Commons Lang | Utilities |
| Apache Commons CSV | CSV |
| Apache Commons IO | IO helpers |
| OpenCSV | CSV (alternative) |
| JUnit (optional) | Only if we expose a test mode later |

No Maven/Gradle resolution at Run time.

#### C (`c`)

System / apt packages linked in the curated image; expose via normal `#include` + link flags in compile script if needed:

| Library | Notes |
| ------- | ----- |
| glibc (default) | Always |
| `libm` | Math (`-lm`) |
| `libpthread` | Threads if we allow (`-pthread`) |
| SQLite (`libsqlite3-dev`) | Optional embedded DB |
| zlib (`zlib1g-dev`) | Compression |

Keep link flags documented; multi-file `compile` script may need `-lm` by default.

#### C++ (`cpp`)

| Library | Notes |
| ------- | ----- |
| libstdc++ / libc++ | Default toolchain |
| `libm` | Math |
| `pthread` | Threads if allowed |
| nlohmann/json (header or packaged) | JSON |
| SQLite + zlib | Same as C (optional) |

No Boost-everything by default (image size); add Boost selectively later if needed.

#### Go (`go`)

Prefer **standard library only** for MVP. Curated extras are awkward (module cache / `GOPROXY`); if added later, vendor into the image:

| Package | Notes |
| ------- | ----- |
| *(stdlib)* | `fmt`, `net/http`, `encoding/json`, etc. |
| Later optional | A tiny allowlist vendored under a fixed module path—only if demand justifies image complexity |

Document clearly: multi-module / arbitrary `go get` is out of scope.

### UX when a package is missing

Match playground UX (Programiz-style): stderr / UI should say the module isn’t available and list the curated set for that language (plus stdlib)—not a raw unexplained `ModuleNotFoundError` alone.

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
              → H GitHub workspace + Judge0 multi-file (done)
                → I SEO language pages → ads outside editor (Pro deferred)
                  → J Self-hosted Judge0 Docker + curated packages per language
```

---

## Still open (non-blocking for Run)

1. Production / self-hosted Judge0 host + curated packages (Step J); re-run `python -m app.scripts.sync_languages` after switching.
2. Brand name / audience confirmation.
3. Production Postgres host.

---

## How we keep documentation honest

After every meaningful merge/session:

1. Update `IMPLEMENTATION_STATUS.md` (what exists).
2. Tick or rewrite items in this file / `ROADMAP.md`.
3. Append choices to `DECISIONS.md`.
4. Touch `README.md` status + quick start if commands changed.
