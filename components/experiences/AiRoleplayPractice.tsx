'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  CheckCheck,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  Mic,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type {
  LearnerProfile,
  RoleplayMessage,
  RoleplayScenarioInfo,
  RoleplayVocabularyTip,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import { playSuccessChime } from '@/lib/audio/soundEffects';
import {
  getChromeAiSystemHealth,
  isChromeLocalAiPreferred,
  subscribeChromeLocalAiPreference,
  tryChromeLocalProofread,
  tryChromeLocalRoleplayTurn,
} from '@/lib/chromeLocalAi';
import {
  getDefaultAccentForLocale,
  loadVoiceSelection,
} from '@/lib/voicePreferences';
import {
  recordLearnerActivity,
  recordWordReplay,
} from '@/lib/learnerRewards';
import { Button } from '@/components/tm-ui/Button';

interface AiRoleplayPracticeProps {
  learner: LearnerProfile;
  onWordSaved?: () => void;
}

interface RoleplayBubble {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  translation?: string;
  coachTip?: string;
  betterExpression?: string;
  keyVocabulary?: RoleplayVocabularyTip[];
  localEngine?: boolean;
}

interface BrowserSpeechLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((ev: { results?: { [i: number]: { [j: number]: { transcript?: string } } } }) => void) | null;
  start: () => void;
  abort: () => void;
}

type BrowserSpeechCtor = new () => BrowserSpeechLike;

function getSpeechCtor(): BrowserSpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: BrowserSpeechCtor;
    webkitSpeechRecognition?: BrowserSpeechCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isLearnerEligibleForRoleplay(learner: LearnerProfile): boolean {
  if (learner.ageYears >= 6) return true;
  return ['6-8', '9-11', '12-14', '15-18'].includes(learner.ageBand);
}

export function AiRoleplayPractice({
  learner,
  onWordSaved,
}: AiRoleplayPracticeProps) {
  const isVi = learner.preferences.interfaceLocale === 'vi';
  const learningLocale = learner.preferences.learningLocale || 'en';
  const explanationLocale = learner.preferences.explanationLocale || 'vi';
  const effectiveAgeBand = ['6-8', '9-11', '12-14', '15-18'].includes(learner.ageBand)
    ? learner.ageBand
    : learner.ageYears >= 15
      ? '15-18'
      : learner.ageYears >= 12
        ? '12-14'
        : learner.ageYears >= 9
          ? '9-11'
          : '6-8';

  const [scenarios, setScenarios] = useState<RoleplayScenarioInfo[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [loadingScenarios, setLoadingScenarios] = useState(true);
  const [messages, setMessages] = useState<RoleplayBubble[]>([]);
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showTranslations, setShowTranslations] = useState(true);
  const [savedTerms, setSavedTerms] = useState<Record<string, boolean>>({});
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [proofreaderReady, setProofreaderReady] = useState(false);
  const [proofreading, setProofreading] = useState(false);
  const [proofreadSuggestion, setProofreadSuggestion] = useState<{
    corrected: string;
    hasChanges: boolean;
  } | null>(null);

  const micRef = useRef<BrowserSpeechLike | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    const syncProofreader = () => {
      if (!isChromeLocalAiPreferred()) {
        setProofreaderReady(false);
        return;
      }
      void getChromeAiSystemHealth().then((health) => {
        if (active) {
          setProofreaderReady(Boolean(health?.tasks.proofreader?.ready));
        }
      });
    };
    syncProofreader();
    const unsub = subscribeChromeLocalAiPreference(syncProofreader);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingScenarios(true);
    apiClient
      .listRoleplayScenarios(effectiveAgeBand)
      .then((res) => {
        if (cancelled) return;
        setScenarios(res.scenarios);
        if (res.scenarios.length > 0) {
          setSelectedScenarioId((prev) =>
            res.scenarios.some((s) => s.id === prev) ? prev : res.scenarios[0].id
          );
        }
      })
      .catch(() => {
        if (!cancelled) setScenarios([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingScenarios(false);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveAgeBand]);

  const activeScenario =
    scenarios.find((s) => s.id === selectedScenarioId) ?? scenarios[0] ?? null;

  useEffect(() => {
    if (!activeScenario) return;
    setMessages([
      {
        id: `intro-${activeScenario.id}`,
        role: 'assistant',
        text: activeScenario.starterPromptEn,
        translation: activeScenario.starterTranslationVi,
      },
    ]);
    setSuggestedReplies(activeScenario.suggestedStarters);
    setErrorMsg(null);
    setInputText('');
  }, [activeScenario]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, sending]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (micRef.current) {
        try {
          micRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleSpeakLine = (text: string) => {
    const pref = loadVoiceSelection(learner.id, learningLocale);
    speakText({
      text,
      locale: learningLocale,
      accent: pref?.accent || getDefaultAccentForLocale(learningLocale),
      rate: learner.preferences.audioSpeed,
    });
  };

  const handleSaveVocab = (item: RoleplayVocabularyTip) => {
    const normalized = item.term.trim().toLowerCase();
    if (!normalized) return;
    recordWordReplay(
      learner.id,
      `roleplay:${normalized}`,
      item.term,
      learningLocale,
      {
        meaningVi: item.meaningVi,
        meaningEn: item.meaningEn,
      }
    );
    setSavedTerms((prev) => ({ ...prev, [normalized]: true }));
    playSuccessChime();
    onWordSaved?.();
  };

  const handleSend = async (overrideText?: string) => {
    if (!activeScenario || sending) return;
    const text = (overrideText ?? inputText).trim();
    if (!text) return;

    setSending(true);
    setErrorMsg(null);
    setProofreadSuggestion(null);
    setInputText('');

    const userBubble: RoleplayBubble = {
      id: `u-${Date.now().toString(36)}`,
      role: 'user',
      text,
    };

    const historyForApi: RoleplayMessage[] = messages
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userBubble]);

    try {
      // Local-first: try Chrome Built-in AI (Gemini Nano + Translator) when READY,
      // then transparently fall back to server `/api/v1/roleplay/turn`.
      const localRes = await tryChromeLocalRoleplayTurn({
        scenario: activeScenario,
        ageBand: effectiveAgeBand,
        learningLocale,
        explanationLocale,
        history: historyForApi,
        userMessage: text,
      });

      const res =
        localRes ??
        (await apiClient.sendRoleplayTurn({
          scenarioId: activeScenario.id,
          ageBand: effectiveAgeBand,
          learningLocale,
          explanationLocale,
          history: historyForApi,
          userMessage: text,
        }));

      const assistantBubble: RoleplayBubble = {
        id: `a-${Date.now().toString(36)}`,
        role: 'assistant',
        text: res.reply,
        translation: res.translation,
        coachTip: res.coachTip,
        betterExpression: res.betterExpression,
        keyVocabulary: res.keyVocabulary,
        localEngine: res.providerUsed === 'chrome_local',
      };

      setMessages((prev) => [...prev, assistantBubble]);
      setSuggestedReplies(res.suggestedReplies);
      playSuccessChime();
      recordLearnerActivity(learner.id, {
        kind: 'practice',
        sourceId: `roleplay-${activeScenario.id}`,
        wordsCount: Math.max(1, res.keyVocabulary.length),
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : isVi
            ? 'Chưa thể kết nối Gia sư Hội thoại AI lúc này.'
            : 'Unable to reach AI Roleplay right now.';
      setErrorMsg(message);
    } finally {
      setSending(false);
    }
  };

  const handleProofreadDraft = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || proofreading) return;
    setProofreading(true);
    try {
      const result = await tryChromeLocalProofread(trimmed);
      if (result) {
        const corrected = result.correctedInput.trim() || trimmed;
        setProofreadSuggestion({
          corrected,
          hasChanges: corrected.toLowerCase() !== trimmed.toLowerCase(),
        });
      }
    } finally {
      setProofreading(false);
    }
  };

  const handleToggleMic = () => {
    if (isListeningMic && micRef.current) {
      micRef.current.abort();
      micRef.current = null;
      setIsListeningMic(false);
      return;
    }
    const Ctor = getSpeechCtor();
    if (!Ctor) return;
    try {
      const rec = new Ctor();
      rec.lang = learningLocale.startsWith('vi') ? 'vi-VN' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      micRef.current = rec;
      rec.onstart = () => setIsListeningMic(true);
      rec.onend = () => {
        micRef.current = null;
        setIsListeningMic(false);
      };
      rec.onerror = () => {
        micRef.current = null;
        setIsListeningMic(false);
      };
      rec.onresult = (ev) => {
        const spoken = ev.results?.[0]?.[0]?.transcript?.trim();
        if (spoken) {
          setInputText((prev) => (prev ? `${prev} ${spoken}` : spoken));
        }
      };
      rec.start();
    } catch {
      setIsListeningMic(false);
    }
  };

  const handleReset = () => {
    if (!activeScenario) return;
    stopSpeaking();
    setMessages([
      {
        id: `intro-${activeScenario.id}-${Date.now().toString(36)}`,
        role: 'assistant',
        text: activeScenario.starterPromptEn,
        translation: activeScenario.starterTranslationVi,
      },
    ]);
    setSuggestedReplies(activeScenario.suggestedStarters);
    setErrorMsg(null);
    setInputText('');
  };

  const speechAvailable = Boolean(getSpeechCtor());

  return (
    <section
      aria-label={
        isVi
          ? 'Phòng luyện hội thoại AI an toàn cho học sinh 9–18 tuổi'
          : 'Safe AI Roleplay Practice for ages 9–18'
      }
      className="surface-card rounded-2xl p-5 sm:p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              {isVi ? 'Luyện hội thoại AI theo tình huống' : 'Situational AI Roleplay'}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-success-soft text-success text-[10px] font-semibold">
              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
              {isVi ? `An toàn lứa tuổi ${effectiveAgeBand}` : `Safe for ${effectiveAgeBand}`}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-strong">
            {isVi
              ? 'Thực hành giao tiếp song ngữ cùng AI Roleplay'
              : 'Practice Real-Life Conversations with AI Roleplay'}
          </h2>
          <p className="text-xs sm:text-sm text-muted max-w-2xl">
            {isVi
              ? 'Chọn một tình huống thực tế, trả lời bằng tiếng Anh (nhập chữ hoặc nói micro), nhận góp ý diễn đạt tự nhiên và lưu từ hay trực tiếp vào sổ tay SRS.'
              : 'Pick a real-world scenario, reply by typing or speaking, get gentle expression coaching, and save key vocabulary straight to your SRS notebook.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            icon={
              showTranslations ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )
            }
            onClick={() => setShowTranslations((v) => !v)}
          >
            {showTranslations
              ? isVi
                ? 'Ẩn dịch'
                : 'Hide translation'
              : isVi
                ? 'Hiện dịch'
                : 'Show translation'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
            onClick={handleReset}
          >
            {isVi ? 'Bắt đầu lại' : 'Restart'}
          </Button>
        </div>
      </div>

      {/* Scenario Selector */}
      {loadingScenarios ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 animate-pulse">
          <div className="h-20 rounded-xl surface-muted-strong" />
          <div className="h-20 rounded-xl surface-muted-strong" />
          <div className="h-20 rounded-xl surface-muted-strong" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {scenarios.map((scenario) => {
            const selected = activeScenario?.id === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => setSelectedScenarioId(scenario.id)}
                aria-pressed={selected}
                className={`text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-1 ${
                  selected
                    ? 'surface-selected'
                    : 'border-hairline glass hover:border-hairline-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-strong truncate">
                    {isVi ? scenario.titleVi : scenario.titleEn}
                  </p>
                  <span className="text-[10px] font-semibold text-accent shrink-0">
                    {scenario.cefrHint}
                  </span>
                </div>
                <p className="text-[11px] text-muted line-clamp-2 leading-snug">
                  {isVi ? scenario.summaryVi : scenario.summaryEn}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Dialogue Stage */}
      {activeScenario && (
        <div className="rounded-2xl border border-hairline surface-muted p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-hairline text-xs">
            <span className="font-semibold text-strong">
              {isVi ? activeScenario.partnerRoleVi : activeScenario.partnerRoleEn}
            </span>
            <span className="text-subtle">
              {isVi ? activeScenario.titleVi : activeScenario.titleEn}
            </span>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className={`flex flex-col gap-1.5 ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[80%] rounded-2xl px-4 py-3 space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-accent-solid text-white'
                      : 'border border-hairline glass text-strong'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm leading-relaxed">{msg.text}</p>
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => handleSpeakLine(msg.text)}
                        aria-label={isVi ? 'Nghe câu thoại' : 'Play line'}
                        className="p-1.5 rounded-lg text-accent hover:bg-accent-soft transition-colors shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {msg.role === 'assistant' && showTranslations && msg.translation && (
                    <p className="text-xs text-muted border-t border-hairline pt-1.5">
                      {msg.translation}
                    </p>
                  )}

                  {msg.role === 'assistant' && (msg.coachTip || msg.betterExpression) && (
                    <div className="rounded-xl surface-muted p-2.5 space-y-1 text-xs">
                      {msg.betterExpression && (
                        <p className="text-strong">
                          <span className="font-semibold text-accent">
                            {isVi ? 'Diễn đạt tự nhiên hơn:' : 'Natural phrasing:'}
                          </span>{' '}
                          “{msg.betterExpression}”
                        </p>
                      )}
                      {msg.coachTip && (
                        <p className="text-muted flex items-start gap-1.5">
                          <Sparkles
                            className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{msg.coachTip}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {msg.role === 'assistant' &&
                    msg.keyVocabulary &&
                    msg.keyVocabulary.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.keyVocabulary.map((vocab) => {
                          const key = vocab.term.trim().toLowerCase();
                          const saved = Boolean(savedTerms[key]);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleSaveVocab(vocab)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                                saved
                                  ? 'border-success bg-success-soft text-success'
                                  : 'border-hairline surface-base text-muted hover:text-strong hover:border-accent'
                              }`}
                            >
                              {saved ? (
                                <Check className="w-3 h-3" aria-hidden="true" />
                              ) : (
                                <BookmarkPlus className="w-3 h-3 text-accent" aria-hidden="true" />
                              )}
                              <span className="font-semibold text-strong">{vocab.term}</span>
                              <span className="text-subtle">
                                · {isVi ? vocab.meaningVi : vocab.meaningEn}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                </div>
              </motion.div>
            ))}

            {sending && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-hairline glass text-xs text-muted">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" aria-hidden="true" />
                <span>
                  {isVi ? 'Gia sư AI đang phản hồi...' : 'AI partner is replying...'}
                </span>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Suggested Quick Replies */}
          {suggestedReplies.length > 0 && !sending && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-subtle">
                {isVi ? 'Gợi ý câu trả lời nhanh (chạm để gửi):' : 'Quick reply ideas (tap to send):'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggestedReplies.map((reply) => (
                  <button
                    key={reply}
                    type="button"
                    onClick={() => void handleSend(reply)}
                    className="px-3 py-1.5 rounded-xl border border-hairline glass text-xs text-muted hover:text-strong hover:border-accent transition-colors text-left cursor-pointer"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            </div>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="notice notice-warning flex items-center gap-1.5 text-xs font-medium rounded-xl px-3 py-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </p>
          )}

          {proofreadSuggestion && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline glass px-3 py-2 text-xs">
              <div className="min-w-0 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                {proofreadSuggestion.hasChanges ? (
                  <span className="text-strong">
                    <span className="text-muted">
                      {isVi ? 'Gợi ý sửa câu: ' : 'Suggested fix: '}
                    </span>
                    <span className="font-medium">{proofreadSuggestion.corrected}</span>
                  </span>
                ) : (
                  <span className="text-success font-medium">
                    {isVi
                      ? 'Câu tiếng Anh của bạn đã chuẩn ngữ pháp!'
                      : 'Your English sentence looks great!'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {proofreadSuggestion.hasChanges && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setInputText(proofreadSuggestion.corrected);
                      setProofreadSuggestion(null);
                    }}
                  >
                    {isVi ? 'Áp dụng' : 'Apply'}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setProofreadSuggestion(null)}
                >
                  {isVi ? 'Đóng' : 'Dismiss'}
                </Button>
              </div>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="flex items-center gap-2 pt-1"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                if (proofreadSuggestion) setProofreadSuggestion(null);
              }}
              maxLength={320}
              disabled={sending}
              placeholder={
                isVi
                  ? 'Nhập câu trả lời tiếng Anh của bạn...'
                  : 'Type your response in English...'
              }
              aria-label={isVi ? 'Nhập lời thoại hội thoại AI' : 'Type your roleplay reply'}
              className="field flex-1"
            />
            {proofreaderReady && (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={sending || proofreading || inputText.trim().length < 3}
                onClick={() => void handleProofreadDraft()}
                aria-label={isVi ? 'Kiểm tra ngữ pháp trên máy' : 'Proofread sentence locally'}
                icon={
                  proofreading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  )
                }
              >
                <span className="hidden sm:inline">
                  {isVi ? 'Sửa câu' : 'Proofread'}
                </span>
              </Button>
            )}
            {speechAvailable && (
              <Button
                type="button"
                variant={isListeningMic ? 'danger' : 'secondary'}
                size="lg"
                onClick={handleToggleMic}
                aria-label={isVi ? 'Nói bằng micro' : 'Speak with microphone'}
                icon={
                  isListeningMic ? (
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  )
                }
              >
                {isListeningMic ? (isVi ? 'Dừng' : 'Stop') : isVi ? 'Nói' : 'Speak'}
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={sending || !inputText.trim()}
              icon={<Send className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {isVi ? 'Gửi' : 'Send'}
            </Button>
          </form>
        </div>
      )}
    </section>
  );
}
