# Outreach AI — Comprehensive Technical & SEO Project Analysis

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor:** Principal SEO Engineer & Full-Stack Architect  
**Project:** Outreach AI ([https://outreach.aditya07.me](https://outreach.aditya07.me))  
**Repository Path:** `/Users/aditya/Desktop/Outreach-AI`

---

## Executive Summary

Outreach AI is an automated recruiter and job application outreach platform. It combines a Chrome Manifest V3 extension for email extraction, an Express/PostgreSQL backend for campaign queueing and AES-256 encrypted Gmail OAuth dispatch, and a React 19 Single Page Application (SPA) for campaign management, resume handling, and candidate profiles.

An exhaustive inspection of the codebase confirms that while the application possesses strong functional engineering (secure OAuth encryption, multi-method email scraping, resilient queue scheduling), **its public web surface is severely impaired from a technical SEO and GEO (Generative Engine Optimization) perspective**.

The primary blocker is architectural: the frontend is deployed as a pure Client-Side Rendered (CSR) Vite SPA on Vercel with a wildcard rewrite (`/(.*) -> /index.html`). As a result:
1. Search engine crawlers (Googlebot, Bingbot) and AI indexing bots (GPTBot, Claude-SearchBot, PerplexityBot) receive an empty `<div id="root"></div>` shell with **0 words** of extractable text content.
2. Every non-existent route returns HTTP 200 with the empty shell, generating site-wide **soft 404s**.
3. All public routes (`/`, `/support`, `/privacy`, `/terms`) share identical static meta tags, descriptions, and a root canonical URL (`https://outreach.aditya07.me/`).
4. High-value conversion pages (such as `/pricing`) exist in source code ([PricingPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/PricingPage.tsx)) but are **completely orphaned and unrouted** in [App.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/App.tsx).

---

## 1. Technical Architecture Overview

```
                                  ┌──────────────────────────────────────────────┐
                                  │           CHROME EXTENSION (MV3)             │
                                  │  - 10-method DOM/regex email extractor       │
                                  │  - Background service worker + failover      │
                                  └──────────────────────┬───────────────────────┘
                                                         │ JWT Auth API
                                                         ▼
┌───────────────────────────────┐               ┌────────────────────────────────┐
│       PUBLIC VISITORS         │               │     BACKEND API (Express/TS)   │
│   & AI / SEARCH CRAWLERS      │               │  - Clerk + Legacy JWT Auth     │
└──────────────┬────────────────┘               │  - AES-256 Encrypted OAuth     │
               │ HTTPS (Vercel CDN)             │  - SendingEngine Queue         │
               ▼                                │  - Grok/xAI Prompt Engine      │
┌───────────────────────────────┐               └──────────────┬─────────────────┘
│      FRONTEND (Vite / React)  │                              │ Prisma ORM
│  - React 19 + Tailwind v4     │                              ▼
│  - Clerk Auth Provider        │               ┌────────────────────────────────┐
│  - Client-Side Routing (CSR)  │──────────────►│    POSTGRESQL DATABASE         │
│  - Static index.html Shell    │  /api Proxy   │  - Users, Settings, Resumes    │
└───────────────────────────────┘               │  - Campaigns, Contacts, History│
                                                └────────────────────────────────┘
```

---

## 2. In-Depth Inspection of the 14 Required Areas

### 2.1 Complete Frontend Inspection
- **Framework & Core:** React 19.2.7, React DOM 19.2.7, TypeScript 6.0.2, Vite 8.1.1.
- **Styling & UI:** Tailwind CSS v4.3.2, `@gsap/react` 2.1.2, Lucide React, Phosphor Icons. Custom glassmorphic design system (`AmbientBackground`, `Glass`, `ArcGauge`, `PipelineFunnel`).
- **State & Data Fetching:** TanStack React Query v5.101.2, React Hook Form v7.81.0 with Zod v4.4.3 resolvers.
- **Global Fetch Interceptor:** Defined in [frontend/src/App.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/App.tsx#L47-L134). Intercepts `/api` calls, injects Clerk bearer tokens with retry logic, and reroutes traffic to `VITE_API_URL` (`https://api.outreachai.aditya07.me`).
- **Build Output:** Standard Vite build (`tsc -b && vite build`) emitting static assets to `frontend/dist/`.

### 2.2 Complete Backend Inspection
- **Runtime & Language:** Node.js, Express 4.19.2, TypeScript 5.4.4 executed via `tsx`.
- **Database & ORM:** PostgreSQL managed via Prisma ORM 5.12.1 ([prisma/schema.prisma](file:///Users/aditya/Desktop/Outreach-AI/backend/prisma/schema.prisma)).
- **Queue & Background Services:**
  - `SendingEngine` ([backend/src/services/sending.engine.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/services/sending.engine.ts)): Autonomous scheduler handling email rate limiting (configurable `delayMin` 300s to `delayMax` 900s), email warmup ramp-up curves, and daily quotas (default 50/day).
  - `KeepAliveService` ([backend/src/services/keepalive.service.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/services/keepalive.service.ts)): Self-ping mechanism preventing free-tier VPS sleeping.
- **Third-Party Integrations:**
  - `googleapis` (v134.0.0) for Gmail API sending.
  - `openai` (v4.33.0) configured with xAI/Grok API base URL (`https://api.xai.com/v1`) in [backend/src/services/ai.service.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/services/ai.service.ts).
  - Razorpay SDK (v2.9.6) for billing webhooks and subscription orders.
  - CSV upload parsing via `csv-parser` and `multer`.

### 2.3 Routing and Page Structure
- **Routing Engine:** `react-router-dom` v7.18.1.
- **Route Layout Structure:**
  - **Public Routes:**
    - `/` -> [LandingPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/LandingPage.tsx) (when unauthenticated)
    - `/privacy` -> [PrivacyPolicy.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/PrivacyPolicy.tsx)
    - `/terms` -> [TermsAndConditions.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/TermsAndConditions.tsx)
    - `/support` -> [SupportPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/SupportPage.tsx) (`isPublic={true}`)
    - `/unsubscribe` -> [UnsubscribePage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/UnsubscribePage.tsx)
    - `/extension-login` -> [ExtensionLogin.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/ExtensionLogin.tsx)
    - `/admin-portal` -> [AdminPortal.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/AdminPortal.tsx)
  - **Authenticated Routes (Wrapped in Workspace AppShell):**
    - `/` -> [Dashboard.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Dashboard.tsx)
    - `/campaigns` -> [Campaigns.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Campaigns.tsx) (guarded by `CampaignsRouteGuard`)
    - `/compose` -> Redirects to `/campaigns`
    - `/outbox` -> [Outbox.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Outbox.tsx)
    - `/resumes` -> [Resumes.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Resumes.tsx)
    - `/history` -> [History.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/History.tsx)
    - `/logs` -> [Logs.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Logs.tsx)
    - `/settings` -> [Settings.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Settings.tsx)
    - `/subscription` -> [Subscription.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/Subscription.tsx)
  - **Orphaned Route:**
    - [PricingPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/PricingPage.tsx) is present in `src/pages/` but **never imported or registered** in `App.tsx`.

### 2.4 Rendering Strategy
- **Mechanism:** Pure Client-Side Rendering (CSR).
- **Behavior:** The initial HTML response across all routes is identical:
  ```html
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
  ```
- **SEO Impact:** Googlebot must execute a two-pass render queue (WRS - Web Rendering Service) to discover content. AI search crawlers (GPTBot, PerplexityBot, ClaudeBot) **do not run JavaScript**; to them, the site contains 0 words of body text.
- **404 Behavior:** [vercel.json](file:///Users/aditya/Desktop/Outreach-AI/frontend/vercel.json) rewrites `/(.*)` to `/index.html`, returning HTTP 200 for every URL, causing soft 404s site-wide.

### 2.5 Existing Metadata
- **Static Root Meta ([frontend/index.html](file:///Users/aditya/Desktop/Outreach-AI/frontend/index.html)):**
  - Title: `Outreach AI – AI Job Application Email Automation`
  - Meta Description: `Outreach AI helps job seekers automate personalized Gmail job application emails using secure Google OAuth, AI-generated drafts, recruiter management, and campaign tracking.`
  - Meta Keywords: `automate job applications, send emails to recruiters, bulk job outreach, personalized job emails, reach out to recruiters, job application assistant`
  - Open Graph & Twitter Cards configured pointing to `/logo.png`.
- **Runtime Client-Side Mutations:**
  - `PageWrapper` component in `App.tsx` updates `document.title` and `document.querySelector('meta[name="description"]')` in a `useEffect` hook.
  - This is completely invisible to raw HTTP requests and standard scrapers.
  - `/privacy`, `/terms`, and `/support` serve the landing page's title and description in their initial HTTP payloads.

### 2.6 robots.txt and sitemap.xml Inspection
- **robots.txt ([frontend/public/robots.txt](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/robots.txt)):**
  ```txt
  User-agent: *
  Allow: /
  Allow: /privacy
  Allow: /terms
  Allow: /support
  Disallow: /admin-portal
  Disallow: /dashboard
  Disallow: /compose
  Disallow: /campaigns
  Disallow: /outbox
  Disallow: /resumes
  Disallow: /history
  Disallow: /logs
  Disallow: /settings
  Disallow: /subscription
  Sitemap: https://outreach.aditya07.me/sitemap.xml
  ```
  - Missing disallow directives for `/extension-login` and `/unsubscribe`.
  - Zero explicit policies for AI crawlers (`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`).
- **sitemap.xml ([frontend/public/sitemap.xml](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/sitemap.xml)):**
  - Lists 4 URLs: `/`, `/support`, `/privacy`, `/terms`.
  - Contains outdated `<lastmod>2026-07-14</lastmod>`.
  - Emits `<priority>` and `<changefreq>` which Google Search has deprecated and completely ignores (`docs/06`).

### 2.7 Canonical URLs
- **Current Setup:** Hardcoded in `index.html`:
  ```html
  <link rel="canonical" href="https://outreach.aditya07.me/" />
  ```
- **Severe Defect:** Because `index.html` is served for `/support`, `/privacy`, and `/terms`, all secondary pages declare the homepage as their canonical version. This instructs search engines to de-index `/support`, `/privacy`, and `/terms` as duplicates.

### 2.8 Existing Structured Data (JSON-LD)
- **Current Setup ([frontend/index.html](file:///Users/aditya/Desktop/Outreach-AI/frontend/index.html#L35-L53)):**
  ```json
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Outreach AI",
    "operatingSystem": "All",
    "applicationCategory": "BusinessApplication",
    "description": "Outreach AI helps job seekers...",
    "offers": {
      "@type": "Offer",
      "price": "9.00",
      "priceCurrency": "USD"
    },
    "creator": {
      "@type": "Organization",
      "name": "Outreach AI Team",
      "url": "https://outreach.aditya07.me"
    }
  }
  ```
- **Defects:**
  - Injected on all pages instead of scoped to `/`.
  - Missing `aggregateRating` or internal `review` array (Google SoftwareApplication rich results require reviews or ratings to be eligible for stars).
  - `Organization` lacks `sameAs` array (essential for Knowledge Graph and GEO entity resolution).
  - Missing `BreadcrumbList`, `WebSite`, and `FAQPage` schemas.

### 2.9 Image and Font Optimization
- **Web Fonts:**
  - Loaded via render-blocking Google CDN stylesheet in `index.html`:
    `https://fonts.googleapis.com/css2?family=Bricolage+Grotesque...&family=Instrument+Sans...&family=JetBrains+Mono...`
  - High latency penalty from third-party connection setups (DNS + TLS handshakes).
- **Images:**
  - High-res PNG logo (`logo.png`, 128KB+) used as favicon, apple-touch-icon, and Open Graph image without modern WebP/AVIF alternates.
  - Missing explicit `width`, `height`, and `fetchpriority="high"` on LCP images, creating Cumulative Layout Shift (CLS).

### 2.10 Authentication and Private Routes
- **Dual Authentication System:**
  1. **Clerk Auth:** `@clerk/clerk-react` wrapped around `<App />` in [main.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/main.tsx). Handles user sign-in/up sessions with dynamic test/live key switching.
  2. **JWT System:** Managed in [backend/src/routes/auth.routes.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/routes/auth.routes.ts) using `jsonwebtoken`. Used by the Chrome Extension and Admin portal.
- **Route Protection:**
  - Frontend: Conditional UI rendering in `App.tsx` prevents rendering workspace components unless `isAuthenticated` is true.
  - Backend: `requireAuth` middleware verifies either Clerk session JWT or legacy JWT on all `/api/campaigns`, `/api/contacts`, `/api/resumes`, `/api/settings`, `/api/logs`, `/api/history`, and `/api/admin` routes.

### 2.11 Chrome Extension Architecture
- **Specification:** Manifest V3 extension located in `extension/` ([manifest.json](file:///Users/aditya/Desktop/Outreach-AI/extension/public/manifest.json)).
- **Permissions:** `activeTab`, `storage`, `scripting`, `tabs`.
- **Host Permissions:** `https://api.outreachai.aditya07.me/*`, `https://api.outreach.aditya07.me/*`, `https://outreach.aditya07.me/*`, `http://localhost:5000/*`.
- **Extraction Engine ([extension/src/content/extractor.ts](file:///Users/aditya/Desktop/Outreach-AI/extension/src/content/extractor.ts)):**
  - Employs 10 detection algorithms: Regex scan, `mailto:` links, visible text nodes, `MutationObserver` DOM listeners, contact/about/careers page heuristics, header/footer scans, and JSON-LD schema parsing.
  - Sophisticated noise rejection filtering out `sentry.*`, `test@`, `example@`, `noreply@`, and dummy file extensions (`.png`, `.js`).
  - Categorizes emails by prefix into 14 roles (`Recruitment`, `Founder`, `Engineering`, `Legal`, etc.).
- **Service Worker ([extension/src/background/service-worker.ts](file:///Users/aditya/Desktop/Outreach-AI/extension/src/background/service-worker.ts)):**
  - Maintains JWT tokens in `chrome.storage.local`.
  - Dispatches extracted emails directly to backend campaigns with multi-endpoint failover and 3.5s timeout aborts.

### 2.12 Existing Analytics
- **Audit Result:** **Zero analytics scripts exist.**
- No Google Analytics 4 (GA4), Google Tag Manager (GTM), Plausible, PostHog, or Umami tags are present.
- The repository only contains UI strings mentioning "analytics" in subscription feature tiers.

### 2.13 Existing Google OAuth Configuration
- **OAuth Handler:** [backend/src/services/gmail.service.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/services/gmail.service.ts).
- **Client Credentials:** Loaded from `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`.
- **OAuth Scopes Requested:**
  - `https://www.googleapis.com/auth/gmail.send` (Strictly restricted sending privilege)
  - `https://www.googleapis.com/auth/userinfo.email`
- **Security & Storage:**
  - All access tokens and refresh tokens are encrypted at rest using **AES-256-CBC** with a unique Initialization Vector (`iv`) in [backend/src/utils/encryption.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/utils/encryption.ts).
  - Stored in the `GmailCredentials` table in PostgreSQL.

### 2.14 Publicly Accessible Pages
1. `/` (Landing Page)
2. `/privacy` (Privacy Policy)
3. `/terms` (Terms and Conditions)
4. `/support` (Public Help Center & FAQ)
5. `/unsubscribe` (Candidate/Recipient Opt-out)
6. `/extension-login` (Extension OAuth redirect bridge)
7. `/admin-portal` (Admin Passcode login)
8. *(Should be public)* `/pricing` (Currently unrouted)

---

## 3. Security & Indexing Risks Identified

| Component | Security / Indexing Risk | Severity | Recommendation |
|---|---|---|---|
| **Static Uploads Route** | `app.use('/uploads', express.static(...))` in `backend/src/index.ts` exposes static files. | **CRITICAL (Security)** | Eliminate static exposure of `/uploads`. All resumes must be accessed via authenticated API endpoints (`/api/resumes/:id/file`). |
| **Private Routes in Sitemaps** | If private routes ever leak into `sitemap.xml`, crawlers will waste budget and attempt indexation. | **HIGH (SEO)** | Maintain strict separation; only `public-index` pages in sitemaps. |
| **Soft 404 Wildcard** | `/(.*) -> /index.html` in `vercel.json` serves 200 for missing pages. | **P1 (SEO Blocker)** | Configure real 404 responses at CDN/server edge. |
| **Cross-Page Canonical Collision** | `/privacy`, `/terms`, `/support` canonicalize to `/`. | **P1 (SEO Blocker)** | Each indexable page must have its own self-referential canonical URL. |
| **Exclusion of Public-Noindex Pages** | `/unsubscribe` and `/extension-login` lack `<meta name="robots" content="noindex, follow" />`. | **HIGH (SEO)** | Explicitly emit `noindex` on transactional/auth pages. |
