import React, { useState, useEffect } from 'react';
import {
  Plus,
  X,
  Save,
  Trash2,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type {
  EasyApplyConfigBundle,
  EasyApplyProfile,
  EasyApplyRule,
  RuleFieldType,
  RuleMatchType,
} from '../../content/linkedin/types';

interface EasyApplySettingsEditorProps {
  bundle: EasyApplyConfigBundle;
  disabled?: boolean;
  onProfileUpdated: (profile: EasyApplyProfile) => void;
  onRulesUpdated: (rules: EasyApplyRule[]) => void;
}

type EditorTab = 'roles' | 'profile' | 'filters' | 'rules';

const WORK_MODE_OPTIONS = ['Remote', 'Hybrid', 'On-site'];
const EXPERIENCE_OPTIONS = [
  'Internship',
  'Entry level',
  'Associate',
  'Mid-Senior level',
  'Director',
  'Executive',
];
const JOB_TYPE_OPTIONS = ['Full-time', 'Part-time', 'Contract', 'Internship'];
const DATE_POSTED_OPTIONS = ['Past 24 hours', 'Past week', 'Past month', 'Any time'];
const SORT_BY_OPTIONS = ['Most recent', 'Most relevant'];

function normalizeChipList(values: string[] | undefined): string[] {
  return (values || []).map((v) => v.trim()).filter(Boolean);
}

interface ChipInputSectionProps {
  label: string;
  items: string[];
  placeholder: string;
  onChange: (next: string[]) => void;
}

const ChipInputSection: React.FC<ChipInputSectionProps> = ({
  label,
  items,
  placeholder,
  onChange,
}) => {
  const [draft, setDraft] = useState('');

  const addItem = () => {
    const parts = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const existingLower = new Set(items.map((i) => i.toLowerCase()));
    const merged = [...items];
    for (const p of parts) {
      if (!existingLower.has(p.toLowerCase())) {
        merged.push(p);
        existingLower.add(p.toLowerCase());
      }
    }
    onChange(merged);
    setDraft('');
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-[10px] font-semibold text-zinc-300">{label}</label>
      <div className="flex gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
        />
        <button
          type="button"
          onClick={addItem}
          className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] text-zinc-200 font-medium cursor-pointer flex items-center gap-1"
        >
          <Plus className="w-3 h-3" /> Add
        </button>
      </div>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-200"
            >
              {item}
              <button
                type="button"
                onClick={() => onChange(items.filter((i) => i !== item))}
                className="text-zinc-400 hover:text-rose-400 cursor-pointer"
                aria-label={`Remove ${item}`}
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export const EasyApplySettingsEditor: React.FC<EasyApplySettingsEditorProps> = ({
  bundle,
  disabled,
  onProfileUpdated,
  onRulesUpdated,
}) => {
  const [subTab, setSubTab] = useState<EditorTab>('roles');
  const [form, setForm] = useState<EasyApplyProfile>(bundle.profile);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Role suggestions state
  const [suggestingRoles, setSuggestingRoles] = useState(false);
  const [suggestedRoles, setSuggestedRoles] = useState<string[]>([]);

  // New custom Q&A rule state
  const [ruleKeyword, setRuleKeyword] = useState('');
  const [ruleMatchType, setRuleMatchType] = useState<RuleMatchType>('whole_word');
  const [ruleFieldType, setRuleFieldType] = useState<RuleFieldType>('any');
  const [ruleAnswer, setRuleAnswer] = useState('');
  const [savingRule, setSavingRule] = useState(false);
  const [deletingRuleId, setDeletingRuleId] = useState<number | null>(null);

  useEffect(() => {
    setForm(bundle.profile);
  }, [bundle.profile]);

  const toggleMultiOption = (field: 'onSiteModes' | 'experienceLevels' | 'jobTypes', value: string) => {
    const current = normalizeChipList(form[field]);
    const exists = current.includes(value);
    setForm((prev) => ({
      ...prev,
      [field]: exists ? current.filter((v) => v !== value) : [...current, value],
    }));
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setSaveNotice(null);
    try {
      const payload = {
        ...form,
        yearsOfExperience: Number(form.yearsOfExperience) || 0,
        desiredSalary: Number(form.desiredSalary) || 0,
        currentSalary: Number(form.currentSalary) || 0,
        noticePeriodDays: Number(form.noticePeriodDays) || 0,
        dailyLimit: Math.max(1, Math.min(100, Number(form.dailyLimit) || 25)),
        minDelaySec: Math.max(2, Number(form.minDelaySec) || 5),
        maxDelaySec: Math.max(3, Number(form.maxDelaySec) || 12),
      };
      const resp = await chrome.runtime.sendMessage({
        action: 'EASY_APPLY_UPDATE_CONFIG',
        payload,
      });
      if (resp?.error) throw new Error(resp.error);
      if (resp?.profile) {
        onProfileUpdated(resp.profile);
      }
      setSaveNotice({ type: 'ok', text: 'Saved to your account!' });
      setTimeout(() => setSaveNotice(null), 3000);
    } catch (err: any) {
      setSaveNotice({ type: 'err', text: err?.message || 'Failed to save changes.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSuggestRoles = async () => {
    setSuggestingRoles(true);
    setSaveNotice(null);
    try {
      const resp = await chrome.runtime.sendMessage({
        action: 'EASY_APPLY_SUGGEST_ROLES',
        payload: {
          currentRoles: form.searchTerms,
          yearsOfExperience: form.yearsOfExperience,
        },
      });
      if (resp?.error) throw new Error(resp.error);
      setSuggestedRoles(Array.isArray(resp?.roles) ? resp.roles : []);
    } catch (err: any) {
      setSaveNotice({ type: 'err', text: err?.message || 'Could not load role suggestions.' });
    } finally {
      setSuggestingRoles(false);
    }
  };

  const addSuggestedRole = (role: string) => {
    const existing = normalizeChipList(form.searchTerms);
    if (!existing.some((r) => r.toLowerCase() === role.toLowerCase())) {
      setForm((prev) => ({ ...prev, searchTerms: [...existing, role] }));
    }
    setSuggestedRoles((prev) => prev.filter((r) => r !== role));
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleKeyword.trim() || !ruleAnswer.trim()) return;
    setSavingRule(true);
    setSaveNotice(null);
    try {
      const saved: EasyApplyRule & { error?: string } = await chrome.runtime.sendMessage({
        action: 'EASY_APPLY_SAVE_RULE',
        payload: {
          keywordPattern: ruleKeyword.trim(),
          matchType: ruleMatchType,
          fieldType: ruleFieldType,
          answer: ruleAnswer.trim(),
          priority: 10,
        },
      });
      if (saved?.error) throw new Error(saved.error);
      const nextRules = [
        saved,
        ...bundle.rules.filter((r) => r.id !== saved.id),
      ];
      onRulesUpdated(nextRules);
      setRuleKeyword('');
      setRuleAnswer('');
      setSaveNotice({ type: 'ok', text: 'Q&A rule saved!' });
      setTimeout(() => setSaveNotice(null), 2500);
    } catch (err: any) {
      setSaveNotice({ type: 'err', text: err?.message || 'Failed to save Q&A rule.' });
    } finally {
      setSavingRule(false);
    }
  };

  const handleDeleteRule = async (id: number) => {
    setDeletingRuleId(id);
    try {
      const resp = await chrome.runtime.sendMessage({
        action: 'EASY_APPLY_DELETE_RULE',
        id,
      });
      if (resp?.error) throw new Error(resp.error);
      onRulesUpdated(bundle.rules.filter((r) => r.id !== id));
    } catch (err: any) {
      setSaveNotice({ type: 'err', text: err?.message || 'Failed to delete rule.' });
    } finally {
      setDeletingRuleId(null);
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Sub-navigation */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
        {(
          [
            ['roles', 'Roles'],
            ['profile', 'Profile'],
            ['filters', 'Filters'],
            ['rules', `Rules (${bundle.rules.length})`],
          ] as [EditorTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer truncate ${
              subTab === id
                ? 'bg-violet-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {saveNotice && (
        <div
          className={`p-2 rounded-lg text-[10px] flex items-center gap-1.5 border ${
            saveNotice.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {saveNotice.type === 'ok' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{saveNotice.text}</span>
        </div>
      )}

      {/* ─── ROLES & SEARCH TAB ─── */}
      {subTab === 'roles' && (
        <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-zinc-300">
                Target Roles ({form.searchTerms?.length || 0})
              </span>
              <button
                type="button"
                onClick={handleSuggestRoles}
                disabled={suggestingRoles}
                className="inline-flex items-center gap-1 text-[10px] text-violet-400 hover:text-violet-300 cursor-pointer disabled:opacity-50"
              >
                {suggestingRoles ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                Suggest Related Roles
              </button>
            </div>

            <ChipInputSection
              label=""
              items={form.searchTerms || []}
              placeholder="Add role (e.g. Full Stack Developer)"
              onChange={(next) => setForm((prev) => ({ ...prev, searchTerms: next }))}
            />

            {suggestedRoles.length > 0 && (
              <div className="p-2 rounded-lg bg-violet-500/10 border border-violet-500/25 space-y-1.5">
                <p className="text-[9px] text-violet-300 font-medium">
                  Click a suggestion to add it:
                </p>
                <div className="flex flex-wrap gap-1">
                  {suggestedRoles.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => addSuggestedRole(role)}
                      className="px-2 py-0.5 rounded-md bg-zinc-900 hover:bg-violet-600 border border-violet-500/40 text-[10px] text-zinc-100 cursor-pointer transition-colors"
                    >
                      + {role}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <label className="flex items-start gap-2 p-2 rounded-lg bg-zinc-950/70 border border-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.matchJobTitleToRoles !== false}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, matchJobTitleToRoles: e.target.checked }))
              }
              className="mt-0.5 accent-violet-500"
            />
            <span className="text-[10px] text-zinc-300 leading-snug">
              <strong className="text-zinc-100 block">Only apply to matching role titles</strong>
              Skip mismatched LinkedIn jobs (e.g. Co-founder, Unrelated Tech) unless they match your target roles.
            </span>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Search Location</label>
              <input
                type="text"
                value={form.searchLocation || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, searchLocation: e.target.value }))}
                placeholder="India / Remote"
                className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Date Posted</label>
              <select
                value={form.datePosted || 'Past week'}
                onChange={(e) => setForm((prev) => ({ ...prev, datePosted: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                {DATE_POSTED_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[9px] text-zinc-400 mb-1">Sort By</label>
            <select
              value={form.sortBy || 'Most recent'}
              onChange={(e) => setForm((prev) => ({ ...prev, sortBy: e.target.value }))}
              className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
            >
              {SORT_BY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[9px] text-zinc-400">Work Mode</label>
            <div className="flex flex-wrap gap-1">
              {WORK_MODE_OPTIONS.map((mode) => {
                const active = (form.onSiteModes || []).includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => toggleMultiOption('onSiteModes', mode)}
                    className={`px-2 py-1 rounded-md text-[10px] border cursor-pointer ${
                      active
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[9px] text-zinc-400">Experience Level</label>
            <div className="flex flex-wrap gap-1">
              {EXPERIENCE_OPTIONS.map((lvl) => {
                const active = (form.experienceLevels || []).includes(lvl);
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => toggleMultiOption('experienceLevels', lvl)}
                    className={`px-2 py-1 rounded-md text-[10px] border cursor-pointer ${
                      active
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[9px] text-zinc-400">Job Type</label>
            <div className="flex flex-wrap gap-1">
              {JOB_TYPE_OPTIONS.map((jt) => {
                const active = (form.jobTypes || []).includes(jt);
                return (
                  <button
                    key={jt}
                    type="button"
                    onClick={() => toggleMultiOption('jobTypes', jt)}
                    className={`px-2 py-1 rounded-md text-[10px] border cursor-pointer ${
                      active
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {jt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="flex items-center gap-1.5 text-[10px] text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.easyApplyOnly !== false}
                onChange={(e) => setForm((prev) => ({ ...prev, easyApplyOnly: e.target.checked }))}
                className="accent-violet-500"
              />
              Easy Apply Only
            </label>
            <label className="flex items-center gap-1.5 text-[10px] text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.under10Applicants)}
                onChange={(e) => setForm((prev) => ({ ...prev, under10Applicants: e.target.checked }))}
                className="accent-violet-500"
              />
              Under 10 Applicants
            </label>
          </div>
        </div>
      )}

      {/* ─── PROFILE & RESUME TAB ─── */}
      {subTab === 'profile' && (
        <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">LinkedIn Resume Name</label>
              <input
                type="text"
                value={form.linkedInResumeName || ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, linkedInResumeName: e.target.value }))
                }
                placeholder="Aditya_Kumar_Resume.pdf"
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Resume Upload Date</label>
              <input
                type="text"
                value={form.linkedInResumeDate || ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, linkedInResumeDate: e.target.value }))
                }
                placeholder="9/7/2026"
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[9px] text-zinc-400 mb-1">Dashboard Uploaded PDF</label>
            <select
              value={form.defaultResumeId ?? ''}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  defaultResumeId: e.target.value ? Number(e.target.value) : null,
                }))
              }
              className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
            >
              <option value="">Use LinkedIn saved resume</option>
              {bundle.resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-1.5 text-[10px] text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.alwaysUploadResume)}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, alwaysUploadResume: e.target.checked }))
              }
              className="accent-violet-500"
            />
            Always upload Dashboard PDF even if LinkedIn resume exists
          </label>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-800">
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Years Exp</label>
              <input
                type="number"
                value={form.yearsOfExperience}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, yearsOfExperience: Number(e.target.value) }))
                }
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Notice Period (days)</label>
              <input
                type="number"
                value={form.noticePeriodDays}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, noticePeriodDays: Number(e.target.value) }))
                }
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Current Salary / CTC</label>
              <input
                type="number"
                value={form.currentSalary}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, currentSalary: Number(e.target.value) }))
                }
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Expected Salary / CTC</label>
              <input
                type="number"
                value={form.desiredSalary}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, desiredSalary: Number(e.target.value) }))
                }
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Current City</label>
              <input
                type="text"
                value={form.currentCity || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, currentCity: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Country</label>
              <input
                type="text"
                value={form.country || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Phone</label>
              <input
                type="text"
                value={form.phone || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Recent Employer</label>
              <input
                type="text"
                value={form.recentEmployer || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, recentEmployer: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Require Visa?</label>
              <select
                value={form.requireVisa || 'No'}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, requireVisa: e.target.value as 'Yes' | 'No' }))
                }
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Legally Authorized?</label>
              <select
                value={form.legallyAuthorized || 'Yes'}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, legallyAuthorized: e.target.value as 'Yes' | 'No' }))
                }
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[9px] text-zinc-400 mb-1">Headline</label>
            <input
              type="text"
              value={form.headline || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, headline: e.target.value }))}
              className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">LinkedIn URL</label>
              <input
                type="text"
                value={form.linkedinUrl || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, linkedinUrl: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Portfolio URL</label>
              <input
                type="text"
                value={form.portfolioUrl || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, portfolioUrl: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* ─── FILTERS & LIMITS TAB ─── */}
      {subTab === 'filters' && (
        <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Daily Limit</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.dailyLimit}
                onChange={(e) => setForm((prev) => ({ ...prev, dailyLimit: Number(e.target.value) }))}
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Min Delay (s)</label>
              <input
                type="number"
                min={2}
                value={form.minDelaySec}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, minDelaySec: Number(e.target.value) }))
                }
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[9px] text-zinc-400 mb-1">Max Delay (s)</label>
              <input
                type="number"
                min={3}
                value={form.maxDelaySec}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, maxDelaySec: Number(e.target.value) }))
                }
                className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] text-zinc-300">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.followCompanies)}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, followCompanies: e.target.checked }))
                }
                className="accent-violet-500"
              />
              Follow Companies
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.skipNonSponsoring)}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, skipNonSponsoring: e.target.checked }))
                }
                className="accent-violet-500"
              />
              Skip Non-Sponsoring
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.skipSilentSponsorship)}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, skipSilentSponsorship: e.target.checked }))
                }
                className="accent-violet-500"
              />
              Skip Silent Sponsorship
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.stopBeforeSubmit)}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, stopBeforeSubmit: e.target.checked }))
                }
                className="accent-violet-500"
              />
              Dry Run Mode
            </label>
          </div>

          <ChipInputSection
            label="Blacklisted Companies"
            items={form.blacklistedCompanies || []}
            placeholder="Add company to skip"
            onChange={(next) => setForm((prev) => ({ ...prev, blacklistedCompanies: next }))}
          />

          <ChipInputSection
            label="Job Bad Words (skip if description/title contains)"
            items={form.jobBadWords || []}
            placeholder="e.g. unpaid, senior architect"
            onChange={(next) => setForm((prev) => ({ ...prev, jobBadWords: next }))}
          />

          <ChipInputSection
            label="Company Bad Words"
            items={form.companyBadWords || []}
            placeholder="e.g. staffing, consulting"
            onChange={(next) => setForm((prev) => ({ ...prev, companyBadWords: next }))}
          />
        </div>
      )}

      {/* Save button shown on profile/roles/filters tabs */}
      {subTab !== 'rules' && (
        <button
          type="button"
          onClick={handleSaveProfile}
          disabled={saving || disabled}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer shadow-lg shadow-violet-600/20"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      )}

      {/* ─── CUSTOM Q&A RULES TAB ─── */}
      {subTab === 'rules' && (
        <div className="space-y-2.5">
          <form
            onSubmit={handleAddRule}
            className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2"
          >
            <p className="text-[10px] font-semibold text-zinc-300">Add Deterministic Q&A Rule</p>
            <input
              type="text"
              value={ruleKeyword}
              onChange={(e) => setRuleKeyword(e.target.value)}
              placeholder="Question keyword (e.g. Notice period, React)"
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={ruleMatchType}
                onChange={(e) => setRuleMatchType(e.target.value as RuleMatchType)}
                className="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                <option value="whole_word">Whole Word</option>
                <option value="contains">Contains</option>
                <option value="exact">Exact</option>
              </select>
              <select
                value={ruleFieldType}
                onChange={(e) => setRuleFieldType(e.target.value as RuleFieldType)}
                className="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                <option value="any">Any Field</option>
                <option value="text">Text</option>
                <option value="select">Select</option>
                <option value="radio">Radio</option>
                <option value="checkbox">Checkbox</option>
                <option value="textarea">Textarea</option>
              </select>
            </div>
            <input
              type="text"
              value={ruleAnswer}
              onChange={(e) => setRuleAnswer(e.target.value)}
              placeholder="Answer value (e.g. 2, Yes, 15)"
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              disabled={savingRule || !ruleKeyword.trim() || !ruleAnswer.trim()}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {savingRule ? 'Saving...' : 'Save Rule'}
            </button>
          </form>

          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
            {bundle.rules.length === 0 ? (
              <p className="text-[10px] text-zinc-500 text-center py-4">
                No custom rules saved yet.
              </p>
            ) : (
              bundle.rules.map((r) => (
                <div
                  key={r.id}
                  className="p-2 rounded-lg bg-zinc-900/90 border border-zinc-800 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-semibold text-zinc-100 truncate">
                        {r.keywordPattern}
                      </span>
                      <span className="px-1 py-0.2 rounded bg-zinc-800 text-[9px] text-zinc-400">
                        {r.matchType} · {r.fieldType}
                      </span>
                    </div>
                    <p className="text-[10px] text-emerald-300 truncate">Answer: {r.answer}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteRule(r.id)}
                    disabled={deletingRuleId === r.id}
                    className="p-1 rounded text-zinc-500 hover:text-rose-400 cursor-pointer shrink-0"
                    title="Delete rule"
                  >
                    {deletingRuleId === r.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Trash2 className="w-3 h-3" />
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
