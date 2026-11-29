# Outreach AI — Long-Term Content Plan & Page Architecture

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor / Strategist:** SaaS SEO Strategist & Product Copywriter  
**Target Domain:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Deliverable:** `SEO/09-CONTENT-PLAN.md`

---

## 1. Content Architecture Principles

In accordance with Google's Helpful Content System (`docs/14`) and SaaS B2B/B2C best practices (`verticals/02`):

1. **Anti-Thin Content Gate:** Dedicated pages will **never** be generated for minor keyword permutations (e.g., creating separate thin pages for "recruiter email scraper" vs. "recruiter email extractor" vs. "recruiter email finder" is strictly banned). Such pages draw algorithmic spam flags and cannibalize rankings.
2. **The "Unique Intent" Test:** A dedicated page is justified only if it fulfills a distinct search intent that cannot be comprehensively answered on the homepage without overwhelming the conversion flow.
3. **Information Gain & E-E-A-T:** Every public document must provide real, actionable, technical information derived directly from the Outreach AI platform architecture.

---

## 2. Public Page Architecture Matrix

```
https://outreach.aditya07.me/
├── /                                   [CORE CONVERSION HUB]
│   Primary Target: "ai job outreach automation", "recruiter outreach automation"
│
├── /pricing                            [COMMERCIAL EVALUATION HUB]
│   Primary Target: "outreach ai pricing", "recruiter outreach software cost"
│
├── /support                            [HELP & TECHNICAL DOCUMENTATION HUB]
│   Primary Target: "gmail oauth cold email limits", "how to automate recruiter outreach"
│
├── /privacy & /terms                   [LEGAL & GOOGLE API COMPLIANCE]
│   Primary Target: "outreach ai privacy policy", "gmail api send scope disclosure"
│
└── [PHASED EXPANSION: HIGH-VALUE FEATURE HUBS]
    ├── /features/chrome-extension-email-extractor
    ├── /features/ai-recruiter-email-writer
    └── /features/gmail-oauth-outreach
```

---

## 3. Specifications for Current Core Pages

### 3.1 Homepage (`/`) — The Conversion & Brand Authority Hub
- **Primary Search Intent:** Commercial Investigation & Brand Discovery.
- **Core Keyword Targets:** `ai job outreach automation`, `recruiter outreach automation`, `ai job application email generator`.
- **Content Scope:** High-level product overview across all 11 sections defined in `SEO/08-LANDING-PAGE-OPTIMIZATION.md`.
- **Word Count Target:** 800 – 1,200 words of pre-rendered, semantic HTML.
- **Schema.org:** `WebSite`, `Organization` (with `sameAs` entity links), `SoftwareApplication`.

---

### 3.2 Pricing Page (`/pricing`) — The Commercial Intent Hub
- **Primary Search Intent:** Transactional & Commercial Decision.
- **Core Keyword Targets:** `outreach ai pricing`, `cold email software for job seekers cost`, `ai job application tool plans`.
- **Content Scope:**
  - Transparent pricing cards for Monthly (₹299), 6-Month (₹1,599), and Yearly (₹2,999).
  - Detailed feature comparison matrix (`<table>`) evaluating contact imports, AI generations, delay timers, and support priority.
  - Billing FAQ addressing refunds, payment processing via Razorpay/Stripe, and plan upgrades.
- **Word Count Target:** 450 – 700 words.
- **Schema.org:** `BreadcrumbList`, `Product` with `Offer` catalog.

---

### 3.3 Support & Knowledge Hub (`/support`) — The Technical Trust Hub
- **Primary Search Intent:** Informational & Operational.
- **Core Keyword Targets:** `outreach ai support`, `gmail oauth restricted sending limits`, `pdf resume format for cold email`.
- **Content Scope:**
  - Interactive FAQ categorized into General, Gmail OAuth, AI Personalization, and Billing.
  - Direct ticket submission form with client-side validation.
  - Clear explanations of Google daily sending quotas (500 personal / 2000 Google Workspace).
- **Word Count Target:** 600 – 900 words.
- **Schema.org:** `BreadcrumbList`, `FAQPage`.

---

### 3.4 Legal & Compliance Pages (`/privacy` & `/terms`)
- **Primary Search Intent:** Trust Verification & Google API Review Compliance.
- **Core Keyword Targets:** `outreach ai privacy policy`, `outreach ai terms of service`.
- **Content Scope:**
  - Dedicated section on Google User Data disclosing `https://www.googleapis.com/auth/gmail.send`.
  - Explanations of AES-256-CBC token encryption and local database token wiping on disconnect.
  - Acceptable use policies prohibiting unsolicited bulk spam.
- **Word Count Target:** 500 – 800 words per page.
- **Schema.org:** `BreadcrumbList`, `WebPage`.

---

## 4. Specifications for Phased Feature Hubs (Future Additions)

*Note: These pages should only be created when deep technical guides and documentation are prepared.*

### Hub 1: Chrome Extension Recruiter Email Extractor
- **URL:** `/features/chrome-extension-email-extractor`
- **Primary Intent:** Users seeking a specialized browser tool to collect emails from LinkedIn and career pages.
- **Unique Content:**
  - Detailed breakdown of the 10 extraction heuristics (DOM scanning, regex, mailto extraction, MutationObserver).
  - Noise rejection algorithm (how fake/test emails are excluded).
  - Security model: Why Manifest V3 guarantees safety without accessing browser browsing history.
  - Direct link to the Chrome Web Store listing.

### Hub 2: AI Recruiter Email Generation Engine
- **URL:** `/features/ai-recruiter-email-writer`
- **Primary Intent:** Users seeking advice and software to draft cold emails that recruiters actually answer.
- **Unique Content:**
  - Explanation of candidate profile parameters (technical skills, portfolio, GitHub, internships).
  - Grok and OpenAI prompt construction principles (keeping body under 180 words, confident warm tone).
  - Side-by-side examples: Generic ATS Cover Letter vs. Precision Outreach AI Cold Email.

### Hub 3: Gmail OAuth & Safe Outbox Queue Architecture
- **URL:** `/features/gmail-oauth-outreach`
- **Primary Intent:** Users concerned about email deliverability, spam filters, and account security.
- **Unique Content:**
  - Why standard SMTP marketing tools get personal accounts blacklisted.
  - How Outreach AI uses Google's official OAuth API to send legitimate personal emails.
  - The mathematics of safe sending: randomized delays (300s–900s), warmup curves, and daily caps.

---

## 5. Editorial Voice & E-E-A-T Guidelines

To maintain trust with both technical job seekers and search engine evaluators:

1. **Engineering-Minded & Pragmatic:** Write with the precision of a software engineer. Avoid hyperbolic marketing jargon like "magical AI" or "effortless career success."
2. **Transparent Limitations:** Clearly state what the platform does not do. We do not guarantee jobs; we provide automated outreach tooling.
3. **Direct-Answer Section Openers (GEO):** The first sentence under any `<h2>` or `<h3>` must directly answer the section title in plain, standalone English so AI answer engines can quote it out of context.
4. **Maintenance Cadence:** Quarterly review of:
   - Google Search Central AI feature documentation.
   - Google Workspace / Gmail API quota updates.
   - Chrome Web Store Developer Program policies.
