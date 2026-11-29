# Outreach AI — AI Crawler Access & Indexing Policy

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor / Policy Author:** Technical SEO & GEO Systems Architect  
**Target Domain:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Deliverable:** `SEO/19-AI-CRAWLER-POLICY.md`  
**Configuration File:** [frontend/public/robots.txt](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/robots.txt)  

---

## 1. Executive Summary & Policy Philosophy

The landscape of web crawlers has divided into three distinct operational categories:
1. **Search & Real-Time Retrieval Bots:** Crawlers that index pages to answer live user queries with citation links (e.g., ChatGPT Search, Perplexity, Claude Search).
2. **User-Triggered Fetchers:** Bots that fetch a specific URL on behalf of an active conversational user (e.g., a user pasting `outreach.aditya07.me` into a ChatGPT prompt asking for a summary).
3. **Foundation Model Training Scrapers:** Bots that mass-harvest web content to train offline neural network weights without driving direct search traffic or attribution.

### Core Policy Decisions:
- ✅ **ALLOW Search & Real-Time Retrieval Bots:** Ensures Outreach AI is indexed, cited, and recommended in AI answer engines.
- ✅ **ALLOW User-Triggered Crawlers:** Ensures prospective customers can paste Outreach AI URLs into ChatGPT or Claude and receive accurate summaries.
- ⛔ **DISALLOW Offline Training Scrapers:** Prevents bulk uncredited harvesting of proprietary product copy and data while preserving search visibility.
- 🛡️ **PROTECT Private User Spaces:** Disallows `/dashboard`, `/admin-portal`, `/api/`, and `/resumes` across **all** crawlers without exception.

---

## 2. Crawler Taxonomy & Directives Matrix

```
┌──────────────────────────┬─────────────────────────────┬──────────────┬────────────────────────────────────────────────────────┐
│ Crawler User-Agent       │ Organization / Product      │ Access Status│ Technical Role & Justification                         │
├──────────────────────────┼─────────────────────────────┼──────────────┼────────────────────────────────────────────────────────┤
│ **Googlebot**            │ Google Search / AI Overviews│ ✅ ALLOWED   │ Primary traditional web search & Gemini AI Overviews   │
│ **Bingbot**              │ Microsoft Bing / Copilot    │ ✅ ALLOWED   │ Powers Microsoft Copilot, DuckDuckGo, Yahoo! search    │
│ **OAI-SearchBot**        │ OpenAI (ChatGPT Search)     │ ✅ ALLOWED   │ Powers live web search citations in ChatGPT Search     │
│ **ChatGPT-User**         │ OpenAI (Conversational App) │ ✅ ALLOWED   │ Fetches URLs directly requested by active ChatGPT users│
│ **Claude-SearchBot**     │ Anthropic (Claude Search)   │ ✅ ALLOWED   │ Powers real-time search citations in Claude chat       │
│ **Claude-User**          │ Anthropic (Claude App)      │ ✅ ALLOWED   │ User-initiated URL inspections in Claude               │
│ **PerplexityBot**        │ Perplexity AI               │ ✅ ALLOWED   │ Core indexer for Perplexity conversational answers      │
│ **Perplexity-User**      │ Perplexity AI               │ ✅ ALLOWED   │ Live RAG query fetcher for interactive searches        │
│ **Meta-WebIndexer**      │ Meta (Meta AI Search)       │ ✅ ALLOWED   │ Real-time search indexer for Meta AI                   │
├──────────────────────────┼─────────────────────────────┼──────────────┼────────────────────────────────────────────────────────┤
│ **GPTBot**               │ OpenAI Model Training       │ ⛔ BLOCKED   │ Bulk pre-training scraper for future foundation models │
│ **ClaudeBot**            │ Anthropic Model Training    │ ⛔ BLOCKED   │ Offline model pre-training scraper                     │
│ **CCBot**                │ Common Crawl Foundation     │ ⛔ BLOCKED   │ Bulk dataset scraper used across multiple AI labs      │
│ **Bytespider**           │ ByteDance (TikTok/Doubao)   │ ⛔ BLOCKED   │ Aggressive training scraper with high server overhead  │
│ **Google-Extended**      │ Google AI Training          │ ⛔ BLOCKED   │ Opt-out for Gemini/Vertex foundation model training    │
│ **Applebot-Extended**    │ Apple Intelligence Training │ ⛔ BLOCKED   │ Opt-out for Apple foundation model training            │
│ **Meta-ExternalAgent**   │ Meta Training Scraper       │ ⛔ BLOCKED   │ Opt-out for Llama foundation model training            │
└──────────────────────────┴─────────────────────────────┴──────────────┴────────────────────────────────────────────────────────┘
```

---

## 3. Emerging Machine Standards & Signals

To supplement standard RFC 9309 `User-agent` blocks, Outreach AI implements emerging machine-readable rights reservation standards:

### 3.1 Content-Signal Header
Declared in [frontend/public/robots.txt](file:///Users/aditya/Desktop/Outreach-AI/frontend/public/robots.txt):
```http
Content-Signal: search=yes, ai-input=yes, ai-train=no
```
- `search=yes`: Explicitly grants search engines permission to crawl and index for retrieval results.
- `ai-input=yes`: Permits AI systems to ingest content as grounded input for user-prompted queries and citations.
- `ai-train=no`: Signals machine-readable copyright reservation against foundation model pre-training.

### 3.2 IETF AIPREF Training Preference Signal
```robots
User-agent: __usage_ai-training
Disallow: /
```
- Standardized directive monitored by modern AI consortiums (including Anthropic and Google) to respect site-wide training opt-outs without impacting search crawling.

---

## 4. Crawling Safeguards & Asset Protection

A frequent technical error in aggressive AI-blocking robots.txt configurations is accidentally disallowing critical rendering assets.

### Outreach AI Verification Checks:
1. **Critical Assets Explicitly Permitted:**
   ```robots
   Allow: /assets/
   Allow: /*.css$
   Allow: /*.js$
   Allow: /*.png$
   Allow: /*.jpg$
   Allow: /*.jpeg$
   Allow: /*.svg$
   Allow: /*.webp$
   Allow: /*.ico$
   ```
2. **Private Workspace Disallowed:**
   Every single allowed crawler block explicitly replicates:
   ```robots
   Disallow: /dashboard
   Disallow: /admin-portal
   Disallow: /api/
   ```
3. **Authentication Isolation:**
   Crawler access to `/api/` is completely prohibited, preventing crawler resource consumption on backend endpoints or unauthorized attempts to inspect private campaign data.
