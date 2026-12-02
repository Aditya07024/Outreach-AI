import { extractJsonObject, getFreeLlmClient, getFreeLlmModel } from '../utils/freeLlmClient';

function deterministicRoleFallback(currentRoles: string[], yearsOfExperience: number): string[] {
  const joined = currentRoles.join(' ').toLowerCase();
  const suggestions = new Set<string>();

  if (joined.includes('full stack') || joined.includes('fullstack')) {
    [
      'Software Engineer',
      'Full Stack Engineer',
      'Frontend Developer',
      'Backend Developer',
      'React Developer',
      'Node.js Developer',
      'Web Developer',
    ].forEach((r) => suggestions.add(r));
  }
  if (joined.includes('front')) {
    ['Frontend Engineer', 'React Developer', 'UI Developer', 'JavaScript Developer', 'Web Developer'].forEach((r) =>
      suggestions.add(r)
    );
  }
  if (joined.includes('back')) {
    ['Backend Engineer', 'Node.js Developer', 'API Developer', 'Software Engineer'].forEach((r) =>
      suggestions.add(r)
    );
  }
  if (joined.includes('python')) {
    ['Python Engineer', 'Backend Developer', 'Django Developer', 'FastAPI Developer'].forEach((r) =>
      suggestions.add(r)
    );
  }
  if (joined.includes('react')) {
    ['Frontend Developer', 'Next.js Developer', 'JavaScript Developer', 'UI Engineer'].forEach((r) =>
      suggestions.add(r)
    );
  }
  if (suggestions.size === 0) {
    ['Software Engineer', 'Software Developer', 'Associate Software Engineer', 'Web Developer'].forEach((r) =>
      suggestions.add(r)
    );
  }
  if (yearsOfExperience >= 0 && yearsOfExperience <= 2) {
    suggestions.add('Junior Software Engineer');
    suggestions.add('Associate Software Engineer');
  }

  const existingSet = new Set(currentRoles.map((r) => r.trim().toLowerCase()));
  return [...suggestions].filter((r) => !existingSet.has(r.toLowerCase())).slice(0, 8);
}

export async function suggestRelatedRoles(params: {
  currentRoles: string[];
  yearsOfExperience: number;
  headline?: string;
  summary?: string;
}): Promise<{ roles: string[]; source: 'llm' | 'fallback' }> {
  const client = getFreeLlmClient(8000);
  const existingSet = new Set((params.currentRoles || []).map((r) => r.trim().toLowerCase()));

  if (client) {
    try {
      const model = getFreeLlmModel();
      const completion = await client.chat.completions.create({
        model,
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content:
              'Return ONLY valid JSON: {"roles": ["Role 1", "Role 2", ...]}. Suggest 6 to 8 closely related LinkedIn job titles matching the user experience level. Do not include senior/staff/director/co-founder roles if experience <= 2 years.',
          },
          {
            role: 'user',
            content: `Current target roles: ${(params.currentRoles || []).join(', ') || 'Software Developer'}\nYears of experience: ${params.yearsOfExperience}\nHeadline: ${params.headline || 'N/A'}\nSummary: ${(params.summary || '').slice(0, 300)}`,
          },
        ],
      });

      const raw = completion.choices[0]?.message?.content || '';
      const parsed = extractJsonObject<{ roles?: unknown }>(raw);
      if (parsed && Array.isArray(parsed.roles)) {
        const clean = parsed.roles
          .map((r: unknown) => String(r || '').trim())
          .filter((r: string) => r.length > 1 && !existingSet.has(r.toLowerCase()))
          .slice(0, 8);
        if (clean.length > 0) {
          return { roles: clean, source: 'llm' };
        }
      }
    } catch {
      // Fall back quietly to deterministic role expansion
    }
  }

  return {
    roles: deterministicRoleFallback(params.currentRoles || [], params.yearsOfExperience ?? 0),
    source: 'fallback',
  };
}

export async function suggestAnswerForQuestion(params: {
  question: string;
  fieldType: string;
  options?: string[];
  section?: string;
  profile: {
    yearsOfExperience: number;
    currentCity: string;
    country: string;
    desiredSalary: number;
    noticePeriodDays: number;
    recentEmployer: string;
    headline: string;
    summary: string;
  };
}): Promise<{ suggestedAnswer: string; source: 'llm' | 'none' }> {
  const client = getFreeLlmClient(8000);
  if (!client) return { suggestedAnswer: '', source: 'none' };

  try {
    const model = getFreeLlmModel();
    const optionsLine =
      params.options && params.options.length > 0
        ? `\nAllowed options (pick EXACTLY one): ${params.options.filter((o) => o.toLowerCase() !== 'select an option').join(' | ')}`
        : '';

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'You are helping a job applicant answer a single LinkedIn Easy Apply form question. Reply with ONLY the concise answer value (no quotes, no explanation). For numeric/experience questions reply with only a number. If options are provided, return exact option text.',
        },
        {
          role: 'user',
          content: `Candidate: ${params.profile.yearsOfExperience} yrs exp, City: ${params.profile.currentCity}, Country: ${params.profile.country}, Recent employer: ${params.profile.recentEmployer}, Notice days: ${params.profile.noticePeriodDays}, Headline: ${params.profile.headline}\nSection: ${params.section || 'General'}\nField type: ${params.fieldType}\nQuestion: ${params.question}${optionsLine}`,
        },
      ],
    });

    const answer = (completion.choices[0]?.message?.content || '').trim().replace(/^["']|["']$/g, '');
    return { suggestedAnswer: answer, source: answer ? 'llm' : 'none' };
  } catch {
    return { suggestedAnswer: '', source: 'none' };
  }
}
