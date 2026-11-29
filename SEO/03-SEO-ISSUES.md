# Outreach AI — Comprehensive Technical SEO & GEO Issues Register

**Reference Standards:** Google Search Central, web.dev, Schema.org, RFC 9309, W3C  
**Knowledge Base:** `.seo-prompt-master/docs/01`–`docs/18`  
**Host Target:** `https://outreach.aditya07.me`

---

## 1. P1 — Critical Crawl & Indexing Blockers

### Issue 1.1: Wildcard SPA Rewrite Emits Soft 404s for Non-Existent Routes
- **Severity:** P1 (Indexing Blocker)
- **Knowledge Base Citation:** `docs/13 §soft 404`, `docs/12`
- **Affected Endpoints:** Any invalid or non-existent path (e.g. `/seo-audit-nonexistent-mx0cjein`, `/support/random-path`, `/blog/missing`)
- **Observed Behavior:** The server returns HTTP status 200 with the full HTML payload of `index.html`.
- **Root Cause:** In [frontend/vercel.json](file:///Users/aditya/Desktop/Outreach-AI/frontend/vercel.json#L8-L10), the configuration redirects all requests (`/(.*)`) to `/index.html`:
  ```json
  {
    "source": "/(.*)",
    "destination": "/index.html"
  }
  ```
- **Search Engine Impact:** Googlebot detects that pages returning 200 do not contain unique, valid content. Google drops soft 404 URLs from the index and progressively depreciates the crawl budget and organic trust of the entire domain.
- **Required Remediation:** 
  1. For statically pre-rendered routes, generate dedicated HTML files at build time (`/index.html`, `/privacy/index.html`, `/terms/index.html`, `/support/index.html`, `/pricing/index.html`).
  2. Configure a dedicated `404.html` page in Vercel/CDN that returns an authentic HTTP 404 Not Found status code for non-existent paths.

---

### Issue 1.2: Incorrect Canonicalization Collapsing All Secondary Pages into Homepage
- **Severity:** P1 (Indexing Blocker)
- **Knowledge Base Citation:** `docs/01 §canonical`, `docs/13 §canonicalization`
- **Affected Routes:** `/privacy`, `/terms`, `/support`, and any future public route
- **Observed Behavior:** All pages declare:
  ```html
  <link rel="canonical" href="https://outreach.aditya07.me/" />
  ```
- **Root Cause:** The canonical tag is hardcoded in [frontend/index.html](file:///Users/aditya/Desktop/Outreach-AI/frontend/index.html#L15). Because Vite serves `index.html` for all paths, the static canonical is never adjusted per route.
- **Search Engine Impact:** A canonical tag is a direct hint to search engines regarding which URL represents the authoritative version. Pointing canonicals for `/privacy`, `/terms`, and `/support` to `/` tells Google that these subpages are duplicate mirrors of the homepage. Consequently, Google ignores them or drops them from the SERP.
- **Required Remediation:** Implement dynamic or build-time pre-rendered self-referential canonical tags for every public page:
  - `/` -> `https://outreach.aditya07.me/`
  - `/privacy` -> `https://outreach.aditya07.me/privacy`
  - `/terms` -> `https://outreach.aditya07.me/terms`
  - `/support` -> `https://outreach.aditya07.me/support`
  - `/pricing` -> `https://outreach.aditya07.me/pricing`

---

## 2. P2 — Misrepresentation & Search Engine Degradation

### Issue 2.1: Zero Body Text in Initial HTML Payload (CSR Extraction Failure)
- **Severity:** P2 (Misrepresentation / GEO Blocker)
- **Knowledge Base Citation:** `docs/05 §rendering`, `docs/10 §extractable rendering`
- **Affected Routes:** All public routes (`/`, `/support`, `/privacy`, `/terms`)
- **Observed Behavior:** The initial HTML response contains exactly 0 words of body text inside `<div id="root"></div>`.
- **Root Cause:** Pure Client-Side Rendering with Vite. All application DOM nodes are constructed dynamically at runtime in the client's browser.
- **Impact on Search & AI Engines:**
  - AI Crawlers (GPTBot, Claude-SearchBot, PerplexityBot) **never execute JavaScript**. They read the initial HTML and conclude the site has no content.
  - Googlebot requires a two-pass rendering cycle (Web Rendering Service), delaying indexing by days or weeks, and frequently truncating JavaScript evaluation if compute budgets are exceeded.
- **Required Remediation:** Implement Static Site Generation (SSG) or Static Pre-rendering for marketing and legal pages so the raw HTML contains the full semantic markup, headings, text paragraphs, and links.

---

### Issue 2.2: Missing Crawlable Internal `<a href>` Links
- **Severity:** P2 (Crawl Path Blocker)
- **Knowledge Base Citation:** `docs/04 §internal links`, `docs/12 §link discovery`
- **Affected Files:** [frontend/src/pages/PrivacyPolicy.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/PrivacyPolicy.tsx), [frontend/src/pages/TermsAndConditions.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/TermsAndConditions.tsx), [frontend/src/pages/SupportPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/SupportPage.tsx)
- **Observed Behavior:** Navigation links are rendered as `<button>` elements with inline `onClick` handlers:
  ```tsx
  <button onClick={() => window.location.href = '/'}>Back to home</button>
  ```
- **Impact:** Googlebot and other web crawlers do not execute arbitrary click events to discover URLs. Without `<a href="...">`, crawlers cannot build an internal link graph or pass PageRank between pages.
- **Required Remediation:** Replace all navigational `<button onClick>` instances with standard `<a href="...">` or React Router `<Link to="...">` components that render semantic `<a href>` elements in the DOM.

---

### Issue 2.3: Identical Titles and Meta Descriptions Across All Pages
- **Severity:** P2 (SERP Misrepresentation)
- **Knowledge Base Citation:** `docs/01 §title`, `docs/01 §meta description`
- **Affected Routes:** `/`, `/support`, `/privacy`, `/terms`
- **Observed Behavior:**
  - Every page returns title: `"Outreach AI – AI Job Application Email Automation"`
  - Every page returns description: `"Outreach AI helps job seekers automate personalized Gmail job application emails..."`
- **Root Cause:** Static `<title>` and `<meta name="description">` in `index.html`. Client-side updates via `document.title` in `App.tsx` execute after JavaScript execution, which raw HTML scrapers miss.
- **Impact:** Duplicate titles trigger Google search snippet rewrites and cause pages to cannibalize each other's search rankings.
- **Required Remediation:** Pre-render or inject distinct, keyword-targeted, and character-optimized titles and descriptions for each public route:
  - Homepage: `Outreach AI – AI Cold Email Automation for Job Seekers` (55 chars)
  - Support: `Help Center & FAQ | Outreach AI` (32 chars)
  - Privacy: `Privacy Policy & Google API Disclosure | Outreach AI` (52 chars)
  - Terms: `Terms of Service & Usage Agreement | Outreach AI` (48 chars)
  - Pricing: `Pricing Plans & Subscriptions | Outreach AI` (43 chars)

---

### Issue 2.4: Orphaned High-Intent Pricing Page
- **Severity:** P2 (High-Value Lost Traffic)
- **Knowledge Base Citation:** `docs/01`, `.seo-prompt-master/verticals/02-saas-b2b-software.md`
- **Affected File:** [frontend/src/pages/PricingPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/PricingPage.tsx)
- **Observed Behavior:** The component exists in source code, but is never routed in [App.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/App.tsx) and does not exist in `sitemap.xml` or navigation menus.
- **Impact:** In SaaS B2B/B2C, "[product] pricing" is one of the highest-converting commercial-intent search terms.
- **Required Remediation:** Route `/pricing` in `App.tsx`, link it in the header and footer, and pre-render its static content for indexing.

---

## 3. P3 — Hygiene, Schema.org Polish & Performance

### Issue 3.1: robots.txt Lacks Deliberate AI Crawler Directives
- **Severity:** P3 (GEO Architecture)
- **Knowledge Base Citation:** `docs/10 §ai crawlers in robots.txt`
- **Affected File:** [frontend/public/robots.txt](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/robots.txt)
- **Observed Behavior:** Standard `User-agent: *` wildcard without distinction between AI training crawlers (`GPTBot`, `ClaudeBot`, `CCBot`) and AI search/citation bots (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`).
- **Required Remediation:** Structure `robots.txt` with clear user-agent blocks reflecting product policy: allow AI search crawlers to cite Outreach AI, while making an explicit decision on model training bots. Add `Content-Signal: search=yes, ai-input=yes, ai-train=no`.

---

### Issue 3.2: Obsolete `<priority>` and `<changefreq>` Tags in sitemap.xml
- **Severity:** P3 (XML Sitemap Hygiene)
- **Knowledge Base Citation:** `docs/06 §sitemaps`
- **Affected File:** [frontend/public/sitemap.xml](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/sitemap.xml)
- **Observed Behavior:** Sitemaps include `<priority>1.0</priority>` and `<changefreq>daily</changefreq>`.
- **Knowledge Base Reality:** Google has explicitly stated for over a decade that it completely ignores `<priority>` and `<changefreq>`. They only serve to inflate file size. Furthermore, the `<lastmod>` date is hardcoded to `2026-07-14`.
- **Required Remediation:** Remove `<priority>` and `<changefreq>`. Ensure `<lastmod>` reflects actual file or deployment timestamps in W3C ISO 8601 format (`YYYY-MM-DD`).

---

### Issue 3.3: Missing Headings (`<h1>`) and Landmark Semantics in Raw HTML
- **Severity:** P3 (Semantic Structure)
- **Knowledge Base Citation:** `docs/04 §page structure`
- **Observed Behavior:** The initial HTML response contains 0 `<h1>` tags and zero `<main>`, `<article>`, `<header>`, or `<footer>` landmarks.
- **Required Remediation:** Ensure the pre-rendered HTML contains exactly one logical `<h1>` per page reflecting the primary page topic, wrapped in semantic HTML5 structure.

---

### Issue 3.4: Incomplete Structured Data (JSON-LD)
- **Severity:** P3 (Schema.org Compliance)
- **Knowledge Base Citation:** `docs/08 §structured data`, `docs/10 §entity authority`
- **Observed Behavior:**
  - `SoftwareApplication` markup is present on all pages but lacks `aggregateRating` or `review` entities required by Google for rich snippet display.
  - `Organization` lacks the `sameAs` array pointing to social profiles, GitHub, and founder references.
  - Missing `BreadcrumbList`, `WebSite`, and `FAQPage` schemas.
- **Required Remediation:**
  1. Add `BreadcrumbList` on subpages (`/support`, `/pricing`, `/privacy`, `/terms`).
  2. Add `FAQPage` schema on `/support` and the homepage FAQ section.
  3. Enrich `Organization` schema with `sameAs` links to LinkedIn, GitHub, and Twitter.
  4. Scope `SoftwareApplication` strictly to the homepage and pricing page.

---

### Issue 3.5: Render-Blocking External Google Fonts & Asset Sizing
- **Severity:** P3 (Core Web Vitals - LCP & CLS)
- **Knowledge Base Citation:** `docs/05 §core web vitals`, `docs/07 §images`
- **Observed Behavior:**
  - Render-blocking Google Fonts stylesheet link in `index.html`.
  - PNG logo files loaded without explicit `width` and `height` attributes.
- **Required Remediation:**
  - Self-host web fonts or add `font-display: swap` with preloaded critical fonts.
  - Set explicit `width` and `height` dimensions on all image tags.
  - Provide modern WebP/SVG alternatives.

---

## 4. Security & Sensitive Route Isolation

### Issue 4.1: Static Uploads Route in Express Backend
- **Severity:** Critical Security Risk
- **Affected File:** [backend/src/index.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/index.ts#L58)
- **Code:** `app.use('/uploads', express.static(path.join(__dirname, '../uploads')));`
- **Risk:** Allows unauthenticated direct file requests to disk uploads. While the application currently deletes temporary multer files after encoding them into PostgreSQL Base64, this route creates an accidental leak hazard for uploaded candidate resumes.
- **Required Remediation:** Remove `app.use('/uploads', ...)` completely from `backend/src/index.ts`. All resume downloads must strictly flow through the authenticated `/api/resumes/:id/file` endpoint.

---

### Issue 4.2: Missing Noindex Directives on Transactional Endpoints
- **Severity:** High Security & Indexing Hygiene Risk
- **Affected Routes:** `/unsubscribe`, `/extension-login`
- **Risk:** Without explicit `<meta name="robots" content="noindex, follow" />` tags, search engine bots may index candidate unsubscribe forms or extension login bridges, exposing application plumbing in search results.
- **Required Remediation:** Add `noindex, follow` tags to `/unsubscribe` and `/extension-login`, and disallow them in `robots.txt`.
