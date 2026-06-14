import type { AiDraft, MaintenanceRunRequest, ProviderName } from '../types.js';

interface ProviderSettings {
  provider: ProviderName;
  apiKey?: string;
  model?: string;
}

export function getProviderSettings(): ProviderSettings {
  const requested = (process.env.AI_PROVIDER ?? 'demo').toLowerCase() as ProviderName;
  const provider: ProviderName = ['openai', 'anthropic', 'gemini', 'demo'].includes(requested) ? requested : 'demo';
  const apiKey =
    provider === 'openai'
      ? process.env.OPENAI_API_KEY
      : provider === 'anthropic'
        ? process.env.ANTHROPIC_API_KEY
        : provider === 'gemini'
          ? process.env.GEMINI_API_KEY
          : undefined;

  return {
    provider: apiKey ? provider : 'demo',
    apiKey,
    model: process.env.AI_MODEL
  };
}

export function providerPrompt(input: MaintenanceRunRequest): string {
  return [
    'You are RepairRelay AI, a maintenance triage engine for multifamily property managers.',
    'Return strict JSON only. No markdown.',
    'Classify the request, score urgency/habitability/safety from 0-100, select a vendor trade, write a resident message, and list missing info/troubleshooting.',
    'Allowed categories: plumbing, electrical, hvac, access-security, appliance, pest, structure, general.',
    'Allowed urgency: emergency, urgent, routine, monitor.',
    'Allowed trades: Plumbing, Electrical, HVAC, Locksmith, Appliance, Pest Control, General Maintenance.',
    `Resident request: ${JSON.stringify(input)}`
  ].join('\n');
}

export async function draftWithProvider(input: MaintenanceRunRequest): Promise<AiDraft | null> {
  const settings = getProviderSettings();
  if (settings.provider === 'demo' || !settings.apiKey) {
    return null;
  }

  const prompt = providerPrompt(input);

  try {
    if (settings.provider === 'openai') {
      return await callOpenAi(settings.apiKey, settings.model ?? 'gpt-4o-mini', prompt);
    }
    if (settings.provider === 'anthropic') {
      return await callAnthropic(settings.apiKey, settings.model ?? 'claude-3-5-haiku-latest', prompt);
    }
    if (settings.provider === 'gemini') {
      return await callGemini(settings.apiKey, settings.model ?? 'gemini-1.5-flash', prompt);
    }
  } catch (error) {
    console.warn('AI provider failed; falling back to deterministic maintenance engine.', error);
  }

  return null;
}

async function callOpenAi(apiKey: string, model: string, prompt: string): Promise<AiDraft | null> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return parseDraft(payload.choices?.[0]?.message?.content);
}

async function callAnthropic(apiKey: string, model: string, prompt: string): Promise<AiDraft | null> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      max_tokens: 900,
      temperature: 0.2,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { content?: Array<{ text?: string }> };
  return parseDraft(payload.content?.find((part) => part.text)?.text);
}

async function callGemini(apiKey: string, model: string, prompt: string): Promise<AiDraft | null> {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
    })
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  return parseDraft(payload.candidates?.[0]?.content?.parts?.[0]?.text);
}

function parseDraft(content: string | undefined): AiDraft | null {
  if (!content) return null;
  try {
    const cleaned = content.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned) as AiDraft;
    if (!parsed.category || !parsed.urgency || !parsed.trade || !parsed.residentMessage) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
