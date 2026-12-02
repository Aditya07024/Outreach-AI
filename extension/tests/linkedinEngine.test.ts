import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  doesJobTitleMatchRoles,
  evaluateJobCardSkip,
  evaluateJobDetailsSkip,
  extractYearsOfExperience,
  findWholeTerm,
} from '../src/content/linkedin/filters';
import {
  areQuestionsStalled,
  cleanQuestionLabelText,
  matchAnswerToOption,
  solveQuestionDeterministically,
  suggestKeywordForLabel,
  workAuthorizationAnswer,
} from '../src/content/linkedin/questionSolver';
import { LINKEDIN_SELECTORS, extractJobIdFromString } from '../src/content/linkedin/selectors';
import { matchResumeCardIndex, normalizeResumeDate } from '../src/content/linkedin/resumeHandler';
import type { EasyApplyProfile, EasyApplyRule } from '../src/content/linkedin/types';

function makeProfile(overrides: Partial<EasyApplyProfile> = {}): EasyApplyProfile {
  return {
    firstName: 'Aditya',
    middleName: '',
    lastName: 'Kumar',
    email: 'aditya@example.com',
    phone: '9876543210',
    currentCity: 'Bengaluru',
    street: '100 MG Road',
    state: 'Karnataka',
    zipcode: '560001',
    country: 'India',
    yearsOfExperience: 3,
    didMasters: false,
    recentEmployer: 'Acme Tech',
    linkedinUrl: 'https://www.linkedin.com/in/aditya',
    portfolioUrl: 'https://aditya.dev',
    headline: 'Full Stack Engineer',
    summary: 'Experienced Full Stack Engineer.',
    coverLetter: 'Excited to apply.',
    requireVisa: 'No',
    legallyAuthorized: 'Yes',
    citizenshipStatus: 'Other',
    securityClearance: false,
    desiredSalary: 1800000,
    currentSalary: 1200000,
    noticePeriodDays: 30,
    confidenceLevel: 8,
    gender: 'Decline',
    ethnicity: 'Decline',
    disabilityStatus: 'Decline',
    veteranStatus: 'Decline',
    defaultResumeId: 1,
    linkedInResumeName: 'Test_User_Resume.pdf',
    linkedInResumeDate: '',
    alwaysUploadResume: false,
    searchTerms: ['Full Stack Developer'],
    matchJobTitleToRoles: true,
    searchLocation: 'India',
    datePosted: 'Past week',
    sortBy: 'Most recent',
    experienceLevels: [],
    jobTypes: [],
    onSiteModes: ['Remote'],
    easyApplyOnly: true,
    under10Applicants: false,
    followCompanies: false,
    blacklistedCompanies: ['BadCorp'],
    companyBadWords: ['Staffing'],
    companyGoodWords: ['Robert Half'],
    jobBadWords: ['java', '.NET', 'PHP'],
    skipNonSponsoring: true,
    skipSilentSponsorship: false,
    dailyLimit: 25,
    switchAfterCount: 25,
    minDelaySec: 8,
    maxDelaySec: 22,
    stopBeforeSubmit: true,
    closeExternalTabs: true,
    ...overrides,
  };
}

test('findWholeTerm respects word boundaries and symbol prefixes', () => {
  assert.equal(findWholeTerm('Looking for JavaScript and TypeScript', ['java']), null);
  assert.equal(findWholeTerm('Must know Java and Spring Boot', ['java']), 'java');
  assert.equal(findWholeTerm('Authorized to work in the United States?', ['state']), null);
  assert.equal(findWholeTerm('Experience with ASP.NET Core', ['.NET']), '.NET');
  assert.equal(findWholeTerm('Strong .NETWORK routing skills', ['.NET']), null);
});

test('extractYearsOfExperience and experience gate work with Masters leeway', () => {
  assert.equal(extractYearsOfExperience('Requires 3-5 years of backend work'), 3);
  assert.equal(extractYearsOfExperience('Minimum 5+ years required'), 5);

  const jd5 = 'We need someone with a Masters degree and 5 years of production engineering.';
  const withoutMasters = evaluateJobDetailsSkip('', jd5, makeProfile({ yearsOfExperience: 3, didMasters: false }));
  assert.equal(withoutMasters.skip, true);

  const withMasters = evaluateJobDetailsSkip('', jd5, makeProfile({ yearsOfExperience: 3, didMasters: true }));
  assert.equal(withMasters.skip, false);
});

test('3-tier visa sponsorship filter lets explicit offers override refusals', () => {
  const profile = makeProfile({ requireVisa: 'Yes', skipNonSponsoring: true, skipSilentSponsorship: false });

  const offerWins = evaluateJobDetailsSkip(
    '',
    'We do not offer immigration sponsorship for entry roles, however we will sponsor H-1B transfers for senior engineers.',
    profile
  );
  assert.equal(offerWins.skip, false);

  const refusalSkips = evaluateJobDetailsSkip(
    '',
    'Candidates must be authorized to work. We will not sponsor visas now or in the future.',
    profile
  );
  assert.equal(refusalSkips.skip, true);

  const silentAllowed = evaluateJobDetailsSkip('', 'Build React dashboards and Node APIs.', profile);
  assert.equal(silentAllowed.skip, false);

  const silentStrict = evaluateJobDetailsSkip(
    '',
    'Build React dashboards and Node APIs.',
    makeProfile({ requireVisa: 'Yes', skipNonSponsoring: true, skipSilentSponsorship: true })
  );
  assert.equal(silentStrict.skip, true);
});

test('evaluateJobCardSkip catches blacklists and already-applied jobs', () => {
  const profile = makeProfile();
  assert.ok(
    evaluateJobCardSkip('123', 'BadCorp', '', profile, new Set(), new Set())?.includes('Blacklisted')
  );
  assert.ok(
    evaluateJobCardSkip('123', 'GoodCorp', 'Applied', profile, new Set(), new Set())?.includes('Applied')
  );
  assert.equal(evaluateJobCardSkip('999', 'GoodCorp', '', profile, new Set(['999']), new Set()) !== null, true);
  assert.equal(evaluateJobCardSkip('777', 'GoodCorp', '', profile, new Set(), new Set(['777'])), null);
  assert.equal(extractYearsOfExperience('Up to 3 years of experience; 10 years in business'), 0);
});

test('matchAnswerToOption enforces Yes/No polarity and never picks negated options for Yes', () => {
  const options = ['Select an option', 'I do not wish to answer', 'Yes, I am authorized'];
  assert.equal(matchAnswerToOption('Yes', options), 2);
  assert.equal(matchAnswerToOption('No', ['Yes', 'No']), 1);
  assert.equal(matchAnswerToOption('Decline', ['Male', 'Female', 'Prefer not to say']), 2);
  assert.equal(matchAnswerToOption('UnmatchedValue', ['Option A', 'Option B']), null);
});

test('workAuthorizationAnswer separates sponsorship, authorization, and citizenship', () => {
  const visaHolder = makeProfile({ requireVisa: 'Yes', legallyAuthorized: 'Yes', citizenshipStatus: 'Non-citizen allowed to work' });
  assert.equal(workAuthorizationAnswer('Will you now or in the future require sponsorship?', visaHolder), 'Yes');
  assert.equal(workAuthorizationAnswer('Are you legally authorized to work in the United States?', visaHolder), 'Yes');
  assert.equal(workAuthorizationAnswer('What is your citizenship status?', visaHolder), 'Non-citizen allowed to work');
});

test('solveQuestionDeterministically solves multi-question forms, uses custom rules, and blocks attestations', () => {
  const profile = makeProfile();
  const rules: EasyApplyRule[] = [
    {
      id: 42,
      keywordPattern: 'react',
      matchType: 'whole_word',
      fieldType: 'text',
      answer: '4',
      priority: 10,
      hitCount: 0,
    },
    {
      id: 43,
      keywordPattern: 'relocate',
      matchType: 'contains',
      fieldType: 'radio',
      answer: 'Yes',
      priority: 5,
      hitCount: 0,
    },
  ];

  // Skill-specific experience solved by custom rule (not blindly total years)
  const skillQ = solveQuestionDeterministically(
    { label: 'How many years of experience do you have with React?', fieldType: 'text', currentValue: '' },
    profile,
    rules,
    'Bengaluru'
  );
  assert.equal(skillQ.matched, true);
  assert.equal(skillQ.answer, '4');
  assert.equal(skillQ.matchedRuleId, 42);

  // Unknown skill without rule is blocked (never guessed as total experience)
  const unknownSkillQ = solveQuestionDeterministically(
    { label: 'How many years of experience with Kubernetes?', fieldType: 'text', currentValue: '' },
    profile,
    rules,
    'Bengaluru'
  );
  assert.equal(unknownSkillQ.matched, false);

  // Total experience without skill qualifier fills yearsOfExperience
  const totalExpQ = solveQuestionDeterministically(
    { label: 'How many years of total work experience do you have?', fieldType: 'text', currentValue: '' },
    profile,
    rules,
    'Bengaluru'
  );
  assert.equal(totalExpQ.matched, true);
  assert.equal(totalExpQ.answer, '3');

  // Radio custom rule
  const relocateQ = solveQuestionDeterministically(
    { label: 'Are you willing to relocate?', fieldType: 'radio', options: ['No', 'Yes'], currentValue: '' },
    profile,
    rules,
    'Bengaluru'
  );
  assert.equal(relocateQ.matched, true);
  assert.equal(relocateQ.optionIndex, 1);

  // Legal attestation checkbox is NEVER auto-ticked
  const attestationQ = solveQuestionDeterministically(
    { label: 'I certify that all statements are true and complete', fieldType: 'checkbox', isChecked: false },
    profile,
    rules,
    'Bengaluru'
  );
  assert.equal(attestationQ.matched, false);

  // Work experience "Company" field fills recentEmployer cleanly
  const companyQ = solveQuestionDeterministically(
    { label: 'Company', section: 'Work experience', fieldType: 'text', currentValue: '' },
    profile,
    rules,
    'Bengaluru'
  );
  assert.equal(companyQ.matched, true);
  assert.equal(companyQ.answer, 'Acme Tech');

  // Stall detector
  assert.equal(areQuestionsStalled(new Set(['text::Kubernetes']), new Set(['text::Kubernetes'])), true);
  assert.equal(areQuestionsStalled(new Set(['text::Kubernetes']), new Set(['text::Docker'])), false);
});

test('LinkedIn 06_easy_apply_modal.html fixture contains expected multi-question & resume selectors', () => {
  const fixturePath = path.resolve(process.cwd(), 'tests/fixtures/06_easy_apply_modal.html');
  const html = fs.readFileSync(fixturePath, 'utf-8');

  assert.ok(html.includes('jobs-easy-apply-modal'));
  assert.ok(html.includes('data-test-form-element'));
  assert.ok(html.includes('jobs-document-upload-redesign-card__container'));
  assert.ok(html.includes('jobs-document-upload-redesign-card__file-name'));
  assert.ok(html.includes('jobs-document-upload__show-more-less-button'));
  assert.ok(html.includes('name="file"') && html.includes('type="file"'));
  assert.ok(html.includes('follow-company-checkbox'));
  assert.ok(html.includes('Submit application'));
  assert.ok(LINKEDIN_SELECTORS.resumeCard.includes('jobs-document-upload-redesign-card__container'));
});

test('extractJobIdFromString parses classic view URLs, SDUI currentJobId URLs, and URNs', () => {
  assert.equal(
    extractJobIdFromString('https://www.linkedin.com/jobs/search-results/?currentJobId=4496709751&keywords=Full%20stack'),
    '4496709751'
  );
  assert.equal(
    extractJobIdFromString('https://www.linkedin.com/jobs/view/4496709751/?trackingId=abc'),
    '4496709751'
  );
  assert.equal(extractJobIdFromString('urn:li:fsd_jobPosting:4496709751'), '4496709751');
  assert.equal(extractJobIdFromString('4496709751'), '4496709751');
});

test('matchResumeCardIndex matches exact resume filename and upload date among duplicate names', () => {
  const cards = [
    { fileName: 'Aditya_Kumar_Resume.pdf', dateText: '9/7/2026', rawText: 'PDF Aditya_Kumar_Resume.pdf 9/7/2026' },
    { fileName: 'Aditya_Kumar_Resume.pdf', dateText: '6/20/2026', rawText: 'PDF Aditya_Kumar_Resume.pdf 6/20/2026' },
    { fileName: 'Aditya_Kumar_Resume.pdf', dateText: '1/28/2026', rawText: 'PDF Aditya_Kumar_Resume.pdf 1/28/2026' },
    { fileName: 'Aditya_Kumar_Resume.pdf', dateText: '11/20/2025', rawText: 'PDF Aditya_Kumar_Resume.pdf 11/20/2025' },
    { fileName: 'Aditya_resume 2.pdf', dateText: '6/23/2025', rawText: 'PDF Aditya_resume 2.pdf 6/23/2025' },
  ];

  assert.equal(normalizeResumeDate('06/20/2026'), '6/20/2026');
  assert.equal(matchResumeCardIndex(cards, 'Aditya_Kumar_Resume.pdf', '6/20/2026'), 1);
  assert.equal(matchResumeCardIndex(cards, 'Aditya_Kumar_Resume.pdf', '01/28/2026'), 2);
  assert.equal(matchResumeCardIndex(cards, 'Aditya_resume 2.pdf', '6/23/2025'), 4);
  assert.equal(matchResumeCardIndex(cards, 'Aditya_Kumar_Resume.pdf', '12/31/2099'), null);
});

test('doesJobTitleMatchRoles matches full-stack and adjacent engineering roles while skipping founder/marketing titles', () => {
  const roles = ['Full stack developer'];
  assert.equal(doesJobTitleMatchRoles('Full Stack Developer', roles), true);
  assert.equal(doesJobTitleMatchRoles('Full-Stack AI Engineer', roles), true);
  assert.equal(doesJobTitleMatchRoles('Senior Fullstack Engineer', roles), true);
  assert.equal(doesJobTitleMatchRoles('Frontend Developer', roles), true);
  assert.equal(doesJobTitleMatchRoles('Backend Developer', roles), true);
  assert.equal(doesJobTitleMatchRoles('Software Engineer', roles), true);
  assert.equal(doesJobTitleMatchRoles('React Developer', roles), true);
  assert.equal(doesJobTitleMatchRoles('Tech-founding AI', roles), false);
  assert.equal(doesJobTitleMatchRoles('Technical Co-founder (CTO)', roles), false);
  assert.equal(doesJobTitleMatchRoles('Digital Marketing Manager', roles), false);
  assert.equal(doesJobTitleMatchRoles('Customer Success Manager', roles), false);
});

test('cleanQuestionLabelText & suggestKeywordForLabel handle Additional Questions counters, skills, and CTC/notice', () => {
  assert.equal(
    cleanQuestionLabelText('How many years of work experience do you have with Django?* Required 0/20'),
    'How many years of work experience do you have with Django?'
  );
  assert.equal(
    cleanQuestionLabelText('What is your notice period? What is your notice period?'),
    'What is your notice period?'
  );

  assert.equal(
    suggestKeywordForLabel('How many years of work experience do you have with Python (Programming Language)?'),
    'Python'
  );
  assert.equal(
    suggestKeywordForLabel('How many years of work experience do you have with Django?'),
    'Django'
  );
  assert.equal(
    suggestKeywordForLabel('How many years of work experience do you have with Amazon Web Services (AWS)?'),
    'Amazon Web Services'
  );
  assert.equal(suggestKeywordForLabel('What is your notice period?'), 'Notice period');
  assert.equal(suggestKeywordForLabel('What is your current ctc ?'), 'Current ctc');
  assert.equal(suggestKeywordForLabel('What is your expected ctc?'), 'Expected ctc');

  const profile = makeProfile({ noticePeriodDays: 15, currentSalary: 800000, desiredSalary: 1400000 });
  assert.equal(
    solveQuestionDeterministically(
      { label: 'What is your notice period?', fieldType: 'text', required: true },
      profile,
      [],
      'Remote'
    ).answer,
    '15'
  );
  assert.equal(
    solveQuestionDeterministically(
      { label: 'What is your current ctc ?', fieldType: 'text', required: true },
      profile,
      [],
      'Remote'
    ).answer,
    '800000'
  );
  assert.equal(
    solveQuestionDeterministically(
      { label: 'What is your expected ctc?', fieldType: 'text', required: true },
      profile,
      [],
      'Remote'
    ).answer,
    '1400000'
  );
  // Specific skill experience remains blocked unless user sets a rule
  assert.equal(
    solveQuestionDeterministically(
      { label: 'How many years of work experience do you have with Django?', fieldType: 'text', required: true },
      profile,
      [],
      'Remote'
    ).matched,
    false
  );
});
