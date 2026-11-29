/**
 * Outreach AI — Reusable Schema.org Structured Data Utilities
 * 
 * Compliant with Google Search Central Structured Data Guidelines & Schema.org standards.
 * Guarantees zero invented reviews, zero fake AggregateRatings, and accurate verified pricing.
 */

export const BASE_URL = 'https://outreach.aditya07.me';
export const LOGO_URL = `${BASE_URL}/logo.png`;

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

/**
 * Organization Schema — Canonical identity and publisher entity
 */
export function getOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${BASE_URL}/#organization`,
    name: 'Outreach AI',
    url: BASE_URL,
    logo: LOGO_URL,
    description: 'AI-powered recruiter discovery and job application outreach automation platform.',
    sameAs: [
      'https://github.com/aditya-07/Outreach-AI',
      'https://aditya07.me',
      'https://chromewebstore.google.com/detail/outreach-ai-%E2%80%94-email-extra/lghahidlejpibjojgiokdghjjpmkhcnc',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: 'support@outreach.aditya07.me',
      url: `${BASE_URL}/support`,
    },
  };
}

/**
 * WebSite Schema — Primary website entity with publisher linkage
 */
export function getWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${BASE_URL}/#website`,
    url: `${BASE_URL}/`,
    name: 'Outreach AI',
    description: 'Automate personalized recruiter email outreach with AI, Chrome MV3 email extraction, and secure Gmail OAuth.',
    publisher: {
      '@id': `${BASE_URL}/#organization`,
    },
    inLanguage: 'en-US',
  };
}

/**
 * SoftwareApplication Schema — Core product entity with verified pricing
 * NOTE: AggregateRating is omitted because ratings must never be fabricated without genuine on-page reviews.
 */
export function getSoftwareApplicationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${BASE_URL}/#software`,
    name: 'Outreach AI',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, Google Chrome, ChromeOS, macOS, Windows, Linux',
    description: 'Outreach AI helps job seekers automate personalized Gmail job application emails using secure Google OAuth, AI-generated drafts, recruiter management, and campaign tracking.',
    url: `${BASE_URL}/`,
    creator: {
      '@id': `${BASE_URL}/#organization`,
    },
    publisher: {
      '@id': `${BASE_URL}/#organization`,
    },
    offers: [
      {
        '@type': 'Offer',
        name: 'Monthly Plan',
        price: '299',
        priceCurrency: 'INR',
        priceValidUntil: '2027-12-31',
        availability: 'https://schema.org/InStock',
        url: `${BASE_URL}/pricing`,
      },
      {
        '@type': 'Offer',
        name: '6-Month Plan',
        price: '1599',
        priceCurrency: 'INR',
        priceValidUntil: '2027-12-31',
        availability: 'https://schema.org/InStock',
        url: `${BASE_URL}/pricing`,
      },
      {
        '@type': 'Offer',
        name: 'Yearly Plan',
        price: '2999',
        priceCurrency: 'INR',
        priceValidUntil: '2027-12-31',
        availability: 'https://schema.org/InStock',
        url: `${BASE_URL}/pricing`,
      },
    ],
  };
}

/**
 * BreadcrumbList Schema — Generates structured breadcrumb hierarchy
 */
export function getBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.path.startsWith('http') ? item.path : `${BASE_URL}${item.path.startsWith('/') ? '' : '/'}${item.path}`,
    })),
  };
}

/**
 * WebPage Schema — Standard document metadata
 */
export function getWebPageSchema(name: string, description: string, path: string) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const fullUrl = cleanPath === '/' ? `${BASE_URL}/` : `${BASE_URL}${cleanPath}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${fullUrl}#webpage`,
    url: fullUrl,
    name,
    description,
    isPartOf: {
      '@id': `${BASE_URL}/#website`,
    },
    inLanguage: 'en-US',
  };
}

/**
 * FAQPage Schema — For support and help center questions
 */
export function getFAQPageSchema(faqs: FAQItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}
