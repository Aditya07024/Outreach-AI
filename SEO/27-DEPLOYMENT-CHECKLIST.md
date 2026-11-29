# Outreach AI — Production Deployment & Release Checklist

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Author:** Principal QA Engineer & DevOps / Technical SEO Auditor  
**Target Domain:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Deliverable:** [27-DEPLOYMENT-CHECKLIST.md](file:///Users/aditya/Desktop/Outreach-AI/SEO/27-DEPLOYMENT-CHECKLIST.md)  
**Safety Protocol:** **NO CHANGES ARE TO BE DEPLOYED AUTOMATICALLY. THIS CHECKLIST REQUIRES EXPLICIT USER APPROVAL BEFORE EXECUTION.**

---

## 1. Pre-Deployment Verification Gate (All Passed Locally)

Before triggering any production deployment pipeline, ensure all local validation gates have passed:

- [x] **Frontend TypeScript & Build Gate:**
  ```bash
  cd frontend && npm run build
  # Verification: Exit code 0, dist/ contains index.html, pricing.html, blog.html, etc.
  ```
- [x] **Static Prerender Verification:**
  - `dist/index.html` (16,192 bytes)
  - `dist/pricing/index.html` and `dist/pricing.html` (11,418 bytes)
  - `dist/support/index.html` and `dist/support.html` (8,502 bytes)
  - `dist/privacy/index.html` and `dist/privacy.html` (7,321 bytes)
  - `dist/terms/index.html` and `dist/terms.html` (7,871 bytes)
  - `dist/blog/index.html` and `dist/blog.html` (10,772 bytes)
  - All 8 blog articles generated in `dist/blog/:slug/index.html` and `dist/blog/:slug.html`
  - `dist/404.html` (6,323 bytes)
- [x] **Backend TypeScript & Build Gate:**
  ```bash
  cd backend && npm run build
  # Verification: Exit code 0, dist/ compiled clean.
  ```
- [x] **Chrome Extension TypeScript & Build Gate:**
  ```bash
  cd extension && npm run typecheck && npm run build
  # Verification: Exit code 0, extension/extension.zip created.
  ```
- [x] **SEO Prompt Master Live Audit:**
  ```bash
  node .seo-prompt-master/tools/seo-audit.mjs --url http://localhost:4175 --max 40
  # Verification: SEO Score 98/100, GEO Score 95/100, 0 P1s, 0 P2s.
  ```

---

## 2. Frontend Production Deployment (Vercel / Edge Host)

### Step 1: Git Commit & Branch Review
1. Review git status:
   ```bash
   git status
   ```
2. Create release branch or commit cleanly:
   ```bash
   git checkout -b release/seo-performance-blog-v2
   git add frontend/ backend/ extension/ SEO/
   git commit -m "feat(seo): complete technical seo, schema, performance, geo & blog architecture"
   ```

### Step 2: Vercel Build Configuration Check
Ensure the Vercel project configuration matches:
- **Root Directory:** `frontend`
- **Build Command:** `npm run build` (This automatically runs `tsc -b && vite build && node scripts/prerender.mjs`)
- **Output Directory:** `dist`
- **Install Command:** `npm install`

### Step 3: Verify `vercel.json` Settings
Confirm that `frontend/vercel.json` contains:
```json
{
  "cleanUrls": true,
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/(.*)\\.(png|jpg|jpeg|svg|webp|ico)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=86400, stale-while-revalidate=604800" }]
    },
    {
      "source": "/(.*)\\.(html|json|xml|txt)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=0, must-revalidate" }]
    }
  ]
}
```

### Step 4: Environment Variables Audit (Vercel)
Ensure the following environment variables are configured in the Vercel project settings:
- `VITE_CLERK_PUBLISHABLE_KEY`: Valid production Clerk publishable key.
- `VITE_API_URL`: `https://api.outreachai.aditya07.me` (or production backend URL).
- `VITE_GA_MEASUREMENT_ID`: Valid GA4 measurement ID (`G-XXXXXXXXXX`).

---

## 3. Backend Production Deployment (Render / Cloud Host)

### Step 1: Prisma Migrations
Verify database schema is synchronized:
```bash
cd backend && npx prisma migrate deploy
```

### Step 2: Environment Variables Audit (Backend)
Confirm the production environment contains:
- `DATABASE_URL`: PostgreSQL connection string with SSL enabled.
- `CLERK_SECRET_KEY`: Production Clerk secret key.
- `CLERK_WEBHOOK_SECRET`: Production Clerk webhook secret.
- `ENCRYPTION_KEY`: 32-byte hexadecimal key for AES-256 token encryption.
- `GOOGLE_CLIENT_ID`: Google OAuth 2.0 Client ID for Gmail integration.
- `GOOGLE_CLIENT_SECRET`: Google OAuth 2.0 Client Secret.
- `GOOGLE_REDIRECT_URI`: `https://outreach.aditya07.me/settings` (or backend callback).
- `OPENAI_API_KEY`: Valid OpenAI key for email generation.
- `GROK_API_KEY`: Valid xAI/Grok key for email customization.
- `GSC_CLIENT_ID`: (Optional) Google Search Console OAuth client ID.
- `GSC_CLIENT_SECRET`: (Optional) Google Search Console OAuth secret.

---

## 4. Post-Deployment Verification Gate (Live Production)

Immediately following production deployment, run the following live checks against `https://outreach.aditya07.me`:

### Check 1: HTTP Status Codes & Clean URLs
```bash
curl -I https://outreach.aditya07.me/
# Expected: HTTP/2 200

curl -I https://outreach.aditya07.me/pricing
# Expected: HTTP/2 200 (Clean URL, no 301 redirect)

curl -I https://outreach.aditya07.me/blog
# Expected: HTTP/2 200

curl -I https://outreach.aditya07.me/blog/how-to-write-email-to-recruiter-for-job
# Expected: HTTP/2 200
```

### Check 2: Robots.txt & Sitemap Availability
```bash
curl -s https://outreach.aditya07.me/robots.txt | grep -E "Sitemap:|Allow: /blog"
# Expected: Sitemap: https://outreach.aditya07.me/sitemap.xml
# Expected: Allow: /blog

curl -s https://outreach.aditya07.me/sitemap.xml | grep -c "<loc>"
# Expected: Exactly 14 canonical URLs
```

### Check 3: Live SEO Prompt Master Run
```bash
node .seo-prompt-master/tools/seo-audit.mjs --url https://outreach.aditya07.me --max 40 --md SEO/post-deploy-live-audit.md
# Gate: Must exit with code 0. Zero P1s.
```

### Check 4: Google Search Console Submission
1. Open Google Search Console -> Property `https://outreach.aditya07.me/`.
2. Navigate to **Sitemaps** in the left sidebar.
3. Submit `https://outreach.aditya07.me/sitemap.xml`.
4. Run **URL Inspection** on:
   - `https://outreach.aditya07.me/` -> Verify "URL is on Google" and rich results detected.
   - `https://outreach.aditya07.me/blog/how-to-write-email-to-recruiter-for-job` -> Click **Test Live URL** -> Verify Schema.org `Article`, `BreadcrumbList`, and `FAQPage` are detected without errors.
   - Click **Request Indexing**.

---

## 5. Chrome Web Store Deployment Protocol

When ready to update the live Chrome Web Store extension:

1. **Verify Manifest Package:**
   ```bash
   cd extension && npm run build
   # Confirm extension/extension.zip is freshly generated
   ```
2. **Access Chrome Developer Dashboard:**
   - Log into [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
   - Select item: `Outreach AI — Email Extractor` (or Item ID: `lghahidlejpibjojgiokdghjjpmkhcnc`).
3. **Upload Updated Package:**
   - Click **Package** -> **Upload updated package** -> Select `extension/extension.zip`.
4. **Update Store Listing Metadata:**
   - **Name:** `Outreach AI: Recruiter Email Finder & Outreach` (From [24-CHROME-STORE-SEO.md](file:///Users/aditya/Desktop/Outreach-AI/SEO/24-CHROME-STORE-SEO.md)).
   - **Summary (Short Description):** `"Find recruiter emails on any site or LinkedIn, extract business contacts, and generate AI-tailored job outreach with 1 click."`
   - **Description:** Paste the complete structured markdown description from Section 4 of [24-CHROME-STORE-SEO.md](file:///Users/aditya/Desktop/Outreach-AI/SEO/24-CHROME-STORE-SEO.md).
   - **Category:** Productivity.
   - **Privacy Policy URL:** `https://outreach.aditya07.me/privacy`.
5. **Upload Visual Assets:**
   - 5 Screenshots (1280x800 px) matching the storyboard in [24-CHROME-STORE-SEO.md](file:///Users/aditya/Desktop/Outreach-AI/SEO/24-CHROME-STORE-SEO.md).
   - Small promo tile (440x280 px).
   - Marquee promo tile (1400x560 px).
6. **Submit for Review:**
   - Click **Submit for review**. (Standard review cycle: 24 to 72 hours).

---

## 6. Emergency Rollback Plan

If an unforeseen edge case arises post-deployment:

### Scenario A: Frontend Hydration or Routing Issue
1. In Vercel Dashboard -> **Deployments**.
2. Locate the previous stable production deployment.
3. Click the three dots `...` -> **Instant Rollback**.
4. Propagation time: < 30 seconds globally.

### Scenario B: Sitemap or Prerender Regression
1. Revert to previous static build:
   ```bash
   git revert HEAD
   git push origin main
   ```
2. In Google Search Console, submit URL inspection for affected pages to request instant re-crawl.
