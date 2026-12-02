import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  UserCircle,
  Funnel,
  ListChecks,
  FloppyDisk,
  Plus,
  Trash,
  CheckCircle,
  WarningCircle,
  ShieldCheck,
  FileText,
} from '@phosphor-icons/react';
import { Glass } from '../components/glass/Glass';
import type {
  EasyApplyConfigResponse,
  EasyApplyProfile,
  EasyApplyRule,
  RuleFieldType,
  RuleMatchType,
} from '../types/easyApply';

type SetupTab = 'profile' | 'filters' | 'rules';

const EXPERIENCE_LEVEL_OPTIONS = [
  'Internship',
  'Entry level',
  'Associate',
  'Mid-Senior level',
  'Director',
  'Executive',
];

const JOB_TYPE_OPTIONS = [
  'Full-time',
  'Part-time',
  'Contract',
  'Temporary',
  'Internship',
];

const WORK_MODE_OPTIONS = ['Remote', 'Hybrid', 'On-site'];

function csvToArray(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function arrayToCsv(arr?: string[]): string {
  return (arr || []).join(', ');
}

export const EasyApplySetup: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SetupTab>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [profile, setProfile] = useState<EasyApplyProfile | null>(null);
  const [rules, setRules] = useState<EasyApplyRule[]>([]);
  const [resumes, setResumes] = useState<EasyApplyConfigResponse['resumes']>([]);
  const [quota, setQuota] = useState<EasyApplyConfigResponse['quota']>({
    appliedTodayCount: 0,
    dailyLimit: 25,
    remainingToday: 25,
  });

  // Role suggestions state
  const [suggestedRoles, setSuggestedRoles] = useState<string[]>([]);
  const [suggestingRoles, setSuggestingRoles] = useState(false);

  // Comma-separated input mirrors for smooth editing
  const [searchTermsText, setSearchTermsText] = useState('');
  const [blacklistText, setBlacklistText] = useState('');
  const [companyBadWordsText, setCompanyBadWordsText] = useState('');
  const [companyGoodWordsText, setCompanyGoodWordsText] = useState('');
  const [jobBadWordsText, setJobBadWordsText] = useState('');

  // New rule builder state
  const [newRuleKeyword, setNewRuleKeyword] = useState('');
  const [newRuleAnswer, setNewRuleAnswer] = useState('');
  const [newRuleMatchType, setNewRuleMatchType] = useState<RuleMatchType>('whole_word');
  const [newRuleFieldType, setNewRuleFieldType] = useState<RuleFieldType>('any');
  const [newRulePriority, setNewRulePriority] = useState(10);
  const [addingRule, setAddingRule] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/easy-apply/config');
        if (!res.ok) throw new Error('Failed to load Easy Apply configuration');
        const data: EasyApplyConfigResponse = await res.json();
        setProfile(data.profile);
        setRules(data.rules || []);
        setResumes(data.resumes || []);
        setQuota(data.quota);
        setSearchTermsText(arrayToCsv(data.profile.searchTerms));
        setBlacklistText(arrayToCsv(data.profile.blacklistedCompanies));
        setCompanyBadWordsText(arrayToCsv(data.profile.companyBadWords));
        setCompanyGoodWordsText(arrayToCsv(data.profile.companyGoodWords));
        setJobBadWordsText(arrayToCsv(data.profile.jobBadWords));
      } catch (err: any) {
        showToast('error', err?.message || 'Could not load setup');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const updateField = <K extends keyof EasyApplyProfile>(key: K, value: EasyApplyProfile[K]) => {
    setProfile((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const toggleMultiOption = (
    key: 'experienceLevels' | 'jobTypes' | 'onSiteModes',
    item: string
  ) => {
    if (!profile) return;
    const current = profile[key] || [];
    const exists = current.includes(item);
    updateField(
      key,
      exists ? current.filter((x) => x !== item) : [...current, item]
    );
  };

  const handleSaveConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const payload: EasyApplyProfile = {
        ...profile,
        searchTerms: csvToArray(searchTermsText),
        blacklistedCompanies: csvToArray(blacklistText),
        companyBadWords: csvToArray(companyBadWordsText),
        companyGoodWords: csvToArray(companyGoodWordsText),
        jobBadWords: csvToArray(jobBadWordsText),
      };

      const res = await fetch('/api/easy-apply/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save configuration');
      setProfile(data.profile);
      showToast('success', 'Easy Apply profile & rules saved. Extension will use these immediately.');
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleKeyword.trim() || !newRuleAnswer.trim()) return;
    setAddingRule(true);
    try {
      const res = await fetch('/api/easy-apply/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keywordPattern: newRuleKeyword.trim(),
          answer: newRuleAnswer.trim(),
          matchType: newRuleMatchType,
          fieldType: newRuleFieldType,
          priority: newRulePriority,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add rule');
      setRules((prev) => [data, ...prev.filter((r) => r.id !== data.id)]);
      setNewRuleKeyword('');
      setNewRuleAnswer('');
      showToast('success', 'Custom Q&A rule saved.');
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to add rule');
    } finally {
      setAddingRule(false);
    }
  };

  const handleSuggestRoles = async () => {
    setSuggestingRoles(true);
    try {
      const res = await fetch('/api/easy-apply/suggest-roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentRoles: csvToArray(searchTermsText),
          yearsOfExperience: profile?.yearsOfExperience ?? 0,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSuggestedRoles(Array.isArray(data.roles) ? data.roles : []);
      }
    } finally {
      setSuggestingRoles(false);
    }
  };

  const handleAddSuggestedRole = (role: string) => {
    const existing = csvToArray(searchTermsText);
    if (!existing.some((r) => r.toLowerCase() === role.toLowerCase())) {
      setSearchTermsText([...existing, role].join(', '));
    }
    setSuggestedRoles((prev) => prev.filter((r) => r !== role));
  };

  const handleDeleteRule = async (id: number) => {
    try {
      const res = await fetch(`/api/easy-apply/rules/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete rule');
      setRules((prev) => prev.filter((r) => r.id !== id));
    } catch (err: any) {
      showToast('error', err?.message || 'Could not delete rule');
    }
  };

  if (loading || !profile) {
    return (
      <div className="p-8 text-center text-[#735E50]">
        Loading Easy Apply configuration...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">
      {/* Header Banner */}
      <Glass className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF6B1A] to-[#FF9A4D] text-white flex items-center justify-center shadow-lg shadow-[#FF6B1A]/20 shrink-0">
            <Briefcase size={24} weight="duotone" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-display text-[#2A1A0F]">
              LinkedIn Easy Apply Automation
            </h1>
            <p className="text-sm text-[#735E50] mt-0.5">
              100% rule-based auto-apply driven by your exact experience, role, location, resume, and custom Q&A rules (no AI guesswork).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-white/70 border border-[rgba(42,26,15,0.08)] text-right">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#735E50]">
              Daily Quota
            </div>
            <div className="text-sm font-bold text-[#2A1A0F]">
              {quota.appliedTodayCount} / {profile.dailyLimit} applied
            </div>
          </div>
          <button
            onClick={() => handleSaveConfig()}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6B1A] hover:bg-[#E85B0F] text-white text-sm font-semibold shadow-md shadow-[#FF6B1A]/20 transition-all cursor-pointer disabled:opacity-60"
          >
            <FloppyDisk size={18} />
            {saving ? 'Saving...' : 'Save Setup'}
          </button>
        </div>
      </Glass>

      {toast && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center gap-2.5 text-sm font-medium ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle size={18} /> : <WarningCircle size={18} />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'profile' as const, label: 'Candidate Profile & Resume', icon: UserCircle },
          { id: 'filters' as const, label: 'Roles, Location & Filters', icon: Funnel },
          { id: 'rules' as const, label: `Custom Q&A Rules (${rules.length})`, icon: ListChecks },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#2A1A0F] text-white shadow-md'
                  : 'bg-white/75 text-[#735E50] hover:bg-white border border-[rgba(42,26,15,0.08)]'
              }`}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROFILE & RESUME */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveConfig} className="space-y-6">
          <Glass className="p-6 space-y-5">
            <h2 className="text-base font-bold text-[#2A1A0F] flex items-center gap-2">
              <FileText size={20} className="text-[#FF6B1A]" />
              Resume Selection & Upload Behavior
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1.5">
                  Outreach AI PDF Resume (fallback upload)
                </label>
                <select
                  value={profile.defaultResumeId ?? ''}
                  onChange={(e) =>
                    updateField('defaultResumeId', e.target.value ? Number(e.target.value) : null)
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm text-[#2A1A0F]"
                >
                  <option value="">-- Use LinkedIn&apos;s already-selected resume --</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1.5">
                  Exact LinkedIn Resume Name
                </label>
                <input
                  type="text"
                  value={profile.linkedInResumeName}
                  onChange={(e) => updateField('linkedInResumeName', e.target.value)}
                  placeholder="e.g. Aditya_Kumar_Resume.pdf"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm text-[#2A1A0F]"
                />
                <p className="text-[11px] text-[#735E50] mt-1">
                  Exact filename shown in LinkedIn&apos;s Easy Apply resume list.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1.5">
                  Resume Upload Date on LinkedIn (optional)
                </label>
                <input
                  type="text"
                  value={profile.linkedInResumeDate || ''}
                  onChange={(e) => updateField('linkedInResumeDate', e.target.value)}
                  placeholder="e.g. 9/7/2026"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm text-[#2A1A0F]"
                />
                <p className="text-[11px] text-[#735E50] mt-1">
                  Distinguishes multiple resumes that share the same filename.
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2.5 text-sm text-[#2A1A0F] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.alwaysUploadResume}
                onChange={(e) => updateField('alwaysUploadResume', e.target.checked)}
                className="rounded accent-[#FF6B1A]"
              />
              Always upload the selected Outreach AI PDF instead of matching existing LinkedIn cards
            </label>
          </Glass>

          <Glass className="p-6 space-y-5">
            <h2 className="text-base font-bold text-[#2A1A0F]">Personal & Contact Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">First Name</label>
                <input
                  type="text"
                  value={profile.firstName}
                  onChange={(e) => updateField('firstName', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Middle Name</label>
                <input
                  type="text"
                  value={profile.middleName}
                  onChange={(e) => updateField('middleName', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Last Name</label>
                <input
                  type="text"
                  value={profile.lastName}
                  onChange={(e) => updateField('lastName', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Email</label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Phone Number</label>
                <input
                  type="text"
                  value={profile.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Current City</label>
                <input
                  type="text"
                  value={profile.currentCity}
                  onChange={(e) => updateField('currentCity', e.target.value)}
                  placeholder="e.g. Bengaluru, Karnataka, India"
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">State / Region</label>
                <input
                  type="text"
                  value={profile.state}
                  onChange={(e) => updateField('state', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">ZIP / Postal Code</label>
                <input
                  type="text"
                  value={profile.zipcode}
                  onChange={(e) => updateField('zipcode', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Country</label>
                <input
                  type="text"
                  value={profile.country}
                  onChange={(e) => updateField('country', e.target.value)}
                  placeholder="e.g. India / United States"
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
            </div>
          </Glass>

          <Glass className="p-6 space-y-5">
            <h2 className="text-base font-bold text-[#2A1A0F]">
              Experience, Compensation & Work Authorization
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Years of Experience (-1 ignores check)
                </label>
                <input
                  type="number"
                  value={profile.yearsOfExperience}
                  onChange={(e) => updateField('yearsOfExperience', Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Desired Annual Salary (plain number)
                </label>
                <input
                  type="number"
                  value={profile.desiredSalary}
                  onChange={(e) => updateField('desiredSalary', Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Current Annual Salary / CTC
                </label>
                <input
                  type="number"
                  value={profile.currentSalary}
                  onChange={(e) => updateField('currentSalary', Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Notice Period (Days)
                </label>
                <input
                  type="number"
                  value={profile.noticePeriodDays}
                  onChange={(e) => updateField('noticePeriodDays', Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Legally Authorized to Work?
                </label>
                <select
                  value={profile.legallyAuthorized}
                  onChange={(e) => updateField('legallyAuthorized', e.target.value as 'Yes' | 'No')}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                >
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Require Visa Sponsorship?
                </label>
                <select
                  value={profile.requireVisa}
                  onChange={(e) => updateField('requireVisa', e.target.value as 'Yes' | 'No')}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  LinkedIn Profile URL
                </label>
                <input
                  type="text"
                  value={profile.linkedinUrl}
                  onChange={(e) => updateField('linkedinUrl', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Portfolio / GitHub URL
                </label>
                <input
                  type="text"
                  value={profile.portfolioUrl}
                  onChange={(e) => updateField('portfolioUrl', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Most Recent Employer
                </label>
                <input
                  type="text"
                  value={profile.recentEmployer}
                  onChange={(e) => updateField('recentEmployer', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Summary (for &ldquo;Tell us about yourself&rdquo; textareas)
                </label>
                <textarea
                  rows={3}
                  value={profile.summary}
                  onChange={(e) => updateField('summary', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Default Cover Letter (optional)
                </label>
                <textarea
                  rows={3}
                  value={profile.coverLetter}
                  onChange={(e) => updateField('coverLetter', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2 text-sm text-[#2A1A0F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.didMasters}
                  onChange={(e) => updateField('didMasters', e.target.checked)}
                  className="rounded accent-[#FF6B1A]"
                />
                Have Master&apos;s degree (+2 yrs leeway on JD experience)
              </label>
              <label className="flex items-center gap-2 text-sm text-[#2A1A0F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.securityClearance}
                  onChange={(e) => updateField('securityClearance', e.target.checked)}
                  className="rounded accent-[#FF6B1A]"
                />
                Hold active Security Clearance
              </label>
            </div>
          </Glass>
        </form>
      )}

      {/* TAB 2: ROLES, LOCATION & FILTERS */}
      {activeTab === 'filters' && (
        <form onSubmit={handleSaveConfig} className="space-y-6">
          <Glass className="p-6 space-y-5">
            <h2 className="text-base font-bold text-[#2A1A0F]">Job Search Targeting</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#735E50]">
                    Target Roles / Search Keywords (comma-separated)
                  </label>
                  <button
                    type="button"
                    onClick={handleSuggestRoles}
                    disabled={suggestingRoles}
                    className="text-[11px] font-semibold text-[#FF6B1A] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {suggestingRoles ? 'Suggesting...' : '+ Suggest Related Roles'}
                  </button>
                </div>
                <input
                  type="text"
                  value={searchTermsText}
                  onChange={(e) => setSearchTermsText(e.target.value)}
                  placeholder="Full Stack Developer, Software Engineer, React Developer"
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
                {suggestedRoles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {suggestedRoles.map((role) => (
                      <button
                        type="button"
                        key={role}
                        onClick={() => handleAddSuggestedRole(role)}
                        className="px-2.5 py-0.5 rounded-lg bg-[#FF6B1A]/10 border border-[#FF6B1A]/25 text-[11px] font-medium text-[#2A1A0F] hover:bg-[#FF6B1A]/20 cursor-pointer"
                      >
                        + {role}
                      </button>
                    ))}
                  </div>
                )}
                <label className="flex items-center gap-2 text-xs text-[#2A1A0F] mt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile.matchJobTitleToRoles ?? true}
                    onChange={(e) => updateField('matchJobTitleToRoles', e.target.checked)}
                    className="rounded accent-[#FF6B1A]"
                  />
                  Only apply when job title matches one of my Target Roles (skips unrelated roles like Co-founder, Marketing, Sales)
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Search Location
                </label>
                <input
                  type="text"
                  value={profile.searchLocation}
                  onChange={(e) => updateField('searchLocation', e.target.value)}
                  placeholder="India / Remote / United States"
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Date Posted</label>
                <select
                  value={profile.datePosted}
                  onChange={(e) => updateField('datePosted', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                >
                  <option value="">Any time</option>
                  <option value="Past 24 hours">Past 24 hours</option>
                  <option value="Past week">Past week</option>
                  <option value="Past month">Past month</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Sort By</label>
                <select
                  value={profile.sortBy}
                  onChange={(e) => updateField('sortBy', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                >
                  <option value="Most recent">Most recent</option>
                  <option value="Most relevant">Most relevant</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <div className="text-xs font-semibold text-[#735E50] mb-1.5">Work Mode</div>
                <div className="flex flex-wrap gap-2">
                  {WORK_MODE_OPTIONS.map((mode) => (
                    <button
                      type="button"
                      key={mode}
                      onClick={() => toggleMultiOption('onSiteModes', mode)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                        profile.onSiteModes.includes(mode)
                          ? 'bg-[#FF6B1A] border-[#FF6B1A] text-white'
                          : 'bg-white/80 border-[rgba(42,26,15,0.12)] text-[#735E50]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#735E50] mb-1.5">Experience Level</div>
                <div className="flex flex-wrap gap-2">
                  {EXPERIENCE_LEVEL_OPTIONS.map((lvl) => (
                    <button
                      type="button"
                      key={lvl}
                      onClick={() => toggleMultiOption('experienceLevels', lvl)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                        profile.experienceLevels.includes(lvl)
                          ? 'bg-[#FF6B1A] border-[#FF6B1A] text-white'
                          : 'bg-white/80 border-[rgba(42,26,15,0.12)] text-[#735E50]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#735E50] mb-1.5">Job Type</div>
                <div className="flex flex-wrap gap-2">
                  {JOB_TYPE_OPTIONS.map((jt) => (
                    <button
                      type="button"
                      key={jt}
                      onClick={() => toggleMultiOption('jobTypes', jt)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                        profile.jobTypes.includes(jt)
                          ? 'bg-[#FF6B1A] border-[#FF6B1A] text-white'
                          : 'bg-white/80 border-[rgba(42,26,15,0.12)] text-[#735E50]'
                      }`}
                    >
                      {jt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Glass>

          <Glass className="p-6 space-y-4">
            <h2 className="text-base font-bold text-[#2A1A0F]">Skip & Blacklist Rules</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Blacklisted Companies (comma-separated)
                </label>
                <input
                  type="text"
                  value={blacklistText}
                  onChange={(e) => setBlacklistText(e.target.value)}
                  placeholder="Crossover, Acme Corp"
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Job Description Bad Words (whole-word matched)
                </label>
                <input
                  type="text"
                  value={jobBadWordsText}
                  onChange={(e) => setJobBadWordsText(e.target.value)}
                  placeholder="PHP, .NET, equity only, no salary, co-founder"
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {['equity only', 'no salary', 'co-founder', 'unpaid'].map((preset) => (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => {
                        const existing = csvToArray(jobBadWordsText);
                        if (!existing.some((x) => x.toLowerCase() === preset)) {
                          setJobBadWordsText([...existing, preset].join(', '));
                        }
                      }}
                      className="px-2 py-0.5 rounded-lg bg-white/80 border border-[rgba(42,26,15,0.12)] text-[11px] text-[#735E50] hover:text-[#2A1A0F] cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  About Company Bad Words
                </label>
                <input
                  type="text"
                  value={companyBadWordsText}
                  onChange={(e) => setCompanyBadWordsText(e.target.value)}
                  placeholder="Staffing, Recruiting"
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Company Exceptions (Good Words)
                </label>
                <input
                  type="text"
                  value={companyGoodWordsText}
                  onChange={(e) => setCompanyGoodWordsText(e.target.value)}
                  placeholder="Robert Half"
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2 text-sm text-[#2A1A0F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.skipNonSponsoring}
                  onChange={(e) => updateField('skipNonSponsoring', e.target.checked)}
                  className="rounded accent-[#FF6B1A]"
                />
                Skip jobs stating no visa sponsorship (when Visa Required = Yes)
              </label>
              <label className="flex items-center gap-2 text-sm text-[#2A1A0F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.followCompanies}
                  onChange={(e) => updateField('followCompanies', e.target.checked)}
                  className="rounded accent-[#FF6B1A]"
                />
                Follow company on submit
              </label>
            </div>
          </Glass>

          <Glass className="p-6 space-y-4">
            <h2 className="text-base font-bold text-[#2A1A0F] flex items-center gap-2">
              <ShieldCheck size={20} className="text-emerald-600" />
              Safety & Rate Limiting
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Daily Easy Apply Limit
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={profile.dailyLimit}
                  onChange={(e) => updateField('dailyLimit', Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Max Jobs Per Run
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={profile.switchAfterCount}
                  onChange={(e) => updateField('switchAfterCount', Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Min Delay Between Jobs (sec)
                </label>
                <input
                  type="number"
                  min={2}
                  max={120}
                  value={profile.minDelaySec}
                  onChange={(e) => updateField('minDelaySec', Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Max Delay Between Jobs (sec)
                </label>
                <input
                  type="number"
                  min={3}
                  max={300}
                  value={profile.maxDelaySec}
                  onChange={(e) => updateField('maxDelaySec', Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-semibold text-[#2A1A0F] cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={profile.stopBeforeSubmit}
                onChange={(e) => updateField('stopBeforeSubmit', e.target.checked)}
                className="rounded accent-[#FF6B1A]"
              />
              Dry-Run Mode (fill all steps, verify at Review, and discard without submitting)
            </label>
          </Glass>
        </form>
      )}

      {/* TAB 3: CUSTOM DETERMINISTIC Q&A RULES */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          <Glass className="p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#2A1A0F]">Add Custom Question Rule</h2>
              <p className="text-xs text-[#735E50] mt-0.5">
                Whenever an Easy Apply form asks a question matching a keyword (e.g. &ldquo;years of experience with React&rdquo;, &ldquo;relocate&rdquo;, &ldquo;commute&rdquo;), the extension fills your exact saved answer automatically.
              </p>
            </div>

            <form onSubmit={handleAddRule} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Question Keyword Pattern
                </label>
                <input
                  type="text"
                  value={newRuleKeyword}
                  onChange={(e) => setNewRuleKeyword(e.target.value)}
                  placeholder="e.g. react, kubernetes, relocate, gpa"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#735E50] mb-1">
                  Exact Answer
                </label>
                <input
                  type="text"
                  value={newRuleAnswer}
                  onChange={(e) => setNewRuleAnswer(e.target.value)}
                  placeholder="e.g. 3 or Yes"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Match Mode</label>
                <select
                  value={newRuleMatchType}
                  onChange={(e) => setNewRuleMatchType(e.target.value as RuleMatchType)}
                  className="w-full px-3 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                >
                  <option value="whole_word">Whole word</option>
                  <option value="contains">Contains</option>
                  <option value="exact">Exact</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#735E50] mb-1">Field Type</label>
                <select
                  value={newRuleFieldType}
                  onChange={(e) => setNewRuleFieldType(e.target.value as RuleFieldType)}
                  className="w-full px-3 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm"
                >
                  <option value="any">Any</option>
                  <option value="text">Text / Number</option>
                  <option value="select">Dropdown</option>
                  <option value="radio">Radio</option>
                  <option value="textarea">Textarea</option>
                  <option value="checkbox">Checkbox</option>
                </select>
              </div>

              <div className="md:col-span-1">
                <button
                  type="submit"
                  disabled={addingRule}
                  className="w-full flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-[#FF6B1A] hover:bg-[#E85B0F] text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus size={16} />
                  Add
                </button>
              </div>
            </form>
          </Glass>

          <Glass className="p-6">
            <h3 className="text-sm font-bold text-[#2A1A0F] mb-3">Saved Q&A Rules ({rules.length})</h3>
            {rules.length === 0 ? (
              <p className="text-sm text-[#735E50]">
                No custom rules added yet. Add skill-specific experience or employer questions above, or save them inline from the Chrome Extension when a new question appears.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[rgba(42,26,15,0.08)] text-xs text-[#735E50]">
                      <th className="py-2 pr-4">Keyword Pattern</th>
                      <th className="py-2 pr-4">Answer</th>
                      <th className="py-2 pr-4">Match</th>
                      <th className="py-2 pr-4">Field</th>
                      <th className="py-2 pr-4">Hits</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(42,26,15,0.06)]">
                    {rules.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-4 font-medium text-[#2A1A0F]">{r.keywordPattern}</td>
                        <td className="py-2.5 pr-4 text-emerald-700 font-semibold">{r.answer}</td>
                        <td className="py-2.5 pr-4 text-xs text-[#735E50]">{r.matchType}</td>
                        <td className="py-2.5 pr-4 text-xs text-[#735E50]">{r.fieldType}</td>
                        <td className="py-2.5 pr-4 text-xs font-mono text-[#735E50]">{r.hitCount}</td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={() => handleDeleteRule(r.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete rule"
                          >
                            <Trash size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Glass>
        </div>
      )}
    </div>
  );
};
