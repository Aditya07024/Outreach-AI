# Outreach AI — Comprehensive Routes Inventory

**Framework:** React 19 + Vite 8 (Client-Side Rendered SPA) on Vercel  
**Backend:** Node.js Express + Prisma ORM on VPS  
**Multilingual:** Monolingual (English `en-US`)  
**Base Domain:** `https://outreach.aditya07.me`  
**API Domain:** `https://api.outreachai.aditya07.me`

---

## Route Classification Legend
- `public-index`: Must be crawlable, server-rendered/pre-rendered, self-canonicalized, and listed in `sitemap.xml`.
- `public-noindex`: Must be accessible to users via links, but blocked from search indexes using `<meta name="robots" content="noindex, follow" />` or `X-Robots-Tag: noindex`. Must **not** appear in `sitemap.xml`.
- `private`: User or admin-only workspace. Blocked via authentication gates and disallowed in `robots.txt`. Must **not** appear in `sitemap.xml`.

---

## 1. Marketing & Conversion Routes

| Route | Current Bucket | Correct Bucket | Current Rendering | Required Rendering | Status & Observations |
|---|---|---|---|---|---|
| `/` | `public-index` | `public-index` | CSR (empty `<div id="root">`) | Pre-rendered (SSG/SSR) | Primary landing page. Needs unique H1, schema, and server-rendered HTML. |
| `/pricing` | *Unrouted* | `public-index` | None (Unrouted file) | Pre-rendered (SSG/SSR) | **Critical SaaS Route.** Component exists in [PricingPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/PricingPage.tsx) but was never wired up in `App.tsx`. Must be routed and indexed. |
| `/support` | `public-index` | `public-index` | CSR | Pre-rendered (SSG/SSR) | Help center and FAQ. Canonical currently wrongly points to `/`. Needs self-canonical and `FAQPage` JSON-LD. |

---

## 2. Recommended Feature Landing Pages (High-Intent SaaS SEO)

Per `.seo-prompt-master/verticals/02-saas-b2b-software.md`, high-intent SaaS discovery relies on dedicated feature pages rather than a single generic homepage:

| Recommended Route | Intended Bucket | Target Keyword Category | Recommended Content Strategy |
|---|---|---|---|
| `/features/chrome-extension-email-extractor` | `public-index` | "recruiter email extractor chrome extension", "linkedin email scraper" | Dedicated page showcasing Manifest V3 extension, 10-method extraction engine, Chrome Web Store badge, security guarantees. |
| `/features/ai-recruiter-email-writer` | `public-index` | "ai job application email generator", "cold email recruiter ai" | Explains candidate profile matching, resume integration, Grok/OpenAI generation parameters, personalization preview. |
| `/features/gmail-oauth-outreach` | `public-index` | "automate job emails gmail oauth", "safe gmail job outreach" | Highlights Google OAuth restricted sending scope, AES-256 token encryption, daily sending ramp-up, anti-spam spacing. |

---

## 3. Legal & Compliance Routes

| Route | Current Bucket | Correct Bucket | Current Rendering | Required Rendering | Status & Observations |
|---|---|---|---|---|---|
| `/privacy` | `public-index` | `public-index` | CSR | Pre-rendered (SSG/SSR) | Privacy Policy with Google API disclosures. Currently has broken canonical pointing to `/`. |
| `/terms` | `public-index` | `public-index` | CSR | Pre-rendered (SSG/SSR) | Terms and Conditions. Currently has broken canonical pointing to `/`. |

---

## 4. Utility, Auth & Transactional Routes

| Route | Current Bucket | Correct Bucket | Current Rendering | Required Directives | Status & Observations |
|---|---|---|---|---|---|
| `/unsubscribe` | `public-index` | `public-noindex` | CSR | `noindex, nofollow` | Opt-out portal for email recipients. Must never be indexed in SERPs. |
| `/extension-login` | `public-index` | `public-noindex` | CSR | `noindex, nofollow` | Chrome extension auth handshake bridge. Must be excluded from index. |
| `/admin-portal` | `public-noindex` | `public-noindex` | CSR | `noindex, nofollow` + `Disallow: /admin-portal` | Admin passcode login screen. Disallowed in `robots.txt`. |

---

## 5. Private Authenticated Workspace Routes (Clerk / JWT Protected)

All routes below require active authentication and must remain blocked from search crawlers via `robots.txt` and excluded from `sitemap.xml`:

| Route | Classification | Component | Auth Barrier | robots.txt Status |
|---|---|---|---|---|
| `/dashboard` | `private` | [Dashboard.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Dashboard.tsx) | Clerk / JWT Session | `Disallow: /dashboard` |
| `/campaigns` | `private` | [Campaigns.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Campaigns.tsx) | Clerk + Resume Check | `Disallow: /campaigns` |
| `/compose` | `private` | Redirect to `/campaigns` | Clerk / JWT Session | `Disallow: /compose` |
| `/outbox` | `private` | [Outbox.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Outbox.tsx) | Clerk / JWT Session | `Disallow: /outbox` |
| `/resumes` | `private` | [Resumes.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Resumes.tsx) | Clerk / JWT Session | `Disallow: /resumes` |
| `/history` | `private` | [History.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/History.tsx) | Clerk / JWT Session | `Disallow: /history` |
| `/logs` | `private` | [Logs.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Logs.tsx) | Clerk / JWT Session | `Disallow: /logs` |
| `/settings` | `private` | [Settings.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Settings.tsx) | Clerk / JWT Session | `Disallow: /settings` |
| `/subscription` | `private` | [Subscription.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Subscription.tsx) | Clerk / JWT Session | `Disallow: /subscription` |

---

## 6. Backend API Endpoints Audit

| Endpoint | Access Level | Purpose | Security Review |
|---|---|---|---|
| `/health` / `/api/health` | Public | System uptime & database connection check | Clean (no data exposure) |
| `/api/waitlist` | Public | Lead capture for beta features | Clean (rate limiting recommended) |
| `/api/unsubscribe` | Public | Recipient opt-out submission | Clean |
| `/api/auth/google/url` | Public | Initiates Google OAuth flow | Clean |
| `/api/auth/google/callback` | Public | Handles Google OAuth redirect | Tokens encrypted via AES-256 before storage |
| `/api/campaigns/*` | Protected | Manages user outreach campaigns | Guarded by `requireAuth` |
| `/api/contacts/*` | Protected | Recruiter contact database | Guarded by `requireAuth` |
| `/api/resumes/*` | Protected | Candidate resume PDF management | Guarded by `requireAuth` |
| `/api/settings/*` | Protected | User profiles and sending limits | Guarded by `requireAuth` |
| `/api/logs/*` | Protected | System activity logs | Guarded by `requireAuth` |
| `/api/admin/*` | Protected | Admin management functions | Guarded by `requireAuth` (Admin role check) |
| `/api/extension/*` | Protected | Extension sync & import | Guarded by `requireAuth` |
| `/uploads/*` | **PUBLIC STATIC LEAK** | Serves disk uploads | **VULNERABILITY:** Must be disabled in `backend/src/index.ts`. Resumes must only flow through `/api/resumes/:id/file`. |

---

## 7. Mismatches & Structural Gaps to Fix

- [ ] **Gap 1: Missing `/pricing` Route.** Wire `PricingPage` into `App.tsx` and add to `sitemap.xml`.
- [ ] **Gap 2: False 200 on 404 Routes.** Replace wildcard SPA rewrite with real 404 handler for unmatched routes.
- [ ] **Gap 3: Missing `noindex` on Utility Pages.** Add `<meta name="robots" content="noindex, follow" />` to `/unsubscribe` and `/extension-login`.
- [ ] **Gap 4: Broken Canonical Tags.** Fix canonical tag on `/privacy`, `/terms`, `/support`, and `/pricing` to point to each page's own URL.
- [ ] **Gap 5: Disallow Unsubscribe & Extension Auth in `robots.txt`.** Add `Disallow: /extension-login` and `Disallow: /unsubscribe`.
