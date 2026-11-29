# SEO audit — http://localhost:4175

_Generated 2026-11-28T12:56:19.524Z · 14 pages fetched, full sitemap coverage · seo-audit 2.2.1_

## SEO Score: 98/100 (14 pages fetched, full sitemap coverage)

14 pages scored · 0 capped at 60 by a P1 · site-level penalty 0.

| Severity | Count | Meaning |
|---|---:|---|
| P1 | 0 | Crawl or index blocker — the page may not be indexed at all |
| P2 | 0 | Indexed but misrepresented |
| P3 | 14 | Hygiene |

### Where the points went (`docs/11` rows)

| Category | P1 | P2 | P3 | ≈ points lost |
|---|---:|---:|---:|---:|
| Indexability & crawl foundation | 0 | 0 | 14 | 2 |
| Rendering & mobile parity | 0 | 0 | 0 | 0 |
| Structured data | 0 | 0 | 0 | 0 |
| Metadata quality | 0 | 0 | 0 | 0 |
| Internationalization | 0 | 0 | 0 | 0 |
| Headings, semantics & links | 0 | 0 | 0 | 0 |
| Images | 0 | 0 | 0 | 0 |

Core Web Vitals are not in this number: they come from CrUX field data, not from fetching a page (`docs/05`).

## GEO Score: 95/100 (provisional — automated)

| Category | Points | / Max | Basis |
|---|---:|---:|---|
| AI crawler configuration | 20 | 20 | Content-Signal: search=yes, ai-input=yes, ai-train=no |
| Extractable rendering | 20 | 20 | 14/14 pages carry their own subject in the raw HTML |
| Extractable content structure _(heuristic)_ | 10 | 15 | 9/14 pages have ≥2 h2/h3 and a list or table (heuristic — whether sections lead with a direct answer needs a reader) |
| Entity authority | 20 | 20 | homepage: Organization entity, 3 sameAs link(s), WebSite node — About page and author bylines still need a human check |
| Classic-SEO prerequisite | 15 | 15 | round(SEO Score 98 × 0.15) |
| No wasted/counterproductive GEO effort _(heuristic)_ | 10 | 10 | not measurable by fetching pages — awarded provisionally; verify no unsourced 'AI SEO' tactics were shipped |

Caveat: these are technical SEO/GEO readiness scores, not a ranking or traffic guarantee. Off-page factors — backlinks, content quality, competition — are out of scope and are not measured here.

## Crawler access (robots.txt, resolved per RFC 9309)

| Crawler | Kind | Used by | Homepage | Rule group |
|---|---|---|---|---|
| Googlebot | Search engine | Google (and Brave, which follows Googlebot rules) | ✅ allowed | `googlebot` |
| Bingbot | Search engine | Bing, plus DuckDuckGo and Yahoo results (largely Bing-sourced) and Copilot answers built on Bing | ✅ allowed | `bingbot` |
| YandexBot | Search engine | Yandex | ✅ allowed | `*` |
| Applebot | Search engine | Apple — Siri, Spotlight, Safari Suggestions | ✅ allowed | `googlebot` |
| DuckDuckBot | Search engine | DuckDuckGo's own crawler | ✅ allowed | `*` |
| Baiduspider | Search engine | Baidu | ✅ allowed | `*` |
| Yeti | Search engine | Naver | ✅ allowed | `*` |
| SeznamBot | Search engine | Seznam | ✅ allowed | `*` |
| OAI-SearchBot | AI search / answers | ChatGPT search | ✅ allowed | `oai-searchbot` |
| ChatGPT-User | AI, user-triggered | ChatGPT, fetching on a user's request | ✅ allowed | `chatgpt-user` |
| GPTBot | AI training | OpenAI model training | ⛔ blocked | `gptbot` |
| Claude-SearchBot | AI search / answers | Claude search | ✅ allowed | `claude-searchbot` |
| Claude-User | AI, user-triggered | Claude, fetching on a user's request | ✅ allowed | `claude-user` |
| ClaudeBot | AI training | Anthropic model training | ⛔ blocked | `claudebot` |
| PerplexityBot | AI search / answers | Perplexity search index | ✅ allowed | `perplexitybot` |
| Perplexity-User | AI, user-triggered | Perplexity, fetching on a user's request | ✅ allowed | `perplexity-user` |
| Google-Extended | AI training | Gemini training & grounding (not Search) | ⛔ blocked | `google-extended` |
| Applebot-Extended | AI training | Apple model training (not Siri/Spotlight) | ⛔ blocked | `applebot-extended` |
| Meta-ExternalAgent | AI training | Meta model training | ⛔ blocked | `meta-externalagent` |
| Meta-WebIndexer | AI search / answers | Meta AI search results and citations | ✅ allowed | `meta-webindexer` |
| Meta-ExternalFetcher | AI, user-triggered | Meta AI, fetching on a user's request (may bypass robots.txt) | ✅ allowed | `*` |
| Amazonbot | AI training | Amazon products and services; may train Amazon AI models | ✅ allowed | `*` |
| Amzn-SearchBot | AI search / answers | Alexa and Amazon search experiences (not AI training) | ✅ allowed | `*` |
| Amzn-User | AI, user-triggered | Alexa, fetching on a user's request | ✅ allowed | `*` |
| CCBot | AI training | Common Crawl (feeds many models) | ⛔ blocked | `ccbot` |
| Bytespider | AI training | ByteDance model training | ⛔ blocked | `bytespider` |
| DuckAssistBot | AI search / answers | DuckDuckGo AI answers | ✅ allowed | `*` |
| MistralAI-User | AI, user-triggered | Mistral Vibe, fetching on a user's request | ✅ allowed | `*` |
| MistralAI-Index | AI search / answers | Mistral search index (not AI training) | ✅ allowed | `*` |
| MistralAI-Training | AI training | Mistral model training | ✅ allowed | `*` |

Allowing or blocking an AI crawler is a policy decision (`docs/10`), not a defect. Blocking a search engine is a defect unless someone decided it.

`Content-Signal: search=yes, ai-input=yes, ai-train=no`

## Findings

### P1 — blockers

None.

### P2 — misrepresentation

None.

### P3 — hygiene (14)

- **Canonical points elsewhere (https://outreach.aditya07.me/). Intentional for a variant; a bug if this page should stand on its own.**
  - `/`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/terms). Intentional for a variant; a bug if this page should stand on its own.**
  - `/terms`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/pricing). Intentional for a variant; a bug if this page should stand on its own.**
  - `/pricing`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/support). Intentional for a variant; a bug if this page should stand on its own.**
  - `/support`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/privacy). Intentional for a variant; a bug if this page should stand on its own.**
  - `/privacy`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/blog). Intentional for a variant; a bug if this page should stand on its own.**
  - `/blog`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/blog/how-to-find-recruiter-email-addresses). Intentional for a variant; a bug if this page should stand on its own.**
  - `/blog/how-to-find-recruiter-email-addresses`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/blog/personalized-job-application-emails). Intentional for a variant; a bug if this page should stand on its own.**
  - `/blog/personalized-job-application-emails`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/blog/automate-job-outreach-using-ai). Intentional for a variant; a bug if this page should stand on its own.**
  - `/blog/automate-job-outreach-using-ai`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/blog/ai-email-generator-vs-manual-writing). Intentional for a variant; a bug if this page should stand on its own.**
  - `/blog/ai-email-generator-vs-manual-writing`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/blog/recruiter-outreach-strategy-guide). Intentional for a variant; a bug if this page should stand on its own.**
  - `/blog/recruiter-outreach-strategy-guide`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/blog/how-to-write-email-to-recruiter-for-job). Intentional for a variant; a bug if this page should stand on its own.**
  - `/blog/how-to-write-email-to-recruiter-for-job`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/blog/common-mistakes-emailing-recruiters). Intentional for a variant; a bug if this page should stand on its own.**
  - `/blog/common-mistakes-emailing-recruiters`
  - Rule: `docs/01` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/blog/how-to-follow-up-with-recruiters). Intentional for a variant; a bug if this page should stand on its own.**
  - `/blog/how-to-follow-up-with-recruiters`
  - Rule: `docs/01` · Indexability & crawl foundation


## Pages fetched

- `/` — 200 — Outreach AI – AI Job Application & Recruiter Email Automation
- `/pricing` — 200 — Pricing Plans & Subscriptions | Outreach AI
- `/support` — 200 — Help Center & FAQ | Outreach AI
- `/privacy` — 200 — Privacy Policy & Google API Disclosure | Outreach AI
- `/terms` — 200 — Terms of Service & Usage Agreement | Outreach AI
- `/blog` — 200 — Recruiter Outreach, Cold Email & Career Guides | Outreach AI Blog
- `/blog/how-to-write-email-to-recruiter-for-job` — 200 — How to Write an Email to a Recruiter for a Job | Outreach AI Guide
- `/blog/how-to-find-recruiter-email-addresses` — 200 — How to Find Recruiter Email Addresses | Outreach AI Guide
- `/blog/personalized-job-application-emails` — 200 — How to Write Personalized Job Application Emails | Outreach AI
- `/blog/how-to-follow-up-with-recruiters` — 200 — How to Follow Up with Recruiters After Applying | Outreach AI
- `/blog/automate-job-outreach-using-ai` — 200 — How to Automate Job Outreach Using AI | Outreach AI Playbook
- `/blog/ai-email-generator-vs-manual-writing` — 200 — AI Email Generator vs Manual Email Writing | Outreach AI Comparison
- `/blog/recruiter-outreach-strategy-guide` — 200 — Recruiter Outreach Strategy Guide | Outreach AI Framework
- `/blog/common-mistakes-emailing-recruiters` — 200 — 7 Mistakes to Avoid When Emailing Recruiters | Outreach AI
