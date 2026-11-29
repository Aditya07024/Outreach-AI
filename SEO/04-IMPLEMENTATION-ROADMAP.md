# Outreach AI — Full-Stack Technical SEO & Architecture Roadmap

**Author:** Principal SEO Engineer & Full-Stack Architect  
**Project:** Outreach AI ([https://outreach.aditya07.me](https://outreach.aditya07.me))  
**Target Post-Implementation Scores:** **SEO Score: 95+/100 · GEO Score: 85+/100**  
**Strategy Document:** `SEO/04-IMPLEMENTATION-ROADMAP.md`

---

## 1. Architectural Strategy: Solving the CSR & Soft-404 Dilemma

The single biggest roadblock to search engine discovery and AI answer citation for Outreach AI is its pure Client-Side Rendered (CSR) architecture.

### The Problem
- The application is a Vite + React 19 SPA.
- All requests rewrite to a single `index.html` shell containing `<div id="root"></div>`.
- Search and AI bots receive 0 words of body text, no semantic headings, and identical metadata.
- Non-existent routes return HTTP 200, creating domain-wide soft 404 penalties.

### The Solution: Hybrid Static Pre-Rendering (SSG) for Marketing Surface
Rather than rewriting the entire complex authenticated app into Next.js/Remix (which would risk regressions in Clerk auth, custom fetch interceptors, and private dashboard state), we implement a **lightweight static pre-rendering build step** (or static HTML generation for the public pages):

1. **Pre-render Public Marketing & Legal Pages:**
   Generate dedicated static HTML files at build time:
   - `dist/index.html` (Homepage with fully populated semantic DOM)
   - `dist/pricing/index.html` (Fully populated Pricing page)
   - `dist/support/index.html` (Fully populated Help Center & FAQ page)
   - `dist/privacy/index.html` (Fully populated Privacy Policy)
   - `dist/terms/index.html` (Fully populated Terms of Service)
   - `dist/404.html` (Dedicated 404 error page)
2. **Each Static File Delivers:**
   - Pre-rendered semantic HTML with real text, headings, and links inside `#root`.
   - Dedicated, self-referential `<link rel="canonical">`.
   - Distinct, targeted `<title>` and `<meta name="description">`.
   - Page-specific JSON-LD structured data.
   - Script tag mounting the existing React client application to hydrate seamlessly for interactive sessions.
3. **Edge / CDN Routing ([vercel.json](file:///Users/aditya/Desktop/Outreach-AI/frontend/vercel.json)):**
   - Public pages serve their respective pre-rendered static HTML files directly.
   - The authenticated app paths (`/dashboard`, `/campaigns`, `/settings`, etc.) route to the client app shell.
   - Unrecognized routes serve `404.html` with an authentic **HTTP status code 404**, immediately fixing the P1 soft-404 penalty.

---

## 2. Phased Implementation Plan

```
┌────────────────────────────────────────────────────────────────────────┐
│  PHASE 1: Security Guardrails & Shared Infrastructure                  │
│  - Eliminate /uploads static leak in backend                           │
│  - Overhaul robots.txt with explicit AI crawler policy                 │
│  - Standardize sitemap.xml with genuine lastmod timestamps             │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PHASE 2: Pre-Rendering & Routing Realignment                         │
│  - Route /pricing in App.tsx and wire into navigation                  │
│  - Generate pre-rendered static HTML for all public-index routes       │
│  - Set self-referential canonicals & unique meta tags per route        │
│  - Deploy authentic 404 handling in vercel.json                        │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PHASE 3: Semantics, Crawlable Links & GEO Answer Architecture         │
│  - Replace button onClick handlers with semantic <a href> links        │
│  - Ensure exactly one <h1> per page with structured <h2>/<h3> hierarchy│
│  - Lead content sections with direct, extractable GEO answers          │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PHASE 4: Structured Data (Schema.org) & Entity Graph                  │
│  - Scope SoftwareApplication to / and /pricing                         │
│  - Add Organization schema with sameAs social & profile references     │
│  - Add FAQPage schema on /support and homepage                         │
│  - Add BreadcrumbList schema on subpages                               │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PHASE 5: Performance & Asset Optimization (Core Web Vitals)           │
│  - Optimize Google Fonts loading (font-display: swap, preconnect)      │
│  - Explicit width/height on all images to eliminate CLS                │
│  - Lightweight WebP/SVG asset optimization                             │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PHASE 6: Verification, Re-Audit & Automated CI Smoke Tests            │
│  - Run seo-audit.mjs against pre-rendered build                        │
│  - Validate SEO Score > 95/100 and GEO Score > 85/100                  │
│  - Wire seo-smoke.sh into CI/build script                              │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Step-by-Step Execution Tasks

### Phase 1: Security Guardrails & Shared Infrastructure

- [ ] **Task 1.1: Eliminate Unauthenticated Static Uploads Route**
  - **File:** [backend/src/index.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/index.ts#L58)
  - **Action:** Remove `app.use('/uploads', express.static(path.join(__dirname, '../uploads')));`.
  - **Verification:** Ensure that resume viewing/downloading strictly requires authentication via `/api/resumes/:id/file`.

- [ ] **Task 1.2: Overhaul `robots.txt` with Explicit AI Crawler Directives**
  - **File:** [frontend/public/robots.txt](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/robots.txt)
  - **Action:** Explicitly allow search engines and AI answer engines (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`), while disallowing utility/admin paths (`/admin-portal`, `/extension-login`, `/unsubscribe`, and private app routes). Add `Content-Signal:` header and reference the sitemap.

- [ ] **Task 1.3: Clean and Standardize `sitemap.xml`**
  - **File:** [frontend/public/sitemap.xml](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/sitemap.xml)
  - **Action:** Remove obsolete `<priority>` and `<changefreq>` tags. Add `/pricing`. Update `<lastmod>` dynamically or set to current ISO 8601 release date (`YYYY-MM-DD`).

---

### Phase 2: Pre-Rendering & Routing Realignment

- [ ] **Task 2.1: Wire `/pricing` Route in Application**
  - **File:** [frontend/src/App.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/App.tsx)
  - **Action:** Import `PricingPage` and add `<Route path="/pricing" element={<PricingPage user={currentUser} />} />`.
  - **Action:** Add crawlable `<a href="/pricing">Pricing</a>` links to the header navbar and footer.

- [ ] **Task 2.2: Implement Static Pre-Rendering for Public Pages**
  - **Mechanism:** Create a pre-rendering build script (e.g. `scripts/prerender.mjs` using React SSR `renderToString` or a Vite SSG plugin) that evaluates the marketing pages (`/`, `/pricing`, `/support`, `/privacy`, `/terms`) at build time.
  - **Output:** Statically written HTML files containing the fully populated DOM inside `<div id="root">...</div>`.

- [ ] **Task 2.3: Establish Self-Referential Canonicals & Distinct Meta Tags**
  - **Action:** Ensure each pre-rendered HTML file contains its own unique title, meta description, and self-referential canonical tag:
    - `/` -> `https://outreach.aditya07.me/`
    - `/pricing` -> `https://outreach.aditya07.me/pricing`
    - `/support` -> `https://outreach.aditya07.me/support`
    - `/privacy` -> `https://outreach.aditya07.me/privacy`
    - `/terms` -> `https://outreach.aditya07.me/terms`

- [ ] **Task 2.4: Deploy Authentic 404 Handling**
  - **File:** [frontend/vercel.json](file:///Users/aditya/Desktop/Outreach-AI/frontend/vercel.json)
  - **Action:** Configure clean routes so unknown URLs return 404 instead of falling back to `index.html` with status 200.

---

### Phase 3: Semantics, Crawlable Links & GEO Answer Architecture

- [ ] **Task 3.1: Replace `<button onClick>` Navigation with Semantic `<a href>`**
  - **Files:** [PrivacyPolicy.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/PrivacyPolicy.tsx), [TermsAndConditions.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/TermsAndConditions.tsx), [SupportPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/SupportPage.tsx), [LandingPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/LandingPage.tsx)
  - **Action:** Replace `<button onClick={() => window.location.href = '/'}>` with `<a href="/" className="...">`.

- [ ] **Task 3.2: Implement Semantic Heading Hierarchy**
  - **Action:** Ensure every page has exactly one `<h1>`.
  - Homepage: `<h1>Automate Your Job Search Outreach with AI and Gmail</h1>`
  - Support: `<h1>Outreach AI Support & Frequently Asked Questions</h1>`
  - Pricing: `<h1>Simple, Transparent Pricing for Job Seekers</h1>`
  - Privacy: `<h1>Outreach AI Privacy Policy</h1>`
  - Terms: `<h1>Outreach AI Terms and Conditions</h1>`

- [ ] **Task 3.3: Optimize for GEO & Quotable AI Snippets (`docs/10`)**
  - **Action:** Structure FAQ answers and feature descriptions so the first sentence is a concise, self-contained definition that AI answer engines can extract directly.

---

### Phase 4: Structured Data (Schema.org) & Knowledge Graph

- [ ] **Task 4.1: SoftwareApplication Schema**
  - Scope strictly to homepage and `/pricing`.
  - Include `applicationCategory: "BusinessApplication"`, `operatingSystem: "Web, Chrome OS, Windows, macOS, Linux"`.

- [ ] **Task 4.2: Organization & Entity Authority Schema (`docs/10 §entity authority`)**
  - Embed in homepage with `sameAs` array linking to official repositories, founder profiles, and social accounts.

- [ ] **Task 4.3: FAQPage Schema**
  - Inject valid JSON-LD on `/support` and the homepage FAQ accordion.

- [ ] **Task 4.4: BreadcrumbList Schema**
  - Add breadcrumbs to `/pricing`, `/support`, `/privacy`, `/terms`.

---

### Phase 5: Performance & Asset Optimization (Core Web Vitals)

- [ ] **Task 5.1: Web Font Optimization**
  - Add `display=swap` to Google Fonts link.
  - Preconnect to `https://fonts.googleapis.com` and `https://fonts.gstatic.com` with `crossorigin`.

- [ ] **Task 5.2: Image Sizing & Cumulative Layout Shift (CLS)**
  - Add explicit `width` and `height` attributes to all logo and icon images.
  - Set `fetchpriority="high"` on the above-the-fold hero logo.

---

### Phase 6: Automated Verification & CI Guardrails

- [ ] **Task 6.1: Run `seo-audit.mjs` Against Production / Local Build**
  - Execute:
    ```bash
    node .seo-prompt-master/tools/seo-audit.mjs --url http://localhost:5173 --max 40 --md post-audit.md
    ```
  - Verify 0 P1 blockers and target score achievement (>95/100 SEO Score, >85/100 GEO Score).

- [ ] **Task 6.2: Add Smoke Test Script to Package Scripts**
  - Wire `seo-smoke.sh` into `npm run build` or CI pipeline to prevent future regressions.
