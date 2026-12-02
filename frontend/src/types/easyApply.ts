export type RuleMatchType = 'whole_word' | 'contains' | 'exact';
export type RuleFieldType = 'any' | 'text' | 'select' | 'radio' | 'textarea' | 'checkbox';

export interface EasyApplyProfile {
  id?: number;
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  currentCity: string;
  street: string;
  state: string;
  zipcode: string;
  country: string;

  yearsOfExperience: number;
  didMasters: boolean;
  recentEmployer: string;
  linkedinUrl: string;
  portfolioUrl: string;
  headline: string;
  summary: string;
  coverLetter: string;

  requireVisa: 'Yes' | 'No';
  legallyAuthorized: 'Yes' | 'No';
  citizenshipStatus: string;
  securityClearance: boolean;
  desiredSalary: number;
  currentSalary: number;
  noticePeriodDays: number;
  confidenceLevel: number;

  gender: string;
  ethnicity: string;
  disabilityStatus: string;
  veteranStatus: string;

  defaultResumeId: number | null;
  linkedInResumeName: string;
  linkedInResumeDate: string;
  alwaysUploadResume: boolean;

  searchTerms: string[];
  matchJobTitleToRoles: boolean;
  searchLocation: string;
  datePosted: string;
  sortBy: string;
  experienceLevels: string[];
  jobTypes: string[];
  onSiteModes: string[];
  easyApplyOnly: boolean;
  under10Applicants: boolean;
  followCompanies: boolean;
  blacklistedCompanies: string[];
  companyBadWords: string[];
  companyGoodWords: string[];
  jobBadWords: string[];
  skipNonSponsoring: boolean;
  skipSilentSponsorship: boolean;

  dailyLimit: number;
  switchAfterCount: number;
  minDelaySec: number;
  maxDelaySec: number;
  stopBeforeSubmit: boolean;
  closeExternalTabs: boolean;
}

export interface EasyApplyRule {
  id: number;
  keywordPattern: string;
  matchType: RuleMatchType;
  fieldType: RuleFieldType;
  answer: string;
  priority: number;
  hitCount: number;
  createdAt?: string;
}

export interface EasyApplyConfigResponse {
  profile: EasyApplyProfile;
  rules: EasyApplyRule[];
  resumes: Array<{
    id: number;
    name: string;
    description?: string | null;
    uploadedAt: string;
  }>;
  quota: {
    appliedTodayCount: number;
    dailyLimit: number;
    remainingToday: number;
  };
}

export interface JobApplicationLogItem {
  id: number;
  linkedInJobId: string;
  title: string;
  company: string;
  workLocation: string;
  workStyle: string;
  jobUrl: string;
  externalApplyUrl?: string | null;
  experienceRequired?: number | null;
  hrName?: string | null;
  hrLinkedinUrl?: string | null;
  status: 'APPLIED' | 'DRY_RUN' | 'SKIPPED' | 'FAILED' | 'EXTERNAL';
  reason?: string | null;
  questionsAnsweredJson?: string | null;
  resumeUsed?: string | null;
  resumeId?: number | null;
  appliedAt: string;
}

export interface JobApplicationsResponse {
  items: JobApplicationLogItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    appliedToday: number;
    dailyLimit: number;
    totalApplied: number;
    totalDryRun: number;
    totalSkipped: number;
    totalFailed: number;
    totalExternal: number;
  };
}
