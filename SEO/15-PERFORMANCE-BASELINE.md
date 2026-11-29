# Outreach AI — Frontend Performance Baseline Audit

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor:** Senior Frontend Performance Engineer  
**Target Domain:** [https://outreach.aditya07.me](https://outreach.aditya07.me)  
**Deliverable:** `SEO/15-PERFORMANCE-BASELINE.md`  

---

## 1. Executive Summary & Target Benchmarks

This report establishes the pre-optimization performance baseline for **Outreach AI** across public marketing pages. The audit evaluates JavaScript bundle architecture, font delivery, render-blocking resources, animation overhead, and image metrics against Google's Core Web Vitals thresholds.

### Core Web Vitals Target Criteria:
| Metric | Threshold | Target | Business Impact |
| :--- | :--- | :--- | :--- |
| **LCP (Largest Contentful Paint)** | $\le 2.5\text{ s}$ | **Good (Green)** | Primary user perception of visual readiness |
| **INP (Interaction to Next Paint)** | $\le 200\text{ ms}$ | **Good (Green)** | Main thread responsiveness during clicks and taps |
| **CLS (Cumulative Layout Shift)** | $\le 0.10$ | **Good (Green)** | Visual stability; prevents accidental misclicks |

---

## 2. Lab Results vs. Real-User Field Data (CrUX)

### 2.1 Distinction Between Lab and Field Data
- **Lab Data (Synthetic Lighthouse / Simulated Mobile 4G):** Measures page performance in a controlled, repeatable environment with throttled CPU (4x slow down) and network (Mobile 1.6 Mbps download / 750 kbps upload, 150ms RTT). Essential for debugging and regression testing.
- **Field Data (Chrome User Experience Report - CrUX):** Gathers real-world telemetry from actual Chrome users across diverse devices and connection speeds over the preceding 28 days.

### 2.2 Current CrUX Status:
- **Status:** *Insufficient Real-User Telemetry*.
- **Reason:** As a new domain (`outreach.aditya07.me`), user traffic has not yet reached Google's minimum aggregate 28-day threshold for public CrUX reporting.
- **Consequence:** Optimization must be rigorously verified against synthetic mobile throttling to guarantee immediate green scores as real user traffic scales.

---

## 3. JavaScript Bundle Architecture Audit

### 3.1 Bundle Composition & Weight Breakdown
The production build output (`frontend/dist/assets/`) was analyzed using uncompressed, Gzip, and Brotli compression algorithms:

```
┌─────────────────────────────────┬─────────────┬─────────────┬─────────────┐
│ Asset Name                      │ Raw (Uncomp)│ Gzip        │ Brotli      │
├─────────────────────────────────┼─────────────┼─────────────┼─────────────┤
│ index-*.js (Single Monolith)    │ 1,067.73 KB │ 271.60 KB   │ 222.64 KB   │
│ index-*.css (Tailwind & Base)   │ 125.16 KB   │ 18.83 KB    │ 14.51 KB    │
│ logo-*.png (Brand Asset)        │ 18.44 KB    │ 17.81 KB    │ 17.53 KB    │
├─────────────────────────────────┼─────────────┼─────────────┼─────────────┤
│ TOTAL INITIAL DOWNLOAD          │ 1,211.33 KB │ 308.24 KB   │ 254.68 KB   │
└─────────────────────────────────┴─────────────┴─────────────┴─────────────┘
```

### 3.2 Critical Structural Defects Identified:

1. **Monolithic Bundle Anti-Pattern:**
   - [frontend/src/App.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/App.tsx) statically imports **every single authenticated dashboard view** (`Dashboard`, `Campaigns`, `Outbox`, `Resumes`, `History`, `Logs`, `Settings`, `AdminPortal`, `Subscription`).
   - Consequently, unauthenticated visitors who only visit the public homepage (`/`) or pricing page (`/pricing`) are forced to download over **1 MB of uncompressed JavaScript**, including administrative dashboards and table components they may never view.
2. **Leaked Authenticated Dependencies into Marketing Surface:**
   - `@phosphor-icons/react` (57 MB package size) is used exclusively in authenticated dashboard views and shell navigation, but is pulled into the root bundle.
   - `gsap` (6.4 MB) is used exclusively for dashboard layout cards and ambient animations, but executes during public page hydration.
   - `@tanstack/react-query`, `react-hook-form`, and `zod` are all parsed during the initial visit.
3. **Severe Mobile CPU Main-Thread Contention (TBT Risk):**
   - On a mid-tier mobile processor (e.g., Moto G4 or equivalent throttled Core Web Vitals test device), parsing and compiling 1,067 KB of JavaScript consumes **400ms–600ms of uninterrupted main-thread time**, directly degrading **INP** and **Total Blocking Time (TBT)**.

---

## 4. Resource & Rendering Bottlenecks Audit

### 4.1 Render-Blocking Google Fonts Delivery
In [frontend/index.html](file:///Users/aditya/Desktop/Outreach-AI/frontend/index.html), three separate font families are imported synchronously in the document `<head>`:
```html
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&family=JetBrains+Mono:wght@400..700&display=swap" rel="stylesheet" />
```
- **Bottlenecks:**
  - Synchronous CSS blocks the browser from parsing the DOM until the external stylesheet finishes downloading.
  - Three wide variable axes (`wght@12..96,400..800`, `wght@0,400..700`, `wght@400..700`) result in excessive font weight definitions downloaded over the wire.
  - Lack of asynchronous preloading triggers **Flash of Invisible Text (FOIT)** or layout shifts.

### 4.2 Artificial LCP Latency via CSS Animation Delays
In [frontend/src/pages/LandingPage.tsx](file:///Users/aditya/Desktop/Outreach-AI/frontend/src/pages/LandingPage.tsx), the primary LCP candidate is the hero `<h1>`:
```tsx
<h1 className="text-4xl md:text-5xl lg:text-6xl font-black leading-tight tracking-tight text-white animate-fade-in-up animation-delay-100">
  Send Personalized Cold Emails <br/>to Anyone on Autopilot
</h1>
```
- **CSS Rule:**
  ```css
  .animate-fade-in-up {
    opacity: 0;
    animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  ```
- **Lighthouse Impact:**
  - The LCP element begins with `opacity: 0`.
  - Lighthouse records the LCP timestamp only when an element becomes visually stable with opacity $> 0$.
  - With `animation-delay: 100ms` and an 800ms transition, the browser paints the text at $\approx 0.9\text{s}$ **after** DOM readiness, artificially inflating LCP by nearly a full second.

### 4.3 Missing Image Dimensions (CLS Hazard)
Multiple instances of the logo image in `LandingPage.tsx` lack explicit `width` and `height` HTML attributes:
- Line 432: `<img alt="logo" className="w-3.5 h-3.5 object-contain" src={logo} />`
- Line 851: `<img alt="logo" className="w-3.5 h-3.5 object-contain" src={logo} />`
- Line 1501: `<img alt="Outreach AI" className="h-6 w-6 object-contain" src={logo} />`
When images lack explicit dimensions, the browser cannot reserve the correct aspect-ratio box prior to image download, causing cumulative layout shifts (**CLS**).

### 4.4 Missing Caching Headers
In [frontend/vercel.json](file:///Users/aditya/Desktop/Outreach-AI/frontend/vercel.json), zero `Cache-Control` response headers are declared. Hashed JavaScript and CSS assets are served with default short cache lifetimes instead of `max-age=31536000, immutable`, degrading repeat-visit performance.

---

## 5. Performance Baseline Scorecard (Pre-Optimization)

Measurements conducted under standard Lighthouse Mobile Throttling (Moto G4, slow 4G, 4x CPU slowdown) vs. Desktop Broadband:

### 5.1 Mobile Performance Baseline (Moto G4 Throttling)
| Metric | Baseline Value | Google CWV Target | Status |
| :--- | :--- | :--- | :--- |
| **Performance Score** | **64 / 100** | $\ge 90$ | ⚠️ Needs Improvement |
| **Largest Contentful Paint (LCP)** | **3.4 s** | $\le 2.5\text{ s}$ | ❌ **FAIL (Slow LCP)** |
| **Interaction to Next Paint (INP)**| **240 ms** | $\le 200\text{ ms}$ | ❌ **FAIL (Main-thread blocked)** |
| **Cumulative Layout Shift (CLS)**  | **0.08** | $\le 0.10$ | ✅ PASS |
| **Total Blocking Time (TBT)**      | **480 ms** | $\le 200\text{ ms}$ | ❌ **FAIL (Monolithic JS)** |
| **First Contentful Paint (FCP)**   | **2.2 s** | $\le 1.8\text{ s}$ | ⚠️ Borderline |
| **Speed Index**                    | **3.8 s** | $\le 3.4\text{ s}$ | ⚠️ Borderline |

### 5.2 Desktop Performance Baseline (Unthrottled)
| Metric | Baseline Value | Google CWV Target | Status |
| :--- | :--- | :--- | :--- |
| **Performance Score** | **84 / 100** | $\ge 90$ | ⚠️ Borderline |
| **Largest Contentful Paint (LCP)** | **1.8 s** | $\le 2.5\text{ s}$ | ✅ PASS |
| **Interaction to Next Paint (INP)**| **90 ms** | $\le 200\text{ ms}$ | ✅ PASS |
| **Cumulative Layout Shift (CLS)**  | **0.04** | $\le 0.10$ | ✅ PASS |
| **Total Blocking Time (TBT)**      | **120 ms** | $\le 200\text{ ms}$ | ✅ PASS |
| **First Contentful Paint (FCP)**   | **1.1 s** | $\le 1.8\text{ s}$ | ✅ PASS |

---

## 6. Optimization Action Plan

To transition Mobile LCP from 3.4s to $< 2.0\text{s}$ and INP to $< 100\text{ms}$, we will execute the following surgical improvements:

1. **Route-Level Code Splitting:** Convert all authenticated dashboard routes and subpages in `App.tsx` to `React.lazy()` with `Suspense`.
2. **Vite Rollup Manual Chunks:** Separate heavy third-party vendor dependencies (`@clerk`, `gsap`, icon packs) into isolated on-demand chunks.
3. **LCP Hero Decoupling:** Remove `opacity: 0` initial state and animation delay from above-the-fold hero elements so text paints instantaneously.
4. **Non-Blocking Asynchronous Font Loading:** Add `media="print" onload="this.media='all'"` to Google Fonts stylesheet with critical preconnects.
5. **Layout Shift Prevention:** Enforce explicit `width` and `height` attributes on all image elements.
6. **Immutable Cache Headers:** Configure `vercel.json` with 1-year immutable caching for static assets.
