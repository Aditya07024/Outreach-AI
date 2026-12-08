import React, { useEffect } from 'react';

export interface SEOHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  robots?: string;
  ogType?: 'website' | 'article' | 'product';
  ogImage?: string;
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
}

const BASE_URL = 'https://outreach.aditya07.me';
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.png`;

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  canonicalPath = '/',
  robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  jsonLd,
}) => {
  useEffect(() => {
    // 1. Update Title
    document.title = title;

    // Helper to safely set meta tags
    const setMetaTag = (selector: string, attr: string, value: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        if (selector.startsWith('meta[name=')) {
          const name = selector.match(/name="([^"]+)"/)?.[1];
          if (name) el.setAttribute('name', name);
        } else if (selector.startsWith('meta[property=')) {
          const prop = selector.match(/property="([^"]+)"/)?.[1];
          if (prop) el.setAttribute('property', prop);
        }
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };

    // 2. Primary Meta Tags
    setMetaTag('meta[name="title"]', 'content', title);
    setMetaTag('meta[name="description"]', 'content', description);
    setMetaTag('meta[name="robots"]', 'content', robots);

    // 3. Canonical Link
    const cleanPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    const fullCanonical = cleanPath === '/' ? `${BASE_URL}/` : `${BASE_URL}${cleanPath}`;
    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', fullCanonical);

    // 4. Open Graph Tags
    setMetaTag('meta[property="og:type"]', 'content', ogType);
    setMetaTag('meta[property="og:url"]', 'content', fullCanonical);
    setMetaTag('meta[property="og:title"]', 'content', title);
    setMetaTag('meta[property="og:description"]', 'content', description);
    setMetaTag('meta[property="og:image"]', 'content', ogImage);
    setMetaTag('meta[property="og:image:width"]', 'content', '1200');
    setMetaTag('meta[property="og:image:height"]', 'content', '630');

    // 5. Twitter Card Tags
    setMetaTag('meta[property="twitter:card"]', 'content', 'summary_large_image');
    setMetaTag('meta[property="twitter:url"]', 'content', fullCanonical);
    setMetaTag('meta[property="twitter:title"]', 'content', title);
    setMetaTag('meta[property="twitter:description"]', 'content', description);
    setMetaTag('meta[property="twitter:image"]', 'content', ogImage);

    // 6. JSON-LD Structured Data (normalize arrays to @graph so root always defines @context)
    const existingJsonLd = document.getElementById('dynamic-jsonld');
    if (existingJsonLd) {
      existingJsonLd.remove();
    }

    if (jsonLd && (!Array.isArray(jsonLd) || jsonLd.length > 0)) {
      const normalizedJsonLd = Array.isArray(jsonLd)
        ? {
            '@context': jsonLd.find((node) => node && typeof node['@context'] === 'string')?.['@context'] || 'https://schema.org',
            '@graph': jsonLd.map(({ '@context': _ctx, ...rest }) => rest),
          }
        : {
            '@context': jsonLd['@context'] || 'https://schema.org',
            ...jsonLd,
          };
      const script = document.createElement('script');
      script.id = 'dynamic-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(normalizedJsonLd);
      document.head.appendChild(script);
    }

    return () => {
      // Cleanup dynamic JSON-LD on unmount
      const script = document.getElementById('dynamic-jsonld');
      if (script) script.remove();
    };
  }, [title, description, canonicalPath, robots, ogType, ogImage, jsonLd]);

  return null;
};
