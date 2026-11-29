# Outreach AI — SEO Integrations Setup & Configuration Guide

This guide details the end-to-end setup procedures for connecting Outreach AI's SEO & Growth Analytics Dashboard with external Google APIs:
1. **Google Search Console (GSC) API**
2. **Google Analytics 4 (GA4) Data API**
3. **Google PageSpeed Insights (PSI) API**
4. **Chrome User Experience Report (CrUX) API**

---

## 1. Security Architecture & Credential Encryption

All credentials, access tokens, and refresh tokens stored in the Outreach AI database (`SeoIntegration` model) are protected using AES-256-GCM encryption at rest.

### Environment Variables
Configure the following in `backend/.env` (and your production Render/Vercel settings):

```env
# AES-256 Encryption Secret (32-byte hexadecimal string)
SEO_ENCRYPTION_KEY=a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0

# Google OAuth 2.0 Credentials (for Search Console)
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your-google-client-secret
GOOGLE_REDIRECT_URI=https://outreach.aditya07.me/api/admin/seo/integrations/google_search_console/callback

# Google Analytics 4
GA4_PROPERTY_ID=your-ga4-property-id
# Optional: Service Account JSON path or base64-encoded string
GA4_SERVICE_ACCOUNT_KEY=

# PageSpeed Insights & CrUX API Key
PAGESPEED_INSIGHTS_API_KEY=AIzaSyYourGeneratedApiKeyHere
CRUX_API_KEY=AIzaSyYourGeneratedApiKeyHere
```

> [!IMPORTANT]
> Never expose client secrets or API keys in frontend code. Frontend components communicate only with backend proxy endpoints.

---

## 2. Google Search Console (GSC) Integration

Google Search Console provides organic search metrics: clicks, impressions, CTR, average position, and indexing status.

### Step 2.1: Create Google Cloud Project
1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one (e.g., `Outreach-AI-Production`).
3. Navigate to **APIs & Services > Library**.
4. Search for **Google Search Console API** and click **Enable**.

### Step 2.2: Configure OAuth 2.0 Consent Screen
1. Go to **APIs & Services > OAuth consent screen**.
2. Select **User Type:** `External` (or `Internal` if using Google Workspace).
3. Fill in App Name (`Outreach AI`), User Support Email, and Developer Contact Email.
4. Under **Scopes**, add:
   - `https://www.googleapis.com/auth/webmasters.readonly`
5. Save and proceed to summary.

### Step 2.3: Create OAuth 2.0 Client Credentials
1. Go to **APIs & Services > Credentials > Create Credentials > OAuth client ID**.
2. Select Application type: **Web application**.
3. Name: `Outreach AI SEO Dashboard`.
4. Authorized JavaScript origins:
   - `https://outreach.aditya07.me`
5. Authorized redirect URIs:
   - `https://outreach.aditya07.me/api/admin/seo/integrations/google_search_console/callback`
   - `http://localhost:5001/api/admin/seo/integrations/google_search_console/callback` (for local dev)
6. Copy the **Client ID** and **Client Secret** into your backend `.env`.

### Step 2.4: Domain Verification
1. Ensure `https://outreach.aditya07.me` is verified in Google Search Console via DNS TXT record or HTML tag verification.

---

## 3. Google Analytics 4 (GA4) Integration

GA4 integration tracks AI referral traffic (ChatGPT, Perplexity, Claude, Copilot) and organic conversions.

### Step 3.1: Enable Google Analytics Data API
1. In your Google Cloud Console, navigate to **APIs & Services > Library**.
2. Search for **Google Analytics Data API (v1beta)** and click **Enable**.

### Step 3.2: Create a Service Account (Recommended for Server-to-Server Sync)
1. Go to **APIs & Services > Credentials > Create Credentials > Service Account**.
2. Name: `outreach-seo-analytics`.
3. Click **Create and Continue**, skip role assignments, and click **Done**.
4. Select the newly created service account, navigate to the **Keys** tab, click **Add Key > Create new key**, and select **JSON**.
5. Save the downloaded JSON securely on your server.

### Step 3.3: Grant Permissions in Google Analytics
1. Open [Google Analytics](https://analytics.google.com/).
2. Navigate to **Admin > Property Settings > Property Access Management**.
3. Click **+** and select **Add users**.
4. Paste the Service Account email address (`outreach-seo-analytics@...iam.gserviceaccount.com`).
5. Assign the role: **Viewer**.
6. Retrieve your numeric **Property ID** under **Admin > Property Details**.

---

## 4. Google PageSpeed Insights & CrUX API Integration

PageSpeed Insights and Chrome User Experience Report (CrUX) monitor mobile and desktop Core Web Vitals (LCP, INP, CLS, FCP, TTFB).

### Step 4.1: Enable APIs
1. In Google Cloud Console, enable:
   - **PageSpeed Insights API**
   - **Chrome UX Report API**

### Step 4.2: Create Restrictive API Key
1. Go to **APIs & Services > Credentials > Create Credentials > API Key**.
2. Edit the API key:
   - Name: `Outreach AI PageSpeed & CrUX Key`.
   - **API restrictions:** Select **Restrict key** and check:
     - `PageSpeed Insights API`
     - `Chrome UX Report API`
3. Save and copy the key into `PAGESPEED_INSIGHTS_API_KEY` in `backend/.env`.

---

## 5. Verifying Connections via Admin Panel

1. Log in to the Outreach AI Admin Portal as `super_admin`.
2. Navigate to **SEO & Growth > Integrations** (`/admin/seo/integrations`).
3. For **Google Search Console**: Click **Connect GSC**, complete the Google authorization flow, and confirm the status changes to green "Connected".
4. For **Google Analytics 4**: Input the GA4 Property ID and confirm sync.
5. For **PageSpeed Insights**: The dashboard will automatically perform a test audit on `https://outreach.aditya07.me` to confirm quota and connectivity.

---

## 6. Token Refresh & Failure Recovery Runbook

1. **Automatic Refresh:** Access tokens expire after 3600 seconds. The backend `SearchConsoleService` automatically uses stored refresh tokens to renew tokens 5 minutes before expiration.
2. **Revocation or Expiry:** If a user revokes permissions in their Google Account security settings, the integration status changes to "Action Required". An alert is generated in the **Overview** tab directing the admin to re-authenticate.
3. **Rate Limits & Quotas:**
   - GSC Search Analytics API: 1,200 requests/minute. The backend caches daily queries for 6 hours.
   - PageSpeed Insights: 240 queries/minute. Automated jobs run on staggered schedules to prevent throttling.
