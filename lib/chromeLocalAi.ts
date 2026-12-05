'use client';

import {
  CHROME_AI_ERROR_CODES,
  CHROME_TASK_MODEL_CATALOG,
  checkSystemHealth,
  detectLanguage,
  disposeAll,
  downloadModelById,
  ensureModelReady,
  extractJSON,
  generateText,
  getAllModelsStatus,
  proofread,
  rewriteText,
  summarize,
  toChromeAIError,
  translateObject,
  type AllModelsStatusReport,
  type ChromeAIError,
  type ChromeAIErrorCode,
  type ChromeAITaskType,
  type LanguageDetectionResult,
  type ModelStatusEntry,
  type ProofreadResult,
  type RewriterTone,
  type SystemHealthReport,
} from '@tuanmjnh/tm-chrome-ai';
import { getUiMessages } from '@/lib/i18n/messages';
import type {
  DictionaryLookupResult,
  RoleplayMessage,
  RoleplayScenarioInfo,
  RoleplayTurnResponse,
  RoleplayVocabularyTip,
} from '@/packages/contracts/types';

const PREF_STORAGE_KEY = 'tm-lingo:chrome-local-ai:preferred';
const PREF_EVENT = 'tm-lingo:chrome-local-ai:change';

export type ManagedChromeAiTask = ChromeAITaskType;

export const MANAGED_CHROME_AI_TASKS: readonly ManagedChromeAiTask[] = [
  'language-model',
  'translator',
  'language-detector',
  'summarizer',
  'writer',
  'rewriter',
  'proofreader',
] as const;

export type ChromeAiDownloadResult =
  | { ok: true; entry?: ModelStatusEntry }
  | { ok: false; code: ChromeAIErrorCode; error: ChromeAIError };

export function isChromeLocalAiPreferred(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(PREF_STORAGE_KEY);
    if (raw === null) return true; // Local-first by default when Chrome AI is READY
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function setChromeLocalAiPreferred(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREF_STORAGE_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent(PREF_EVENT, { detail: enabled }));
  } catch {
    // ignore storage errors
  }
}

export function subscribeChromeLocalAiPreference(
  listener: (enabled: boolean) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener(isChromeLocalAiPreferred());
  window.addEventListener(PREF_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(PREF_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export async function getChromeAiSystemHealth(): Promise<SystemHealthReport | null> {
  if (typeof window === 'undefined') return null;
  try {
    return await checkSystemHealth();
  } catch {
    return null;
  }
}

export async function getChromeAiAllModelsStatus(): Promise<AllModelsStatusReport | null> {
  if (typeof window === 'undefined') return null;
  try {
    return await getAllModelsStatus();
  } catch {
    return null;
  }
}

/**
 * Maps a `ChromeAIError` (or any thrown error) via its structured `code` and
 * `messageParams` into the active TM-Lingo UI locale (`vi` or `en`).
 */
export function formatChromeAiError(
  err: unknown,
  interfaceLocale: string,
  fallbackApiName?: string
): string {
  const aiError = toChromeAIError(err);
  const messages = getUiMessages(interfaceLocale).chromeAi;
  const code = aiError.code as keyof typeof messages.errors;
  const template =
    messages.errors[code] ?? messages.errors[CHROME_AI_ERROR_CODES.UNKNOWN];

  const params: Record<string, string | number> = {
    apiName: fallbackApiName || 'Chrome AI',
    ...(aiError.messageParams ?? {}),
  };

  return template.replace(/\{(\w+)\}/g, (_match, key: string) =>
    params[key] !== undefined ? String(params[key]) : ''
  );
}

export async function downloadChromeAiTask(
  taskType: ManagedChromeAiTask,
  onProgress?: (percent: number) => void,
  options?: { signal?: AbortSignal }
): Promise<ChromeAiDownloadResult> {
  if (typeof window === 'undefined') {
    const error = toChromeAIError(
      new Error('Browser runtime is unavailable.'),
      CHROME_AI_ERROR_CODES.UNSUPPORTED
    );
    return { ok: false, code: error.code, error };
  }

  const signal = options?.signal;
  try {
    if (taskType === 'language-model') {
      const entry = await downloadModelById(
        'language-model',
        { expectedOutputs: [{ type: 'text', languages: ['en'] }], signal },
        (percent) => onProgress?.(percent)
      );
      return { ok: true, entry };
    }

    if (taskType === 'translator') {
      await ensureModelReady(
        'translator',
        { sourceLanguage: 'en', targetLanguage: 'vi', signal },
        (percent) => onProgress?.(Math.round(percent * 0.5))
      );
      const entry = await downloadModelById(
        'translator',
        { sourceLanguage: 'vi', targetLanguage: 'en', signal },
        (percent) => onProgress?.(50 + Math.round(percent * 0.5))
      );
      return { ok: true, entry };
    }

    if (taskType === 'language-detector') {
      const entry = await downloadModelById(
        'language-detector',
        { expectedInputLanguages: ['en', 'vi'], signal },
        (percent) => onProgress?.(percent)
      );
      return { ok: true, entry };
    }

    if (taskType === 'summarizer') {
      const entry = await downloadModelById(
        'summarizer',
        { type: 'tldr', length: 'short', format: 'plain-text', signal },
        (percent) => onProgress?.(percent)
      );
      return { ok: true, entry };
    }

    if (taskType === 'writer') {
      const entry = await downloadModelById(
        'writer',
        { tone: 'neutral', format: 'plain-text', length: 'short', signal },
        (percent) => onProgress?.(percent)
      );
      return { ok: true, entry };
    }

    if (taskType === 'rewriter') {
      const entry = await downloadModelById(
        'rewriter',
        { tone: 'as-is', format: 'plain-text', length: 'as-is', signal },
        (percent) => onProgress?.(percent)
      );
      return { ok: true, entry };
    }

    if (taskType === 'proofreader') {
      const entry = await downloadModelById(
        'proofreader',
        { expectedInputLanguages: ['en'], signal },
        (percent) => onProgress?.(percent)
      );
      return { ok: true, entry };
    }

    const error = toChromeAIError(
      new Error(`Unknown Chrome AI model: ${String(taskType)}`),
      CHROME_AI_ERROR_CODES.INVALID_INPUT
    );
    return { ok: false, code: error.code, error };
  } catch (err) {
    const error = toChromeAIError(err);
    return { ok: false, code: error.code, error };
  }
}

export function releaseChromeAiSessions(): void {
  if (typeof window === 'undefined') return;
  try {
    disposeAll();
  } catch {
    // ignore cleanup failures
  }
}

interface RawLocalRoleplayJson {
  reply?: string;
  translation?: string;
  coachTip?: string;
  betterExpression?: string;
  suggestedReplies?: string[];
  keyVocabulary?: Array<{
    term?: string;
    meaningVi?: string;
    meaningEn?: string;
  }>;
}

/**
 * Local-first Chrome Built-in AI runner for Roleplay Practice (ages 9-18).
 * Returns null immediately when disabled, unsupported, or not yet downloaded so
 * callers fall back transparently to the server `/api/v1/roleplay/turn` route.
 */
export async function tryChromeLocalRoleplayTurn(input: {
  scenario: RoleplayScenarioInfo;
  ageBand: string;
  learningLocale: string;
  explanationLocale: string;
  history: RoleplayMessage[];
  userMessage: string;
}): Promise<RoleplayTurnResponse | null> {
  if (!isChromeLocalAiPreferred()) return null;
  const health = await getChromeAiSystemHealth();
  if (!health?.tasks['language-model']?.ready) return null;

  try {
    const recentHistory = input.history
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Learner' : 'Partner'}: ${m.text}`)
      .join('\n');

    const prompt = [
      `You are a friendly, child-safe English conversation partner for a ${input.ageBand} learner.`,
      `Scenario: ${input.scenario.titleEn} (Role: ${input.scenario.partnerRoleEn}) — ${input.scenario.summaryEn}`,
      `Conversation so far:\n${recentHistory || '(Start of conversation)'}`,
      `Learner just said: "${input.userMessage}"`,
      'Reply naturally in 1–2 short encouraging English sentences, give a concise coaching tip, optionally suggest a smoother expression if needed, provide 2 short suggested replies for the learner, and list 1–2 useful vocabulary words from your reply.',
    ].join('\n\n');

    const raw = await extractJSON<RawLocalRoleplayJson>(
      prompt,
      '{ "reply": string, "translation": string, "coachTip": string, "betterExpression": string, "suggestedReplies": string[], "keyVocabulary": [{ "term": string, "meaningVi": string, "meaningEn": string }] }',
      {
        temperature: 0.6,
        responseSchema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            translation: { type: 'string' },
            coachTip: { type: 'string' },
            betterExpression: { type: 'string' },
            suggestedReplies: { type: 'array', items: { type: 'string' } },
            keyVocabulary: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  term: { type: 'string' },
                  meaningVi: { type: 'string' },
                  meaningEn: { type: 'string' },
                },
                required: ['term', 'meaningEn'],
              },
            },
          },
          required: ['reply'],
        },
      }
    );

    const reply = String(raw?.reply || '').trim();
    if (!reply) return null;

    let translation = String(raw?.translation || '').trim();
    let coachTip = String(raw?.coachTip || '').trim();
    const betterExpression = String(raw?.betterExpression || '').trim() || undefined;

    // Enrich Vietnamese translation via Chrome's fast on-device Translator if ready
    if (
      input.explanationLocale === 'vi' &&
      health.translatorPairs.enToVi === 'available'
    ) {
      try {
        const toTranslate: { translation: string; coachTip: string } = {
          translation: translation || reply,
          coachTip: coachTip || '',
        };
        const translated = await translateObject(toTranslate, 'en', 'vi');
        if (translated.translation?.trim()) {
          translation = translated.translation.trim();
        }
        if (coachTip && translated.coachTip?.trim()) {
          coachTip = translated.coachTip.trim();
        }
      } catch {
        // keep original text if translator fails
      }
    }

    const suggestedReplies = Array.isArray(raw?.suggestedReplies)
      ? raw.suggestedReplies
          .map((item) => String(item || '').trim())
          .filter(Boolean)
          .slice(0, 3)
      : [];

    const keyVocabulary: RoleplayVocabularyTip[] = Array.isArray(raw?.keyVocabulary)
      ? raw.keyVocabulary
          .map((v) => ({
            term: String(v?.term || '').trim(),
            meaningVi: String(v?.meaningVi || v?.meaningEn || '').trim(),
            meaningEn: String(v?.meaningEn || v?.meaningVi || '').trim(),
          }))
          .filter((v) => v.term.length > 0 && v.meaningEn.length > 0)
          .slice(0, 3)
      : [];

    return {
      reply,
      translation: translation || reply,
      coachTip:
        coachTip ||
        (input.explanationLocale === 'vi'
          ? 'Tuyệt vời! Bạn hãy thử nói tiếp thành câu đầy đủ nhé.'
          : 'Great job! Try replying with a full sentence.'),
      betterExpression:
        betterExpression &&
        betterExpression.toLowerCase() !== input.userMessage.trim().toLowerCase()
          ? betterExpression
          : undefined,
      suggestedReplies:
        suggestedReplies.length > 0
          ? suggestedReplies
          : input.scenario.suggestedStarters.slice(0, 2),
      keyVocabulary,
      providerUsed: 'chrome_local',
      modelUsed: 'gemini-nano',
    };
  } catch {
    return null;
  }
}

/**
 * Checks an English sentence on-device using Chrome's lightweight Proofreader
 * Small Expert Model (`proofreader_small_expert_model`).
 */
export async function tryChromeLocalProofread(
  text: string
): Promise<ProofreadResult | null> {
  const trimmed = text.trim();
  if (!trimmed || !isChromeLocalAiPreferred()) return null;
  const health = await getChromeAiSystemHealth();
  if (!health?.tasks.proofreader?.ready) return null;

  try {
    return await proofread(trimmed, {
      expectedInputLanguages: ['en'],
    });
  } catch {
    return null;
  }
}

interface RawLocalDictionaryJson {
  word?: string;
  partOfSpeech?: string;
  phonetic?: string;
  meaningVi?: string;
  meaningEn?: string;
  example?: string;
}

/**
 * Local-first contextual dictionary lookup via Gemini Nano + Translator.
 * Ideal for offline story reading or zero-latency fallback when cloud API is unavailable.
 */
export async function tryChromeLocalDictionaryLookup(input: {
  word: string;
  sentence?: string;
  sourceLocale?: string;
  targetLocale?: string;
  ageBand?: string;
}): Promise<DictionaryLookupResult | null> {
  if (!isChromeLocalAiPreferred()) return null;
  const health = await getChromeAiSystemHealth();
  if (!health?.tasks['language-model']?.ready) return null;

  const cleanWord = input.word.trim();
  if (!cleanWord) return null;

  try {
    const prompt = [
      `Define the English word "${cleanWord}" for a learner in age group ${input.ageBand || '6-11'}.`,
      input.sentence ? `Context sentence: "${input.sentence}"` : '',
      'Provide part of speech, IPA phonetic if known, a simple child-friendly English meaning, Vietnamese meaning, and one short example sentence.',
    ]
      .filter(Boolean)
      .join('\n');

    const raw = await extractJSON<RawLocalDictionaryJson>(
      prompt,
      '{ "word": string, "partOfSpeech": string, "phonetic": string, "meaningEn": string, "meaningVi": string, "example": string }',
      {
        temperature: 0.2,
        responseSchema: {
          type: 'object',
          properties: {
            word: { type: 'string' },
            partOfSpeech: { type: 'string' },
            phonetic: { type: 'string' },
            meaningEn: { type: 'string' },
            meaningVi: { type: 'string' },
            example: { type: 'string' },
          },
          required: ['meaningEn'],
        },
      }
    );

    const meaningEn = String(raw?.meaningEn || '').trim();
    if (!meaningEn) return null;

    let meaningVi = String(raw?.meaningVi || '').trim();
    if (
      (!meaningVi || meaningVi.toLowerCase() === meaningEn.toLowerCase()) &&
      health.translatorPairs.enToVi === 'available'
    ) {
      try {
        const translated = await translateObject({ meaningVi: meaningEn }, 'en', 'vi');
        if (translated.meaningVi?.trim()) {
          meaningVi = translated.meaningVi.trim();
        }
      } catch {
        // ignore translation fallback errors
      }
    }

    const normalized = cleanWord.toLowerCase().replace(/[^a-z0-9'-]/g, '');
    return {
      word: String(raw?.word || cleanWord).trim() || cleanWord,
      normalized: normalized || cleanWord.toLowerCase(),
      partOfSpeech: String(raw?.partOfSpeech || '').trim() || undefined,
      phonetic: String(raw?.phonetic || '').trim() || undefined,
      meaningEn,
      meaningVi: meaningVi || meaningEn,
      example: String(raw?.example || '').trim() || undefined,
      source: 'ai',
    };
  } catch {
    return null;
  }
}

/**
 * Summarizes a story or chapter completely on-device using Chrome's lightweight
 * Summarizer (`summarizer_small_expert_model`) or Gemini Nano fallback.
 */
export async function tryChromeLocalStorySummary(input: {
  title: string;
  text: string;
  outputLocale: string;
}): Promise<{ summary: string; engine: 'summarizer' | 'language-model' } | null> {
  if (!isChromeLocalAiPreferred()) return null;
  const trimmed = input.text.trim();
  if (trimmed.length < 40) return null;

  const health = await getChromeAiSystemHealth();
  if (!health) return null;

  const wantVi = input.outputLocale.toLowerCase().startsWith('vi');

  // 1. Prefer lightweight Small Expert Model (Summarizer)
  if (health.tasks.summarizer?.ready) {
    try {
      const enSummary = await summarize(trimmed.slice(0, 6000), {
        type: 'tldr',
        length: 'short',
        format: 'plain-text',
        context: `Children's bilingual story titled "${input.title}". Keep it warm, clear, and easy to understand.`,
      });
      const cleanEn = enSummary.trim();
      if (cleanEn) {
        if (wantVi && health.translatorPairs.enToVi === 'available') {
          try {
            const translated = await translateObject({ text: cleanEn }, 'en', 'vi');
            if (translated.text?.trim()) {
              return { summary: translated.text.trim(), engine: 'summarizer' };
            }
          } catch {
            // fall through to English summary
          }
        }
        return { summary: cleanEn, engine: 'summarizer' };
      }
    } catch {
      // fall through to LanguageModel
    }
  }

  // 2. Fallback to Gemini Nano LanguageModel
  if (health.tasks['language-model']?.ready) {
    try {
      const res = await generateText(
        `Summarize this story titled "${input.title}" in 2 short, warm sentences for a young language learner:\n\n${trimmed.slice(0, 4000)}`,
        {
          outputLanguage: wantVi ? 'vi' : 'en',
          temperature: 0.4,
        }
      );
      if (res.content.trim()) {
        return { summary: res.content.trim(), engine: 'language-model' };
      }
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Identifies input language on-device using Chrome's lightweight LanguageDetector
 * (`TranslateKit`, ~20-40 MB).
 */
export async function tryChromeLocalDetectLanguage(
  text: string
): Promise<LanguageDetectionResult[] | null> {
  const trimmed = text.trim();
  if (!trimmed || !isChromeLocalAiPreferred()) return null;
  const health = await getChromeAiSystemHealth();
  if (!health?.tasks['language-detector']?.ready) return null;
  try {
    return await detectLanguage(trimmed);
  } catch {
    return null;
  }
}

/**
 * Rewrites/polishes an English sentence on-device using Chrome's lightweight
 * Rewriter LoRA adapter (`laya_en_wint8 / laya_ml_wint8`).
 */
export async function tryChromeLocalRewrite(
  text: string,
  tone: RewriterTone = 'as-is'
): Promise<string | null> {
  const trimmed = text.trim();
  if (!trimmed || !isChromeLocalAiPreferred()) return null;
  const health = await getChromeAiSystemHealth();
  if (!health?.tasks.rewriter?.ready) return null;
  try {
    const rewritten = await rewriteText(trimmed, {
      tone,
      format: 'plain-text',
    });
    const clean = rewritten.trim();
    return clean || null;
  } catch {
    return null;
  }
}

export function getChromeAiTaskMeta(task: ChromeAITaskType) {
  return CHROME_TASK_MODEL_CATALOG[task];
}

export function getChromeAiTaskLabel(
  task: ChromeAITaskType,
  localeOrIsVi: string | boolean
): { title: string; shortTitle: string; subtitle: string; note: string } {
  const locale =
    typeof localeOrIsVi === 'boolean'
      ? localeOrIsVi
        ? 'vi'
        : 'en'
      : localeOrIsVi;
  const localized = getUiMessages(locale).chromeAi.models[task];
  if (localized) return localized;
  const fallback = CHROME_TASK_MODEL_CATALOG[task];
  return {
    title: fallback?.apiName ?? task,
    shortTitle: fallback?.apiName ?? task,
    subtitle: fallback?.modelHint ?? '',
    note: fallback?.purpose ?? '',
  };
}

