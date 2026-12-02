import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { logger } from '../utils/logger';
import { AuthenticatedRequest } from '../middleware/auth';
import { suggestAnswerForQuestion, suggestRelatedRoles } from '../services/easyApplySuggestion.service';

const router = Router();

const stringArraySchema = z.array(z.string().trim()).optional();

const profileUpdateSchema = z.object({
  firstName: z.string().optional(),
  middleName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  currentCity: z.string().optional(),
  street: z.string().optional(),
  state: z.string().optional(),
  zipcode: z.string().optional(),
  country: z.string().optional(),

  yearsOfExperience: z.coerce.number().int().min(-1).max(60).optional(),
  didMasters: z.boolean().optional(),
  recentEmployer: z.string().optional(),
  linkedinUrl: z.string().optional(),
  portfolioUrl: z.string().optional(),
  headline: z.string().optional(),
  summary: z.string().optional(),
  coverLetter: z.string().optional(),

  requireVisa: z.enum(['Yes', 'No']).optional(),
  legallyAuthorized: z.enum(['Yes', 'No']).optional(),
  citizenshipStatus: z.string().optional(),
  securityClearance: z.boolean().optional(),
  desiredSalary: z.coerce.number().int().min(0).optional(),
  currentSalary: z.coerce.number().int().min(0).optional(),
  noticePeriodDays: z.coerce.number().int().min(0).max(365).optional(),
  confidenceLevel: z.coerce.number().int().min(1).max(10).optional(),

  gender: z.string().optional(),
  ethnicity: z.string().optional(),
  disabilityStatus: z.string().optional(),
  veteranStatus: z.string().optional(),

  defaultResumeId: z.coerce.number().int().positive().nullable().optional(),
  linkedInResumeName: z.string().trim().optional(),
  linkedInResumeDate: z.string().trim().optional(),
  alwaysUploadResume: z.boolean().optional(),

  searchTerms: stringArraySchema,
  matchJobTitleToRoles: z.boolean().optional(),
  searchLocation: z.string().optional(),
  datePosted: z.string().optional(),
  sortBy: z.string().optional(),
  experienceLevels: stringArraySchema,
  jobTypes: stringArraySchema,
  onSiteModes: stringArraySchema,
  easyApplyOnly: z.boolean().optional(),
  under10Applicants: z.boolean().optional(),
  followCompanies: z.boolean().optional(),
  blacklistedCompanies: stringArraySchema,
  companyBadWords: stringArraySchema,
  companyGoodWords: stringArraySchema,
  jobBadWords: stringArraySchema,
  skipNonSponsoring: z.boolean().optional(),
  skipSilentSponsorship: z.boolean().optional(),

  dailyLimit: z.coerce.number().int().min(1).max(100).optional(),
  switchAfterCount: z.coerce.number().int().min(1).max(100).optional(),
  minDelaySec: z.coerce.number().int().min(2).max(120).optional(),
  maxDelaySec: z.coerce.number().int().min(3).max(300).optional(),
  stopBeforeSubmit: z.boolean().optional(),
  closeExternalTabs: z.boolean().optional(),
});

const ruleSchema = z.object({
  keywordPattern: z.string().trim().min(1, 'Keyword pattern is required'),
  matchType: z.enum(['whole_word', 'contains', 'exact']).default('whole_word'),
  fieldType: z.enum(['any', 'text', 'select', 'radio', 'textarea', 'checkbox']).default('any'),
  answer: z.string().trim().min(1, 'Answer is required'),
  priority: z.coerce.number().int().min(-100).max(1000).default(0),
});

const applicationLogSchema = z.object({
  linkedInJobId: z.string().trim().min(1),
  title: z.string().trim().min(1),
  company: z.string().trim().default('Unknown'),
  workLocation: z.string().optional().default('Unknown'),
  workStyle: z.string().optional().default('Unknown'),
  jobUrl: z.string().trim().min(1),
  externalApplyUrl: z.string().nullable().optional(),
  experienceRequired: z.coerce.number().int().nullable().optional(),
  hrName: z.string().nullable().optional(),
  hrLinkedinUrl: z.string().nullable().optional(),
  status: z.enum(['APPLIED', 'DRY_RUN', 'SKIPPED', 'FAILED', 'EXTERNAL']),
  reason: z.string().nullable().optional(),
  questionsAnsweredJson: z.string().nullable().optional(),
  resumeUsed: z.string().nullable().optional(),
  resumeId: z.coerce.number().int().nullable().optional(),
  matchedRuleIds: z.array(z.coerce.number().int()).optional(),
});

async function getAppliedTodayCount(userId: number): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return prisma.jobApplicationLog.count({
    where: {
      userId,
      status: 'APPLIED',
      appliedAt: { gte: since },
    },
  });
}

async function getOrCreateProfile(userId: number, userEmail?: string) {
  let profile = await prisma.easyApplyProfile.findUnique({
    where: { userId },
  });
  if (profile) return profile;

  // Seed sensible defaults from Outreach-AI user's existing Settings if available
  const settings = await prisma.settings.findUnique({ where: { id: userId } });
  const nameParts = (settings?.name || '').trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || '';
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';
  const parsedSalary = settings?.desiredSalary
    ? parseInt(settings.desiredSalary.replace(/[^0-9]/g, ''), 10) || 0
    : 0;

  let validResumeId: number | null = null;
  if (settings?.defaultResumeId) {
    const resume = await prisma.resume.findFirst({
      where: { id: settings.defaultResumeId, userId },
      select: { id: true },
    });
    if (resume) validResumeId = resume.id;
  }

  profile = await prisma.easyApplyProfile.create({
    data: {
      userId,
      firstName,
      lastName,
      email: userEmail || '',
      phone: settings?.phone || '',
      currentCity: settings?.location || '',
      linkedinUrl: settings?.linkedin || '',
      portfolioUrl: settings?.portfolio || '',
      desiredSalary: parsedSalary,
      defaultResumeId: validResumeId,
      searchTerms: settings?.preferredRole ? [settings.preferredRole] : [],
      searchLocation: settings?.location || '',
    },
  });
  return profile;
}

/**
 * GET /api/easy-apply/config
 * Full configuration bundle for both the Dashboard and Chrome Extension.
 */
router.get('/config', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const [profile, rules, resumes, appliedTodayCount] = await Promise.all([
      getOrCreateProfile(userId, req.user?.email),
      prisma.easyApplyRule.findMany({
        where: { userId },
        orderBy: [{ priority: 'desc' }, { id: 'asc' }],
      }),
      prisma.resume.findMany({
        where: { userId },
        orderBy: { uploadedAt: 'desc' },
        select: { id: true, name: true, description: true, uploadedAt: true },
      }),
      getAppliedTodayCount(userId),
    ]);

    res.json({
      profile,
      rules,
      resumes,
      quota: {
        appliedTodayCount,
        dailyLimit: profile.dailyLimit,
        remainingToday: Math.max(0, profile.dailyLimit - appliedTodayCount),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load Easy Apply configuration' });
  }
});

/**
 * PUT /api/easy-apply/config
 * Update candidate profile, search filters, and safety preferences.
 */
router.put('/config', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid Easy Apply configuration',
        details: parsed.error.flatten(),
      });
    }

    await getOrCreateProfile(userId, req.user?.email);
    const data = parsed.data;

    // Ensure defaultResumeId belongs to the authenticated user
    if (data.defaultResumeId !== undefined && data.defaultResumeId !== null) {
      const owned = await prisma.resume.findFirst({
        where: { id: data.defaultResumeId, userId },
        select: { id: true },
      });
      if (!owned) {
        return res.status(400).json({ error: 'Selected resume not found for your account.' });
      }
    }

    const minDelay = data.minDelaySec ?? undefined;
    const maxDelay = data.maxDelaySec ?? undefined;
    if (minDelay !== undefined && maxDelay !== undefined && maxDelay < minDelay) {
      data.maxDelaySec = minDelay + 2;
    }

    const { defaultResumeId, ...restData } = data;
    const updated = await prisma.easyApplyProfile.update({
      where: { userId },
      data: {
        ...restData,
        ...(defaultResumeId !== undefined
          ? {
              defaultResume: defaultResumeId
                ? { connect: { id: defaultResumeId } }
                : { disconnect: true },
            }
          : {}),
      },
    });

    await logger.info('EASY_APPLY', 'Updated Easy Apply profile & search rules', null, userId);
    res.json({ profile: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to save Easy Apply configuration' });
  }
});

/**
 * Custom Deterministic Q&A Rules CRUD
 */
router.get('/rules', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const rules = await prisma.easyApplyRule.findMany({
      where: { userId },
      orderBy: [{ priority: 'desc' }, { id: 'asc' }],
    });
    res.json(rules);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch Q&A rules' });
  }
});

router.post('/rules', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const parsed = ruleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid Q&A rule', details: parsed.error.flatten() });
    }

    const { keywordPattern, matchType, fieldType, answer, priority } = parsed.data;
    const existing = await prisma.easyApplyRule.findFirst({
      where: {
        userId,
        keywordPattern: { equals: keywordPattern, mode: 'insensitive' },
        fieldType,
      },
    });

    const rule = existing
      ? await prisma.easyApplyRule.update({
          where: { id: existing.id },
          data: { answer, matchType, priority },
        })
      : await prisma.easyApplyRule.create({
          data: { userId, keywordPattern, matchType, fieldType, answer, priority },
        });

    res.status(existing ? 200 : 201).json(rule);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to save Q&A rule' });
  }
});

router.put('/rules/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const id = Number(req.params.id);
    const parsed = ruleSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid Q&A rule update', details: parsed.error.flatten() });
    }

    const existing = await prisma.easyApplyRule.findFirst({ where: { id, userId } });
    if (!existing) return res.status(404).json({ error: 'Rule not found' });

    const updated = await prisma.easyApplyRule.update({
      where: { id },
      data: parsed.data,
    });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update Q&A rule' });
  }
});

router.delete('/rules/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const id = Number(req.params.id);
    const existing = await prisma.easyApplyRule.findFirst({ where: { id, userId } });
    if (!existing) return res.status(404).json({ error: 'Rule not found' });

    await prisma.easyApplyRule.delete({ where: { id } });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete Q&A rule' });
  }
});

/**
 * GET /api/easy-apply/applied-ids
 * Fast deduplication set + daily quota check for the Chrome extension.
 */
router.get('/applied-ids', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const [profile, logs, appliedTodayCount] = await Promise.all([
      getOrCreateProfile(userId, req.user?.email),
      prisma.jobApplicationLog.findMany({
        where: { userId, status: { in: ['APPLIED', 'SKIPPED'] } },
        select: { linkedInJobId: true, status: true },
      }),
      getAppliedTodayCount(userId),
    ]);

    const appliedIds: string[] = [];
    const skippedIds: string[] = [];
    for (const row of logs) {
      if (row.status === 'APPLIED') appliedIds.push(row.linkedInJobId);
      else skippedIds.push(row.linkedInJobId);
    }

    res.json({
      appliedIds,
      skippedIds,
      appliedTodayCount,
      dailyLimit: profile.dailyLimit,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load applied job IDs' });
  }
});

/**
 * GET /api/easy-apply/applications
 * Paginated job application log + summary stats for Dashboard.
 */
router.get('/applications', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));

    const where: any = { userId };
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { workLocation: { contains: search, mode: 'insensitive' } },
        { linkedInJobId: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total, appliedToday, grouped, profile] = await Promise.all([
      prisma.jobApplicationLog.findMany({
        where,
        orderBy: { appliedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.jobApplicationLog.count({ where }),
      getAppliedTodayCount(userId),
      prisma.jobApplicationLog.groupBy({
        by: ['status'],
        where: { userId },
        _count: { status: true },
      }),
      getOrCreateProfile(userId, req.user?.email),
    ]);

    const counts: Record<string, number> = {
      APPLIED: 0,
      DRY_RUN: 0,
      SKIPPED: 0,
      FAILED: 0,
      EXTERNAL: 0,
    };
    for (const g of grouped) {
      counts[g.status] = g._count.status;
    }

    res.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        appliedToday,
        dailyLimit: profile.dailyLimit,
        totalApplied: counts.APPLIED,
        totalDryRun: counts.DRY_RUN,
        totalSkipped: counts.SKIPPED,
        totalFailed: counts.FAILED,
        totalExternal: counts.EXTERNAL,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to list job applications' });
  }
});

/**
 * POST /api/easy-apply/applications
 * Log an applied / dry-run / skipped / failed LinkedIn job from the extension.
 */
router.post('/applications', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const parsed = applicationLogSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid job application log', details: parsed.error.flatten() });
    }

    const { matchedRuleIds, ...logData } = parsed.data;
    const entry = await prisma.jobApplicationLog.upsert({
      where: {
        userId_linkedInJobId: {
          userId,
          linkedInJobId: logData.linkedInJobId,
        },
      },
      update: {
        ...logData,
        appliedAt: new Date(),
      },
      create: {
        userId,
        ...logData,
      },
    });

    if (matchedRuleIds && matchedRuleIds.length > 0) {
      await prisma.easyApplyRule.updateMany({
        where: { userId, id: { in: matchedRuleIds } },
        data: { hitCount: { increment: 1 } },
      });
    }

    if (logData.status === 'APPLIED' || logData.status === 'FAILED') {
      await logger.info(
        'EASY_APPLY',
        `[${logData.status}] ${logData.title} at ${logData.company} (${logData.linkedInJobId})`,
        logData.reason || null,
        userId
      );
    }

    const appliedTodayCount = await getAppliedTodayCount(userId);
    res.status(201).json({ entry, appliedTodayCount });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to log job application' });
  }
});

/**
 * POST /api/easy-apply/suggest-roles
 * Minimal on-demand role suggestions based on current target roles & experience.
 */
router.post('/suggest-roles', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const profile = await getOrCreateProfile(userId, req.user?.email);
    const currentRoles = Array.isArray(req.body?.currentRoles)
      ? req.body.currentRoles.map((r: any) => String(r).trim()).filter(Boolean)
      : profile.searchTerms;

    const result = await suggestRelatedRoles({
      currentRoles,
      yearsOfExperience: req.body?.yearsOfExperience ?? profile.yearsOfExperience,
      headline: profile.headline,
      summary: profile.summary,
    });
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to suggest roles' });
  }
});

/**
 * POST /api/easy-apply/suggest-answer
 * Minimal on-demand answer suggestion when user clicks "Suggest" on a blocked question.
 */
router.post('/suggest-answer', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const profile = await getOrCreateProfile(userId, req.user?.email);
    const question = String(req.body?.question || '').trim();
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const result = await suggestAnswerForQuestion({
      question,
      fieldType: String(req.body?.fieldType || 'text'),
      options: Array.isArray(req.body?.options) ? req.body.options : undefined,
      section: req.body?.section ? String(req.body.section) : undefined,
      profile,
    });
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to suggest answer' });
  }
});

export default router;
