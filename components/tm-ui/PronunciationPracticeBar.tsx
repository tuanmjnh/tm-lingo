'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { playGentleTryAgain, playSuccessChime } from '@/lib/audio/soundEffects';
import { apiClient } from '@/lib/apiClient';

interface PronunciationPracticeBarProps {
  targetText: string;
  spokenLocale: string;
  accent?: string;
  isVi: boolean;
  onPlayModel: () => void;
  onPronunciationSuccess?: (score: number) => void;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal?: boolean;
      [altIndex: number]: {
        transcript?: string;
        confidence?: number;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function resolveRecognitionLang(locale: string, accent?: string): string {
  if (accent && /^[a-z]{2}-[A-Z]{2}$/.test(accent)) return accent;
  const base = locale.toLowerCase().split(/[-_]/)[0];
  if (base === 'vi') return 'vi-VN';
  if (base === 'en') return 'en-US';
  if (base === 'ja') return 'ja-JP';
  if (base === 'ko') return 'ko-KR';
  if (base === 'fr') return 'fr-FR';
  if (base === 'es') return 'es-ES';
  if (base === 'zh') return 'zh-CN';
  return locale || 'en-US';
}

function normalizePhrase(input: string, stripDiacritics: boolean): string {
  let out = input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripDiacritics) {
    out = out.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  return out;
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function scorePronunciation(
  target: string,
  spoken: string,
  locale: string
): number {
  const isViTarget = locale.toLowerCase().startsWith('vi');
  const tExact = normalizePhrase(target, false);
  const sExact = normalizePhrase(spoken, false);
  if (!tExact || !sExact) return 0;
  if (tExact === sExact) return 100;

  const tBase = normalizePhrase(target, !isViTarget);
  const sBase = normalizePhrase(spoken, !isViTarget);
  if (tBase === sBase) return 96;

  const targetTokens = tBase.split(' ').filter(Boolean);
  const spokenTokens = sBase.split(' ').filter(Boolean);
  const matchedTokens = targetTokens.filter((tok) =>
    spokenTokens.some(
      (sTok) =>
        sTok === tok ||
        (tok.length >= 3 && levenshteinDistance(tok, sTok) <= 1)
    )
  ).length;
  const tokenRatio =
    targetTokens.length > 0 ? matchedTokens / targetTokens.length : 0;

  const maxLen = Math.max(tBase.length, sBase.length);
  const charSim =
    maxLen > 0 ? 1 - levenshteinDistance(tBase, sBase) / maxLen : 0;

  let relaxedBoost = 0;
  if (isViTarget) {
    const tNoTone = normalizePhrase(target, true);
    const sNoTone = normalizePhrase(spoken, true);
    if (tNoTone === sNoTone) {
      relaxedBoost = 0.12;
    }
  }

  const combined = Math.min(
    1,
    tokenRatio * 0.55 + charSim * 0.45 + relaxedBoost
  );
  return Math.max(0, Math.min(100, Math.round(combined * 100)));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Invalid audio data'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to encode audio clip'));
    reader.readAsDataURL(blob);
  });
}

export function PronunciationPracticeBar({
  targetText,
  spokenLocale,
  accent,
  isVi,
  onPlayModel,
  onPronunciationSuccess,
}: PronunciationPracticeBarProps) {
  const [status, setStatus] = useState<
    'idle' | 'listening' | 'recording' | 'analyzing'
  >('idle');
  const [transcript, setTranscript] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [aiTip, setAiTip] = useState<string | null>(null);
  const [evalSource, setEvalSource] = useState<'browser' | 'ai' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [playingRecording, setPlayingRecording] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const recordedAudioRef = useRef<HTMLAudioElement | null>(null);
  const recordedUrlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const onSuccessRef = useRef(onPronunciationSuccess);
  onSuccessRef.current = onPronunciationSuccess;

  const hasBrowserSpeech = Boolean(getSpeechRecognitionCtor());
  const hasMediaRecorder =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const stopAllCapture = () => {
    if (recordTimerRef.current) {
      window.clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (recordedAudioRef.current) {
      recordedAudioRef.current.pause();
      recordedAudioRef.current = null;
    }
    setPlayingRecording(false);
    setStatus('idle');
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopAllCapture();
      if (recordedUrlRef.current) {
        URL.revokeObjectURL(recordedUrlRef.current);
        recordedUrlRef.current = null;
      }
    };
  }, []);

  const evaluateRecordedClipWithAI = async (blob: Blob) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setStatus('idle');
      return;
    }
    if (blob.size < 400 || blob.size > 1_900_000) {
      setStatus('idle');
      return;
    }

    setStatus('analyzing');
    try {
      const audioBase64 = await blobToBase64(blob);
      const res = await apiClient.evaluatePronunciation({
        targetText,
        spokenLocale,
        mimeType: blob.type || 'audio/webm',
        audioBase64,
      });
      if (!mountedRef.current) return;
      setTranscript(res.transcript || targetText);
      setScore(res.score);
      setAiTip(isVi ? res.tipVi : res.tipEn);
      setEvalSource('ai');
      if (res.score >= 72) {
        playSuccessChime();
        onSuccessRef.current?.(res.score);
      } else {
        playGentleTryAgain();
      }
    } catch (err) {
      if (!mountedRef.current) return;
      // Keep local recorded playback usable even if AI scoring is unavailable
      const msg = err instanceof Error ? err.message : '';
      setErrorMsg(
        msg.includes('not configured')
          ? isVi
            ? 'Đã ghi âm xong! Bạn có thể nghe lại giọng đọc bên dưới (chấm điểm AI cần cấu hình API key trên máy chủ).'
            : 'Recording saved! Play back your voice below (AI scoring requires a configured server API key).'
          : isVi
            ? 'Chưa thể chấm điểm AI lúc này, nhưng bạn vẫn có thể nghe lại bản ghi âm bên dưới.'
            : 'AI scoring is temporarily unavailable, but you can still play back your recording below.'
      );
    } finally {
      if (mountedRef.current) {
        setStatus('idle');
      }
    }
  };

  const startRecordingWithAiFallback = async () => {
    if (!hasMediaRecorder) {
      setErrorMsg(
        isVi
          ? 'Trình duyệt hiện tại chưa hỗ trợ micro để luyện nói.'
          : 'This browser does not support microphone capture.'
      );
      return;
    }

    setErrorMsg(null);
    setTranscript(null);
    setScore(null);
    setAiTip(null);
    setEvalSource(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        if (recordTimerRef.current) {
          window.clearTimeout(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        if (chunks.length > 0) {
          const blob = new Blob(chunks, {
            type: recorder.mimeType || 'audio/webm',
          });
          if (recordedUrlRef.current) {
            URL.revokeObjectURL(recordedUrlRef.current);
          }
          const nextUrl = URL.createObjectURL(blob);
          recordedUrlRef.current = nextUrl;
          setRecordedUrl(nextUrl);
          void evaluateRecordedClipWithAI(blob);
        } else {
          setStatus('idle');
        }
      };

      recorder.start();
      setStatus('recording');
      recordTimerRef.current = window.setTimeout(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 4500);
    } catch {
      setStatus('idle');
      setErrorMsg(
        isVi
          ? 'Chưa được cấp quyền micro. Hãy cho phép micro trên trình duyệt rồi thử lại.'
          : 'Microphone permission was denied. Please allow mic access and try again.'
      );
    }
  };

  const handleToggleSpeak = () => {
    if (status === 'listening' || status === 'recording') {
      if (status === 'recording' && mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
        return;
      }
      stopAllCapture();
      return;
    }
    if (status === 'analyzing') return;

    setErrorMsg(null);
    setTranscript(null);
    setScore(null);
    setAiTip(null);
    setEvalSource(null);

    const RecognitionCtor = getSpeechRecognitionCtor();
    if (!RecognitionCtor) {
      void startRecordingWithAiFallback();
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = resolveRecognitionLang(spokenLocale, accent);
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognition.continuous = false;
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        setStatus('listening');
      };

      recognition.onresult = (event) => {
        const firstResult = event.results?.[0];
        if (!firstResult) return;

        let bestTranscript = '';
        let bestScore = -1;
        for (let i = 0; i < 3; i += 1) {
          const alt = firstResult[i];
          if (!alt?.transcript) continue;
          const candidateScore = scorePronunciation(
            targetText,
            alt.transcript,
            spokenLocale
          );
          if (candidateScore > bestScore) {
            bestScore = candidateScore;
            bestTranscript = alt.transcript;
          }
        }

        if (bestTranscript) {
          const finalScore = Math.max(0, bestScore);
          setTranscript(bestTranscript);
          setScore(finalScore);
          setEvalSource('browser');
          if (finalScore >= 72) {
            playSuccessChime();
            onSuccessRef.current?.(finalScore);
          } else {
            playGentleTryAgain();
          }
        }
      };

      recognition.onerror = (ev) => {
        const code = ev.error ?? '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setErrorMsg(
            isVi
              ? 'Chưa được cấp quyền micro. Hãy cho phép micro trên trình duyệt để luyện phát âm.'
              : 'Microphone access was blocked. Allow mic permission to practice speaking.'
          );
        } else if (code === 'no-speech') {
          setErrorMsg(
            isVi
              ? 'Chưa nghe rõ giọng bé. Hãy bấm lại nút micro và đọc to hơn một chút nhé!'
              : 'No voice detected. Tap the mic again and speak a little louder!'
          );
        } else if (code !== 'aborted') {
          recognitionRef.current = null;
          setStatus('idle');
          void startRecordingWithAiFallback();
          return;
        }
        setStatus('idle');
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setStatus((prev) => (prev === 'listening' ? 'idle' : prev));
      };

      recognition.start();
    } catch {
      void startRecordingWithAiFallback();
    }
  };

  const handlePlayRecording = () => {
    if (!recordedUrl) return;
    if (recordedAudioRef.current) {
      recordedAudioRef.current.pause();
      recordedAudioRef.current = null;
      setPlayingRecording(false);
      return;
    }
    const audio = new Audio(recordedUrl);
    recordedAudioRef.current = audio;
    audio.onended = () => {
      recordedAudioRef.current = null;
      setPlayingRecording(false);
    };
    audio.onerror = () => {
      recordedAudioRef.current = null;
      setPlayingRecording(false);
    };
    setPlayingRecording(true);
    void audio.play().catch(() => {
      setPlayingRecording(false);
    });
  };

  const isActive = status === 'listening' || status === 'recording';
  const isAnalyzing = status === 'analyzing';
  const isGreat = score !== null && score >= 72;
  const isClose = score !== null && score >= 45 && score < 72;

  return (
    <div
      aria-label={isVi ? 'Luyện phát âm đọc to' : 'Pronunciation practice'}
      className="w-full max-w-full min-w-0 rounded-2xl border border-hairline surface-muted p-3 sm:p-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              isActive
                ? 'bg-danger-soft text-danger'
                : isGreat
                  ? 'bg-success-soft text-success'
                  : 'bg-accent-soft text-accent'
            }`}
          >
            {isAnalyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Mic className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-strong">
              {isVi ? 'Đọc to luyện phát âm' : 'Say It Aloud Practice'}
            </p>
            <p className="text-xs text-subtle line-clamp-2 break-words">
              {isVi ? 'Mẫu câu:' : 'Phrase:'}{' '}
              <span className="font-semibold text-muted">“{targetText}”</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onPlayModel}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] rounded-xl border border-hairline glass text-xs font-semibold text-muted hover:text-strong hover:bg-surface transition-colors cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
            <span>{isVi ? 'Nghe mẫu' : 'Hear model'}</span>
          </button>

          {hasBrowserSpeech && hasMediaRecorder && !isActive && !isAnalyzing && (
            <button
              type="button"
              onClick={() => void startRecordingWithAiFallback()}
              title={
                isVi
                  ? 'Ghi âm giọng đọc và nhận góp ý phát âm chi tiết từ AI'
                  : 'Record audio clip for detailed AI pronunciation coaching'
              }
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] rounded-xl border border-hairline glass text-xs font-semibold text-muted hover:text-strong hover:bg-surface transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>{isVi ? 'Chấm AI' : 'AI Coach'}</span>
            </button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={isAnalyzing}
            onClick={handleToggleSpeak}
            aria-pressed={isActive}
            className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[38px] flex-1 sm:flex-initial rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
              isActive ? 'bg-danger-soft text-danger border border-danger' : 'btn-accent'
            }`}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>{isVi ? 'AI đang nghe...' : 'AI analyzing...'}</span>
              </>
            ) : isActive ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>
                  {status === 'recording'
                    ? isVi
                      ? 'Đang ghi âm... (Dừng)'
                      : 'Recording... (Stop)'
                    : isVi
                      ? 'Đang lắng nghe...'
                      : 'Listening...'}
                </span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {score !== null
                    ? isVi
                      ? 'Đọc lại'
                      : 'Try again'
                    : hasBrowserSpeech
                      ? isVi
                        ? 'Bấm để nói'
                        : 'Tap to speak'
                      : isVi
                        ? 'Ghi âm chấm AI'
                        : 'Record & AI Check'}
                </span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Speech Recognition or AI Audio Score Result */}
      {transcript && score !== null && (
        <div
          role="status"
          className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
            isGreat
              ? 'border-success bg-success-soft text-strong'
              : isClose
                ? 'border-warning bg-warning-soft text-strong'
                : 'border-accent bg-accent-soft text-strong'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0 flex-1">
            {isGreat ? (
              <CheckCircle2
                className="w-4 h-4 text-success shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <Sparkles
                className="w-4 h-4 text-warning shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <div className="space-y-0.5 min-w-0">
              <p className="font-bold flex flex-wrap items-center gap-1.5">
                <span>
                  {isGreat
                    ? isVi
                      ? 'Phát âm rất rõ ràng! Tuyệt vời!'
                      : 'Clear pronunciation! Great job!'
                    : isClose
                      ? isVi
                        ? 'Gần đúng rồi! Thử đọc chậm và rõ thêm chút nữa nhé.'
                        : 'So close! Try saying it once more nice and clearly.'
                      : isVi
                        ? 'Hãy bấm "Nghe mẫu" rồi đọc theo cùng bé nhé!'
                        : 'Tap "Hear model" and try repeating aloud together!'}
                </span>
                {evalSource === 'ai' && (
                  <span className="px-1.5 py-0.5 rounded bg-accent-soft text-accent text-[10px] font-semibold">
                    AI
                  </span>
                )}
              </p>
              <p className="text-muted">
                {isVi ? 'Hệ thống nghe được:' : 'Heard:'}{' '}
                <span className="font-semibold text-strong">“{transcript}”</span>
              </p>
              {aiTip && (
                <p className="text-muted pt-0.5">
                  {isVi ? 'Góp ý phát âm:' : 'Coach tip:'}{' '}
                  <span className="text-strong">{aiTip}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {recordedUrl && (
              <button
                type="button"
                onClick={handlePlayRecording}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-hairline glass text-[11px] font-semibold text-muted hover:text-strong cursor-pointer"
              >
                {playingRecording ? (
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                )}
                <span>{isVi ? 'Nghe lại' : 'Replay'}</span>
              </button>
            )}
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg surface-base border border-hairline font-extrabold tabular-nums">
              {score}%
            </span>
          </div>
        </div>
      )}

      {/* Local Recording Playback Fallback when AI score not present */}
      {recordedUrl && !transcript && !isAnalyzing && (
        <div
          role="status"
          className="rounded-xl border border-success bg-success-soft px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-strong"
        >
          <span className="font-semibold">
            {isVi
              ? 'Đã ghi lại giọng đọc! Bấm nghe lại và so với giọng mẫu nhé.'
              : 'Voice recorded! Play it back and compare with the model voice.'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePlayRecording}
              className="btn-accent inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
            >
              {playingRecording ? (
                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-3 h-3 fill-current" aria-hidden="true" />
              )}
              <span>
                {playingRecording
                  ? isVi
                    ? 'Dừng'
                    : 'Stop'
                  : isVi
                    ? 'Nghe giọng đọc'
                    : 'Play my voice'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRecordedUrl(null);
                void startRecordingWithAiFallback();
              }}
              aria-label={isVi ? 'Ghi âm lại' : 'Record again'}
              className="p-1.5 rounded-lg border border-hairline glass text-muted hover:text-strong cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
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
    </div>
  );
}
