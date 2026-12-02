import React, { useState, useEffect, useCallback } from 'react';
import {
  Briefcase,
  Play,
  Pause,
  Square,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  FileText,
  MapPin,
  Search,
  Sparkles,
  Loader2,
  SkipForward,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  EasyApplyConfigBundle,
  EasyApplyProfile,
  EasyApplyRule,
  EasyApplyRunStatus,
  UnansweredQuestionInfo,
} from '../../content/linkedin/types';
import { EasyApplySettingsEditor } from './EasyApplySettingsEditor';

export const EasyApplyView: React.FC = () => {
  const [bundle, setBundle] = useState<EasyApplyConfigBundle | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  const [onLinkedInJobs, setOnLinkedInJobs] = useState(false);
  const [panelMode, setPanelMode] = useState<'runner' | 'settings'>('runner');
  const [overrideRole, setOverrideRole] = useState('');
  const [overrideLocation, setOverrideLocation] = useState('');
  const [runStatus, setRunStatus] = useState<EasyApplyRunStatus | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Quick-answer form for blocked questions when NEEDS_INPUT
  const [ruleAnswers, setRuleAnswers] = useState<Record<string, { keyword: string; answer: string }>>({});
  const [savingRule, setSavingRule] = useState(false);
  const [suggestingAnswerKey, setSuggestingAnswerKey] = useState<string | null>(null);
  const [rememberPostSubmit, setRememberPostSubmit] = useState(false);
  const [savedPostSubmitPref, setSavedPostSubmitPref] = useState<string | null>(null);
  const [submitMode, setSubmitMode] = useState<'auto' | 'manual'>('auto');
  const [jdExpanded, setJdExpanded] = useState(false);

  const loadInitialState = useCallback(async () => {
    setLoadingConfig(true);
    setConfigError(null);
    try {
      const [cfgResp, statusResp] = await Promise.all([
        chrome.runtime.sendMessage({ action: 'EASY_APPLY_GET_CONFIG' }),
        chrome.runtime.sendMessage({ action: 'EASY_APPLY_GET_STATUS' }).catch(() => null),
      ]);

      if (cfgResp?.error) throw new Error(cfgResp.error);
      setBundle(cfgResp);
      setOverrideRole(cfgResp?.profile?.searchTerms?.[0] || '');
      setOverrideLocation(cfgResp?.profile?.searchLocation || '');

      if (statusResp) {
        setOnLinkedInJobs(Boolean(statusResp.onLinkedInJobs));
        if (statusResp.runStatus) setRunStatus(statusResp.runStatus);
      }
    } catch (err: any) {
      setConfigError(err?.message || 'Failed to load Easy Apply setup.');
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  useEffect(() => {
    loadInitialState();
    chrome.storage.local
      .get(['easy_apply_post_submit_choice', 'easy_apply_submit_mode'])
      .then((res) => {
        setSavedPostSubmitPref(res.easy_apply_post_submit_choice || null);
        if (res.easy_apply_submit_mode === 'manual' || res.easy_apply_submit_mode === 'auto') {
          setSubmitMode(res.easy_apply_submit_mode);
        }
      })
      .catch(() => {});

    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes.easy_apply_status?.newValue) {
        setRunStatus(changes.easy_apply_status.newValue);
      }
    };
    chrome.storage.onChanged.addListener(handleStorageChange);

    const poll = setInterval(async () => {
      try {
        const resp = await chrome.runtime.sendMessage({ action: 'EASY_APPLY_GET_STATUS' });
        if (resp) {
          setOnLinkedInJobs(Boolean(resp.onLinkedInJobs));
          if (resp.runStatus) setRunStatus(resp.runStatus);
        }
      } catch {}
    }, 2000);

    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange);
      clearInterval(poll);
    };
  }, [loadInitialState]);

  // Seed quick-answer state whenever blocked questions appear
  useEffect(() => {
    if (runStatus?.blockedQuestions?.length) {
      setRuleAnswers((prev) => {
        const next = { ...prev };
        for (const q of runStatus.blockedQuestions) {
          if (!next[q.key]) {
            next[q.key] = {
              keyword: q.suggestedKeyword || q.label,
              answer: '',
            };
          }
        }
        return next;
      });
    }
  }, [runStatus?.blockedQuestions]);

  const handleSetSubmitMode = async (mode: 'auto' | 'manual') => {
    setSubmitMode(mode);
    await chrome.storage.local.set({ easy_apply_submit_mode: mode });
    if (bundle?.profile?.stopBeforeSubmit) {
      try {
        const resp = await chrome.runtime.sendMessage({
          action: 'EASY_APPLY_UPDATE_CONFIG',
          payload: { stopBeforeSubmit: false },
        });
        if (resp?.profile) {
          setBundle((prev) => (prev ? { ...prev, profile: resp.profile } : prev));
        }
      } catch {}
    }
    if (onLinkedInJobs) {
      try {
        const resp = await chrome.runtime.sendMessage({
          action: 'EASY_APPLY_SET_SUBMIT_MODE',
          submitMode: mode,
        });
        if (resp?.runStatus) setRunStatus(resp.runStatus);
      } catch {}
    }
  };

  const handleOpenLinkedInSearch = async () => {
    setActionBusy(true);
    try {
      await chrome.runtime.sendMessage({
        action: 'EASY_APPLY_OPEN_SEARCH',
        profile: bundle?.profile,
        overrideRole,
        overrideLocation,
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleStart = async () => {
    setActionBusy(true);
    setConfigError(null);
    try {
      const resp = await chrome.runtime.sendMessage({
        action: 'EASY_APPLY_START',
        options: { useCurrentPage: true, overrideRole, overrideLocation, submitMode },
      });
      if (resp?.error) throw new Error(resp.error);
      if (resp?.runStatus) setRunStatus(resp.runStatus);
    } catch (err: any) {
      setConfigError(err?.message || 'Could not start Easy Apply.');
    } finally {
      setActionBusy(false);
    }
  };

  const handlePause = async () => {
    const resp = await chrome.runtime.sendMessage({ action: 'EASY_APPLY_PAUSE' });
    if (resp?.runStatus) setRunStatus(resp.runStatus);
  };

  const handleResume = async () => {
    const resp = await chrome.runtime.sendMessage({ action: 'EASY_APPLY_RESUME' });
    if (resp?.runStatus) setRunStatus(resp.runStatus);
  };

  const handleStop = async () => {
    const resp = await chrome.runtime.sendMessage({ action: 'EASY_APPLY_STOP' });
    if (resp?.runStatus) setRunStatus(resp.runStatus);
  };

  const handleSaveAllRulesAndResume = async () => {
    if (!runStatus?.blockedQuestions?.length) return;
    const toSave = runStatus.blockedQuestions
      .map((q) => ({ q, entry: ruleAnswers[q.key] }))
      .filter(({ entry }) => entry?.keyword?.trim() && entry?.answer?.trim());
    if (toSave.length === 0) return;

    setSavingRule(true);
    try {
      const savedRules: EasyApplyRule[] = [];
      for (const { q, entry } of toSave) {
        const saved = await chrome.runtime.sendMessage({
          action: 'EASY_APPLY_SAVE_RULE',
          payload: {
            keywordPattern: entry.keyword.trim(),
            matchType: 'contains',
            fieldType: q.fieldType,
            answer: entry.answer.trim(),
            priority: 10,
          },
        });
        if (saved && !saved.error) {
          savedRules.push(saved);
        }
      }
      if (savedRules.length > 0) {
        const savedIds = new Set(savedRules.map((r) => r.id));
        setBundle((prev) =>
          prev
            ? { ...prev, rules: [...savedRules, ...prev.rules.filter((r) => !savedIds.has(r.id))] }
            : prev
        );
      }
      const resp = await chrome.runtime.sendMessage({
        action: 'EASY_APPLY_RELOAD_AND_RESUME',
        rules: savedRules,
      });
      if (resp?.runStatus) setRunStatus(resp.runStatus);
    } finally {
      setSavingRule(false);
    }
  };

  const handleSkipBlockedJob = async () => {
    const resp = await chrome.runtime.sendMessage({ action: 'EASY_APPLY_SKIP_BLOCKED' });
    if (resp?.runStatus) setRunStatus(resp.runStatus);
  };

  const handleSuggestAnswer = async (q: UnansweredQuestionInfo) => {
    setSuggestingAnswerKey(q.key);
    try {
      const resp = await chrome.runtime.sendMessage({
        action: 'EASY_APPLY_SUGGEST_ANSWER',
        payload: {
          question: q.label,
          fieldType: q.fieldType,
          options: q.options,
          section: q.section,
        },
      });
      if (resp?.suggestedAnswer) {
        setRuleAnswers((prev) => ({
          ...prev,
          [q.key]: {
            keyword: prev[q.key]?.keyword || q.suggestedKeyword || q.label,
            answer: resp.suggestedAnswer,
          },
        }));
      }
    } finally {
      setSuggestingAnswerKey(null);
    }
  };

  const handlePostSubmitChoice = async (choice: 'no_thanks' | 'get_started') => {
    if (rememberPostSubmit) {
      await chrome.storage.local.set({ easy_apply_post_submit_choice: choice });
      setSavedPostSubmitPref(choice);
    }
    const resp = await chrome.runtime.sendMessage({
      action: 'EASY_APPLY_POST_SUBMIT_CHOICE',
      choice,
    });
    if (resp?.runStatus) setRunStatus(resp.runStatus);
  };

  const handleManualSubmitChoice = async (choice: 'submit' | 'already_submitted' | 'discard') => {
    const resp = await chrome.runtime.sendMessage({
      action: 'EASY_APPLY_MANUAL_SUBMIT_CHOICE',
      choice,
    });
    if (resp?.runStatus) setRunStatus(resp.runStatus);
  };

  const handleClearPostSubmitPref = async () => {
    await chrome.storage.local.remove('easy_apply_post_submit_choice');
    setSavedPostSubmitPref(null);
  };

  if (loadingConfig) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <Loader2 className="w-6 h-6 text-violet-400 animate-spin mb-2.5" />
        <p className="text-xs text-zinc-400">Loading your Easy Apply rules & profile...</p>
      </div>
    );
  }

  const profile = bundle?.profile;
  const activeResume = bundle?.resumes?.find((r) => r.id === profile?.defaultResumeId);
  const isRunning = runStatus?.state === 'RUNNING';
  const isPaused = runStatus?.state === 'PAUSED';
  const needsInput = runStatus?.state === 'NEEDS_INPUT';
  const appliedToday = runStatus?.appliedTodayCount ?? bundle?.quota?.appliedTodayCount ?? 0;
  const dailyLimit = profile?.dailyLimit ?? 25;

  const handleProfileUpdated = (updatedProfile: EasyApplyProfile) => {
    setBundle((prev) => (prev ? { ...prev, profile: updatedProfile } : prev));
    if (updatedProfile.searchTerms?.length && !updatedProfile.searchTerms.includes(overrideRole)) {
      setOverrideRole(updatedProfile.searchTerms[0]);
    }
    if (updatedProfile.searchLocation !== undefined) {
      setOverrideLocation(updatedProfile.searchLocation);
    }
  };

  const handleRulesUpdated = (updatedRules: EasyApplyRule[]) => {
    setBundle((prev) => (prev ? { ...prev, rules: updatedRules } : prev));
  };

  return (
    <div className="p-3.5 space-y-3 text-zinc-200 font-sans">
      {/* ─── Mode Switch: Runner vs Edit Setup & Rules ─── */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
        <button
          type="button"
          onClick={() => setPanelMode('runner')}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            panelMode === 'runner'
              ? 'bg-zinc-800 text-white border border-zinc-700'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Play className="w-3 h-3" />
          Apply Runner
        </button>
        <button
          type="button"
          onClick={() => setPanelMode('settings')}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            panelMode === 'settings'
              ? 'bg-violet-600 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <SlidersHorizontal className="w-3 h-3" />
          Edit Roles &amp; Settings
        </button>
      </div>

      {configError && (
        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[11px] flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{configError}</span>
        </div>
      )}

      {panelMode === 'settings' && bundle ? (
        <EasyApplySettingsEditor
          bundle={bundle}
          disabled={isRunning}
          onProfileUpdated={handleProfileUpdated}
          onRulesUpdated={handleRulesUpdated}
        />
      ) : (
        <>
          {/* ─── Readiness & Quota Card ─── */}
      <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-500/25 flex items-center justify-center">
              <Briefcase className="w-3.5 h-3.5 text-violet-400" />
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-100">Rule-Based Easy Apply</p>
              <p className="text-[10px] text-zinc-400">
                {profile?.yearsOfExperience ?? 0} yrs exp · {bundle?.rules?.length ?? 0} Q&A rules
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-800 border border-zinc-700 text-zinc-300">
            {appliedToday} / {dailyLimit} today
          </span>
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800/80 text-[11px] gap-2">
          <span className="flex items-center gap-1.5 text-zinc-400 truncate max-w-[140px]">
            <FileText className="w-3 h-3 text-zinc-500 shrink-0" />
            <span className="truncate">
              {profile?.linkedInResumeName
                ? `${profile.linkedInResumeName}${profile.linkedInResumeDate ? ` (${profile.linkedInResumeDate})` : ''}`
                : activeResume?.name || 'LinkedIn saved resume'}
            </span>
          </span>

          <div className="inline-flex rounded-lg bg-zinc-950 border border-zinc-800 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSetSubmitMode('auto')}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                submitMode === 'auto' && !profile?.stopBeforeSubmit
                  ? 'bg-emerald-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Automatically click Submit application on the final step"
            >
              Auto Submit
            </button>
            <button
              type="button"
              onClick={() => handleSetSubmitMode('manual')}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                submitMode === 'manual' && !profile?.stopBeforeSubmit
                  ? 'bg-amber-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Pause right before final Submit so you can review and submit manually"
            >
              Manual Submit
            </button>
          </div>
        </div>

        {profile?.stopBeforeSubmit && (
          <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[10px] text-amber-300">
            <span>Dry Run is ON (discards before submit)</span>
            <button
              type="button"
              onClick={() => handleSetSubmitMode(submitMode)}
              className="underline font-semibold cursor-pointer"
            >
              Enable {submitMode === 'manual' ? 'Manual' : 'Auto'} Submit
            </button>
          </div>
        )}
      </div>

      {/* ─── Quick Search Bar ─── */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <Search className="w-3 h-3 text-zinc-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={overrideRole}
              onChange={(e) => setOverrideRole(e.target.value)}
              placeholder="Role (e.g. React Dev)"
              className="w-full pl-7 pr-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
            />
          </div>
          <div className="relative">
            <MapPin className="w-3 h-3 text-zinc-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={overrideLocation}
              onChange={(e) => setOverrideLocation(e.target.value)}
              placeholder="Location (e.g. Remote)"
              className="w-full pl-7 pr-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <button
          onClick={handleOpenLinkedInSearch}
          disabled={actionBusy}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-medium text-zinc-200 transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3 h-3 text-violet-400" />
          Open Filtered LinkedIn Jobs Search
        </button>

        {profile?.searchTerms && profile.searchTerms.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {profile.searchTerms.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setOverrideRole(role)}
                className={`px-2 py-0.5 rounded-md text-[10px] border cursor-pointer transition-colors ${
                  overrideRole === role
                    ? 'bg-violet-600/25 border-violet-500 text-violet-200'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ─── Runner Controls ─── */}
      {!onLinkedInJobs ? (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-[11px] space-y-1.5">
          <p className="font-medium">Not on a LinkedIn Jobs page</p>
          <p className="text-[10px] text-amber-300/80">
            Click <strong>Open Filtered LinkedIn Jobs Search</strong> above (or navigate to{' '}
            <code className="text-amber-200">linkedin.com/jobs/search</code>) to start applying.
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          {!isRunning && !isPaused && !needsInput && (
            <button
              onClick={handleStart}
              disabled={actionBusy}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-all cursor-pointer shadow-lg shadow-violet-600/20"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {profile?.stopBeforeSubmit
                ? 'Start Dry Run'
                : submitMode === 'manual'
                ? 'Start (Manual Submit)'
                : 'Start (Auto Submit)'}
            </button>
          )}

          {isRunning && (
            <button
              onClick={handlePause}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-all cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              Pause
            </button>
          )}

          {isPaused && (
            <button
              onClick={handleResume}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Resume
            </button>
          )}

          {(isRunning || isPaused || needsInput) && (
            <button
              onClick={handleStop}
              className="flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-all cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          )}
        </div>
      )}

      {/* ─── Manual Submit Confirmation Prompt ─── */}
      {needsInput && runStatus?.manualSubmitPrompt ? (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Ready for Manual Submit
            </span>
            {runStatus.manualSubmitPrompt.jobUrl && (
              <a
                href={runStatus.manualSubmitPrompt.jobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] text-amber-200 hover:underline"
              >
                Open Job <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-zinc-950/70 border border-zinc-800 text-[10px] text-zinc-300 space-y-0.5">
            <div>
              <strong className="text-zinc-100">{runStatus.manualSubmitPrompt.title}</strong>{' '}
              <span className="text-zinc-500">at</span>{' '}
              <strong className="text-amber-200">{runStatus.manualSubmitPrompt.company}</strong>
            </div>
            {(runStatus.manualSubmitPrompt.workLocation || runStatus.manualSubmitPrompt.workStyle) && (
              <div className="text-zinc-400">
                {[runStatus.manualSubmitPrompt.workLocation, runStatus.manualSubmitPrompt.workStyle]
                  .filter((v) => v && v !== 'Unknown')
                  .join(' · ')}
              </div>
            )}
            {runStatus.manualSubmitPrompt.resumeUsed && (
              <div className="text-zinc-400">
                Resume: {runStatus.manualSubmitPrompt.resumeUsed}
              </div>
            )}
          </div>

          {runStatus.manualSubmitPrompt.jobDescription ? (
            <div className="rounded-lg bg-zinc-950/90 border border-zinc-800 overflow-hidden">
              <div className="px-2.5 py-1.5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/70">
                <span className="text-[10px] font-semibold text-zinc-200">
                  Full Job Description
                </span>
                <button
                  type="button"
                  onClick={() => setJdExpanded((v) => !v)}
                  className="text-[10px] text-violet-400 hover:underline cursor-pointer"
                >
                  {jdExpanded ? 'Compact View' : 'Expand Full'}
                </button>
              </div>
              <div
                className={`p-2.5 text-[11px] leading-relaxed text-zinc-300 whitespace-pre-line overflow-y-auto ${
                  jdExpanded ? 'max-h-[420px]' : 'max-h-52'
                }`}
              >
                {runStatus.manualSubmitPrompt.jobDescription}
              </div>
            </div>
          ) : (
            <div className="px-2.5 py-1.5 rounded-lg bg-zinc-950/50 border border-zinc-800 text-[10px] text-zinc-500">
              Job description text was not captured from this LinkedIn layout.
            </div>
          )}

          <p className="text-[10px] text-zinc-300 leading-snug">
            Review the application &amp; job description, then click <strong>Submit &amp; Next</strong> (or click Submit on LinkedIn and press <strong>Already Submitted</strong>).
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleManualSubmitChoice('submit')}
              className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
            >
              Submit &amp; Next
            </button>
            <button
              type="button"
              onClick={() => handleManualSubmitChoice('already_submitted')}
              className="py-1.5 px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-100 text-[11px] font-semibold cursor-pointer"
            >
              Already Submitted
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleManualSubmitChoice('discard')}
            className="w-full py-1 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-[10px] font-medium cursor-pointer"
          >
            Discard &amp; Skip Job
          </button>
        </div>
      ) : null}

      {/* ─── Post-Submit #OpenToWork Prompt ("No thanks" / "Get started") ─── */}
      {needsInput && runStatus?.postSubmitPrompt ? (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Sent to {runStatus.postSubmitPrompt.company}!
            </span>
          </div>
          <p className="text-[11px] text-zinc-200 leading-snug">
            LinkedIn asks: <strong>Show recruiters that you&apos;re open to work?</strong> Choose which button to click:
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handlePostSubmitChoice('no_thanks')}
              className="py-1.5 px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-100 text-[11px] font-semibold cursor-pointer"
            >
              No thanks
            </button>
            <button
              onClick={() => handlePostSubmitChoice('get_started')}
              className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
            >
              Get started
            </button>
          </div>
          <label className="flex items-center gap-1.5 text-[10px] text-zinc-400 cursor-pointer">
            <input
              type="checkbox"
              checked={rememberPostSubmit}
              onChange={(e) => setRememberPostSubmit(e.target.checked)}
              className="rounded accent-emerald-500"
            />
            Remember this choice for future applications
          </label>
        </div>
      ) : null}

      {savedPostSubmitPref && (
        <div className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-between text-[10px] text-zinc-400">
          <span>
            Post-submit auto-click: <strong className="text-zinc-200">{savedPostSubmitPref === 'no_thanks' ? 'No thanks' : 'Get started'}</strong>
          </span>
          <button
            onClick={handleClearPostSubmitPref}
            className="text-violet-400 hover:underline cursor-pointer"
          >
            Ask me every time
          </button>
        </div>
      )}

      {/* ─── Blocked Question Inline Rule Builder ─── */}
      {needsInput && runStatus?.blockedQuestions?.length ? (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              {runStatus.blockedQuestions.length === 1
                ? 'Question Needs Your Answer'
                : `${runStatus.blockedQuestions.length} Questions Need Your Answer`}
            </span>
            <button
              onClick={handleSkipBlockedJob}
              className="text-[10px] text-zinc-300 hover:text-white flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 cursor-pointer shrink-0"
              title="Skip only this job and continue to the next job"
            >
              <SkipForward className="w-3 h-3" /> Skip This Job
            </button>
          </div>

          {(runStatus.currentJobTitle || runStatus.currentCompany) && (
            <div className="px-2.5 py-1.5 rounded-lg bg-zinc-950/70 border border-zinc-800 text-[10px] text-zinc-300">
              <span className="text-zinc-500">Applying to: </span>
              <strong className="text-zinc-100">{runStatus.currentJobTitle}</strong>
              {runStatus.currentCompany ? (
                <>
                  {' '}
                  <span className="text-zinc-500">at</span>{' '}
                  <strong className="text-amber-200">{runStatus.currentCompany}</strong>
                </>
              ) : null}
            </div>
          )}

          <div className="space-y-3 max-h-80 overflow-y-auto pr-0.5">
            {runStatus.blockedQuestions.map((q, idx) => {
              const draft = ruleAnswers[q.key] || { keyword: q.suggestedKeyword, answer: '' };
              return (
                <div
                  key={q.key}
                  className={`space-y-2 ${idx > 0 ? 'pt-2.5 border-t border-amber-500/20' : ''}`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[9px] uppercase tracking-wider text-zinc-300 font-semibold">
                      {q.fieldType}
                    </span>
                    {q.section ? (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/25 text-[9px] text-amber-200">
                        Section: {q.section}
                      </span>
                    ) : null}
                  </div>

                  <p className="text-[11px] text-zinc-100 font-medium leading-snug">
                    {runStatus.blockedQuestions.length > 1 ? `${idx + 1}. ` : 'Question: '}
                    &ldquo;{q.label}&rdquo;
                  </p>

                  {q.placeholder && (
                    <p className="text-[10px] text-zinc-400">Placeholder hint: {q.placeholder}</p>
                  )}
                  {q.errorText && <p className="text-[10px] text-amber-300/90">{q.errorText}</p>}

                  {q.options && q.options.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {q.options
                        .filter((o) => o && o.toLowerCase() !== 'select an option')
                        .slice(0, 6)
                        .map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setRuleAnswers((prev) => ({
                                ...prev,
                                [q.key]: { ...draft, answer: opt },
                              }))
                            }
                            className={`px-2 py-0.5 rounded-md text-[10px] border cursor-pointer ${
                              draft.answer === opt
                                ? 'bg-violet-600 border-violet-500 text-white'
                                : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                    </div>
                  ) : null}

                  <div>
                    <label className="block text-[9px] text-zinc-400 mb-0.5">
                      Match Keyword (saved as rule for future jobs):
                    </label>
                    <input
                      type="text"
                      value={draft.keyword}
                      onChange={(e) =>
                        setRuleAnswers((prev) => ({
                          ...prev,
                          [q.key]: { ...draft, keyword: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-300 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="block text-[9px] text-zinc-400">Your Answer:</label>
                      <button
                        type="button"
                        onClick={() => handleSuggestAnswer(q)}
                        disabled={suggestingAnswerKey === q.key}
                        className="text-[9px] text-violet-400 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {suggestingAnswerKey === q.key ? 'Suggesting...' : 'Suggest Answer'}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={draft.answer}
                      onChange={(e) =>
                        setRuleAnswers((prev) => ({
                          ...prev,
                          [q.key]: { ...draft, answer: e.target.value },
                        }))
                      }
                      placeholder="Type exact answer for this question"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-[11px] text-zinc-100 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={handleSaveAllRulesAndResume}
            disabled={
              savingRule ||
              !runStatus.blockedQuestions.some((q) => {
                const entry = ruleAnswers[q.key];
                return entry?.answer?.trim() && entry?.keyword?.trim();
              })
            }
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
          >
            <Save className="w-3 h-3" />
            {savingRule
              ? 'Saving...'
              : runStatus.blockedQuestions.length > 1
              ? 'Save Rules & Resume'
              : 'Save Rule & Resume'}
          </button>
        </div>
      ) : null}

      {/* ─── Live Progress Feed ─── */}
      {runStatus && runStatus.state !== 'IDLE' && (
        <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
              {isRunning ? (
                <Loader2 className="w-3 h-3 text-violet-400 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              )}
              {runStatus.state}
            </span>
            <span className="text-[10px] text-zinc-400">{runStatus.currentStep || ''}</span>
          </div>

          {runStatus.currentJobTitle && (
            <p className="text-[11px] text-zinc-300 truncate">
              <span className="font-medium text-zinc-100">{runStatus.currentJobTitle}</span> ·{' '}
              {runStatus.currentCompany}
            </p>
          )}

          <p className="text-[10px] text-zinc-400 leading-relaxed">{runStatus.lastMessage}</p>

          <div className="grid grid-cols-4 gap-1.5 pt-1.5 border-t border-zinc-800/80 text-center">
            <div className="p-1.5 rounded-lg bg-emerald-500/10">
              <div className="text-xs font-bold text-emerald-400">{runStatus.appliedCount}</div>
              <div className="text-[9px] text-zinc-400">Applied</div>
            </div>
            <div className="p-1.5 rounded-lg bg-amber-500/10">
              <div className="text-xs font-bold text-amber-400">{runStatus.dryRunCount}</div>
              <div className="text-[9px] text-zinc-400">Dry Run</div>
            </div>
            <div className="p-1.5 rounded-lg bg-zinc-800/80">
              <div className="text-xs font-bold text-zinc-300">{runStatus.skippedCount}</div>
              <div className="text-[9px] text-zinc-400">Skipped</div>
            </div>
            <div className="p-1.5 rounded-lg bg-rose-500/10">
              <div className="text-xs font-bold text-rose-400">{runStatus.failedCount}</div>
              <div className="text-[9px] text-zinc-400">Failed</div>
            </div>
          </div>

          {runStatus.recentEvents && runStatus.recentEvents.length > 0 && (
            <div className="pt-2 border-t border-zinc-800/80 space-y-1">
              <p className="text-[9px] uppercase tracking-wider text-zinc-500 font-semibold">
                Recent Decisions
              </p>
              <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                {runStatus.recentEvents.map((ev, idx) => (
                  <div
                    key={`${ev.title}-${idx}`}
                    className="text-[10px] leading-tight px-2 py-1 rounded bg-zinc-950/70 border border-zinc-800/80"
                  >
                    <span
                      className={`font-semibold ${
                        ev.outcome === 'APPLIED'
                          ? 'text-emerald-400'
                          : ev.outcome === 'SKIPPED'
                          ? 'text-zinc-300'
                          : ev.outcome === 'DRY_RUN'
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      [{ev.outcome}]
                    </span>{' '}
                    <span className="text-zinc-200">{ev.title}</span>
                    {ev.reason && (
                      <span className="text-zinc-500 block truncate">{ev.reason}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
        </>
      )}

      {/* ─── Dashboard Link ─── */}
      <div className="pt-1 text-center">
        <a
          href="https://outreach.aditya07.me/easy-apply"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-violet-400 transition-colors"
        >
          Configure Profile, Filters & Q&A Rules in Dashboard
          <ExternalLink className="w-2.5 h-2.5" />
        </a>
      </div>
    </div>
  );
};
