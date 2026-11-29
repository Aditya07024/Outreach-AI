import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import { encrypt, decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

export interface SearchAnalyticsQueryOptions {
  startDate: string;
  endDate: string;
  dimensions?: Array<'query' | 'page' | 'country' | 'device' | 'date'>;
  rowLimit?: number;
  startRow?: number;
}

export interface MetricSummary {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface ComparisonResult {
  currentPeriod: MetricSummary;
  previousPeriod: MetricSummary;
  deltas: {
    clicks: number;
    clicksPercent: number;
    impressions: number;
    impressionsPercent: number;
    ctrDelta: number;
    positionDelta: number;
  };
  rows: any[];
  highImpressionLowCtr: any[];
  decliningQueries: any[];
}

export class SearchConsoleService {
  private static SITE_URL = process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL || 'https://outreach.aditya07.me/';
  private static AUTH_STORAGE_PATH = path.join(__dirname, '../../data/search_console_auth.enc');

  /**
   * Determine whether Google Search Console credentials are configured
   */
  static isConfigured(): { configured: boolean; method: 'service_account' | 'oauth' | 'none'; missing: string[] } {
    // 1. Check Service Account Key File or Environment JSON
    if (process.env.GOOGLE_SEARCH_CONSOLE_KEY_FILE && fs.existsSync(process.env.GOOGLE_SEARCH_CONSOLE_KEY_FILE)) {
      return { configured: true, method: 'service_account', missing: [] };
    }
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
      return { configured: true, method: 'service_account', missing: [] };
    }
    if (process.env.GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_KEY) {
      return { configured: true, method: 'service_account', missing: [] };
    }

    // 2. Check OAuth 2.0 Credentials
    const clientId = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
    const hasStoredToken = fs.existsSync(this.AUTH_STORAGE_PATH) || !!process.env.GOOGLE_SEARCH_CONSOLE_REFRESH_TOKEN;

    if (clientId && clientSecret && hasStoredToken) {
      return { configured: true, method: 'oauth', missing: [] };
    }

    const missing: string[] = [];
    if (!clientId) missing.push('GOOGLE_SEARCH_CONSOLE_CLIENT_ID (or GOOGLE_CLIENT_ID)');
    if (!clientSecret) missing.push('GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET (or GOOGLE_CLIENT_SECRET)');
    if (!hasStoredToken) missing.push('Authorized Refresh Token (via OAuth callback or GOOGLE_SEARCH_CONSOLE_REFRESH_TOKEN)');

    return { configured: false, method: 'none', missing };
  }

  /**
   * Get OAuth authorization URL for Admin to connect GSC
   */
  static getAuthUrl(redirectUri?: string): string {
    const clientId = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
    const resolvedRedirect = redirectUri || process.env.GOOGLE_SEARCH_CONSOLE_REDIRECT_URI || `${process.env.FRONTEND_URL || 'https://outreach.aditya07.me'}/api/search-console/callback`;

    if (!clientId || !clientSecret) {
      throw new Error('Google OAuth Client ID and Secret must be configured in environment.');
    }

    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, resolvedRedirect);

    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: [
        'https://www.googleapis.com/auth/webmasters.readonly',
        'https://www.googleapis.com/auth/webmasters',
      ],
      state: 'gsc_admin_auth',
    });
  }

  /**
   * Handle OAuth authorization code exchange and securely store encrypted refresh token
   */
  static async handleCallback(code: string, redirectUri?: string): Promise<{ success: boolean; message: string }> {
    const clientId = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
    const resolvedRedirect = redirectUri || process.env.GOOGLE_SEARCH_CONSOLE_REDIRECT_URI || `${process.env.FRONTEND_URL || 'https://outreach.aditya07.me'}/api/search-console/callback`;

    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, resolvedRedirect);
    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.refresh_token) {
      // If no refresh token was returned, previous consent was remembered; prompt=consent usually guarantees it
      logger.warn('OAUTH', '[SearchConsole] No new refresh token provided during callback');
    }

    const storageDir = path.dirname(this.AUTH_STORAGE_PATH);
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }

    const payload = JSON.stringify({
      refreshToken: tokens.refresh_token || '',
      accessToken: tokens.access_token || '',
      expiryDate: tokens.expiry_date || 0,
      updatedAt: new Date().toISOString(),
    });

    const encrypted = encrypt(payload);
    fs.writeFileSync(this.AUTH_STORAGE_PATH, encrypted, 'utf8');

    logger.info('OAUTH', '[SearchConsole] OAuth tokens securely stored with AES-256 encryption.');
    return { success: true, message: 'Google Search Console authorization successfully saved.' };
  }

  /**
   * Acquire an authenticated Search Console API client
   */
  private static async getClient() {
    const config = this.isConfigured();

    // Strategy A: Service Account
    if (config.method === 'service_account') {
      const keyFile = process.env.GOOGLE_SEARCH_CONSOLE_KEY_FILE || process.env.GOOGLE_APPLICATION_CREDENTIALS;
      if (keyFile && fs.existsSync(keyFile)) {
        const auth = new google.auth.GoogleAuth({
          keyFile,
          scopes: ['https://www.googleapis.com/auth/webmasters.readonly', 'https://www.googleapis.com/auth/webmasters'],
        });
        return google.searchconsole({ version: 'v1', auth });
      }

      if (process.env.GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_KEY) {
        const credentials = JSON.parse(process.env.GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_KEY);
        const auth = new google.auth.GoogleAuth({
          credentials,
          scopes: ['https://www.googleapis.com/auth/webmasters.readonly', 'https://www.googleapis.com/auth/webmasters'],
        });
        return google.searchconsole({ version: 'v1', auth });
      }
    }

    // Strategy B: OAuth 2.0 with Refresh Token
    if (config.method === 'oauth') {
      const clientId = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
      const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);

      let refreshToken = process.env.GOOGLE_SEARCH_CONSOLE_REFRESH_TOKEN || '';

      if (!refreshToken && fs.existsSync(this.AUTH_STORAGE_PATH)) {
        try {
          const raw = fs.readFileSync(this.AUTH_STORAGE_PATH, 'utf8');
          const decrypted = JSON.parse(decrypt(raw));
          refreshToken = decrypted.refreshToken;
        } catch (err: any) {
          logger.error('OAUTH', `[SearchConsole] Failed to decrypt stored tokens: ${err.message}`);
        }
      }

      if (!refreshToken) {
        throw new Error('No valid refresh token found for Google Search Console OAuth.');
      }

      oauth2Client.setCredentials({ refresh_token: refreshToken });

      // Automatically persist updated tokens if Google refreshes them
      oauth2Client.on('tokens', (tokens) => {
        try {
          if (tokens.refresh_token) {
            const payload = JSON.stringify({
              refreshToken: tokens.refresh_token,
              accessToken: tokens.access_token || '',
              expiryDate: tokens.expiry_date || 0,
              updatedAt: new Date().toISOString(),
            });
            fs.writeFileSync(this.AUTH_STORAGE_PATH, encrypt(payload), 'utf8');
          }
        } catch (err: any) {
          logger.error('OAUTH', `[SearchConsole] Failed to update token cache: ${err.message}`);
        }
      });

      return google.searchconsole({ version: 'v1', auth: oauth2Client });
    }

    throw new Error('Google Search Console credentials are not configured. Run setup first.');
  }

  /**
   * Query raw Search Analytics data from Search Console API
   */
  static async queryAnalytics(options: SearchAnalyticsQueryOptions) {
    const client = await this.getClient();
    const siteUrl = this.SITE_URL;

    try {
      const response = await client.searchanalytics.query({
        siteUrl,
        requestBody: {
          startDate: options.startDate,
          endDate: options.endDate,
          dimensions: options.dimensions || ['query'],
          rowLimit: options.rowLimit || 1000,
          startRow: options.startRow || 0,
          dataState: 'final',
        },
      });

      return response.data;
    } catch (err: any) {
      if (err.code === 403) {
        throw new Error(`Google Search Console access forbidden for ${siteUrl}. Verify domain ownership or permissions.`);
      }
      if (err.code === 429) {
        throw new Error('Google Search Console API quota exceeded. Please retry in a few moments.');
      }
      throw err;
    }
  }

  /**
   * Run full comparative search performance analysis (28 days vs 28 days OR 3 months vs 3 months)
   */
  static async getComparativePerformance(period: '28days' | '3months' = '28days'): Promise<ComparisonResult> {
    const now = new Date();
    const days = period === '28days' ? 28 : 90;

    // Helper to format YYYY-MM-DD
    const formatDate = (d: Date) => d.toISOString().split('T')[0];

    // Current period (lagged by 3 days for Google data finality)
    const currentEnd = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const currentStart = new Date(currentEnd.getTime() - days * 24 * 60 * 60 * 1000);

    // Previous period
    const previousEnd = new Date(currentStart.getTime() - 1 * 24 * 60 * 60 * 1000);
    const previousStart = new Date(previousEnd.getTime() - days * 24 * 60 * 60 * 1000);

    // Fetch queries for both periods
    const currentData = await this.queryAnalytics({
      startDate: formatDate(currentStart),
      endDate: formatDate(currentEnd),
      dimensions: ['query', 'page'],
      rowLimit: 2500,
    });

    const previousData = await this.queryAnalytics({
      startDate: formatDate(previousStart),
      endDate: formatDate(previousEnd),
      dimensions: ['query', 'page'],
      rowLimit: 2500,
    });

    const currentRows = currentData.rows || [];
    const previousRows = previousData.rows || [];

    // Aggregate summary metrics
    const summarize = (rows: any[]): MetricSummary => {
      let clicks = 0;
      let impressions = 0;
      let weightedPos = 0;

      rows.forEach((r) => {
        clicks += r.clicks || 0;
        impressions += r.impressions || 0;
        weightedPos += (r.position || 0) * (r.impressions || 0);
      });

      const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
      const position = impressions > 0 ? weightedPos / impressions : 0;

      return {
        clicks,
        impressions,
        ctr: Number(ctr.toFixed(2)),
        position: Number(position.toFixed(1)),
      };
    };

    const currentSummary = summarize(currentRows);
    const previousSummary = summarize(previousRows);

    // Compute percentage deltas
    const clicksDelta = currentSummary.clicks - previousSummary.clicks;
    const clicksPercent = previousSummary.clicks > 0 ? (clicksDelta / previousSummary.clicks) * 100 : 0;

    const impressionsDelta = currentSummary.impressions - previousSummary.impressions;
    const impressionsPercent = previousSummary.impressions > 0 ? (impressionsDelta / previousSummary.impressions) * 100 : 0;

    const ctrDelta = Number((currentSummary.ctr - previousSummary.ctr).toFixed(2));
    const positionDelta = Number((currentSummary.position - previousSummary.position).toFixed(1));

    // Identify High-Impression, Low-CTR opportunities (Striking distance: Impressions > 50, CTR < 2.5%, Position 3-20)
    const highImpressionLowCtr = currentRows
      .filter((r) => (r.impressions || 0) >= 50 && (r.ctr || 0) < 0.025)
      .map((r) => ({
        query: r.keys?.[0] || 'unknown',
        page: r.keys?.[1] || '/',
        impressions: r.impressions,
        clicks: r.clicks,
        ctr: Number(((r.ctr || 0) * 100).toFixed(2)),
        position: Number((r.position || 0).toFixed(1)),
      }))
      .sort((a, b) => (b.impressions || 0) - (a.impressions || 0))
      .slice(0, 20);

    // Map previous queries for quick diff lookup
    const prevMap = new Map<string, any>();
    previousRows.forEach((r) => {
      const key = `${r.keys?.[0] || ''}|${r.keys?.[1] || ''}`;
      prevMap.set(key, r);
    });

    // Identify Declining Queries/Pages
    const decliningQueries = currentRows
      .map((r) => {
        const key = `${r.keys?.[0] || ''}|${r.keys?.[1] || ''}`;
        const prev = prevMap.get(key);
        if (!prev) return null;

        const cDiff = (r.clicks || 0) - (prev.clicks || 0);
        const iDiff = (r.impressions || 0) - (prev.impressions || 0);

        if (cDiff < 0 || iDiff < -20) {
          return {
            query: r.keys?.[0] || 'unknown',
            page: r.keys?.[1] || '/',
            currentClicks: r.clicks,
            previousClicks: prev.clicks,
            clicksDelta: cDiff,
            currentImpressions: r.impressions,
            previousImpressions: prev.impressions,
            impressionsDelta: iDiff,
            currentPosition: Number((r.position || 0).toFixed(1)),
            previousPosition: Number((prev.position || 0).toFixed(1)),
          };
        }
        return null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.clicksDelta - b.clicksDelta)
      .slice(0, 20);

    return {
      currentPeriod: currentSummary,
      previousPeriod: previousSummary,
      deltas: {
        clicks: clicksDelta,
        clicksPercent: Number(clicksPercent.toFixed(1)),
        impressions: impressionsDelta,
        impressionsPercent: Number(impressionsPercent.toFixed(1)),
        ctrDelta,
        positionDelta,
      },
      rows: currentRows.slice(0, 50),
      highImpressionLowCtr,
      decliningQueries,
    };
  }

  /**
   * List sitemap status in Google Search Console
   */
  static async getSitemaps() {
    const client = await this.getClient();
    const siteUrl = this.SITE_URL;

    const response = await client.sitemaps.list({ siteUrl });
    return response.data.sitemap || [];
  }

  /**
   * Submit sitemap to Google Search Console
   */
  static async submitSitemap(sitemapUrl: string = 'https://outreach.aditya07.me/sitemap.xml') {
    const client = await this.getClient();
    const siteUrl = this.SITE_URL;

    await client.sitemaps.submit({
      siteUrl,
      feedpath: sitemapUrl,
    });

    logger.info('API', `[SearchConsole] Sitemap submitted successfully: ${sitemapUrl}`);
    return { success: true, message: `Sitemap submitted: ${sitemapUrl}` };
  }
}
