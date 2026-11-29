import { Router, Response } from 'express';
import { SearchConsoleService } from '../services/searchConsole.service';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { requireSuperAdmin } from './admin.routes';
import { logger } from '../utils/logger';

const router = Router();

/**
 * GET /api/search-console/status
 * Public or admin diagnostic to check if GSC integration is active
 */
router.get('/status', async (req, res) => {
  try {
    const status = SearchConsoleService.isConfigured();
    res.json({
      configured: status.configured,
      authMethod: status.method,
      siteUrl: process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL || 'https://outreach.aditya07.me/',
      missingVariables: status.missing,
    });
  } catch (err: any) {
    logger.error('API', `[SearchConsole Route] Error checking status: ${err.message}`);
    res.status(500).json({ error: 'Failed to retrieve Search Console status' });
  }
});

/**
 * GET /api/search-console/auth-url
 * Generate OAuth authorization URL for admin setup (requires super_admin)
 */
router.get('/auth-url', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const redirectUri = req.query.redirectUri as string | undefined;
    const url = SearchConsoleService.getAuthUrl(redirectUri);
    res.json({ authUrl: url });
  } catch (err: any) {
    logger.error('API', `[SearchConsole Route] Error generating auth URL: ${err.message}`);
    res.status(400).json({ error: err.message || 'Failed to generate Search Console auth URL' });
  }
});

/**
 * GET /api/search-console/callback
 * Handle OAuth code exchange callback (requires super_admin)
 */
router.get('/callback', async (req, res) => {
  const code = req.query.code as string;
  const redirectUri = req.query.redirectUri as string | undefined;

  if (!code) {
    return res.status(400).json({ error: 'Missing authorization code from Google OAuth callback' });
  }

  try {
    const result = await SearchConsoleService.handleCallback(code, redirectUri);
    res.json(result);
  } catch (err: any) {
    logger.error('API', `[SearchConsole Route] Error handling callback: ${err.message}`);
    res.status(500).json({ error: err.message || 'Failed to authenticate Search Console' });
  }
});

/**
 * GET /api/search-console/performance
 * Retrieve comparative performance report (28 days vs 28 days or 3 months vs 3 months)
 */
router.get('/performance', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const period = (req.query.period === '3months' ? '3months' : '28days') as '28days' | '3months';

  const config = SearchConsoleService.isConfigured();
  if (!config.configured) {
    return res.status(503).json({
      error: 'Google Search Console is not configured.',
      diagnostic: {
        missing: config.missing,
        help: 'Configure GOOGLE_SEARCH_CONSOLE_KEY_FILE or complete OAuth setup via /api/search-console/auth-url',
      },
    });
  }

  try {
    const result = await SearchConsoleService.getComparativePerformance(period);
    res.json({
      period,
      ...result,
    });
  } catch (err: any) {
    logger.error('API', `[SearchConsole Route] Error fetching performance: ${err.message}`);
    res.status(500).json({ error: err.message || 'Failed to query Search Console performance data' });
  }
});

/**
 * GET /api/search-console/sitemaps
 * List sitemap indexing status from Google Search Console
 */
router.get('/sitemaps', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const config = SearchConsoleService.isConfigured();
  if (!config.configured) {
    return res.status(503).json({
      error: 'Google Search Console is not configured.',
      diagnostic: { missing: config.missing },
    });
  }

  try {
    const sitemaps = await SearchConsoleService.getSitemaps();
    res.json({ sitemaps });
  } catch (err: any) {
    logger.error('API', `[SearchConsole Route] Error fetching sitemaps: ${err.message}`);
    res.status(500).json({ error: err.message || 'Failed to fetch sitemap status' });
  }
});

/**
 * POST /api/search-console/sitemaps/submit
 * Submit sitemap to Google Search Console
 */
router.post('/sitemaps/submit', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const config = SearchConsoleService.isConfigured();
  if (!config.configured) {
    return res.status(503).json({
      error: 'Google Search Console is not configured.',
      diagnostic: { missing: config.missing },
    });
  }

  try {
    const sitemapUrl = req.body.sitemapUrl || 'https://outreach.aditya07.me/sitemap.xml';
    const result = await SearchConsoleService.submitSitemap(sitemapUrl);
    res.json(result);
  } catch (err: any) {
    logger.error('API', `[SearchConsole Route] Error submitting sitemap: ${err.message}`);
    res.status(500).json({ error: err.message || 'Failed to submit sitemap' });
  }
});

export default router;
