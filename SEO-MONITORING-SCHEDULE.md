# Outreach AI — SEO & Growth Automated Monitoring Schedule

**System:** Outreach AI Monitoring & Automated Diagnostics Engine  
**Target Host:** `https://outreach.aditya07.me`  
**Configuration Path:** Admin Dashboard > SEO & Growth > Settings & Monitoring (`/admin/seo/settings`)

---

## 1. Monitoring Matrix & Cadence

```mermaid
flowchart TD
    TriggerDeploy["CI/CD Pipeline Deploy (Vercel / Render)"] --> Smoke["Deployment Smoke Test (Immediate)"]
    CronDaily["Daily Cron (06:00 UTC)"] --> Daily["Daily Crawl & Indexing Health"]
    CronWeeklyMon["Weekly Cron (Monday 02:00 UTC)"] --> TechAudit["Comprehensive Technical Audit (seo-audit.mjs)"]
    CronWeeklyWed["Weekly Cron (Wednesday 04:00 UTC)"] --> CWVAudit["Core Web Vitals Audit (PSI + CrUX)"]
    CronMonthly["Monthly Cron (1st of Month 00:00 UTC)"] --> MonthlyReport["Monthly Growth & GEO Review"]

    Smoke --> Alerts{"Failure Detected?"}
    Daily --> Alerts
    TechAudit --> Alerts
    CWVAudit --> Alerts
    MonthlyReport --> Alerts

    Alerts -- Yes --> Slack["Slack / Webhook Notification"]
    Alerts -- Yes --> DashBadge["Admin Dashboard Notification Badge"]
    Alerts -- No --> Record["Record Clean Snapshot to PostgreSQL"]
```

---

## 2. Schedule Details

| Cadence | Trigger Time | Job Name | Primary Targets | Threshold / Pass Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **On Deploy** | Post-Deployment Hook | `smoke_test` | `robots.txt`, `sitemap.xml`, `/`, `/pricing`, `/blog` | HTTP 200, valid canonicals, no unexpected `noindex`, valid JSON-LD |
| **Daily** | `06:00 UTC` | `daily_health` | Public routes sitemap status, robots crawl accessibility | Zero 404s in sitemap, SSL certificate $> 14$ days validity, index status clean |
| **Weekly** | `Mon 02:00 UTC` | `weekly_technical` | Entire site crawl (up to 40 pages) via `seo-audit.mjs` | Score $\ge 85/100$, zero open P1 findings, no broken links |
| **Weekly** | `Wed 04:00 UTC` | `cwv_audit` | Top 5 templates (Home, Pricing, Blog Index, Blog Post, Support) | LCP $\le 2.5\text{s}$, INP $\le 200\text{ms}$, CLS $\le 0.1$ on both Mobile and Desktop |
| **Monthly** | `1st 00:00 UTC` | `monthly_growth` | Google Search Console API, GA4 AI referral traffic | 28-day MoM performance comparison, organic conversion attribution, GEO citations |

---

## 3. Automated Smoke Test Script

The deployment smoke test can be executed directly in CI/CD pipelines (GitHub Actions, Vercel Build Step, or deployment hooks):

```bash
#!/usr/bin/env bash
# deployment-smoke-test.sh
set -euo pipefail

SITE_URL="https://outreach.aditya07.me"
echo "Starting SEO Smoke Test on ${SITE_URL}..."

# 1. Verify robots.txt accessibility
HTTP_ROBOTS=$(curl -s -o /dev/null -w "%{http_code}" "${SITE_URL}/robots.txt")
if [ "$HTTP_ROBOTS" -ne 200 ]; then
  echo "FAILED: robots.txt returned HTTP ${HTTP_ROBOTS}"
  exit 1
fi

# 2. Verify robots.txt does not disallow root
if curl -s "${SITE_URL}/robots.txt" | grep -q "Disallow: /"; then
  echo "FAILED: robots.txt contains blanket Disallow: /"
  exit 1
fi

# 3. Verify sitemap.xml
HTTP_SITEMAP=$(curl -s -o /dev/null -w "%{http_code}" "${SITE_URL}/sitemap.xml")
if [ "$HTTP_SITEMAP" -ne 200 ]; then
  echo "FAILED: sitemap.xml returned HTTP ${HTTP_SITEMAP}"
  exit 1
fi

# 4. Verify AI llms.txt accessibility
HTTP_LLMS=$(curl -s -o /dev/null -w "%{http_code}" "${SITE_URL}/llms.txt")
if [ "$HTTP_LLMS" -ne 200 ]; then
  echo "WARNING: llms.txt returned HTTP ${HTTP_LLMS}"
fi

echo "SEO Smoke Test Passed Successfully!"
```

---

## 4. Alerting & Incident Response Runbook

### Alert Trigger Thresholds
- **P1 Critical Finding:** Any open P1 issue detected by `seo-audit.mjs` (e.g., accidental `noindex` on homepage, canonical pointing to 404, robots.txt blocking Googlebot).
- **Core Web Vitals Regression:** Mobile LCP exceeding 3.5 seconds or CLS exceeding 0.25 on high-traffic landing pages.
- **Search Traffic Drop:** Week-over-week organic click drop exceeding 25% not explained by seasonal trends.

### Incident Runbook
1. **Immediate Inspection:**
   - Log into `/admin/seo/overview` and review the alert banner.
   - For technical audit issues, open `/admin/seo/technical-audit` to inspect the failing URL and specific assertion.
2. **Rollback Assessment:**
   - If the regression was introduced by a recent frontend deployment (e.g. metadata misconfiguration), initiate an immediate rollback on Vercel.
3. **Audit Verification:**
   - After applying the fix, navigate to `/admin/seo/technical-audit` and click **Run Audit Now** to confirm resolution.
   - Update the finding status to `resolved` and record a resolution note.
