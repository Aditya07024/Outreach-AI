# Outreach AI — Search Performance & Growth Plan (90-Day Organic Roadmap)

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor / SEO Data Analyst:** Senior Technical SEO Specialist & Growth Strategist  
**Target Domain:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Deliverable:** `SEO/14-SEARCH-PERFORMANCE-PLAN.md`  

---

## 1. Executive Summary & Strategic Objectives

With technical SEO, pre-rendered static HTML, Schema.org entities, Google Search Console verification, and Google Analytics 4 tracking operational, Outreach AI is poised to transition from technical compliance to **aggressive organic search acquisition**.

### 90-Day Organic Growth Targets:
- **Indexation Rate:** 100% of canonical public pages indexed with 0 soft 404s.
- **Organic Impressions Growth:** +150% quarter-over-quarter across primary recruiter discovery and cold outreach clusters.
- **Target Average CTR:** Increase from benchmark (<1.5%) to **≥3.2%** across Top 20 ranking queries.
- **AI Referral Volume:** Generate ≥20% of net-new sign-ups from generative AI search engines (ChatGPT, Perplexity, Claude, Copilot).
- **Zero Technical Penalties:** Maintain a clean GSC security, manual actions, and mobile usability audit.

---

## 2. Organic Performance Evaluation & Cadence

To maintain data-driven accountability, performance data will be ingested and synthesized on three distinct intervals:

### 2.1 Daily Automated Health Checks
- **Automated Sitemaps & 5xx Monitor:** Ping `/health` and verify sitemap HTTP 200 delivery.
- **Security & Manual Actions:** Automated alerts via GSC webhook or daily check to ensure zero algorithmic manual penalties.

### 2.2 Weekly Search Analytics Review (Last 28 Days vs. Prior 28 Days)
- **Execution:** Query `/api/search-console/performance?period=28days`.
- **Focus Areas:**
  - Identifying **Striking Distance Queries** (Position 4–15 with impressions > 50).
  - Detecting abrupt CTR dips on top-impression URLs.
  - Reviewing AI referral sessions (`ai_referral_session` event in GA4).

### 2.3 Quarterly Macro Review (Last 3 Months vs. Prior 3 Months)
- **Execution:** Query `/api/search-console/performance?period=3months`.
- **Focus Areas:**
  - Measuring market share gains in the "AI Job Outreach" SaaS vertical.
  - Tracking conversion rates from organic search vs. AI search referrals.
  - Planning keyword cluster expansion based on long-tail user queries.

---

## 3. High-Impression, Low-CTR Optimization Playbook

When a page or query exhibits high impressions but low CTR, searchers see Outreach AI on Google but choose competitor snippets. Apply the following remediation protocol:

```
┌────────────────────────────────────────────────────────────────────────┐
│               HIGH-IMPRESSION, LOW-CTR REMEDIATION WORKFLOW            │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
       ┌──────────────────────────────────────────────────────────┐
       │ Step 1: Query & SERP Feature Diagnosis                   │
       │ - Does the query trigger AI Overviews (SGE)?             │
       │ - Does the query trigger Video Carousels or Ads?         │
       │ - What exact search intent dominates the top 3 spots?    │
       └────────────────────────────┬─────────────────────────────┘
                                    │
                                    ▼
       ┌──────────────────────────────────────────────────────────┐
       │ Step 2: Title Tag (<title>) Refactoring                  │
       │ - Move target keyword to first 30 characters.            │
       │ - Inject differentiator: "Chrome MV3", "Gmail OAuth".    │
       │ - Add outcome bracket: "[Automate Cold Emails]".         │
       └────────────────────────────┬─────────────────────────────┘
                                    │
                                    ▼
       ┌──────────────────────────────────────────────────────────┐
       │ Step 3: Meta Description & Rich Snippet Enhancement      │
       │ - Add verified price anchor ("Plans from ₹299/mo").      │
       │ - Add security assurance ("Bank-grade AES-256 tokens").  │
       │ - Verify Breadcrumbs Schema renders cleanly in SERP.     │
       └────────────────────────────┬─────────────────────────────┘
                                    │
                                    ▼
       ┌──────────────────────────────────────────────────────────┐
       │ Step 4: Re-Fetch & Measure (14-Day Evaluation Window)     │
       │ - Request re-indexing in GSC URL Inspection Tool.        │
       │ - Track CTR delta in `/api/search-console/performance`.  │
       └──────────────────────────────────────────────────────────┘
```

---

## 4. Declining Query & Page Remediation Playbook

If a query experiences a drop in clicks or impressions over a 28-day window:

### Step 1: Technical & Crawling Audit
- Inspect the affected URL using Google Search Console URL Inspection.
- Confirm Googlebot can fetch all CSS and JavaScript resources without robots.txt errors.
- Verify canonical tag has not mutated and the pre-rendered HTML has 100% content parity with client React rendering.

### Step 2: Competitor SERP Dissection
- Run an incognito search for the declining keyword.
- Identify what competitors changed:
  - Did competitor pages add interactive calculators or demo videos?
  - Did competitor content update for 2026 hiring trends?
- Update Outreach AI landing page sections to surpass competitor depth without keyword stuffing.

### Step 3: Refresh Structured Data & Timestamps
- Update `dateModified` in structured data to indicate recent product updates.
- Submit updated page URL for fast re-crawl.

---

## 5. Generative Engine Optimization (GEO) Strategy

Traditional SEO optimizes for keyword rank; **GEO optimizes for AI model citation, recommendation, and retrieval**.

### 5.1 Citation Vectors for Large Language Models
AI search engines (Perplexity, ChatGPT Search, Claude, Copilot) prioritize sources that provide:
1. **Direct, Authoritative Answers:** Concise Q&A structures formatted in clean HTML headings (`<h3>Question</h3><p>Answer</p>`) and `FAQPage` JSON-LD.
2. **Transparent Technical Disclosures:** Clear documentation of limitations (e.g. Gmail sending quotas, supported PDF sizes, OAuth scope disclosures).
3. **Structured Entity Identity:** Unambiguous `Organization` and `SoftwareApplication` Schema.org graphs that link the website to the official Chrome Web Store listing and GitHub repository.

### 5.2 GEO Action Roadmap:
| Initiative | Implementation Target | Expected Outcome |
| :--- | :--- | :--- |
| **Q&A Content Ingestion** | `/support` FAQ section | Direct inclusion in Perplexity & ChatGPT answer boxes |
| **Chrome Extension Cross-Linking** | Link CWS listing to domain and domain back to CWS | Verifies developer legitimacy in Google Knowledge Graph |
| **Technical Disclosure Publishing** | Add "Email Deliverability & Gmail API Compliance" guide | Establishes domain as primary authority on safe cold outreach |

---

## 6. Execution Roadmap (90-Day Timeline)

```
┌────────────────────────────────────────────────────────────────────────┐
│                        90-DAY ORGANIC MILESTONES                       │
├─────────────────┬──────────────────────────────────────────────────────┤
│ Phase 1 (Days 1–30)   │ • Deploy pre-rendering, metadata & GA4 tracking│
│ Technical Stability   │ • Submit sitemap.xml in Google Search Console  │
│ & Baseline Indexing   │ • Verify 100% indexing of 5 public routes      │
│                       │ • Activate daily GSC & GA4 health monitors     │
├─────────────────┼──────────────────────────────────────────────────────┤
│ Phase 2 (Days 31–60)  │ • First 28-day comparative GSC performance run │
│ Snippet Optimization  │ • Identify striking distance queries (CTR <2%) │
│ & GEO Tuning          │ • Optimize Title/Meta for top 10 search terms  │
│                       │ • Monitor incoming AI referral conversions     │
├─────────────────┼──────────────────────────────────────────────────────┤
│ Phase 3 (Days 61–90)  │ • Full 90-day macro comparative audit          │
│ Content Scaling       │ • Publish authoritative recruiter outreach     │
│ & Conversion Lift     │   guides based on discovered high-value queries│
│                       │ • Evaluate organic MRR growth in GA4           │
└─────────────────┴──────────────────────────────────────────────────────┘
```
