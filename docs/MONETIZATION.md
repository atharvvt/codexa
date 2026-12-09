# CodeSpace — Monetization Plan

Last updated: 2026-12-09

## Strategy

Free core for everyone: write → run → see output with no artificial usage gates. Monetize with **banner ads outside the editor**. Do not put ads inside Monaco, Run/Save controls, or the output panel. **Pro plans are deferred** until there is clear paid value that does not rely on crippling the free editor.

---

## Phase 4 scope (current)

| In scope now | Out of scope (for now) |
| ------------ | ---------------------- |
| SEO language pages (traffic) | Daily / execution **usage limits** as a product feature |
| Banner ads outside the editor | Pro billing, `subscriptions`, `usage_events` |
| AdSense (or equivalent) after a public site exists | Interstitials or ads over Run / output |

### Ad placements

| Location | Ad type | Allowed? |
| -------- | ------- | -------- |
| Homepage | Banner | Yes |
| SEO language pages | Banner / in-content | Yes |
| Dashboard | Display | Yes |
| Compiler page chrome (outside editor) | Display | Yes, carefully |
| Footer | Responsive | Yes |
| Inside Monaco editor | — | **No** |
| Over Run / Save / output | — | **No** |

Follow Google publisher policies for UGC (shared snippets / public projects) when ads go live.

---

## SEO language pages

### What they are

Public marketing pages **per language** so search engines and users can find CodeSpace for queries like “online Python compiler” or “run C++ in browser.”

Examples of routes:

- `/python`, `/javascript`, `/java`, `/c`, `/cpp`, `/go`

Each page should include:

1. Unique title, meta description, and H1 aimed at that language
2. Short value copy + primary CTA into the playground (e.g. `/compiler?lang=python`)
3. Optional FAQ / sample snippet (enough substance to avoid thin doorway pages)
4. Space for a **banner** later (allowed — not inside the editor)

### What they are not

- A second code editor
- Usage limits or paywalls
- Something that requires AdSense money before you can **build** them

### Why they matter

Ads need page views. Language landings are the usual discovery path for online compilers: search → landing → open `/compiler`. SEO inventory (language pages + later tutorials) is what makes ad RPM math meaningful.

### Steps

#### 1. Build now (no money required) — **done (2026-12-09)**

1. [x] Routes per MVP slug: `/python`, `/javascript`, `/java`, `/c`, `/cpp`, `/go`.
2. [x] Unique title / meta / H1 / body + FAQ per page.
3. [x] CTA deep-link `/compiler?lang={slug}` on the playground.
4. [x] Homepage language grid + marketing footer links.
5. [x] `app/sitemap.ts` + `app/robots.ts`.
6. [x] Server-rendered landing content (indexable HTML).
7. [x] `AdBanner` placeholders on homepage, language pages, app chrome, dashboard (never inside Monaco / Run / output).

#### 2. After deploy (mostly free)

1. Host on a real public domain.
2. Verify the property in Google Search Console.
3. Submit the sitemap.
4. Wait for crawl/index (often weeks; not instant).

#### 3. Ads later (after a live site)

1. Apply to AdSense (or equivalent) — free to apply; approval can take time.
2. Place banners only on allowed surfaces (language pages, homepage, dashboard, careful compiler chrome).
3. Never inject ads into the editor, Run/Save, or output panel.
4. Review UGC / shared-project policies before turning ads on next to public snippets.

---

## Pro (deferred)

Illustrative ideas only — **not** Phase 4 work:

- Ad-free experience
- Version history, AI assist, priority queue, education / embed API, etc.

Revisit when free UX is solid and paid value is obvious without usage-limit monetization.

---

## Traffic math (illustrative only)

Assumptions, not a forecast:

- 50,000 monthly visitors
- 4 pages / visitor → 200,000 page views
- RPM ₹100 → revenue = `200000 * 100 / 1000` = ₹20,000 / month ads

Actual RPM varies by geography and placement quality. SEO language pages are required for consistent organic traffic.

---

## Design rules

1. Never block the happy path (write → run → see output).
2. Do not monetize by adding execution / daily usage limits to the free editor.
3. Prefer content/SEO inventory over interstitial ads.
4. Ads stay outside the editor; Pro stays deferred until it adds real value without breaking free.
