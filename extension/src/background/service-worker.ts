/**
 * Background Service Worker
 * 
 * Handles all communication between the extension popup, content scripts,
 * and the backend API. Manages JWT token storage and refresh.
 */

/** Locked production API server URL */
const DEFAULT_API_URL = 'https://api.outreachai.aditya07.me';

/** Storage keys */
const STORAGE_KEYS = {
  TOKEN: 'outreach_jwt_token',
  API_URL: 'outreach_api_url',
} as const;

/**
 * Get the configured API URL (locked to production).
 */
async function getApiUrl(): Promise<string> {
  return DEFAULT_API_URL;
}

/**
 * Get the stored JWT token.
 */
async function getToken(): Promise<string | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.TOKEN);
  return result[STORAGE_KEYS.TOKEN] || null;
}

/** Remember last server that actually served /api/easy-apply successfully in this SW session */
let cachedEasyApplyBaseUrl: string | null = null;

async function buildCandidateUrls(path: string): Promise<string[]> {
  const baseList = [
    'https://api.outreachai.aditya07.me',
    'https://outreach.aditya07.me',
    'http://localhost:5000',
  ];

  const storageData = await chrome.storage.local.get(STORAGE_KEYS.API_URL);
  const prioritized: string[] = [];
  if (path.startsWith('/api/easy-apply') && cachedEasyApplyBaseUrl) {
    prioritized.push(cachedEasyApplyBaseUrl);
  }
  if (storageData[STORAGE_KEYS.API_URL]) {
    prioritized.push(storageData[STORAGE_KEYS.API_URL]);
  }

  return Array.from(new Set([...prioritized, ...baseList]));
}

/**
 * Make an authenticated API request to the backend with timeout and failover.
 */
async function apiRequest(path: string, options: RequestInit = {}): Promise<any> {
  const token = await getToken();
  
  if (!token) {
    throw new Error('Not authenticated. Please log in.');
  }

  const candidateUrls = await buildCandidateUrls(path);
  const isSlowAiEndpoint = path.includes('/suggest-');
  let lastError: any = null;

  for (const baseUrl of candidateUrls) {
    const isLocal = baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1');
    const timeoutMs = isSlowAiEndpoint ? 15000 : isLocal ? 8000 : 5000;
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(new Error(`Request to ${baseUrl} timed out`)),
      timeoutMs
    );

    try {
      const url = `${baseUrl.replace(/\/+$/, '')}${path}`;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...(options.headers as Record<string, string> || {}),
      };
      
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeout);
      
      if (response.status === 401 || response.status === 403) {
        // Token expired or invalid — clear it immediately so user isn't trapped
        await chrome.storage.local.remove([STORAGE_KEYS.TOKEN, 'cached_user']);
        throw new Error('Session expired. Please log in again.');
      }
      
      if (response.status === 404 && path.startsWith('/api/easy-apply')) {
        // Production may not have Easy Apply deployed yet; fall back to next candidate (e.g., localhost:5000)
        if (cachedEasyApplyBaseUrl === baseUrl) cachedEasyApplyBaseUrl = null;
        lastError = new Error('Endpoint not found on server (404)');
        continue;
      }

      if (!response.ok) {
        const body = await response.json().catch(() => ({ error: `API error: ${response.status}` }));
        throw new Error(body.error || `API error: ${response.status}`);
      }

      if (path.startsWith('/api/easy-apply')) {
        cachedEasyApplyBaseUrl = baseUrl;
      }
      return await response.json();
    } catch (err: any) {
      clearTimeout(timeout);
      const rawMsg = String(err?.message || err || '');
      if (err?.name === 'AbortError' || rawMsg.toLowerCase().includes('abort')) {
        lastError = new Error(`Request to ${baseUrl} timed out after ${Math.round(timeoutMs / 1000)}s`);
      } else {
        lastError = err;
      }
      if (rawMsg.includes('Session expired') || rawMsg.includes('Not authenticated')) {
        throw err;
      }
      // Try next candidate URL
    }
  }

  throw lastError || new Error('Failed to connect to server.');
}

async function apiRequestBinaryBase64(path: string): Promise<{ base64: string; fileName?: string }> {
  const token = await getToken();
  if (!token) throw new Error('Not authenticated. Please log in.');

  const candidateUrls = await buildCandidateUrls(path);

  let lastError: any = null;
  for (const baseUrl of candidateUrls) {
    try {
      const url = `${baseUrl.replace(/\/+$/, '')}${path}`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`API error: ${response.status}`);
      const buf = await response.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const disp = response.headers.get('content-disposition') || '';
      const match = disp.match(/filename="?([^"]+)"?/i);
      return {
        base64: btoa(binary),
        fileName: match ? decodeURIComponent(match[1]) : undefined,
      };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Failed to download resume file.');
}

function buildLinkedInJobsSearchUrl(profile: any, overrideRole?: string, overrideLocation?: string): string {
  const params = new URLSearchParams();
  const role = (overrideRole || profile?.searchTerms?.[0] || '').trim();
  const location = (overrideLocation || profile?.searchLocation || '').trim();
  if (role) params.set('keywords', role);
  if (location) params.set('location', location);
  if (profile?.easyApplyOnly !== false) params.set('f_AL', 'true');
  if (profile?.sortBy === 'Most recent') params.set('sortBy', 'DD');
  else if (profile?.sortBy === 'Most relevant') params.set('sortBy', 'R');

  const dateMap: Record<string, string> = {
    'Past 24 hours': 'r86400',
    'Past week': 'r604800',
    'Past month': 'r2592000',
  };
  if (profile?.datePosted && dateMap[profile.datePosted]) {
    params.set('f_TPR', dateMap[profile.datePosted]);
  }

  const workModeMap: Record<string, string> = {
    'On-site': '1',
    Remote: '2',
    Hybrid: '3',
  };
  const wt = (profile?.onSiteModes || []).map((m: string) => workModeMap[m]).filter(Boolean);
  if (wt.length > 0) params.set('f_WT', wt.join(','));

  const expMap: Record<string, string> = {
    Internship: '1',
    'Entry level': '2',
    Associate: '3',
    'Mid-Senior level': '4',
    Director: '5',
    Executive: '6',
  };
  const exp = (profile?.experienceLevels || []).map((e: string) => expMap[e]).filter(Boolean);
  if (exp.length > 0) params.set('f_E', exp.join(','));

  const jtMap: Record<string, string> = {
    'Full-time': 'F',
    'Part-time': 'P',
    Contract: 'C',
    Temporary: 'T',
    Volunteer: 'V',
    Internship: 'I',
    Other: 'O',
  };
  const jt = (profile?.jobTypes || []).map((j: string) => jtMap[j]).filter(Boolean);
  if (jt.length > 0) params.set('f_JT', jt.join(','));

  return `https://www.linkedin.com/jobs/search/?${params.toString()}`;
}

/**
 * Handle messages from the popup.
 */
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message).then(sendResponse).catch(err => {
    sendResponse({ error: err.message || 'Unknown error' });
  });
  return true; // Keep channel open for async
});

async function handleMessage(message: any): Promise<any> {
  switch (message.action) {
    // ─── Authentication ───
    case 'LOGIN': {
      const { token } = message;
      if (!token) throw new Error('Token is required.');
      
      // Clean legacy API URLs from storage to avoid localhost conflicts
      await chrome.storage.local.remove(STORAGE_KEYS.API_URL);
      
      await chrome.storage.local.set({
        [STORAGE_KEYS.TOKEN]: token,
      });
      // Verify the token works
      const status = await apiRequest('/api/extension/status');
      // Store cached user info on successful login
      await chrome.storage.local.set({ cached_user: status.user });
      return { success: true, user: status.user };
    }
    
    case 'LOGOUT': {
      await chrome.storage.local.remove([STORAGE_KEYS.TOKEN, STORAGE_KEYS.API_URL, 'cached_user']);
      return { success: true };
    }
    
    case 'CHECK_AUTH': {
      const token = await getToken();
      if (!token) return { authenticated: false };
      try {
        const status = await apiRequest('/api/extension/status');
        await chrome.storage.local.set({ cached_user: status.user });
        return { authenticated: true, user: status.user };
      } catch (err: any) {
        if (err.message?.includes('Session expired') || err.message?.includes('Not authenticated') || err.message?.includes('401') || err.message?.includes('403')) {
          await chrome.storage.local.remove([STORAGE_KEYS.TOKEN, 'cached_user']);
          return { authenticated: false };
        }
        // If server is temporarily unreachable, check if we have cached user info
        const storageData = await chrome.storage.local.get('cached_user');
        if (storageData.cached_user) {
          return { 
            authenticated: true, 
            user: storageData.cached_user,
            offline: true 
          };
        }
        // If no cached user and connection failed, clear token to allow re-login!
        await chrome.storage.local.remove([STORAGE_KEYS.TOKEN, 'cached_user']);
        return { authenticated: false, error: err.message };
      }
    }
    
    case 'GET_SETTINGS': {
      return { apiUrl: DEFAULT_API_URL };
    }

    // ─── Cache Management ───
    case 'SAVE_AUTO_SCAN': {
      const { url, emails, company, relatedPages } = message.payload;
      const key = `autoscan_${url}`;
      await chrome.storage.local.set({
        [key]: {
          url,
          emails,
          company,
          relatedPages,
          timestamp: Date.now()
        }
      });

      // Automatically sync to selected campaign if authenticated and a campaign is selected
      const token = await getToken();
      const storageData = await chrome.storage.local.get('selected_campaign_id');
      const campaignId = storageData.selected_campaign_id;

      if (token && campaignId && emails && emails.length > 0) {
        try {
          const contactsPayload = emails.map((e: any) => ({
            email: e.email,
            classification: e.classification,
            company: company?.name,
            sourceUrl: url,
          }));

          await apiRequest('/api/extension/sync', {
            method: 'POST',
            body: JSON.stringify({
              campaignId,
              contacts: contactsPayload,
              companyName: company?.name,
              companyDomain: company?.domain,
              sourceUrl: url,
            }),
          });
          console.log(`[Outreach AI] Background auto-synced ${emails.length} contacts to campaign ${campaignId}`);
        } catch (err) {
          console.error('[Outreach AI] Background auto-sync failed:', err);
        }
      }

      return { success: true };
    }

    case 'GET_CACHED_SCAN': {
      const { url } = message;
      const key = `autoscan_${url}`;
      const result = await chrome.storage.local.get(key);
      return result[key] || null;
    }
    
    // ─── Campaigns ───
    case 'GET_CAMPAIGNS': {
      return await apiRequest('/api/extension/campaigns');
    }
    
    case 'CREATE_CAMPAIGN': {
      const { name, description } = message;
      return await apiRequest('/api/extension/campaigns', {
        method: 'POST',
        body: JSON.stringify({ name, description }),
      });
    }
    
    // ─── Sync Contacts ───
    case 'SYNC_CONTACTS': {
      let { campaignId, contacts, companyName, companyDomain, sourceUrl, excludeGmail } = message;
      if (excludeGmail === undefined) {
        const stored = await chrome.storage.local.get('exclude_gmail');
        excludeGmail = stored.exclude_gmail !== false;
      }
      return await apiRequest('/api/extension/sync', {
        method: 'POST',
        body: JSON.stringify({ campaignId, contacts, companyName, companyDomain, sourceUrl, excludeGmail }),
      });
    }
    
    // ─── LinkedIn Easy Apply Actions ───
    case 'EASY_APPLY_GET_CONFIG': {
      return await apiRequest('/api/easy-apply/config');
    }

    case 'EASY_APPLY_UPDATE_CONFIG': {
      return await apiRequest('/api/easy-apply/config', {
        method: 'PUT',
        body: JSON.stringify(message.payload || {}),
      });
    }

    case 'EASY_APPLY_GET_APPLIED_IDS': {
      return await apiRequest('/api/easy-apply/applied-ids');
    }

    case 'EASY_APPLY_LOG_RESULT': {
      return await apiRequest('/api/easy-apply/applications', {
        method: 'POST',
        body: JSON.stringify(message.payload || {}),
      });
    }

    case 'EASY_APPLY_SAVE_RULE': {
      return await apiRequest('/api/easy-apply/rules', {
        method: 'POST',
        body: JSON.stringify(message.payload || {}),
      });
    }

    case 'EASY_APPLY_DELETE_RULE': {
      return await apiRequest(`/api/easy-apply/rules/${Number(message.id)}`, {
        method: 'DELETE',
      });
    }

    case 'EASY_APPLY_SUGGEST_ROLES': {
      return await apiRequest('/api/easy-apply/suggest-roles', {
        method: 'POST',
        body: JSON.stringify(message.payload || {}),
      });
    }

    case 'EASY_APPLY_SUGGEST_ANSWER': {
      return await apiRequest('/api/easy-apply/suggest-answer', {
        method: 'POST',
        body: JSON.stringify(message.payload || {}),
      });
    }

    case 'EASY_APPLY_FETCH_RESUME': {
      return await apiRequestBinaryBase64(`/api/resumes/${Number(message.resumeId)}/file`);
    }

    case 'EASY_APPLY_STATUS_UPDATE': {
      await chrome.storage.local.set({ easy_apply_status: message.status });
      return { ok: true };
    }

    case 'EASY_APPLY_OPEN_SEARCH': {
      const searchUrl = buildLinkedInJobsSearchUrl(message.profile, message.overrideRole, message.overrideLocation);
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const activeTab = tabs[0];
      if (activeTab?.id && activeTab.url?.includes('linkedin.com')) {
        await chrome.tabs.update(activeTab.id, { url: searchUrl });
      } else {
        await chrome.tabs.create({ url: searchUrl, active: true });
      }
      return { url: searchUrl };
    }

    case 'EASY_APPLY_START':
    case 'EASY_APPLY_PAUSE':
    case 'EASY_APPLY_RESUME':
    case 'EASY_APPLY_RELOAD_AND_RESUME':
    case 'EASY_APPLY_SET_SUBMIT_MODE':
    case 'EASY_APPLY_MANUAL_SUBMIT_CHOICE':
    case 'EASY_APPLY_POST_SUBMIT_CHOICE':
    case 'EASY_APPLY_SKIP_BLOCKED':
    case 'EASY_APPLY_STOP':
    case 'EASY_APPLY_GET_STATUS': {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];
      if (!tab?.id) throw new Error('No active tab found.');
      if (!tab.url?.includes('linkedin.com/jobs')) {
        if (message.action === 'EASY_APPLY_GET_STATUS') {
          const stored = await chrome.storage.local.get('easy_apply_status');
          return { runStatus: stored.easy_apply_status || null, onLinkedInJobs: false, url: tab.url || '' };
        }
        throw new Error('Please open a LinkedIn Jobs search page first.');
      }
      const resp = await sendTabMessageWithFallback(tab.id, message);
      if (resp?.runStatus) {
        await chrome.storage.local.set({ easy_apply_status: resp.runStatus });
      }
      return { ...resp, onLinkedInJobs: true, url: tab.url };
    }

    // ─── Content Script Relay ───
    case 'START_AUTO_SCROLL':
    case 'STOP_AUTO_SCROLL':
    case 'PAUSE_AUTO_SCROLL':
    case 'RESUME_AUTO_SCROLL':
    case 'GET_AUTO_SCROLL_STATUS':
    case 'SCAN_ACTIVE_TAB':
    case 'SCAN_CONTACT_PAGES':
    case 'GET_PAGE_INFO': {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];
      if (!tab?.id) throw new Error('No active tab found.');
      
      const payloadAction = message.action === 'SCAN_ACTIVE_TAB' ? 'SCAN_PAGE' : message.action;
      return await sendTabMessageWithFallback(tab.id, { ...message, action: payloadAction });
    }
    
    default:
      throw new Error(`Unknown action: ${message.action}`);
  }
}

/**
 * Safely send a message to a tab's content script, auto-injecting content.js if missing.
 */
async function sendTabMessageWithFallback(tabId: number, message: any): Promise<any> {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch (err) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content.js'],
      });
      return await chrome.tabs.sendMessage(tabId, message);
    } catch (injectErr) {
      if (message.action === 'GET_PAGE_INFO') {
        return { action: 'PAGE_INFO', company: null, relatedPages: { contactUrls: [], aboutUrls: [], careersUrls: [] }, url: '' };
      }
      throw new Error(
        'Please refresh this tab or try scanning a different website. Note that standard security policies prevent extension execution on internal chrome:// pages.'
      );
    }
  }
}

// Open Outreach AI inside Chrome's native Right Side Panel when clicking the extension icon
function enableSidePanelOnActionClick(): void {
  try {
    chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});
  } catch {}
}

enableSidePanelOnActionClick();

// On initial extension installation: configure side panel & open Outreach AI login tab if needed
chrome.runtime.onInstalled.addListener(async (details) => {
  enableSidePanelOnActionClick();
  if (details.reason === 'install') {
    try {
      const token = await getToken();
      if (!token) {
        chrome.tabs.create({
          url: 'https://outreach.aditya07.me/extension-login',
          active: true,
        });
      }
    } catch (err) {
      chrome.tabs.create({
        url: 'https://outreach.aditya07.me/extension-login',
        active: true,
      });
    }
  }
});

// Log that service worker is running
console.log('[Outreach AI] Background service worker loaded');
