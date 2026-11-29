# Outreach AI — Google Analytics 4 & AI Referral Analytics Implementation

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor / Analytics Engineer:** SEO Data Analyst & Full-Stack Architect  
**Target Domain:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Deliverable:** `SEO/13-ANALYTICS-IMPLEMENTATION.md`  

---

## 1. Executive Summary & Existing Installation Audit

An audit of the Outreach AI frontend codebase revealed that **no previous Google Analytics 4 or third-party web tracking script was present**. While this ensured clean initial performance, it left the business blind to user acquisition channels, feature interactions, conversion funnels, and the rapidly growing volume of AI engine referral traffic.

To address this, an enterprise-grade, privacy-first analytics engine has been designed and implemented in:
- [frontend/src/utils/analytics.ts](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/utils/analytics.ts)
- [frontend/src/components/AnalyticsTracker.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/components/AnalyticsTracker.tsx)

### Core Capabilities Installed:
1. **Full GA4 Compatibility:** Async `gtag.js` loading with support for `VITE_GA_MEASUREMENT_ID`.
2. **SPA Route Change Tracking:** Automatic page views across public static and dynamic views.
3. **Conversion Funnel Tracking:** Granular event triggers for sign-ups, extension downloads, and subscription interactions.
4. **AI Referral Detection & Attribution:** Real-time identification of incoming traffic from **ChatGPT**, **Perplexity AI**, **Claude**, and **Microsoft Copilot**, with session-based downstream conversion attribution.
5. **Strict Privacy Compliance:** Full adherence to browser **Do Not Track (DNT)** headers and user consent states.

---

## 2. Event Tracking Architecture

Every event conforms to Google Analytics 4 recommended schemas, enriched with custom contextual parameters.

### 2.1 Event Catalog & Schema Specifications

```
┌────────────────────────────┬─────────────────────────────┬────────────────────────────────────────────────────────┐
│ Event Name                 │ Category                    │ Tracked Parameters                                     │
├────────────────────────────┼─────────────────────────────┼────────────────────────────────────────────────────────┤
│ page_view                  │ Navigation                  │ page_path, page_title, page_location, ai_source        │
│ sign_up_click              │ Conversion Funnel           │ button_location ('hero', 'navbar', 'cta_banner')      │
│ sign_up                    │ Conversion (Clerk)          │ method ('clerk', 'oauth'), user_id                     │
│ extension_install_click    │ Acquisition                 │ event_label, source_location ('landing_companion')    │
│ select_item                │ E-Commerce / Pricing        │ item_id, item_name, item_category, price, currency    │
│ purchase                   │ E-Commerce / Monetization   │ transaction_id, value, currency, items                 │
│ product_activation         │ Product Health              │ activation_action ('first_resume', 'first_campaign')  │
│ ai_referral_session        │ AI Referral (GEO)           │ ai_source, landing_page, referrer_url, is_ai_search    │
└────────────────────────────┴─────────────────────────────┴────────────────────────────────────────────────────────┘
```

### 2.2 Implementation Breakdown

#### A. Single-Page Application (SPA) Page Views
Because Outreach AI is built on React Router, standard HTML page transitions do not trigger default browser `load` events. The `<AnalyticsTracker />` component listens to `useLocation()` and dispatches virtual page views:
```tsx
trackPageView(fullPath, document.title);
```

#### B. Sign-Up Funnel
- **Intent Event (`sign_up_click`):** Fires whenever a user clicks "Get Started", "Login", or "Sign In with Clerk". Passes `button_location` to identify the most effective CTA placement.
- **Conversion Event (`sign_up`):** Fires upon successful authentication callback from Clerk.

#### C. Chrome Extension Adoption (`extension_install_click`)
Monitors clicks leading to the official Chrome Web Store URL:
```tsx
<a 
  href="https://chromewebstore.google.com/detail/outreach-ai-..."
  onClick={() => trackExtensionInstallClick('landing_companion_section')}
>
  Install Chrome Extension
</a>
```

#### D. Pricing & Subscription Transactions
- When a user selects a plan (`monthly`, `six_months`, `yearly`), `trackPricingInteraction` sends a GA4 `select_item` event.
- Upon successful Razorpay payment verification, `trackPurchase` sends a standard e-commerce `purchase` event with the order ID and plan amount in INR.

---

## 3. AI Referral Traffic Analytics (GEO Integration)

With millions of tech job seekers and agency founders utilizing AI engines (ChatGPT, Perplexity, Claude, Copilot) to research outreach automation tools, capturing and analyzing AI referral traffic is essential for **Generative Engine Optimization (GEO)**.

### 3.1 AI Referral Detection Engine
The detection engine in [frontend/src/utils/analytics.ts](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/utils/analytics.ts) inspects both the HTTP `document.referrer` header and incoming query parameters:

| AI Platform | Detection Pattern (Referrer / App / UTM) | Attributed Source |
| :--- | :--- | :--- |
| **ChatGPT** | `chatgpt.com`, `oaistatic.com`, `android-app://com.openai.chatgpt`, `utm_source=chatgpt` | `ChatGPT` |
| **Perplexity AI** | `perplexity.ai`, `utm_source=perplexity` | `Perplexity AI` |
| **Claude** | `claude.ai`, `utm_source=claude` | `Claude (Anthropic)` |
| **Microsoft Copilot** | `copilot.microsoft.com`, `edgeservices.bing.com`, `bing.com/chat` | `Microsoft Copilot` |

### 3.2 Persistent Session Attribution
When an AI referral is detected on entry:
1. An `ai_referral_session` event is dispatched immediately to GA4 with the landing page and referrer URL.
2. The attribution data is stored in `sessionStorage` under `outreach_ai_attribution`.
3. All downstream events within the session (e.g., `sign_up_click`, `extension_install_click`, `purchase`) automatically append:
   ```json
   {
     "referred_by_ai": true,
     "ai_source": "Perplexity AI"
   }
   ```
This enables direct measurement of **Customer Acquisition Cost (CAC)** and **Lifetime Value (LTV)** generated through AI search engine citations.

---

## 4. Privacy, Consent & Regulatory Compliance

Outreach AI enforces strict privacy hygiene in accordance with GDPR, CCPA, and Google API Services User Data Policy:

1. **Browser "Do Not Track" Respect:**
   ```typescript
   const dnt = navigator.doNotTrack || window.doNotTrack;
   if (dnt === '1' || dnt === 'yes') {
     return false; // All tracking disabled completely
   }
   ```
2. **Explicit User Preference Storage:** If a user denies analytics consent, the preference `outreach_analytics_consent = 'denied'` in `localStorage` prevents `gtag.js` from loading or executing.
3. **IP Anonymization:** Default configuration passes `anonymize_ip: true` to ensure no complete user IP addresses are recorded by Google servers.
4. **Zero PII Transmission:** User email addresses, passwords, Google OAuth tokens, and candidate resume files are **strictly excluded** from analytics payloads. Only non-sensitive internal identifiers (`userId`) are recorded on authenticated conversions.

---

## 5. Deployment & Configuration Guide

To enable live Google Analytics 4 tracking in production:

1. **Create a GA4 Property:**
   - In [Google Analytics](https://analytics.google.com/), create a property: `Outreach AI Web`.
   - Create a Web Data Stream for `https://outreach.aditya07.me`.
   - Copy the Measurement ID (format: `G-XXXXXXXXXX`).
2. **Set Environment Variable in Vercel:**
   ```bash
   VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
   ```
3. **Trigger Build:**
   The frontend build will automatically inject the Measurement ID and start tracking live visitors immediately upon deployment.
