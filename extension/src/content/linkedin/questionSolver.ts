import { findWholeTerm } from './filters';
import type { EasyApplyProfile, EasyApplyRule, QuestionDescriptor } from './types';

const VISA_TERMS = ['sponsor', 'sponsors', 'sponsorship', 'visa', 'visas', 'work permit', 'h-1b', 'h1b'];
const AUTHORIZATION_TERMS = [
  'employment eligibility',
  'legally authorized',
  'legally authorised',
  'authorized to work',
  'authorised to work',
  'work authorization',
  'work authorisation',
  'right to work',
];
const CITIZENSHIP_TERMS = ['citizen', 'citizens', 'citizenship'];

const DECLINE_TERMS = ['decline', 'prefer not', 'not wish', "don't wish", 'not want', 'rather not'];
const NEGATION_TERMS = ['no', 'not', 'never', "don't", "doesn't", "won't", "can't", 'cannot', 'disagree', 'decline'];

const ATTESTATION_TERMS = [
  'certify',
  'certifies',
  'certification',
  'attest',
  'attestation',
  'consent',
  'consents',
  'agree',
  'agreement',
  'terms',
  'conditions',
  'policy',
  'acknowledge',
  'acknowledgement',
  'acknowledgment',
  'authorize',
  'authorise',
  'authorization',
  'authorisation',
  'background check',
  'drug test',
  'drug screen',
  'drug screening',
  'accurate',
  'accuracy',
  'true and complete',
  'eligible',
  'eligibility',
  'citizen',
  'citizenship',
  'clearance',
  'i understand',
  'i confirm',
];

const TOTAL_EXPERIENCE_TERMS = [
  'years of experience',
  'years experience',
  'work experience',
  'working experience',
  'professional experience',
  'total experience',
  'overall experience',
  'industry experience',
  'years of work',
  'technical experience',
  'years of technical',
  'engineering experience',
];
const SKILL_QUALIFIER_TERMS = ['in', 'with', 'using', 'on'];

export function labelHas(label: string, ...words: string[]): boolean {
  return findWholeTerm(label, words) !== null;
}

export function workAuthorizationAnswer(label: string, profile: EasyApplyProfile): string | null {
  if (findWholeTerm(label, VISA_TERMS)) return profile.requireVisa || 'No';
  if (findWholeTerm(label, AUTHORIZATION_TERMS)) return profile.legallyAuthorized || 'Yes';
  if (findWholeTerm(label, CITIZENSHIP_TERMS)) return profile.citizenshipStatus || null;
  return null;
}

export function isAttestationCheckbox(text: string): string | null {
  return findWholeTerm(text, ATTESTATION_TERMS);
}

/**
 * Matches a configured/rule answer against `<select>` or radio option strings.
 * Enforces whole-word matching and Yes/No polarity so "I do" never selects
 * "I do not wish to answer", and never falls back to guessing option[0].
 */
export function matchAnswerToOption(answer: string | null | undefined, optionTexts: string[]): number | null {
  if (!answer || !optionTexts.length) return null;
  const trimmed = answer.trim();
  if (!trimmed) return null;

  // Exact trimmed case-insensitive match first
  const exactIdx = optionTexts.findIndex((opt) => opt.trim().toLowerCase() === trimmed.toLowerCase());
  if (exactIdx !== -1) return exactIdx;

  let wantNegative: boolean | null = null;
  let candidatePhrases: string[];

  if (findWholeTerm(trimmed, DECLINE_TERMS)) {
    candidatePhrases = ['Decline', 'not wish', "don't wish", 'Prefer not', 'not want'];
  } else if (findWholeTerm(trimmed, ['yes'])) {
    candidatePhrases = ['Yes', 'Agree', 'I do', 'I have'];
    wantNegative = false;
  } else if (findWholeTerm(trimmed, ['no'])) {
    candidatePhrases = ['No', 'Disagree', "I don't", 'I do not'];
    wantNegative = true;
  } else {
    const alnum = trimmed.replace(/[^a-zA-Z0-9]/g, '');
    candidatePhrases = [trimmed, ...(alnum && alnum !== trimmed ? [alnum] : [])];
  }

  for (const phrase of candidatePhrases) {
    for (let i = 0; i < optionTexts.length; i++) {
      const option = optionTexts[i];
      if (!option || option.trim().toLowerCase() === 'select an option') continue;
      const forward = findWholeTerm(option, [phrase]) !== null;
      const backward = findWholeTerm(phrase, [option]) !== null;
      if (!forward && !backward) continue;
      if (wantNegative !== null) {
        const optionIsNegative = findWholeTerm(option, NEGATION_TERMS) !== null;
        if (wantNegative !== optionIsNegative) continue;
      }
      return i;
    }
  }
  return null;
}

export function matchCustomRule(
  label: string,
  fieldType: QuestionDescriptor['fieldType'],
  rules: EasyApplyRule[]
): EasyApplyRule | null {
  if (!rules || rules.length === 0) return null;
  const sorted = [...rules].sort((a, b) => b.priority - a.priority || a.id - b.id);
  const cleanLabel = label.trim().toLowerCase();

  for (const rule of sorted) {
    if (rule.fieldType !== 'any' && rule.fieldType !== fieldType) continue;
    const pattern = (rule.keywordPattern || '').trim();
    if (!pattern) continue;

    if (rule.matchType === 'exact') {
      if (cleanLabel === pattern.toLowerCase()) return rule;
    } else if (rule.matchType === 'contains') {
      if (cleanLabel.includes(pattern.toLowerCase())) return rule;
    } else {
      if (findWholeTerm(label, [pattern]) !== null) return rule;
    }
  }
  return null;
}

export function cleanQuestionLabelText(raw: string | null | undefined): string {
  if (!raw) return '';
  let text = raw
    .replace(/\u00A0/g, ' ')
    .replace(/\*/g, ' ')
    .replace(/\brequired\b/gi, ' ')
    .replace(/\b\d+\s*\/\s*\d+(?:\s+of\s+\d+\s+characters)?\b/gi, ' ')
    .replace(/\b\d+\s+of\s+\d+\s+characters\b/gi, ' ')
    .replace(/\binvalid input\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Deduplicate exact repeated halves (e.g. aria-hidden span + visually-hidden span)
  if (text.length >= 10 && text.length % 2 === 1 && text[Math.floor(text.length / 2)] === ' ') {
    const mid = Math.floor(text.length / 2);
    const first = text.slice(0, mid).trim();
    const second = text.slice(mid + 1).trim();
    if (first && first.toLowerCase() === second.toLowerCase()) {
      text = first;
    }
  } else if (text.length >= 10 && text.length % 2 === 0) {
    const half = text.slice(0, text.length / 2).trim();
    const second = text.slice(text.length / 2).trim();
    if (half && half.toLowerCase() === second.toLowerCase()) {
      text = half;
    }
  }

  return text;
}

export function isNonLabelUiNoise(raw: string | null | undefined): boolean {
  const txt = (raw || '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!txt) return true;
  if (txt === '*' || txt === 'required' || txt === 'optional') return true;
  if (txt === 'invalid input' || txt === 'select an option') return true;
  if (/^\d+\s*\/\s*\d+(?:\s+of\s+\d+\s+characters)?$/.test(txt)) return true;
  if (/^\d+\s+of\s+\d+\s+characters$/.test(txt)) return true;
  if (/^[\d.,]+$/.test(txt)) return true;
  return false;
}

export function suggestKeywordForLabel(label: string): string {
  // Skill-experience prompts like "How many years of work experience do you have with Python (Programming Language)?"
  const skillExpMatch = label.match(
    /(?:years\s+of\s+(?:\w+\s+)?experience.*?\b(?:with|in|using|on)\b)\s+(.+?)(?:\?|$)/i
  );
  if (skillExpMatch?.[1]) {
    const skill = skillExpMatch[1]
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/[*?:.,!]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (skill.length >= 2 && skill.length <= 50) return skill;
  }

  const lower = label.toLowerCase();
  if (lower.includes('notice period')) return 'Notice period';
  if (lower.includes('current ctc')) return 'Current ctc';
  if (lower.includes('expected ctc')) return 'Expected ctc';

  const cleaned = label
    .replace(/\[.*?\]/g, '')
    .replace(/[?*():.,!]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 60 ? cleaned.slice(0, 60).trim() : cleaned;
}

export interface SolvedQuestionResult {
  matched: boolean;
  answer: string | null;
  optionIndex?: number;
  needsTypeaheadActions?: boolean;
  source: 'rule' | 'profile' | 'existing' | 'blocked';
  matchedRuleId?: number;
  blockReason?: string;
}

function getSalaryValue(label: string, profile: EasyApplyProfile): string {
  const isCurrent = labelHas(label, 'current', 'present');
  const base = isCurrent ? profile.currentSalary : profile.desiredSalary;
  if (!base || base <= 0) return '';
  if (labelHas(label, 'month', 'months', 'monthly')) {
    return String(Math.round(base / 12));
  }
  if (labelHas(label, 'lakh', 'lakhs')) {
    return String(Number((base / 100000).toFixed(2)));
  }
  return String(base);
}

function getNoticePeriodValue(label: string, profile: EasyApplyProfile): string {
  const days = profile.noticePeriodDays ?? 0;
  if (labelHas(label, 'month', 'months', 'monthly')) {
    return String(Math.floor(days / 30));
  }
  if (labelHas(label, 'week', 'weeks', 'weekly')) {
    return String(Math.floor(days / 7));
  }
  return String(days);
}

/**
 * Resolves a single Easy Apply form question strictly deterministically:
 * 1. User's Custom Q&A Rules (`EasyApplyRule[]`)
 * 2. Work Authorization / Visa / Citizenship
 * 3. Deterministic Profile Fields (Contact, Location, Experience, Salary, Notice, EEO)
 */
export function solveQuestionDeterministically(
  q: QuestionDescriptor,
  profile: EasyApplyProfile,
  rules: EasyApplyRule[],
  workLocation: string
): SolvedQuestionResult {
  const rawLabel = q.label || 'Unknown';
  const label = rawLabel.toLowerCase();
  const fullName = [profile.firstName, profile.middleName, profile.lastName]
    .map((s) => (s || '').trim())
    .filter(Boolean)
    .join(' ');

  // 1. Check Custom Rules first (highest priority, user-authored)
  const matchedRule = matchCustomRule(rawLabel, q.fieldType, rules);
  if (matchedRule) {
    if (q.fieldType === 'select' || q.fieldType === 'radio') {
      const idx = matchAnswerToOption(matchedRule.answer, q.options || []);
      if (idx !== null) {
        return {
          matched: true,
          answer: (q.options || [])[idx],
          optionIndex: idx,
          source: 'rule',
          matchedRuleId: matchedRule.id,
        };
      }
    } else {
      return {
        matched: true,
        answer: matchedRule.answer,
        source: 'rule',
        matchedRuleId: matchedRule.id,
      };
    }
  }

  // 2. Checkbox safety: never auto-tick legal/attestation or unruled checkboxes
  if (q.fieldType === 'checkbox') {
    if (q.isChecked) {
      return { matched: true, answer: 'true', source: 'existing' };
    }
    const attestationTerm = isAttestationCheckbox(rawLabel);
    return {
      matched: false,
      answer: null,
      source: 'blocked',
      blockReason: attestationTerm
        ? `Checkbox requires explicit consent ("${attestationTerm}")`
        : 'Unclassified checkbox requires manual confirmation or a custom rule',
    };
  }

  // 3. Preserve non-empty prefilled answers when appropriate
  const hasExisting =
    q.fieldType === 'select'
      ? Boolean(q.currentValue && q.currentValue.trim().toLowerCase() !== 'select an option')
      : Boolean(q.currentValue && q.currentValue.trim() !== '');

  // If LinkedIn already prefilled phone/email/resume country code, keep it if profile has nothing better
  if (q.fieldType === 'select') {
    if (hasExisting && (label.includes('phone country code') || labelHas(label, 'email', 'phone'))) {
      return { matched: true, answer: q.currentValue || null, source: 'existing' };
    }

    let answer: string | null = workAuthorizationAnswer(label, profile);
    if (answer === null) {
      if (labelHas(label, 'email')) answer = profile.email || null;
      else if (labelHas(label, 'gender', 'sex', 'sexual orientation')) answer = profile.gender || null;
      else if (labelHas(label, 'ethnicity', 'race')) answer = profile.ethnicity || null;
      else if (labelHas(label, 'veteran', 'protected')) answer = profile.veteranStatus || null;
      else if (labelHas(label, 'disability', 'handicapped')) answer = profile.disabilityStatus || null;
      else if (labelHas(label, 'proficiency')) answer = 'Professional';
      else if (labelHas(label, 'location', 'city', 'state', 'country')) {
        if (labelHas(label, 'country')) answer = profile.country || null;
        else if (labelHas(label, 'state')) answer = profile.state || null;
        else if (labelHas(label, 'city')) answer = profile.currentCity || workLocation || null;
        else answer = workLocation || profile.currentCity || null;
      } else if (label.includes('phone country code') && profile.country) {
        answer = profile.country;
      }
    }

    const idx = matchAnswerToOption(answer, q.options || []);
    if (idx !== null) {
      return { matched: true, answer: (q.options || [])[idx], optionIndex: idx, source: 'profile' };
    }
    if (hasExisting) {
      return { matched: true, answer: q.currentValue || null, source: 'existing' };
    }
    return {
      matched: false,
      answer: null,
      source: 'blocked',
      blockReason: `No matching dropdown option for "${rawLabel}"`,
    };
  }

  if (q.fieldType === 'radio') {
    let answer: string | null = workAuthorizationAnswer(label, profile);
    if (answer === null) {
      if (labelHas(label, 'veteran', 'protected')) answer = profile.veteranStatus || null;
      else if (labelHas(label, 'disability', 'handicapped')) answer = profile.disabilityStatus || null;
      else if (labelHas(label, 'gender', 'sex')) answer = profile.gender || null;
      else if (labelHas(label, 'clearance')) answer = profile.securityClearance ? 'Yes' : 'No';
    }

    const idx = matchAnswerToOption(answer, q.options || []);
    if (idx !== null) {
      return { matched: true, answer: (q.options || [])[idx], optionIndex: idx, source: 'profile' };
    }
    if (hasExisting) {
      return { matched: true, answer: q.currentValue || null, source: 'existing' };
    }
    return {
      matched: false,
      answer: null,
      source: 'blocked',
      blockReason: `No matching radio option for "${rawLabel}"`,
    };
  }

  if (q.fieldType === 'textarea') {
    let answer = '';
    if (labelHas(label, 'summary')) answer = profile.summary || '';
    else if (labelHas(label, 'cover')) answer = profile.coverLetter || '';
    if (answer.trim()) {
      return { matched: true, answer: answer.trim(), source: 'profile' };
    }
    if (hasExisting) {
      return { matched: true, answer: q.currentValue || null, source: 'existing' };
    }
    return {
      matched: false,
      answer: null,
      source: 'blocked',
      blockReason: q.required ? `Required text area "${rawLabel}" has no rule` : undefined,
    };
  }

  // Text / numeric / tel / email inputs
  let answer = '';
  let needsTypeaheadActions = false;

  const authAns = workAuthorizationAnswer(label, profile);
  if (authAns !== null) {
    answer = authAns;
  } else if (labelHas(label, 'experience', 'years')) {
    // Only fill total experience when NOT asking about a single specific skill
    if (
      profile.yearsOfExperience >= 0 &&
      findWholeTerm(label, TOTAL_EXPERIENCE_TERMS) &&
      !findWholeTerm(label, SKILL_QUALIFIER_TERMS)
    ) {
      answer = String(profile.yearsOfExperience);
    }
  } else if (labelHas(label, 'phone', 'mobile')) {
    answer = profile.phone || '';
  } else if (labelHas(label, 'street')) {
    answer = profile.street || '';
  } else if (labelHas(label, 'email')) {
    answer = profile.email || '';
  } else if (labelHas(label, 'city', 'location', 'address')) {
    answer = profile.currentCity || workLocation || '';
    needsTypeaheadActions = Boolean(answer);
  } else if (labelHas(label, 'signature')) {
    answer = fullName;
  } else if (
    label.trim() === 'company' ||
    labelHas(label, 'current company', 'recent company', 'previous company', 'company name', 'employer') ||
    ((q.section || '').toLowerCase().includes('experience') && labelHas(label, 'company'))
  ) {
    answer = profile.recentEmployer || '';
  } else if (labelHas(label, 'name', 'surname')) {
    if (labelHas(label, 'full')) answer = fullName;
    else if (labelHas(label, 'first') && !labelHas(label, 'last')) answer = profile.firstName || '';
    else if (labelHas(label, 'middle') && !labelHas(label, 'last')) answer = profile.middleName || '';
    else if (labelHas(label, 'last', 'surname') && !labelHas(label, 'first')) answer = profile.lastName || '';
    else if (labelHas(label, 'employer')) answer = profile.recentEmployer || '';
    else answer = fullName;
  } else if (labelHas(label, 'notice')) {
    answer = getNoticePeriodValue(label, profile);
  } else if (labelHas(label, 'salary', 'compensation', 'ctc', 'pay')) {
    answer = getSalaryValue(label, profile);
  } else if (labelHas(label, 'linkedin')) {
    answer = profile.linkedinUrl || '';
  } else if (labelHas(label, 'website', 'blog', 'portfolio', 'link', 'links')) {
    answer = profile.portfolioUrl || '';
  } else if (labelHas(label, 'scale of 1-10')) {
    answer = String(profile.confidenceLevel || 8);
  } else if (labelHas(label, 'headline')) {
    answer = profile.headline || '';
  } else if (labelHas(label, 'state', 'province')) {
    answer = profile.state || '';
  } else if (labelHas(label, 'zip', 'zipcode', 'postal', 'postcode', 'code')) {
    answer = profile.zipcode || '';
  } else if (labelHas(label, 'country')) {
    answer = profile.country || '';
  }

  if (answer.trim()) {
    return { matched: true, answer: answer.trim(), needsTypeaheadActions, source: 'profile' };
  }
  if (hasExisting) {
    return { matched: true, answer: q.currentValue || null, source: 'existing' };
  }
  return {
    matched: false,
    answer: null,
    source: 'blocked',
    blockReason: `No configured value or custom rule for "${rawLabel}"`,
  };
}

export function areQuestionsStalled(previousBlockedKeys: Set<string> | null, currentBlockedKeys: Set<string>): boolean {
  if (!previousBlockedKeys || currentBlockedKeys.size === 0) return false;
  if (previousBlockedKeys.size !== currentBlockedKeys.size) return false;
  for (const key of currentBlockedKeys) {
    if (!previousBlockedKeys.has(key)) return false;
  }
  return true;
}
