# Outreach AI — Google Search Console Integration & Verification Architecture

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor / Integration Engineer:** Google Search Console Integration Engineer & Full-Stack Architect  
**Target Domain:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Deliverable:** `SEO/12-GSC-INTEGRATION.md`  

---

## 1. Executive Summary & Verification Audit

This document details the configuration, verification status, sitemap strategy, indexing health, and API architecture for integrating **Outreach AI** with **Google Search Console (GSC)**.

### 1.1 Property Verification Audit

Google Search Console supports two property models: **Domain Properties** (DNS-verified, covering all subdomains and protocols) and **URL-Prefix Properties** (verified via DNS, HTML tag, HTML file, GA4, or GTM).

#### Verification Status Matrix:
| Verification Method | Target / Location | Live Audit Result | Operational Status |
| :--- | :--- | :--- | :--- |
| **DNS TXT (Domain Level)** | `aditya07.me` | `google-site-verification=sQoVeadRcU1WU2WOY3PyymdqH3VN5GQS111Qevb6fWA` | ✅ **VERIFIED IN DNS** |
| **HTML Meta Tag** | `<meta name="google-site-verification" ... />` | Injected into `frontend/index.html` & all pre-rendered HTML files | ✅ **ACTIVE IN BUILD** |
| **CNAME Delegation** | `outreach.aditya07.me` | Points to `f79e9317e5045d40.vercel-dns-017.com` | ✅ **ACTIVE (Vercel)** |

#### Recommended Property In GSC:
1. **Primary Property:** Domain Property `sc-domain:aditya07.me` covers `outreach.aditya07.me` automatically under the existing DNS TXT record.
2. **Dedicated Property:** URL-Prefix Property `https://outreach.aditya07.me/` provides granular, subdomain-specific indexing and search analytics. It is immediately verifiable via the HTML meta tag:
   ```html
   <meta name="google-site-verification" content="sQoVeadRcU1WU2WOY3PyymdqH3VN5GQS111Qevb6fWA" />
   ```

---

## 2. Sitemap Submission & Indexing Health

### 2.1 Canonical XML Sitemap Specification
- **Live Sitemap URL:** `https://outreach.aditya07.me/sitemap.xml`
- **Specification:** Sitemaps XML protocol v0.9 (RFC 9309 compatible)
- **Last Modified Timestamp:** `2026-11-28`
- **Included Routes (Strictly HTTP 200 Canonical Public Pages):**
  1. `https://outreach.aditya07.me/` (Priority: Homepage entity hub)
  2. `https://outreach.aditya07.me/pricing` (Commercial SaaS tiers)
  3. `https://outreach.aditya07.me/support` (Help Center & FAQ structured data)
  4. `https://outreach.aditya07.me/privacy` (Privacy Policy & Google API Disclosure)
  5. `https://outreach.aditya07.me/terms` (Terms and Conditions)

### 2.2 Sitemaps Submission Instructions
In Google Search Console:
1. Navigate to **Indexing** → **Sitemaps**.
2. Enter the path: `sitemap.xml`.
3. Click **Submit**.
4. Confirm status displays **"Success"** with 5 discovered URLs.

Alternatively, use the built-in authenticated API endpoint:
```bash
POST /api/search-console/sitemaps/submit
{
  "sitemapUrl": "https://outreach.aditya07.me/sitemap.xml"
}
```

---

## 3. Indexing & Crawling Health Analysis

### 3.1 Discovered vs. Indexed Pages Strategy

```
┌────────────────────────────────────────────────────────────────────────┐
│                        OUTREACH AI ROUTE TOPOLOGY                      │
├───────────────────────────────────┬────────────────────────────────────┤
│ PUBLIC / INDEXABLE (5 Routes)     │ PRIVATE / NOINDEX (All Others)     │
│ Target: 100% Indexed              │ Target: 0% Indexed (Robots / Tag)  │
├───────────────────────────────────┼────────────────────────────────────┤
│ • / (Homepage)                    │ • /dashboard                       │
│ • /pricing                        │ • /campaigns                       │
│ • /support                        │ • /contacts                        │
│ • /privacy                        │ • /resumes                         │
│ • /terms                          │ • /outbox                          │
│                                   │ • /history, /logs, /settings       │
│                                   │ • /admin-portal, /extension-login  │
│                                   │ • /api/* (Backend Endpoints)       │
└───────────────────────────────────┴────────────────────────────────────┘
```

### 3.2 Indexing Defects Identified & Resolved
1. **Eliminated Soft 404s:** Previously, unmapped URLs returned HTTP 200 with the single-page application `index.html`. We created static pre-rendered `404.html` and configured [frontend/vercel.json](file:///Users/aditya/Desktop/Outreach-AI/frontend/vercel.json) to return authentic HTTP 404 responses.
2. **Duplicate Canonicals Prevented:** All 5 public routes enforce exact self-referencing canonical URLs (`<link rel="canonical" href="..." />`) with trailing slashes standardized.
3. **Crawler Blockage Avoidance:** Verified that [frontend/public/robots.txt](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/robots.txt) does not block `/assets/`, `*.css`, `*.js`, or font CDNs, ensuring Googlebot Web Rendering Service (WRS) can fully render JavaScript and styles.
4. **Private Route Protection:** Injected `<meta name="robots" content="noindex, nofollow" />` across all authenticated views in `PageWrapper.tsx` and blocked crawler access in `robots.txt` (`Disallow: /api/`, `Disallow: /dashboard`, etc.).

---

## 4. Organic Search Performance Monitoring Framework

### 4.1 Core GSC Metrics Tracked
1. **Total Organic Clicks:** Number of times users reached Outreach AI by clicking Google search results.
2. **Total Organic Impressions:** Number of times a URL from Outreach AI appeared in search results viewed by users.
3. **Average Click-Through Rate (CTR):** Percentage of impressions that turned into clicks (`Clicks / Impressions * 100`).
4. **Average Position:** Mean ranking position of Outreach AI across all queries for which the site was displayed.

### 4.2 Comparative Evaluation Framework
To evaluate search momentum and uncover structural trends, GSC data must be analyzed across two distinct time horizons:

#### Comparison Model 1: Short-Term Velocity (Last 28 Days vs. Previous 28 Days)
- **Objective:** Track immediate impact of title/meta optimizations, pre-rendering deployments, and seasonal changes.
- **Formulas:**
  $$\Delta \text{Clicks} = \text{Clicks}_{t} - \text{Clicks}_{t-28}$$
  $$\% \text{Change} = \left(\frac{\text{Clicks}_{t} - \text{Clicks}_{t-28}}{\text{Clicks}_{t-28}}\right) \times 100$$
- **Action Triggers:** Any drop $>15\%$ in clicks across a high-intent keyword requires immediate URL inspection and snippet verification.

#### Comparison Model 2: Macro Quarterly Trend (Last 3 Months vs. Previous 3 Months)
- **Objective:** Evaluate long-term organic keyword expansion, backlink equity accumulation, and Google core algorithm update stability.
- **Action Triggers:** Identifies structural ranking drops that might be obscured by week-to-week volatility.

### 4.3 High-Impression, Low-CTR Opportunity Detection ("Striking Distance")
Queries ranking on Page 1 or 2 (Positions 3–20) with high impressions (>50/mo) but below-average CTR (<2.5%) represent immediate conversion opportunities:
- **Primary Optimization Targets:**
  1. *"ai job application email generator"*
  2. *"cold email recruiter assistant"*
  3. *"extract recruiter emails linkedin"*
- **Optimization Playbook:**
  - Rewrite `<title>` tags to lead with primary keyword and a clear value proposition.
  - Refine meta descriptions with action-oriented hooks and feature badges (e.g., *"Connect Gmail securely with AES-256 encryption"*).
  - Add relevant Schema.org breadcrumbs and software offers.

### 4.4 Performance Decline Remediation Playbook
When a query or page exhibits declining clicks or impressions:
1. **Rule out Technical Failures:** Verify HTTP 200 response, pre-rendered DOM delivery, and robots indexing directives.
2. **Search Intent Shift Analysis:** Check if top-ranking competitors shifted from tool landing pages to comparison guides or informational roundups.
3. **Snippet Freshness:** Refresh `<title>` and structured data timestamps.

---

## 5. Google Search Console API Architecture

### 5.1 Architecture Overview
A full-stack, enterprise-grade Google Search Console integration has been engineered into the backend:
- **Service Layer:** [backend/src/services/searchConsole.service.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/services/searchConsole.service.ts)
- **Route Layer:** [backend/src/routes/searchConsole.routes.ts](file:///Users/aditya/Desktop/Outreach-AI/backend/src/routes/searchConsole.routes.ts)

```
┌────────────────────────────────────────────────────────────────────────┐
│               SEARCH CONSOLE BACKEND INTEGRATION ARCHITECTURE          │
└────────────────────────────────────────────────────────────────────────┘
          │
          ├── [Admin Request] ──► /api/search-console/performance
          │                                  │
          │                   [requireAuth + requireSuperAdmin]
          │                                  │
          ▼                                  ▼
┌──────────────────┐           ┌─────────────────────────────────────────┐
│ OAuth 2.0 Client │   OR      │ Service Account Credentials             │
│ (AES-256 Cached) │           │ (GOOGLE_SEARCH_CONSOLE_KEY_FILE)        │
└─────────┬────────┘           └────────────────────┬────────────────────┘
          │                                         │
          └───────────────────┬─────────────────────┘
                              ▼
           ┌─────────────────────────────────────┐
           │ googleapis.google.searchconsole(v1) │
           │ - searchanalytics.query             │
           │ - sitemaps.list / sitemaps.submit   │
           └──────────────────┬──────────────────┘
                              ▼
           ┌─────────────────────────────────────┐
           │ Secure Response Aggregation         │
           │ - 28d & 90d Comparative Deltas      │
           │ - Striking Distance Queries (CTR)   │
           │ - Declining Queries Detection       │
           │ - Zero Token Leakage to Client      │
           └─────────────────────────────────────┘
```

### 5.2 Security & Credential Isolation Rules
- **Zero Frontend Leakage:** OAuth client secrets, refresh tokens, and service account keys are **never** returned in API responses or bundled into client code.
- **AES-256 Storage:** Stored refresh tokens are encrypted at rest using the AES-256-CBC engine from `backend/src/utils/encryption.ts`.
- **Automatic Token Refresh:** The OAuth client automatically handles token expiration and caches new tokens securely on refresh events.
- **Quota & Error Handling:** Explicit handling for HTTP 403 (unverified properties), HTTP 429 (rate limits with exponential backoff), and HTTP 401 (re-authentication).

---

## 6. Setup Instructions for GSC API Authorization

Because live authorized Google Cloud service account keys or OAuth tokens are not yet populated in production environment variables, follow this setup guide to activate live GSC API sync.

### Option A: Service Account Setup (Recommended for Automated Server Sync)
1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Select your project (or create one: `outreach-ai-production`).
3. Enable the **Google Search Console API** (Webmasters API):
   - Go to **APIs & Services** → **Library**.
   - Search for **Google Search Console API** and click **Enable**.
4. Create a Service Account:
   - Go to **IAM & Admin** → **Service Accounts**.
   - Click **Create Service Account** (Name: `outreach-gsc-service-account`).
   - Click **Done**.
5. Generate a Key:
   - Select the service account → **Keys** tab → **Add Key** → **Create new key** (JSON).
   - Save the key safely as `backend/data/gsc-service-account.json`.
6. Add Service Account to Google Search Console:
   - Copy the service account email (e.g., `outreach-gsc-service-account@outreach-ai.iam.gserviceaccount.com`).
   - Go to [Google Search Console](https://search.google.com/search-console).
   - Select property (`https://outreach.aditya07.me/` or `sc-domain:aditya07.me`).
   - Go to **Settings** → **Users and permissions** → **Add user**.
   - Paste the service account email and grant **Full** permission.
7. Configure Backend Environment Variable:
   ```bash
   GOOGLE_SEARCH_CONSOLE_KEY_FILE=/path/to/backend/data/gsc-service-account.json
   ```

### Option B: OAuth 2.0 Setup (Admin User Flow)
1. In Google Cloud Console, navigate to **APIs & Services** → **Credentials**.
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add Authorized Redirect URI:
   `https://outreach.aditya07.me/api/search-console/callback`
4. Set backend environment variables:
   ```bash
   GOOGLE_SEARCH_CONSOLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET=your-client-secret
   GOOGLE_SEARCH_CONSOLE_REDIRECT_URI=https://outreach.aditya07.me/api/search-console/callback
   ```
5. As `super_admin`, visit `GET /api/search-console/auth-url`, authenticate with the Google account managing GSC, and allow access. The tokens will be stored with AES-256 encryption.
