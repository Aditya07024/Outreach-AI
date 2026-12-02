import { LINKEDIN_SELECTORS, findButtonByText, findEasyApplyModal, queryFirstDisplayed } from './selectors';

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function randomBetween(minMs: number, maxMs: number): number {
  const low = Math.max(0, Math.min(minMs, maxMs));
  const high = Math.max(low, maxMs);
  return Math.floor(low + Math.random() * (high - low + 1));
}

export async function humanPause(minMs = 450, maxMs = 1100): Promise<void> {
  await sleep(randomBetween(minMs, maxMs));
}

export async function scrollIntoViewClean(el: Element, block: ScrollLogicalPosition = 'center'): Promise<void> {
  try {
    el.scrollIntoView({ behavior: 'auto', block });
  } catch {
    el.scrollIntoView();
  }
  await sleep(120);
}

/**
 * Sets an input/textarea value using React's underlying native prototype setter
 * so React controlled state picks up the update immediately.
 */
export function setReactNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

/**
 * Types text progressively with human-like cadence while staying React-compatible.
 */
export async function humanTypeReactInput(
  el: HTMLInputElement | HTMLTextAreaElement,
  text: string,
  triggerTypeahead = false
): Promise<void> {
  el.focus();
  setReactNativeValue(el, '');

  // For long paragraphs (cover letter / summary), type in short chunks to avoid sluggish waits
  if (text.length > 45) {
    setReactNativeValue(el, text);
    await humanPause(250, 500);
    return;
  }

  let acc = '';
  for (const ch of text) {
    acc += ch;
    setReactNativeValue(el, acc);
    await sleep(randomBetween(25, 85));
  }

  if (triggerTypeahead) {
    await sleep(900);
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', bubbles: true }));
    await sleep(180);
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
    await sleep(250);
  }
}

export function selectNativeOption(selectEl: HTMLSelectElement, index: number): void {
  const option = selectEl.options[index];
  if (!option) return;
  const descriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  selectEl.selectedIndex = index;
  if (descriptor?.set) {
    descriptor.set.call(selectEl, option.value);
  } else {
    selectEl.value = option.value;
  }
  selectEl.dispatchEvent(new Event('input', { bubbles: true }));
  selectEl.dispatchEvent(new Event('change', { bubbles: true }));
}

export async function waitForCondition<T>(
  check: () => T | null | false | undefined,
  timeoutMs = 5000,
  intervalMs = 150
): Promise<T | null> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const val = check();
    if (val) return val;
    await sleep(intervalMs);
  }
  return null;
}

export function isEasyApplyModalOpen(): boolean {
  return findEasyApplyModal(document) !== null;
}

export async function discardEasyApplyModal(): Promise<void> {
  if (!isEasyApplyModalOpen()) return;

  const closeBtn = queryFirstDisplayed(document, LINKEDIN_SELECTORS.modalCloseBtn);
  if (closeBtn) {
    closeBtn.click();
    await sleep(450);
  } else {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    await sleep(450);
  }

  const discardBtn = await waitForCondition(() => {
    const byAttr = queryFirstDisplayed(document, LINKEDIN_SELECTORS.discardConfirmBtn);
    if (byAttr) return byAttr;
    return findButtonByText(document, (_aria, text) => text.toLowerCase() === 'discard');
  }, 3500);

  if (discardBtn) {
    discardBtn.click();
    await waitForCondition(() => !isEasyApplyModalOpen(), 3000);
  }
}
