/**
 * Content Script Entry Point
 * 
 * Injected into whitelisted webpages for email extraction and auto-scrolling.
 */

import { extractEmails, extractEmailsFromHTML, detectRelatedPages, isGmailAddress, type ExtractedEmail } from './extractor';
import { detectCompany, type DetectedCompany } from './company-detector';
import { easyApplyRunner } from './linkedin/easyApplyRunner';
import {
  AutoScrollController,
  startAutoScroll,
  pauseAutoScroll,
  resumeAutoScroll,
  stopAutoScroll,
  isRunning,
} from './AutoScrollController';

/** Expose scrapeVisiblePosts globally for AutoScrollController */
async function scrapeVisiblePosts(): Promise<void> {
  autoScan();
}
(window as any).scrapeVisiblePosts = scrapeVisiblePosts;

/** Expose AutoScroll functions globally */
(window as any).startAutoScroll = startAutoScroll;
(window as any).pauseAutoScroll = pauseAutoScroll;
(window as any).resumeAutoScroll = resumeAutoScroll;
(window as any).stopAutoScroll = stopAutoScroll;
(window as any).isRunning = isRunning;
(window as any).AutoScrollController = AutoScrollController;

/** Message types between popup/background and content script */
interface ScanRequest {
  action: string;
  options?: any;
  rule?: any;
  rules?: any[];
  submitMode?: 'auto' | 'manual';
  choice?: any;
}

interface ScanResponse {
  action: string;
  emails: ExtractedEmail[];
  company: DetectedCompany;
  relatedPages: {
    contactUrls: string[];
    aboutUrls: string[];
    careersUrls: string[];
  };
  url: string;
  scannedPages?: string[];
}

/**
 * Web Authentication Bridge
 * Automatically handles login handshake with Outreach AI web dashboard (/extension-login)
 */
window.addEventListener('message', async (event) => {
  if (event.source !== window) return;

  // Handle auth request from Outreach AI website
  if (event.data?.type === 'OUTREACH_EXTENSION_AUTH_REQUEST' && event.data?.token) {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'LOGIN',
        token: event.data.token,
      });

      if (response?.success) {
        window.postMessage(
          {
            type: 'OUTREACH_EXTENSION_AUTH_SUCCESS',
            user: response.user,
          },
          '*'
        );
      } else {
        window.postMessage(
          {
            type: 'OUTREACH_EXTENSION_AUTH_ERROR',
            error: response?.error || 'Failed to authenticate extension',
          },
          '*'
        );
      }
    } catch (err: any) {
      window.postMessage(
        {
          type: 'OUTREACH_EXTENSION_AUTH_ERROR',
          error: err.message || 'Failed to communicate with extension',
        },
        '*'
      );
    }
  }

  // Handle ping to detect extension presence
  if (event.data?.type === 'OUTREACH_EXTENSION_PING') {
    window.postMessage(
      {
        type: 'OUTREACH_EXTENSION_PONG',
      },
      '*'
    );
  }
});

// Announce presence on load if on Outreach AI website
try {
  const host = window.location.hostname;
  if (host.includes('outreach') || host.includes('localhost')) {
    window.postMessage({ type: 'OUTREACH_EXTENSION_PONG' }, '*');
  }
} catch (e) {}

/**
 * Handle messages from popup or background script
 */
chrome.runtime.onMessage.addListener((message: ScanRequest, _sender, sendResponse) => {
  if (message.action === 'START_AUTO_SCROLL' || message.action === 'START_SCRAPING') {
    startAutoScroll(message.options);
    sendResponse({ status: 'started' });
    return true;
  }

  if (message.action === 'STOP_AUTO_SCROLL' || message.action === 'STOP_SCRAPING') {
    stopAutoScroll();
    sendResponse({ status: 'stopped' });
    return true;
  }

  if (message.action === 'PAUSE_AUTO_SCROLL' || message.action === 'PAUSE_SCRAPING') {
    pauseAutoScroll();
    sendResponse({ status: 'paused' });
    return true;
  }

  if (message.action === 'RESUME_AUTO_SCROLL' || message.action === 'RESUME_SCRAPING') {
    resumeAutoScroll();
    sendResponse({ status: 'resumed' });
    return true;
  }

  if (message.action === 'GET_AUTO_SCROLL_STATUS') {
    sendResponse({ running: isRunning() });
    return true;
  }

  if (message.action === 'SCAN_PAGE') {
    // Enable real-time observer when scanned manually/allowed
    try {
      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      }
    } catch (e) {}

    handleScanPage().then(sendResponse).catch(err => {
      sendResponse({ action: 'SCAN_ERROR', error: err.message });
    });
    return true; // Keep the message channel open for async response
  }
  
  if (message.action === 'SCAN_CONTACT_PAGES') {
    handleScanContactPages().then(sendResponse).catch(err => {
      sendResponse({ action: 'SCAN_ERROR', error: err.message });
    });
    return true;
  }
  
  if (message.action === 'GET_PAGE_INFO') {
    const company = detectCompany();
    const relatedPages = detectRelatedPages();
    sendResponse({
      action: 'PAGE_INFO',
      company,
      relatedPages,
      url: window.location.href,
    });
    return true;
  }

  // ─── LinkedIn Easy Apply Runner Actions ───
  if (message.action === 'EASY_APPLY_START') {
    easyApplyRunner.start(message.options);
    sendResponse({ status: 'started', runStatus: easyApplyRunner.getStatus() });
    return true;
  }

  if (message.action === 'EASY_APPLY_PAUSE') {
    easyApplyRunner.pause();
    sendResponse({ runStatus: easyApplyRunner.getStatus() });
    return true;
  }

  if (message.action === 'EASY_APPLY_RESUME') {
    easyApplyRunner.resume();
    sendResponse({ runStatus: easyApplyRunner.getStatus() });
    return true;
  }

  if (message.action === 'EASY_APPLY_RELOAD_AND_RESUME') {
    easyApplyRunner.reloadRulesAndResume(message.rules || message.rule).then(() => {
      sendResponse({ runStatus: easyApplyRunner.getStatus() });
    });
    return true;
  }

  if (message.action === 'EASY_APPLY_STOP') {
    easyApplyRunner.stop();
    sendResponse({ runStatus: easyApplyRunner.getStatus() });
    return true;
  }

  if (message.action === 'EASY_APPLY_GET_STATUS') {
    sendResponse({ runStatus: easyApplyRunner.getStatus() });
    return true;
  }

  if (message.action === 'EASY_APPLY_SET_SUBMIT_MODE') {
    easyApplyRunner.setSubmitMode(message.submitMode === 'manual' ? 'manual' : 'auto');
    sendResponse({ runStatus: easyApplyRunner.getStatus() });
    return true;
  }

  if (message.action === 'EASY_APPLY_MANUAL_SUBMIT_CHOICE') {
    easyApplyRunner
      .resolveManualSubmitChoice(message.choice || 'submit')
      .then(() => {
        sendResponse({ runStatus: easyApplyRunner.getStatus() });
      });
    return true;
  }

  if (message.action === 'EASY_APPLY_POST_SUBMIT_CHOICE') {
    easyApplyRunner.resolvePostSubmitChoice(message.choice || 'no_thanks').then(() => {
      sendResponse({ runStatus: easyApplyRunner.getStatus() });
    });
    return true;
  }

  if (message.action === 'EASY_APPLY_SKIP_BLOCKED') {
    easyApplyRunner.skipBlockedJob();
    sendResponse({ runStatus: easyApplyRunner.getStatus() });
    return true;
  }
  
  return false;
});

/**
 * Check if the user has enabled the toggle to exclude @gmail.com addresses.
 * Defaults to true.
 */
async function shouldExcludeGmail(): Promise<boolean> {
  try {
    const data = await chrome.storage.local.get('exclude_gmail');
    return data.exclude_gmail !== false;
  } catch {
    return true;
  }
}

/**
 * Scan the current page for emails
 */
async function handleScanPage(): Promise<ScanResponse> {
  let emails = extractEmails();
  const excludeGmail = await shouldExcludeGmail();
  if (excludeGmail) {
    emails = emails.filter(e => !isGmailAddress(e.email));
  }
  const company = detectCompany();
  const relatedPages = detectRelatedPages();
  
  return {
    action: 'SCAN_COMPLETE',
    emails,
    company,
    relatedPages,
    url: window.location.href,
  };
}

/**
 * Scan Contact, About, and Careers pages for additional emails.
 * Fetches each page's HTML and extracts emails from it.
 */
async function handleScanContactPages(): Promise<ScanResponse> {
  // First scan the current page
  const currentEmails = extractEmails();
  const company = detectCompany();
  const relatedPages = detectRelatedPages();
  
  const allEmails = [...currentEmails];
  const scannedPages: string[] = [window.location.href];
  
  // Collect all URLs to scan
  const urlsToScan = [
    ...relatedPages.contactUrls,
    ...relatedPages.aboutUrls,
    ...relatedPages.careersUrls,
  ];
  
  // Remove duplicates and current page
  const uniqueUrls = [...new Set(urlsToScan)].filter(url => url !== window.location.href);
  
  // Fetch and scan each page (limit to 6 to avoid excessive requests)
  const pagesToScan = uniqueUrls.slice(0, 6);
  
  for (const url of pagesToScan) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Accept': 'text/html' },
        signal: AbortSignal.timeout(8000),
      });
      
      if (!response.ok) continue;
      
      const html = await response.text();
      const pageEmails = extractEmailsFromHTML(html, `page:${new URL(url).pathname}`);
      allEmails.push(...pageEmails);
      scannedPages.push(url);
    } catch {
      // Network error or timeout — skip this page
      console.log(`[Outreach AI] Failed to scan: ${url}`);
    }
  }
  
  // Deduplicate across all scanned pages
  const emailMap = new Map<string, ExtractedEmail>();
  for (const entry of allEmails) {
    const key = entry.email.toLowerCase();
    if (!emailMap.has(key)) {
      emailMap.set(key, entry);
    } else {
      // Prefer more specific classification
      const existing = emailMap.get(key)!;
      if (existing.classification === 'Unknown' && entry.classification !== 'Unknown') {
        emailMap.set(key, entry);
      }
    }
  }
  
  const excludeGmail = await shouldExcludeGmail();
  const rawList = Array.from(emailMap.values());
  const finalEmails = excludeGmail ? rawList.filter(e => !isGmailAddress(e.email)) : rawList;

  return {
    action: 'SCAN_COMPLETE',
    emails: finalEmails,
    company,
    relatedPages,
    url: window.location.href,
    scannedPages,
  };
}

/**
 * Automatically scan page and send results to the background cache.
 */
async function autoScan() {
  try {
    let emails = extractEmails();
    const excludeGmail = await shouldExcludeGmail();
    if (excludeGmail) {
      emails = emails.filter(e => !isGmailAddress(e.email));
    }
    const company = detectCompany();
    const relatedPages = detectRelatedPages();
    
    // Only send if we found emails or detected a company name
    if (emails.length > 0 || (company && company.name)) {
      chrome.runtime.sendMessage({
        action: 'SAVE_AUTO_SCAN',
        payload: {
          url: window.location.href,
          emails,
          company,
          relatedPages
        }
      }).catch(() => {
        // Suppress errors when message channel is not ready
      });
    }
  } catch (err) {
    console.error('[Outreach AI] Auto-scan error:', err);
  }
}

// Observe DOM mutations to scan for dynamically loaded emails (e.g. React/SPA routing)
let mutationTimeout: any;
const observer = new MutationObserver(() => {
  clearTimeout(mutationTimeout);
  mutationTimeout = setTimeout(() => {
    autoScan();
  }, 2000); // 2 second debounce to ensure performance
});

/**
 * Automatically scan page on load if domain is allowed.
 */
async function initAutoScan() {
  // Prevent execution inside embedded sub-iframes or duplicate injections
  if (window.self !== window.top || (window as any).__OUTREACH_AI_INITIALIZED__) {
    return;
  }
  (window as any).__OUTREACH_AI_INITIALIZED__ = true;

  try {
    const domain = window.location.hostname;
    
    // Blacklisted domains by default (e.g. webmails, localhost, search engines)
    if (
      domain === 'mail.google.com' ||
      domain === 'gmail.com' ||
      domain.includes('google.com') ||
      domain.includes('outlook.live.com') ||
      domain.includes('outlook.office.com') ||
      domain.includes('mail.yahoo.com') ||
      domain.includes('outreach.aditya07.me') ||
      domain.includes('outreachai.aditya07.me') ||
      domain === 'localhost'
    ) {
      return;
    }
    
    const result = await chrome.storage.local.get('allowed_domains');
    const allowed = result.allowed_domains || [];
    
    if (allowed.includes(domain)) {
      console.log(`[Outreach AI] Auto-scan active for ${domain}`);
      autoScan();
      
      // Start observer
      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      } else {
        window.addEventListener('load', () => {
          if (document.body) {
            observer.observe(document.body, { childList: true, subtree: true });
          }
        });
      }
    }
  } catch (err) {
    console.error('[Outreach AI] Init error:', err);
  }
}

// Start auto scanning when document becomes idle/interactive
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  initAutoScan();
} else {
  window.addEventListener('DOMContentLoaded', initAutoScan);
}
