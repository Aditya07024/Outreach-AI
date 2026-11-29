import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { requireSuperAdmin } from './admin.routes';
import { SeoAnalyticsService } from '../services/seoAnalytics.service';
import { SeoAuditRunnerService } from '../services/seoAuditRunner.service';
import { logger } from '../utils/logger';

const router = Router();

// Apply super admin authentication across all SEO admin endpoints
router.use(requireAuth, requireSuperAdmin);

/**
 * GET /api/admin/seo/overview
 */
router.get('/overview', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const period = (req.query.period as string) || '28days';
    const data = await SeoAnalyticsService.getOverview(period);
    res.json(data);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Overview error: ${err.message}`);
    res.status(500).json({ error: 'Failed to retrieve SEO overview analytics' });
  }
});

/**
 * GET /api/admin/seo/search-performance
 */
router.get('/search-performance', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const period = (req.query.period as string) || '28days';
    const data = await SeoAnalyticsService.getSearchPerformance(period);
    res.json(data);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Search performance error: ${err.message}`);
    res.status(500).json({ error: 'Failed to retrieve search performance data' });
  }
});

/**
 * GET /api/admin/seo/indexing
 */
router.get('/indexing', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = await SeoAnalyticsService.getIndexingHealth();
    res.json(data);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Indexing health error: ${err.message}`);
    res.status(500).json({ error: 'Failed to retrieve indexing health' });
  }
});

/**
 * POST /api/admin/seo/indexing/inspect
 */
router.post('/indexing/inspect', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const url = req.body.url;
    if (!url) return res.status(400).json({ error: 'URL parameter is required.' });

    const data = await SeoAnalyticsService.inspectUrl(url);
    res.json(data);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] URL inspection error: ${err.message}`);
    res.status(500).json({ error: err.message || 'Failed to inspect URL' });
  }
});

/**
 * GET /api/admin/seo/core-web-vitals
 */
router.get('/core-web-vitals', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = await SeoAnalyticsService.getCoreWebVitals();
    res.json(data);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Core Web Vitals error: ${err.message}`);
    res.status(500).json({ error: 'Failed to retrieve Core Web Vitals analytics' });
  }
});

/**
 * POST /api/admin/seo/core-web-vitals/audit
 */
router.post('/core-web-vitals/audit', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const url = req.body.url || 'https://outreach.aditya07.me';
    const result = await SeoAnalyticsService.runPageSpeedAudit(url);
    res.json(result);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] PageSpeed run error: ${err.message}`);
    res.status(500).json({ error: 'Failed to run PageSpeed audit' });
  }
});

/**
 * GET /api/admin/seo/geo
 */
router.get('/geo', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = await SeoAnalyticsService.getGeoAnalytics();
    res.json(data);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] GEO analytics error: ${err.message}`);
    res.status(500).json({ error: 'Failed to retrieve GEO analytics' });
  }
});

/**
 * GET /api/admin/seo/audits
 */
router.get('/audits', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const audits = await SeoAuditRunnerService.listAudits();
    res.json({ audits });
  } catch (err: any) {
    logger.error('API', `[SEO Admin] List audits error: ${err.message}`);
    res.status(500).json({ error: 'Failed to list audit history' });
  }
});

/**
 * GET /api/admin/seo/audits/latest
 */
router.get('/audits/latest', async (req: AuthenticatedRequest, res: Response) => {
  try {
    let latest = await SeoAuditRunnerService.getLatestAudit();
    if (!latest) {
      // If no audit in DB yet, trigger initial audit run
      await SeoAuditRunnerService.runAudit('https://outreach.aditya07.me', 'initial_seed');
      latest = await SeoAuditRunnerService.getLatestAudit();
    }
    res.json(latest);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Latest audit error: ${err.message}`);
    res.status(500).json({ error: 'Failed to retrieve latest audit' });
  }
});

/**
 * POST /api/admin/seo/audits/run
 */
router.post('/audits/run', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetUrl = req.body.targetUrl || 'https://outreach.aditya07.me';
    const auditRun = await SeoAuditRunnerService.runAudit(targetUrl, 'manual');
    res.json({ success: true, auditRun });
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Audit run trigger error: ${err.message}`);
    res.status(500).json({ error: err.message || 'Failed to trigger audit execution' });
  }
});

/**
 * PATCH /api/admin/seo/findings/:id
 */
router.patch('/findings/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const findingId = Number(req.params.id);
    const { status, notes } = req.body;
    const updated = await SeoAuditRunnerService.updateFinding(findingId, status, notes);
    res.json({ success: true, finding: updated });
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Finding update error: ${err.message}`);
    res.status(500).json({ error: 'Failed to update finding' });
  }
});

/**
 * POST /api/admin/seo/indexnow/submit
 */
router.post('/indexnow/submit', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { urls } = req.body;
    const result = await SeoAnalyticsService.submitIndexNow(urls);
    res.json(result);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] IndexNow error: ${err.message}`);
    res.status(500).json({ error: 'Failed to submit IndexNow ping' });
  }
});

/**
 * GET /api/admin/seo/keywords
 */
router.get('/keywords', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = await SeoAnalyticsService.getKeywordsAndContent();
    res.json(data);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Keywords error: ${err.message}`);
    res.status(500).json({ error: 'Failed to retrieve keywords & content opportunities' });
  }
});

/**
 * GET /api/admin/seo/reports
 */
router.get('/reports', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const reports = await SeoAnalyticsService.listReports();
    res.json({ reports });
  } catch (err: any) {
    logger.error('API', `[SEO Admin] List reports error: ${err.message}`);
    res.status(500).json({ error: 'Failed to list reports' });
  }
});

/**
 * POST /api/admin/seo/reports/generate
 */
router.post('/reports/generate', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const reportType = req.body.reportType || 'weekly_technical';
    const report = await SeoAnalyticsService.generateReport(reportType);
    res.json({ success: true, report });
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Generate report error: ${err.message}`);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

/**
 * GET /api/admin/seo/reports/:id/export
 */
router.get('/reports/:id/export', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const format = (req.query.format as 'json' | 'csv' | 'md') || 'json';
    const result = await SeoAnalyticsService.exportReport(id, format);

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.send(result.content);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Export report error: ${err.message}`);
    res.status(500).json({ error: 'Failed to export report' });
  }
});

/**
 * GET /api/admin/seo/integrations
 */
router.get('/integrations', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const integrations = await SeoAnalyticsService.getIntegrations();
    res.json(integrations);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Integrations error: ${err.message}`);
    res.status(500).json({ error: 'Failed to retrieve integrations status' });
  }
});

/**
 * POST /api/admin/seo/integrations/:provider/connect
 */
router.post('/integrations/:provider/connect', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const provider = req.params.provider;
    const credentials = req.body;
    const result = await SeoAnalyticsService.connectIntegration(provider, credentials);
    res.json(result);
  } catch (err: any) {
    logger.error('API', `[SEO Admin] Connect integration error: ${err.message}`);
    res.status(500).json({ error: 'Failed to configure integration' });
  }
});

export default router;
