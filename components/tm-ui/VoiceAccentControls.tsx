'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Globe2, Loader2, Mic, Square, Trash2, Volume2 } from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  downloadPiperVoice,
  isPiperOfflineSupported,
  isPiperVoiceStored,
  removePiperVoice,
  resolvePiperVoiceId,
} from '@/lib/audio/piperOfflineTts';
import {
  formatVoiceOptionLabel,
  getAccentOptionsForLocale,
  getSamplePreviewText,
} from '@/lib/voicePreferences';
import { Select } from '@/components/tm-ui/Select';

interface VoiceAccentControlsProps {
  locale: string;
  interfaceLocale: string;
  voices: VoiceProfile[];
  selectedVoiceId: string;
  selectedAccent: string;
  onVoiceChange: (voiceId: string) => void;
  onAccentChange: (accentCode: string) => void;
  rate?: number;
  bedtimeMode?: boolean;
  compact?: boolean;
  voiceLabel?: string;
  emptyNotice?: string;
}

export function VoiceAccentControls({
  locale,
  interfaceLocale,
  voices,
  selectedVoiceId,
  selectedAccent,
  onVoiceChange,
  onAccentChange,
  rate = 0.92,
  bedtimeMode = false,
  compact = false,
  voiceLabel,
  emptyNotice,
}: VoiceAccentControlsProps) {
  const isVi = interfaceLocale === 'vi';
  const accentOptions = getAccentOptionsForLocale(locale);
  const [previewState, setPreviewState] = useState<'idle' | 'loading' | 'playing'>(
    'idle'
  );
  const piperVoiceId = resolvePiperVoiceId(locale, selectedAccent, selectedVoiceId);
  const [piperSupported, setPiperSupported] = useState<boolean | null>(null);
  const [piperDownloaded, setPiperDownloaded] = useState(false);
  const [piperDownloading, setPiperDownloading] = useState(false);
  const [piperProgress, setPiperProgress] = useState(0);
  const [piperError, setPiperError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void isPiperOfflineSupported().then((ok) => {
      if (active) setPiperSupported(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setPiperError(null);
    if (!piperVoiceId) {
      setPiperDownloaded(false);
      return;
    }
    void isPiperVoiceStored(piperVoiceId).then((stored) => {
      if (active) setPiperDownloaded(stored);
    });
    return () => {
      active = false;
    };
  }, [piperVoiceId]);

  const handleDownloadOfflineVoice = async () => {
    if (!piperVoiceId || piperDownloading) return;
    setPiperDownloading(true);
    setPiperProgress(0);
    setPiperError(null);
    try {
      await downloadPiperVoice(piperVoiceId, (pct) => setPiperProgress(pct));
      setPiperDownloaded(true);
    } catch (err) {
      setPiperError(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể tải gói giọng offline. Vui lòng thử lại.'
            : 'Unable to download offline voice pack. Please try again.'
      );
    } finally {
      setPiperDownloading(false);
    }
  };

  const handleRemoveOfflineVoice = async () => {
    if (!piperVoiceId || piperDownloading) return;
    setPiperError(null);
    await removePiperVoice(piperVoiceId);
    setPiperDownloaded(false);
  };

  const activeVoice =
    voices.find((v) => v.voiceId === selectedVoiceId) ?? voices[0] ?? null;

  const handlePreviewToggle = () => {
    if (previewState !== 'idle') {
      stopSpeaking();
      setPreviewState('idle');
      return;
    }
    const sample = getSamplePreviewText(locale, selectedAccent);
    speakText({
      text: sample,
      locale,
      accent: selectedAccent,
      rate,
      voiceProfile: activeVoice,
      onLoading: () => setPreviewState('loading'),
      onStart: () => setPreviewState('playing'),
      onEnd: () => setPreviewState('idle'),
    });
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Voice Persona Selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`voice-select-${locale}-${compact ? 'compact' : 'full'}`}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              bedtimeMode
                ? 'text-stone-300'
                : 'text-muted'
            }`}
          >
            <Mic className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>
              {voiceLabel ||
                (isVi ? 'Giọng đọc' : 'Narrator voice')}
            </span>
          </label>
          <button
            type="button"
            onClick={handlePreviewToggle}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              bedtimeMode
                ? 'border-stone-700 bg-stone-900 text-amber-200 hover:bg-stone-800'
                : 'border-hairline surface-muted text-muted hover:border-accent hover:text-accent'
            }`}
          >
            {previewState === 'loading' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : previewState === 'playing' ? (
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {previewState === 'playing'
                ? isVi
                  ? 'Dừng'
                  : 'Stop'
                : isVi
                  ? 'Nghe thử'
                  : 'Preview'}
            </span>
          </button>
        </div>

        {voices.length > 0 ? (
          <Select
            id={`voice-select-${locale}-${compact ? 'compact' : 'full'}`}
            size="sm"
            className={
              bedtimeMode
                ? '[--field-bg:#1c1917] [--field-bg-focus:#1c1917] [--hairline-strong:#44403c] [--app-fg:#F5EFE6]'
                : undefined
            }
            value={selectedVoiceId}
            onChange={(value) => {
              if (previewState !== 'idle') {
                stopSpeaking();
                setPreviewState('idle');
              }
              onVoiceChange(value);
            }}
          >
            {voices.map((voice) => (
              <option key={voice.voiceId} value={voice.voiceId}>
                {formatVoiceOptionLabel(voice, interfaceLocale)}
              </option>
            ))}
          </Select>
        ) : (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            {emptyNotice ||
              (isVi
                ? 'Đang sử dụng giọng đọc mặc định của hệ thống.'
                : 'Using default built-in voice.')}
          </p>
        )}
      </div>

      {/* Regional Accent Switcher */}
      {accentOptions.length > 0 && (
        <div className="space-y-1.5">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              bedtimeMode
                ? 'text-stone-300'
                : 'text-muted'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>
              {locale.startsWith('vi')
                ? isVi
                  ? 'Phong cách vùng miền'
                  : 'Vietnamese regional style'
                : isVi
                  ? 'Giọng vùng miền (Accent)'
                  : 'Regional accent'}
            </span>
          </span>
          <div
            className="grid grid-cols-3 gap-2"
            role="radiogroup"
            aria-label={isVi ? 'Chọn giọng vùng miền' : 'Choose regional accent'}
          >
            {accentOptions.map((opt) => {
              const active = selectedAccent === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={isVi ? opt.labelVi : opt.labelEn}
                  onClick={() => {
                    if (previewState !== 'idle') {
                      stopSpeaking();
                      setPreviewState('idle');
                    }
                    onAccentChange(opt.code);
                  }}
                  className={`px-2 py-2.5 min-h-[42px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer truncate ${
                    bedtimeMode
                      ? active
                        ? 'border-amber-400 bg-amber-600 text-white'
                        : 'border-stone-700 bg-stone-900 text-stone-300 hover:bg-stone-800'
                      : active
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-hairline glass text-muted hover:border-hairline-strong'
                  }`}
                >
                  {isVi ? opt.labelVi.replace(/^Anh – |^Tiếng Việt |^Giọng miền /g, '') : opt.labelEn.replace(/ Vietnamese$/, '')}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Offline Neural Voice Pack (Piper WASM) */}
      {piperVoiceId && (
        <div className="space-y-1.5">
          <div
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
              bedtimeMode
                ? 'border-stone-800 bg-stone-900/70 text-stone-300'
                : 'border-hairline surface-muted text-muted'
            }`}
          >
            <div className="min-w-0 flex items-center gap-2">
              {piperDownloaded ? (
                <CheckCircle2
                  className="w-3.5 h-3.5 text-success shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Download
                  className="w-3.5 h-3.5 text-accent shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="truncate font-medium">
                {piperSupported === false
                  ? isVi
                    ? 'Trình duyệt này chưa hỗ trợ lưu Piper WASM offline'
                    : 'Offline Piper WASM storage is unsupported on this browser'
                  : piperDownloaded
                    ? isVi
                      ? 'Giọng Offline (Piper WASM) đã sẵn sàng'
                      : 'Offline Voice (Piper WASM) ready'
                    : piperDownloading
                      ? isVi
                        ? `Đang tải giọng Offline... ${piperProgress}%`
                        : `Downloading offline voice... ${piperProgress}%`
                      : isVi
                        ? 'Tải giọng Offline (Piper WASM)'
                        : 'Download Offline Voice (Piper)'}
              </span>
            </div>
            {piperSupported !== false &&
              (piperDownloaded ? (
                <button
                  type="button"
                  onClick={() => void handleRemoveOfflineVoice()}
                  title={isVi ? 'Xóa gói giọng offline' : 'Remove offline voice'}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-muted hover:text-danger transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={piperDownloading}
                  onClick={() => void handleDownloadOfflineVoice()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-hairline surface-base text-[11px] font-semibold text-accent hover:border-accent disabled:opacity-60 transition-colors cursor-pointer shrink-0"
                >
                  {piperDownloading ? (
                    <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>
                    {piperDownloading
                      ? `${piperProgress}%`
                      : isVi
                        ? 'Tải về'
                        : 'Download'}
                  </span>
                </button>
              ))}
          </div>
          {piperError && (
            <p className="text-[11px] text-danger px-1">{piperError}</p>
          )}
        </div>
      )}
    </div>
  );
}
