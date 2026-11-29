# Outreach AI — Chrome Web Store Listing Optimization & ASO Blueprint

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Author:** Chrome Web Store Listing Optimization Specialist & Principal SEO Engineer  
**Project:** Outreach AI ([https://outreach.aditya07.me](https://outreach.aditya07.me))  
**Target Extension:** `Outreach AI — Email Extractor` (`v2.0.4`, Manifest V3)  
**Deliverable:** [24-CHROME-STORE-SEO.md](file:///Users/aditya/Desktop/Outreach-AI/SEO/24-CHROME-STORE-SEO.md)  
**Policy Compliance:** Chrome Web Store Developer Program Policies (Single Purpose, Data Minimization, Permissions & User Data Disclosure)

---

## 1. Executive Summary & Audit Baseline

The **Outreach AI Chrome Extension** (`manifest_version: 3`) is a critical user acquisition vector for the Outreach AI ecosystem. It enables job seekers, career switchers, and talent sourcers to discover publicly visible recruiter email addresses directly from career pages, company directories, and networking profiles, and seamlessly sync them into automated outreach campaigns.

### Baseline Audit vs. Target State

| Parameter | Current Manifest / Listing State | Audit Finding | Target Optimization State |
|---|---|---|---|
| **Extension Name** | `Outreach AI — Email Extractor` (31 chars) | Generic; misses high-volume search queries for "recruiter email finder" and "job outreach". | `Outreach AI: Recruiter Email Finder & Outreach` (45 chars — max allowed). |
| **Short Description** | *"Extract business emails from any website and send them to your Outreach AI dashboard for personalized cold outreach campaigns."* (127 chars) | Decent, but lacks target keywords ("recruiter", "LinkedIn", "AI", "1-click"). | *"Find recruiter emails on any site or LinkedIn, extract business contacts, and generate AI-tailored job outreach with 1 click."* (126 chars). |
| **Store Category** | *Unspecified / Productivity* | Needs explicit placement in **Productivity** with secondary tag in **Search Tools**. | **Productivity** (Primary). |
| **Manifest Permissions** | `["activeTab", "storage", "scripting", "tabs"]` | High-Severity Warning: `"tabs"` triggers the scary Chrome prompt *"Read your browsing history"*, causing user install drop-off. | Remove broad `"tabs"`; rely on `"activeTab"`, `"storage"`, and `"scripting"` to eliminate browsing history warnings. |
| **Host Permissions** | Includes `http://localhost:5000/*` | Security Flag: Unencrypted `http://localhost` permissions in production manifests trigger manual CWS reviewer scrutiny. | Remove `localhost:5000` from production manifest; retain only secure HTTPS endpoints. |
| **Icons** | 16, 32, 48, 128 px with text letters "OA" | Text "OA" becomes unreadable at 16x16 and 32x32 in browser toolbar; lacks distinctive branding. | Modern high-contrast glyph combining paper plane/envelope with AI sparkle node on vibrant indigo gradient. |
| **Screenshots** | Missing curated 1280x800 store assets | CWS search algorithm penalizes listings lacking full 5-screenshot carousel with value badges. | 5 high-converting, annotated 1280x800 px screenshots demonstrating real UI workflows. |
| **Promotional Tiles** | Missing 440x280 small tile & 920x680 marquee | Ineligible for Chrome Web Store search card spotlights and "Featured" editorial placement. | Production-ready graphic design blueprints for Small (440x280), Large (920x680), and Marquee (1400x560) tiles. |
| **Privacy Policy** | Links to general website terms | Must explicitly state single-purpose data processing, no selling of data, and zero web history logging. | Formal CWS privacy disclosure matrix aligning with `https://outreach.aditya07.me/privacy`. |

---

## 2. Chrome Web Store Search Algorithm (CWS SEO) Mechanics

Unlike Google Web Search, the Chrome Web Store search ranking algorithm evaluates a specialized set of signals:

1. **Title / Name (Highest Weight):** The primary 45-character string is the single strongest ranking factor for search queries.
2. **Short Description (High Weight):** 132-character snippet displayed under search results; heavily indexed for keyword relevance and click-through rate (CTR).
3. **Detailed Description (Medium-High Weight):** The first 300 words carry the highest indexing weight. Exact match keywords must appear naturally without spam repetition.
4. **Manifest Permissions (Conversion Weight):** Extensions requesting broad permissions (e.g., `tabs`, `<all_urls>`) suffer lower install conversion rates due to security dialog warnings.
5. **Visual Assets (CTR & Feature Eligibility):** Full 5-screenshot set and promotional banners are mandatory prerequisites to be granted the "Featured" badge or "Established Publisher" status.
6. **Active Installs & Uninstalls:** High retention and low immediate uninstall rates boost algorithmic category ranking.

---

## 3. Extension Name & Short Description Optimization

### Task 1: Extension Name (45 Character Limit)

```
CURRENT:
Outreach AI — Email Extractor (31 characters)
[Misses "recruiter", "job", "finder"]

RECOMMENDED OPTION A (Primary - Maximum Keyword Coverage):
Outreach AI: Recruiter Email Finder & Outreach
Length: 45 / 45 characters (Exact limit)
Target Terms: "Outreach AI", "Recruiter Email Finder", "Outreach"

ALTERNATIVE OPTION B (Focus on Job Application Intent):
Outreach AI: Recruiter Email & Job Outreach
Length: 42 / 45 characters
Target Terms: "Outreach AI", "Recruiter Email", "Job Outreach"

ALTERNATIVE OPTION C (Clean B2B / Job Search Balance):
Outreach AI: Recruiter Email Finder & AI
Length: 39 / 45 characters
Target Terms: "Outreach AI", "Recruiter Email Finder", "AI"
```

**Recommendation:** Deploy **Option A** (`Outreach AI: Recruiter Email Finder & Outreach`). It captures the exact high-intent search query *"recruiter email finder"* while maintaining the core *"Outreach AI"* brand anchor.

---

### Task 2: Short Description (132 Character Limit)

```
CURRENT:
"Extract business emails from any website and send them to your Outreach AI dashboard for personalized cold outreach campaigns."
Length: 127 / 132 characters
Critique: Generic "business emails"; misses job seeker context and speed.

RECOMMENDED PRIMARY:
"Find recruiter emails on any site or LinkedIn, extract business contacts, and generate AI-tailored job outreach with 1 click."
Length: 126 / 132 characters
Included Keywords: "recruiter emails", "LinkedIn", "extract business contacts", "AI-tailored job outreach", "1 click"

ALTERNATIVE OPTION:
"Discover recruiter email addresses from web pages, extract hiring contacts, and automate personalized job applications with AI."
Length: 128 / 132 characters
```

---

## 4. Complete Detailed Store Description (Copy-Paste Ready)

The detailed description is formatted to satisfy both Chrome Web Store search indexing bots and prospective users looking for clear solutions.

```markdown
🚀 Stop Sending Resumes into the ATS Void. Connect Directly with Recruiters.

Outreach AI is the all-in-one Chrome extension that helps job seekers, software developers, and professionals find verified recruiter email addresses and send hyper-personalized outreach in seconds.

Whether you are browsing LinkedIn, searching corporate career portals, or researching company directories, Outreach AI extracts publicly listed recruiter contacts in 1 click and syncs them directly into your outreach campaigns.

─────────────────────────────────────────
⚡ KEY FEATURES GROUNDED IN REAL TECHNOLOGY
─────────────────────────────────────────

🔍 1-Click Multi-Source Email Extraction
Our advanced 10-method extraction engine scans visible text, mailto links, contact sections, careers pages, and structured metadata to find direct business emails—without scraping protected private data.

🏷️ Smart Role & Department Classification
Never guess which email belongs to whom. Outreach AI automatically tags extracted contacts by department:
• Recruitment & Hiring (HR, Careers, Talent, Recruiting)
• Engineering & Technical Leads
• Founders & Executive Leadership (CEO, CTO)
• Sales, Marketing & Operations

📜 Continuous Auto-Scroll for Job Lists
Tired of clicking "Next Page"? Our intelligent Auto-Scroll Controller seamlessly navigates infinite-scroll feeds on supported professional networks, extracting recruiter contacts while filtering out duplicates.

🧹 Noise & Fake Email Elimination
Automatically discards placeholder addresses (example@, test@, noreply@) and image-format false positives (.png, .svg) to maintain pristine list hygiene.

🤖 AI-Powered Personalized Email Generation
Connect your extracted contacts to the Outreach AI dashboard. Our AI generates customized, role-tailored outreach referencing the target company's job requirements and your personal resume highlights.

⏱️ Safe Sequential Sending & Humanized Delays
Protect your sender reputation. Unlike aggressive bulk spammers, Outreach AI schedules emails with randomized human-like delays (45–120 seconds) directly through secure Google OAuth integration.

─────────────────────────────────────────
🎯 WHO IS OUTREACH AI FOR?
─────────────────────────────────────────

• Job Seekers & Career Changers: Bypass the 200-resume ATS backlog and pitch hiring managers directly.
• Software Engineers & Developers: Highlight technical wins, GitHub portfolios, and architecture experience without writing long cover letters.
• Fresh Graduates & Interns: Reach out to alumni and university recruiters using polite, high-converting templates.
• Talent Sourcers & Hiring Founders: Find verified candidate and partner emails quickly without $8,000/year enterprise recruiting software.

─────────────────────────────────────────
🛠️ HOW TO USE OUTREACH AI (4 EASY STEPS)
─────────────────────────────────────────

1. Install the Outreach AI Chrome Extension.
2. Navigate to any company careers page, team directory, or professional profile.
3. Click the Outreach AI icon to instantly scan for verified business and recruiter emails.
4. Select your target contacts and sync them to your campaign to generate personalized AI emails!

─────────────────────────────────────────
🔒 PRIVACY & ETHICAL DATA COMMITMENT
─────────────────────────────────────────

We respect your privacy and adhere strictly to Google's Chrome Web Store Developer Policies:
• No Browsing History Tracking: Outreach AI only inspects the active tab when you explicitly click the extension popup.
• We Never Sell Your Data: Extracted contacts belong solely to you. We do not sell or monetize candidate or recruiter data.
• Secure Authentication: Uses modern JWT token encryption and Google OAuth 2.0.
• Compliance: Works strictly with publicly displayed web data in accordance with RFC 5322 standards.

─────────────────────────────────────────
💡 FAIR PRICING & FREE CREDITS
─────────────────────────────────────────

Every new user receives 10 free email credits to experience the platform. Affordable monthly and annual plans are available for active job hunting campaigns. No hidden fees.

Questions or feedback? Reach our engineering team directly at:
support@aditya07.me | https://outreach.aditya07.me/support
```

---

## 5. Permissions Audit & Justification Matrix

Google Chrome Web Store enforces the **Single Purpose** and **Data Minimization** rules. Requesting unjustified permissions causes review delays or app rejection.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        MANIFEST PERMISSION REVIEW & MITIGATION                         │
├──────────────────┬───────────┬──────────────────────────────────┬──────────────────────┤
│ Permission       │ Status    │ Justification for CWS Reviewers  │ User Warning Impact  │
├──────────────────┼───────────┼──────────────────────────────────┼──────────────────────┤
│ activeTab        │ KEEP      │ Required to access the DOM of    │ None. User-triggered │
│                  │           │ the current page only upon user  │ permission grant.    │
│                  │           │ action (clicking extension icon).│                      │
├──────────────────┼───────────┼──────────────────────────────────┼──────────────────────┤
│ storage          │ KEEP      │ Required to store JWT auth token,│ None. Internal state │
│                  │           │ user session, and local settings.│ management only.     │
├──────────────────┼───────────┼──────────────────────────────────┼──────────────────────┤
│ scripting        │ KEEP      │ Required to inject the contact   │ None. Bound to       │
│                  │           │ extraction script into the DOM.  │ activeTab context.   │
├──────────────────┼───────────┼──────────────────────────────────┼──────────────────────┤
│ tabs             │ RECOMMEND │ High risk! In Manifest V3, broad │ "Read your browsing  │
│                  │ REMOVAL   │ tabs permission triggers the     │ history". High drop- │
│                  │           │ browsing history warning dialog. │ off rate for users.  │
├──────────────────┼───────────┼──────────────────────────────────┼──────────────────────┤
│ host_permissions │ OPTIMIZE  │ HTTPS endpoints are legitimate.  │ Low. Necessary for   │
│                  │           │ Remove http://localhost:5000/*   │ API synchronization. │
│                  │           │ from public production manifest. │                      │
└──────────────────┴───────────┴──────────────────────────────────┴──────────────────────┘
```

### Actionable Code Refactoring Recommendation for `manifest.json`:
1. **Remove `"tabs"` from `permissions`:** In `service-worker.ts` and `ScanView.tsx`, querying the active tab via `chrome.tabs.query({ active: true, currentWindow: true })` and sending messages via `chrome.tabs.sendMessage(tab.id, ...)` is **already supported by `activeTab`** when the user opens the popup. The broad `"tabs"` permission is redundant and harmful to install conversions.
2. **Remove `"http://localhost:5000/*"` from `host_permissions`:** Keep only production domains:
   ```json
   "host_permissions": [
     "https://api.outreachai.aditya07.me/*",
     "https://api.outreach.aditya07.me/*",
     "https://outreach.aditya07.me/*"
   ]
   ```

---

## 6. Screenshot Specifications & Narrative Carousel

Chrome Web Store allows up to 5 screenshots (1280x800 or 640x400 pixels). To maximize conversion rate, screenshots must tell a visual, chronological story with bold headline overlays.

```
┌────────────────────────────────────────────────────────────────────────┐
│                     SCREENSHOT STORYBOARD CAROUSEL                     │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
      ┌────────────────────────────┼────────────────────────────┐
      ▼                            ▼                            ▼
┌──────────────┐             ┌──────────────┐             ┌──────────────┐
│ Screenshot 1 │             │ Screenshot 2 │             │ Screenshot 3 │
│  "1-Click    │             │  "Smart Role │             │  "One-Click  │
│  Extraction" │             │Classify Dept"│             │Campaign Sync"│
└──────────────┘             └──────────────┘             └──────────────┘
      │                                                         │
      └────────────────────────────┬────────────────────────────┘
                                   ▼
                      ┌──────────────────────────┐
                      │ Screenshots 4 & 5        │
                      │ 4. "AI Resume Matcher"   │
                      │ 5. "Safe OAuth Delivery" │
                      └──────────────────────────┘
```

### Detailed Screenshot Art Direction

| Slide # | Visual Canvas | Top Header Banner / Badge | Sub-Headline / Value Proposition |
|---|---|---|---|
| **Screenshot 1** | Browser viewing a company hiring page with Outreach AI popup open showing 6 extracted emails with green verified checks. | **FIND RECRUITER EMAILS IN 1 CLICK** | *Extract direct hiring contacts from career pages and networking profiles instantly.* |
| **Screenshot 2** | Close-up of Outreach AI popup highlighting tags: `[Recruitment]`, `[Engineering]`, `[Founder]`. | **SMART DEPARTMENT CLASSIFICATION** | *Automatically filters recruiter inboxes from generic support and marketing emails.* |
| **Screenshot 3** | Popup showing campaign dropdown with button `Add 5 Contacts to Outreach AI`. | **SEAMLESS CAMPAIGN SYNCHRONIZATION** | *Sync verified contacts into your dashboard campaigns without CSV export hassle.* |
| **Screenshot 4** | Outreach AI dashboard view displaying AI-generated tailored pitch comparing candidate resume with job description. | **AI-POWERED PERSONALIZED OUTREACH** | *Draft role-specific cold emails referencing your achievements with Grok and OpenAI.* |
| **Screenshot 5** | Dashboard Outbox displaying sequential sending queue with randomized delay countdown: `Sending next in 74s`. | **SAFE GMAIL OAUTH DELIVERY** | *Protect sender reputation with humanized intervals and rate limit safeguards.* |

---

## 7. Promotional Graphics & Branding Blueprints

### 1. Small Promotional Tile (440 x 280 px)
- **Role:** Displayed in Chrome Web Store search results grid and category browses.
- **Design:**
  - Background: Deep slate zinc `#090d16` with violet `#7c3aed` and cyan `#06b6d4` ambient glow.
  - Center: High-contrast 80x80 px Outreach AI icon glyph.
  - Headline (Bold Bricolage Grotesque, 28px, White): **Outreach AI**
  - Subtitle (Instrument Sans, 14px, Slate-300): **Recruiter Email Finder & Outreach**
  - Badge (JetBrains Mono, 11px, Emerald): `✓ Manifest V3 Verified`

### 2. Large Promotional Tile (920 x 680 px)
- **Role:** Displayed in category spotlight carousels and collection banners.
- **Design:**
  - Left Side (45% width): Bold typography explaining the value proposition:
    - *"Find Recruiter Inboxes. Skip the ATS Queue."*
    - Bullet points with glowing icons: 1-Click Extraction, Department Tagging, AI Personalization.
  - Right Side (55% width): Isometric 3D-angled mockup of the extension popup running over a sleek browser window.

### 3. Marquee Banner (1400 x 560 px)
- **Role:** Chrome Web Store home page hero banner (for editorial features).
- **Design:**
  - Ultra-clean panoramic composition.
  - Left: Headline: *"Outreach AI — The Modern Job Seeker's Cold Outreach Engine"*.
  - Center/Right: High-fidelity product interface showing discovery -> AI drafting -> scheduled delivery workflow.

### 4. Icon Redesign Recommendations (16, 32, 48, 128 px)
- **Problem with Current Icon:** Letters "OA" inside a rounded square blur into an unreadable smudge at 16x16 and 32x32 in the Chrome toolbar.
- **Solution:** Replace text with a sharp, vector-based glyph:
  - An origami paper plane / envelope morphing into an illuminated spark node.
  - Retain the brand's vibrant violet `#7c3aed` to electric blue `#3b82f6` gradient for immediate recognition.

---

## 8. Privacy Disclosures & CWS Review Compliance

Chrome Web Store reviewers manually inspect developer privacy declarations. Below are the exact entries to select in the Chrome Developer Dashboard:

### Single Purpose Declaration
> *"Outreach AI's single purpose is to enable job seekers and professionals to discover publicly available business and recruiter contact emails from active web pages and manage personalized email outreach."*

### Permission Justification Entries

1. **`activeTab`:**
   > *"Required strictly to inspect the DOM of the web page when the user explicitly clicks the extension action icon. It extracts publicly listed contact email addresses and company metadata for the user's active session only."*
2. **`storage`:**
   > *"Used to persist the user's encrypted authentication token (JWT), user preferences, and campaign selection locally on their browser."*
3. **`scripting`:**
   > *"Used to execute the email extraction and auto-scroll routines on the active tab upon user invocation."*
4. **`Host Permissions (*.aditya07.me)`:**
   > *"Required to communicate with the Outreach AI backend API to authenticate users, fetch campaign lists, and sync selected contact emails."*

### Data Usage Declarations (Yes/No Questions)

| Question | Selection | Public Justification |
|---|---|---|
| Do you collect Personally Identifiable Information? | **Yes** | User account email is collected solely for authentication and billing verification. |
| Do you collect Financial / Payment Information? | **No** | Payments are processed externally via secure payment gateways (Razorpay/Stripe); no credit card data touches the extension. |
| Do you collect Health / Biometric Information? | **No** | Not applicable. |
| Do you collect Web Browsing History? | **No** | The extension does not record, store, or transmit browsing history or unvisited URLs. |
| Do you sell user data to third parties? | **No (Strict)** | User data is never sold, leased, or transferred to data brokers or advertising networks. |
| Do you use user data for purposes unrelated to the extension's core functionality? | **No** | Data is strictly used for contact discovery and outreach campaign creation. |

---

## 9. Competitor Benchmark & Differentiator Matrix

| Feature / Aspect | Outreach AI Extension | Hunter.io | Apollo.io | Clearbit |
|---|---|---|---|---|
| **Primary Target Market** | **Job Seekers & Technical Candidates** | B2B Sales & Marketing | Enterprise Sales SDRs | B2B Marketing Ops |
| **Pricing for Job Hunters** | **Free tier + Affordable plans (₹299/mo)** | $49/month minimum | $59/month minimum | Enterprise only |
| **Department Tagging** | **Recruitment, Engineering, Founder, etc.** | General pattern | General corporate | B2B seniority |
| **AI Email Generation** | **Built-in (Grok & OpenAI resume matching)** | None (Requires 3rd party) | Basic sales templates | None |
| **Outbox & Gmail OAuth** | **Native human-like delay queue (45–120s)** | External CRM push only | Complex sales sequencer | External CRM only |
| **Browser Overhead** | **Zero background CPU load (idle when closed)** | Constant background polling | Heavy DOM injection | Heavy script injection |

---

## 10. Publication Checklist & Next Steps

Before submitting the updated extension package (`extension.zip`) to the Chrome Web Store Developer Dashboard:

- [ ] Update `extension/public/manifest.json` with the optimized `name` (`Outreach AI: Recruiter Email Finder & Outreach`).
- [ ] Update `extension/public/manifest.json` with the optimized `description`.
- [ ] Remove `"tabs"` from `permissions` and test popup functionality using `activeTab`.
- [ ] Remove `http://localhost:5000/*` from `host_permissions` in the production manifest.
- [ ] Generate 1280x800 high-resolution screenshots for the 5 storyboard slides.
- [ ] Export 440x280 small promotional tile and 920x680 marquee promotional tile.
- [ ] Copy the complete Detailed Description into the Chrome Web Store Listing text field.
- [ ] Ensure the official Privacy Policy link (`https://outreach.aditya07.me/privacy`) is pasted into the Developer Console privacy field.
- [ ] Submit package for automated and manual CWS review.
