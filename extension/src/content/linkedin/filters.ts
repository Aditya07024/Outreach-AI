import type { EasyApplyProfile } from './types';

export const SPONSORSHIP_OFFERED_PHRASES = [
  'visa sponsorship available',
  'sponsorship available',
  'sponsorship is available',
  'we sponsor',
  'we do sponsor',
  'will sponsor',
  'open to sponsorship',
  'h-1b transfer',
  'h1b transfer',
  'cap-exempt',
  'cap exempt',
];

export const SPONSORSHIP_UNAVAILABLE_PHRASES = [
  'will not sponsor',
  'do not sponsor',
  'does not sponsor',
  'cannot sponsor',
  'unable to sponsor',
  'not able to sponsor',
  'not offer sponsorship',
  'not provide sponsorship',
  'does not provide immigration',
  'no visa sponsorship',
  'without sponsorship',
  'without the need for sponsorship',
  'sponsorship not available',
  'sponsorship is not available',
  'not eligible for visa sponsorship',
  'must be a us citizen',
  'must be a u.s. citizen',
];

export const CLEARANCE_TERMS = [
  'polygraph',
  'clearance',
  'security clearance',
  'secret clearance',
  'top secret',
  'ts/sci',
];

export const MASTERS_TERMS = [
  'master',
  'masters',
  "master's",
  'ms',
  'm.s.',
  'msc',
  'm.sc.',
  'graduate degree',
];

const RE_EXPERIENCE = /[(]?\s*(\d+)\s*[)]?\s*(?:-|to)?\s*\d*[+]*\s*year[s]?/gi;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Matches any entry in `terms` as a whole word on alphanumeric edges only.
 * Prevents "java" matching "JavaScript" or "state" matching "United States",
 * while still allowing ".NET" to match ".NET" and "ASP.NET".
 */
export function findWholeTerm(text: string, terms: string[]): string | null {
  if (!text || !terms || terms.length === 0) return null;
  for (const raw of terms) {
    const word = String(raw || '').trim();
    if (!word) continue;
    const left = /[a-zA-Z0-9_]/.test(word[0]) ? '(?<![a-zA-Z0-9_])' : '';
    const right = /[a-zA-Z0-9_]/.test(word[word.length - 1]) ? '(?![a-zA-Z0-9_])' : '';
    const regex = new RegExp(`${left}${escapeRegex(word)}${right}`, 'i');
    if (regex.test(text)) return word;
  }
  return null;
}

export function extractYearsOfExperience(text: string): number {
  if (!text) return 0;
  // Strip phrases like "up to 3 years" or "20 years in business" that are not minimum candidate requirements
  const sanitized = text
    .replace(/\b(?:up\s+to|maximum\s+of|max\s+of)\s*\d+\+?\s*year[s]?/gi, '')
    .replace(/\b\d+\+?\s*year[s]?\s+(?:of\s+)?(?:in\s+business|company\s+history|heritage|legacy|serving|operational)\b/gi, '');

  let maxYears = 0;
  RE_EXPERIENCE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = RE_EXPERIENCE.exec(sanitized)) !== null) {
    const yrs = parseInt(match[1], 10);
    if (!Number.isNaN(yrs) && yrs <= 12 && yrs > maxYears) {
      maxYears = yrs;
    }
  }
  return maxYears;
}

function normalizeRoleText(text: string): string {
  return text
    .toLowerCase()
    .replace(/fullstack/g, 'full stack')
    .replace(/front-?end/g, 'frontend')
    .replace(/back-?end/g, 'backend')
    .replace(/[-_/|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const EXECUTIVE_OR_FOUNDER_TERMS = [
  'co founder',
  'cofounder',
  'founding',
  'cto',
  'chief technology officer',
  'vp ',
  'vice president',
];

const FULL_STACK_ADJACENT_ROLES = [
  'full stack',
  'frontend developer',
  'frontend engineer',
  'backend developer',
  'backend engineer',
  'software developer',
  'software engineer',
  'web developer',
  'web engineer',
  'application developer',
  'mern developer',
  'mern stack',
  'mean stack',
  'react developer',
  'react engineer',
  'reactjs developer',
  'next js developer',
  'nextjs developer',
  'node js developer',
  'nodejs developer',
  'javascript developer',
  'typescript developer',
  'ui developer',
  'sde',
];

const FRONTEND_ADJACENT_ROLES = [
  'frontend',
  'full stack',
  'react developer',
  'react engineer',
  'next js developer',
  'nextjs developer',
  'vue developer',
  'angular developer',
  'ui developer',
  'ui engineer',
  'web developer',
  'javascript developer',
  'typescript developer',
];

const BACKEND_ADJACENT_ROLES = [
  'backend',
  'full stack',
  'node js',
  'nodejs',
  'api developer',
  'software developer',
  'software engineer',
];

/**
 * Checks whether a job posting's title matches at least one user-configured target role.
 * Treats "developer" and "engineer" interchangeably, normalizes "full-stack" / "fullstack",
 * and matches natural sub-roles (e.g., "Frontend Developer" for "Full stack developer"),
 * while rejecting unrelated founder/marketing/non-dev roles unless explicitly targeted.
 */
export function doesJobTitleMatchRoles(jobTitle: string, searchTerms: string[]): boolean {
  const cleanRoles = (searchTerms || []).map((r) => r.trim()).filter(Boolean);
  if (cleanRoles.length === 0) return true;

  const normTitle = normalizeRoleText(jobTitle);
  if (!normTitle) return false;

  const normRoles = cleanRoles.map(normalizeRoleText).filter(Boolean);

  // Guard against founder / CTO / VP listings unless the user explicitly included them in target roles
  const titleIsExecutive = EXECUTIVE_OR_FOUNDER_TERMS.some((term) => findWholeTerm(normTitle, [term.trim()]) !== null);
  if (titleIsExecutive) {
    const userTargetedExecutive = normRoles.some((r) =>
      EXECUTIVE_OR_FOUNDER_TERMS.some((term) => findWholeTerm(r, [term.trim()]) !== null)
    );
    if (!userTargetedExecutive) return false;
  }

  for (const normRole of normRoles) {
    // Build equivalent role variants (developer <-> engineer)
    const variants = new Set<string>([normRole]);
    if (/\bdeveloper\b/.test(normRole)) {
      variants.add(normRole.replace(/\bdeveloper\b/g, 'engineer'));
    }
    if (/\bengineer\b/.test(normRole)) {
      variants.add(normRole.replace(/\bengineer\b/g, 'developer'));
    }

    for (const v of variants) {
      if (findWholeTerm(normTitle, [v]) !== null) return true;
      // Allow modifiers like "Full Stack AI Engineer" when role is "Full Stack Engineer"
      const tokens = v.split(' ').filter((t) => t.length > 1);
      if (tokens.length >= 2 && tokens.every((tok) => findWholeTerm(normTitle, [tok]) !== null)) {
        return true;
      }
    }

    // Natural software-engineering role-family matches
    if (normRole.includes('full stack') || normRole === 'software developer' || normRole === 'software engineer') {
      if (findWholeTerm(normTitle, FULL_STACK_ADJACENT_ROLES) !== null) return true;
    } else if (normRole.includes('frontend')) {
      if (findWholeTerm(normTitle, FRONTEND_ADJACENT_ROLES) !== null) return true;
    } else if (normRole.includes('backend')) {
      if (findWholeTerm(normTitle, BACKEND_ADJACENT_ROLES) !== null) return true;
    }
  }
  return false;
}

export interface JobSkipEvaluation {
  skip: boolean;
  reason: string | null;
  experienceRequired: number;
}

export function evaluateJobCardSkip(
  jobId: string,
  company: string,
  footerStateText: string,
  profile: EasyApplyProfile,
  appliedIds: Set<string>,
  _skippedIds: Set<string>,
  jobTitle?: string
): string | null {
  if (appliedIds.has(jobId)) {
    return 'Already applied previously';
  }
  if (footerStateText.trim().toLowerCase() === 'applied') {
    return 'Already marked Applied on LinkedIn';
  }
  const normalizedCompany = company.trim().toLowerCase();
  const isBlacklisted = (profile.blacklistedCompanies || []).some(
    (c) => c.trim().toLowerCase() === normalizedCompany
  );
  if (isBlacklisted) {
    return `Blacklisted company: ${company}`;
  }
  if (
    jobTitle &&
    profile.matchJobTitleToRoles !== false &&
    (profile.searchTerms || []).length > 0 &&
    !doesJobTitleMatchRoles(jobTitle, profile.searchTerms)
  ) {
    return `Role "${jobTitle}" does not match target roles (${profile.searchTerms.join(', ')})`;
  }
  return null;
}

export function evaluateJobDetailsSkip(
  aboutCompanyText: string,
  jobDescriptionText: string,
  profile: EasyApplyProfile
): JobSkipEvaluation {
  // 1. Company About-box bad words (unless overridden by good words)
  if (aboutCompanyText && (profile.companyBadWords || []).length > 0) {
    const hasGoodWord = findWholeTerm(aboutCompanyText, profile.companyGoodWords || []);
    if (!hasGoodWord) {
      const badCompanyWord = findWholeTerm(aboutCompanyText, profile.companyBadWords);
      if (badCompanyWord) {
        return {
          skip: true,
          reason: `Company description contains blocked term "${badCompanyWord}"`,
          experienceRequired: 0,
        };
      }
    }
  }

  // 2. Job description unreadable check
  if (!jobDescriptionText || jobDescriptionText.trim().length < 20) {
    return {
      skip: true,
      reason: 'Could not read job description to run filters',
      experienceRequired: 0,
    };
  }

  // 3. Bad words in Job Description
  const badWord = findWholeTerm(jobDescriptionText, profile.jobBadWords || []);
  if (badWord) {
    return {
      skip: true,
      reason: `Job description contains blocked term "${badWord}"`,
      experienceRequired: 0,
    };
  }

  // 4. 3-tier visa sponsorship check (offers override refusals)
  if (
    profile.requireVisa === 'Yes' &&
    profile.skipNonSponsoring &&
    !findWholeTerm(jobDescriptionText, SPONSORSHIP_OFFERED_PHRASES)
  ) {
    const refusal = findWholeTerm(jobDescriptionText, SPONSORSHIP_UNAVAILABLE_PHRASES);
    if (refusal) {
      return {
        skip: true,
        reason: `No visa sponsorship ("${refusal}")`,
        experienceRequired: 0,
      };
    }
    if (profile.skipSilentSponsorship) {
      return {
        skip: true,
        reason: 'Job description is silent on visa sponsorship (strict mode)',
        experienceRequired: 0,
      };
    }
  }

  // 5. Security clearance check
  if (!profile.securityClearance && findWholeTerm(jobDescriptionText, CLEARANCE_TERMS)) {
    return {
      skip: true,
      reason: 'Requires security clearance or polygraph',
      experienceRequired: 0,
    };
  }

  // 6. Experience threshold check (-1 disables check)
  const experienceRequired = extractYearsOfExperience(jobDescriptionText);
  if (profile.yearsOfExperience > -1) {
    const mastersBonus =
      profile.didMasters && findWholeTerm(jobDescriptionText, MASTERS_TERMS) ? 2 : 0;
    if (experienceRequired > profile.yearsOfExperience + mastersBonus) {
      return {
        skip: true,
        reason: `Required experience (${experienceRequired} yrs) exceeds profile (${profile.yearsOfExperience + mastersBonus} yrs)`,
        experienceRequired,
      };
    }
  }

  return {
    skip: false,
    reason: null,
    experienceRequired,
  };
}
