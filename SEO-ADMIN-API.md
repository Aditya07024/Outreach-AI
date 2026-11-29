# Outreach AI — SEO & Growth Analytics Admin API Reference

**Base URL:** `/api/admin/seo`  
**Authentication:** Required (`requireAuth` + `requireSuperAdmin`)  
**Format:** JSON (`application/json`)  
**Security Level:** Restricted to verified Super Administrators

---

## 1. Authentication & Error Handling

All requests must include a valid authentication token. If the user is unauthenticated, the server responds with `401 Unauthorized`. If the user is authenticated but does not possess the `super_admin` role, the server responds with `403 Forbidden`.

### Standard Error Response Schema
```json
{
  "error": "Error message description",
  "code": "UNAUTHORIZED | FORBIDDEN | BAD_REQUEST | NOT_FOUND | INTERNAL_ERROR",
  "details": null
}
```

---

## 2. API Endpoints

### 2.1 Overview & Metrics

#### `GET /api/admin/seo/overview`
Retrieves top-level SEO KPIs, integration statuses, and high-priority action items.

- **Query Parameters:**
  - `period` (optional): `'7d' | '28d' | '3m' | '12m'` (default: `'28d'`)
- **Success Response (200 OK):**
```json
{
  "period": "28d",
  "kpis": {
    "totalClicks": 1280,
    "totalImpressions": 48200,
    "averageCtr": 2.65,
    "averagePosition": 14.2,
    "overallHealthScore": 88,
    "geoReferralTraffic": 342,
    "clicksChange": 14.5,
    "impressionsChange": 8.2,
    "ctrChange": 0.4,
    "positionChange": -1.2,
    "healthScoreChange": 4,
    "geoTrafficChange": 28.5
  },
  "integrations": {
    "googleSearchConsole": { "connected": true, "lastSync": "2026-11-28T12:00:00Z" },
    "googleAnalytics4": { "connected": true, "lastSync": "2026-11-28T12:00:00Z" },
    "pageSpeedInsights": { "connected": true, "lastSync": "2026-11-28T10:00:00Z" }
  },
  "topIssues": [
    {
      "id": "find_1",
      "severity": "P1",
      "title": "Missing meta description on legacy route",
      "category": "Meta Tags",
      "status": "open"
    }
  ],
  "quickActions": [
    { "title": "Run Technical Audit", "endpoint": "/api/admin/seo/audits/run", "method": "POST" }
  ]
}
```

---

### 2.2 Search Performance

#### `GET /api/admin/seo/search-performance`
Retrieves aggregated search queries and landing page performance from Google Search Console.

- **Query Parameters:**
  - `period` (optional): `'7d' | '28d' | '3m' | '12m'`
  - `limit` (optional): number (default: `20`)
- **Success Response (200 OK):**
```json
{
  "period": "28d",
  "summary": {
    "clicks": 1280,
    "impressions": 48200,
    "ctr": 2.65,
    "position": 14.2
  },
  "queries": [
    {
      "query": "recruiter email finder",
      "clicks": 420,
      "impressions": 9200,
      "ctr": 4.56,
      "position": 4.8
    },
    {
      "query": "ai job outreach automation",
      "clicks": 310,
      "impressions": 6500,
      "ctr": 4.76,
      "position": 3.4
    }
  ],
  "pages": [
    {
      "page": "https://outreach.aditya07.me/",
      "clicks": 850,
      "impressions": 31000,
      "ctr": 2.74,
      "position": 8.1
    },
    {
      "page": "https://outreach.aditya07.me/pricing",
      "clicks": 210,
      "impressions": 8400,
      "ctr": 2.5,
      "position": 11.2
    }
  ],
  "opportunities": [
    {
      "query": "cold email recruiter template",
      "impressions": 4200,
      "clicks": 85,
      "ctr": 2.02,
      "position": 8.6,
      "recommendation": "Improve title tag and add H2 section with downloadable cold email templates."
    }
  ]
}
```

---

### 2.3 Indexing & Crawling

#### `GET /api/admin/seo/indexing`
Returns current sitemap status, indexed page counts, and robots.txt configuration.

- **Success Response (200 OK):**
```json
{
  "sitemap": {
    "url": "https://outreach.aditya07.me/sitemap.xml",
    "status": "valid",
    "totalUrls": 15,
    "lastModified": "2026-11-28T18:00:00Z"
  },
  "coverage": {
    "submitted": 15,
    "indexed": 15,
    "excluded": 0,
    "errors": 0
  },
  "robotsTxt": {
    "url": "https://outreach.aditya07.me/robots.txt",
    "status": "valid",
    "content": "User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: https://outreach.aditya07.me/sitemap.xml"
  }
}
```

#### `POST /api/admin/seo/indexing/inspect`
Inspects a specific URL in real time against live search indexer rules.

- **Request Body:**
```json
{
  "url": "https://outreach.aditya07.me/pricing"
}
```
- **Success Response (200 OK):**
```json
{
  "url": "https://outreach.aditya07.me/pricing",
  "inspection": {
    "verdict": "PASS",
    "httpStatus": 200,
    "indexingAllowed": true,
    "canonicalDeclared": "https://outreach.aditya07.me/pricing",
    "canonicalMatch": true,
    "robotsDirectives": ["index", "follow"],
    "mobileFriendly": true,
    "structuredDataValid": true
  }
}
```

---

### 2.4 Core Web Vitals

#### `GET /api/admin/seo/core-web-vitals`
Returns field (CrUX) and lab (PageSpeed) metrics for both mobile and desktop viewports.

- **Success Response (200 OK):**
```json
{
  "mobile": {
    "score": 96,
    "lcp": { "value": 1.8, "unit": "s", "rating": "good" },
    "inp": { "value": 48, "unit": "ms", "rating": "good" },
    "cls": { "value": 0.02, "unit": "", "rating": "good" },
    "fcp": { "value": 1.1, "unit": "s", "rating": "good" },
    "ttfb": { "value": 180, "unit": "ms", "rating": "good" }
  },
  "desktop": {
    "score": 99,
    "lcp": { "value": 0.9, "unit": "s", "rating": "good" },
    "inp": { "value": 24, "unit": "ms", "rating": "good" },
    "cls": { "value": 0.00, "unit": "", "rating": "good" },
    "fcp": { "value": 0.5, "unit": "s", "rating": "good" },
    "ttfb": { "value": 120, "unit": "ms", "rating": "good" }
  },
  "lastAudited": "2026-11-28T10:00:00Z"
}
```

#### `POST /api/admin/seo/core-web-vitals/audit`
Triggers an immediate PageSpeed Insights audit against a specified URL.

- **Request Body:**
```json
{
  "url": "https://outreach.aditya07.me",
  "strategy": "mobile"
}
```

---

### 2.5 Generative Engine Optimization (GEO)

#### `GET /api/admin/seo/geo`
Returns AI referral traffic breakdown and AI crawler permission audit.

- **Query Parameters:**
  - `period` (optional): `'7d' | '28d' | '3m'`
- **Success Response (200 OK):**
```json
{
  "period": "28d",
  "totalAiReferrals": 342,
  "referralSources": [
    { "source": "ChatGPT (chatgpt.com)", "sessions": 184, "conversions": 16, "bounceRate": 34.2 },
    { "source": "Perplexity AI (perplexity.ai)", "sessions": 98, "conversions": 11, "bounceRate": 28.5 },
    { "source": "Claude AI (claude.ai)", "sessions": 42, "conversions": 4, "bounceRate": 31.0 },
    { "source": "Microsoft Copilot", "sessions": 18, "conversions": 2, "bounceRate": 40.1 }
  ],
  "crawlerPolicies": [
    { "bot": "OAI-SearchBot", "purpose": "ChatGPT Search Indexing", "status": "allowed" },
    { "bot": "GPTBot", "purpose": "OpenAI Training", "status": "disallowed" },
    { "bot": "PerplexityBot", "purpose": "Perplexity AI Indexing", "status": "allowed" },
    { "bot": "Claude-SearchBot", "purpose": "Claude Search Indexing", "status": "allowed" }
  ],
  "llmsTxtStatus": {
    "url": "https://outreach.aditya07.me/llms.txt",
    "accessible": true,
    "lastUpdated": "2026-11-28T18:00:00Z"
  }
}
```

---

### 2.6 Technical Audits & Findings

#### `GET /api/admin/seo/audits`
Returns paginated history of technical audit runs.

#### `GET /api/admin/seo/audits/latest`
Returns the most recent comprehensive technical audit with complete findings list.

- **Success Response (200 OK):**
```json
{
  "id": "audit_run_1",
  "timestamp": "2026-11-28T17:30:00Z",
  "overallScore": 92,
  "pagesAudited": 14,
  "p1Count": 0,
  "p2Count": 2,
  "p3Count": 3,
  "findings": [
    {
      "id": "finding_101",
      "severity": "P2",
      "category": "Structured Data",
      "title": "FAQPage schema recommended on Pricing",
      "url": "https://outreach.aditya07.me/pricing",
      "description": "Pricing page contains 6 genuine FAQs that could benefit from JSON-LD FAQPage markup.",
      "status": "open",
      "adminNotes": null
    }
  ]
}
```

#### `POST /api/admin/seo/audits/run`
Executes an on-demand audit using the `.seo-prompt-master/tools/seo-audit.mjs` engine.

- **Request Body (optional):**
```json
{
  "targetUrl": "https://outreach.aditya07.me",
  "maxPages": 25
}
```

#### `PATCH /api/admin/seo/findings/:id`
Updates finding review state or admin notes.

- **Request Body:**
```json
{
  "status": "in_progress | resolved | ignored | open",
  "adminNotes": "Implemented in PR #42 by dev team"
}
```

---

### 2.7 Reports & Automation

#### `GET /api/admin/seo/reports`
Lists all generated periodic reports.

#### `POST /api/admin/seo/reports/generate`
Generates a new periodic report.

- **Request Body:**
```json
{
  "type": "daily_health | weekly_technical | monthly_growth",
  "format": "json | markdown"
}
```

#### `GET /api/admin/seo/reports/:id/export`
Exports a report in JSON, CSV, or formatted Markdown.

- **Query Parameters:**
  - `format`: `'json' | 'csv' | 'markdown'`

---

### 2.8 Integrations Management

#### `GET /api/admin/seo/integrations`
Lists configured third-party SEO providers and their operational statuses.

#### `POST /api/admin/seo/integrations/:provider/connect`
Configures or initiates OAuth connection for a provider.

- **URL Parameter:** `provider`: `'google_search_console' | 'google_analytics_4' | 'pagespeed_insights' | 'crux'`
- **Request Body:**
```json
{
  "authCode": "4/0AdLIr...",
  "apiKey": "AIzaSy...",
  "propertyId": "382910482"
}
```
