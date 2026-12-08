import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');

if (!fs.existsSync(distDir)) {
  console.error('[Prerender] Error: dist directory not found. Please run vite build first.');
  process.exit(1);
}

const templatePath = path.join(distDir, 'index.html');
const templateHtml = fs.readFileSync(templatePath, 'utf8');

const BASE_URL = 'https://outreach.aditya07.me';
const OG_IMAGE = `${BASE_URL}/og-image.png`;

// Helper to replace head tags in template
function customizeHtml(template, { title, description, canonical, robots, ogType, jsonLd, bodyContent }) {
  let html = template;

  // Replace Title
  html = html.replace(/<title>.*?<\/title>/i, `<title>${title}</title>`);
  html = html.replace(/<meta name="title" content=".*?" \/>/i, `<meta name="title" content="${title}" />`);

  // Replace Description
  html = html.replace(/<meta name="description" content=".*?" \/>/i, `<meta name="description" content="${description}" />`);

  // Replace Robots
  const robotsTag = robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  html = html.replace(/<meta name="robots" content=".*?" \/>/i, `<meta name="robots" content="${robotsTag}" />`);

  // Replace Canonical
  html = html.replace(/<link rel="canonical" href=".*?" \/>/i, `<link rel="canonical" href="${canonical}" />`);

  // Replace OG tags
  html = html.replace(/<meta property="og:type" content=".*?" \/>/i, `<meta property="og:type" content="${ogType || 'website'}" />`);
  html = html.replace(/<meta property="og:url" content=".*?" \/>/i, `<meta property="og:url" content="${canonical}" />`);
  html = html.replace(/<meta property="og:title" content=".*?" \/>/i, `<meta property="og:title" content="${title}" />`);
  html = html.replace(/<meta property="og:description" content=".*?" \/>/i, `<meta property="og:description" content="${description}" />`);
  html = html.replace(/<meta property="og:image" content=".*?" \/>/i, `<meta property="og:image" content="${OG_IMAGE}" />`);

  // Replace Twitter tags
  html = html.replace(/<meta property="twitter:url" content=".*?" \/>/i, `<meta property="twitter:url" content="${canonical}" />`);
  html = html.replace(/<meta property="twitter:title" content=".*?" \/>/i, `<meta property="twitter:title" content="${title}" />`);
  html = html.replace(/<meta property="twitter:description" content=".*?" \/>/i, `<meta property="twitter:description" content="${description}" />`);
  html = html.replace(/<meta property="twitter:image" content=".*?" \/>/i, `<meta property="twitter:image" content="${OG_IMAGE}" />`);

  // Replace JSON-LD (always emit an object with top-level @context so parsers like Safari WebKit never read undefined["@context"])
  if (jsonLd) {
    const normalizedJsonLd = Array.isArray(jsonLd)
      ? {
          '@context': jsonLd.find((node) => node && typeof node['@context'] === 'string')?.['@context'] || 'https://schema.org',
          '@graph': jsonLd.map(({ '@context': _ctx, ...rest }) => rest),
        }
      : {
          '@context': jsonLd['@context'] || 'https://schema.org',
          ...jsonLd,
        };
    const jsonLdStr = JSON.stringify(normalizedJsonLd, null, 2);
    html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i, `<script type="application/ld+json">\n${jsonLdStr}\n    </script>`);
  }

  // Inject Body Content inside #root
  if (bodyContent) {
    html = html.replace('<div id="root"></div>', `<div id="root">${bodyContent}</div>`);
  }

  return html;
}

// -------------------------------------------------------------
// 1. Homepage Pre-rendered Content
// -------------------------------------------------------------
const homepageBody = `
<div class="min-h-screen bg-[#f3f8ff] text-neutral-900 font-sans selection:bg-[#2563eb]/20">
  <header class="w-full max-w-[1000px] mx-auto bg-white/95 backdrop-blur-md rounded-full px-6 py-2 flex items-center justify-between shadow-lg border border-white/20 my-4">
    <div class="flex items-center gap-2">
      <img alt="Outreach AI Logo" width="24" height="24" class="h-6 w-6 object-contain" src="/logo.png" />
      <a href="/" class="text-base font-black text-neutral-900 tracking-tight">Outreach AI</a>
    </div>
    <nav class="hidden md:flex gap-8 text-sm font-bold text-neutral-500" aria-label="Main Navigation">
      <a class="hover:text-black transition-colors" href="#features">Features</a>
      <a class="hover:text-black transition-colors" href="#how-it-works">How it works</a>
      <a class="hover:text-black transition-colors" href="/pricing">Pricing</a>
      <a class="hover:text-black transition-colors" href="#faq">FAQ</a>
      <a class="hover:text-black transition-colors" href="/support">Support</a>
    </nav>
    <div class="flex items-center gap-2">
      <a href="/pricing" class="px-5 py-2 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-full text-sm transition-colors">Get Started</a>
    </div>
  </header>

  <main>
    <section class="max-w-[1000px] mx-auto px-6 pt-12 pb-20 text-center">
      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold uppercase tracking-wider mb-6">
        AI Job Application Email Automation
      </span>
      <h1 class="text-4xl md:text-6xl font-black tracking-tight text-neutral-900 mb-6 leading-tight">
        Land Your Dream Engineering Role with AI Outreach
      </h1>
      <p class="text-lg md:text-xl text-neutral-600 max-w-2xl mx-auto mb-8 leading-relaxed">
        Extract verified recruiter email addresses from web pages and LinkedIn, draft hyper-personalized application emails using Grok & OpenAI, attach your resume, and send safely through your personal Gmail account via official Google OAuth.
      </p>
      <div class="flex flex-wrap items-center justify-center gap-4">
        <a href="/pricing" class="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-base shadow-lg transition-all">
          Start Sending Applications
        </a>
        <a href="https://chromewebstore.google.com/detail/outreach-ai-%E2%80%94-email-extra/lghahidlejpibjojgiokdghjjpmkhcnc" target="_blank" rel="noopener noreferrer" class="px-8 py-3.5 bg-white hover:bg-neutral-50 text-neutral-900 border border-neutral-300 font-bold rounded-xl text-base transition-all">
          Install Chrome Extension
        </a>
      </div>
    </section>

    <section id="features" class="max-w-[1000px] mx-auto px-6 py-16 border-t border-neutral-200">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-black text-neutral-900 tracking-tight">Engineered for Technical Job Seekers</h2>
        <p class="text-neutral-500 mt-2">Every feature you need to scale cold recruiter outreach without getting marked as spam.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <article class="p-6 bg-white rounded-2xl border border-neutral-200 shadow-sm">
          <h3 class="text-xl font-bold text-neutral-900 mb-2">Chrome Manifest V3 Email Extractor</h3>
          <p class="text-sm text-neutral-600 leading-relaxed">Extracts business emails from any company careers page or LinkedIn profile using 10 specialized extraction algorithms, filtering out noise and classification by role.</p>
        </article>
        <article class="p-6 bg-white rounded-2xl border border-neutral-200 shadow-sm">
          <h3 class="text-xl font-bold text-neutral-900 mb-2">Personalized AI Email Writing</h3>
          <p class="text-sm text-neutral-600 leading-relaxed">Generates tailored cold emails matching candidate skills, portfolio links, and internships to targeted job descriptions using advanced Grok and OpenAI models.</p>
        </article>
        <article class="p-6 bg-white rounded-2xl border border-neutral-200 shadow-sm">
          <h3 class="text-xl font-bold text-neutral-900 mb-2">Direct Gmail OAuth 2.0 Integration</h3>
          <p class="text-sm text-neutral-600 leading-relaxed">Connects securely to your personal Gmail account with restricted gmail.send scope. Tokens are encrypted at rest with AES-256 bank-grade encryption.</p>
        </article>
        <article class="p-6 bg-white rounded-2xl border border-neutral-200 shadow-sm">
          <h3 class="text-xl font-bold text-neutral-900 mb-2">Smart Queue & Warmup Engine</h3>
          <p class="text-sm text-neutral-600 leading-relaxed">Protects your sender reputation with randomized 5 to 15 minute dispatch delays, daily sending caps, and automated volume warmup curves.</p>
        </article>
      </div>
    </section>

    <section id="how-it-works" class="max-w-[1000px] mx-auto px-6 py-16 border-t border-neutral-200">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-black text-neutral-900 tracking-tight">Zero to Sent in 4 Minutes</h2>
        <p class="text-neutral-500 mt-2">A streamlined 4-step workflow to fast-track your job applications.</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="p-5 bg-white rounded-xl border border-neutral-200">
          <div class="text-blue-600 font-black text-2xl mb-2">01</div>
          <h3 class="font-bold text-neutral-900 mb-1">Upload Resume</h3>
          <p class="text-xs text-neutral-500">Upload your PDF resume. Our parsing engine highlights matching skillsets.</p>
        </div>
        <div class="p-5 bg-white rounded-xl border border-neutral-200">
          <div class="text-blue-600 font-black text-2xl mb-2">02</div>
          <h3 class="font-bold text-neutral-900 mb-1">Import Contacts</h3>
          <p class="text-xs text-neutral-500">Collect hiring emails using our Chrome Extension or upload CSV lists.</p>
        </div>
        <div class="p-5 bg-white rounded-xl border border-neutral-200">
          <div class="text-blue-600 font-black text-2xl mb-2">03</div>
          <h3 class="font-bold text-neutral-900 mb-1">Review AI Drafts</h3>
          <p class="text-xs text-neutral-500">Inspect unique personalized cold email pitches generated for each recipient.</p>
        </div>
        <div class="p-5 bg-white rounded-xl border border-neutral-200">
          <div class="text-blue-600 font-black text-2xl mb-2">04</div>
          <h3 class="font-bold text-neutral-900 mb-1">Send Safely</h3>
          <p class="text-xs text-neutral-500">Dispatch spaced emails with resumes attached directly from your Gmail.</p>
        </div>
      </div>
    </section>

    <section id="faq" class="max-w-[800px] mx-auto px-6 py-16 border-t border-neutral-200">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-black text-neutral-900 tracking-tight">Frequently Asked Questions</h2>
      </div>
      <div class="space-y-6">
        <article class="p-6 bg-white rounded-xl border border-neutral-200">
          <h3 class="text-lg font-bold text-neutral-900 mb-2">Is it safe to connect my Gmail account?</h3>
          <p class="text-sm text-neutral-600 leading-relaxed">Yes. We use Google's official OAuth 2.0 protocol with restricted sending permissions. We never see your password, and all access tokens are encrypted with AES-256 at rest.</p>
        </article>
        <article class="p-6 bg-white rounded-xl border border-neutral-200">
          <h3 class="text-lg font-bold text-neutral-900 mb-2">How does the AI email personalization work?</h3>
          <p class="text-sm text-neutral-600 leading-relaxed">Our AI cross-references your candidate profile (skills, portfolio, GitHub, LinkedIn) against company job requirements to draft individualized, conversational cold emails under 180 words.</p>
        </article>
        <article class="p-6 bg-white rounded-xl border border-neutral-200">
          <h3 class="text-lg font-bold text-neutral-900 mb-2">Can I review and edit drafts before sending?</h3>
          <p class="text-sm text-neutral-600 leading-relaxed">Yes. Every email enters an Outbox queue where you can inspect, edit, or cancel individual messages before automated delivery.</p>
        </article>
      </div>
    </section>
  </main>

  <footer class="w-full py-12 border-t border-neutral-200 bg-white">
    <div class="max-w-[1000px] mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
      <div>
        <div class="flex items-center gap-2 mb-2">
          <img alt="Outreach AI" width="20" height="20" class="h-5 w-5 object-contain" src="/logo.png" />
          <span class="font-bold text-neutral-900">Outreach AI</span>
        </div>
        <p class="text-xs text-neutral-500">Automate recruiter outreach with AI and secure Gmail OAuth.</p>
        <p class="text-xs text-neutral-400 mt-4">© 2026 Outreach AI. All rights reserved.</p>
      </div>
      <div>
        <h4 class="text-xs font-bold text-neutral-900 mb-3">Product</h4>
        <nav class="flex flex-col gap-2 text-xs text-neutral-500">
          <a class="hover:text-black" href="/#features">Features</a>
          <a class="hover:text-black" href="/pricing">Pricing</a>
          <a class="hover:text-black" href="/#how-it-works">How it works</a>
          <a class="hover:text-black" href="/support">Support</a>
        </nav>
      </div>
      <div>
        <h4 class="text-xs font-bold text-neutral-900 mb-3">Legal</h4>
        <nav class="flex flex-col gap-2 text-xs text-neutral-500">
          <a class="hover:text-black" href="/privacy">Privacy Policy</a>
          <a class="hover:text-black" href="/terms">Terms of Service</a>
        </nav>
      </div>
      <div>
        <h4 class="text-xs font-bold text-neutral-900 mb-3">Support</h4>
        <nav class="flex flex-col gap-2 text-xs text-neutral-500">
          <a class="hover:text-black" href="/support">Help Center</a>
          <a class="hover:text-black" href="mailto:support@outreach.aditya07.me">Email Support</a>
        </nav>
      </div>
    </div>
  </footer>
</div>
`;

// -------------------------------------------------------------
// 2. Pricing Page Pre-rendered Content
// -------------------------------------------------------------
const pricingBody = `
<div class="min-h-screen bg-slate-50 text-slate-900 font-sans py-12 px-6">
  <div class="max-w-6xl mx-auto space-y-8">
    <div class="flex items-center justify-between">
      <a href="/" class="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-slate-900 transition-colors font-bold">
        ← Back to home
      </a>
    </div>

    <header class="text-center space-y-3">
      <span class="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-800 text-[10px] font-bold uppercase tracking-wider">
        Transparent Pricing
      </span>
      <h1 class="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
        Choose a Plan to Unlock Outreach AI
      </h1>
      <p class="text-sm text-slate-500 max-w-lg mx-auto">
        Select one of our tailored plans below to instantly activate full access to AI campaigns, resume parsing, and sequential sending.
      </p>
    </header>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
      <article class="rounded-2xl p-6 bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
        <div>
          <span class="text-xs font-mono uppercase font-bold text-slate-400">Monthly Plan</span>
          <div class="text-3xl font-black text-slate-900 mt-2 mb-4">₹299 <span class="text-xs text-slate-400 font-normal">/month</span></div>
          <ul class="space-y-2.5 text-xs text-slate-600">
            <li>✓ Unlimited AI Drafts</li>
            <li>✓ Chrome MV3 Email Extractor</li>
            <li>✓ Gmail OAuth Integration</li>
            <li>✓ Outbox Review Queue</li>
            <li>✓ PDF Resume Attachments</li>
          </ul>
        </div>
        <a href="/pricing" class="mt-8 block text-center py-2.5 rounded-xl border border-slate-300 font-bold text-xs hover:bg-slate-900 hover:text-white transition-colors">Start Monthly</a>
      </article>

      <article class="rounded-2xl p-6 bg-blue-50/60 border-2 border-blue-500 shadow-md flex flex-col justify-between relative">
        <span class="absolute top-0 right-6 -translate-y-1/2 bg-blue-600 text-white font-bold text-[10px] px-3 py-0.5 rounded-full uppercase">Most Popular</span>
        <div>
          <span class="text-xs font-mono uppercase font-bold text-blue-600">6-Month Plan</span>
          <div class="text-3xl font-black text-slate-900 mt-2 mb-4">₹1,599 <span class="text-xs text-slate-500 font-normal">/6 months</span></div>
          <ul class="space-y-2.5 text-xs text-slate-700">
            <li>✓ Everything in Monthly</li>
            <li>✓ Save 11% semi-annually</li>
            <li>✓ Priority Email Queueing</li>
            <li>✓ Full Contact Management</li>
            <li>✓ Automated Volume Warmup</li>
          </ul>
        </div>
        <a href="/pricing" class="mt-8 block text-center py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-colors">Select 6-Month Plan</a>
      </article>

      <article class="rounded-2xl p-6 bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
        <div>
          <span class="text-xs font-mono uppercase font-bold text-slate-400">Yearly Plan</span>
          <div class="text-3xl font-black text-slate-900 mt-2 mb-4">₹2,999 <span class="text-xs text-slate-400 font-normal">/year</span></div>
          <ul class="space-y-2.5 text-xs text-slate-600">
            <li>✓ Full 12 Months Access</li>
            <li>✓ Maximum Annual Savings</li>
            <li>✓ Priority Feature Access</li>
            <li>✓ Priority Customer Support</li>
          </ul>
        </div>
        <a href="/pricing" class="mt-8 block text-center py-2.5 rounded-xl border border-slate-300 font-bold text-xs hover:bg-slate-900 hover:text-white transition-colors">Select Yearly Plan</a>
      </article>
    </div>

    <section class="mt-12 bg-white rounded-2xl p-6 border border-slate-200">
      <h2 class="text-xl font-bold text-slate-900 mb-4">Detailed Plan Comparison</h2>
      <p class="text-xs text-slate-500 mb-4">Every Outreach AI plan includes secure Google OAuth sending, Chrome Manifest V3 email extraction, and automated delivery spacing to protect domain reputation.</p>
      <table class="w-full text-left text-xs text-slate-700">
        <thead>
          <tr class="border-b border-slate-200">
            <th class="py-2.5 font-bold">Feature</th>
            <th class="py-2.5 font-bold">Monthly Plan</th>
            <th class="py-2.5 font-bold">6-Month Plan</th>
            <th class="py-2.5 font-bold">Yearly Plan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr>
            <td class="py-2.5 font-medium">Personalized AI Cold Email Drafts</td>
            <td class="py-2.5">Unlimited</td>
            <td class="py-2.5">Unlimited</td>
            <td class="py-2.5">Unlimited</td>
          </tr>
          <tr>
            <td class="py-2.5 font-medium">Chrome Manifest V3 Extractor</td>
            <td class="py-2.5">Full Access</td>
            <td class="py-2.5">Full Access</td>
            <td class="py-2.5">Full Access</td>
          </tr>
          <tr>
            <td class="py-2.5 font-medium">Gmail OAuth 2.0 Direct Dispatch</td>
            <td class="py-2.5">Included</td>
            <td class="py-2.5">Included</td>
            <td class="py-2.5">Included</td>
          </tr>
          <tr>
            <td class="py-2.5 font-medium">Queue Delay Randomizer (300s-900s)</td>
            <td class="py-2.5">Standard</td>
            <td class="py-2.5">Priority</td>
            <td class="py-2.5">Priority</td>
          </tr>
          <tr>
            <td class="py-2.5 font-medium">Pricing / Term</td>
            <td class="py-2.5 font-bold">₹299 / mo</td>
            <td class="py-2.5 font-bold">₹1,599 / 6 mo</td>
            <td class="py-2.5 font-bold">₹2,999 / yr</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</div>
`;

// -------------------------------------------------------------
// 3. Support Page Pre-rendered Content
// -------------------------------------------------------------
const supportBody = `
<div class="min-h-screen bg-slate-50 text-slate-900 font-sans py-16 px-6">
  <div class="max-w-[1000px] mx-auto space-y-8">
    <a href="/" class="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-slate-900 transition-colors font-bold">
      ← Back to home
    </a>

    <header class="border-b border-slate-200 pb-6">
      <h1 class="text-3xl font-extrabold tracking-tight text-slate-900">Help & Support Center</h1>
      <p class="text-sm text-slate-500 mt-1">Get support, check guides, and search frequently asked questions about Outreach AI.</p>
    </header>

    <section class="space-y-6">
      <h2 class="text-2xl font-bold text-slate-900">Frequently Asked Questions</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article class="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <h3 class="text-base font-bold text-slate-900 mb-2">How does the AI personalization work?</h3>
          <p class="text-xs text-slate-600 leading-relaxed">Our engine parses your candidate profile (portfolio, GitHub, LinkedIn links) and uploaded resumes alongside target job descriptions or recruiter roles to draft unique, tailored job applications.</p>
        </article>
        <article class="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <h3 class="text-base font-bold text-slate-900 mb-2">Is my Gmail OAuth connection secure?</h3>
          <p class="text-xs text-slate-600 leading-relaxed">Yes. Security is our top priority. We request restricted Gmail API send scopes only. OAuth refresh tokens are stored using AES-256 bank-grade encryption at rest.</p>
        </article>
        <article class="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <h3 class="text-base font-bold text-slate-900 mb-2">How many emails can I send per day?</h3>
          <p class="text-xs text-slate-600 leading-relaxed">Limits are determined by your personal Gmail or Google Workspace quotas (typically 500/day for personal Gmail). We recommend spacing emails out using our Outbox Queue with randomized delays.</p>
        </article>
        <article class="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <h3 class="text-base font-bold text-slate-900 mb-2">What resume formats are supported?</h3>
          <p class="text-xs text-slate-600 leading-relaxed">We support PDF files up to 5MB. PDF ensures reliable parsing and formatted attachments.</p>
        </article>
      </div>
    </section>
  </div>
</div>
`;

// -------------------------------------------------------------
// 4. Privacy Policy Pre-rendered Content
// -------------------------------------------------------------
const privacyBody = `
<div class="min-h-screen bg-zinc-950 text-neutral-100 font-sans py-16 px-6 flex flex-col items-center">
  <div class="max-w-3xl w-full space-y-8">
    <a href="/" class="inline-flex items-center gap-2 text-xs text-neutral-400 hover:text-neutral-200 transition-colors">
      ← Back to home
    </a>

    <header class="border-b border-neutral-900 pb-6">
      <h1 class="text-3xl font-black tracking-tight text-neutral-100">Privacy Policy</h1>
      <p class="text-xs text-neutral-500 mt-1">Last Updated: July 10, 2026</p>
    </header>

    <div class="space-y-6 text-xs text-neutral-300 leading-relaxed font-sans">
      <section class="space-y-2">
        <h2 class="text-sm font-bold text-neutral-200">1. Information We Collect</h2>
        <p>We collect information to provide a better outreach experience. This includes information you provide directly, such as your profile metadata (name, phone, portfolio links) and any contact lists or resumes you upload to our platform. We also collect OAuth tokens from your connected Google Account to authorize sending emails on your behalf.</p>
      </section>

      <section class="space-y-2">
        <h2 class="text-sm font-bold text-neutral-200">2. Google User Data & OAuth Compliance</h2>
        <p>Outreach AI accesses Google user data only after the user explicitly grants permission through secure Google Sign-In. We request only the Gmail Send permission (https://www.googleapis.com/auth/gmail.send) to send emails that you explicitly create, review, or authorize. We do not read, access, modify, or delete your Gmail inbox, messages, metadata, or settings.</p>
      </section>

      <section class="space-y-2">
        <h2 class="text-sm font-bold text-neutral-200">3. Data Security & Encryption</h2>
        <p>All sensitive credentials, including Google OAuth tokens, are encrypted at rest using industry-standard AES-256-CBC encryption with unique initialization vectors.</p>
      </section>
    </div>
  </div>
</div>
`;

// -------------------------------------------------------------
// 5. Terms of Service Pre-rendered Content
// -------------------------------------------------------------
const termsBody = `
<div class="min-h-screen bg-zinc-950 text-neutral-100 font-sans py-16 px-6 flex flex-col items-center">
  <div class="max-w-3xl w-full space-y-8">
    <a href="/" class="inline-flex items-center gap-2 text-xs text-neutral-400 hover:text-neutral-200 transition-colors">
      ← Back to home
    </a>

    <header class="border-b border-neutral-900 pb-6">
      <h1 class="text-3xl font-black tracking-tight text-neutral-100">Terms of Service</h1>
      <p class="text-xs text-neutral-500 mt-1">Last Updated: July 10, 2026</p>
    </header>

    <div class="space-y-6 text-xs text-neutral-300 leading-relaxed font-sans">
      <section class="space-y-2">
        <h2 class="text-sm font-bold text-neutral-200">1. License and Service Access</h2>
        <p>By subscribing to Outreach AI, you are granted a non-transferable license to access the automated cold email platform and Chrome extension in compliance with these terms. Users must maintain valid credentials and use the service in good faith.</p>
      </section>

      <section class="space-y-2">
        <h2 class="text-sm font-bold text-neutral-200">2. Responsible Sending & Anti-Spam Policy</h2>
        <p>Users must comply with applicable communication laws and recipient consent rules. Outreach AI is designed for targeted, professional job application outreach, not unsolicited commercial spam. Prohibited activities include:</p>
        <ul class="list-disc pl-5 space-y-1 text-neutral-400">
          <li>Sending bulk unsolicited marketing or commercial advertising blasts</li>
          <li>Distributing harmful, fraudulent, or deceptive application materials</li>
          <li>Exceeding Google Workspace or personal Gmail daily sending limits</li>
          <li>Attempting to bypass built-in sending delays or domain reputation safeguards</li>
        </ul>
      </section>

      <section class="space-y-2">
        <h2 class="text-sm font-bold text-neutral-200">3. Google API Limits and Compliance</h2>
        <p>Outreach AI operates independently of Google LLC. Your account utilization must adhere to Gmail sending limits and Google's Developer Policy. Access to Google services is granted on an as-is basis subject to Google's terms.</p>
      </section>

      <section class="space-y-2">
        <h2 class="text-sm font-bold text-neutral-200">4. Subscription Billing & Cancellations</h2>
        <p>All subscription plans (Monthly, 6-Month, and Yearly) grant full access to candidate profile customization, resume parsing, and campaign management. Cancellations can be performed directly through your account settings or support portal.</p>
      </section>
    </div>
  </div>
</div>
`;

// -------------------------------------------------------------
// 6. 404 Error Page Content
// -------------------------------------------------------------
const notFoundBody = `
<div class="min-h-screen bg-slate-900 text-white font-sans flex flex-col items-center justify-center p-6 text-center">
  <div class="max-w-md space-y-4">
    <div class="text-6xl font-black text-blue-500">404</div>
    <h1 class="text-2xl font-bold tracking-tight">Page Not Found</h1>
    <p class="text-sm text-slate-400">The page you requested does not exist or has been moved.</p>
    <div class="pt-4">
      <a href="/" class="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors inline-block">
        Return to Homepage
      </a>
    </div>
  </div>
</div>
`;

// -------------------------------------------------------------
// Route Definitions
// -------------------------------------------------------------
const blogPostsPath = path.resolve(__dirname, '../src/data/blogPosts.json');
const blogPosts = fs.existsSync(blogPostsPath) ? JSON.parse(fs.readFileSync(blogPostsPath, 'utf8')) : [];

function renderPostContentToHtml(content) {
  const lines = content.split('\n');
  let html = '';
  let inList = false;
  let inCode = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    if (line.startsWith('```')) {
      if (inCode) {
        html += '</code></pre>\n';
        inCode = false;
      } else {
        if (inList) { html += '</ul>\n'; inList = false; }
        html += '<pre class="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs overflow-x-auto my-4 font-mono"><code>';
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      html += line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '\n';
      continue;
    }

    if (line.startsWith('### ')) {
      if (inList) { html += '</ul>\n'; inList = false; }
      html += `<h3 class="text-xl font-bold text-slate-900 mt-6 mb-3">${line.slice(4).trim()}</h3>\n`;
    } else if (line.startsWith('## ')) {
      if (inList) { html += '</ul>\n'; inList = false; }
      html += `<h2 class="text-2xl font-black text-slate-900 mt-8 mb-4 pb-2 border-b border-slate-200">${line.slice(3).trim()}</h2>\n`;
    } else if (line.startsWith('- ')) {
      if (!inList) { html += '<ul class="list-disc pl-5 my-4 space-y-1 text-slate-700">\n'; inList = true; }
      html += `<li>${line.slice(2).trim()}</li>\n`;
    } else if (line.trim().length > 0) {
      if (inList) { html += '</ul>\n'; inList = false; }
      html += `<p class="my-3 text-slate-700 leading-relaxed">${line.trim()}</p>\n`;
    } else {
      if (inList) { html += '</ul>\n'; inList = false; }
    }
  }

  if (inList) html += '</ul>\n';
  if (inCode) html += '</code></pre>\n';
  return html;
}

const routes = [
  {
    filePath: 'index.html',
    title: 'Outreach AI – AI Job Application & Recruiter Email Automation',
    description: 'Automate personalized job applications and recruiter outreach with AI, Chrome MV3 email extraction, and secure Gmail OAuth. Send tailored cold emails with resumes attached.',
    canonical: `${BASE_URL}/`,
    bodyContent: homepageBody,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${BASE_URL}/#website`,
        "url": `${BASE_URL}/`,
        "name": "Outreach AI",
        "description": "Automate personalized recruiter email outreach with AI, Chrome MV3 email extraction, and secure Gmail OAuth."
      },
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": `${BASE_URL}/#organization`,
        "name": "Outreach AI",
        "url": BASE_URL,
        "logo": `${BASE_URL}/logo.png`,
        "sameAs": [
          "https://github.com/aditya-07/Outreach-AI",
          "https://aditya07.me",
          "https://chromewebstore.google.com/detail/outreach-ai-%E2%80%94-email-extra/lghahidlejpibjojgiokdghjjpmkhcnc"
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "@id": `${BASE_URL}/#software`,
        "name": "Outreach AI",
        "operatingSystem": "Web, Chrome OS, Windows, macOS, Linux",
        "applicationCategory": "BusinessApplication",
        "description": "Outreach AI helps job seekers automate personalized Gmail job application emails using secure Google OAuth, AI-generated drafts, recruiter management, and campaign tracking.",
        "url": `${BASE_URL}/`,
        "offers": {
          "@type": "Offer",
          "price": "299",
          "priceCurrency": "INR"
        },
        "creator": {
          "@type": "Organization",
          "name": "Outreach AI",
          "url": BASE_URL
        }
      }
    ]
  },
  {
    filePath: 'pricing/index.html',
    title: 'Pricing Plans & Subscriptions | Outreach AI',
    description: 'Explore flexible pricing plans for Outreach AI. Unlock unlimited AI email generation, Chrome extension recruiter scraping, and automated outbox scheduling.',
    canonical: `${BASE_URL}/pricing`,
    bodyContent: pricingBody,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/` },
          { "@type": "ListItem", "position": 2, "name": "Pricing", "item": `${BASE_URL}/pricing` }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "Outreach AI Subscription",
        "description": "Full access to AI cold email generation, Chrome recruiter email extractor, and Gmail OAuth automated sending.",
        "offers": [
          { "@type": "Offer", "name": "Monthly Plan", "price": "299", "priceCurrency": "INR" },
          { "@type": "Offer", "name": "6-Month Plan", "price": "1599", "priceCurrency": "INR" },
          { "@type": "Offer", "name": "Yearly Plan", "price": "2999", "priceCurrency": "INR" }
        ]
      }
    ]
  },
  {
    filePath: 'support/index.html',
    title: 'Help Center & FAQ | Outreach AI',
    description: 'Find answers to common questions about Outreach AI, Gmail OAuth security, AI email generation, sending limits, and account support.',
    canonical: `${BASE_URL}/support`,
    bodyContent: supportBody,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/` },
          { "@type": "ListItem", "position": 2, "name": "Support", "item": `${BASE_URL}/support` }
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
  },
  {
    filePath: 'privacy/index.html',
    title: 'Privacy Policy & Google API Disclosure | Outreach AI',
    description: 'Read how Outreach AI protects your personal information and candidate resumes, with strict Google OAuth API compliance and zero unauthorized data access.',
    canonical: `${BASE_URL}/privacy`,
    ogType: 'article',
    bodyContent: privacyBody,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/` },
          { "@type": "ListItem", "position": 2, "name": "Privacy Policy", "item": `${BASE_URL}/privacy` }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${BASE_URL}/privacy#webpage`,
        "url": `${BASE_URL}/privacy`,
        "name": "Privacy Policy & Google API Disclosure | Outreach AI",
        "description": "Read how Outreach AI protects your personal information and candidate resumes, with strict Google OAuth API compliance and zero unauthorized data access.",
        "isPartOf": { "@id": `${BASE_URL}/#website` },
        "inLanguage": "en-US"
      }
    ]
  },
  {
    filePath: 'terms/index.html',
    title: 'Terms of Service & Usage Agreement | Outreach AI',
    description: 'Review the terms and conditions for using the Outreach AI platform, recruiter outreach automation software, and Chrome extension.',
    canonical: `${BASE_URL}/terms`,
    ogType: 'article',
    bodyContent: termsBody,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/` },
          { "@type": "ListItem", "position": 2, "name": "Terms of Service", "item": `${BASE_URL}/terms` }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${BASE_URL}/terms#webpage`,
        "url": `${BASE_URL}/terms`,
        "name": "Terms of Service & Usage Agreement | Outreach AI",
        "description": "Review the terms and conditions for using the Outreach AI platform, recruiter outreach automation software, and Chrome extension.",
        "isPartOf": { "@id": `${BASE_URL}/#website` },
        "inLanguage": "en-US"
      }
    ]
  },
  {
    filePath: 'blog/index.html',
    title: 'Recruiter Outreach, Cold Email & Career Guides | Outreach AI Blog',
    description: 'Actionable guides, proven cold email templates, and AI outreach workflows for job seekers, software engineers, and career switchers.',
    canonical: `${BASE_URL}/blog`,
    bodyContent: `<div class="min-h-screen bg-slate-50 text-slate-900 py-16 px-6 flex flex-col items-center"><div class="max-w-[1000px] w-full space-y-8"><h1 class="text-3xl font-black text-slate-900">Outreach AI Blog & Guides</h1><p class="text-sm text-slate-600">Actionable guides, proven cold email templates, and AI outreach workflows.</p><div class="grid grid-cols-1 md:grid-cols-2 gap-6">${blogPosts.map(p => `<article class="bg-white p-6 rounded-2xl border border-slate-200"><span class="text-xs font-bold text-blue-600">${p.category}</span><h2 class="text-lg font-bold text-slate-900 mt-2"><a href="/blog/${p.slug}">${p.title}</a></h2><p class="text-xs text-slate-600 mt-2">${p.summary}</p><div class="mt-4 pt-4 border-t border-slate-100 flex justify-between text-xs text-slate-500"><span>${p.author.name}</span><span>${p.readTime}</span></div></article>`).join('')}</div></div></div>`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/` },
          { "@type": "ListItem", "position": 2, "name": "Blog", "item": `${BASE_URL}/blog` }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": `${BASE_URL}/blog#collection`,
        "name": "Outreach AI Blog & Guides",
        "description": "Actionable guides, proven cold email templates, and AI outreach workflows.",
        "url": `${BASE_URL}/blog`,
        "isPartOf": { "@id": `${BASE_URL}/#website` }
      }
    ]
  },
  ...blogPosts.map(p => ({
    filePath: `blog/${p.slug}/index.html`,
    title: p.metaTitle,
    description: p.metaDescription,
    canonical: `${BASE_URL}/blog/${p.slug}`,
    ogType: 'article',
    bodyContent: `<div class="min-h-screen bg-slate-50 text-slate-900 py-16 px-6 flex flex-col items-center">
      <div class="max-w-[800px] w-full space-y-8">
        <nav aria-label="Breadcrumb" class="mb-4">
          <ol class="flex items-center space-x-2 text-xs text-slate-500">
            <li><a href="/" class="hover:text-blue-600 transition-colors">Home</a></li>
            <li>/</li>
            <li><a href="/blog" class="hover:text-blue-600 transition-colors">Blog</a></li>
            <li>/</li>
            <li class="text-slate-900 font-medium truncate max-w-[300px]">${p.title}</li>
          </ol>
        </nav>
        <div>
          <span class="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold uppercase tracking-wider mb-3">${p.category}</span>
          <h1 class="text-3xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight">${p.title}</h1>
          <div class="mt-4 flex items-center gap-3 text-xs text-slate-500 pb-6 border-b border-slate-200">
            <span>Published on ${p.datePublished}</span>
            <span>•</span>
            <span>By <a href="${p.author.url}" class="font-semibold text-slate-700 hover:text-blue-600">${p.author.name}</a> (${p.author.role})</span>
            <span>•</span>
            <span>${p.readTime}</span>
          </div>
        </div>
        <div class="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm text-base text-slate-700 font-medium leading-relaxed">
          ${p.summary}
        </div>
        <div class="prose prose-slate max-w-none text-slate-800 leading-relaxed">
          ${renderPostContentToHtml(p.content)}
        </div>
        <div class="my-10 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl">
          <h3 class="text-lg font-bold text-slate-900 mb-2">Automate Your Recruiter Outreach with Outreach AI</h3>
          <p class="text-sm text-slate-600 mb-4">Extract verified recruiter emails from any site in 1 click, generate personalized emails with AI, and schedule safe sending with humanized delays.</p>
          <div class="flex flex-wrap gap-3">
            <a href="/pricing" class="px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-xs hover:bg-blue-700 transition-all shadow-sm">Explore Free Trial & Plans</a>
            <a href="/" class="px-5 py-2.5 bg-white border border-slate-300 text-slate-800 font-bold rounded-xl text-xs hover:bg-slate-50 transition-all">How It Works</a>
          </div>
        </div>
        ${p.faqs && p.faqs.length > 0 ? `
        <div class="mt-12 pt-8 border-t border-slate-200">
          <h2 class="text-2xl font-black text-slate-900 mb-6">Frequently Asked Questions</h2>
          <div class="space-y-4">
            ${p.faqs.map(f => `
            <div class="p-5 bg-white border border-slate-200 rounded-xl">
              <h3 class="font-bold text-slate-900 text-base mb-2">${f.question}</h3>
              <p class="text-sm text-slate-600 leading-relaxed">${f.answer}</p>
            </div>
            `).join('')}
          </div>
        </div>` : ''}
        <div class="mt-12 pt-8 border-t border-slate-200">
          <h3 class="text-xl font-black text-slate-900 mb-4">Recommended Next Reads</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${blogPosts.filter(o => o.slug !== p.slug).slice(0, 2).map(r => `
            <a href="/blog/${r.slug}" class="p-5 bg-white rounded-xl border border-slate-200 hover:border-blue-500 hover:shadow-sm transition-all block">
              <span class="text-[11px] font-bold text-blue-600 uppercase tracking-wider">${r.category}</span>
              <h4 class="font-bold text-sm text-slate-900 mt-1">${r.title}</h4>
              <p class="text-xs text-slate-500 mt-2 line-clamp-2">${r.summary}</p>
            </a>
            `).join('')}
          </div>
        </div>
      </div>
    </div>`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/` },
          { "@type": "ListItem", "position": 2, "name": "Blog", "item": `${BASE_URL}/blog` },
          { "@type": "ListItem", "position": 3, "name": p.title, "item": `${BASE_URL}/blog/${p.slug}` }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "Article",
        "@id": `${BASE_URL}/blog/${p.slug}#article`,
        "headline": p.title,
        "description": p.metaDescription,
        "url": `${BASE_URL}/blog/${p.slug}`,
        "datePublished": p.datePublished,
        "dateModified": p.dateModified,
        "author": {
          "@type": "Person",
          "name": p.author.name,
          "url": p.author.url,
          "jobTitle": p.author.role
        },
        "publisher": { "@id": `${BASE_URL}/#organization` },
        "mainEntityOfPage": { "@type": "WebPage", "@id": `${BASE_URL}/blog/${p.slug}` },
        "inLanguage": "en-US"
      },
      ...(p.faqs && p.faqs.length > 0 ? [{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": p.faqs.map(f => ({
          "@type": "Question",
          "name": f.question,
          "acceptedAnswer": { "@type": "Answer", "text": f.answer }
        }))
      }] : [])
    ]
  })),
  {
    filePath: '404.html',
    title: '404 Page Not Found | Outreach AI',
    description: 'The page you requested could not be found.',
    canonical: `${BASE_URL}/404`,
    robots: 'noindex, nofollow',
    bodyContent: notFoundBody,
  }
];

console.log('[Prerender] Generating static HTML pages with full semantic DOM and unique SEO metadata...');

for (const route of routes) {
  const destPath = path.join(distDir, route.filePath);
  const destDir = path.dirname(destPath);
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  const renderedHtml = customizeHtml(templateHtml, route);
  fs.writeFileSync(destPath, renderedHtml, 'utf8');
  console.log(`[Prerender] -> ${route.filePath} (${renderedHtml.length} bytes)`);

  // Also write clean root html file if inside subfolder to prevent trailing slash 301s
  if (route.filePath.includes('/index.html')) {
    const cleanFileName = route.filePath.replace('/index.html', '.html');
    const cleanFilePath = path.join(distDir, cleanFileName);
    fs.writeFileSync(cleanFilePath, renderedHtml, 'utf8');
    console.log(`[Prerender] -> ${cleanFileName} (${renderedHtml.length} bytes)`);
  }
}

console.log('[Prerender] All public static pages successfully pre-rendered!');
