/**
 * Resilient LinkedIn DOM Selectors & Visibility Helpers
 *
 * Supports BOTH Classic LinkedIn Jobs DOM (`/jobs/search/` with `li[data-occludable-job-id]`)
 * and 2026 LinkedIn SDUI Jobs DOM (`/jobs/search-results/` with obfuscated classes).
 */

export const LINKEDIN_SELECTORS = {
  // Classic Search Results List (virtualized)
  jobCard: 'li[data-occludable-job-id]',
  jobCardTitleLink: '.artdeco-entity-lockup__title a',
  jobCardSubtitle: '.artdeco-entity-lockup__subtitle',
  jobCardLocation: ".job-card-container__metadata-wrapper span[dir='ltr']",
  jobCardFooterState: '.job-card-container__footer-job-state',

  // Pagination
  paginationContainers: [
    '.jobs-search-pagination__pages',
    '.artdeco-pagination__pages',
    '.artdeco-pagination',
    '[aria-label="Pagination"]',
  ],

  // Job Details Right Pane
  topCardContainers: [
    '.job-details-jobs-unified-top-card__primary-description-container',
    '.job-details-jobs-unified-top-card__primary-description',
    '.jobs-unified-top-card__primary-description',
    '.jobs-details__main-content',
  ],
  jobDescriptionBox: '.jobs-box__html-content, #job-details, [data-testid="expandable-text-box"]',
  aboutCompanyBox: '.jobs-company__box',
  hirerInfoCard: '.hirer-card__hirer-information',
  alreadyAppliedBanner: '.jobs-s-apply__application-link',
  inlineFeedbackMessage: '.artdeco-inline-feedback__message',

  // Easy Apply Trigger Buttons (ordered most-reliable first)
  easyApplyButtonLocators: [
    'button#jobs-apply-button-id',
    "a[href*='openSDUIApplyFlow=true']",
    "button.jobs-apply-button[aria-label*='Easy Apply']",
    'button.jobs-apply-button',
  ],

  // Easy Apply Modal & Steps
  easyApplyModal: '.jobs-easy-apply-modal',
  modalCloseBtn: 'button[data-test-modal-close-btn], button[aria-label="Dismiss"]',
  discardConfirmBtn: "button[data-control-name='discard_application_confirm_btn']",
  followCompanyCheckbox: 'input#follow-company-checkbox[type="checkbox"]',
  followCompanyLabel: 'label[for="follow-company-checkbox"]',

  // Modal Form Elements
  formElement: '[data-test-form-element]',
  radioFieldset: 'fieldset[data-test-form-builder-radio-button-form-component="true"]',
  radioTitle: 'span[data-test-form-builder-radio-button-form-component__title]',
  inlineError: '.artdeco-inline-feedback--error, [id$="-error"]',

  // Resume Selection & Upload inside Modal
  resumeCard: '.jobs-document-upload-redesign-card__container',
  resumeCardSelectedClass: 'jobs-document-upload-redesign-card__container--selected',
  resumeCardFileName: '.jobs-document-upload-redesign-card__file-name',
  resumeCardToggleLabel: 'label.jobs-document-upload-redesign-card__toggle-label',
  resumeCardRadio: 'input[type="radio"]',
  resumeShowMoreBtn: 'button.jobs-document-upload__show-more-less-button',
  resumeFileInput: 'input[type="file"][name="file"]',
} as const;

export function isElementDisplayed(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (
    style.display !== 'contents' &&
    el.offsetWidth === 0 &&
    el.offsetHeight === 0 &&
    el.getClientRects().length === 0
  ) {
    return false;
  }
  return true;
}

export function pickFirstDisplayed<T extends Element>(elements: Iterable<T>): T | null {
  for (const el of elements) {
    if (isElementDisplayed(el)) return el;
  }
  return null;
}

export function queryFirstDisplayed(root: ParentNode, selector: string): HTMLElement | null {
  return pickFirstDisplayed(root.querySelectorAll<HTMLElement>(selector));
}

export function findButtonByText(
  root: ParentNode,
  matcher: (ariaLabel: string, text: string) => boolean
): HTMLElement | null {
  const buttons = root.querySelectorAll<HTMLElement>('button, [role="button"]');
  for (const btn of buttons) {
    if (!isElementDisplayed(btn)) continue;
    if ((btn as HTMLButtonElement).disabled || btn.getAttribute('aria-disabled') === 'true') continue;
    const aria = (btn.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
    const text = (btn.textContent || '').replace(/\s+/g, ' ').trim();
    if (matcher(aria, text)) return btn;
  }
  return null;
}

export function extractJobIdFromString(raw: string | null | undefined): string {
  if (!raw) return '';
  const viewMatch = raw.match(/\/jobs\/view\/(\d+)/);
  if (viewMatch) return viewMatch[1];
  const currentMatch = raw.match(/currentJobId=(\d+)/);
  if (currentMatch) return currentMatch[1];
  const urnMatch = raw.match(/jobPosting:(\d+)/);
  if (urnMatch) return urnMatch[1];
  if (/^\d{6,}$/.test(raw.trim())) return raw.trim();
  return '';
}

export function extractJobIdFromElement(el: Element): string {
  for (const attrName of ['data-occludable-job-id', 'data-job-id', 'data-entity-urn', 'data-chameleon-result-urn']) {
    const id = extractJobIdFromString(el.getAttribute(attrName));
    if (id) return id;
  }
  const link = el.querySelector<HTMLAnchorElement>('a[href*="/jobs/view/"], a[href*="currentJobId="]');
  if (link) {
    const id = extractJobIdFromString(link.getAttribute('href'));
    if (id) return id;
  }
  return '';
}

/**
 * Finds the active Easy Apply modal (supports classic `.jobs-easy-apply-modal`
 * and SDUI `div[role="dialog"]` modals containing Apply form controls).
 */
function isPageShellOrFilter(el: Element, doc: Document = document): boolean {
  if (el === doc.body || el === doc.documentElement) return true;
  if (el.querySelector('#global-nav, .global-nav, nav[aria-label="Primary Navigation"]') !== null) return true;
  const text = (el.textContent || '').toLowerCase();
  if (text.includes('skip to main content')) return true;
  if (text.includes('all filters')) return true;
  if (text.includes('my network') && text.includes('messaging') && text.includes('notifications')) return true;
  if (el.querySelectorAll(LINKEDIN_SELECTORS.jobCard).length > 0) return true;
  if (isFilterDialog(el)) return true;
  return false;
}

function modalHasFooterAction(el: Element): boolean {
  return (
    findButtonByText(el, (aria, btnText) => {
      const combined = `${aria} ${btnText}`.toLowerCase();
      return (
        combined.includes('submit application') ||
        combined.includes('continue to next step') ||
        combined.includes('review your application') ||
        btnText.toLowerCase() === 'next' ||
        btnText.toLowerCase() === 'review' ||
        btnText.toLowerCase() === 'submit'
      );
    }) !== null ||
    Array.from(el.querySelectorAll('button, [role="button"]')).some((b) => {
      const t = (b.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      return t === 'submit application' || t === 'review' || t === 'next';
    })
  );
}

function includeFooterIfSibling(dlg: HTMLElement, doc: Document): HTMLElement {
  if (modalHasFooterAction(dlg)) return dlg;
  let cur: HTMLElement | null = dlg.parentElement;
  for (let i = 0; i < 4 && cur && cur !== doc.body; i++) {
    if (isPageShellOrFilter(cur, doc)) break;
    if (modalHasFooterAction(cur)) return cur;
    cur = cur.parentElement;
  }
  return dlg;
}

function isFilterDialog(el: Element): boolean {
  const text = (el.textContent || '').toLowerCase();
  const aria = (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || '').toLowerCase();
  if (aria.includes('filter')) return true;
  if (text.includes('all filters') && (text.includes('show results') || text.includes('reset'))) return true;
  if (text.includes('sort by') && text.includes('date posted') && text.includes('experience level')) return true;
  return false;
}

function matchApplyModalInDoc(doc: Document): HTMLElement | null {
  const classic = queryFirstDisplayed(doc, LINKEDIN_SELECTORS.easyApplyModal);
  if (classic && !isPageShellOrFilter(classic, doc)) return includeFooterIfSibling(classic, doc);

  const dialogs = doc.querySelectorAll<HTMLElement>(
    'dialog, div[role="dialog"], [role="dialog"], [aria-modal="true"]'
  );
  for (const dlg of dialogs) {
    if (!isElementDisplayed(dlg)) continue;
    if (isPageShellOrFilter(dlg, doc)) continue;
    if (dlg.tagName.toLowerCase() === 'dialog' && !(dlg as HTMLDialogElement).open && dlg.offsetHeight === 0) {
      continue;
    }
    const text = (dlg.textContent || '').toLowerCase();
    const ariaLabel = (dlg.getAttribute('aria-labelledby') || dlg.getAttribute('aria-label') || '').toLowerCase();
    const hasFormOrApplyControls =
      dlg.querySelector(LINKEDIN_SELECTORS.formElement) !== null ||
      dlg.querySelector(LINKEDIN_SELECTORS.resumeFileInput) !== null ||
      dlg.querySelector(LINKEDIN_SELECTORS.resumeCard) !== null ||
      ariaLabel.includes('easy apply') ||
      text.includes('apply to ') ||
      text.includes('contact info') ||
      text.includes('select or upload a resume') ||
      text.includes('be sure to include an updated resume') ||
      text.includes('your job application progress') ||
      modalHasFooterAction(dlg);
    if (hasFormOrApplyControls) return includeFooterIfSibling(dlg, doc);
  }
  return null;
}

/**
 * Finds the active Easy Apply modal/container across:
 * 1. Classic `.jobs-easy-apply-modal`
 * 2. Native `<dialog>` / `[role="dialog"]` / `[aria-modal="true"]`
 * 3. 2026 SDUI inline/portal Apply containers without `role="dialog"` (containing "Apply to " + Submit/Review/Next)
 * 4. Accessible same-origin `<iframe>`s
 * Never returns the main LinkedIn page shell or search filter containers.
 */
export function findEasyApplyModal(doc: Document = document): HTMLElement | null {
  const mainMatch = matchApplyModalInDoc(doc);
  if (mainMatch) return mainMatch;

  for (const frame of doc.querySelectorAll('iframe')) {
    try {
      const fDoc = frame.contentDocument;
      if (fDoc) {
        const found = matchApplyModalInDoc(fDoc);
        if (found) return found;
      }
    } catch {
      // Cross-origin iframe
    }
  }

  // Also inspect open shadow roots (LinkedIn SDUI interop-shadowdom portals)
  for (const host of doc.querySelectorAll<HTMLElement>('[data-testid*="shadow"], [id*="interop"], div')) {
    if (host.shadowRoot) {
      const found = matchApplyModalInDoc(host.shadowRoot as unknown as Document);
      if (found) return found;
    }
  }

  // Fallback for 2026 SDUI Apply screens rendered without `role="dialog"`
  const actionBtn = findButtonByText(doc, (aria, btnText) => {
    const a = aria.toLowerCase();
    const t = btnText.toLowerCase();
    if (a.includes('view next page')) return false;
    return (
      t === 'submit application' ||
      a.includes('submit application') ||
      a.includes('continue to next step') ||
      a.includes('review your application')
    );
  });

  if (actionBtn && !actionBtn.closest('header, nav')) {
    let cur: HTMLElement | null = actionBtn.parentElement;
    let best: HTMLElement | null = null;
    for (let i = 0; i < 10 && cur && cur !== doc.body; i++) {
      if (isPageShellOrFilter(cur, doc)) break;
      const text = (cur.textContent || '').toLowerCase();
      if (
        text.includes('apply to ') ||
        text.includes('contact info') ||
        text.includes('select or upload a resume')
      ) {
        best = cur;
        if (text.includes('apply to ')) return cur;
      }
      cur = cur.parentElement;
    }
    if (best && !isPageShellOrFilter(best, doc)) return best;
  }

  return null;
}

function isFilterBarContainer(el: Element): boolean {
  const text = (el.textContent || '').toLowerCase();
  return text.includes('all filters') && (text.includes('past 24 hours') || text.includes('reset'));
}

/**
 * Finds the right-hand Job Details pane (containing BOTH the top card with Easy Apply
 * button AND the "About the job" section), never stopping inside the JD box alone and
 * never walking up into the page-wide filter bar / left-rail card list.
 */
export function findJobDetailsPane(doc: Document = document): HTMLElement | null {
  const classic = doc.querySelector<HTMLElement>(
    '.jobs-search__job-details--wrapper, .jobs-details__main-content, .scaffold-layout__detail'
  );
  if (classic && isElementDisplayed(classic)) return classic;

  // SDUI: start from "About the job" heading and walk UP until we include the top-card
  // job title link (`a[href*="/jobs/view/"]`), stopping BEFORE the filter bar or left card list.
  const headings = doc.querySelectorAll<HTMLElement>('h2, h3');
  for (const h of headings) {
    if ((h.textContent || '').trim().toLowerCase() === 'about the job') {
      let best: HTMLElement | null = null;
      let cur: HTMLElement | null = h.parentElement;
      for (let i = 0; i < 12 && cur && cur !== doc.body; i++) {
        if (isPageShellOrFilter(cur, doc) || isFilterBarContainer(cur)) break;
        if (cur.querySelectorAll(LINKEDIN_SELECTORS.jobCard).length > 1) break;
        if (cur.querySelectorAll('a[href*="/jobs/view/"]').length > 2) break;
        const hasTitleLinkOrCompany =
          cur.querySelector('a[href*="/jobs/view/"]') !== null ||
          cur.querySelector('a[href*="/company/"]') !== null;
        if (hasTitleLinkOrCompany) {
          best = cur;
          const hasApply = Array.from(cur.querySelectorAll('button, a, [role="button"]')).some((b) => {
            if (!isElementDisplayed(b)) return false;
            const txt = (b.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
            const href = (b.getAttribute('href') || '').toLowerCase();
            return txt === 'easy apply' || href.includes('opensduiapplyflow=true');
          });
          if (hasApply) return cur;
        }
        cur = cur.parentElement;
      }
      if (best) return best;
    }
  }
  return null;
}

const POSTED_AGO_RE = /\b\d+\s+(?:minute|hour|day|week|month)s?\s+ago\b/i;

function looksLikeJobCardText(text: string): boolean {
  if (text.length < 20 || text.length > 750) return false;
  const low = text.toLowerCase();
  return (
    POSTED_AGO_RE.test(text) ||
    low.includes('easy apply') ||
    low.includes('be an early applicant') ||
    low.includes('actively reviewing applicants')
  );
}

/**
 * Discovers job cards in both Classic LinkedIn (`/jobs/search/`) and 2026 SDUI
 * (`/jobs/search-results/`) DOMs — even when React wraps each card in its own
 * wrapper `<div>` or obfuscates all class names.
 */
export function discoverJobCards(doc: Document = document): HTMLElement[] {
  // 1. Classic selector
  const classic = Array.from(doc.querySelectorAll<HTMLElement>(LINKEDIN_SELECTORS.jobCard)).filter(isElementDisplayed);
  if (classic.length > 0) return classic;

  // 2. Explicit job-id / view-name selectors
  const byAttr = Array.from(
    doc.querySelectorAll<HTMLElement>(
      '[data-job-id], [data-view-name="job-card"], [data-view-name*="job-search-card"], [data-entity-urn*="jobPosting"]'
    )
  ).filter((el) => isElementDisplayed(el) && el.offsetHeight >= 48 && !el.closest('[role="dialog"]'));
  if (byAttr.length > 0) return byAttr;

  // 3. Structural SDUI discovery across wrapped or unwrapped cards
  const detailsPane = findJobDetailsPane(doc);
  const rawCandidates = Array.from(
    doc.querySelectorAll<HTMLElement>(
      'li, div[role="listitem"], div[role="button"], div[tabindex="0"], [componentkey], a[href*="/jobs/view/"]'
    )
  );

  const valid: HTMLElement[] = [];
  for (const el of rawCandidates) {
    if (!isElementDisplayed(el)) continue;
    if (el.closest('header, nav, footer, [role="dialog"], [aria-modal="true"]')) continue;
    if (detailsPane && detailsPane.contains(el)) continue;

    const rect = el.getBoundingClientRect();
    if (rect.height < 55 || rect.height > 380 || rect.width < 180 || rect.width > 800) continue;

    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!looksLikeJobCardText(text)) continue;

    valid.push(el);
  }

  // Keep innermost complete cards (drop outer containers that wrap another valid card)
  const innermost = valid.filter(
    (el) => !valid.some((other) => other !== el && el.contains(other))
  );

  return innermost;
}

/**
 * Extracts text for a named section (e.g., "About the job" or "About the company")
 * supporting both classic classes and 2026 SDUI heading sections.
 */
export function extractSectionText(doc: Document, classicSelector: string, headingTitle: string): string {
  const readReadable = (el: Element): string => {
    const raw =
      el instanceof HTMLElement && typeof el.innerText === 'string' && el.innerText.trim()
        ? el.innerText
        : el.textContent || '';
    return raw.replace(/\n{3,}/g, '\n\n').trim();
  };

  const classicEl = queryFirstDisplayed(doc, classicSelector);
  if (classicEl) {
    const txt = readReadable(classicEl);
    if (txt) return txt;
  }

  const target = headingTitle.toLowerCase();
  const headings = doc.querySelectorAll<HTMLElement>('h2, h3');
  for (const h of headings) {
    if (!isElementDisplayed(h)) continue;
    if ((h.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase() === target) {
      const section = h.closest('section') || h.parentElement?.parentElement || h.parentElement;
      if (section) {
        const txt = readReadable(section);
        if (txt) return txt;
      }
    }
  }
  return '';
}

/**
 * Finds the Easy Apply trigger (`<button>`, `<a>`, or `[role="button"]`) on the active
 * job detail pane, strictly ignoring top search filter pills ("Easy Apply filter").
 */
export function findEasyApplyTrigger(doc: Document = document): HTMLElement | null {
  const pane = findJobDetailsPane(doc);
  const searchRoots: ParentNode[] = pane ? [pane, doc] : [doc];

  for (const root of searchRoots) {
    for (const sel of LINKEDIN_SELECTORS.easyApplyButtonLocators) {
      const el = queryFirstDisplayed(root, sel);
      if (el && !el.closest('header, nav') && !el.hasAttribute('aria-pressed')) {
        return el;
      }
    }

    const controls = root.querySelectorAll<HTMLElement>('button, a, [role="button"]');
    for (const ctrl of controls) {
      if (!isElementDisplayed(ctrl)) continue;
      if (ctrl.closest('header, nav')) continue;
      if (ctrl.hasAttribute('aria-pressed') || ctrl.getAttribute('role') === 'switch') continue;

      const aria = (ctrl.getAttribute('aria-label') || '').trim().toLowerCase();
      if (aria.includes('filter')) continue;

      const rect = ctrl.getBoundingClientRect();
      if (rect.height > 0 && rect.height < 24) continue;
      // When falling back to document-wide search, ignore left-rail controls
      if (root === doc && window.innerWidth > 900 && rect.left > 0 && rect.left < window.innerWidth * 0.35) {
        continue;
      }

      const text = (ctrl.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      const href = (ctrl.getAttribute('href') || '').toLowerCase();
      if (
        href.includes('opensduiapplyflow=true') ||
        text === 'easy apply' ||
        aria.startsWith('easy apply') ||
        (aria.includes('easy apply') && text.includes('easy apply'))
      ) {
        return ctrl;
      }
    }
  }
  return null;
}
