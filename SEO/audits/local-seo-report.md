# SEO audit — http://localhost:3333

_Generated 2026-11-28T12:02:17.539Z · 1 pages fetched, full sitemap coverage · seo-audit 2.2.1_

## SEO Score: 90/100 (1 pages fetched, full sitemap coverage)

1 pages scored · 0 capped at 60 by a P1 · site-level penalty 6.

| Severity | Count | Meaning |
|---|---:|---|
| P1 | 0 | Crawl or index blocker — the page may not be indexed at all |
| P2 | 1 | Indexed but misrepresented |
| P3 | 3 | Hygiene |

### Where the points went (`docs/11` rows)

| Category | P1 | P2 | P3 | ≈ points lost |
|---|---:|---:|---:|---:|
| Indexability & crawl foundation | 0 | 1 | 2 | 8 |
| Rendering & mobile parity | 0 | 0 | 0 | 0 |
| Structured data | 0 | 0 | 1 | 2 |
| Metadata quality | 0 | 0 | 0 | 0 |
| Internationalization | 0 | 0 | 0 | 0 |
| Headings, semantics & links | 0 | 0 | 0 | 0 |
| Images | 0 | 0 | 0 | 0 |

Core Web Vitals are not in this number: they come from CrUX field data, not from fetching a page (`docs/05`).

## GEO Score: 84/100 (provisional — automated)

| Category | Points | / Max | Basis |
|---|---:|---:|---|
| AI crawler configuration | 20 | 20 | Content-Signal: search=yes, ai-input=yes, ai-train=no |
| Extractable rendering | 20 | 20 | 1/1 pages carry their own subject in the raw HTML |
| Extractable content structure _(heuristic)_ | 0 | 15 | 0/1 pages have ≥2 h2/h3 and a list or table (heuristic — whether sections lead with a direct answer needs a reader) |
| Entity authority | 20 | 20 | homepage: Organization entity, 3 sameAs link(s), WebSite node — About page and author bylines still need a human check |
| Classic-SEO prerequisite | 14 | 15 | round(SEO Score 90 × 0.15) |
| No wasted/counterproductive GEO effort _(heuristic)_ | 10 | 10 | not measurable by fetching pages — awarded provisionally; verify no unsourced 'AI SEO' tactics were shipped |

Caveat: these are technical SEO/GEO readiness scores, not a ranking or traffic guarantee. Off-page factors — backlinks, content quality, competition — are out of scope and are not measured here.

## Crawler access (robots.txt, resolved per RFC 9309)

| Crawler | Kind | Used by | Homepage | Rule group |
|---|---|---|---|---|
| Googlebot | Search engine | Google (and Brave, which follows Googlebot rules) | ✅ allowed | `*` |
| Bingbot | Search engine | Bing, plus DuckDuckGo and Yahoo results (largely Bing-sourced) and Copilot answers built on Bing | ✅ allowed | `*` |
| YandexBot | Search engine | Yandex | ✅ allowed | `*` |
| Applebot | Search engine | Apple — Siri, Spotlight, Safari Suggestions | ✅ allowed | `*` |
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

### P2 — misrepresentation (1)

- **No sitemap URLs found (none advertised in robots.txt, and /sitemap.xml is missing or empty). Only the homepage was audited.**
  - `/sitemap.xml`
  - Rule: `docs/06` · Indexability & crawl foundation

### P3 — hygiene (3)

- **`<priority>` / `<changefreq>` are ignored by Google. They only make the file bigger.**
  - `https://outreach.aditya07.me/sitemap.xml`
  - Rule: `docs/06` · Indexability & crawl foundation
- **Canonical points elsewhere (https://outreach.aditya07.me/). Intentional for a variant; a bug if this page should stand on its own.**
  - `/`
  - Rule: `docs/01` · Indexability & crawl foundation
- **A JSON-LD node has no `@type`.**
  - `/`
  - Rule: `docs/08` · Structured data


## Pages fetched

- `/` — 200 — Outreach AI – AI Job Application & Recruiter Email Automation
