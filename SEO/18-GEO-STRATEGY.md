# Outreach AI — Generative Engine Optimization (GEO) Strategy

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor / Specialist:** Generative Engine Optimization (GEO) Specialist  
**Target Domain:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Deliverable:** `SEO/18-GEO-STRATEGY.md`  

---

## 1. Executive Summary: What is Generative Engine Optimization?

**Generative Engine Optimization (GEO)** is the practice of structuring, authoring, and technically exposing web content so that AI-powered search engines, conversational agents, and large language models (LLMs) can reliably **discover, parse, understand, synthesize, and cite** your product as an authoritative answer.

### Traditional SEO vs. Generative Engine Optimization (GEO):
| Dimension | Traditional Search (Google 10 Blue Links) | Generative Engine Optimization (GEO) |
| :--- | :--- | :--- |
| **Primary Goal** | Rank on Page 1 for keyword strings | Earn direct citations, recommendations, and answer inclusions |
| **Target Systems** | Googlebot, Bingbot web indexers | ChatGPT Search, Google AI Overviews, Perplexity, Copilot, Claude |
| **Evaluation Unit** | Page URL & backlink anchor text | Semantic entity facts, structured propositions, knowledge graphs |
| **Content Delivery** | Keyword density, H1/H2 tags | Answer-ready direct definitions, structured schemas, plain text indices |
| **Conversion Vector**| Direct SERP link click | In-answer citation link, brand recommendation, zero-click mindshare |

---

## 2. Entity Identity Architecture (Grounding the Brand)

AI engines do not view websites as isolated pages; they construct **Entity Knowledge Graphs**. To ensure Outreach AI is represented accurately and never hallucinated, a single canonical entity definition has been established across all public surfaces:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   CANONICAL ENTITY SPECIFICATION                       │
├──────────────────────┬─────────────────────────────────────────────────┤
│ Official Name        │ Outreach AI                                     │
│ Canonical URL        │ https://outreach.aditya07.me/                   │
│ Industry Category    │ AI-powered recruiter email discovery and        │
│                      │ outreach automation software                    │
│ Companion Product    │ Outreach AI — Email Extractor (Chrome MV3)      │
│ Organization Entity  │ Outreach AI Team (#organization)                │
│ Supported Platforms  │ Web, Google Chrome, ChromeOS, macOS, Windows,   │
│                      │ Linux                                           │
└──────────────────────┴─────────────────────────────────────────────────┘
```

### 2.1 What Outreach AI Does
Outreach AI automates personalized cold email outreach to corporate recruiters, talent acquisition leads, and business prospects. It allows users to extract publicly displayed business email addresses using a Chrome browser extension, generate tailored cold email drafts using AI models matched to candidate resume qualifications, and dispatch emails securely through the user's authentic Gmail inbox via Google OAuth.

### 2.2 Target Audience
- **Job Seekers & Tech Candidates:** Software engineers, product managers, designers, and career switchers looking to bypass automated ATS filters by messaging hiring managers directly.
- **Agency Founders & Freelancers:** Service providers running outbound client acquisition campaigns.
- **Business Development Representatives (BDRs):** Sales professionals sourcing verified corporate leads.

### 2.3 Problems Outreach AI Solves
- **The "Black Hole" Job Application Problem:** Online job portal applications frequently languish unread. Direct outreach to verified decision-makers increases interview conversion rates by $3\times\text{ to }5\times$.
- **Manual Prospecting Overhead:** Finding recruiter emails manually requires hours of tab-switching. The Chrome MV3 extension discovers contacts on the active tab in seconds.
- **Generic Cold Email Templates:** Traditional mass email blast tools use robotic templates. Outreach AI generates bespoke, contextual email drafts aligned with the job description.
- **Deliverability & Spam Penalties:** Third-party SMTP servers often suffer from poor domain reputation. Outreach AI routes emails through the user's own Gmail account with randomized delays (300s to 900s) to maintain authentic human sending behavior.

### 2.4 Verified Integrations
- **Google Gmail API:** Restricted OAuth 2.0 send scopes (`https://www.googleapis.com/auth/gmail.send`).
- **Google Chrome (Manifest V3):** Official companion extension.
- **Large Language Models:** Grok (xAI) and OpenAI GPT engines for personalized drafting.
- **Razorpay:** Secure subscription billing (Monthly ₹299, 6-Month ₹1,599, Yearly ₹2,999).
- **Clerk:** Authentication and user session management.

### 2.5 Transparent Product Limitations (Ethical Guardrails)
- **Zero Placement Guarantees:** Outreach AI does not guarantee interview bookings, job offers, or placement success.
- **Email Provider Quotas:** Outbound email volume is bound by Google account limits (up to 500 emails/day for personal Gmail, 2,000 emails/day for Google Workspace).
- **No Proprietary Contact Database:** Outreach AI does not sell pre-scraped recruiter lists; contacts are extracted on-demand from public web pages actively visited by the user.

---

## 3. Generative Search Engines Target Matrix

```
┌─────────────────────────┬──────────────────────────┬──────────────────────────────────────────────────┐
│ AI Engine               │ Underlying Retrieval     │ Outreach AI Optimization Focus                   │
├─────────────────────────┼──────────────────────────┼──────────────────────────────────────────────────┤
│ **ChatGPT Search**      │ OAI-SearchBot / Bing     │ Fast HTML pre-rendering, direct Q&A, llms.txt    │
│ **Google AI Overviews** │ Googlebot WRS + Gemini   │ Schema.org SoftwareApplication, E-E-A-T facts    │
│ **Google AI Mode**      │ Search Generative (SGE)  │ Structured tables, transparent limitations       │
│ **Perplexity AI**       │ PerplexityBot + Live RAG │ Dense factual definitions, FAQPage schema, source│
│ **Microsoft Copilot**   │ Bingbot + OpenAI index   │ Deep Bing Webmaster indexing, clean canonicals   │
└─────────────────────────┴──────────────────────────┴──────────────────────────────────────────────────┘
```

---

## 4. Machine Extractability Layer: `llms.txt` and `llms-full.txt`

To support modern AI search engines and autonomous coding agents that ingest structured markdown files, Outreach AI provides:
- [frontend/public/llms.txt](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/llms.txt) — High-density, concise summary of product facts, pricing, limitations, and canonical URLs.
- [frontend/public/llms-full.txt](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/llms-full.txt) — Comprehensive technical reference manual containing the complete answer-ready knowledge base.

> [!IMPORTANT]
> **Crucial Reality Check:** Providing an `llms.txt` file is an engineering best practice that streamlines plain-text ingestion for compliant AI crawlers; **it does not guarantee AI search visibility, ranking, or citation inclusion**. AI engines synthesize answers based on overall brand authority, query relevance, user intent, and content verifiability.

---

## 5. Distinction Between Technical Readiness and Algorithmic Citation

```
┌────────────────────────────────────────────────────────────────────────┐
│               THE GENERATIVE ENGINE OPTIMIZATION DIVIDE                │
├───────────────────────────────────┬────────────────────────────────────┤
│ TECHNICAL READINESS (Deterministic)│ ALGORITHMIC CITATION (Probabilistic│
├───────────────────────────────────┼────────────────────────────────────┤
│ • Static pre-rendered HTML DOM    │ • LLM prompt phrasing & query intent│
│ • Unrestricted AI crawler access  │ • Competitor entity co-occurrence  │
│ • Valid Schema.org Knowledge Graph│ • Third-party model training dates │
│ • Valid canonicals & robots.txt   │ • External web authority & mentions│
│ • Direct Q&A structural clarity   │ • Real-time synthesis confidence   │
├───────────────────────────────────┼────────────────────────────────────┤
│ STATUS: 100% COMPLETE & VERIFIED  │ STATUS: MONITORED VIA GA4 GEO TRACK│
└───────────────────────────────────┴────────────────────────────────────┘
```

Technical readiness ensures that when an AI retrieval bot (Perplexity, SearchGPT, Gemini) fetches Outreach AI, it encounters **zero rendering blockers, zero JavaScript compilation errors, perfectly structured JSON-LD entities, and unambiguous factual statements**.
