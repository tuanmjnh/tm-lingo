'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Eye,
  GripVertical,
  ImagePlus,
  Languages,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AgeGroupConfig,
  CmsLearningPackage,
  LearningLevel,
  MediaAssetRecord,
  StoryBook,
  StorySegment,
  VocabularyConcept,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { ASSET_REGISTRY } from '@/lib/assetRegistry';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { Button } from '@/components/tm-ui/Button';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import { Select } from '@/components/tm-ui/Select';
import { AutosaveIndicator } from '@/components/tm-ui/AutosaveIndicator';
import { useCmsAutosave } from '@/hooks/useCmsAutosave';

type GeminiTtsVoice = 'Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir';

const BUILTIN_ASSET_KEYS = Object.keys(ASSET_REGISTRY);

interface PackageEditorProps {
  pkg: CmsLearningPackage;
  isVi: boolean;
  ageGroups: AgeGroupConfig[];
  mediaAssets: MediaAssetRecord[];
  onClose: () => void;
  onSaved: (updated: CmsLearningPackage) => void;
  onMediaChanged: () => void;
}

export function PackageEditorModal({
  pkg,
  isVi,
  ageGroups,
  mediaAssets,
  onClose,
  onSaved,
  onMediaChanged,
}: PackageEditorProps) {
  const imageAssets = mediaAssets.filter((a) => a.kind === 'image');
  const audioAssets = mediaAssets.filter((a) => a.kind === 'audio');

  const locales = Array.from(
    new Set([
      ...pkg.learningLocales,
      ...pkg.explanationLocales,
      ...Object.keys(pkg.titles),
      'en',
      'vi',
    ])
  );

  const [editLocale, setEditLocale] = useState(pkg.learningLocales[0] || 'en');
  const [titles, setTitles] = useState<Record<string, string>>({ ...pkg.titles });
  const [summaries, setSummaries] = useState<Record<string, string>>({
    ...pkg.summaries,
  });
  const [selectedAgeBands, setSelectedAgeBands] = useState<string[]>(
    pkg.ageBand?.length > 0 ? pkg.ageBand : ['3-5']
  );
  const [learningLevel, setLearningLevel] = useState<LearningLevel>(
    pkg.learningLevel || 'starter'
  );
  const [concepts, setConcepts] = useState<VocabularyConcept[]>(() =>
    pkg.concepts.map((c) => ({
      ...c,
      localizations: Object.fromEntries(
        Object.entries(c.localizations).map(([k, v]) => [k, { ...v }])
      ),
    }))
  );
  const [ttsVoice, setTtsVoice] = useState<GeminiTtsVoice>('Kore');
  const [ttsBusyKey, setTtsBusyKey] = useState<string | null>(null);
  const [imgBusyIdx, setImgBusyIdx] = useState<number | null>(null);
  const [batchTts, setBatchTts] = useState<{ done: number; total: number } | null>(null);
  const batchCancelRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragConceptIdx, setDragConceptIdx] = useState<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !batchTts && imgBusyIdx === null) {
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving, batchTts, imgBusyIdx]);

  // Autosave keeps the server copy in step with the draft without touching the
  // form state, so an in-flight save can never overwrite what is being typed.
  const autosave = useCmsAutosave({
    value: {
      titles,
      summaries,
      ageBand: selectedAgeBands.length > 0 ? selectedAgeBands : ['3-5'],
      learningLevel,
      concepts,
    },
    save: async (draft) => {
      const res = await apiClient.updateCmsPackage(pkg.id, draft);
      onSaved(res.package);
    },
  });

  const updateConceptLoc = (
    idx: number,
    locale: string,
    patch: Partial<VocabularyConcept['localizations'][string]>
  ) => {
    setConcepts((prev) =>
      prev.map((c, i) => {
        if (i !== idx) return c;
        const current = c.localizations[locale] ?? {
          term: '',
          example: '',
          explanation: '',
        };
        return {
          ...c,
          localizations: {
            ...c.localizations,
            [locale]: { ...current, ...patch },
          },
        };
      })
    );
  };

  const handleAddConcept = () => {
    const nextIdx = concepts.length + 1;
    setConcepts((prev) => [
      ...prev,
      {
        conceptId: `${pkg.id}.concept-${Date.now().toString(36)}-${nextIdx}`,
        schemaVersion: 1,
        assetRef: BUILTIN_ASSET_KEYS[nextIdx % BUILTIN_ASSET_KEYS.length],
        localizations: {
          en: {
            term: `Word ${nextIdx}`,
            example: `This is word ${nextIdx}.`,
            explanation: 'Short friendly description.',
          },
          vi: {
            term: `Từ mới ${nextIdx}`,
            example: `Đây là từ mới ${nextIdx}.`,
            explanation: 'Giải thích ngắn gọn dễ hiểu cho bé.',
          },
        },
      },
    ]);
  };

  const handleRemoveConcept = (idx: number) => {
    if (concepts.length <= 1) return;
    setConcepts((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDuplicateConcept = (idx: number) => {
    const source = concepts[idx];
    if (!source) return;
    const clone: VocabularyConcept = {
      ...source,
      conceptId: `${pkg.id}.copy-${Date.now().toString(36)}-${idx + 1}`,
      localizations: Object.fromEntries(
        Object.entries(source.localizations).map(([k, v]) => [k, { ...v }])
      ),
    };
    setConcepts((prev) => [
      ...prev.slice(0, idx + 1),
      clone,
      ...prev.slice(idx + 1),
    ]);
  };

  const handleDropConcept = (targetIdx: number) => {
    if (dragConceptIdx === null || dragConceptIdx === targetIdx) {
      setDragConceptIdx(null);
      return;
    }
    setConcepts((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragConceptIdx, 1);
      if (moved) next.splice(targetIdx, 0, moved);
      return next;
    });
    setDragConceptIdx(null);
  };

  const handleGenerateTts = async (idx: number, locale: string) => {
    const concept = concepts[idx];
    const loc = concept?.localizations[locale];
    const text = (loc?.term || '').trim();
    if (!text) {
      setError(
        isVi
          ? 'Hãy nhập từ vựng trước khi tạo giọng đọc AI.'
          : 'Enter a vocabulary term before generating AI voice.'
      );
      return;
    }
    const busyKey = `${idx}:${locale}`;
    setTtsBusyKey(busyKey);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.generateCmsTts({
        text: loc?.example ? `${text}. ${loc.example}` : text,
        locale,
        title: `${text} (${locale.toUpperCase()})`,
        voiceName: ttsVoice,
      });
      updateConceptLoc(idx, locale, { audioUrl: res.asset.publicUrl });
      onMediaChanged();
      setNotice(
        isVi
          ? `Đã tạo giọng đọc AI cho "${text}". Nhớ bấm Lưu thay đổi.`
          : `Generated AI voice for "${text}". Remember to save changes.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice generation failed');
    } finally {
      setTtsBusyKey(null);
    }
  };

  const missingAudioConceptIndexes = concepts
    .map((concept, idx) => {
      const loc = concept.localizations[editLocale];
      return loc?.term?.trim() && !loc.audioUrl?.trim() ? idx : -1;
    })
    .filter((idx) => idx >= 0);

  const audioReadyConceptCount = concepts.filter((concept) =>
    Boolean(concept.localizations[editLocale]?.audioUrl?.trim())
  ).length;

  const handleBatchGenerateTts = async () => {
    if (missingAudioConceptIndexes.length === 0 || batchTts || ttsBusyKey) return;
    batchCancelRef.current = false;
    const targets = [...missingAudioConceptIndexes];
    const targetLocale = editLocale;
    setBatchTts({ done: 0, total: targets.length });
    setError(null);
    setNotice(null);

    let succeeded = 0;
    let failed = 0;
    let lastErr = '';

    for (let i = 0; i < targets.length; i += 1) {
      if (batchCancelRef.current) break;
      const idx = targets[i];
      const concept = concepts[idx];
      const loc = concept?.localizations[targetLocale];
      const term = (loc?.term || '').trim();
      if (!term) {
        setBatchTts({ done: i + 1, total: targets.length });
        continue;
      }
      setTtsBusyKey(`${idx}:${targetLocale}`);
      try {
        const res = await apiClient.generateCmsTts({
          text: loc?.example ? `${term}. ${loc.example}` : term,
          locale: targetLocale,
          title: `${term} (${targetLocale.toUpperCase()})`,
          voiceName: ttsVoice,
        });
        updateConceptLoc(idx, targetLocale, { audioUrl: res.asset.publicUrl });
        succeeded += 1;
      } catch (err) {
        failed += 1;
        lastErr = err instanceof Error ? err.message : 'TTS failed';
      }
      setBatchTts({ done: i + 1, total: targets.length });
    }

    setTtsBusyKey(null);
    setBatchTts(null);
    if (succeeded > 0) {
      onMediaChanged();
    }
    if (batchCancelRef.current) {
      setNotice(
        isVi
          ? `Đã dừng tạo giọng hàng loạt (${succeeded}/${targets.length} thẻ đã hoàn thành).`
          : `Stopped batch voice generation (${succeeded}/${targets.length} completed).`
      );
    } else if (failed > 0) {
      setError(
        isVi
          ? `Tạo giọng hàng loạt xong: ${succeeded} thành công, ${failed} lỗi${lastErr ? ` (${lastErr})` : ''}.`
          : `Batch voice finished: ${succeeded} succeeded, ${failed} failed${lastErr ? ` (${lastErr})` : ''}.`
      );
    } else if (succeeded > 0) {
      setNotice(
        isVi
          ? `Đã tạo giọng đọc AI (${ttsVoice}) cho ${succeeded} từ vựng (${targetLocale.toUpperCase()}).`
          : `Generated AI voice (${ttsVoice}) for ${succeeded} concept(s) (${targetLocale.toUpperCase()}).`
      );
    }
  };

  const handleGenerateConceptImage = async (idx: number) => {
    if (imgBusyIdx !== null) return;
    const concept = concepts[idx];
    const loc = concept?.localizations[editLocale];
    const enLoc = concept?.localizations.en;
    const term = (enLoc?.term || loc?.term || '').trim();
    const example = (enLoc?.example || loc?.example || '').trim();
    if (!term) {
      setError(
        isVi
          ? 'Hãy nhập từ vựng trước khi tạo ảnh minh họa AI.'
          : 'Enter a vocabulary term before generating an AI illustration.'
      );
      return;
    }

    setImgBusyIdx(idx);
    setError(null);
    setNotice(null);
    try {
      const prompt = example
        ? `${term}. Visual context: ${example}`
        : `${term} — single clear educational vocabulary object`;
      const res = await apiClient.generateCmsImage({
        prompt,
        title: `${loc?.term || term} (${pkg.id})`.slice(0, 80),
        locale: editLocale,
        style: 'flashcard',
        aspectRatio: '4:3',
        ageBand: selectedAgeBands[0],
      });
      setConcepts((prev) =>
        prev.map((c, i) =>
          i === idx ? { ...c, assetRef: res.asset.publicUrl } : c
        )
      );
      onMediaChanged();
      setNotice(
        isVi
          ? `Đã tạo ảnh minh họa AI cho "${loc?.term || term}" (${res.modelUsed}). Nhớ bấm Lưu thay đổi.`
          : `Generated AI illustration for "${loc?.term || term}" (${res.modelUsed}). Remember to save changes.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'AI illustration generation failed'
      );
    } finally {
      setImgBusyIdx(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.updateCmsPackage(pkg.id, {
        titles,
        summaries,
        ageBand: selectedAgeBands.length > 0 ? selectedAgeBands : ['3-5'],
        learningLevel,
        concepts,
      });
      onSaved(res.package);
      autosave.markClean();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save package');
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 scrim backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Chỉnh sửa gói bài học' : 'Edit learning package'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) {
          stopSpeaking();
          onClose();
        }
      }}
    >
      <div className="glass-strong rounded-2xl border border-hairline shadow-overlay w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-mono text-muted">{pkg.id}</p>
            <h2 className="text-lg font-bold text-strong truncate">
              {isVi ? 'Chỉnh sửa gói bài học' : 'Edit Learning Package'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <AutosaveIndicator
              status={autosave.status}
              lastSavedAt={autosave.lastSavedAt}
              error={autosave.error}
              isVi={isVi}
            />
            <Select size="sm"
              value={editLocale}
              onChange={(value) => setEditLocale(value)}
              aria-label="Edit locale"
            >
              {locales.map((loc) => (
                <option key={loc} value={loc}>
                  Locale: {loc.toUpperCase()}
                </option>
              ))}
            </Select>
            <Select size="sm"
              value={ttsVoice}
              onChange={(value) =>
                setTtsVoice(value as GeminiTtsVoice)
              }
              aria-label={isVi ? 'Giọng đọc AI' : 'AI voice'}
            >
              <option value="Kore">{isVi ? 'Giọng Kore (Ấm áp)' : 'Voice: Kore (Warm)'}</option>
              <option value="Zephyr">{isVi ? 'Giọng Zephyr (Dịu dàng)' : 'Voice: Zephyr (Gentle)'}</option>
              <option value="Puck">{isVi ? 'Giọng Puck (Vui tươi)' : 'Voice: Puck (Cheerful)'}</option>
              <option value="Charon">{isVi ? 'Giọng Charon (Trầm rõ)' : 'Voice: Charon (Clear)'}</option>
              <option value="Fenrir">{isVi ? 'Giọng Fenrir (Năng động)' : 'Voice: Fenrir (Energetic)'}</option>
            </Select>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              className="p-2 rounded-lg text-muted hover:text-strong hover:bg-surface cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {notice && (
            <p className="notice notice-success">
              {notice}
            </p>
          )}
          {error && (
            <p className="notice notice-warning">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Tiêu đề gói' : 'Package Title'} ({editLocale.toUpperCase()})
              </span>
              <input
                type="text"
                value={titles[editLocale] ?? ''}
                onChange={(e) =>
                  setTitles((prev) => ({ ...prev, [editLocale]: e.target.value }))
                }
                className="field field-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Mô tả ngắn' : 'Summary'} ({editLocale.toUpperCase()})
              </span>
              <input
                type="text"
                value={summaries[editLocale] ?? ''}
                onChange={(e) =>
                  setSummaries((prev) => ({
                    ...prev,
                    [editLocale]: e.target.value,
                  }))
                }
                className="field field-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 rounded-xl border border-hairline surface-muted p-4">
            <div className="md:col-span-8 space-y-2">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Nhóm tuổi áp dụng' : 'Target Age Groups'}
              </span>
              <div className="flex flex-wrap gap-2">
                {ageGroups.map((g) => {
                  const checked = selectedAgeBands.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        setSelectedAgeBands((prev) =>
                          prev.includes(g.id)
                            ? prev.length > 1
                              ? prev.filter((x) => x !== g.id)
                              : prev
                            : [...prev, g.id]
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        checked
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-hairline glass-strong text-muted hover:border-hairline-strong'
                      }`}
                    >
                      {isVi ? g.shortLabels.vi : g.shortLabels.en}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="md:col-span-4 block space-y-1">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Mức độ học tập' : 'Learning Level'}
              </span>
              <Select
                value={learningLevel}
                onChange={(value) =>
                  setLearningLevel(value as LearningLevel)
                }
              >
                <option value="starter">Starter (Pre-A1)</option>
                <option value="foundation">Foundation (A1)</option>
                <option value="elementary">Elementary (A1–A2)</option>
                <option value="intermediate">Intermediate (A2–B1)</option>
                <option value="upper_intermediate">Upper-Int (B1–B2)</option>
                <option value="advanced">Advanced (B2+)</option>
              </Select>
            </label>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-strong tabular-nums">
                  {isVi ? 'Danh sách từ vựng' : 'Vocabulary Concepts'} (
                  {concepts.length})
                </h3>
                <span className="rounded-md border border-hairline surface-muted px-2 py-0.5 text-[11px] text-muted tabular-nums">
                  {isVi ? 'Âm thanh' : 'Audio'} ({editLocale.toUpperCase()}):{' '}
                  {audioReadyConceptCount}/{concepts.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {batchTts ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent tabular-nums">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      {isVi
                        ? `Đang tạo giọng ${batchTts.done}/${batchTts.total}…`
                        : `Generating ${batchTts.done}/${batchTts.total}…`}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        batchCancelRef.current = true;
                      }}
                      icon={<Square className="w-3 h-3" aria-hidden="true" />}
                    >
                      {isVi ? 'Dừng' : 'Stop'}
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={missingAudioConceptIndexes.length === 0 || Boolean(ttsBusyKey)}
                    onClick={() => void handleBatchGenerateTts()}
                    icon={<Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
                  >
                    {missingAudioConceptIndexes.length > 0
                      ? isVi
                        ? `Tạo giọng hàng loạt (${missingAudioConceptIndexes.length} thiếu)`
                        : `Batch Voice (${missingAudioConceptIndexes.length} missing)`
                      : isVi
                        ? `Đủ giọng đọc (${editLocale.toUpperCase()})`
                        : `All voiced (${editLocale.toUpperCase()})`}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={Boolean(batchTts)}
                  onClick={handleAddConcept}
                  icon={<Plus className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  {isVi ? 'Thêm từ vựng' : 'Add Concept'}
                </Button>
              </div>
            </div>

            {concepts.map((concept, idx) => {
              const loc = concept.localizations[editLocale] ?? {
                term: '',
                example: '',
                explanation: '',
                pronunciationGuide: '',
                audioUrl: '',
              };
              const busyKey = `${idx}:${editLocale}`;
              return (
                <div
                  key={concept.conceptId}
                  draggable
                  onDragStart={() => setDragConceptIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropConcept(idx)}
                  onDragEnd={() => setDragConceptIdx(null)}
                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                    dragConceptIdx === idx
                      ? 'border-accent bg-accent-soft/40'
                      : 'border-hairline surface-muted'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-muted cursor-grab">
                      <GripVertical
                        className="w-3.5 h-3.5 text-subtle"
                        aria-hidden="true"
                      />
                      <span>
                        #{idx + 1} · {concept.conceptId}
                      </span>
                    </span>
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleDuplicateConcept(idx)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-strong cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isVi ? 'Nhân bản' : 'Duplicate'}</span>
                      </button>
                      {concepts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveConcept(idx)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isVi ? 'Xóa thẻ' : 'Remove'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    <div className="md:col-span-3 space-y-2">
                      <div className="aspect-[4/3] rounded-lg overflow-hidden border border-hairline glass-strong">
                        <AssetImage
                          assetRef={concept.assetRef}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <Select
                        value={
                          BUILTIN_ASSET_KEYS.includes(concept.assetRef) ||
                          imageAssets.some((a) => a.publicUrl === concept.assetRef)
                            ? concept.assetRef
                            : ''
                        }
                        onChange={(value) => {
                          if (!value) return;
                          setConcepts((prev) =>
                            prev.map((c, i) =>
                              i === idx ? { ...c, assetRef: value } : c
                            )
                          );
                        }}
                      >
                        <option value="">
                          {isVi ? '-- Chọn ảnh minh họa --' : '-- Pick image --'}
                        </option>
                        <optgroup label="Built-in illustrations">
                          {BUILTIN_ASSET_KEYS.map((key) => (
                            <option key={key} value={key}>
                              {key}
                            </option>
                          ))}
                        </optgroup>
                        {imageAssets.length > 0 && (
                          <optgroup label="Media Library">
                            {imageAssets.map((asset) => (
                              <option key={asset.id} value={asset.publicUrl}>
                                {asset.title}
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </Select>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        block
                        disabled={imgBusyIdx !== null || Boolean(batchTts)}
                        onClick={() => void handleGenerateConceptImage(idx)}
                        icon={
                          imgBusyIdx === idx ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          )
                        }
                      >
                        {imgBusyIdx === idx
                          ? isVi
                            ? 'Đang vẽ ảnh AI...'
                            : 'Generating...'
                          : isVi
                            ? 'Tạo ảnh AI'
                            : 'AI Illustration'}
                      </Button>
                    </div>

                    <div className="md:col-span-9 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block space-y-1">
                          <span className="text-xs font-semibold text-strong">
                            {isVi ? 'Từ vựng' : 'Term'} ({editLocale.toUpperCase()})
                          </span>
                          <input
                            type="text"
                            value={loc.term}
                            onChange={(e) =>
                              updateConceptLoc(idx, editLocale, {
                                term: e.target.value,
                              })
                            }
                            className="w-full control-h rounded-lg border border-hairline glass-strong px-2.5 text-sm"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-xs font-semibold text-strong">
                            {isVi ? 'Phát âm gợi ý' : 'Pronunciation guide'}
                          </span>
                          <input
                            type="text"
                            value={loc.pronunciationGuide ?? ''}
                            onChange={(e) =>
                              updateConceptLoc(idx, editLocale, {
                                pronunciationGuide: e.target.value,
                              })
                            }
                            placeholder="/ˈæp.əl/"
                            className="field"
                          />
                        </label>
                      </div>

                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-strong">
                          {isVi ? 'Câu ví dụ' : 'Example sentence'}
                        </span>
                        <input
                          type="text"
                          value={loc.example}
                          onChange={(e) =>
                            updateConceptLoc(idx, editLocale, {
                              example: e.target.value,
                            })
                          }
                          className="field"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-strong">
                          {isVi ? 'Giải thích cho bé / phụ huynh' : 'Explanation'}
                        </span>
                        <input
                          type="text"
                          value={loc.explanation}
                          onChange={(e) =>
                            updateConceptLoc(idx, editLocale, {
                              explanation: e.target.value,
                            })
                          }
                          className="field"
                        />
                      </label>

                      <div className="pt-2 border-t border-hairline/70 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={loc.audioUrl ?? ''}
                          onChange={(e) =>
                            updateConceptLoc(idx, editLocale, {
                              audioUrl: e.target.value || undefined,
                            })
                          }
                          placeholder={
                            isVi
                              ? 'URL âm thanh (hoặc bấm Tạo giọng AI)'
                              : 'Audio URL (or click Generate Voice)'
                          }
                          className="flex-1 min-w-[180px] control-h-sm rounded-lg border border-hairline glass-strong px-2.5 text-xs font-mono"
                        />
                        {audioAssets.length > 0 && (
                          <Select size="sm"
                            value=""
                            onChange={(value) => {
                              if (value) {
                                updateConceptLoc(idx, editLocale, {
                                  audioUrl: value,
                                });
                              }
                            }}
                          >
                            <option value="">
                              {isVi ? 'Chọn audio sẵn...' : 'Pick audio...'}
                            </option>
                            {audioAssets.map((a) => (
                              <option key={a.id} value={a.publicUrl}>
                                {a.title}
                              </option>
                            ))}
                          </Select>
                        )}
                        <button
                          type="button"
                          disabled={ttsBusyKey === busyKey}
                          onClick={() => void handleGenerateTts(idx, editLocale)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-solid text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {ttsBusyKey === busyKey
                              ? isVi
                                ? 'Đang tạo...'
                                : 'Generating...'
                              : isVi
                                ? 'Tạo giọng AI'
                                : 'Generate Voice'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            speakText({
                              text: loc.term,
                              locale: editLocale,
                              audioUrl: loc.audioUrl,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline glass-strong text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isVi ? 'Nghe' : 'Play'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-hairline surface-muted flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={saving}
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
          >
            {isVi ? 'Đóng' : 'Cancel'}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={saving}
            onClick={() => void handleSave()}
            icon={<Save className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {saving
              ? isVi
                ? 'Đang lưu...'
                : 'Saving...'
              : isVi
                ? 'Lưu thay đổi'
                : 'Save Changes'}
          </Button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}

interface StoryEditorProps {
  story: StoryBook;
  isVi: boolean;
  ageGroups: AgeGroupConfig[];
  mediaAssets: MediaAssetRecord[];
  onClose: () => void;
  onSaved: (updated: StoryBook) => void;
  onMediaChanged: () => void;
}

export function StoryEditorModal({
  story,
  isVi,
  ageGroups,
  mediaAssets,
  onClose,
  onSaved,
  onMediaChanged,
}: StoryEditorProps) {
  const imageAssets = mediaAssets.filter((a) => a.kind === 'image');
  const audioAssets = mediaAssets.filter((a) => a.kind === 'audio');

  const locales = Array.from(
    new Set([...story.availableLocales, ...Object.keys(story.titles), 'en', 'vi'])
  );

  const [editLocale, setEditLocale] = useState(
    story.availableLocales[0] || 'en'
  );
  const [titles, setTitles] = useState<Record<string, string>>({
    ...story.titles,
  });
  const [summaries, setSummaries] = useState<Record<string, string>>({
    ...story.summaries,
  });
  const [selectedAgeBands, setSelectedAgeBands] = useState<string[]>(
    story.ageBands?.length > 0 ? story.ageBands : ['3-5']
  );
  const [coverAssetRef, setCoverAssetRef] = useState(story.coverAssetRef);
  const [segments, setSegments] = useState<StorySegment[]>(() =>
    story.segments.map((s) => ({
      ...s,
      textByLocale: { ...s.textByLocale },
      explanationByLocale: { ...s.explanationByLocale },
      audioUrlByLocale: { ...(s.audioUrlByLocale ?? {}) },
    }))
  );
  const [ttsVoice, setTtsVoice] = useState<GeminiTtsVoice>('Zephyr');
  const [ttsBusyKey, setTtsBusyKey] = useState<string | null>(null);
  const [imgBusyKey, setImgBusyKey] = useState<string | null>(null);
  const [batchTts, setBatchTts] = useState<{ done: number; total: number } | null>(null);
  const batchCancelRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragSegIdx, setDragSegIdx] = useState<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !batchTts && !imgBusyKey) {
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving, batchTts, imgBusyKey]);

  // Same debounced autosave as the package editor: the draft is only read, never
  // replaced by the save response, so typing is never overwritten.
  const autosave = useCmsAutosave({
    value: {
      titles,
      summaries,
      ageBands: selectedAgeBands.length > 0 ? selectedAgeBands : ['3-5'],
      coverAssetRef,
      segments,
    },
    save: async (draft) => {
      const res = await apiClient.updateCmsStory(story.id, draft);
      onSaved(res.story);
    },
  });

  const handleAddSegment = () => {
    const order = segments.length + 1;
    setSegments((prev) => [
      ...prev,
      {
        id: `seg-${Date.now().toString(36)}-${order}`,
        order,
        assetRef: BUILTIN_ASSET_KEYS[order % BUILTIN_ASSET_KEYS.length],
        textByLocale: {
          en: `Page ${order} story sentence.`,
          vi: `Câu chuyện trang ${order}.`,
        },
        explanationByLocale: {
          en: 'Gentle note for parents.',
          vi: 'Gợi ý đọc cùng bé.',
        },
        audioUrlByLocale: {},
      },
    ]);
  };

  const handleRemoveSegment = (idx: number) => {
    if (segments.length <= 1) return;
    setSegments((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((seg, i) => ({ ...seg, order: i + 1 }))
    );
  };

  const handleDuplicateSegment = (idx: number) => {
    const source = segments[idx];
    if (!source) return;
    const clone: StorySegment = {
      ...source,
      id: `seg-copy-${Date.now().toString(36)}-${idx + 1}`,
      textByLocale: { ...source.textByLocale },
      explanationByLocale: { ...source.explanationByLocale },
      audioUrlByLocale: { ...(source.audioUrlByLocale ?? {}) },
    };
    setSegments((prev) =>
      [...prev.slice(0, idx + 1), clone, ...prev.slice(idx + 1)].map((s, i) => ({
        ...s,
        order: i + 1,
      }))
    );
  };

  const handleDropSegment = (targetIdx: number) => {
    if (dragSegIdx === null || dragSegIdx === targetIdx) {
      setDragSegIdx(null);
      return;
    }
    setSegments((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragSegIdx, 1);
      if (moved) next.splice(targetIdx, 0, moved);
      return next.map((s, i) => ({ ...s, order: i + 1 }));
    });
    setDragSegIdx(null);
  };

  const handleGenerateTts = async (idx: number, locale: string) => {
    const seg = segments[idx];
    const text = (seg?.textByLocale[locale] || '').trim();
    if (!text) {
      setError(
        isVi
          ? 'Hãy nhập nội dung trang truyện trước khi tạo giọng AI.'
          : 'Enter page narration text before generating AI voice.'
      );
      return;
    }
    const busyKey = `${idx}:${locale}`;
    setTtsBusyKey(busyKey);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.generateCmsTts({
        text,
        locale,
        title: `${titles[locale] || story.id} p${idx + 1} (${locale.toUpperCase()})`,
        voiceName: ttsVoice,
      });
      setSegments((prev) =>
        prev.map((s, i) =>
          i === idx
            ? {
                ...s,
                audioUrlByLocale: {
                  ...(s.audioUrlByLocale ?? {}),
                  [locale]: res.asset.publicUrl,
                },
              }
            : s
        )
      );
      onMediaChanged();
      setNotice(
        isVi
          ? `Đã tạo giọng đọc AI cho trang ${idx + 1}. Nhớ bấm Lưu thay đổi.`
          : `Generated AI narration for page ${idx + 1}. Remember to save changes.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice generation failed');
    } finally {
      setTtsBusyKey(null);
    }
  };

  const missingAudioSegmentIndexes = segments.reduce<number[]>((acc, seg, idx) => {
    const text = (seg.textByLocale[editLocale] || '').trim();
    const audioUrl = (seg.audioUrlByLocale?.[editLocale] || '').trim();
    if (text && !audioUrl) acc.push(idx);
    return acc;
  }, []);

  const audioReadySegmentCount = segments.filter((seg) =>
    Boolean((seg.audioUrlByLocale?.[editLocale] || '').trim())
  ).length;

  const handleBatchGenerateTts = async () => {
    if (missingAudioSegmentIndexes.length === 0 || batchTts || ttsBusyKey) return;
    batchCancelRef.current = false;
    const targets = [...missingAudioSegmentIndexes];
    const targetLocale = editLocale;
    setBatchTts({ done: 0, total: targets.length });
    setError(null);
    setNotice(null);

    let succeeded = 0;
    let failed = 0;
    let lastErr = '';

    for (let i = 0; i < targets.length; i += 1) {
      if (batchCancelRef.current) break;
      const idx = targets[i];
      const seg = segments[idx];
      const text = (seg?.textByLocale[targetLocale] || '').trim();
      if (!text) {
        setBatchTts({ done: i + 1, total: targets.length });
        continue;
      }
      setTtsBusyKey(`${idx}:${targetLocale}`);
      try {
        const res = await apiClient.generateCmsTts({
          text,
          locale: targetLocale,
          title: `${titles[targetLocale] || story.id} p${idx + 1} (${targetLocale.toUpperCase()})`,
          voiceName: ttsVoice,
        });
        setSegments((prev) =>
          prev.map((s, sIdx) =>
            sIdx === idx
              ? {
                  ...s,
                  audioUrlByLocale: {
                    ...(s.audioUrlByLocale ?? {}),
                    [targetLocale]: res.asset.publicUrl,
                  },
                }
              : s
          )
        );
        succeeded += 1;
      } catch (err) {
        failed += 1;
        lastErr = err instanceof Error ? err.message : 'Voice generation failed';
      }
      setBatchTts({ done: i + 1, total: targets.length });
    }

    setTtsBusyKey(null);
    setBatchTts(null);
    if (succeeded > 0) {
      onMediaChanged();
    }
    if (batchCancelRef.current) {
      setNotice(
        isVi
          ? `Đã dừng tạo giọng hàng loạt (${succeeded}/${targets.length} trang đã hoàn thành).`
          : `Stopped batch narration (${succeeded}/${targets.length} completed).`
      );
    } else if (failed > 0) {
      setError(
        isVi
          ? `Tạo giọng hàng loạt xong: ${succeeded} thành công, ${failed} lỗi${lastErr ? ` (${lastErr})` : ''}.`
          : `Batch narration finished: ${succeeded} succeeded, ${failed} failed${lastErr ? ` (${lastErr})` : ''}.`
      );
    } else if (succeeded > 0) {
      setNotice(
        isVi
          ? `Đã tạo giọng đọc AI (${ttsVoice}) cho ${succeeded} trang truyện (${targetLocale.toUpperCase()}).`
          : `Generated AI narration (${ttsVoice}) for ${succeeded} page(s) (${targetLocale.toUpperCase()}).`
      );
    }
  };

  const handleGenerateCoverImage = async () => {
    if (imgBusyKey) return;
    const titleText = (titles.en || titles[editLocale] || '').trim();
    const summaryText = (summaries.en || summaries[editLocale] || '').trim();
    if (!titleText && !summaryText) {
      setError(
        isVi
          ? 'Hãy nhập tiêu đề hoặc tóm tắt truyện trước khi tạo ảnh bìa AI.'
          : 'Enter a story title or summary before generating an AI cover.'
      );
      return;
    }

    setImgBusyKey('cover');
    setError(null);
    setNotice(null);
    try {
      const prompt = [titleText, summaryText].filter(Boolean).join('. ');
      const res = await apiClient.generateCmsImage({
        prompt: `Storybook cover scene: ${prompt}`,
        title: `${titles[editLocale] || titleText || story.id} Cover`.slice(0, 80),
        locale: editLocale,
        style: 'storybook',
        aspectRatio: '4:3',
        ageBand: selectedAgeBands[0],
      });
      setCoverAssetRef(res.asset.publicUrl);
      onMediaChanged();
      setNotice(
        isVi
          ? `Đã tạo ảnh bìa AI (${res.modelUsed}). Nhớ bấm Lưu thay đổi.`
          : `Generated AI cover illustration (${res.modelUsed}). Remember to save changes.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'AI cover generation failed'
      );
    } finally {
      setImgBusyKey(null);
    }
  };

  const handleGenerateSegmentImage = async (idx: number) => {
    if (imgBusyKey) return;
    const seg = segments[idx];
    const sceneText = (
      seg?.textByLocale.en ||
      seg?.textByLocale[editLocale] ||
      ''
    ).trim();
    if (!sceneText) {
      setError(
        isVi
          ? 'Hãy nhập lời kể trang truyện trước khi tạo ảnh minh họa AI.'
          : 'Enter page narration text before generating an AI illustration.'
      );
      return;
    }

    setImgBusyKey(`seg-${idx}`);
    setError(null);
    setNotice(null);
    try {
      const storyTitle = (titles.en || titles[editLocale] || '').trim();
      const prompt = storyTitle
        ? `Children's story "${storyTitle}", page ${idx + 1}: ${sceneText}`
        : sceneText;
      const res = await apiClient.generateCmsImage({
        prompt,
        title: `${titles[editLocale] || story.id} p${idx + 1}`.slice(0, 80),
        locale: editLocale,
        style: 'storybook',
        aspectRatio: '4:3',
        ageBand: selectedAgeBands[0],
      });
      setSegments((prev) =>
        prev.map((s, i) =>
          i === idx ? { ...s, assetRef: res.asset.publicUrl } : s
        )
      );
      onMediaChanged();
      setNotice(
        isVi
          ? `Đã tạo ảnh minh họa AI cho trang ${idx + 1} (${res.modelUsed}). Nhớ bấm Lưu thay đổi.`
          : `Generated AI illustration for page ${idx + 1} (${res.modelUsed}). Remember to save changes.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'AI illustration generation failed'
      );
    } finally {
      setImgBusyKey(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await apiClient.updateCmsStory(story.id, {
        titles,
        summaries,
        ageBands: selectedAgeBands.length > 0 ? selectedAgeBands : ['3-5'],
        coverAssetRef,
        segments,
      });
      onSaved(res.story);
      autosave.markClean();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save story');
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 scrim backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Chỉnh sửa truyện kể' : 'Edit picture story'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) {
          stopSpeaking();
          onClose();
        }
      }}
    >
      <div className="glass-strong rounded-2xl border border-hairline shadow-overlay w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-mono text-muted">{story.id}</p>
            <h2 className="text-lg font-bold text-strong truncate">
              {isVi ? 'Chỉnh sửa truyện kể' : 'Edit Picture Story'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <AutosaveIndicator
              status={autosave.status}
              lastSavedAt={autosave.lastSavedAt}
              error={autosave.error}
              isVi={isVi}
            />
            <Select size="sm"
              value={editLocale}
              onChange={(value) => setEditLocale(value)}
            >
              {locales.map((loc) => (
                <option key={loc} value={loc}>
                  Locale: {loc.toUpperCase()}
                </option>
              ))}
            </Select>
            <Select size="sm"
              value={ttsVoice}
              onChange={(value) =>
                setTtsVoice(value as GeminiTtsVoice)
              }
            >
              <option value="Zephyr">{isVi ? 'Giọng Zephyr (Dịu dàng)' : 'Voice: Zephyr (Gentle)'}</option>
              <option value="Kore">{isVi ? 'Giọng Kore (Ấm áp)' : 'Voice: Kore (Warm)'}</option>
              <option value="Puck">{isVi ? 'Giọng Puck (Vui tươi)' : 'Voice: Puck (Cheerful)'}</option>
              <option value="Charon">{isVi ? 'Giọng Charon (Trầm rõ)' : 'Voice: Charon (Clear)'}</option>
              <option value="Fenrir">{isVi ? 'Giọng Fenrir (Năng động)' : 'Voice: Fenrir (Energetic)'}</option>
            </Select>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              className="p-2 rounded-lg text-muted hover:text-strong hover:bg-surface cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {notice && (
            <p className="notice notice-success">
              {notice}
            </p>
          )}
          {error && (
            <p className="notice notice-warning">
              {error}
            </p>
          )}

          <div className="rounded-xl border border-hairline surface-muted p-4 space-y-2">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Nhóm tuổi áp dụng' : 'Target Age Groups'}
            </span>
            <div className="flex flex-wrap gap-2">
              {ageGroups.map((g) => {
                const checked = selectedAgeBands.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      setSelectedAgeBands((prev) =>
                        prev.includes(g.id)
                          ? prev.length > 1
                            ? prev.filter((x) => x !== g.id)
                            : prev
                          : [...prev, g.id]
                      )
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      checked
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-hairline glass-strong text-muted hover:border-hairline-strong'
                    }`}
                  >
                    {isVi ? g.shortLabels.vi : g.shortLabels.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Tên truyện' : 'Title'} ({editLocale.toUpperCase()})
              </span>
              <input
                type="text"
                value={titles[editLocale] ?? ''}
                onChange={(e) =>
                  setTitles((prev) => ({ ...prev, [editLocale]: e.target.value }))
                }
                className="field field-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Tóm tắt' : 'Summary'} ({editLocale.toUpperCase()})
              </span>
              <input
                type="text"
                value={summaries[editLocale] ?? ''}
                onChange={(e) =>
                  setSummaries((prev) => ({
                    ...prev,
                    [editLocale]: e.target.value,
                  }))
                }
                className="field field-sm"
              />
            </label>
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-strong">
                  {isVi ? 'Ảnh bìa' : 'Cover asset'}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={Boolean(imgBusyKey) || Boolean(batchTts)}
                  onClick={() => void handleGenerateCoverImage()}
                  icon={
                    imgBusyKey === 'cover' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    )
                  }
                >
                  {imgBusyKey === 'cover'
                    ? isVi
                      ? 'Đang vẽ...'
                      : 'Generating...'
                    : isVi
                      ? 'Tạo bìa AI'
                      : 'AI Cover'}
                </Button>
              </div>
              <Select size="sm"
                value={coverAssetRef}
                onChange={(value) => setCoverAssetRef(value)}
              >
                {BUILTIN_ASSET_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
                {imageAssets.map((a) => (
                  <option key={a.id} value={a.publicUrl}>
                    {a.title}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-strong tabular-nums">
                  {isVi ? 'Các trang truyện' : 'Story Segments'} ({segments.length})
                </h3>
                <span className="rounded-md border border-hairline surface-muted px-2 py-0.5 text-[11px] text-muted tabular-nums">
                  {isVi ? 'Âm thanh' : 'Audio'} ({editLocale.toUpperCase()}):{' '}
                  {audioReadySegmentCount}/{segments.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {batchTts ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent tabular-nums">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      {isVi
                        ? `Đang tạo giọng ${batchTts.done}/${batchTts.total}…`
                        : `Generating ${batchTts.done}/${batchTts.total}…`}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        batchCancelRef.current = true;
                      }}
                      icon={<Square className="w-3 h-3" aria-hidden="true" />}
                    >
                      {isVi ? 'Dừng' : 'Stop'}
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={missingAudioSegmentIndexes.length === 0 || Boolean(ttsBusyKey)}
                    onClick={() => void handleBatchGenerateTts()}
                    icon={<Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
                  >
                    {missingAudioSegmentIndexes.length > 0
                      ? isVi
                        ? `Tạo giọng hàng loạt (${missingAudioSegmentIndexes.length} thiếu)`
                        : `Batch Narration (${missingAudioSegmentIndexes.length} missing)`
                      : isVi
                        ? `Đủ giọng đọc (${editLocale.toUpperCase()})`
                        : `All narrated (${editLocale.toUpperCase()})`}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={Boolean(batchTts)}
                  onClick={handleAddSegment}
                  icon={<Plus className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  {isVi ? 'Thêm trang' : 'Add Page'}
                </Button>
              </div>
            </div>

            {segments.map((seg, idx) => {
              const audioUrl = seg.audioUrlByLocale?.[editLocale] ?? '';
              const busyKey = `${idx}:${editLocale}`;
              return (
                <div
                  key={seg.id}
                  draggable
                  onDragStart={() => setDragSegIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropSegment(idx)}
                  onDragEnd={() => setDragSegIdx(null)}
                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                    dragSegIdx === idx
                      ? 'border-accent bg-accent-soft/40'
                      : 'border-hairline surface-muted'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted tabular-nums cursor-grab">
                      <GripVertical
                        className="w-3.5 h-3.5 text-subtle"
                        aria-hidden="true"
                      />
                      <span>
                        {isVi ? `Trang ${idx + 1}` : `Page ${idx + 1}`}
                      </span>
                    </span>
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleDuplicateSegment(idx)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-strong cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isVi ? 'Nhân bản' : 'Duplicate'}</span>
                      </button>
                      {segments.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSegment(idx)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isVi ? 'Xóa trang' : 'Remove'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    <div className="md:col-span-3 space-y-2">
                      <div className="aspect-[4/3] rounded-lg overflow-hidden border border-hairline glass-strong">
                        <AssetImage
                          assetRef={seg.assetRef}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <Select
                        value={seg.assetRef}
                        onChange={(value) =>
                          setSegments((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, assetRef: value } : s
                            )
                          )
                        }
                      >
                        {BUILTIN_ASSET_KEYS.map((key) => (
                          <option key={key} value={key}>
                            {key}
                          </option>
                        ))}
                        {imageAssets.map((a) => (
                          <option key={a.id} value={a.publicUrl}>
                            {a.title}
                          </option>
                        ))}
                      </Select>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        block
                        disabled={Boolean(imgBusyKey) || Boolean(batchTts)}
                        onClick={() => void handleGenerateSegmentImage(idx)}
                        icon={
                          imgBusyKey === `seg-${idx}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          )
                        }
                      >
                        {imgBusyKey === `seg-${idx}`
                          ? isVi
                            ? 'Đang vẽ ảnh AI...'
                            : 'Generating...'
                          : isVi
                            ? 'Tạo ảnh trang AI'
                            : 'AI Page Art'}
                      </Button>
                    </div>

                    <div className="md:col-span-9 space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-strong">
                          {isVi ? 'Lời kể' : 'Narration text'} (
                          {editLocale.toUpperCase()})
                        </span>
                        <textarea
                          rows={2}
                          value={seg.textByLocale[editLocale] ?? ''}
                          onChange={(e) =>
                            setSegments((prev) =>
                              prev.map((s, i) =>
                                i === idx
                                  ? {
                                      ...s,
                                      textByLocale: {
                                        ...s.textByLocale,
                                        [editLocale]: e.target.value,
                                      },
                                    }
                                  : s
                              )
                            )
                          }
                          className="w-full rounded-lg border border-hairline glass-strong p-2.5 text-sm"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-strong">
                          {isVi ? 'Dịch / giải thích' : 'Explanation'} (
                          {editLocale.toUpperCase()})
                        </span>
                        <input
                          type="text"
                          value={seg.explanationByLocale[editLocale] ?? ''}
                          onChange={(e) =>
                            setSegments((prev) =>
                              prev.map((s, i) =>
                                i === idx
                                  ? {
                                      ...s,
                                      explanationByLocale: {
                                        ...s.explanationByLocale,
                                        [editLocale]: e.target.value,
                                      },
                                    }
                                  : s
                              )
                            )
                          }
                          className="field"
                        />
                      </label>

                      <div className="pt-2 border-t border-hairline/70 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={audioUrl}
                          onChange={(e) =>
                            setSegments((prev) =>
                              prev.map((s, i) =>
                                i === idx
                                  ? {
                                      ...s,
                                      audioUrlByLocale: {
                                        ...(s.audioUrlByLocale ?? {}),
                                        [editLocale]: e.target.value,
                                      },
                                    }
                                  : s
                              )
                            )
                          }
                          placeholder={
                            isVi
                              ? 'URL audio trang truyện'
                              : 'Page audio URL (optional)'
                          }
                          className="flex-1 min-w-[180px] control-h-sm rounded-lg border border-hairline glass-strong px-2.5 text-xs font-mono"
                        />
                        {audioAssets.length > 0 && (
                          <Select size="sm"
                            value=""
                            onChange={(value) => {
                              if (!value) return;
                              setSegments((prev) =>
                                prev.map((s, i) =>
                                  i === idx
                                    ? {
                                        ...s,
                                        audioUrlByLocale: {
                                          ...(s.audioUrlByLocale ?? {}),
                                          [editLocale]: value,
                                        },
                                      }
                                    : s
                                )
                              );
                            }}
                          >
                            <option value="">
                              {isVi ? 'Chọn audio sẵn...' : 'Pick audio...'}
                            </option>
                            {audioAssets.map((a) => (
                              <option key={a.id} value={a.publicUrl}>
                                {a.title}
                              </option>
                            ))}
                          </Select>
                        )}
                        <button
                          type="button"
                          disabled={ttsBusyKey === busyKey}
                          onClick={() => void handleGenerateTts(idx, editLocale)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-solid text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {ttsBusyKey === busyKey
                              ? isVi
                                ? 'Đang tạo...'
                                : 'Generating...'
                              : isVi
                                ? 'Tạo giọng AI'
                                : 'Generate Voice'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            speakText({
                              text: seg.textByLocale[editLocale] ?? '',
                              locale: editLocale,
                              audioUrl: audioUrl || undefined,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline glass-strong text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isVi ? 'Nghe' : 'Play'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-hairline surface-muted flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={saving}
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
          >
            {isVi ? 'Đóng' : 'Cancel'}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={saving}
            onClick={() => void handleSave()}
            icon={<Save className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {saving
              ? isVi
                ? 'Đang lưu...'
                : 'Saving...'
              : isVi
                ? 'Lưu thay đổi'
                : 'Save Changes'}
          </Button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}

interface DraftPreviewModalProps {
  isVi: boolean;
  target:
    | { kind: 'package'; item: CmsLearningPackage }
    | { kind: 'story'; item: StoryBook };
  onClose: () => void;
}

export function DraftPreviewModal({
  isVi,
  target,
  onClose,
}: DraftPreviewModalProps) {
  const [step, setStep] = useState(0);
  const locales =
    target.kind === 'package'
      ? target.item.learningLocales
      : target.item.availableLocales;
  const [previewLocale, setPreviewLocale] = useState(locales[0] || 'en');
  const [showBilingual, setShowBilingual] = useState(true);
  const [slowVoice, setSlowVoice] = useState(false);

  const totalSteps =
    target.kind === 'package'
      ? target.item.concepts.length
      : target.item.segments.length;

  const currentConcept =
    target.kind === 'package' ? target.item.concepts[step] : null;
  const currentSegment =
    target.kind === 'story' ? target.item.segments[step] : null;

  const locConcept =
    currentConcept?.localizations[previewLocale] ??
    currentConcept?.localizations.en ??
    (currentConcept ? Object.values(currentConcept.localizations)[0] : null);

  const primaryText =
    target.kind === 'package'
      ? locConcept?.term ?? ''
      : currentSegment?.textByLocale[previewLocale] ??
        currentSegment?.textByLocale.en ??
        '';

  const secondaryText =
    target.kind === 'package'
      ? locConcept?.example ?? ''
      : currentSegment?.explanationByLocale.vi ??
        currentSegment?.explanationByLocale.en ??
        '';

  const explanationText =
    target.kind === 'package'
      ? currentConcept?.localizations.vi?.term
        ? `${currentConcept.localizations.vi.term} — ${currentConcept.localizations.vi.explanation ?? ''}`
        : locConcept?.explanation ?? ''
      : '';

  const assetRef =
    target.kind === 'package'
      ? currentConcept?.assetRef ?? 'img-apple'
      : currentSegment?.assetRef ?? 'img-story-fruit-market';

  const audioUrl =
    target.kind === 'package'
      ? locConcept?.audioUrl
      : currentSegment?.audioUrlByLocale?.[previewLocale];

  const targetBands =
    target.kind === 'package' ? target.item.ageBand : target.item.ageBands;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const previewModal = (
    <div
      className="fixed inset-0 z-50 scrim backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Xem thử góc nhìn học sinh' : 'Live Learner Preview'}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopSpeaking();
          onClose();
        }
      }}
    >
      <div className="glass-strong rounded-2xl border border-hairline shadow-overlay w-full max-w-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-bold text-strong">
              <Eye className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>
                {isVi
                  ? 'Xem thử trực tiếp như học sinh'
                  : 'Live Learner Preview'}
              </span>
            </div>
            <p className="text-xs text-muted">
              {isVi ? 'Nhóm tuổi:' : 'Target ages:'} {targetBands.join(', ')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBilingual((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                showBilingual
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-hairline glass-strong text-muted'
              }`}
            >
              <Languages className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Song ngữ' : 'Bilingual'}</span>
            </button>
            <Select size="sm"
              value={previewLocale}
              onChange={(value) => setPreviewLocale(value)}
            >
              {Array.from(new Set([...locales, 'en', 'vi'])).map((loc) => (
                <option key={loc} value={loc}>
                  {loc.toUpperCase()}
                </option>
              ))}
            </Select>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              className="p-1.5 rounded-lg text-muted hover:bg-surface cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 surface-muted">
          {/* Stepping-stone progress bar */}
          <div className="flex items-center justify-center gap-2">
            {Array.from({ length: Math.max(1, totalSteps) }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setStep(idx);
                }}
                aria-label={`Step ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  idx === step
                    ? 'w-8 bg-accent-solid'
                    : idx < step
                      ? 'w-2.5 bg-success-soft'
                      : 'w-2.5 track-inactive'
                }`}
              />
            ))}
          </div>

          <div className="rounded-2xl border border-hairline glass-strong p-5 space-y-5">
            <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-hairline surface-base">
              <AssetImage
                assetRef={assetRef}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="text-center space-y-2">
              <p className="text-2xl sm:text-3xl font-bold text-strong">
                {primaryText}
              </p>
              {secondaryText && (
                <p className="text-base text-strong">{secondaryText}</p>
              )}
              {showBilingual && explanationText && (
                <p className="text-sm text-accent bg-accent-soft/70 rounded-xl px-3.5 py-2 inline-block">
                  {explanationText}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  speakText({
                    text: primaryText,
                    locale: previewLocale,
                    rate: slowVoice ? 0.78 : 0.96,
                    audioUrl,
                  })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent-solid text-white text-sm font-semibold cursor-pointer"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {audioUrl
                    ? isVi
                      ? 'Phát giọng thu sẵn'
                      : 'Play attached audio'
                    : isVi
                      ? 'Nghe đọc mẫu'
                      : 'Listen'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSlowVoice((v) => !v)}
                className={`px-3 py-2.5 rounded-xl border text-xs font-semibold tabular-nums cursor-pointer ${
                  slowVoice
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-hairline glass-strong text-muted'
                }`}
              >
                {slowVoice
                  ? isVi
                    ? 'Chậm (0.8x)'
                    : 'Slow (0.8x)'
                  : isVi
                    ? 'Bình thường (1.0x)'
                    : 'Normal (1.0x)'}
              </button>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => {
                stopSpeaking();
                setStep((s) => Math.max(0, s - 1));
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-hairline glass-strong text-xs font-semibold text-strong disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Thẻ trước' : 'Previous'}</span>
            </button>
            <span className="text-xs font-semibold text-muted tabular-nums">
              {step + 1} / {Math.max(1, totalSteps)}
            </span>
            <button
              type="button"
              disabled={step + 1 >= totalSteps}
              onClick={() => {
                stopSpeaking();
                setStep((s) => Math.min(totalSteps - 1, s + 1));
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-solid text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <span>{isVi ? 'Thẻ tiếp' : 'Next'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(previewModal, document.body)
    : previewModal;
}
