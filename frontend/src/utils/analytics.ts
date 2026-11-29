/**
 * Outreach AI — Google Analytics 4 & AI Referral Analytics Engine
 * 
 * Supports:
 * - Privacy-first analytics: Respects 'Do Not Track' (DNT) and user consent
 * - Standard GA4 page views & SPA route transitions
 * - Product interaction & conversion tracking (Sign-ups, Extension installs, Pricing selections, Activations)
 * - AI Referral Detection & Attribution (ChatGPT, Perplexity, Claude, Copilot)
 */

declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

// Environment variable for GA4 Measurement ID
const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || '';

// Known AI Referral Source Patterns
const AI_REFERRAL_PATTERNS = [
  { name: 'ChatGPT', regex: /(^|\.)(chatgpt\.com|oaistatic\.com|chat\.openai\.com)$/i, appProtocol: 'android-app://com.openai.chatgpt' },
  { name: 'Perplexity AI', regex: /(^|\.)perplexity\.ai$/i },
  { name: 'Claude (Anthropic)', regex: /(^|\.)claude\.ai$/i },
  { name: 'Microsoft Copilot', regex: /(^|\.)(copilot\.microsoft\.com|edgeservices\.bing\.com)$/i, queryParam: 'copilot' },
];

export interface AIReferralData {
  source: string;
  referrer: string;
  landingPage: string;
  timestamp: string;
}

/**
 * Check if the user has opted out of tracking via DNT or consent preference
 */
export function isTrackingAllowed(): boolean {
  // Check browser Do Not Track
  if (typeof navigator !== 'undefined') {
    const dnt = navigator.doNotTrack || (window as any).doNotTrack || (navigator as any).msDoNotTrack;
    if (dnt === '1' || dnt === 'yes') {
      return false;
    }
  }

  // Check stored user consent
  if (typeof localStorage !== 'undefined') {
    const consent = localStorage.getItem('outreach_analytics_consent');
    if (consent === 'denied' || consent === 'false') {
      return false;
    }
  }

  return true;
}

/**
 * Detect if the current session arrived from an AI search/chat platform
 */
export function detectAIReferral(): AIReferralData | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const referrer = document.referrer || '';
  const searchParams = new URLSearchParams(window.location.search);
  const utmSource = (searchParams.get('utm_source') || '').toLowerCase();
  const utmMedium = (searchParams.get('utm_medium') || '').toLowerCase();

  let matchedSource = '';

  // 1. Check document.referrer hostname
  if (referrer) {
    try {
      const refUrl = new URL(referrer);
      const hostname = refUrl.hostname;

      for (const pattern of AI_REFERRAL_PATTERNS) {
        if (pattern.regex.test(hostname)) {
          matchedSource = pattern.name;
          break;
        }
      }
    } catch {
      // In case referrer is an Android app scheme (e.g. android-app://com.openai.chatgpt)
      if (referrer.includes('com.openai.chatgpt')) {
        matchedSource = 'ChatGPT App';
      }
    }
  }

  // 2. Check UTM tags if referrer was stripped (common in HTTPS -> HTTPS without full referrers)
  if (!matchedSource) {
    if (utmSource.includes('chatgpt') || utmMedium.includes('chatgpt')) {
      matchedSource = 'ChatGPT';
    } else if (utmSource.includes('perplexity') || utmMedium.includes('perplexity')) {
      matchedSource = 'Perplexity AI';
    } else if (utmSource.includes('claude') || utmMedium.includes('claude')) {
      matchedSource = 'Claude (Anthropic)';
    } else if (utmSource.includes('copilot') || utmMedium.includes('copilot')) {
      matchedSource = 'Microsoft Copilot';
    }
  }

  if (matchedSource) {
    const referralData: AIReferralData = {
      source: matchedSource,
      referrer: referrer || 'direct/utm',
      landingPage: window.location.pathname + window.location.search,
      timestamp: new Date().toISOString(),
    };

    // Persist AI attribution in sessionStorage for downstream conversion attribution
    try {
      sessionStorage.setItem('outreach_ai_attribution', JSON.stringify(referralData));
    } catch {
      // Ignore storage errors in restrictive modes
    }

    return referralData;
  }

  return null;
}

/**
 * Retrieve active AI attribution from session storage if present
 */
export function getActiveAIAttribution(): AIReferralData | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem('outreach_ai_attribution');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Initialize Google Analytics 4 script & dataLayer
 */
let isInitialized = false;

export function initGA(): void {
  if (isInitialized || typeof window === 'undefined') return;
  if (!isTrackingAllowed()) {
    console.debug('[Analytics] Tracking disabled due to DNT or privacy consent');
    return;
  }

  if (!GA_MEASUREMENT_ID) {
    console.debug('[Analytics] VITE_GA_MEASUREMENT_ID is not set. Analytics operating in mock mode.');
    return;
  }

  // Inject gtag.js script asynchronously
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };

  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, {
    send_page_view: false, // Managed manually via SPA route listener
    anonymize_ip: true,
    cookie_flags: 'SameSite=None;Secure',
  });

  isInitialized = true;

  // Check for AI referral on initial entry
  const aiRef = detectAIReferral();
  if (aiRef) {
    trackAIReferral(aiRef);
  }
}

/**
 * Send a custom or standard GA4 event
 */
export function trackEvent(eventName: string, params: Record<string, any> = {}): void {
  if (!isTrackingAllowed()) return;

  // Enrich event with persistent AI attribution if user arrived via AI search
  const aiAttribution = getActiveAIAttribution();
  const enrichedParams = {
    ...params,
    ...(aiAttribution ? { ai_source: aiAttribution.source, referred_by_ai: true } : {}),
  };

  if (typeof window !== 'undefined' && typeof window.gtag === 'function' && GA_MEASUREMENT_ID) {
    window.gtag('event', eventName, enrichedParams);
  } else {
    // Development or unconfigured diagnostic log
    if (import.meta.env.DEV) {
      console.debug(`[Analytics Event: ${eventName}]`, enrichedParams);
    }
  }
}

/**
 * Track SPA Page Views
 */
export function trackPageView(path: string, title?: string): void {
  if (!isTrackingAllowed()) return;

  const aiAttribution = getActiveAIAttribution();

  if (typeof window !== 'undefined' && typeof window.gtag === 'function' && GA_MEASUREMENT_ID) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: title || document.title,
      page_location: window.location.href,
      ...(aiAttribution ? { ai_source: aiAttribution.source, referred_by_ai: true } : {}),
    });
  } else if (import.meta.env.DEV) {
    console.debug(`[Analytics PageView: ${path}]`);
  }
}

/**
 * Track AI Referral Entry
 */
export function trackAIReferral(data: AIReferralData): void {
  trackEvent('ai_referral_session', {
    event_category: 'AI Referral',
    ai_source: data.source,
    landing_page: data.landingPage,
    referrer_url: data.referrer,
    is_ai_search: true,
  });
}

/**
 * Track Sign-Up Button Clicks (Hero, Navbar, Features, Footer)
 */
export function trackSignUpClick(location: string): void {
  trackEvent('sign_up_click', {
    event_category: 'Conversion Funnel',
    button_location: location,
  });
}

/**
 * Track Successful Sign-Up / Registration
 */
export function trackSignUpCompleted(userId?: string | number, method: string = 'clerk'): void {
  trackEvent('sign_up', {
    event_category: 'Conversion Funnel',
    method,
    ...(userId ? { user_id: String(userId) } : {}),
  });
}

/**
 * Track Chrome Extension Installation Clicks
 */
export function trackExtensionInstallClick(source: string): void {
  trackEvent('extension_install_click', {
    event_category: 'Acquisition',
    event_label: 'Chrome Web Store',
    source_location: source,
  });
}

/**
 * Track Pricing Interaction & Plan Selection
 */
export function trackPricingInteraction(planName: string, billingPeriod: string, price: number): void {
  trackEvent('select_item', {
    item_list_name: 'Outreach AI Subscriptions',
    items: [
      {
        item_id: `plan_${planName.toLowerCase()}`,
        item_name: planName,
        item_category: 'Subscription Plan',
        price,
        currency: 'INR',
        billing_period: billingPeriod,
      },
    ],
  });
}

/**
 * Track Purchase / Payment Success
 */
export function trackPurchase(orderId: string, planName: string, amount: number): void {
  trackEvent('purchase', {
    transaction_id: orderId,
    value: amount,
    currency: 'INR',
    items: [
      {
        item_id: `plan_${planName.toLowerCase()}`,
        item_name: planName,
        price: amount,
      },
    ],
  });
}

/**
 * Track Product Activation (First email sent, first contact extracted, first resume uploaded)
 */
export function trackProductActivation(action: 'first_resume_upload' | 'first_contact_import' | 'first_campaign_created' | 'first_email_sent', metadata: Record<string, any> = {}): void {
  trackEvent('product_activation', {
    event_category: 'Activation',
    activation_action: action,
    ...metadata,
  });
}
