export type RuleMatchType = 'whole_word' | 'contains' | 'exact';
export type RuleFieldType = 'any' | 'text' | 'select' | 'radio' | 'textarea' | 'checkbox';

export interface EasyApplyRule {
  id: number;
  keywordPattern: string;
  matchType: RuleMatchType;
  fieldType: RuleFieldType;
  answer: string;
  priority: number;
  hitCount: number;
}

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
  matchJobTitleToRoles?: boolean;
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

export interface ResumeSummary {
  id: number;
  name: string;
  description?: string | null;
  uploadedAt: string;
}

export interface EasyApplyConfigBundle {
  profile: EasyApplyProfile;
  rules: EasyApplyRule[];
  resumes: ResumeSummary[];
  quota: {
    appliedTodayCount: number;
    dailyLimit: number;
    remainingToday: number;
  };
}

export type QuestionFieldKind = 'select' | 'radio' | 'text' | 'textarea' | 'checkbox';

export interface QuestionDescriptor {
  label: string;
  section?: string;
  placeholder?: string;
  fieldType: QuestionFieldKind;
  options?: string[];
  currentValue?: string;
  isChecked?: boolean;
  required?: boolean;
  errorText?: string;
}

export interface UnansweredQuestionInfo {
  key: string;
  label: string;
  section?: string;
  placeholder?: string;
  fieldType: QuestionFieldKind;
  options?: string[];
  errorText?: string;
  required?: boolean;
  suggestedKeyword: string;
}

export interface AnsweredQuestionRecord {
  label: string;
  fieldType: QuestionFieldKind;
  answer: string;
  source: 'rule' | 'profile' | 'existing';
}

export type RunnerLifecycle =
  | 'IDLE'
  | 'RUNNING'
  | 'PAUSED'
  | 'NEEDS_INPUT'
  | 'COMPLETED'
  | 'STOPPED'
  | 'ERROR';

export interface PostSubmitPromptInfo {
  company: string;
  hasNoThanks: boolean;
  hasGetStarted: boolean;
}

export interface ManualSubmitPromptInfo {
  title: string;
  company: string;
  resumeUsed?: string;
  workLocation?: string;
  workStyle?: string;
  jobUrl?: string;
  jobDescription?: string;
}

export interface EasyApplyRunEvent {
  title: string;
  company: string;
  outcome: 'APPLIED' | 'DRY_RUN' | 'SKIPPED' | 'FAILED';
  reason?: string;
}

export interface EasyApplyRunStatus {
  state: RunnerLifecycle;
  submitMode?: 'auto' | 'manual';
  currentJobTitle?: string;
  currentCompany?: string;
  currentStep?: string;
  appliedCount: number;
  dryRunCount: number;
  skippedCount: number;
  failedCount: number;
  appliedTodayCount: number;
  dailyLimit: number;
  blockedQuestions: UnansweredQuestionInfo[];
  postSubmitPrompt?: PostSubmitPromptInfo | null;
  manualSubmitPrompt?: ManualSubmitPromptInfo | null;
  recentEvents?: EasyApplyRunEvent[];
  lastMessage: string;
  updatedAt: number;
}
