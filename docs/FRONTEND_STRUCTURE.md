# CodeSpace — Frontend Structure

Last updated: 2026-12-07

We keep **Next.js App Router** (locked stack). The feature layout below is the same idea as a Vite + React Router app, adapted so:

- `src/app/**` owns **routes and layouts only** (Next.js convention)
- `src/features/**` owns product domains (auth, projects, compiler, …)
- `src/shared/**` owns HTTP client, dumb UI, env, helpers

Do **not** rewrite to Vite. Use App Router route groups instead of `routes.tsx`.

---

## Target layout

```text
frontend/src/
  app/                              # Next.js routes (thin)
    layout.tsx                      # html/body + fonts
    providers.tsx                   # QueryClient, Theme, AuthProvider
    globals.css
    (marketing)/
      page.tsx                      # public landing
    (auth)/
      layout.tsx                    # AuthLayout chrome
      login/page.tsx
      signup/page.tsx
    (app)/                          # logged-in shell (and workspace)
      layout.tsx                    # AppShell (sidebar / top bar)
      dashboard/page.tsx
      projects/page.tsx
      projects/[projectId]/page.tsx
      compiler/page.tsx             # Phase 1 playground (anonymous OK)
      compiler/[projectId]/page.tsx

  shared/
    api/
      client.ts                     # fetch wrapper, baseURL, auth header
      types.ts                      # ApiError helpers
      http.ts                       # get/post/patch/delete
    config/
      env.ts                        # NEXT_PUBLIC_API_BASE_URL
    lib/
      cn.ts                         # clsx + tailwind-merge
      result.ts                     # optional Result helpers
      queryKeys.ts                  # shared factories (optional)
    ui/                             # dumb primitives
      Button.tsx
      Input.tsx
      Spinner.tsx
      EmptyState.tsx
      ErrorState.tsx
      PageHeader.tsx
    hooks/
      useDebounce.ts
    types/
      common.ts

  features/
    auth/
      domain/types.ts
      data/authApi.ts               # register/login/logout/me (cookie session)
      application/AuthProvider.tsx
      application/useLogin.ts
      application/useLogout.ts
      application/useCurrentUser.ts
      ui/LoginForm.tsx
      ui/SignupForm.tsx
      index.ts

    projects/
      domain/types.ts
      data/projectApi.ts
      data/projectMapper.ts
      application/queryKeys.ts
      application/useProjectList.ts
      application/useProjectDetail.ts
      application/useCreateProject.ts
      application/useUpdateProject.ts
      application/useProjectFiles.ts  # multi-file state + debounced saves
      ui/ProjectCompiler.tsx
      ui/ProjectExplorer.tsx
      ui/ShareButton.tsx
      ui/ForkButton.tsx
      ui/SharedProjectView.tsx
      ui/ProjectList.tsx
      ui/ProjectCard.tsx
      ui/ProjectForm.tsx
      index.ts

    compiler/                       # CodeSpace differentiator
      domain/types.ts               # RunRequest, RunResult, EditorTab
      data/executionApi.ts
      data/languageApi.ts
      application/useLanguages.ts
      application/useRunCode.ts
      application/useEditorSession.ts
      ui/CompilerWorkspace.tsx
      ui/CodeEditor.tsx             # Monaco wrapper (one model per file path)
      ui/EditorTabs.tsx
      ui/StdinPanel.tsx
      ui/OutputPanel.tsx
      ui/LanguageSelect.tsx
      ui/RunButton.tsx
      index.ts

    github/
      domain/types.ts
      data/githubApi.ts
      application/useGitHubStatus.ts
      application/useGitHubRepos.ts
      ui/ConnectGitHubButton.tsx
      ui/ImportRepoPanel.tsx
      index.ts

    dashboard/
      domain/types.ts
      data/dashboardApi.ts
      application/useDashboard.ts
      ui/StatsCards.tsx
      ui/RecentActivity.tsx
      index.ts

  assets/
    icons/
    images/
```

---

## Route map (App Router)

| URL | Route file | Feature UI | Auth |
| --- | ---------- | ---------- | ---- |
| `/` | `(marketing)/page.tsx` | Landing + CTA to compiler | Public |
| `/login` | `(auth)/login/page.tsx` | `auth` LoginForm | Public |
| `/signup` | `(auth)/signup/page.tsx` | `auth` SignupForm | Public |
| `/compiler` | `(app)/compiler/page.tsx` | `compiler` workspace | **Public** (anonymous Run) |
| `/dashboard` | `(app)/dashboard/page.tsx` | `dashboard` | Protected |
| `/projects` | `(app)/projects/page.tsx` | `projects` list | Protected |
| `/projects/:id` | `(app)/projects/[projectId]/page.tsx` | detail / open in compiler | Protected |
| `/compiler/:id` | `(app)/compiler/[projectId]/page.tsx` | edit saved project | Owner / public |
| `/s/:id` | `s/[projectId]/page.tsx` (own minimal layout) | `projects` SharedProjectView | Public (public projects only) |

`ProtectedRoute` in Vite becomes a small client guard component used inside `(app)` layouts or page shells. Unauthenticated users hitting `/dashboard` or `/projects` redirect to `/login`. **`/compiler` must stay usable without login.**

---

## Folder ownership

| Path | Owns | Must not own |
| ---- | ---- | ------------ |
| `app/` | Routing, layouts, providers composition | Business rules, raw API URLs |
| `shared/api` | HTTP client, auth header, error parsing | Feature-specific endpoints |
| `shared/ui` | Reusable dumb components (Button, Input, Logo, NavTabs, ThemeToggle, PageContainer) | Feature logic / API calls |
| `shared/theme` | `ThemeProvider`, `useTheme`, pre-hydration theme script | Per-feature theme state |

**Styling:** Tailwind scans `src/**`. Colors come from CSS variable tokens in `app/globals.css` (`bg-surface`, `border-line`, `text-muted`, `bg-accent`, and so on), so both themes work without `dark:` variants. Do not hard-code palette colors such as `zinc-*`.
| `features/*/domain` | Types + rules | React, fetch |
| `features/*/data` | Endpoints + mappers + local storage helpers | JSX |
| `features/*/application` | Hooks, providers, orchestration | Layout chrome |
| `features/*/ui` | Pages/sections/components | Calling `fetch` / Axios directly |
| `features/*/index.ts` | Public exports for other features/app | Deep internal re-exports |

---

## Import rules

```text
features/projects/ui           → projects/application, projects/domain, shared/*
features/projects/application  → projects/data, projects/domain, shared/*
features/projects/data         → projects/domain, shared/api
features/projects/domain       → shared/lib or nothing

features/projects  ↛  features/auth/ui
features/projects  →  features/auth   only via auth/index.ts (e.g. useCurrentUser)
app/**             →  features/*/index.ts and shared/*
```

---

## Mental model (same as your Vite sketch)

```text
CompilerWorkspace
  → useLanguages() / useRunCode()     // application
    → languageApi / executionApi      // data
      → shared/api/client             // HTTP
    ← Language[] / RunResult          // domain
  → CodeEditor + OutputPanel          // ui + Monaco
```

```text
LoginForm
  → useLogin()
    → authApi.login()
    → backend sets httpOnly session cookie, returns user
    → AuthProvider.setSession(user)
  → router.push(next ?? '/projects')
```

---

## Stack fit for this repo

| Concern | Choice |
| ------- | ------ |
| Framework | **Next.js App Router** (already chosen) |
| Server state | TanStack Query (add in Phase 1/2) |
| Auth session | React Context (`AuthProvider`) + `localStorage` / cookie later |
| Validation | Zod at the data boundary (optional early) |
| UI primitives | Tailwind + small `shared/ui` (shadcn when needed) |
| Editor | Monaco inside `features/compiler/ui` |

---

## Minimal day-1 cut vs promote later

For Phase 1, prefer fewer files **inside** each feature if needed:

```text
features/compiler/
  types.ts
  api.ts
  hooks.ts
  ui/
    CompilerWorkspace.tsx
    CodeEditor.tsx
    OutputPanel.tsx
```

Promote into `domain/data/application/ui` when mutations, mapping, or tests grow. The scaffold in the repo uses the full folder names so growth does not require a rewrite.

---

## Naming

- Route pages: Next `page.tsx` only; feature screens live in `features/*/ui`
- Feature components: nouns (`ProjectCard.tsx`, `OutputPanel.tsx`)
- Hooks: `use*.ts`
- API modules: `*Api.ts`
- Mappers: `*Mapper.ts`
- One feature = one `index.ts` exporting only what outsiders need
