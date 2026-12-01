'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Globe,
  Mic,
  Pencil,
  Plus,
  RefreshCw,
  Square,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { z } from 'zod';
import type {
  DeleteMode,
  VoiceProfile,
  VoiceSourcesStatus,
} from '@/packages/contracts/types';
import {
  speakText,
  stopSpeaking,
  type SpeechPlaybackEngine,
} from '@/lib/audio/speechPlayer';
import { apiClient } from '@/lib/apiClient';
import { DeleteActionsControl } from '@/components/admin/DeleteActionsControl';
import { Select } from '@/components/tm-ui/Select';
import { GridList, ViewModeToggle } from '@/components/tm-ui/GridList';
import { Modal } from '@/components/tm-ui/Modal';
import { Button } from '@/components/tm-ui/Button';

interface AdminVoicesSectionProps {
  interfaceLocale: string;
  canHardDelete?: boolean;
}

const PROTECTED_CORE_VOICES = new Set(['voice-en-warm', 'voice-vi-calm']);

const STYLE_TAG_OPTIONS: Array<VoiceProfile['voiceStyleTags'][number]> = [
  'warm',
  'calm',
  'playful',
  'teacher-like',
];

const PROVIDER_OPTIONS = [
  {
    value: 'gemini-3.8-flash-lite-tts',
    labelVi: 'Gemini Neural TTS (gemini-3.8-flash-lite-tts)',
    labelEn: 'Gemini Neural TTS (gemini-3.8-flash-lite-tts)',
  },
  {
    value: 'azure-neural-tts',
    labelVi: 'Azure Neural TTS (Cognitive Speech)',
    labelEn: 'Azure Neural TTS (Cognitive Speech)',
  },
  {
    value: 'cloud-neural-tts',
    labelVi: 'Regional Cloud TTS (tự động đa vùng)',
    labelEn: 'Regional Cloud TTS (zero-config fallback)',
  },
  {
    value: 'web-speech-adapter',
    labelVi: 'Web Speech API (giọng trình duyệt)',
    labelEn: 'Web Speech API (browser native)',
  },
  {
    value: 'custom-audio-storage',
    labelVi: 'Âm thanh thu sẵn (Media Storage)',
    labelEn: 'Pre-recorded Audio (Media Storage)',
  },
] as const;

const GEMINI_VOICE_PRESETS = ['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir'] as const;

const voiceFormSchema = z.object({
  voiceId: z
    .string()
    .trim()
    .min(3, 'Mã giọng đọc tối thiểu 3 ký tự')
    .max(64, 'Mã giọng đọc tối đa 64 ký tự')
    .regex(/^[a-z0-9][a-z0-9-_]*$/, 'Chỉ dùng chữ thường, số, gạch ngang (-) hoặc gạch dưới (_)'),
  displayName: z.string().trim().min(2, 'Tên hiển thị tối thiểu 2 ký tự').max(80),
  providerId: z.string().trim().min(2).max(64),
  supportedLocales: z.array(z.string().min(2).max(16)).min(1, 'Cần ít nhất 1 mã ngôn ngữ'),
  voiceStyleTags: z
    .array(z.enum(['warm', 'playful', 'calm', 'teacher-like']))
    .min(1),
  ageAppropriate: z.boolean(),
  pitch: z.number().min(0.5).max(1.6),
  defaultRate: z.number().min(0.5).max(1.4),
});

const ENGINE_LABELS: Record<SpeechPlaybackEngine, { vi: string; en: string }> = {
  'gemini-tts': { vi: 'Gemini Neural TTS', en: 'Gemini Neural TTS' },
  'azure-neural-tts': { vi: 'Azure Neural TTS', en: 'Azure Neural TTS' },
  'cloud-tts': { vi: 'Cloud Regional TTS', en: 'Cloud Regional TTS' },
  'piper-offline': { vi: 'Piper WASM (Offline)', en: 'Piper WASM (Offline)' },
  'web-speech': { vi: 'Trình duyệt (Web Speech)', en: 'Browser Web Speech' },
  'pre-recorded': { vi: 'Âm thanh thu sẵn', en: 'Pre-recorded Audio' },
};

export function AdminVoicesSection({
  interfaceLocale,
  canHardDelete = false,
}: AdminVoicesSectionProps) {
  const isVi = interfaceLocale === 'vi';
  const [voices, setVoices] = useState<VoiceProfile[]>([]);
  const [sourcesStatus, setSourcesStatus] = useState<VoiceSourcesStatus | null>(
    null
  );
  const [viewFilter, setViewFilter] = useState<'active' | 'archived'>('active');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Voice Test State
  const [sampleTextVi, setSampleTextVi] = useState(
    'Xin chào! Hôm nay chúng ta sẽ cùng học từ vựng và kể chuyện song ngữ nhé.'
  );
  const [sampleTextEn, setSampleTextEn] = useState(
    'Hello! Today we will practice clear pronunciation and read a short story together.'
  );
  const [testingVoiceId, setTestingVoiceId] = useState<string | null>(null);
  const [lastEngineMeta, setLastEngineMeta] = useState<{
    voiceId: string;
    engine: SpeechPlaybackEngine;
  } | null>(null);

  // Modal state (Create & Edit)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [formVoiceId, setFormVoiceId] = useState('');
  const [formDisplayName, setFormDisplayName] = useState('');
  const [formProviderId, setFormProviderId] = useState(
    'gemini-3.8-flash-lite-tts'
  );
  const [formLocales, setFormLocales] = useState('en, en-US, vi, vi-VN');
  const [formStyleTags, setFormStyleTags] = useState<
    Array<VoiceProfile['voiceStyleTags'][number]>
  >(['warm']);
  const [formPitch, setFormPitch] = useState('1.0');
  const [formRate, setFormRate] = useState('0.92');
  const [formAgeAppropriate, setFormAgeAppropriate] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadVoices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listAdminVoices({ includeArchived: true });
      setVoices(res.voices);
      if (res.sourcesStatus) {
        setSourcesStatus(res.sourcesStatus);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load voices'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVoices();
    return () => {
      stopSpeaking();
    };
  }, [loadVoices]);

  const activeItems = voices.filter((v) => !v.archivedAt);
  const archivedItems = voices.filter((v) => Boolean(v.archivedAt));
  const visibleItems = viewFilter === 'active' ? activeItems : archivedItems;

  const openCreateModal = () => {
    setFormVoiceId('');
    setFormDisplayName('');
    setFormProviderId('gemini-3.8-flash-lite-tts');
    setFormLocales('en, en-US, vi, vi-VN');
    setFormStyleTags(['warm']);
    setFormPitch('1.0');
    setFormRate('0.92');
    setFormAgeAppropriate(true);
    setFormError(null);
    setModalMode('create');
  };

  const openEditModal = (voice: VoiceProfile) => {
    setFormVoiceId(voice.voiceId);
    setFormDisplayName(voice.displayName);
    setFormProviderId(voice.providerId);
    setFormLocales(voice.supportedLocales.join(', '));
    setFormStyleTags(
      voice.voiceStyleTags.length > 0 ? [...voice.voiceStyleTags] : ['warm']
    );
    setFormPitch(String(voice.pitch));
    setFormRate(String(voice.defaultRate));
    setFormAgeAppropriate(voice.ageAppropriate);
    setFormError(null);
    setModalMode('edit');
  };

  const toggleStyleTag = (tag: VoiceProfile['voiceStyleTags'][number]) => {
    setFormStyleTags((prev) => {
      if (prev.includes(tag)) {
        return prev.length > 1 ? prev.filter((t) => t !== tag) : prev;
      }
      return [...prev, tag];
    });
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const normalizedId = formVoiceId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-');
    const locales = formLocales
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const parsed = voiceFormSchema.safeParse({
      voiceId: normalizedId,
      displayName: formDisplayName.trim(),
      providerId: formProviderId.trim(),
      supportedLocales: locales,
      voiceStyleTags: formStyleTags,
      ageAppropriate: formAgeAppropriate,
      pitch: Number(formPitch) || 1.0,
      defaultRate: Number(formRate) || 0.92,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Dữ liệu chưa hợp lệ.');
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      if (modalMode === 'create') {
        await apiClient.createAdminVoice(parsed.data);
        setNotice(
          isVi
            ? `Đã đăng ký hồ sơ giọng đọc "${parsed.data.voiceId}".`
            : `Registered voice profile "${parsed.data.voiceId}".`
        );
      } else {
        await apiClient.updateAdminVoice(parsed.data.voiceId, {
          displayName: parsed.data.displayName,
          providerId: parsed.data.providerId,
          supportedLocales: parsed.data.supportedLocales,
          voiceStyleTags: parsed.data.voiceStyleTags,
          ageAppropriate: parsed.data.ageAppropriate,
          pitch: parsed.data.pitch,
          defaultRate: parsed.data.defaultRate,
        });
        setNotice(
          isVi
            ? `Đã cập nhật giọng đọc "${parsed.data.displayName}".`
            : `Updated voice "${parsed.data.displayName}".`
        );
      }
      setModalMode(null);
      await loadVoices();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save voice profile'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAgeAppropriate = async (voice: VoiceProfile) => {
    setBusyId(voice.voiceId);
    setError(null);
    try {
      await apiClient.updateAdminVoice(voice.voiceId, {
        ageAppropriate: !voice.ageAppropriate,
      });
      await loadVoices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update voice profile'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (voice: VoiceProfile, mode: DeleteMode) => {
    setBusyId(voice.voiceId);
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteAdminVoice(voice.voiceId, mode);
      setNotice(
        mode === 'hard'
          ? isVi
            ? `Đã xóa vĩnh viễn giọng đọc "${voice.voiceId}".`
            : `Permanently deleted voice "${voice.voiceId}".`
          : isVi
            ? `Đã lưu trữ giọng đọc "${voice.voiceId}".`
            : `Archived voice "${voice.voiceId}".`
      );
      await loadVoices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete voice profile'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (voice: VoiceProfile) => {
    setBusyId(voice.voiceId);
    setError(null);
    try {
      await apiClient.restoreAdminVoice(voice.voiceId);
      setNotice(
        isVi
          ? `Đã khôi phục giọng đọc "${voice.voiceId}".`
          : `Restored voice "${voice.voiceId}".`
      );
      await loadVoices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to restore voice profile'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleTestVoice = (voice: VoiceProfile) => {
    if (testingVoiceId === voice.voiceId) {
      stopSpeaking();
      setTestingVoiceId(null);
      return;
    }

    const firstLocale = voice.supportedLocales[0] || 'en';
    const isVietnamese = firstLocale.toLowerCase().startsWith('vi');
    const textToSpeak = isVietnamese
      ? sampleTextVi.trim() || 'Xin chào các bạn học sinh!'
      : sampleTextEn.trim() || 'Hello learners! Ready for a fun story?';

    setTestingVoiceId(voice.voiceId);
    speakText({
      text: textToSpeak,
      locale: firstLocale,
      voiceProfile: voice,
      forceBrowser: voice.providerId === 'web-speech-adapter',
      onStart: (meta) => {
        if (meta?.engine) {
          setLastEngineMeta({ voiceId: voice.voiceId, engine: meta.engine });
        }
      },
      onEnd: () => {
        setTestingVoiceId((curr) => (curr === voice.voiceId ? null : curr));
      },
      onError: () => {
        setTestingVoiceId((curr) => (curr === voice.voiceId ? null : curr));
      },
    });
  };

  return (
    <section className="rounded-2xl border border-hairline glass-strong p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4 text-accent" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-semibold text-strong">
              {isVi
                ? 'Nguồn TTS & Hồ sơ giọng đọc'
                : 'Voice Engines & Profile Registry'}
            </h2>
          </div>
          <p className="text-xs text-muted">
            {isVi
              ? 'Kiểm tra trạng thái thực tế của các nguồn TTS (Gemini, Azure, Cloud, Web Speech) và quản lý giọng đọc cho bài học & truyện.'
              : 'Monitor live TTS engine status (Gemini, Azure, Cloud, Web Speech) and manage lesson/story voice profiles.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadVoices()}
            icon={
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
            }
          >
            {isVi ? 'Làm mới' : 'Refresh'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={openCreateModal}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            {isVi ? 'Thêm giọng đọc' : 'Add Voice'}
          </Button>
        </div>
      </div>

      {/* Live Voice Sources Status Strip */}
      {sourcesStatus && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-hairline surface-muted px-3 py-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-strong">
                <Cpu className="w-3.5 h-3.5 text-accent" />
                Gemini Neural TTS
              </span>
              {sourcesStatus.geminiTts.available ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-warning shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-muted truncate">
              {sourcesStatus.geminiTts.available
                ? `${sourcesStatus.geminiTts.model} · ${sourcesStatus.geminiTts.providerName || sourcesStatus.geminiTts.source}`
                : isVi
                  ? 'Chưa cấu hình khóa Google AI'
                  : 'Google AI key not configured'}
            </p>
          </div>

          <div className="rounded-xl border border-hairline surface-muted px-3 py-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-strong">
                <Volume2 className="w-3.5 h-3.5 text-accent" />
                Azure Neural TTS
              </span>
              {sourcesStatus.azureNeuralTts.available ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
              ) : (
                <span className="text-[10px] text-subtle">
                  {isVi ? 'Tùy chọn' : 'Optional'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted truncate">
              {sourcesStatus.azureNeuralTts.available
                ? `Region: ${sourcesStatus.azureNeuralTts.region}`
                : isVi
                  ? 'Đặt AZURE_SPEECH_KEY & REGION nếu dùng'
                  : 'Set AZURE_SPEECH_KEY & REGION to enable'}
            </p>
          </div>

          <div className="rounded-xl border border-hairline surface-muted px-3 py-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-strong">
                <Globe className="w-3.5 h-3.5 text-accent" />
                Regional Cloud TTS
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
            </div>
            <p className="text-[11px] text-muted truncate">
              {isVi
                ? `Sẵn sàng (${sourcesStatus.cloudRegionalTts.locales.length} ngôn ngữ dự phòng)`
                : `Ready (${sourcesStatus.cloudRegionalTts.locales.length} fallback locales)`}
            </p>
          </div>

          <div className="rounded-xl border border-hairline surface-muted px-3 py-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-strong">
                <Mic className="w-3.5 h-3.5 text-accent" />
                Web Speech API
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
            </div>
            <p className="text-[11px] text-muted truncate">
              {isVi
                ? 'Chạy cục bộ trên trình duyệt (offline)'
                : 'Client browser native synthesis (offline)'}
            </p>
          </div>
        </div>
      )}

      {/* Voice Test Sandbox Bar */}
      <div className="rounded-xl border border-hairline surface-muted p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-muted">
            {isVi ? 'Câu nghe thử (Tiếng Việt)' : 'Test phrase (Vietnamese)'}
          </span>
          <input
            type="text"
            maxLength={200}
            value={sampleTextVi}
            onChange={(e) => setSampleTextVi(e.target.value)}
            className="field field-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-muted">
            {isVi ? 'Câu nghe thử (Tiếng Anh / khác)' : 'Test phrase (English / other)'}
          </span>
          <input
            type="text"
            maxLength={200}
            value={sampleTextEn}
            onChange={(e) => setSampleTextEn(e.target.value)}
            className="field field-sm"
          />
        </label>
      </div>

      {/* Filter & View Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewFilter('active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              viewFilter === 'active'
                ? 'surface-selected text-strong'
                : 'border-hairline surface-muted text-muted hover:text-strong'
            }`}
          >
            {isVi
              ? `Đang hoạt động (${activeItems.length})`
              : `Active (${activeItems.length})`}
          </button>
          <button
            type="button"
            onClick={() => setViewFilter('archived')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              viewFilter === 'archived'
                ? 'surface-selected text-strong'
                : 'border-hairline surface-muted text-muted hover:text-strong'
            }`}
          >
            {isVi
              ? `Đã lưu trữ (${archivedItems.length})`
              : `Archived (${archivedItems.length})`}
          </button>
        </div>

        <ViewModeToggle
          value={viewMode}
          onChange={setViewMode}
          labels={{
            list: isVi ? 'Danh sách' : 'List',
            grid: isVi ? 'Lưới' : 'Grid',
          }}
        />
      </div>

      {notice && <p className="notice notice-success">{notice}</p>}
      {error && <p className="notice notice-warning">{error}</p>}

      <GridList
        items={visibleItems}
        keyFor={(voice) => voice.voiceId}
        viewMode={viewMode}
        loading={loading && voices.length === 0}
        loadingLabel={isVi ? 'Đang tải giọng đọc...' : 'Loading voices...'}
        totalLabel={(count) =>
          isVi ? `${count} hồ sơ giọng đọc` : `${count} voice profiles`
        }
        emptyIcon={<Mic className="w-5 h-5" />}
        emptyTitle={
          viewFilter === 'archived'
            ? isVi
              ? 'Chưa có giọng đọc nào bị lưu trữ'
              : 'No archived voices'
            : isVi
              ? 'Chưa có hồ sơ giọng đọc nào'
              : 'No voice profiles configured'
        }
        emptyDescription={
          viewFilter === 'archived'
            ? isVi
              ? 'Các giọng đọc đã lưu trữ có thể khôi phục tại đây.'
              : 'Archived voice profiles can be restored from here.'
            : isVi
              ? 'Nhấn "Thêm giọng đọc" để đăng ký giọng đọc mới.'
              : 'Click "Add Voice" to register a new voice profile.'
        }
        renderItem={(voice) => {
          const isBusy = busyId === voice.voiceId;
          const isArchived = Boolean(voice.archivedAt);
          const isCore = PROTECTED_CORE_VOICES.has(voice.voiceId);
          const isPlaying = testingVoiceId === voice.voiceId;
          const engineHit =
            lastEngineMeta?.voiceId === voice.voiceId
              ? ENGINE_LABELS[lastEngineMeta.engine][isVi ? 'vi' : 'en']
              : null;

          return (
            <div className="rounded-xl border border-hairline surface-muted p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-strong truncate">
                    {voice.displayName}
                  </span>
                  <span className="text-[11px] font-mono text-subtle">
                    {voice.voiceId}
                  </span>
                  {engineHit && (
                    <span className="rounded-md bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent">
                      {engineHit}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted tabular-nums">
                  {voice.providerId} · {voice.supportedLocales.join(', ')} ·{' '}
                  {isVi ? 'Cao độ' : 'Pitch'} {voice.pitch} ·{' '}
                  {isVi ? 'Tốc độ' : 'Speed'} {voice.defaultRate}× ·{' '}
                  {voice.voiceStyleTags.join(', ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <Button
                  variant={isPlaying ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => handleTestVoice(voice)}
                  icon={
                    isPlaying ? (
                      <Square className="w-3 h-3" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )
                  }
                >
                  {isPlaying
                    ? isVi
                      ? 'Dừng'
                      : 'Stop'
                    : isVi
                      ? 'Nghe thử'
                      : 'Test'}
                </Button>

                {!isArchived && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => openEditModal(voice)}
                      icon={<Pencil className="w-3.5 h-3.5" />}
                    >
                      {isVi ? 'Sửa' : 'Edit'}
                    </Button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleAgeAppropriate(voice)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                        voice.ageAppropriate
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-hairline surface-base text-muted'
                      }`}
                    >
                      {voice.ageAppropriate
                        ? isVi
                          ? 'An toàn K-12'
                          : 'K-12 safe'
                        : isVi
                          ? 'Cần kiểm duyệt'
                          : 'Review'}
                    </button>
                  </>
                )}

                <DeleteActionsControl
                  isArchived={isArchived}
                  isVi={isVi}
                  canHardDelete={canHardDelete && !isCore}
                  busy={isBusy}
                  onDelete={(mode) => handleDelete(voice, mode)}
                  onRestore={() => handleRestore(voice)}
                />
              </div>
            </div>
          );
        }}
      />

      {/* Create / Edit Voice Modal */}
      <Modal
        open={modalMode !== null}
        onClose={() => {
          if (!saving) setModalMode(null);
        }}
        title={
          modalMode === 'edit'
            ? isVi
              ? 'Chỉnh sửa hồ sơ giọng đọc'
              : 'Edit Voice Profile'
            : isVi
              ? 'Thêm hồ sơ giọng đọc mới'
              : 'Add Voice Profile'
        }
        description={
          isVi
            ? 'Cấu hình nguồn TTS, ngôn ngữ hỗ trợ, phong cách và tốc độ phát âm.'
            : 'Configure TTS engine, supported locales, style tags, pitch, and reading speed.'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        sizeClassName="max-w-xl"
        busy={saving}
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              disabled={saving}
              onClick={() => setModalMode(null)}
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              variant="primary"
              size="md"
              type="submit"
              form="voice-profile-form"
              disabled={saving}
            >
              {saving
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : modalMode === 'edit'
                  ? isVi
                    ? 'Lưu thay đổi'
                    : 'Save Changes'
                  : isVi
                    ? 'Tạo giọng đọc'
                    : 'Create Voice'}
            </Button>
          </>
        }
      >
        <form
          id="voice-profile-form"
          onSubmit={(e) => void handleSaveModal(e)}
          className="space-y-4"
        >
          {formError && <p className="notice notice-warning">{formError}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Mã giọng đọc (voiceId)' : 'Voice ID'} *
              </span>
              <input
                type="text"
                required
                maxLength={64}
                disabled={modalMode === 'edit'}
                value={formVoiceId}
                onChange={(e) => setFormVoiceId(e.target.value)}
                placeholder="voice-gemini-kore-vi"
                className="field field-sm font-mono disabled:opacity-60"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Tên hiển thị' : 'Display name'} *
              </span>
              <input
                type="text"
                required
                maxLength={80}
                value={formDisplayName}
                onChange={(e) => setFormDisplayName(e.target.value)}
                placeholder={isVi ? 'Kore (Giọng kể ấm áp)' : 'Kore (Warm Storyteller)'}
                className="field field-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Nguồn TTS (Provider)' : 'TTS Provider'} *
              </span>
              <Select
                size="sm"
                value={formProviderId}
                onChange={setFormProviderId}
              >
                {PROVIDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isVi ? opt.labelVi : opt.labelEn}
                  </option>
                ))}
              </Select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Ngôn ngữ hỗ trợ (ngăn cách dấu phẩy)' : 'Supported locales (comma-separated)'} *
              </span>
              <input
                type="text"
                required
                maxLength={120}
                value={formLocales}
                onChange={(e) => setFormLocales(e.target.value)}
                placeholder="en, en-US, vi, vi-VN"
                className="field field-sm"
              />
            </label>
          </div>

          {formProviderId.includes('gemini') && modalMode === 'create' && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-muted">
                {isVi
                  ? 'Chọn nhanh giọng chuẩn Gemini (tự điền mã & tên):'
                  : 'Quick-pick Gemini prebuilt voice:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {GEMINI_VOICE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setFormVoiceId(`voice-gemini-${preset.toLowerCase()}`);
                      setFormDisplayName(`${preset} (Gemini Neural)`);
                    }}
                    className="rounded-md border border-hairline surface-muted px-2.5 py-1 text-[11px] font-medium text-strong hover:border-accent cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-strong">
              {isVi ? 'Phong cách giọng đọc' : 'Voice style tags'}
            </span>
            <div className="flex flex-wrap gap-2">
              {STYLE_TAG_OPTIONS.map((tag) => {
                const selected = formStyleTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleStyleTag(tag)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      selected
                        ? 'surface-selected text-strong'
                        : 'border-hairline surface-muted text-muted hover:text-strong'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Cao độ (0.5 – 1.6)' : 'Pitch (0.5 – 1.6)'}
              </span>
              <input
                type="number"
                step="0.02"
                min="0.5"
                max="1.6"
                value={formPitch}
                onChange={(e) => setFormPitch(e.target.value)}
                className="field field-sm tabular-nums"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Tốc độ mặc định (0.5 – 1.4)' : 'Default rate (0.5 – 1.4)'}
              </span>
              <input
                type="number"
                step="0.02"
                min="0.5"
                max="1.4"
                value={formRate}
                onChange={(e) => setFormRate(e.target.value)}
                className="field field-sm tabular-nums"
              />
            </label>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-hairline surface-muted px-3 py-2.5 text-xs text-strong cursor-pointer">
            <input
              type="checkbox"
              checked={formAgeAppropriate}
              onChange={(e) => setFormAgeAppropriate(e.target.checked)}
              className="h-4 w-4 accent-current"
            />
            <span>
              {isVi
                ? 'Đã duyệt an toàn cho học sinh (Mầm non – Lớp 12)'
                : 'Approved safe for K-12 learners'}
            </span>
          </label>
        </form>
      </Modal>
    </section>
  );
}
