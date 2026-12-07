# CodeSpace — Product Vision

## One-liner

A fast, free, browser-based multi-language developer playground with cloud save, GitHub workspace integration, and a freemium + ads monetization model.

## Positioning

CodeSpace is **not** “another online compiler.” It is a lightweight developer workspace that combines:

- Instant code execution (no signup required to run)
- Persistent cloud projects
- First-class GitHub import / edit / commit
- Clean monetization that does not break the editor UX

Comparable references (inspiration only, not clones): Replit (workspace feel), Programiz / OneCompiler (simple run loop), Monaco / VS Code (editor familiarity).

## Provisional product decisions

These are working assumptions until you confirm otherwise:

| Decision | Working assumption | Status |
| -------- | ------------------ | ------ |
| Primary audience | Both students/beginners and professional developers | Open |
| Experience type | Start as a simple playground, grow into a full IDE | Open |
| Product model | Independent branded product, commercial (ads + Pro) | Open |
| Brand name | **CodeSpace** (working name) | Open |
| Must-haves | Multi-language run, cloud storage, GitHub integration | Confirmed |

## Product principles

1. **Instant start** — Open site → pick language → write → Run. No forced registration for core compile/run.
2. **Persistence is a feature** — Logged-in users never lose work; auto-save and “continue where you left off.”
3. **GitHub is a workspace, not a button** — Import repos, edit, run, commit back with clear permissions.
4. **Execution is never in-process on the app server** — All user code runs in a sandboxed execution engine (Judge0 or equivalent).
5. **Editor stays sacred** — No ads inside the code editor, Run/Save controls, or output panel.
6. **Ship phases, not perfection** — Launch a working compiler first; add accounts, GitHub, then monetization.

## Success metrics (early)

| Metric | Why it matters |
| ------ | -------------- |
| Time-to-first-run | Friction for new visitors |
| Runs per visitor | Core engagement |
| Signup conversion after first save prompt | Cloud value |
| Returning users within 7 days | Persistence value |
| GitHub connect rate (among signed-in users) | Differentiation |
| Ad RPM without hurting run completion | Monetization health |

## Non-goals (MVP)

- Building custom language compilers
- Competing on “most languages” alone
- Full collaborative multiplayer editing in Phase 1–3
- Exposing execution credentials or Judge0 directly to the browser

## Open decisions for you

1. Confirm audience, experience depth, and commercial vs open-source tilt.
2. Choose the database / auth / storage stack (see `DATABASE_DESIGN.md`).
3. Confirm brand name (CodeSpace vs alternatives).
4. Prefer self-hosted Judge0 vs Judge0 CE cloud API for Phase 1.
