import {
  LINKEDIN_SELECTORS,
  discoverJobCards,
  extractJobIdFromElement,
  extractJobIdFromString,
  extractSectionText,
  findButtonByText,
  findEasyApplyModal,
  findEasyApplyTrigger,
  findJobDetailsPane,
  isElementDisplayed,
  queryFirstDisplayed,
} from './selectors';
import { evaluateJobCardSkip, evaluateJobDetailsSkip } from './filters';
import {
  areQuestionsStalled,
  cleanQuestionLabelText,
  isNonLabelUiNoise,
  solveQuestionDeterministically,
  suggestKeywordForLabel,
} from './questionSolver';
import {
  discardEasyApplyModal,
  humanPause,
  humanTypeReactInput,
  randomBetween,
  scrollIntoViewClean,
  selectNativeOption,
  sleep,
  waitForCondition,
} from './domActions';
import { handleModalResumeSelection } from './resumeHandler';
import type {
  AnsweredQuestionRecord,
  EasyApplyConfigBundle,
  EasyApplyProfile,
  EasyApplyRule,
  EasyApplyRunEvent,
  EasyApplyRunStatus,
  QuestionDescriptor,
  ResumeSummary,
  UnansweredQuestionInfo,
} from './types';

function parseCardMetadataFromText(card: HTMLElement): {
  title: string;
  company: string;
  workLocation: string;
  workStyle: string;
} {
  // 1. Classic selectors first
  const titleLink = card.querySelector<HTMLElement>(LINKEDIN_SELECTORS.jobCardTitleLink);
  const subtitleEl = card.querySelector<HTMLElement>(LINKEDIN_SELECTORS.jobCardSubtitle);
  const locationEl = card.querySelector<HTMLElement>(LINKEDIN_SELECTORS.jobCardLocation);

  let title = '';
  let company = '';
  let rawLoc = '';

  if (titleLink && subtitleEl) {
    title = (titleLink.getAttribute('aria-label') || titleLink.textContent || '')
      .split('\n')[0]
      .replace(/ with verification$/i, '')
      .trim();
    company = (subtitleEl.textContent || '').trim();
    rawLoc = (locationEl?.textContent || '').trim();
  } else {
    // 2. 2026 SDUI card text structure:
    // Deduplicate doubled title lines ("Software Engineer (Verified job)" + "Software Engineer")
    const rawLines = (card.innerText || card.textContent || '')
      .split('\n')
      .map((l) =>
        l
          .replace(/^Selected,\s*/i, '')
          .replace(/\s*\(Verified job\)\s*/gi, '')
          .replace(/\s+/g, ' ')
          .trim()
      )
      .filter((l) => l && l !== '·' && !/^promoted$/i.test(l) && !/^verified job$/i.test(l));

    const lines: string[] = [];
    for (const line of rawLines) {
      let clean = line;
      if (clean.length >= 6 && clean.length % 2 === 0) {
        const half = clean.slice(0, clean.length / 2);
        if (half === clean.slice(clean.length / 2)) clean = half;
      }
      if (lines[lines.length - 1]?.toLowerCase() !== clean.toLowerCase()) {
        lines.push(clean);
      }
    }

    title = lines[0] || '';
    company = lines[1] || 'Unknown';
    rawLoc =
      lines.find(
        (l, idx) =>
          idx >= 2 &&
          !/^posted\s+/i.test(l) &&
          !/^viewed$/i.test(l) &&
          !/^easy apply$/i.test(l) &&
          !/applicant/i.test(l) &&
          !/connection works here/i.test(l) &&
          !/school alumni/i.test(l)
      ) || 'Unknown';
  }

  let workLocation = rawLoc || 'Unknown';
  let workStyle = 'Unknown';
  const parenStart = workLocation.lastIndexOf('(');
  const parenEnd = workLocation.lastIndexOf(')');
  if (parenStart !== -1 && parenEnd > parenStart) {
    workStyle = workLocation.slice(parenStart + 1, parenEnd).trim();
    workLocation = workLocation.slice(0, parenStart).trim();
  }

  return {
    title: title || 'Unknown Role',
    company: company || 'Unknown',
    workLocation: workLocation || 'Unknown',
    workStyle,
  };
}

function findSectionHeadingForContainer(container: Element, modal: Element): string {
  let cur: Element | null = container;
  for (let i = 0; i < 6 && cur && cur !== modal; i++) {
    const heading = cur.querySelector('h3, h4, legend');
    if (heading && !container.contains(heading)) {
      const txt = (heading.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt && txt.length <= 80) return txt;
    }
    let prev = cur.previousElementSibling;
    while (prev) {
      if (/^h[2-4]$/i.test(prev.tagName)) {
        const txt = (prev.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt && txt.length <= 80) return txt;
      }
      const innerH = prev.querySelector('h3, h4');
      if (innerH) {
        const txt = (innerH.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt && txt.length <= 80) return txt;
      }
      prev = prev.previousElementSibling;
    }
    cur = cur.parentElement;
  }
  return '';
}

function readLabelElementText(el: Element | null | undefined): { clean: string; raw: string } {
  if (!el) return { clean: '', raw: '' };
  const raw = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (!raw || isNonLabelUiNoise(raw)) {
    return { clean: '', raw };
  }

  // Prefer explicit aria-hidden or non-visually-hidden visible span when LinkedIn pairs
  // a question span with `<span class="visually-hidden">Required</span>`
  const visibleParts: string[] = [];
  for (const child of Array.from(el.children)) {
    if (child.classList?.contains('visually-hidden')) continue;
    const part = (child.textContent || '').replace(/\s+/g, ' ').trim();
    if (part && !isNonLabelUiNoise(part)) {
      visibleParts.push(part);
    }
  }
  const preferred = visibleParts.length > 0 ? visibleParts.join(' ') : raw;
  const cleaned = cleanQuestionLabelText(preferred) || cleanQuestionLabelText(raw);
  return {
    clean: isNonLabelUiNoise(cleaned) ? '' : cleaned,
    raw,
  };
}

function extractControlLabelAndRequired(
  control: Element,
  container: Element,
  modal: Element,
  errorText: string
): { label: string; required: boolean } {
  const candidates: Array<{ clean: string; raw: string }> = [];
  const doc = control.ownerDocument || document;

  // 1. Explicit <label for="..."> anywhere inside modal or document
  if (control instanceof HTMLElement && control.id) {
    const escaped = CSS.escape(control.id);
    const lbl =
      modal.querySelector(`label[for="${escaped}"]`) ||
      doc.querySelector(`label[for="${escaped}"]`);
    if (lbl) candidates.push(readLabelElementText(lbl));
  }

  // 2. aria-labelledby references
  const labelledBy = (control.getAttribute('aria-labelledby') || '').trim();
  if (labelledBy) {
    const parts: string[] = [];
    for (const id of labelledBy.split(/\s+/)) {
      if (!id) continue;
      const ref =
        modal.querySelector(`#${CSS.escape(id)}`) ||
        doc.getElementById(id);
      if (ref) {
        const res = readLabelElementText(ref);
        if (res.clean) parts.push(res.clean);
      }
    }
    if (parts.length > 0) {
      const joined = cleanQuestionLabelText(parts.join(' '));
      if (joined && !isNonLabelUiNoise(joined)) {
        candidates.push({ clean: joined, raw: parts.join(' ') });
      }
    }
  }

  // 3. Direct aria-label on control
  const ariaLabel = (control.getAttribute('aria-label') || '').trim();
  if (ariaLabel && !isNonLabelUiNoise(ariaLabel)) {
    candidates.push({ clean: cleanQuestionLabelText(ariaLabel), raw: ariaLabel });
  }

  // 4. <label> or <legend> directly inside the field container
  for (const el of Array.from(container.querySelectorAll('label, legend'))) {
    // Skip labels belonging to individual radio/checkbox choices unless el is wrapping only title
    const forId = el.getAttribute('for');
    if (forId && control instanceof HTMLElement && control.id && forId !== control.id && container.querySelectorAll('input[type="radio"], input[type="checkbox"]').length > 1) {
      continue;
    }
    candidates.push(readLabelElementText(el));
  }

  // 5. Walk up up to 4 ancestor wrappers inside modal (for 2026 SDUI fields where <label>/<p> sits above parentElement.parentElement)
  let walk: Element | null = control.parentElement;
  for (let depth = 0; depth < 4 && walk && walk !== modal && walk.tagName.toLowerCase() !== 'form'; depth++) {
    const controlCount = walk.querySelectorAll(
      "select, input:not([type='hidden']):not([type='radio']):not([type='checkbox']), textarea"
    ).length;
    if (controlCount > 1) break;

    for (const el of Array.from(walk.querySelectorAll('label, legend, p, h3, h4, span'))) {
      if (el.contains(control)) continue;
      if (el.classList?.contains('artdeco-inline-feedback__message')) continue;
      const res = readLabelElementText(el);
      if (res.clean && res.clean.length >= 2 && res.clean.length <= 220) {
        candidates.push(res);
        break;
      }
    }
    walk = walk.parentElement;
  }

  // 6. Placeholder attribute fallback
  const placeholder = (control.getAttribute('placeholder') || '').trim();
  if (placeholder && !isNonLabelUiNoise(placeholder)) {
    candidates.push({ clean: cleanQuestionLabelText(placeholder), raw: placeholder });
  }

  const best = candidates.find((c) => Boolean(c.clean));
  const rawCombined = candidates.map((c) => c.raw).join(' ');
  const isReqAttr =
    (control as HTMLInputElement).required === true ||
    control.getAttribute('aria-required') === 'true';
  const required =
    isReqAttr ||
    rawCombined.includes('*') ||
    /\brequired\b/i.test(rawCombined) ||
    Boolean(errorText);

  return {
    label: best?.clean || 'Unknown',
    required,
  };
}

function getModalQuestions(modal: Element): Array<{
  container: Element;
  descriptor: QuestionDescriptor;
  control: HTMLElement;
  radioInputs?: HTMLInputElement[];
  radioLabels?: HTMLElement[];
}> {
  const containers: Element[] = Array.from(modal.querySelectorAll(LINKEDIN_SELECTORS.formElement));
  const seenContainers = new Set<Element>(containers);

  // Also collect any controls not wrapped by `[data-test-form-element]` (2026 SDUI modals or mixed forms)
  const rawControls = (modal.querySelector('form') || modal).querySelectorAll(
    "select, fieldset, input[type='text'], input[type='number'], input[type='tel'], input[type='email'], input:not([type]), textarea, input[type='checkbox']"
  );
  for (const ctrl of rawControls) {
    if (ctrl instanceof HTMLInputElement && (ctrl.id === 'follow-company-checkbox' || ctrl.type === 'file')) continue;
    if ((ctrl as HTMLInputElement).disabled || (ctrl as HTMLInputElement).readOnly) continue;
    if (ctrl.getAttribute('role') === 'switch') continue;
    if (ctrl.closest('[data-test-form-element]')) continue;
    const box =
      ctrl.closest('fieldset, .fb-dash-form-element, .jobs-easy-apply-form-section__grouping, [data-test-single-line-text-form-component]') ||
      ctrl.parentElement?.parentElement ||
      ctrl.parentElement;
    if (box && !seenContainers.has(box)) {
      seenContainers.add(box);
      containers.push(box);
    }
  }

  const seenControls = new Set<Element>();
  const parsed: Array<{
    container: Element;
    descriptor: QuestionDescriptor;
    control: HTMLElement;
    radioInputs?: HTMLInputElement[];
    radioLabels?: HTMLElement[];
  }> = [];

  for (const container of containers) {
    // Never treat the Resume selection card list as an ordinary form question
    const containerText = (container.textContent || '').toLowerCase();
    const hasNonResumeInput = container.querySelector("select, input[type='text'], input[type='number'], input[type='tel'], input[type='email'], input:not([type]), textarea") !== null;
    if (
      container.querySelector(LINKEDIN_SELECTORS.resumeCard) !== null ||
      container.querySelector("input[type='file']") !== null ||
      (!hasNonResumeInput && containerText.includes('select or upload a resume'))
    ) {
      continue;
    }

    const errorEl = container.querySelector(LINKEDIN_SELECTORS.inlineError);
    const errorText = errorEl?.textContent?.replace(/\s+/g, ' ').trim() || '';
    const section = findSectionHeadingForContainer(container, modal);

    const select = container.querySelector<HTMLSelectElement>('select');
    if (select && isElementDisplayed(select) && !seenControls.has(select)) {
      seenControls.add(select);
      const { label, required } = extractControlLabelAndRequired(select, container, modal, errorText);
      const options = Array.from(select.options).map((o) => o.text.trim());
      const currentValue = select.options[select.selectedIndex]?.text.trim() || '';
      parsed.push({
        container,
        control: select,
        descriptor: {
          label,
          section,
          fieldType: 'select',
          options,
          currentValue,
          required,
          errorText,
        },
      });
      continue;
    }

    const radioFieldset =
      container.querySelector(LINKEDIN_SELECTORS.radioFieldset) ||
      (container.tagName.toLowerCase() === 'fieldset' && container.querySelector('input[type="radio"]')
        ? container
        : container.querySelector('fieldset:has(input[type="radio"])'));
    if (radioFieldset && !seenControls.has(radioFieldset)) {
      seenControls.add(radioFieldset);
      const titleEl =
        radioFieldset.querySelector(LINKEDIN_SELECTORS.radioTitle) ||
        radioFieldset.querySelector('legend');
      const titleInfo = readLabelElementText(titleEl);
      const fallbackInfo = titleInfo.clean
        ? { label: titleInfo.clean, required: titleInfo.raw.includes('*') || /\brequired\b/i.test(titleInfo.raw) }
        : extractControlLabelAndRequired(radioFieldset, container, modal, errorText);
      const radioInputs = Array.from(radioFieldset.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
      const radioLabels: HTMLElement[] = [];
      const options: string[] = [];
      let currentValue = '';

      for (const input of radioInputs) {
        const lbl = radioFieldset.querySelector<HTMLElement>(`label[for="${CSS.escape(input.id)}"]`);
        const optText = (lbl?.textContent || input.value || '').replace(/\s+/g, ' ').trim();
        options.push(optText);
        if (lbl) radioLabels.push(lbl);
        if (input.checked) currentValue = optText;
      }

      const radioReq =
        fallbackInfo.required ||
        radioInputs.some((r) => r.required || r.getAttribute('aria-required') === 'true');

      if (radioInputs.length > 0) {
        parsed.push({
          container,
          control: radioFieldset as HTMLElement,
          radioInputs,
          radioLabels,
          descriptor: {
            label: fallbackInfo.label,
            section,
            fieldType: 'radio',
            options,
            currentValue,
            required: radioReq,
            errorText,
          },
        });
      }
      continue;
    }

    const textInput = container.querySelector<HTMLInputElement>(
      "input[type='text'], input[type='number'], input[type='tel'], input[type='email'], input:not([type])"
    );
    if (
      textInput &&
      isElementDisplayed(textInput) &&
      !textInput.disabled &&
      !textInput.readOnly &&
      !seenControls.has(textInput)
    ) {
      seenControls.add(textInput);
      const { label, required } = extractControlLabelAndRequired(textInput, container, modal, errorText);
      parsed.push({
        container,
        control: textInput,
        descriptor: {
          label,
          section,
          placeholder: textInput.placeholder || undefined,
          fieldType: 'text',
          currentValue: textInput.value || '',
          required,
          errorText,
        },
      });
      continue;
    }

    const textarea = container.querySelector<HTMLTextAreaElement>('textarea');
    if (
      textarea &&
      isElementDisplayed(textarea) &&
      !textarea.disabled &&
      !textarea.readOnly &&
      !seenControls.has(textarea)
    ) {
      seenControls.add(textarea);
      const { label, required } = extractControlLabelAndRequired(textarea, container, modal, errorText);
      parsed.push({
        container,
        control: textarea,
        descriptor: {
          label,
          section,
          placeholder: textarea.placeholder || undefined,
          fieldType: 'textarea',
          currentValue: textarea.value || '',
          required,
          errorText,
        },
      });
      continue;
    }

    const checkbox = container.querySelector<HTMLInputElement>("input[type='checkbox']");
    if (
      checkbox &&
      checkbox.id !== 'follow-company-checkbox' &&
      !seenControls.has(checkbox)
    ) {
      seenControls.add(checkbox);
      const hiddenTitle = container.querySelector('span.visually-hidden');
      const labelEl = container.querySelector('label[for]');
      const combined = [hiddenTitle?.textContent, labelEl?.textContent]
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      const label = cleanQuestionLabelText(combined) || 'Unknown';
      const required =
        checkbox.required ||
        checkbox.getAttribute('aria-required') === 'true' ||
        combined.includes('*') ||
        Boolean(errorText);

      parsed.push({
        container,
        control: checkbox,
        descriptor: {
          label,
          section,
          fieldType: 'checkbox',
          isChecked: checkbox.checked,
          required,
          errorText,
        },
      });
    }
  }

  return parsed;
}

export class LinkedInEasyApplyRunner {
  private status: EasyApplyRunStatus = {
    state: 'IDLE',
    submitMode: 'auto',
    appliedCount: 0,
    dryRunCount: 0,
    skippedCount: 0,
    failedCount: 0,
    appliedTodayCount: 0,
    dailyLimit: 25,
    blockedQuestions: [],
    manualSubmitPrompt: null,
    lastMessage: 'Ready on LinkedIn Jobs.',
    updatedAt: Date.now(),
  };

  private stopRequested = false;
  private pauseRequested = false;
  private skipCurrentJobRequested = false;
  private submitMode: 'auto' | 'manual' = 'auto';
  private resumeResolver: (() => void) | null = null;
  private postSubmitResolver: ((choice: 'no_thanks' | 'get_started') => void) | null = null;
  private manualSubmitResolver: ((choice: 'submit' | 'already_submitted' | 'discard') => void) | null = null;

  private profile!: EasyApplyProfile;
  private rules: EasyApplyRule[] = [];
  private resumes: ResumeSummary[] = [];
  private appliedIds = new Set<string>();
  private skippedIds = new Set<string>();

  getStatus(): EasyApplyRunStatus {
    return { ...this.status };
  }

  private emitStatus(partial: Partial<EasyApplyRunStatus>): void {
    this.status = {
      ...this.status,
      ...partial,
      updatedAt: Date.now(),
    };
    chrome.runtime
      .sendMessage({
        action: 'EASY_APPLY_STATUS_UPDATE',
        status: this.status,
      })
      .catch(() => {});
  }

  private recordRecentEvent(ev: EasyApplyRunEvent): EasyApplyRunEvent[] {
    const prev = this.status.recentEvents || [];
    return [ev, ...prev].slice(0, 6);
  }

  pause(): void {
    if (this.status.state === 'RUNNING') {
      this.pauseRequested = true;
      this.emitStatus({ state: 'PAUSED', lastMessage: 'Paused by user.' });
    }
  }

  resume(): void {
    this.pauseRequested = false;
    if (this.resumeResolver) {
      const resolve = this.resumeResolver;
      this.resumeResolver = null;
      resolve();
    }
    if (this.status.state === 'PAUSED' || this.status.state === 'NEEDS_INPUT') {
      this.emitStatus({ state: 'RUNNING', blockedQuestions: [], lastMessage: 'Resumed...' });
    }
  }

  async reloadRulesAndResume(newRulesOrRule?: EasyApplyRule | EasyApplyRule[]): Promise<void> {
    if (Array.isArray(newRulesOrRule) && newRulesOrRule.length > 0) {
      const incomingIds = new Set(newRulesOrRule.map((r) => r.id));
      this.rules = [...newRulesOrRule, ...this.rules.filter((r) => !incomingIds.has(r.id))];
    } else if (newRulesOrRule && !Array.isArray(newRulesOrRule)) {
      this.rules = [newRulesOrRule, ...this.rules.filter((r) => r.id !== newRulesOrRule.id)];
    } else {
      const cfg: EasyApplyConfigBundle = await chrome.runtime.sendMessage({ action: 'EASY_APPLY_GET_CONFIG' });
      if (cfg?.rules) this.rules = cfg.rules;
      if (cfg?.profile) this.profile = cfg.profile;
    }
    this.resume();
  }

  stop(): void {
    this.stopRequested = true;
    this.pauseRequested = false;
    if (this.resumeResolver) {
      const resolve = this.resumeResolver;
      this.resumeResolver = null;
      resolve();
    }
    if (this.postSubmitResolver) {
      const resolve = this.postSubmitResolver;
      this.postSubmitResolver = null;
      resolve('no_thanks');
    }
    if (this.manualSubmitResolver) {
      const resolve = this.manualSubmitResolver;
      this.manualSubmitResolver = null;
      resolve('discard');
    }
    this.emitStatus({
      state: 'STOPPED',
      postSubmitPrompt: null,
      manualSubmitPrompt: null,
      lastMessage: 'Stopping Easy Apply runner...',
    });
  }

  setSubmitMode(mode: 'auto' | 'manual'): void {
    this.submitMode = mode;
    if (this.profile && mode) {
      this.profile.stopBeforeSubmit = false;
    }
    this.emitStatus({
      submitMode: mode,
      lastMessage:
        mode === 'manual'
          ? 'Switched to Manual Submit mode (pauses before final Submit).'
          : 'Switched to Auto Submit mode.',
    });
  }

  async resolveManualSubmitChoice(choice: 'submit' | 'already_submitted' | 'discard'): Promise<void> {
    if (this.manualSubmitResolver) {
      const resolve = this.manualSubmitResolver;
      this.manualSubmitResolver = null;
      resolve(choice);
    }
  }

  async resolvePostSubmitChoice(choice: 'no_thanks' | 'get_started'): Promise<void> {
    if (this.postSubmitResolver) {
      const resolve = this.postSubmitResolver;
      this.postSubmitResolver = null;
      resolve(choice);
    }
  }

  skipBlockedJob(): void {
    this.skipCurrentJobRequested = true;
    this.pauseRequested = false;
    if (this.resumeResolver) {
      const resolve = this.resumeResolver;
      this.resumeResolver = null;
      resolve();
    }
    this.emitStatus({
      state: 'RUNNING',
      blockedQuestions: [],
      lastMessage: 'Skipping blocked job and moving to the next listing...',
    });
  }

  private async waitIfPaused(): Promise<boolean> {
    if (this.stopRequested) return false;
    if (!this.pauseRequested && this.status.state !== 'NEEDS_INPUT') return true;
    await new Promise<void>((resolve) => {
      this.resumeResolver = resolve;
    });
    return !this.stopRequested;
  }

  async start(options?: {
    useCurrentPage?: boolean;
    overrideRole?: string;
    overrideLocation?: string;
    submitMode?: 'auto' | 'manual';
  }): Promise<void> {
    if (this.status.state === 'RUNNING') return;

    this.stopRequested = false;
    this.pauseRequested = false;
    this.skipCurrentJobRequested = false;
    this.resumeResolver = null;
    this.manualSubmitResolver = null;

    let chosenMode: 'auto' | 'manual' = options?.submitMode || 'auto';
    if (!options?.submitMode) {
      try {
        const stored = await chrome.storage.local.get('easy_apply_submit_mode');
        if (stored.easy_apply_submit_mode === 'manual') chosenMode = 'manual';
      } catch {}
    }
    this.submitMode = chosenMode;

    this.emitStatus({
      state: 'RUNNING',
      submitMode: chosenMode,
      appliedCount: 0,
      dryRunCount: 0,
      skippedCount: 0,
      failedCount: 0,
      blockedQuestions: [],
      manualSubmitPrompt: null,
      recentEvents: [],
      lastMessage: 'Loading profile, rules, and applied jobs history...',
    });

    try {
      const [bundle, appliedResp]: [EasyApplyConfigBundle, any] = await Promise.all([
        chrome.runtime.sendMessage({ action: 'EASY_APPLY_GET_CONFIG' }),
        chrome.runtime.sendMessage({ action: 'EASY_APPLY_GET_APPLIED_IDS' }),
      ]);

      if (!bundle?.profile) {
        throw new Error('Could not load Easy Apply profile. Please save your setup in the Outreach AI Dashboard.');
      }

      this.profile = bundle.profile;
      this.rules = bundle.rules || [];
      this.resumes = bundle.resumes || [];
      this.appliedIds = new Set<string>(appliedResp?.appliedIds || []);
      this.skippedIds = new Set<string>(appliedResp?.skippedIds || []);

      const appliedTodayCount = appliedResp?.appliedTodayCount ?? bundle.quota.appliedTodayCount ?? 0;
      const dailyLimit = this.profile.dailyLimit || 25;

      this.emitStatus({
        appliedTodayCount,
        dailyLimit,
      });

      if (!this.profile.stopBeforeSubmit && appliedTodayCount >= dailyLimit) {
        this.emitStatus({
          state: 'COMPLETED',
          lastMessage: `Daily limit reached (${appliedTodayCount}/${dailyLimit}). Switch to Dry Run or try again tomorrow.`,
        });
        return;
      }

      if (window.location.href.includes('/checkpoint/')) {
        this.emitStatus({
          state: 'ERROR',
          lastMessage: 'LinkedIn security checkpoint detected. Please complete verification manually.',
        });
        return;
      }

      // If user clicked Start while an Easy Apply modal is already open, finish walking it first
      const openModal = findEasyApplyModal(document);
      if (openModal) {
        const currentTitle =
          findJobDetailsPane(document)?.querySelector('a[href*="/jobs/view/"]')?.textContent?.trim() ||
          'Open Application';
        const currentCompany =
          findJobDetailsPane(document)?.querySelector('a[href*="/company/"]')?.textContent?.trim() ||
          'LinkedIn';
        const currentId = extractJobIdFromString(window.location.href) || `open-${Date.now()}`;
        const openJdText = extractSectionText(document, LINKEDIN_SELECTORS.jobDescriptionBox, 'About the job');
        this.emitStatus({
          currentJobTitle: currentTitle,
          currentCompany,
          currentStep: 'Resuming open Easy Apply modal...',
        });
        const openOutcome = await this.walkEasyApplyModal(openModal, currentTitle, currentCompany, 'Unknown', {
          jobUrl: `https://www.linkedin.com/jobs/view/${currentId}`,
          jobDescription: openJdText,
        });
        if (openOutcome.status === 'STOPPED') return;
        await this.reportJob({
          linkedInJobId: currentId,
          title: currentTitle,
          company: currentCompany,
          workLocation: 'Unknown',
          workStyle: 'Unknown',
          jobUrl: `https://www.linkedin.com/jobs/view/${currentId}`,
          status: openOutcome.status,
          reason: openOutcome.reason,
          questionsAnsweredJson: JSON.stringify(openOutcome.answeredRecords),
          resumeUsed: openOutcome.resumeUsed,
          resumeId: this.profile.defaultResumeId,
          matchedRuleIds: openOutcome.matchedRuleIds,
        });
        if (openOutcome.status === 'APPLIED') {
          this.appliedIds.add(currentId);
          this.emitStatus({
            appliedCount: this.status.appliedCount + 1,
            appliedTodayCount: this.status.appliedTodayCount + 1,
            lastMessage: `Applied to "${currentTitle}" at ${currentCompany}!`,
          });
        } else if (openOutcome.status === 'DRY_RUN') {
          this.emitStatus({
            dryRunCount: this.status.dryRunCount + 1,
            lastMessage: `Dry run complete for "${currentTitle}".`,
          });
        }
      }

      await this.processCurrentSearchResults(options?.overrideRole || '');
    } catch (err: any) {
      this.emitStatus({
        state: 'ERROR',
        lastMessage: err?.message || 'Easy Apply runner encountered an error.',
      });
    }
  }

  private async processCurrentSearchResults(_searchRole: string): Promise<void> {
    let processedInSession = 0;
    const maxForSession = this.profile.switchAfterCount || 25;
    const seenIdsInSession = new Set<string>();

    while (!this.stopRequested && processedInSession < maxForSession) {
      if (!(await this.waitIfPaused())) break;

      if (window.location.href.includes('/checkpoint/')) {
        this.emitStatus({
          state: 'ERROR',
          lastMessage: 'LinkedIn checkpoint detected — paused for safety.',
        });
        return;
      }

      const cardsLoaded = await waitForCondition(() => discoverJobCards(document).length > 0, 7000);
      if (!cardsLoaded) {
        this.emitStatus({
          state: 'COMPLETED',
          lastMessage: 'No LinkedIn job cards found on this page. Open a LinkedIn Jobs search results page first.',
        });
        return;
      }

      let jobIndex = 0;
      while (!this.stopRequested && processedInSession < maxForSession) {
        if (!(await this.waitIfPaused())) break;

        if (!this.profile.stopBeforeSubmit && this.status.appliedTodayCount >= this.status.dailyLimit) {
          this.emitStatus({
            state: 'COMPLETED',
            lastMessage: `Daily Easy Apply limit reached (${this.status.appliedTodayCount}/${this.status.dailyLimit}).`,
          });
          return;
        }

        // Re-discover cards on every iteration because LinkedIn virtualizes the list
        const jobCards = discoverJobCards(document);
        if (jobIndex >= jobCards.length) break;

        const card = jobCards[jobIndex];
        jobIndex++;

        const clickTarget =
          card.querySelector<HTMLElement>(LINKEDIN_SELECTORS.jobCardTitleLink) ||
          card.querySelector<HTMLElement>('a[href*="/jobs/view/"]') ||
          card;

        await scrollIntoViewClean(clickTarget, 'center');

        let jobId = extractJobIdFromElement(card);
        const cardMeta = parseCardMetadataFromText(card);
        let { title, company, workLocation, workStyle } = cardMeta;
        const footerState = card.querySelector(LINKEDIN_SELECTORS.jobCardFooterState)?.textContent || '';

        const cardSkipReason = evaluateJobCardSkip(
          jobId || '__pending__',
          company,
          footerState,
          this.profile,
          this.appliedIds,
          this.skippedIds,
          title
        );
        if (cardSkipReason) {
          this.emitStatus({
            currentJobTitle: title,
            currentCompany: company,
            currentStep: 'Skipped (Card filter)',
            skippedCount: this.status.skippedCount + 1,
            recentEvents: this.recordRecentEvent({
              title,
              company,
              outcome: 'SKIPPED',
              reason: cardSkipReason,
            }),
            lastMessage: `Skipped "${title}" at ${company}: ${cardSkipReason}`,
          });
          continue;
        }

        if (jobId && seenIdsInSession.has(jobId)) continue;

        const prevPane = findJobDetailsPane(document);
        const prevPaneLink =
          prevPane?.querySelector<HTMLAnchorElement>('a[href*="/jobs/view/"]')?.href || '';
        const prevPaneJobId =
          extractJobIdFromString(prevPaneLink) || extractJobIdFromString(window.location.href);
        const prevPaneTitle =
          prevPane?.querySelector<HTMLElement>('a[href*="/jobs/view/"], h1')?.textContent?.replace(/\s+/g, ' ').trim() || '';

        const isCardAlreadySelected =
          (jobId && prevPaneJobId === jobId) ||
          (card.getAttribute('aria-current') === 'true') ||
          ((card.textContent || '').trim().toLowerCase().startsWith('selected,'));

        if (!isCardAlreadySelected) {
          const checkPaneSwitched = () => {
            const pane = findJobDetailsPane(document);
            const curLink = pane?.querySelector<HTMLAnchorElement>('a[href*="/jobs/view/"]')?.href || '';
            const curId = extractJobIdFromString(curLink) || extractJobIdFromString(window.location.href);
            const curTitle =
              pane?.querySelector<HTMLElement>('a[href*="/jobs/view/"], h1')?.textContent?.replace(/\s+/g, ' ').trim() || '';
            if (jobId && curId === jobId) return true;
            if (curId && prevPaneJobId && curId !== prevPaneJobId) return true;
            if (curLink && prevPaneLink && curLink !== prevPaneLink) return true;
            if (curTitle && prevPaneTitle && curTitle !== prevPaneTitle) return true;
            return false;
          };

          clickTarget.click();
          let paneSwitched = await waitForCondition(checkPaneSwitched, 1800);

          if (!paneSwitched) {
            for (const evtType of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'] as const) {
              card.dispatchEvent(new MouseEvent(evtType, { bubbles: true, cancelable: true, view: window }));
            }
            card.click();
            paneSwitched = await waitForCondition(checkPaneSwitched, 2000);
          }

          if (!paneSwitched) {
            this.emitStatus({
              skippedCount: this.status.skippedCount + 1,
              lastMessage: `Skipped "${cardMeta.title}" — LinkedIn did not switch details pane to this job.`,
            });
            continue;
          }
        }

        await humanPause(450, 850);

        // Always synchronize title, company, and jobId with what is ACTUALLY visible in the right pane!
        const activePane = findJobDetailsPane(document);
        const activePaneTitleEl = activePane?.querySelector<HTMLAnchorElement>('a[href*="/jobs/view/"]');
        const activePaneCompanyEl = activePane?.querySelector<HTMLAnchorElement>('a[href*="/company/"]');
        const paneTitle = activePaneTitleEl?.textContent?.replace(/\s+/g, ' ').trim() || '';
        const paneCompany = activePaneCompanyEl?.textContent?.replace(/\s+/g, ' ').trim() || '';
        const paneJobId = extractJobIdFromString(activePaneTitleEl?.href || '') || extractJobIdFromString(window.location.href);

        if (paneTitle) title = paneTitle;
        if (paneCompany) company = paneCompany;
        if (!jobId) {
          jobId = paneJobId || `sdui-${jobIndex}-${title.slice(0, 20).replace(/\W+/g, '')}`;
        } else if (paneJobId && paneJobId !== jobId) {
          // Right pane didn't switch to the clicked card — skip to avoid mismatching screen vs extension
          this.emitStatus({
            skippedCount: this.status.skippedCount + 1,
            lastMessage: `Skipped card (${cardMeta.title}) — LinkedIn right pane remained on ${paneTitle || 'previous job'}.`,
          });
          continue;
        }

        this.emitStatus({
          currentJobTitle: title,
          currentCompany: company,
          currentStep: 'Opening job details...',
          lastMessage: `Inspecting "${title}" at ${company}...`,
        });

        if (seenIdsInSession.has(jobId)) continue;
        seenIdsInSession.add(jobId);

        const postClickSkip = evaluateJobCardSkip(
          jobId,
          company,
          footerState,
          this.profile,
          this.appliedIds,
          this.skippedIds,
          title
        );
        if (postClickSkip) {
          this.emitStatus({
            skippedCount: this.status.skippedCount + 1,
            lastMessage: `Skipped "${title}" at ${company}: ${postClickSkip}`,
          });
          continue;
        }

        const jobUrl = `https://www.linkedin.com/jobs/view/${jobId}`;

        // Wait for job description in either classic or SDUI right pane
        const jdText =
          (await waitForCondition(() => {
            const text = extractSectionText(document, LINKEDIN_SELECTORS.jobDescriptionBox, 'About the job');
            return text.length > 30 ? text : null;
          }, 5000)) || '';

        const aboutCompanyText = extractSectionText(document, LINKEDIN_SELECTORS.aboutCompanyBox, 'About the company');

        // Capture Hiring Manager info if available
        const hirerCard = document.querySelector(LINKEDIN_SELECTORS.hirerInfoCard);
        const hrLinkedinUrl = hirerCard?.querySelector('a')?.getAttribute('href') || null;
        const hrName = hirerCard?.querySelector('span')?.textContent?.trim() || null;

        if (document.querySelector(LINKEDIN_SELECTORS.alreadyAppliedBanner)) {
          this.appliedIds.add(jobId);
          this.emitStatus({
            skippedCount: this.status.skippedCount + 1,
            lastMessage: `Already applied to "${title}" at ${company}.`,
          });
          continue;
        }

        const feedbackMsg = document.querySelector(LINKEDIN_SELECTORS.inlineFeedbackMessage)?.textContent || '';
        if (feedbackMsg.toLowerCase().includes('exceeded the daily application limit')) {
          this.emitStatus({
            state: 'COMPLETED',
            lastMessage: 'LinkedIn daily Easy Apply limit banner detected. Stopping safely.',
          });
          return;
        }

        const evalResult = evaluateJobDetailsSkip(aboutCompanyText, jdText, this.profile);
        if (evalResult.skip) {
          this.skippedIds.add(jobId);
          await this.reportJob({
            linkedInJobId: jobId,
            title,
            company,
            workLocation,
            workStyle,
            jobUrl,
            experienceRequired: evalResult.experienceRequired,
            hrName,
            hrLinkedinUrl,
            status: 'SKIPPED',
            reason: evalResult.reason,
          });
          this.emitStatus({
            skippedCount: this.status.skippedCount + 1,
            recentEvents: this.recordRecentEvent({
              title,
              company,
              outcome: 'SKIPPED',
              reason: evalResult.reason || 'Filtered out',
            }),
            lastMessage: `Skipped "${title}": ${evalResult.reason}`,
          });
          continue;
        }

        const applyBtn = findEasyApplyTrigger(document);
        if (!applyBtn) {
          this.emitStatus({
            skippedCount: this.status.skippedCount + 1,
            lastMessage: `No Easy Apply button found for "${title}" — skipping.`,
          });
          continue;
        }

        const btnLabel = `${applyBtn.getAttribute('aria-label') || ''} ${applyBtn.textContent || ''}`.toLowerCase();
        const btnHref = (applyBtn.getAttribute('href') || '').toLowerCase();
        const looksExternal =
          applyBtn.tagName.toLowerCase() === 'a' &&
          !btnLabel.includes('easy apply') &&
          !btnHref.includes('opensduiapplyflow=true');

        if (looksExternal && this.profile.easyApplyOnly) {
          await this.reportJob({
            linkedInJobId: jobId,
            title,
            company,
            workLocation,
            workStyle,
            jobUrl,
            experienceRequired: evalResult.experienceRequired,
            hrName,
            hrLinkedinUrl,
            status: 'EXTERNAL',
            reason: 'External application link (Easy Apply only enabled)',
          });
          this.emitStatus({
            skippedCount: this.status.skippedCount + 1,
            lastMessage: `Skipped external job "${title}".`,
          });
          continue;
        }

        await scrollIntoViewClean(applyBtn, 'center');
        await sleep(250);
        applyBtn.focus();
        applyBtn.click();

        let modal = await waitForCondition(() => findEasyApplyModal(document), 1800);
        if (!modal) {
          // Retry with full pointer/mouse event dispatch for SDUI React handlers
          for (const evtType of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'] as const) {
            applyBtn.dispatchEvent(new MouseEvent(evtType, { bubbles: true, cancelable: true, view: window }));
          }
          const innerSpan = applyBtn.querySelector<HTMLElement>('span');
          if (innerSpan) {
            innerSpan.click();
          }
          modal = await waitForCondition(() => findEasyApplyModal(document), 4500);
        }

        if (!modal) {
          const dlgs = Array.from(document.querySelectorAll<HTMLElement>('dialog, [role="dialog"], [aria-modal="true"]'));
          const dlgSummary = dlgs
            .map((d) => {
              const disp = isElementDisplayed(d);
              const txt = (d.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
              return `${d.tagName.toLowerCase()}(disp=${disp},"${txt}")`;
            })
            .join('; ');
          const diag = `Clicked <${applyBtn.tagName.toLowerCase()}> "${(applyBtn.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)}" (aria="${applyBtn.getAttribute('aria-label') || ''}") — modal not found (${dlgs.length} dialogs: ${dlgSummary || 'none'})`;
          const isEasyApplyTriggered = btnLabel.includes('easy apply') || btnHref.includes('opensduiapplyflow=true');
          await this.reportJob({
            linkedInJobId: jobId,
            title,
            company,
            workLocation,
            workStyle,
            jobUrl,
            experienceRequired: evalResult.experienceRequired,
            hrName,
            hrLinkedinUrl,
            status: isEasyApplyTriggered ? 'FAILED' : 'EXTERNAL',
            reason: isEasyApplyTriggered ? diag : 'Apply button did not open Easy Apply modal (likely external site)',
          });
          this.emitStatus({
            ...(isEasyApplyTriggered
              ? { failedCount: this.status.failedCount + 1 }
              : { skippedCount: this.status.skippedCount + 1 }),
            lastMessage: isEasyApplyTriggered ? diag : `External apply detected for "${title}" — skipped.`,
          });
          continue;
        }

        const modalOutcome = await this.walkEasyApplyModal(modal, title, company, workLocation, {
          workStyle,
          jobUrl,
          jobDescription: jdText,
        });
        processedInSession++;

        if (modalOutcome.status === 'STOPPED') return;

        await this.reportJob({
          linkedInJobId: jobId,
          title,
          company,
          workLocation,
          workStyle,
          jobUrl,
          experienceRequired: evalResult.experienceRequired,
          hrName,
          hrLinkedinUrl,
          status: modalOutcome.status,
          reason: modalOutcome.reason,
          questionsAnsweredJson: JSON.stringify(modalOutcome.answeredRecords),
          resumeUsed: modalOutcome.resumeUsed,
          resumeId: this.profile.defaultResumeId,
          matchedRuleIds: modalOutcome.matchedRuleIds,
        });

        if (modalOutcome.status === 'APPLIED') {
          this.appliedIds.add(jobId);
          this.emitStatus({
            appliedCount: this.status.appliedCount + 1,
            appliedTodayCount: this.status.appliedTodayCount + 1,
            recentEvents: this.recordRecentEvent({ title, company, outcome: 'APPLIED' }),
            lastMessage: `Applied to "${title}" at ${company}!`,
          });
        } else if (modalOutcome.status === 'DRY_RUN') {
          this.emitStatus({
            dryRunCount: this.status.dryRunCount + 1,
            recentEvents: this.recordRecentEvent({ title, company, outcome: 'DRY_RUN' }),
            lastMessage: `Dry run complete for "${title}" at ${company} (stopped before submit).`,
          });
        } else if (modalOutcome.status === 'SKIPPED') {
          this.skippedIds.add(jobId);
          this.emitStatus({
            skippedCount: this.status.skippedCount + 1,
            recentEvents: this.recordRecentEvent({
              title,
              company,
              outcome: 'SKIPPED',
              reason: modalOutcome.reason || 'Skipped',
            }),
            lastMessage: `Skipped "${title}": ${modalOutcome.reason}`,
          });
        } else {
          this.emitStatus({
            failedCount: this.status.failedCount + 1,
            recentEvents: this.recordRecentEvent({
              title,
              company,
              outcome: 'FAILED',
              reason: modalOutcome.reason || 'Failed',
            }),
            lastMessage: `Failed "${title}": ${modalOutcome.reason}`,
          });
        }

        const delayMs = randomBetween(
          (this.profile.minDelaySec || 8) * 1000,
          (this.profile.maxDelaySec || 22) * 1000
        );
        this.emitStatus({
          currentStep: `Cooling down (${Math.round(delayMs / 1000)}s)...`,
        });
        await sleep(delayMs);
      }

      const nextPageClicked = await this.goToNextResultsPage();
      if (!nextPageClicked) {
        this.emitStatus({
          state: 'COMPLETED',
          lastMessage: 'Reached the last page of search results.',
        });
        return;
      }
      await humanPause(1800, 3000);
    }

    if (!this.stopRequested && this.status.state === 'RUNNING') {
      this.emitStatus({
        state: 'COMPLETED',
        lastMessage: `Session finished (${this.status.appliedCount} applied, ${this.status.dryRunCount} dry-run, ${this.status.skippedCount} skipped).`,
      });
    }
  }

  private async walkEasyApplyModal(
    modal: HTMLElement,
    title: string,
    company: string,
    workLocation: string,
    context?: {
      workStyle?: string;
      jobUrl?: string;
      jobDescription?: string;
    }
  ): Promise<{
    status: 'APPLIED' | 'DRY_RUN' | 'SKIPPED' | 'FAILED' | 'STOPPED';
    reason: string | null;
    answeredRecords: AnsweredQuestionRecord[];
    matchedRuleIds: number[];
    resumeUsed: string;
  }> {
    const answeredRecords: AnsweredQuestionRecord[] = [];
    const matchedRuleIds = new Set<number>();
    let resumeUsed = '';
    let resumeHandledInJob = false;
    let previousBlockedKeys: Set<string> | null = null;

    for (let step = 1; step <= 15; step++) {
      if (this.stopRequested) {
        await discardEasyApplyModal();
        return {
          status: 'STOPPED',
          reason: 'Stopped by user',
          answeredRecords,
          matchedRuleIds: [...matchedRuleIds],
          resumeUsed,
        };
      }

      if (!(await this.waitIfPaused())) {
        await discardEasyApplyModal();
        return {
          status: 'STOPPED',
          reason: 'Stopped by user',
          answeredRecords,
          matchedRuleIds: [...matchedRuleIds],
          resumeUsed,
        };
      }

      const activeModal = modal.isConnected ? modal : findEasyApplyModal(document);
      if (
        !activeModal ||
        activeModal === document.body ||
        activeModal.querySelector('#global-nav, .global-nav') !== null ||
        (activeModal.textContent || '').toLowerCase().includes('skip to main content')
      ) {
        return {
          status: 'FAILED',
          reason: 'Easy Apply modal closed or lost focus before submission',
          answeredRecords,
          matchedRuleIds: [...matchedRuleIds],
          resumeUsed,
        };
      }
      modal = activeModal;

      this.emitStatus({
        currentJobTitle: title,
        currentCompany: company,
        currentStep: `Filling modal step ${step}...`,
      });

      const resumeOutcome = await handleModalResumeSelection(
        modal,
        this.profile,
        this.resumes,
        resumeHandledInJob
      );
      if (resumeOutcome.handled) {
        resumeHandledInJob = true;
        resumeUsed = resumeOutcome.resumeUsed;
      }

      const questions = getModalQuestions(modal);
      const blockedList: UnansweredQuestionInfo[] = [];
      const currentBlockedKeys = new Set<string>();

      for (const item of questions) {
        const solved = solveQuestionDeterministically(
          item.descriptor,
          this.profile,
          this.rules,
          workLocation
        );

        if (solved.matched && solved.source !== 'existing') {
          if (solved.matchedRuleId) matchedRuleIds.add(solved.matchedRuleId);

          if (item.descriptor.fieldType === 'select' && typeof solved.optionIndex === 'number') {
            selectNativeOption(item.control as HTMLSelectElement, solved.optionIndex);
            await humanPause(150, 300);
          } else if (item.descriptor.fieldType === 'radio' && typeof solved.optionIndex === 'number') {
            const target = item.radioLabels?.[solved.optionIndex] || item.radioInputs?.[solved.optionIndex];
            if (target) {
              await scrollIntoViewClean(target);
              target.click();
              await humanPause(180, 360);
            }
          } else if (
            (item.descriptor.fieldType === 'text' || item.descriptor.fieldType === 'textarea') &&
            solved.answer !== null
          ) {
            await scrollIntoViewClean(item.control);
            await humanTypeReactInput(
              item.control as HTMLInputElement | HTMLTextAreaElement,
              solved.answer,
              Boolean(solved.needsTypeaheadActions)
            );
          } else if (item.descriptor.fieldType === 'checkbox' && solved.source === 'rule') {
            const cb = item.control as HTMLInputElement;
            const wantChecked = ['true', 'yes', '1', 'checked'].includes((solved.answer || '').toLowerCase());
            if (cb.checked !== wantChecked) {
              cb.click();
              await humanPause(150, 280);
            }
          }

          answeredRecords.push({
            label: item.descriptor.label,
            fieldType: item.descriptor.fieldType,
            answer: solved.answer || '',
            source: solved.source === 'rule' ? 'rule' : 'profile',
          });
        } else if (!solved.matched) {
          const key = `${item.descriptor.fieldType}::${item.descriptor.label}`;
          currentBlockedKeys.add(key);
          blockedList.push({
            key,
            label: item.descriptor.label,
            section: item.descriptor.section,
            placeholder: item.descriptor.placeholder,
            fieldType: item.descriptor.fieldType,
            options: item.descriptor.options,
            errorText: item.descriptor.errorText || solved.blockReason,
            required: item.descriptor.required,
            suggestedKeyword: suggestKeywordForLabel(item.descriptor.label),
          });
        }
      }

      const todayBtn = findButtonByText(modal, (aria) => aria.toLowerCase().includes('this is today'));
      if (todayBtn) {
        todayBtn.click();
        await humanPause(150, 300);
      }

      const hasRequiredBlocked = blockedList.some((b) => b.required);
      if (hasRequiredBlocked || areQuestionsStalled(previousBlockedKeys, currentBlockedKeys)) {
        this.pauseRequested = true;
        this.skipCurrentJobRequested = false;
        this.emitStatus({
          state: 'NEEDS_INPUT',
          blockedQuestions: blockedList,
          currentStep: 'Waiting for your answer to new question(s)...',
          lastMessage: `Needs input for "${blockedList[0]?.label}" on ${title} at ${company}.`,
        });

        const resumed = await this.waitIfPaused();
        if (!resumed || this.skipCurrentJobRequested) {
          this.skipCurrentJobRequested = false;
          await discardEasyApplyModal();
          return {
            status: 'SKIPPED',
            reason: `Unanswered question(s): ${blockedList.map((b) => b.label).join('; ')}`,
            answeredRecords,
            matchedRuleIds: [...matchedRuleIds],
            resumeUsed,
          };
        }
        previousBlockedKeys = null;
        continue;
      }

      previousBlockedKeys = currentBlockedKeys;

      const findSubmit = (root: ParentNode) =>
        findButtonByText(root, (aria, text) => {
          const a = aria.toLowerCase();
          const t = text.toLowerCase();
          return t === 'submit application' || t === 'submit' || a.includes('submit application');
        });

      const findReviewOrNext = (root: ParentNode) => {
        const rev = findButtonByText(root, (aria, text) => {
          const a = aria.toLowerCase();
          const t = text.toLowerCase();
          return (
            t === 'review' ||
            t === 'review application' ||
            a.includes('review your application') ||
            a.includes('review application')
          );
        });
        if (rev) return rev;
        return findButtonByText(root, (aria, text) => {
          const a = aria.toLowerCase();
          const t = text.toLowerCase();
          if (a.includes('view next page')) return false;
          return (
            t === 'next' ||
            t === 'continue' ||
            a.includes('continue to next step') ||
            a.includes('next step')
          );
        });
      };

      // Wait briefly in case React is finishing validation / enabling the footer button
      let submitBtn = findSubmit(modal);
      let nextBtn = submitBtn ? null : findReviewOrNext(modal);

      if (!submitBtn && !nextBtn) {
        const waited = await waitForCondition(() => {
          const s = findSubmit(modal) || findSubmit(document);
          if (s) return { kind: 'submit' as const, btn: s };
          const n = findReviewOrNext(modal);
          if (n) return { kind: 'next' as const, btn: n };
          return null;
        }, 1600);
        if (waited?.kind === 'submit') submitBtn = waited.btn;
        else if (waited?.kind === 'next') nextBtn = waited.btn;
      }

      if (submitBtn) {
        const followCb = modal.querySelector<HTMLInputElement>(LINKEDIN_SELECTORS.followCompanyCheckbox);
        if (followCb && followCb.checked !== Boolean(this.profile.followCompanies)) {
          const followLbl = modal.querySelector<HTMLElement>(LINKEDIN_SELECTORS.followCompanyLabel);
          if (followLbl) followLbl.click();
          else followCb.click();
          await humanPause(150, 300);
        }

        if (this.submitMode === 'manual') {
          const formattedJd = (context?.jobDescription || '')
            .replace(/^about the job\s*/i, '')
            .trim()
            .slice(0, 12000);
          this.emitStatus({
            state: 'NEEDS_INPUT',
            manualSubmitPrompt: {
              title,
              company,
              resumeUsed,
              workLocation,
              workStyle: context?.workStyle,
              jobUrl: context?.jobUrl,
              jobDescription: formattedJd,
            },
            currentStep: 'Ready for Manual Submit — review & confirm',
            lastMessage: `Ready to submit "${title}" at ${company}. Click Submit in extension or on LinkedIn.`,
          });

          const choice = await new Promise<'submit' | 'already_submitted' | 'discard'>((resolve) => {
            this.manualSubmitResolver = resolve;
          });

          this.emitStatus({
            state: this.stopRequested ? 'STOPPED' : 'RUNNING',
            manualSubmitPrompt: null,
          });

          if (this.stopRequested) {
            await discardEasyApplyModal();
            return {
              status: 'STOPPED',
              reason: 'Stopped by user during manual submit review',
              answeredRecords,
              matchedRuleIds: [...matchedRuleIds],
              resumeUsed,
            };
          }

          if (choice === 'discard') {
            await discardEasyApplyModal();
            return {
              status: 'SKIPPED',
              reason: 'Discarded at manual submit review',
              answeredRecords,
              matchedRuleIds: [...matchedRuleIds],
              resumeUsed,
            };
          }

          if (choice === 'submit') {
            const liveModal = modal.isConnected ? modal : findEasyApplyModal(document);
            const liveSubmit =
              (liveModal ? findSubmit(liveModal) : null) ||
              findSubmit(document) ||
              submitBtn;
            if (liveSubmit && isElementDisplayed(liveSubmit)) {
              await scrollIntoViewClean(liveSubmit);
              liveSubmit.click();
              await humanPause(1200, 2000);
            }
          }

          await this.handlePostSubmitScreen(company);

          return {
            status: 'APPLIED',
            reason: null,
            answeredRecords,
            matchedRuleIds: [...matchedRuleIds],
            resumeUsed,
          };
        }

        if (this.profile.stopBeforeSubmit) {
          this.emitStatus({ currentStep: 'Dry run reached Review/Submit — discarding draft' });
          await discardEasyApplyModal();
          return {
            status: 'DRY_RUN',
            reason: 'Stopped before submit (Dry Run mode)',
            answeredRecords,
            matchedRuleIds: [...matchedRuleIds],
            resumeUsed,
          };
        }

        await scrollIntoViewClean(submitBtn);
        submitBtn.click();
        await humanPause(1200, 2000);

        await this.handlePostSubmitScreen(company);

        return {
          status: 'APPLIED',
          reason: null,
          answeredRecords,
          matchedRuleIds: [...matchedRuleIds],
          resumeUsed,
        };
      }

      if (!nextBtn) {
        const visibleBtnLabels = Array.from(modal.querySelectorAll('button, [role="button"]'))
          .filter(isElementDisplayed)
          .map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim())
          .filter(Boolean)
          .slice(0, 8)
          .join(' | ');
        await discardEasyApplyModal();
        return {
          status: 'FAILED',
          reason: `Could not find Next, Review, or Submit button in Easy Apply modal (visible buttons: ${visibleBtnLabels || 'none'})`,
          answeredRecords,
          matchedRuleIds: [...matchedRuleIds],
          resumeUsed,
        };
      }

      await scrollIntoViewClean(nextBtn);
      nextBtn.click();
      await humanPause(1000, 1700);

      const errorAfterClick = Array.from(modal.querySelectorAll(LINKEDIN_SELECTORS.inlineError)).find(
        (el) => isElementDisplayed(el) && el.textContent?.trim()
      );
      if (errorAfterClick && currentBlockedKeys.size === 0) {
        const failedQuestion = getModalQuestions(modal).find((q) => q.descriptor.errorText);
        if (failedQuestion) {
          previousBlockedKeys = new Set([`${failedQuestion.descriptor.fieldType}::${failedQuestion.descriptor.label}`]);
        }
      }
    }

    await discardEasyApplyModal();
    return {
      status: 'FAILED',
      reason: 'Exceeded maximum modal steps (15) without reaching Submit',
      answeredRecords,
      matchedRuleIds: [...matchedRuleIds],
      resumeUsed,
    };
  }

  private async handlePostSubmitScreen(company: string): Promise<void> {
    const findClickableText = (targetText: string): HTMLElement | null => {
      const btn = findButtonByText(document, (_aria, text) => text.toLowerCase() === targetText);
      if (btn) return btn;
      const links = document.querySelectorAll<HTMLElement>('a');
      for (const a of links) {
        if (!isElementDisplayed(a)) continue;
        const txt = (a.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (txt === targetText) return a;
      }
      return null;
    };

    const findChoiceButtons = () => {
      const notNow = findClickableText('not now');
      const noThanks = findClickableText('no thanks');
      const getStarted = findClickableText('get started');
      const done = findClickableText('done');
      return { notNow, noThanks, getStarted, done };
    };

    const detected = await waitForCondition(() => {
      const btns = findChoiceButtons();
      if (btns.notNow || btns.noThanks || btns.getStarted || btns.done) return btns;
      return null;
    }, 3500);

    // Auto-click "Not now" on LinkedIn's "Turn your resume into a profile..." post-submit upsell
    if (detected?.notNow) {
      await scrollIntoViewClean(detected.notNow);
      detected.notNow.click();
      await humanPause(500, 900);
      const dismissBtn = queryFirstDisplayed(document, LINKEDIN_SELECTORS.modalCloseBtn);
      if (dismissBtn) {
        dismissBtn.click();
        await humanPause(250, 450);
      }
      this.emitStatus({
        state: 'RUNNING',
        postSubmitPrompt: null,
        lastMessage: `Clicked "Not now" after applying to ${company}.`,
      });
      return;
    }

    if (detected && (detected.noThanks || detected.getStarted)) {
      let chosen: 'no_thanks' | 'get_started' | null = null;
      try {
        const stored = await chrome.storage.local.get('easy_apply_post_submit_choice');
        if (
          stored.easy_apply_post_submit_choice === 'no_thanks' ||
          stored.easy_apply_post_submit_choice === 'get_started'
        ) {
          chosen = stored.easy_apply_post_submit_choice;
        }
      } catch {}

      if (!chosen) {
        this.emitStatus({
          state: 'NEEDS_INPUT',
          currentStep: 'Application sent — choose post-submit action',
          postSubmitPrompt: {
            company,
            hasNoThanks: Boolean(detected.noThanks),
            hasGetStarted: Boolean(detected.getStarted),
          },
          lastMessage: `Application sent to ${company}! Choose "No thanks" or "Get started" in the popup.`,
        });

        chosen = await new Promise<'no_thanks' | 'get_started'>((resolve) => {
          this.postSubmitResolver = resolve;
        });

        if (this.stopRequested) return;
      }

      const fresh = findChoiceButtons();
      const targetBtn = chosen === 'get_started' ? fresh.getStarted : fresh.noThanks;
      if (targetBtn) {
        await scrollIntoViewClean(targetBtn);
        targetBtn.click();
        await humanPause(600, 1000);
      }

      // If user chose "Get started", pause briefly if LinkedIn opened the #OpenToWork setup modal
      if (chosen === 'get_started') {
        await humanPause(400, 700);
      }

      // Cleanly dismiss any lingering confirmation dialog if still open
      const dismissBtn = queryFirstDisplayed(document, LINKEDIN_SELECTORS.modalCloseBtn);
      if (dismissBtn && chosen === 'no_thanks') {
        dismissBtn.click();
        await humanPause(300, 500);
      }

      this.emitStatus({
        state: 'RUNNING',
        postSubmitPrompt: null,
        lastMessage: `Clicked "${chosen === 'get_started' ? 'Get started' : 'No thanks'}" after applying to ${company}.`,
      });
      return;
    }

    if (detected?.done) {
      detected.done.click();
      await humanPause(300, 600);
    } else {
      const dismissBtn = queryFirstDisplayed(document, LINKEDIN_SELECTORS.modalCloseBtn);
      if (dismissBtn) {
        dismissBtn.click();
        await humanPause(250, 450);
      }
    }
  }

  private async goToNextResultsPage(): Promise<boolean> {
    let paginationEl: HTMLElement | null = null;
    for (const sel of LINKEDIN_SELECTORS.paginationContainers) {
      paginationEl = queryFirstDisplayed(document, sel);
      if (paginationEl) break;
    }

    if (paginationEl) {
      await scrollIntoViewClean(paginationEl);
      const activeBtn = paginationEl.querySelector('button.active, li.active button, button[aria-current="true"]');
      const currentPage = parseInt((activeBtn?.textContent || '').trim(), 10);
      if (!Number.isNaN(currentPage)) {
        const nextPageBtn = paginationEl.querySelector<HTMLButtonElement>(`button[aria-label="Page ${currentPage + 1}"]`);
        if (nextPageBtn && isElementDisplayed(nextPageBtn)) {
          nextPageBtn.click();
          return true;
        }
      }
    }

    // SDUI fallback: click visible "Next" pagination button outside the Easy Apply modal
    const nextBtn = findButtonByText(document, (aria, text) => {
      return text.toLowerCase() === 'next' || aria.toLowerCase() === 'view next page';
    });
    if (nextBtn) {
      await scrollIntoViewClean(nextBtn);
      nextBtn.click();
      return true;
    }

    return false;
  }

  private async reportJob(payload: Record<string, any>): Promise<void> {
    try {
      await chrome.runtime.sendMessage({
        action: 'EASY_APPLY_LOG_RESULT',
        payload,
      });
    } catch {
      // Non-fatal logging error
    }
  }
}

export const easyApplyRunner = new LinkedInEasyApplyRunner();
