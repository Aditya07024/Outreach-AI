import { LINKEDIN_SELECTORS, findButtonByText, isElementDisplayed } from './selectors';
import { humanPause, scrollIntoViewClean, waitForCondition } from './domActions';
import type { EasyApplyProfile, ResumeSummary } from './types';

const RESUME_FILE_RE = /([^\s\n/\\]+\.(?:pdf|docx?|PDF|DOCX?))/;
const DATE_RE = /(\d{1,2}\/\d{1,2}\/\d{2,4})/;

function baseNameStem(name: string): string {
  return name.replace(/\.(pdf|docx?)$/i, '').trim().toLowerCase();
}

export function normalizeResumeDate(raw: string): string {
  const m = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return raw.trim().toLowerCase();
  const month = String(parseInt(m[1], 10));
  const day = String(parseInt(m[2], 10));
  const year = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${month}/${day}/${year}`;
}

export interface ResumeCardCandidate {
  fileName: string;
  dateText: string;
  rawText: string;
}

export function matchResumeCardIndex(
  cards: ResumeCardCandidate[],
  targetName: string,
  targetDate: string
): number | null {
  const cleanName = targetName.trim();
  const cleanDate = targetDate.trim();
  if (!cleanName && !cleanDate) return null;

  const targetStem = baseNameStem(cleanName);
  const normTargetDate = cleanDate ? normalizeResumeDate(cleanDate) : '';

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const fileMatch = !cleanName
      ? true
      : card.fileName.trim().toLowerCase() === cleanName.toLowerCase() ||
        baseNameStem(card.fileName) === targetStem ||
        baseNameStem(card.fileName).includes(targetStem);

    if (!fileMatch) continue;

    if (!normTargetDate) {
      return i;
    }

    const cardDateMatch = card.dateText.match(DATE_RE) || card.rawText.match(DATE_RE);
    if (cardDateMatch && normalizeResumeDate(cardDateMatch[1]) === normTargetDate) {
      return i;
    }
    if (card.rawText.toLowerCase().includes(cleanDate.toLowerCase())) {
      return i;
    }
  }
  return null;
}

function getCardFileName(card: Element): string {
  const classic = (card.querySelector(LINKEDIN_SELECTORS.resumeCardFileName)?.textContent || '').trim();
  if (classic) return classic;
  const text = (card.textContent || '').trim();
  const m = text.match(RESUME_FILE_RE);
  return m ? m[1].trim() : '';
}

function getResumeCards(modal: Element): HTMLElement[] {
  const classic = Array.from(modal.querySelectorAll<HTMLElement>(LINKEDIN_SELECTORS.resumeCard)).filter(
    isElementDisplayed
  );
  if (classic.length > 0) return classic;

  // 2026 SDUI fallback: find clickable card items containing a resume filename (.pdf/.docx) + date
  const candidates = Array.from(
    modal.querySelectorAll<HTMLElement>('div, li, label, [role="radio"], [role="button"]')
  );
  const matches: HTMLElement[] = [];

  for (const el of candidates) {
    if (!isElementDisplayed(el)) continue;
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 8 || text.length > 220) continue;
    if (!RESUME_FILE_RE.test(text) || !DATE_RE.test(text)) continue;

    // Prefer the smallest/innermost card that contains both the filename and date (and usually a radio/button)
    const hasBetterChild = Array.from(el.children).some((child) => {
      const cText = (child.textContent || '').replace(/\s+/g, ' ').trim();
      return RESUME_FILE_RE.test(cText) && DATE_RE.test(cText);
    });
    if (hasBetterChild) continue;

    if (!matches.some((m) => m.contains(el) || el.contains(m))) {
      matches.push(el);
    }
  }

  return matches;
}

function isCardSelected(card: Element): boolean {
  if (card.classList.contains(LINKEDIN_SELECTORS.resumeCardSelectedClass)) return true;
  if (card.getAttribute('aria-checked') === 'true' || card.getAttribute('aria-selected') === 'true') return true;
  const aria = (card.getAttribute('aria-label') || '').trim().toLowerCase();
  if (aria === 'selected') return true;
  const radio = card.querySelector<HTMLInputElement>('input[type="radio"], input[type="checkbox"]');
  if (radio?.checked) return true;
  const roleRadio = card.querySelector('[role="radio"][aria-checked="true"], [aria-pressed="true"]');
  return Boolean(roleRadio);
}

async function selectResumeCard(card: HTMLElement): Promise<boolean> {
  if (isCardSelected(card)) return true;
  await scrollIntoViewClean(card);
  const toggleLabel = card.querySelector<HTMLElement>(LINKEDIN_SELECTORS.resumeCardToggleLabel);
  const radio = card.querySelector<HTMLInputElement>('input[type="radio"], [role="radio"]');
  const clickable =
    (toggleLabel && isElementDisplayed(toggleLabel) && toggleLabel) ||
    radio ||
    card.querySelector<HTMLElement>('button, label') ||
    card;

  clickable.click();
  await humanPause(350, 650);
  if (!isCardSelected(card) && clickable !== card) {
    card.click();
    await humanPause(300, 500);
  }
  return isCardSelected(card);
}

export interface ResumeStepOutcome {
  handled: boolean;
  resumeUsed: string;
}

/**
 * Handles LinkedIn's Resume Selection & Upload section inside Easy Apply (Classic + 2026 SDUI):
 * 1. Expands "Show N more resumes" if present.
 * 2. Tier 1: Matches an existing LinkedIn resume card by exact filename AND upload date (when provided).
 * 3. Tier 2: Injects the user's selected Outreach-AI PDF into `<input type="file">` via DataTransfer.
 * 4. Tier 3: Keeps LinkedIn's already-selected resume card if one is selected.
 */
export async function handleModalResumeSelection(
  modal: Element,
  profile: EasyApplyProfile,
  resumes: ResumeSummary[],
  alreadyHandledInJob: boolean
): Promise<ResumeStepOutcome> {
  const modalText = (modal.textContent || '').toLowerCase();
  const fileInput = modal.querySelector<HTMLInputElement>("input[type='file']");
  let cards = getResumeCards(modal);

  if (cards.length === 0 && !fileInput && !modalText.includes('select or upload a resume')) {
    return { handled: false, resumeUsed: '' };
  }

  // Expand collapsed LinkedIn resume list so all previously uploaded resumes are visible
  const showMoreBtn =
    modal.querySelector<HTMLButtonElement>(LINKEDIN_SELECTORS.resumeShowMoreBtn) ||
    findButtonByText(modal, (_aria, text) => /show\s+\d*\s*more\s+resumes?/i.test(text));
  if (showMoreBtn && isElementDisplayed(showMoreBtn)) {
    showMoreBtn.click();
    await humanPause(350, 600);
    cards = getResumeCards(modal);
  }

  const configuredResume = resumes.find((r) => r.id === profile.defaultResumeId);
  const preferredName = (profile.linkedInResumeName || configuredResume?.name || '').trim();
  const preferredDate = (profile.linkedInResumeDate || '').trim();

  // Tier 1: Match an existing LinkedIn resume card by exact name (+ upload date if provided)
  if (!profile.alwaysUploadResume && cards.length > 0 && (preferredName || preferredDate)) {
    const candidates: ResumeCardCandidate[] = cards.map((card) => {
      const rawText = (card.textContent || '').replace(/\s+/g, ' ').trim();
      const dateMatch = rawText.match(DATE_RE);
      return {
        fileName: getCardFileName(card),
        dateText: dateMatch ? dateMatch[1] : '',
        rawText,
      };
    });

    const matchedIdx = matchResumeCardIndex(candidates, preferredName, preferredDate);
    if (matchedIdx !== null) {
      const targetCard = cards[matchedIdx];
      await selectResumeCard(targetCard);
      const chosenMeta = candidates[matchedIdx];
      return {
        handled: true,
        resumeUsed: chosenMeta.dateText
          ? `${chosenMeta.fileName} (${chosenMeta.dateText})`
          : chosenMeta.fileName || preferredName,
      };
    }
  }

  // Tier 2: Upload the Outreach-AI PDF via DataTransfer if configured and not yet uploaded in this job
  if (!alreadyHandledInJob && fileInput && profile.defaultResumeId) {
    try {
      const response: { base64?: string; fileName?: string; error?: string } =
        await chrome.runtime.sendMessage({
          action: 'EASY_APPLY_FETCH_RESUME',
          resumeId: profile.defaultResumeId,
        });

      if (response?.base64) {
        const binary = atob(response.base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const safeName = (response.fileName || configuredResume?.name || 'resume').replace(/\.pdf$/i, '') + '.pdf';
        const file = new File([bytes], safeName, { type: 'application/pdf' });
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('input', { bubbles: true }));
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));

        const selectedAfterUpload = await waitForCondition(() => {
          const updatedCards = getResumeCards(modal);
          return updatedCards.find((c) => isCardSelected(c)) || null;
        }, 4500);

        if (selectedAfterUpload) {
          return { handled: true, resumeUsed: getCardFileName(selectedAfterUpload) || safeName };
        }
        return { handled: true, resumeUsed: safeName };
      }
    } catch {
      // Fall through cleanly to Tier 3 if synthetic upload is rejected
    }
  }

  // Tier 3: Keep LinkedIn's already-selected resume card (or select the first card if none selected)
  const selectedCard = cards.find((c) => isCardSelected(c));
  if (selectedCard) {
    return { handled: true, resumeUsed: getCardFileName(selectedCard) || 'LinkedIn Selected Resume' };
  }

  if (cards.length > 0) {
    await selectResumeCard(cards[0]);
    return { handled: true, resumeUsed: getCardFileName(cards[0]) || 'LinkedIn Top Resume' };
  }

  return { handled: false, resumeUsed: 'Previous resume' };
}
