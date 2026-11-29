# Outreach AI — Baseline SEO & GEO Technical Audit Report

**Date of Audit:** November 28, 2026  
**Auditor:** Principal SEO Engineer & Full-Stack Architect  
**Target Host:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Audit Tooling:** SEO Prompt Master `seo-audit.mjs` (v2.2.1) + Source Inspection  
**Reference Knowledge Base:** `.seo-prompt-master/docs/01`–`docs/18`

---

## 1. Executive Baseline Scores

```
┌────────────────────────────────────────────────────────────────────────┐
│  SEO SCORE:  34 / 100  (4 public pages scored · Capped at 60 by P1)    │
│  GEO SCORE:  15 / 100  (Provisional · Capped at 60 by GEO Blocker)     │
└────────────────────────────────────────────────────────────────────────┘
```

> **Caveat on Technical Scores (`docs/11`):**  
> These are technical SEO and GEO (Generative Engine Optimization) readiness scores based on official Google Search Central and web.dev specifications. Off-page factors (backlinks, domain authority, keyword competition) and content quality metrics are not measured in this technical score.

---

## 2. Category Point Breakdown (`docs/11`)

### 2.1 SEO Score Category Breakdown (0–100)

| Category | Max Points | Points Earned | Points Lost | Dominant Defect | Knowledge Base Rule |
|---|---:|---:|---:|---|---|
| **Indexability & crawl foundation** | 25 | 22.5 | 2.5 | Canonical points to `/` for all subpages; obsolete sitemap tags | `docs/01`, `docs/06` |
| **Rendering & mobile parity** | 20 | 0.0 | **-20.0** | Raw HTML contains 0 words of body content (CSR shell); Soft 404s on 404 routes | `docs/05`, `docs/13` |
| **Structured data** | 15 | 3.0 | -12.0 | SoftwareApplication missing required rating/review; no Organization sameAs; no BreadcrumbList | `docs/08` |
| **Metadata quality** | 20* | 3.0 | -17.0 | Identical titles & descriptions across 4 public pages | `docs/01` |
| **Headings, semantics & links** | 10 | 2.0 | -8.0 | Zero `<h1>` in raw HTML; zero crawlable `<a href>` links; onClick button navigation | `docs/04` |
| **Images & Assets** | 5 | 2.5 | -2.5 | Unoptimized PNGs, missing explicit width/height causing CLS | `docs/07` |
| **Core Web Vitals** | 5 | 1.0 | -4.0 | Render-blocking external Google fonts, CSR script hydration delays | `docs/05` |
| **Site-Level Penalty** | — | — | **-49.0** | Cap at 60 + penalty for template-wide soft 404s & raw body emptiness | `docs/11` |
| **TOTAL** | **100** | **34** | **-66** | **Critical Indexing & Crawl Degradation** | |

*\*Note on I18n points:* Per `docs/11`, as the site is monolingual (English), the 10 points for internationalization are redistributed into Metadata Quality (raising it to 20 max points).

---

### 2.2 GEO Score Breakdown (0–100)

| Category | Max Points | Points Earned | Basis / Primary Defect | Knowledge Base Rule |
|---|---:|---:|---|---|
| **AI crawler configuration** | 20 | 0 | `robots.txt` has no explicit rules for AI training vs retrieval crawlers. | `docs/10` |
| **Extractable rendering** | 20 | 0 | 0/4 pages carry their subject in raw HTML; AI bots do not run JavaScript. | `docs/10`, `docs/05` |
| **Extractable content structure** | 15 | 0 | 0/4 pages feature quotable, direct-answer headings, tables, or lists in raw HTML. | `docs/10` |
| **Entity authority** | 20 | 0 | No `Organization` or `Person` entity with `sameAs` links to Wikidata/LinkedIn/socials. | `docs/08`, `docs/17` |
| **Classic-SEO prerequisite** | 15 | 5 | Weighted score: `round(SEO Score 34 × 0.15) = 5`. AI engines cite ranking sites. | `docs/10` |
| **No counterproductive GEO tactics** | 10 | 10 | No spammy AI-SEO hacks (e.g. `llms.txt`-as-silver-bullet) detected. | `docs/10` |
| **TOTAL** | **100** | **15** | **Capped at 60 by GEO Blocker (Rendering & AI Crawlers)** | |

---

## 3. Crawler Access Matrix (Resolved per RFC 9309)

The live audit evaluated 30 search and AI crawlers against `https://outreach.aditya07.me/robots.txt`:

| Crawler | Operator | Kind | Current Status | Recommended Action |
|---|---|---|---|---|
| **Googlebot** | Google | Search Engine | ✅ Allowed | Keep Allowed |
| **Bingbot** | Microsoft | Search Engine / Copilot | ✅ Allowed | Keep Allowed |
| **Applebot** | Apple | Siri, Spotlight, Safari | ✅ Allowed | Keep Allowed |
| **YandexBot** | Yandex | Search Engine | ✅ Allowed | Keep Allowed |
| **DuckDuckBot** | DuckDuckGo | Search Engine | ✅ Allowed | Keep Allowed |
| **Baiduspider** | Baidu | Search Engine | ✅ Allowed | Keep Allowed |
| **OAI-SearchBot** | OpenAI | ChatGPT Search | ✅ Allowed | Explicitly Allow |
| **Claude-SearchBot** | Anthropic | Claude Search | ✅ Allowed | Explicitly Allow |
| **PerplexityBot** | Perplexity | AI Search Index | ✅ Allowed | Explicitly Allow |
| **ChatGPT-User** | OpenAI | User-triggered fetch | ✅ Allowed | Keep Allowed |
| **Claude-User** | Anthropic | User-triggered fetch | ✅ Allowed | Keep Allowed |
| **GPTBot** | OpenAI | AI Training | ✅ Allowed | Policy Decision: Block or Allow |
| **ClaudeBot** | Anthropic | AI Training | ✅ Allowed | Policy Decision: Block or Allow |
| **Google-Extended** | Google | Gemini Model Training | ✅ Allowed | Policy Decision: Block or Allow |
| **Applebot-Extended** | Apple | Apple Model Training | ✅ Allowed | Policy Decision: Block or Allow |
| **Meta-ExternalAgent** | Meta | Meta AI Training | ✅ Allowed | Policy Decision: Block or Allow |
| **Meta-WebIndexer** | Meta | Meta AI Search | ✅ Allowed | Explicitly Allow |
| **CCBot** | Common Crawl | Public Dataset Training | ✅ Allowed | Policy Decision: Block or Allow |
| **Bytespider** | ByteDance | Model Training | ✅ Allowed | Policy Decision: Block or Allow |

---

## 4. Itemized Findings & Severity Breakdown

### 4.1 P1 — Critical Crawl and Indexing Blockers (4 Issues)

1. **Site-Wide Soft 404s (`docs/13 §soft 404`):**
   - **Target URLs:**
     - `https://outreach.aditya07.me/seo-audit-nonexistent-mx0cjein`
     - `https://outreach.aditya07.me/support/seo-audit-nonexistent-mx0cjekl`
     - `https://outreach.aditya07.me/privacy/seo-audit-nonexistent-mx0cjem1`
     - `https://outreach.aditya07.me/terms/seo-audit-nonexistent-mx0cjenq`
   - **Root Cause:** [frontend/vercel.json](file:///Users/aditya/Desktop/Outreach-AI/frontend/vercel.json) routes `/(.*)` to `/index.html` with HTTP 200.
   - **Impact:** Google drops unresolvable URLs from index and progressively discounts the entire host template when non-existent URLs return 200.

---

### 4.2 P2 — Misrepresentation & Search Engine Degradation (9 Issues)

1. **Zero Extractable Subject Content in Raw HTML (`docs/05`):**
   - **Affected Routes:** `/`, `/support`, `/privacy`, `/terms`
   - **Evidence:** Raw HTML contains 0 words of body text. All content is hydrated via `main.tsx`. AI crawlers and lightweight bots see an empty page.
2. **Missing Crawlable Internal `<a href>` Links (`docs/04`):**
   - **Affected Routes:** `/`, `/support`, `/privacy`, `/terms`
   - **Evidence:** Navigation relies on JavaScript `onClick` handlers (e.g. `window.location.href = '/'` in [PrivacyPolicy.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/PrivacyPolicy.tsx)). Crawlers cannot build an internal link graph.
3. **Canonical Mismatch & Duplicate Title Collisions (`docs/01`, `docs/13`):**
   - **Affected Routes:** `/support`, `/privacy`, `/terms`
   - **Evidence:** All 4 pages emit identical `<title>Outreach AI – AI Job Application Email Automation</title>` and declare `<link rel="canonical" href="https://outreach.aditya07.me/" />`.
   - **Impact:** Google collapses the subpages into the homepage, preventing privacy, terms, or support pages from ranking independently.

---

### 4.3 P3 — Hygiene, SEO Polish & Schema Completeness (11 Issues)

1. **No Explicit AI Crawler Strategy in robots.txt (`docs/10`):**
   - Silent fallback allows all training bots without explicit operator intent.
2. **Obsolete `<priority>` and `<changefreq>` tags in `sitemap.xml` (`docs/06`):**
   - Ignored by Google Search since 2015; bloats sitemap parsing.
3. **Outdated `<lastmod>` date in `sitemap.xml` (`docs/06`):**
   - Static date `2026-07-14` is stale and not tied to content updates.
4. **Missing `<h1>` in Raw HTML (`docs/04`):**
   - 0 `<h1>` tags exist in initial static response.
5. **Shared Meta Description across all public URLs (`docs/01`):**
   - All pages use the single root description from `index.html`.
6. **Incomplete SoftwareApplication Structured Data (`docs/08`):**
   - Lacks user ratings/reviews and valid creator `sameAs` entity links.
7. **Missing BreadcrumbList Schema (`docs/08`):**
   - Needed for clean SERP breadcrumb representation.
8. **Render-Blocking External Web Fonts (`docs/05`):**
   - Direct link to `fonts.googleapis.com` delays First Contentful Paint (FCP).
9. **Unsized and Uncompressed Favicon/Logo Assets (`docs/07`):**
   - Full PNG loaded without modern WebP/SVG alternatives.
10. **Public Unsubscribe and Extension Routes Lack Noindex (`docs/01`, `docs/13`):**
    - `/unsubscribe` and `/extension-login` are exposed without `noindex`.
11. **Orphaned High-Intent Pricing Route (`docs/01`, `verticals/02`):**
    - Pricing page exists in source code but is completely inaccessible to crawlers.
