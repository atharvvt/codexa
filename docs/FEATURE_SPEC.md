# CodeSpace — Feature Specification

Status: Draft for planning. Priorities map to the roadmap in `ROADMAP.md`.

## Feature categories

- **P0** — Must ship in MVP / Phase 1–2
- **P1** — Near-term differentiators (Phase 3–4)
- **P2** — Advanced / premium later (Phase 5+)

---

## A. Core compiler (P0)

### A1. Multi-language editor

| Requirement | Detail |
| ----------- | ------ |
| Initial languages | Python, Java, C, C++, JavaScript, Go |
| Later languages | TypeScript, C#, PHP, Ruby, Rust, SQL, etc. |
| Editor | Monaco Editor |
| UX | Syntax highlighting, line numbers, themes (dark/light), basic formatting, keyboard shortcuts |

### A2. Code execution

| Requirement | Detail |
| ----------- | ------ |
| Actions | Run / compile |
| Input | Optional stdin (custom input) |
| Output | stdout, stderr, compile errors |
| Metrics | Execution time; memory usage when available from engine |
| Limits | Per-user / per-IP rate limits, CPU/time/memory caps via execution engine |
| Security | Frontend → backend only; backend → Judge0; never browser → Judge0 |

### A3. Shareable snippets (P0 late / P1 early)

- Generate unique public URL for a snippet
- Recipients can view and run without login
- Owner can revoke or make private later

---

## B. Accounts and cloud (P0–P1)

| Feature | Priority | Behavior |
| ------- | -------- | -------- |
| Google / GitHub login | P0 | OAuth; no PAT collection from users |
| Cloud save | P0 | Save snippets/projects to account |
| My Workspace / Projects | P0 | List, open, rename, delete |
| Auto-save | P0 | Debounced save while editing when logged in |
| Continue where you left off | P0 | Restore last project/session on return |
| Public / private projects | P1 | Visibility control |
| Version history | P1 / Pro | Recover previous revisions |
| Recent executions | P1 | History of runs with status |
| Project folders | P1 | Organize by language or topic |
| Multi-file projects | P1 | More than one file per project |

---

## C. GitHub integration (P1 — essential product pillar)

Confirmed as essential.

### Primary workflow

1. Sign in with GitHub
2. Import repository (list accessible repos)
3. Browse and load files into editor
4. Edit and execute
5. Save to GitHub (commit with message; push to branch)
6. Optional: create repo from project, create branch, download ZIP

### Permissions model

- Use GitHub OAuth and/or GitHub App with least-privilege scopes
- Never ask users to paste personal access tokens
- Clear UI for what will be committed before push

---

## D. Monetization surfaces (P1–P2)

| Feature | Priority | Notes |
| ------- | -------- | ----- |
| AdSense (or equivalent) | P1 | Homepage, sidebar on compiler page (not editor), dashboard, blog |
| Free tier limits | P1 | Daily execution caps, storage caps, public-default projects |
| Pro subscription | P2 | Ad-free, higher limits, private projects, history, AI assist |
| Embed / API | P2 | iframe/SDK for other sites; branded free / unbranded paid |

Illustrative Pro price band (not market research): ₹199–299 / month.

---

## E. Advanced capabilities (P2)

- AI explanation / debugging assistance
- Language conversion and docs generation
- SQL playground with sample DBs
- HTML/CSS/JS live preview
- API testing playground
- Python package support (constrained)
- Real-time collaboration
- Interview practice sets
- Embedded compiler for third-party sites

---

## MVP scope (recommended)

**In**

- Landing page + compiler UI
- Monaco + 6 languages
- Judge0-backed run with stdin/stdout/errors
- Dark/light theme
- Share URL (basic)
- Google/GitHub auth
- Cloud save + My Projects + auto-save
- Basic ads placement (non-intrusive)

**Out of MVP**

- Full GitHub repo sync (Phase 3)
- AI features
- Collaboration
- Pro billing (can stub limits)
- Custom package installs

---

## Acceptance criteria (Phase 1 compiler)

1. Anonymous user can select Python, write a script, provide stdin, click Run, and see stdout/stderr within timeout.
2. Unsupported or failed runs show clear error messages (compile vs runtime vs limit).
3. Layout works on desktop and mobile; editor remains usable on small screens.
4. No execution API keys are present in client bundles.
