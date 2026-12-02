import OpenAI from 'openai';

/**
 * Returns a configured OpenAI-compatible client pointing to the FreeLLMAPI gateway,
 * or null if FREE_LLM_BASE_URL / FREE_LLM_API_KEY are missing or still placeholders.
 */
export function getFreeLlmClient(timeoutMs = 15000): OpenAI | null {
  const baseURL = (process.env.FREE_LLM_BASE_URL || '').trim();
  const apiKey = (process.env.FREE_LLM_API_KEY || '').trim();
  if (!baseURL || !apiKey || apiKey.includes('your_freellmapi_key')) {
    return null;
  }

  return new OpenAI({
    baseURL,
    apiKey,
    timeout: timeoutMs,
  });
}

export function getFreeLlmModel(): string {
  return (process.env.FREE_LLM_MODEL || '').trim() || 'auto';
}

/**
 * Extracts and parses the first JSON object from an LLM completion string,
 * tolerating markdown code fences or surrounding prose.
 */
export function extractJsonObject<T = Record<string, unknown>>(raw: string): T | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    try {
      return JSON.parse(jsonMatch[0]) as T;
    } catch {
      return null;
    }
  }
}
