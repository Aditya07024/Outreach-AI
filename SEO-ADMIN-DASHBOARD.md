# Outreach AI — SEO & Growth Analytics Dashboard Architecture

**Document Version:** 1.0.0  
**Target Environment:** Outreach AI Admin Portal (`https://outreach.aditya07.me/admin/seo`)  
**Target Audience:** Engineering, Product, Growth, and Security Teams  
**Date:** November 2026

---

## 1. Executive Summary

The **Outreach AI SEO & Growth Analytics Dashboard** is an enterprise-grade SEO management and generative engine optimization (GEO) command center embedded directly within the existing Outreach AI Admin Panel. It empowers administrators and growth leads to monitor organic search performance, technical crawl health, Core Web Vitals, AI referral traffic, keyword rankings, and automated audit reports without relying on fragmented third-party dashboards.

The dashboard integrates the **SEO Prompt Master** auditing engine, Google Search Console API, Google Analytics 4 Data API, PageSpeed Insights API, and Chrome User Experience Report (CrUX) API into a unified, high-performance interface.

---

## 2. Architecture & Tech Stack

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (Vite + React 18 + TailwindCSS)"]
        Sidebar["Admin Sidebar (/components/shell/Sidebar.tsx)"]
        Router["Client Router (App.tsx)"]
        Dashboard["SeoAdminDashboard (/pages/SeoAdminDashboard.tsx)"]
        Subviews["10 Sub-Navigation Views"]
        
        Sidebar --> Router
        Router --> Dashboard
        Dashboard --> Subviews
    end

    subgraph Backend ["Backend (Express + TypeScript + Prisma)"]
        AuthMiddleware["Auth Middleware (requireAuth, requireSuperAdmin)"]
        SeoRoutes["SEO Admin Routes (/routes/seoAdmin.routes.ts)"]
        SeoService["SEO Analytics Service (/services/seoAnalytics.service.ts)"]
        AuditRunner["SEO Audit Runner (/services/seoAuditRunner.service.ts)"]
        AuditEngine[".seo-prompt-master/tools/seo-audit.mjs"]

        AuthMiddleware --> SeoRoutes
        SeoRoutes --> SeoService
        SeoRoutes --> AuditRunner
        AuditRunner --> AuditEngine
    end

    subgraph Database ["PostgreSQL (Remote Cluster)"]
        DB[(Prisma PostgreSQL 8 Models)]
        SeoService --> DB
        AuditRunner --> DB
    end

    subgraph ExternalAPIs ["External APIs & Services"]
        GSC["Google Search Console API"]
        GA4["Google Analytics 4 Data API"]
        PSI["PageSpeed Insights API"]
        CrUX["Chrome UX Report API"]

        SeoService --> GSC
        SeoService --> GA4
        SeoService --> PSI
        SeoService --> CrUX
    end
```

### Key Technical Characteristics:
- **Zero Standalone App Overlap:** Integrated directly into the existing React SPA and Express API.
- **Code-Splitting:** The admin dashboard is packaged into a discrete lazy-loaded chunk (`SeoAdminDashboard-*.js` ~8.92 KB gzipped), ensuring zero weight or hydration penalty on public marketing pages or client workflows.
- **Strict Role-Based Access Control:** All routes and endpoints require `super_admin` credentials.
- **Zero Fabricated Data:** Authentic data only. When external APIs are unconfigured or disconnected, graceful zero-state cards with step-by-step setup triggers are displayed.

---

## 3. Role-Based Access Control (RBAC) & Security

### Frontend RBAC
1. **Sidebar Navigation Filter:**
   In [frontend/src/components/shell/Sidebar.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/components/shell/Sidebar.tsx), the entire "SEO & Growth" navigation group is conditionally rendered only when:
   ```typescript
   userRole === 'super_admin'
   ```
2. **Client Route Guarding:**
   In [frontend/src/App.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/App.tsx):
   - Unauthenticated visits to `/admin/seo/*` are intercepted and redirected to `/admin-portal`.
   - Logged-in non-super-admins attempting direct URL navigation are blocked and redirected to `/dashboard`.
3. **Admin Token Transmission:**
   Requests to backend `/api/admin/seo/*` transmit bearer tokens via standard `Authorization: Bearer <token>` or Clerk session headers.

### Backend RBAC & Secret Isolation
1. **Middleware Pipeline:**
   Every route in [backend/src/routes/seoAdmin.routes.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/routes/seoAdmin.routes.ts) is wrapped with:
   ```typescript
   router.use(requireAuth, requireSuperAdmin);
   ```
2. **HTTP 401 & 403 Enforcement:**
   - Missing or expired tokens return `401 Unauthorized`.
   - Authenticated non-super-admins receive `403 Forbidden` (`{ error: 'Super Admin access required' }`).
3. **Secret Encryption at Rest:**
   All OAuth refresh tokens and API credentials stored in the `SeoIntegration` table are encrypted using AES-256-GCM. Frontend payloads only return connection statuses and masked identifiers (e.g., `G-******42`), never plaintext secrets.

---

## 4. Sub-Navigation Views & Feature Specifications

The dashboard is structured into 10 dedicated sub-views accessible via `/admin/seo/:tab`:

### Tab 1: SEO Overview (`/admin/seo/overview`)
- **6 Top KPI Summary Cards:**
  1. *Total Organic Clicks (28d)*: Current count, MoM percentage delta.
  2. *Total Impressions (28d)*: Overall visibility in Google search.
  3. *Average CTR*: Click-through rate across all indexed queries.
  4. *Average Position*: Weighted search ranking across organic positions.
  5. *Overall Health Score*: Weighted calculation /100 derived from technical audit results.
  6. *GEO Referral Traffic*: Inbound clicks originating from AI search engines.
- **Integration Status Matrix:** Visual pills displaying live connectivity for Google Search Console, Google Analytics 4, and PageSpeed Insights.
- **Top Issues & High-Priority Actions:** Highlights unresolved P1 technical findings and high-impression low-CTR opportunities.

### Tab 2: Search Performance (`/admin/seo/performance`)
- **Time Window Selector:** Switch between 7 days, 28 days, 3 months, and 12 months.
- **Top Performing Queries Table:** Real GSC search terms ranked by clicks, impressions, CTR, and average position.
- **Top Landing Pages Table:** Most visited URLs from organic search with index status.
- **Opportunity Detection:** Automatic identification of "striking distance" keywords (positions 4–15) with high impressions that would benefit from content updates.

### Tab 3: Indexing & Crawling (`/admin/seo/indexing`)
- **Sitemap vs. Indexed Comparison:** Visual coverage card showing URLs declared in `sitemap.xml` versus URLs confirmed indexed.
- **Live Robots.txt Inspector:** Real-time fetch and syntax inspection of `https://outreach.aditya07.me/robots.txt`, verifying rule definitions, sitemap pointers, and AI crawler directives.
- **On-Demand URL Inspection Tool:** Input any URL to test its indexability status, canonical declaration, meta tags, and HTTP response code.

### Tab 4: Core Web Vitals (`/admin/seo/core-web-vitals`)
- **Dual-Device Metrics:** Tabbed comparison for Mobile vs. Desktop.
- **Field & Lab Benchmarks:**
  - Largest Contentful Paint (LCP) — Good: $\le 2.5\text{s}$
  - Interaction to Next Paint (INP) — Good: $\le 200\text{ms}$
  - Cumulative Layout Shift (CLS) — Good: $\le 0.1$
  - First Contentful Paint (FCP) & Time to First Byte (TTFB)
- **Affected URLs Table:** Pinpoints templates and pages that exceed latency or layout thresholds.
- **Live PSI Audit Trigger:** Button to initiate an immediate PageSpeed Insights scan against production.

### Tab 5: Generative Engine Optimization (`/admin/seo/geo`)
- **AI Referral Traffic Breakdown:** Identifies organic traffic originating from:
  - ChatGPT (`chatgpt.com` / `chat.openai.com`)
  - Perplexity AI (`perplexity.ai`)
  - Claude AI (`claude.ai`)
  - Microsoft Copilot (`copilot.microsoft.com` / `bing.com/chat`)
- **AI Crawler Policy Table:** Displays explicit crawl permissions configured in `robots.txt` for:
  - `GPTBot` (Model training)
  - `OAI-SearchBot` (ChatGPT Search indexer)
  - `ChatGPT-User` (User live browsing)
  - `ClaudeBot` & `Claude-SearchBot` (Anthropic)
  - `PerplexityBot` (Perplexity search)
- **Knowledge Base Citations:** Tracks references to Outreach AI public documentation and `/llms.txt`.

### Tab 6: Technical SEO Audit (`/admin/seo/technical-audit`)
- **Integrated Audit Engine:** Direct backend execution of `.seo-prompt-master/tools/seo-audit.mjs`.
- **Score Breakdown:** Technical score out of 100 based on standard SEO criteria.
- **P1 / P2 / P3 Finding Management:** Filterable table by severity, category, and review status.
- **Interactive Review System:** Admins can transition findings between `open`, `in_progress`, `resolved`, and `ignored`, and append timestamped resolution notes.
- **Trigger New Audit:** Spawns an asynchronous audit job against the live site or localhost.

### Tab 7: Keywords & Content Strategy (`/admin/seo/keywords`)
- **Gainers & Losers:** Queries experiencing the largest positive or negative rank movements over the selected period.
- **Low-CTR Opportunities:** High-visibility search terms ranking on Page 1 with below-average CTR, indicating a need for title and meta description optimization.
- **Outreach AI Content Ideas:** Algorithmic topic recommendations tailored to recruiter email discovery, AI job application workflows, and cold outreach templates.

### Tab 8: Reports & Automation (`/admin/seo/reports`)
- **Automated Report Generation:**
  - *Daily Health Snapshot*: Crawl errors, sitemap validity, uptime.
  - *Weekly Technical Audit*: Comprehensive findings diff and score progression.
  - *Monthly Growth Review*: GSC metrics, organic conversions, and AI engine citations.
- **Export Formats:** Direct client-side and server-side exports in JSON, CSV, and formatted Markdown.

### Tab 9: Integrations Management (`/admin/seo/integrations`)
- **Centralized Credential Hub:**
  - Google Search Console OAuth 2.0 flow
  - Google Analytics 4 Measurement & Service Account keys
  - PageSpeed Insights API Key
  - Chrome UX Report (CrUX) API Key
- **Connection Diagnostics:** Latency, last successful sync timestamp, and re-authentication buttons.

### Tab 10: Settings & Monitoring (`/admin/seo/settings`)
- **Automated Scheduling:** Configuration of cron triggers for daily checks and weekly audits.
- **Deployment Smoke Tests:** Enables/disables automated validation during Vercel/Render CI/CD builds.
- **Alert Webhook Configuration:** Slack or Discord webhook endpoints for urgent P1 notifications.

---

## 5. UI/UX Design System & Layout Principles

1. **Dark Mode Palette:**
   - Canvas background: `#0c0f17`
   - Card panels: `#111622` with subtle `#1e2638` border strokes
   - Primary accents: Indigo (`#6366f1`) and Sky (`#0ea5e9`)
   - Semantic accents: Emerald (`#10b981`) for passing metrics, Amber (`#f59e0b`) for warnings/P2, Rose (`#f43f5e`) for critical P1 errors.
2. **Typography & Hierarchy:** Inter / system UI font stack with strict proportional tracking, semantic `h1` through `h4` hierarchy, and high-contrast numerical readouts.
3. **No Cumulative Layout Shift (CLS):** Dynamic metric widgets feature explicit skeleton loaders and reserved min-heights to eliminate page jumping during asynchronous API fetches.
4. **Responsive Grid:** Automatically scales from single-column mobile viewports to multi-column desktop dashboards (up to 4K ultra-wide).
