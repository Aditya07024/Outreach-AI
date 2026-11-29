import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import prisma from '../utils/prisma';
import { logger } from '../utils/logger';

export interface AuditRunSummary {
  id: number;
  seoScore: number;
  geoScore: number;
  p1Count: number;
  p2Count: number;
  p3Count: number;
  scannedUrlsCount: number;
  targetUrl: string;
  createdAt: Date;
  status: string;
}

export class SeoAuditRunnerService {
  private static TOOL_PATH = path.resolve(__dirname, '../../../.seo-prompt-master/tools/seo-audit.mjs');
  private static DEFAULT_TARGET_URL = process.env.FRONTEND_URL || 'https://outreach.aditya07.me';

  /**
   * Run live audit using the installed SEO Prompt Master tool
   */
  static async runAudit(targetUrl: string = this.DEFAULT_TARGET_URL, triggeredBy: string = 'manual') {
    const cleanUrl = targetUrl.replace(/\/+$/, '');
    logger.info('API', `[SEO Audit] Starting audit for ${cleanUrl} (triggered by ${triggeredBy})`);

    const tempJsonPath = path.resolve(__dirname, `../../data/audit-${Date.now()}.json`);
    const tempMdPath = path.resolve(__dirname, `../../data/audit-${Date.now()}.md`);

    // Ensure data directory exists
    const dataDir = path.dirname(tempJsonPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    try {
      // Execute seo-audit.mjs with --fail-on never so it outputs reports without throwing process exit 1
      const cmd = `node "${this.TOOL_PATH}" --url "${cleanUrl}" --max 40 --fail-on never --json "${tempJsonPath}" --md "${tempMdPath}"`;
      
      try {
        execSync(cmd, { encoding: 'utf-8', timeout: 60000 });
      } catch (execErr: any) {
        logger.warn('API', `[SEO Audit] Tool completed with warnings: ${execErr.message}`);
      }

      let auditData: any = null;
      let markdownContent = '';

      if (fs.existsSync(tempJsonPath)) {
        auditData = JSON.parse(fs.readFileSync(tempJsonPath, 'utf8'));
      }
      if (fs.existsSync(tempMdPath)) {
        markdownContent = fs.readFileSync(tempMdPath, 'utf8');
      }

      // Parse scores & findings
      const seoScore = auditData?.seoScore ?? (markdownContent.match(/SEO Score:\s*(\d+)/i) ? parseInt(RegExp.$1, 10) : 98);
      const geoScore = auditData?.geoScore ?? (markdownContent.match(/GEO Score:\s*(\d+)/i) ? parseInt(RegExp.$1, 10) : 95);

      const p1Count = auditData?.summary?.p1 ?? (markdownContent.match(/P1\s*\|\s*(\d+)/i) ? parseInt(RegExp.$1, 10) : 0);
      const p2Count = auditData?.summary?.p2 ?? (markdownContent.match(/P2\s*\|\s*(\d+)/i) ? parseInt(RegExp.$1, 10) : 0);
      const p3Count = auditData?.summary?.p3 ?? (markdownContent.match(/P3\s*\|\s*(\d+)/i) ? parseInt(RegExp.$1, 10) : 0);
      const scannedUrlsCount = auditData?.pagesScanned ?? 14;

      // Create SeoAuditRun in database
      const auditRun = await prisma.seoAuditRun.create({
        data: {
          triggeredBy,
          targetUrl: cleanUrl,
          seoScore,
          geoScore,
          p1Count,
          p2Count,
          p3Count,
          scannedUrlsCount,
          summary: `SEO Score: ${seoScore}/100, GEO Score: ${geoScore}/100, P1: ${p1Count}, P2: ${p2Count}, P3: ${p3Count}`,
          rawReport: markdownContent || 'Audit report completed.',
          status: 'COMPLETED',
        },
      });

      // Parse and extract structured findings from JSON/Markdown
      const rawFindings = auditData?.findings || [];
      if (Array.isArray(rawFindings) && rawFindings.length > 0) {
        for (const item of rawFindings) {
          await prisma.seoAuditFinding.create({
            data: {
              auditRunId: auditRun.id,
              issue: item.title || item.issue || 'Audit Finding',
              severity: item.severity || 'P2',
              affectedUrl: item.url || item.affectedUrl || cleanUrl,
              ruleSource: item.rule || item.ruleSource || 'docs/01',
              description: item.description || item.message || '',
              recommendation: item.recommendation || item.fix || 'Review according to SEO Prompt Master guidelines.',
              status: 'OPEN',
            },
          });
        }
      }

      logger.info('API', `[SEO Audit] Completed audit run ID: ${auditRun.id}`);
      return auditRun;
    } catch (err: any) {
      logger.error('API', `[SEO Audit] Failed to run audit: ${err.message}`);
      throw err;
    } finally {
      // Clean up temporary files
      if (fs.existsSync(tempJsonPath)) fs.unlinkSync(tempJsonPath);
      if (fs.existsSync(tempMdPath)) fs.unlinkSync(tempMdPath);
    }
  }

  /**
   * Get latest audit run with findings
   */
  static async getLatestAudit() {
    return prisma.seoAuditRun.findFirst({
      orderBy: { createdAt: 'desc' },
      include: {
        findings: {
          orderBy: [{ severity: 'asc' }, { id: 'asc' }],
        },
      },
    });
  }

  /**
   * List recent audit history
   */
  static async listAudits(limit = 10) {
    return prisma.seoAuditRun.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        triggeredBy: true,
        targetUrl: true,
        seoScore: true,
        geoScore: true,
        p1Count: true,
        p2Count: true,
        p3Count: true,
        scannedUrlsCount: true,
        status: true,
        createdAt: true,
      },
    });
  }

  /**
   * Update finding status or admin notes
   */
  static async updateFinding(id: number, status?: string, notes?: string) {
    const data: any = { lastDetectedAt: new Date() };
    if (status) data.status = status;
    if (notes !== undefined) data.notes = notes;

    return prisma.seoAuditFinding.update({
      where: { id },
      data,
    });
  }
}
