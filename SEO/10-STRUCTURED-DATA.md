# Outreach AI — Schema.org Structured Data Architecture & Implementation

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor / Specialist:** Schema.org & Technical SEO Specialist  
**Target Domain:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Deliverable:** `SEO/10-STRUCTURED-DATA.md`

---

## 1. Executive Summary & Quality Policy

Structured data has been implemented across the entire public surface of Outreach AI in strict adherence to:
- Official Google Search Central Structured Data Guidelines (`developers.google.com/search/docs/appearance/structured-data`).
- Schema.org Community Specifications (`schema.org`).
- SEO Prompt Master Knowledge Base (`docs/08-structured-data.md` & `docs/10-ai-crawlers-and-geo.md`).

### Critical Quality Guardrails Enforced:
- ❌ **Zero Fabricated Ratings & Reviews:** Google's Structured Data General Policies strictly prohibit fabricating ratings or reviews. Outreach AI does not emit `AggregateRating` or `Review` markup because user reviews are not currently collected and displayed on-page. Emitting non-existent ratings draws manual spam actions.
- ❌ **Zero Invented Pricing:** All price points (`₹299/mo`, `₹1,599/6mo`, `₹2,999/yr`) match actual, verified production subscription plans.
- ❌ **Zero Duplicate or Disconnected Nodes:** Schemas are unified using `@id` node linking (`#organization`, `#website`, `#software`, `#webpage`), establishing a clean Knowledge Graph entity hierarchy.
- ✅ **100% Content Parity:** Every structured data element mirrors visible, human-readable text on the corresponding page.

---

## 2. Reusable Utility Architecture

All schemas are generated using a centralized, type-safe utility module at [frontend/src/utils/schema.ts](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/utils/schema.ts) and mirrored into the pre-rendering build engine ([frontend/scripts/prerender.mjs](file:///Users/aditya/Desktop/Outreach-AI/frontend/scripts/prerender.mjs)).

### Utility Functions Available:
1. `getOrganizationSchema()`: Identity, logo, social profiles, and support contact point.
2. `getWebSiteSchema()`: Primary website entity with publisher linkage.
3. `getSoftwareApplicationSchema()`: Product definition, application category, supported platforms, and verified offers.
4. `getBreadcrumbSchema(items)`: Generates structured SERP breadcrumb hierarchy.
5. `getWebPageSchema(title, description, path)`: Document metadata and site relationship.
6. `getFAQPageSchema(faqs)`: Genuine FAQ questions and answers.

---

## 3. Schema Implementations by Route

### 3.1 Homepage (`/`) — Entity & Product Hub
**Schemas Injected:** `WebSite`, `Organization`, `SoftwareApplication`

```json
[
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://outreach.aditya07.me/#website",
    "url": "https://outreach.aditya07.me/",
    "name": "Outreach AI",
    "description": "Automate personalized recruiter email outreach with AI, Chrome MV3 email extraction, and secure Gmail OAuth.",
    "publisher": {
      "@id": "https://outreach.aditya07.me/#organization"
    },
    "inLanguage": "en-US"
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://outreach.aditya07.me/#organization",
    "name": "Outreach AI",
    "url": "https://outreach.aditya07.me",
    "logo": "https://outreach.aditya07.me/logo.png",
    "description": "AI-powered recruiter discovery and job application outreach automation platform.",
    "sameAs": [
      "https://github.com/aditya-07/Outreach-AI",
      "https://aditya07.me",
      "https://chromewebstore.google.com/detail/outreach-ai-%E2%80%94-email-extra/lghahidlejpibjojgiokdghjjpmkhcnc"
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "customer support",
      "email": "support@outreach.aditya07.me",
      "url": "https://outreach.aditya07.me/support"
    }
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": "https://outreach.aditya07.me/#software",
    "name": "Outreach AI",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web, Google Chrome, ChromeOS, macOS, Windows, Linux",
    "description": "Outreach AI helps job seekers automate personalized Gmail job application emails using secure Google OAuth, AI-generated drafts, recruiter management, and campaign tracking.",
    "url": "https://outreach.aditya07.me/",
    "offers": [
      {
        "@type": "Offer",
        "name": "Monthly Plan",
        "price": "299",
        "priceCurrency": "INR",
        "priceValidUntil": "2027-12-31",
        "availability": "https://schema.org/InStock",
        "url": "https://outreach.aditya07.me/pricing"
      },
      {
        "@type": "Offer",
        "name": "6-Month Plan",
        "price": "1599",
        "priceCurrency": "INR",
        "priceValidUntil": "2027-12-31",
        "availability": "https://schema.org/InStock",
        "url": "https://outreach.aditya07.me/pricing"
      },
      {
        "@type": "Offer",
        "name": "Yearly Plan",
        "price": "2999",
        "priceCurrency": "INR",
        "priceValidUntil": "2027-12-31",
        "availability": "https://schema.org/InStock",
        "url": "https://outreach.aditya07.me/pricing"
      }
    ],
    "creator": {
      "@id": "https://outreach.aditya07.me/#organization"
    },
    "publisher": {
      "@id": "https://outreach.aditya07.me/#organization"
    }
  }
]
```

---

### 3.2 Pricing Page (`/pricing`) — Commercial Product & Breadcrumbs
**Schemas Injected:** `BreadcrumbList`, `Product`

```json
[
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://outreach.aditya07.me/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Pricing",
        "item": "https://outreach.aditya07.me/pricing"
      }
    ]
  },
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "Outreach AI Subscription",
    "description": "Full access to AI cold email generation, Chrome recruiter email extractor, and Gmail OAuth automated sending.",
    "offers": [
      {
        "@type": "Offer",
        "name": "Monthly Plan",
        "price": "299",
        "priceCurrency": "INR"
      },
      {
        "@type": "Offer",
        "name": "6-Month Plan",
        "price": "1599",
        "priceCurrency": "INR"
      },
      {
        "@type": "Offer",
        "name": "Yearly Plan",
        "price": "2999",
        "priceCurrency": "INR"
      }
    ]
  }
]
```

---

### 3.3 Support Page (`/support`) — FAQ & Breadcrumbs
**Schemas Injected:** `BreadcrumbList`, `FAQPage`

```json
[
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://outreach.aditya07.me/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Support",
        "item": "https://outreach.aditya07.me/support"
      }
    ]
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "How does the AI personalization work?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Our engine parses candidate profile data and uploaded resumes alongside target job descriptions to draft unique, tailored job applications."
        }
      },
      {
        "@type": "Question",
        "name": "Is my Gmail OAuth connection secure?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes. We request restricted Gmail API send scopes only. Tokens are encrypted at rest using AES-256 bank-grade encryption."
        }
      },
      {
        "@type": "Question",
        "name": "How many emails can I send per day?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Limits are determined by your personal Gmail or Google Workspace quotas. We recommend spacing emails out using our Outbox Queue with randomized delays."
        }
      },
      {
        "@type": "Question",
        "name": "What resume formats are supported?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "We support PDF files up to 5MB for reliable parsing and attachments."
        }
      }
    ]
  }
]
```

---

### 3.4 Legal Pages (`/privacy` & `/terms`) — Document Metadata
**Schemas Injected:** `BreadcrumbList`, `WebPage`

```json
[
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://outreach.aditya07.me/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Privacy Policy",
        "item": "https://outreach.aditya07.me/privacy"
      }
    ]
  },
  {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": "https://outreach.aditya07.me/privacy#webpage",
    "url": "https://outreach.aditya07.me/privacy",
    "name": "Privacy Policy & Google API Disclosure | Outreach AI",
    "description": "Read how Outreach AI protects your personal information and candidate resumes, with strict Google OAuth API compliance and zero unauthorized data access.",
    "isPartOf": {
      "@id": "https://outreach.aditya07.me/#website"
    },
    "inLanguage": "en-US"
  }
]
```
