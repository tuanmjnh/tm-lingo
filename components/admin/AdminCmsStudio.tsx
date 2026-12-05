'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Archive,
  BookOpen,
  CheckCircle2,
  Edit3,
  Eye,
  FilePlus2,
  History,
  Languages,
  Layers,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AIProviderConnectionView,
  AgeGroupConfig,
  CmsLearningPackage,
  DeleteMode,
  GenerationJobRecord,
  LocaleConfig,
  MediaAssetRecord,
  PublicationWorkflowStatus,
  StoryBook,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import dynamic from 'next/dynamic';
import { AiModelSelector } from '@/components/admin/providers/AiModelSelector';
import type { AiModelSelection } from '@/components/admin/providers/AiModelSelector';
import { ActionMenu } from '@/components/tm-ui/ActionMenu';

const PackageEditorModal = dynamic(
  () =>
    import('@/components/admin/AdminCmsEditorDrawer').then(
      (m) => m.PackageEditorModal
    ),
  { ssr: false }
);
const StoryEditorModal = dynamic(
  () =>
    import('@/components/admin/AdminCmsEditorDrawer').then(
      (m) => m.StoryEditorModal
    ),
  { ssr: false }
);
const DraftPreviewModal = dynamic(
  () =>
    import('@/components/admin/AdminCmsEditorDrawer').then(
      (m) => m.DraftPreviewModal
    ),
  { ssr: false }
);
const AdaptLocaleModal = dynamic(
  () =>
    import('@/components/admin/CmsAiToolsModal').then((m) => m.AdaptLocaleModal),
  { ssr: false }
);
const SafetyReviewModal = dynamic(
  () =>
    import('@/components/admin/CmsAiToolsModal').then((m) => m.SafetyReviewModal),
  { ssr: false }
);
const SnapshotHistoryModal = dynamic(
  () =>
    import('@/components/admin/SnapshotHistoryModal').then(
      (m) => m.SnapshotHistoryModal
    ),
  { ssr: false }
);
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { Button } from '@/components/tm-ui/Button';
import { ConfirmDialog } from '@/components/tm-ui/ConfirmDialog';
import {
  GridList,
  ViewModeToggle,
  type GridListViewMode,
} from '@/components/tm-ui/GridList';
import { Modal } from '@/components/tm-ui/Modal';
import { Select } from '@/components/tm-ui/Select';

interface AdminCmsStudioProps {
  interfaceLocale: string;
  canPublish: boolean;
  canHardDelete?: boolean;
  languages: LocaleConfig[];
  ageGroups: AgeGroupConfig[];
  mediaAssets: MediaAssetRecord[];
  onContentPublished: () => void;
  onMediaChanged: () => void;
}

export function AdminCmsStudio({
  interfaceLocale,
  canPublish,
  canHardDelete = false,
  languages,
  ageGroups,
  mediaAssets,
  onContentPublished,
  onMediaChanged,
}: AdminCmsStudioProps) {
  const isVi = interfaceLocale === 'vi';
  const [packages, setPackages] = useState<CmsLearningPackage[]>([]);
  const [stories, setStories] = useState<StoryBook[]>([]);
  const [jobs, setJobs] = useState<GenerationJobRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [pkgView, setPkgView] = useState<'active' | 'archived'>('active');
  const [storyView, setStoryView] = useState<'active' | 'archived'>('active');
  const [pkgListMode, setPkgListMode] = useState<GridListViewMode>('list');
  const [storyListMode, setStoryListMode] = useState<GridListViewMode>('list');
  const [pkgSearch, setPkgSearch] = useState('');
  const [pkgStatusFilter, setPkgStatusFilter] = useState<'all' | 'draft' | 'in_review' | 'published'>('all');
  const [pkgAgeFilter, setPkgAgeFilter] = useState('all');
  const [storySearch, setStorySearch] = useState('');
  const [storyStatusFilter, setStoryStatusFilter] = useState<'all' | 'draft' | 'in_review' | 'published'>('all');
  const [storyAgeFilter, setStoryAgeFilter] = useState('all');
  const [selectedPkgIds, setSelectedPkgIds] = useState<string[]>([]);
  const [selectedStoryIds, setSelectedStoryIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState<'packages' | 'stories' | null>(null);
  const [confirmHardDelete, setConfirmHardDelete] = useState<{
    kind: 'package' | 'story';
    ids: string[];
    label: string;
  } | null>(null);

  // Inline editor & draft preview modal states
  const [editingPackage, setEditingPackage] =
    useState<CmsLearningPackage | null>(null);
  const [editingStory, setEditingStory] = useState<StoryBook | null>(null);
  const [previewTarget, setPreviewTarget] = useState<
    | { kind: 'package'; item: CmsLearningPackage }
    | { kind: 'story'; item: StoryBook }
    | null
  >(null);
  const [historyTarget, setHistoryTarget] = useState<{
    entityType: 'package' | 'story';
    entityId: string;
    title: string;
    currentVersion?: number;
  } | null>(null);
  const [safetyTarget, setSafetyTarget] = useState<{
    entityType: 'package' | 'story';
    entityId: string;
    title: string;
  } | null>(null);
  const [adaptTarget, setAdaptTarget] = useState<{
    entityType: 'package' | 'story';
    entityId: string;
    title: string;
    existingLocales: string[];
  } | null>(null);

  // AI Studio form state
  const [aiConnections, setAiConnections] = useState<
    AIProviderConnectionView[]
  >([]);
  const [selectedConnectionId] = useState('');
  const [selectedAiModel, setSelectedAiModel] = useState<AiModelSelection | null>(null);
  const [genKind, setGenKind] = useState<'package' | 'story'>('package');
  const [genTopic, setGenTopic] = useState('');
  const [genAgeBand, setGenAgeBand] = useState('3-5');
  const [genLearningLocale, setGenLearningLocale] = useState('en');
  const [genExplanationLocale, setGenExplanationLocale] = useState('vi');
  const [generating, setGenerating] = useState(false);

  // Manual quick draft package form
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTitleEn, setManualTitleEn] = useState('');
  const [manualTitleVi, setManualTitleVi] = useState('');
  const [manualWord1, setManualWord1] = useState('');
  const [manualWord1Vi, setManualWord1Vi] = useState('');
  const [manualWord2, setManualWord2] = useState('');
  const [manualWord2Vi, setManualWord2Vi] = useState('');
  const [manualWord3, setManualWord3] = useState('');
  const [manualWord3Vi, setManualWord3Vi] = useState('');
  const [savingManual, setSavingManual] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pkgRes, storyRes, jobRes] = await Promise.all([
        apiClient.listCmsPackages({ includeArchived: true }),
        apiClient.listCmsStories({ includeArchived: true }),
        apiClient.listGenerationJobs(),
      ]);
      setPackages(pkgRes.packages);
      setStories(storyRes.stories);
      setJobs(jobRes.jobs);
      // Optional: load active AI connections for provenance selector if staff has access
      apiClient
        .listAIProviders()
        .then((aiRes) => {
          setAiConnections(aiRes.connections.filter((c) => c.enabled));
        })
        .catch(() => undefined);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load CMS content'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genTopic.trim()) return;
    setGenerating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.generateCmsDraft({
        kind: genKind,
        topic: genTopic.trim(),
        ageBand: genAgeBand,
        learningLocale: genLearningLocale,
        explanationLocale: genExplanationLocale,
        connectionId:
          selectedAiModel?.connectionId || selectedConnectionId || undefined,
        modelOverride: selectedAiModel?.modelId,
      });
      setGenTopic('');
      setNotice(
        isVi
          ? `Đã tạo bản nháp ${res.kind === 'package' ? 'gói bài học' : 'truyện kể'} mới qua ${res.providerUsed} (${res.modelUsed}).`
          : `Generated new draft ${res.kind} using ${res.providerUsed} (${res.modelUsed}).`
      );
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'AI content generation failed'
      );
      await loadAll();
    } finally {
      setGenerating(false);
    }
  };

  const handleManualCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitleEn.trim() || !manualWord1.trim()) return;
    setSavingManual(true);
    setError(null);
    setNotice(null);
    try {
      const slug =
        manualTitleEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'custom';
      const rawConcepts = [
        {
          en: manualWord1.trim(),
          vi: manualWord1Vi.trim() || manualWord1.trim(),
          asset: 'img-apple',
        },
        ...(manualWord2.trim()
          ? [
              {
                en: manualWord2.trim(),
                vi: manualWord2Vi.trim() || manualWord2.trim(),
                asset: 'img-banana',
              },
            ]
          : []),
        ...(manualWord3.trim()
          ? [
              {
                en: manualWord3.trim(),
                vi: manualWord3Vi.trim() || manualWord3.trim(),
                asset: 'img-orange',
              },
            ]
          : []),
      ];

      const targetGroup = ageGroups.find((g) => g.id === genAgeBand);
      await apiClient.createCmsPackage({
        topicId: `topic.${slug}`,
        ageBand: [genAgeBand || '3-5'],
        learningLevel: targetGroup?.defaultLearningLevel ?? 'starter',
        learningLocales: ['en'],
        explanationLocales: ['vi', 'en'],
        titles: {
          en: manualTitleEn.trim(),
          vi: manualTitleVi.trim() || manualTitleEn.trim(),
        },
        summaries: {
          en: `Practice ${rawConcepts.map((c) => c.en).join(', ')} with audio and gentle activities.`,
          vi: `Làm quen từ vựng ${rawConcepts.map((c) => c.vi).join(', ')} qua âm thanh và trò chơi nhẹ nhàng.`,
        },
        concepts: rawConcepts.map((c, idx) => ({
          conceptId: `${slug}.item-${idx + 1}`,
          schemaVersion: 1,
          assetRef: c.asset,
          localizations: {
            en: {
              term: c.en,
              example: `This is ${c.en}.`,
              explanation: `A friendly ${c.en} for ages 3–5.`,
            },
            vi: {
              term: c.vi,
              example: `Đây là ${c.vi}.`,
              explanation: `Từ vựng về ${c.vi} dành cho bé 3–5 tuổi.`,
            },
          },
        })),
      });

      setManualTitleEn('');
      setManualTitleVi('');
      setManualWord1('');
      setManualWord1Vi('');
      setManualWord2('');
      setManualWord2Vi('');
      setManualWord3('');
      setManualWord3Vi('');
      setShowManualForm(false);
      setNotice(
        isVi
          ? 'Đã tạo gói bài học nháp mới.'
          : 'Created new draft learning package.'
      );
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create draft package'
      );
    } finally {
      setSavingManual(false);
    }
  };

  const handlePackageStatus = async (
    packageId: string,
    status: PublicationWorkflowStatus
  ) => {
    setBusyId(packageId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.transitionCmsPackage(packageId, status);
      setNotice(
        res.snapshot
          ? isVi
            ? `Đã xuất bản gói bài học (phiên bản v${res.snapshot.version}). Nội dung đã hiển thị ngay ở trang Học bài.`
            : `Published package (version v${res.snapshot.version}). Now live in the Learn view.`
          : isVi
            ? `Đã chuyển trạng thái gói bài học sang ${status}.`
            : `Updated package status to ${status}.`
      );
      await loadAll();
      onContentPublished();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePackage = async (packageId: string, mode: DeleteMode) => {
    setBusyId(packageId);
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteCmsPackage(packageId, mode);
      setNotice(
        mode === 'hard'
          ? isVi
            ? 'Đã xóa vĩnh viễn gói bài học.'
            : 'Permanently deleted learning package.'
          : isVi
            ? 'Đã chuyển gói bài học vào kho lưu trữ (có thể khôi phục).'
            : 'Archived learning package (restorable).'
      );
      await loadAll();
      onContentPublished();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete package');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestorePackage = async (packageId: string) => {
    setBusyId(packageId);
    setError(null);
    setNotice(null);
    try {
      await apiClient.restoreCmsPackage(packageId);
      setNotice(
        isVi
          ? 'Đã khôi phục gói bài học về trạng thái bản nháp.'
          : 'Restored learning package to Draft.'
      );
      await loadAll();
      onContentPublished();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleStoryStatus = async (
    storyId: string,
    status: PublicationWorkflowStatus
  ) => {
    setBusyId(storyId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.transitionCmsStory(storyId, status);
      setNotice(
        res.snapshot
          ? isVi
            ? `Đã xuất bản truyện kể (phiên bản v${res.snapshot.version}).`
            : `Published story (version v${res.snapshot.version}).`
          : isVi
            ? `Đã chuyển trạng thái truyện sang ${status}.`
            : `Updated story status to ${status}.`
      );
      await loadAll();
      onContentPublished();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Story status update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteStory = async (storyId: string, mode: DeleteMode) => {
    setBusyId(storyId);
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteCmsStory(storyId, mode);
      setNotice(
        mode === 'hard'
          ? isVi
            ? 'Đã xóa vĩnh viễn truyện kể.'
            : 'Permanently deleted story.'
          : isVi
            ? 'Đã chuyển truyện kể vào kho lưu trữ (có thể khôi phục).'
            : 'Archived story (restorable).'
      );
      await loadAll();
      onContentPublished();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete story');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestoreStory = async (storyId: string) => {
    setBusyId(storyId);
    setError(null);
    setNotice(null);
    try {
      await apiClient.restoreCmsStory(storyId);
      setNotice(
        isVi
          ? 'Đã khôi phục truyện kể về trạng thái bản nháp.'
          : 'Restored story to Draft.'
      );
      await loadAll();
      onContentPublished();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusyId(null);
    }
  };

  const togglePkgSelect = (id: string) =>
    setSelectedPkgIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );

  const toggleStorySelect = (id: string) =>
    setSelectedStoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );

  const runBulkPackages = async (
    action: 'in_review' | 'published' | 'archive' | 'restore' | 'hard',
    idsOverride?: string[]
  ) => {
    const targets = idsOverride ?? selectedPkgIds;
    if (targets.length === 0 || bulkBusy) return;
    setBulkBusy('packages');
    setError(null);
    setNotice(null);
    let succeeded = 0;
    let failed = 0;
    const failedIds: string[] = [];
    for (const id of targets) {
      if (action === 'hard' && id === 'lp-fruits-a1') {
        failed += 1;
        failedIds.push(id);
        continue;
      }
      try {
        if (action === 'in_review' || action === 'published') {
          await apiClient.transitionCmsPackage(id, action);
        } else if (action === 'archive') {
          await apiClient.deleteCmsPackage(id, 'soft');
        } else if (action === 'restore') {
          await apiClient.restoreCmsPackage(id);
        } else if (action === 'hard') {
          await apiClient.deleteCmsPackage(id, 'hard');
        }
        succeeded += 1;
      } catch {
        failed += 1;
        failedIds.push(id);
      }
    }
    setSelectedPkgIds(failedIds);
    await loadAll();
    onContentPublished();
    if (succeeded > 0) {
      setNotice(
        isVi
          ? `Đã xử lý ${succeeded} gói bài học${failed > 0 ? `, ${failed} mục bỏ qua/lỗi` : ''}.`
          : `Processed ${succeeded} package(s)${failed > 0 ? `, ${failed} skipped/failed` : ''}.`
      );
    }
    if (failed > 0) {
      setError(
        isVi
          ? `${failed} gói bài học không thể xử lý (gói khởi đầu được bảo vệ hoặc thiếu quyền).`
          : `${failed} package(s) could not be processed.`
      );
    }
    setBulkBusy(null);
  };

  const runBulkStories = async (
    action: 'in_review' | 'published' | 'archive' | 'restore' | 'hard',
    idsOverride?: string[]
  ) => {
    const targets = idsOverride ?? selectedStoryIds;
    if (targets.length === 0 || bulkBusy) return;
    setBulkBusy('stories');
    setError(null);
    setNotice(null);
    let succeeded = 0;
    let failed = 0;
    const failedIds: string[] = [];
    for (const id of targets) {
      if (action === 'hard' && id === 'story-fruit-market') {
        failed += 1;
        failedIds.push(id);
        continue;
      }
      try {
        if (action === 'in_review' || action === 'published') {
          await apiClient.transitionCmsStory(id, action);
        } else if (action === 'archive') {
          await apiClient.deleteCmsStory(id, 'soft');
        } else if (action === 'restore') {
          await apiClient.restoreCmsStory(id);
        } else if (action === 'hard') {
          await apiClient.deleteCmsStory(id, 'hard');
        }
        succeeded += 1;
      } catch {
        failed += 1;
        failedIds.push(id);
      }
    }
    setSelectedStoryIds(failedIds);
    await loadAll();
    onContentPublished();
    if (succeeded > 0) {
      setNotice(
        isVi
          ? `Đã xử lý ${succeeded} truyện kể${failed > 0 ? `, ${failed} mục bỏ qua/lỗi` : ''}.`
          : `Processed ${succeeded} story(ies)${failed > 0 ? `, ${failed} skipped/failed` : ''}.`
      );
    }
    if (failed > 0) {
      setError(
        isVi
          ? `${failed} truyện kể không thể xử lý (truyện khởi đầu được bảo vệ hoặc thiếu quyền).`
          : `${failed} story(ies) could not be processed.`
      );
    }
    setBulkBusy(null);
  };

  const learningLocales = languages.filter((l) => l.enabled && l.learningEnabled);
  const explanationLocales = languages.filter(
    (l) => l.enabled && l.explanationEnabled
  );

  const activePackages = packages.filter((p) => !p.archivedAt);
  const archivedPackages = packages.filter((p) => Boolean(p.archivedAt));
  const basePackages = pkgView === 'active' ? activePackages : archivedPackages;
  const visiblePackages = basePackages.filter((pkg) => {
    if (pkgView === 'active' && pkgStatusFilter !== 'all' && pkg.status !== pkgStatusFilter) {
      return false;
    }
    const pkgAgeBands = Array.isArray(pkg.ageBand) ? pkg.ageBand : [];
    if (pkgAgeFilter !== 'all' && !pkgAgeBands.includes(pkgAgeFilter)) {
      return false;
    }
    const q = pkgSearch.trim().toLowerCase();
    if (q) {
      const hay = `${Object.values(pkg.titles ?? {}).join(' ')} ${pkg.topicId ?? ''} ${pkgAgeBands.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const activeStories = stories.filter((s) => !s.archivedAt);
  const archivedStories = stories.filter((s) => Boolean(s.archivedAt));
  const baseStories = storyView === 'active' ? activeStories : archivedStories;
  const visibleStories = baseStories.filter((story) => {
    if (storyView === 'active' && storyStatusFilter !== 'all' && story.status !== storyStatusFilter) {
      return false;
    }
    const storyAgeBands = Array.isArray(story.ageBands) ? story.ageBands : [];
    if (storyAgeFilter !== 'all' && !storyAgeBands.includes(storyAgeFilter)) {
      return false;
    }
    const q = storySearch.trim().toLowerCase();
    if (q) {
      const hay = `${Object.values(story.titles ?? {}).join(' ')} ${storyAgeBands.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const getPackageWarnings = (pkg: CmsLearningPackage): string[] => {
    const warnings: string[] = [];
    const missingVi = (pkg.concepts ?? []).some((c) => !c?.localizations?.vi?.term?.trim());
    if (missingVi) warnings.push(isVi ? 'Thiếu dịch tiếng Việt' : 'Missing VI text');
    const missingAudio = pkg.concepts.some((c) => !c.localizations.en?.audioUrl);
    if (missingAudio) warnings.push(isVi ? 'Chưa có giọng thu sẵn' : 'No recorded audio');
    return warnings;
  };

  const getStoryWarnings = (story: StoryBook): string[] => {
    const warnings: string[] = [];
    const missingVi = story.segments.some(
      (s) => !s.explanationByLocale?.vi?.trim() && !s.textByLocale?.vi?.trim()
    );
    if (missingVi) warnings.push(isVi ? 'Thiếu giải thích VI' : 'Missing VI note');
    const missingAudio = story.segments.some((s) => !s.audioUrlByLocale?.en);
    if (missingAudio) warnings.push(isVi ? 'Chưa có giọng thu sẵn' : 'No recorded audio');
    return warnings;
  };

  const statusText = (s: PublicationWorkflowStatus) => {
    if (s === 'published') return isVi ? 'Đã xuất bản' : 'Published';
    if (s === 'in_review') return isVi ? 'Chờ duyệt' : 'In Review';
    if (s === 'archived') return isVi ? 'Đã lưu trữ' : 'Archived';
    return isVi ? 'Bản nháp' : 'Draft';
  };

  return (
    <div className="space-y-6">
      {/* AI Content Studio Card */}
      <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-accent">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>AI Content Studio</span>
            </div>
            <h2 className="text-xl font-bold text-strong">
              {isVi
                ? 'Soạn thảo học liệu bằng AI (Draft → Review → Publish)'
                : 'AI Curriculum Drafting (Draft → Review → Publish)'}
            </h2>
            <p className="text-sm text-muted max-w-2xl">
              {isVi
                ? 'Sinh bản nháp gói từ vựng hoặc truyện kể đa ngôn ngữ, chỉnh sửa chi tiết từng thẻ, tạo giọng đọc AI và xem thử trực tiếp trước khi xuất bản.'
                : 'Generate multilingual vocabulary packages or stories, edit cards/pages inline, synthesize AI voices, and preview drafts before publishing.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setShowManualForm(true)}
              icon={<FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {isVi ? 'Tạo nháp thủ công' : 'Manual Draft'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => void loadAll()}
              icon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {isVi ? 'Làm mới' : 'Refresh'}
            </Button>
          </div>
        </div>

        {aiConnections.length > 0 && (
          <AiModelSelector
            interfaceLocale={interfaceLocale}
            allowAuto
            value={selectedAiModel}
            onChange={setSelectedAiModel}
            title={isVi ? 'Chọn provider & model AI' : 'Choose AI provider & model'}
            description={
              isVi
                ? 'Kiểm tra kết nối để tải danh sách model; model được chọn sẽ được dùng khi sinh bản nháp.'
                : 'Test a connection to load its models; the selected model is used when generating drafts.'
            }
          />
        )}

        <form
          onSubmit={handleGenerate}
          className="rounded-xl border border-hairline surface-muted p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Loại nội dung' : 'Type'}
            </span>
            <Select size="lg"
              value={genKind}
              onChange={(value) =>
                setGenKind(value as 'package' | 'story')
              }
            >
              <option value="package">
                {isVi ? 'Gói bài học' : 'Learning Package'}
              </option>
              <option value="story">
                {isVi ? 'Truyện kể' : 'Picture Story'}
              </option>
            </Select>
          </label>

          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs font-semibold text-strong">
              {isVi
                ? 'Chủ đề (vd: Động vật, Du lịch)'
                : 'Topic (e.g. Animals, Travel)'}
            </span>
            <input
              type="text"
              required
              value={genTopic}
              onChange={(e) => setGenTopic(e.target.value)}
              placeholder={
                isVi ? 'Động vật nông trại / Farm Animals' : 'Farm Animals'
              }
              className="field field-lg"
            />
          </label>

          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Nhóm tuổi' : 'Age Group'}
            </span>
            <Select size="lg"
              value={genAgeBand}
              onChange={(value) => setGenAgeBand(value)}
            >
              {(ageGroups.length > 0
                ? ageGroups
                : [
                    {
                      id: '3-5',
                      shortLabels: {
                        vi: '3–5 tuổi · Mầm non',
                        en: 'Ages 3–5 · Preschool',
                      },
                    },
                  ]
              ).map((g) => (
                <option key={g.id} value={g.id}>
                  {isVi ? g.shortLabels.vi : g.shortLabels.en}
                </option>
              ))}
            </Select>
          </label>

          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Ngôn ngữ học' : 'Learn'}
            </span>
            <Select size="lg"
              value={genLearningLocale}
              onChange={(value) => setGenLearningLocale(value)}
            >
              {(learningLocales.length > 0
                ? learningLocales
                : [{ locale: 'en', nativeName: 'English' }]
              ).map((l) => (
                <option key={l.locale} value={l.locale}>
                  {l.nativeName} ({l.locale})
                </option>
              ))}
            </Select>
          </label>

          <label className="md:col-span-2 block space-y-1">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Giải thích' : 'Explain'}
            </span>
            <Select size="lg"
              value={genExplanationLocale}
              onChange={(value) => setGenExplanationLocale(value)}
            >
              {(explanationLocales.length > 0
                ? explanationLocales
                : [
                    { locale: 'vi', nativeName: 'Tiếng Việt' },
                    { locale: 'en', nativeName: 'English' },
                  ]
              ).map((l) => (
                <option key={l.locale} value={l.locale}>
                  {l.nativeName} ({l.locale})
                </option>
              ))}
            </Select>
          </label>

          <div className="md:col-span-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              block
              disabled={generating || !genTopic.trim()}
              icon={<Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
            >
              <span className="whitespace-nowrap">
                {generating
                  ? isVi
                    ? 'Đang tạo...'
                    : 'Generating...'
                  : isVi
                    ? 'Sinh nháp AI'
                    : 'Generate'}
              </span>
            </Button>
          </div>
        </form>

        <Modal
          open={showManualForm}
          onClose={() => {
            if (!savingManual) setShowManualForm(false);
          }}
          title={
            isVi
              ? 'Tạo nhanh gói bài học nháp (Thủ công)'
              : 'Create Draft Package Manually'
          }
          description={
            isVi
              ? 'Khởi tạo gói từ vựng nháp với 1–3 từ đầu tiên, sau đó bạn có thể mở trình chỉnh sửa để bổ sung thêm từ vựng, ảnh và giọng đọc AI.'
              : 'Initialize a draft vocabulary package with 1–3 starter terms, then edit cards, artwork, and AI narration.'
          }
          sizeClassName="max-w-xl"
          busy={savingManual}
          closeLabel={isVi ? 'Đóng' : 'Close'}
          footer={
            <>
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={savingManual}
                onClick={() => setShowManualForm(false)}
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                form="cms-manual-draft-form"
                variant="primary"
                size="md"
                disabled={savingManual || !manualTitleEn.trim() || !manualWord1.trim()}
                icon={<FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                {savingManual
                  ? isVi
                    ? 'Đang lưu...'
                    : 'Saving...'
                  : isVi
                    ? 'Lưu bản nháp'
                    : 'Save Draft'}
              </Button>
            </>
          }
        >
          <form
            id="cms-manual-draft-form"
            onSubmit={handleManualCreate}
            className="space-y-4"
          >
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Nhóm tuổi mục tiêu' : 'Target Age Group'}
              </span>
              <Select
                size="sm"
                value={genAgeBand}
                onChange={(value) => setGenAgeBand(value)}
              >
                {(ageGroups.length > 0
                  ? ageGroups
                  : [
                      {
                        id: '3-5',
                        shortLabels: {
                          vi: '3–5 tuổi · Mầm non',
                          en: 'Ages 3–5 · Preschool',
                        },
                      },
                    ]
                ).map((g) => (
                  <option key={g.id} value={g.id}>
                    {isVi ? g.shortLabels.vi : g.shortLabels.en}
                  </option>
                ))}
              </Select>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-strong">
                  {isVi ? 'Tiêu đề tiếng Anh *' : 'English Title *'}
                </span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={manualTitleEn}
                  onChange={(e) => setManualTitleEn(e.target.value)}
                  placeholder="Colors"
                  className="field field-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-strong">
                  {isVi ? 'Tiêu đề tiếng Việt' : 'Vietnamese Title'}
                </span>
                <input
                  type="text"
                  maxLength={120}
                  value={manualTitleVi}
                  onChange={(e) => setManualTitleVi(e.target.value)}
                  placeholder="Màu sắc"
                  className="field field-sm"
                />
              </label>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-hairline">
              <p className="text-xs font-semibold text-strong">
                {isVi ? 'Từ vựng khởi tạo (ít nhất 1 từ)' : 'Starter Vocabulary (at least 1 term)'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={manualWord1}
                  onChange={(e) => setManualWord1(e.target.value)}
                  placeholder="Word 1 (EN, e.g. Red) *"
                  className="field field-sm"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={manualWord1Vi}
                  onChange={(e) => setManualWord1Vi(e.target.value)}
                  placeholder="Từ 1 (VI, vd: Màu đỏ)"
                  className="field field-sm"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={manualWord2}
                  onChange={(e) => setManualWord2(e.target.value)}
                  placeholder="Word 2 (EN, e.g. Blue)"
                  className="field field-sm"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={manualWord2Vi}
                  onChange={(e) => setManualWord2Vi(e.target.value)}
                  placeholder="Từ 2 (VI, vd: Màu xanh dương)"
                  className="field field-sm"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={manualWord3}
                  onChange={(e) => setManualWord3(e.target.value)}
                  placeholder="Word 3 (EN, e.g. Yellow)"
                  className="field field-sm"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={manualWord3Vi}
                  onChange={(e) => setManualWord3Vi(e.target.value)}
                  placeholder="Từ 3 (VI, vd: Màu vàng)"
                  className="field field-sm"
                />
              </div>
            </div>
          </form>
        </Modal>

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
      </section>

      {/* Learning Packages GridList + Bulk Actions */}
      <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-accent" aria-hidden="true" />
            <h3 className="text-base sm:text-lg font-semibold text-strong">
              {isVi ? 'Gói bài học' : 'Learning Packages'}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
              <button
                type="button"
                onClick={() => {
                  setPkgView('active');
                  setSelectedPkgIds([]);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                  pkgView === 'active'
                    ? 'glass-strong text-strong shadow-soft'
                    : 'text-muted hover:text-strong'
                }`}
              >
                {isVi ? 'Đang hoạt động' : 'Active'} ({activePackages.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setPkgView('archived');
                  setSelectedPkgIds([]);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                  pkgView === 'archived'
                    ? 'glass-strong text-strong shadow-soft'
                    : 'text-muted hover:text-strong'
                }`}
              >
                {isVi ? 'Đã lưu trữ' : 'Archived'} ({archivedPackages.length})
              </button>
            </div>
            <ViewModeToggle
              value={pkgListMode}
              onChange={setPkgListMode}
              labels={{
                list: isVi ? 'Dạng danh sách' : 'List view',
                grid: isVi ? 'Dạng thẻ' : 'Grid view',
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-6 relative">
            <Search
              className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={pkgSearch}
              onChange={(e) => setPkgSearch(e.target.value)}
              placeholder={
                isVi
                  ? 'Tìm kiếm gói bài học theo tên hoặc chủ đề...'
                  : 'Search packages by title or topic...'
              }
              className="field field-sm field-icon w-full"
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              size="sm"
              value={pkgAgeFilter}
              onChange={(value) => setPkgAgeFilter(value)}
              aria-label={isVi ? 'Lọc theo nhóm tuổi' : 'Filter by age group'}
            >
              <option value="all">{isVi ? 'Mọi nhóm tuổi' : 'All age groups'}</option>
              {ageGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {isVi ? g.shortLabels.vi : g.shortLabels.en}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-3">
            <Select
              size="sm"
              value={pkgStatusFilter}
              onChange={(value) =>
                setPkgStatusFilter(
                  value as 'all' | 'draft' | 'in_review' | 'published'
                )
              }
              disabled={pkgView === 'archived'}
              aria-label={isVi ? 'Lọc theo trạng thái' : 'Filter by status'}
            >
              <option value="all">{isVi ? 'Mọi trạng thái' : 'All statuses'}</option>
              <option value="published">{isVi ? 'Đã xuất bản' : 'Published'}</option>
              <option value="in_review">{isVi ? 'Chờ duyệt' : 'In Review'}</option>
              <option value="draft">{isVi ? 'Bản nháp' : 'Draft'}</option>
            </Select>
          </div>
        </div>

        {/* Bulk selection bar for packages */}
        {visiblePackages.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline surface-muted px-3 py-2 text-xs">
            <label className="inline-flex items-center gap-2 text-strong cursor-pointer select-none">
              <input
                type="checkbox"
                checked={
                  visiblePackages.length > 0 &&
                  visiblePackages.every((p) => selectedPkgIds.includes(p.id))
                }
                onChange={() => {
                  const visibleIds = visiblePackages.map((p) => p.id);
                  const allSelected = visibleIds.every((id) =>
                    selectedPkgIds.includes(id)
                  );
                  setSelectedPkgIds(allSelected ? [] : visibleIds);
                }}
              />
              <span className="tabular-nums">
                {selectedPkgIds.length > 0
                  ? isVi
                    ? `Đã chọn ${selectedPkgIds.length} gói bài học`
                    : `${selectedPkgIds.length} package(s) selected`
                  : isVi
                    ? 'Chọn tất cả hiển thị'
                    : 'Select all visible'}
              </span>
            </label>

            {selectedPkgIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {pkgView === 'active' ? (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={bulkBusy !== null}
                      onClick={() => void runBulkPackages('in_review')}
                      icon={
                        bulkBusy === 'packages' ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )
                      }
                    >
                      {isVi ? 'Gửi duyệt' : 'Submit review'}
                    </Button>
                    {canPublish && (
                      <>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={bulkBusy !== null}
                          onClick={() => void runBulkPackages('published')}
                          icon={<CheckCircle2 className="w-3 h-3" />}
                        >
                          {isVi ? 'Xuất bản' : 'Publish'}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={bulkBusy !== null}
                          onClick={() => void runBulkPackages('archive')}
                          icon={<Archive className="w-3 h-3" />}
                        >
                          {isVi ? 'Lưu trữ' : 'Archive'}
                        </Button>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    {canPublish && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={bulkBusy !== null}
                        onClick={() => void runBulkPackages('restore')}
                        icon={<RotateCcw className="w-3 h-3" />}
                      >
                        {isVi ? 'Khôi phục' : 'Restore'}
                      </Button>
                    )}
                    {canHardDelete && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={bulkBusy !== null}
                        onClick={() =>
                          setConfirmHardDelete({
                            kind: 'package',
                            ids: selectedPkgIds.filter((id) => id !== 'lp-fruits-a1'),
                            label: isVi
                              ? `${selectedPkgIds.length} gói bài học đã chọn`
                              : `${selectedPkgIds.length} selected package(s)`,
                          })
                        }
                        icon={<Trash2 className="w-3 h-3" />}
                      >
                        {isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}
                      </Button>
                    )}
                  </>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={bulkBusy !== null}
                  onClick={() => setSelectedPkgIds([])}
                >
                  {isVi ? 'Bỏ chọn' : 'Clear'}
                </Button>
              </div>
            )}
          </div>
        )}

        <GridList
          items={visiblePackages}
          keyFor={(pkg) => pkg.id}
          viewMode={pkgListMode}
          loading={loading}
          loadingLabel={isVi ? 'Đang tải gói bài học…' : 'Loading packages…'}
          emptyIcon={<Layers className="w-5 h-5" aria-hidden="true" />}
          emptyTitle={
            pkgSearch.trim() || pkgAgeFilter !== 'all' || pkgStatusFilter !== 'all'
              ? isVi
                ? 'Không tìm thấy gói bài học khớp bộ lọc'
                : 'No packages match your filters'
              : pkgView === 'archived'
                ? isVi
                  ? 'Chưa có gói bài học nào trong kho lưu trữ'
                  : 'No archived learning packages'
                : isVi
                  ? 'Chưa có gói bài học nào'
                  : 'No learning packages yet'
          }
          totalLabel={(count) =>
            isVi ? `${count} gói bài học` : `${count} learning package(s)`
          }
          renderItem={(pkg) => {
            const title =
              pkg.titles[interfaceLocale] ||
              pkg.titles.en ||
              Object.values(pkg.titles)[0] ||
              pkg.id;
            const isBusy = busyId === pkg.id || bulkBusy === 'packages';
            const isArchived = Boolean(pkg.archivedAt);
            const isStarter = pkg.id === 'lp-fruits-a1';
            const warnings = getPackageWarnings(pkg);
            const checked = selectedPkgIds.includes(pkg.id);
            const thumbRef = pkg.concepts[0]?.assetRef || 'img-apple';

            return (
              <div
                className={`h-full rounded-xl border p-3.5 transition-colors flex ${
                  pkgListMode === 'grid'
                    ? 'flex-col gap-3'
                    : 'flex-wrap sm:flex-nowrap items-center justify-between gap-3'
                } ${
                  checked
                    ? 'surface-selected'
                    : isArchived
                      ? 'border-hairline surface-muted'
                      : 'border-hairline glass-strong'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePkgSelect(pkg.id)}
                    aria-label={title}
                    className="mt-1 shrink-0"
                  />
                  <div className="w-11 h-11 rounded-lg overflow-hidden border border-hairline surface-base shrink-0">
                    <AssetImage
                      assetRef={thumbRef}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-semibold text-strong truncate">
                      {title}
                    </p>
                    <p className="text-xs text-muted flex flex-wrap items-center gap-1.5 tabular-nums">
                      <span>{pkg.ageBand.join(', ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pkg.learningLocales.join(', ').toUpperCase()}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {pkg.concepts.length} {isVi ? 'từ' : 'terms'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          isArchived
                            ? 'text-subtle'
                            : pkg.status === 'published'
                              ? 'text-success'
                              : pkg.status === 'in_review'
                                ? 'text-accent'
                                : 'text-muted'
                        }`}
                      >
                        {statusText(isArchived ? 'archived' : pkg.status)}
                        {pkg.publishedVersion && !isArchived
                          ? ` · v${pkg.publishedVersion}`
                          : ''}
                      </span>
                    </p>
                    {!isArchived && warnings.length > 0 && (
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-warning">
                        <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{warnings.join(' · ')}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 shrink-0">
                  {!isArchived ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setEditingPackage(pkg)}
                      icon={<Edit3 className="w-3.5 h-3.5" aria-hidden="true" />}
                    >
                      {isVi ? 'Sửa' : 'Edit'}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        setPreviewTarget({ kind: 'package', item: pkg })
                      }
                      icon={<Eye className="w-3.5 h-3.5" aria-hidden="true" />}
                    >
                      {isVi ? 'Xem' : 'Preview'}
                    </Button>
                  )}

                  <ActionMenu
                    label={isVi ? 'Thao tác gói bài học' : 'Package actions'}
                    disabled={isBusy}
                    items={[
                      {
                        key: 'preview',
                        label: isVi ? 'Xem thử góc nhìn học sinh' : 'Live preview',
                        icon: <Eye className="w-3.5 h-3.5" />,
                        onSelect: () =>
                          setPreviewTarget({ kind: 'package', item: pkg }),
                      },
                      {
                        key: 'edit',
                        label: isVi ? 'Chỉnh sửa & Tạo giọng AI' : 'Edit & Voice TTS',
                        icon: <Edit3 className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () => setEditingPackage(pkg),
                      },
                      {
                        key: 'adapt',
                        label: isVi ? 'Dịch song ngữ bằng AI' : 'Adapt locale (AI)',
                        icon: <Languages className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () =>
                          setAdaptTarget({
                            entityType: 'package',
                            entityId: pkg.id,
                            title,
                            existingLocales: Array.from(
                              new Set([
                                ...pkg.learningLocales,
                                ...pkg.explanationLocales,
                              ])
                            ),
                          }),
                      },
                      {
                        key: 'safety',
                        label: isVi ? 'Kiểm tra an toàn nội dung' : 'Safety review',
                        icon: <ShieldCheck className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () =>
                          setSafetyTarget({
                            entityType: 'package',
                            entityId: pkg.id,
                            title,
                          }),
                      },
                      {
                        key: 'history',
                        label: isVi ? 'Lịch sử phiên bản' : 'Version history',
                        icon: <History className="w-3.5 h-3.5" />,
                        hidden: !pkg.publishedVersion,
                        onSelect: () =>
                          setHistoryTarget({
                            entityType: 'package',
                            entityId: pkg.id,
                            title,
                            currentVersion: pkg.publishedVersion,
                          }),
                      },
                      {
                        key: 'review',
                        label: isVi ? 'Gửi kiểm duyệt' : 'Submit for review',
                        icon: <Send className="w-3.5 h-3.5" />,
                        hidden: isArchived || pkg.status !== 'draft',
                        separatorBefore: true,
                        onSelect: () => void handlePackageStatus(pkg.id, 'in_review'),
                      },
                      {
                        key: 'publish',
                        label: isVi ? 'Xuất bản ngay' : 'Publish',
                        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                        hidden: isArchived || !canPublish || pkg.status === 'published',
                        separatorBefore: pkg.status !== 'draft',
                        onSelect: () => void handlePackageStatus(pkg.id, 'published'),
                      },
                      {
                        key: 'unpublish',
                        label: isVi ? 'Gỡ về bản nháp' : 'Move back to draft',
                        icon: <RotateCcw className="w-3.5 h-3.5" />,
                        hidden:
                          isArchived ||
                          !canPublish ||
                          pkg.status !== 'published' ||
                          isStarter,
                        separatorBefore: true,
                        onSelect: () => void handlePackageStatus(pkg.id, 'draft'),
                      },
                      {
                        key: 'restore',
                        label: isVi ? 'Khôi phục về bản nháp' : 'Restore to draft',
                        icon: <RotateCcw className="w-3.5 h-3.5" />,
                        hidden: !isArchived || !canPublish,
                        separatorBefore: true,
                        onSelect: () => void handleRestorePackage(pkg.id),
                      },
                      {
                        key: 'archive',
                        label: isVi ? 'Lưu trữ' : 'Archive',
                        icon: <Archive className="w-3.5 h-3.5" />,
                        hidden: isArchived || !canPublish,
                        separatorBefore: true,
                        onSelect: () => void handleDeletePackage(pkg.id, 'soft'),
                      },
                      {
                        key: 'hard-delete',
                        label: isVi ? 'Xóa vĩnh viễn' : 'Delete permanently',
                        icon: <Trash2 className="w-3.5 h-3.5" />,
                        tone: 'danger',
                        hidden: !canPublish || !canHardDelete || isStarter,
                        separatorBefore: true,
                        onSelect: () =>
                          setConfirmHardDelete({
                            kind: 'package',
                            ids: [pkg.id],
                            label: title,
                          }),
                      },
                    ]}
                  />
                </div>
              </div>
            );
          }}
        />
      </section>

      {/* Stories GridList + Bulk Actions */}
      <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-accent" aria-hidden="true" />
            <h3 className="text-base sm:text-lg font-semibold text-strong">
              {isVi ? 'Thư viện truyện kể' : 'Picture Stories'}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
              <button
                type="button"
                onClick={() => {
                  setStoryView('active');
                  setSelectedStoryIds([]);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                  storyView === 'active'
                    ? 'glass-strong text-strong shadow-soft'
                    : 'text-muted hover:text-strong'
                }`}
              >
                {isVi ? 'Đang hoạt động' : 'Active'} ({activeStories.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setStoryView('archived');
                  setSelectedStoryIds([]);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                  storyView === 'archived'
                    ? 'glass-strong text-strong shadow-soft'
                    : 'text-muted hover:text-strong'
                }`}
              >
                {isVi ? 'Đã lưu trữ' : 'Archived'} ({archivedStories.length})
              </button>
            </div>
            <ViewModeToggle
              value={storyListMode}
              onChange={setStoryListMode}
              labels={{
                list: isVi ? 'Dạng danh sách' : 'List view',
                grid: isVi ? 'Dạng thẻ' : 'Grid view',
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-6 relative">
            <Search
              className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={storySearch}
              onChange={(e) => setStorySearch(e.target.value)}
              placeholder={
                isVi
                  ? 'Tìm kiếm truyện kể theo tên...'
                  : 'Search stories by title...'
              }
              className="field field-sm field-icon w-full"
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              size="sm"
              value={storyAgeFilter}
              onChange={(value) => setStoryAgeFilter(value)}
              aria-label={isVi ? 'Lọc truyện theo nhóm tuổi' : 'Filter stories by age'}
            >
              <option value="all">{isVi ? 'Mọi nhóm tuổi' : 'All age groups'}</option>
              {ageGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {isVi ? g.shortLabels.vi : g.shortLabels.en}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-3">
            <Select
              size="sm"
              value={storyStatusFilter}
              onChange={(value) =>
                setStoryStatusFilter(
                  value as 'all' | 'draft' | 'in_review' | 'published'
                )
              }
              disabled={storyView === 'archived'}
              aria-label={isVi ? 'Lọc truyện theo trạng thái' : 'Filter stories by status'}
            >
              <option value="all">{isVi ? 'Mọi trạng thái' : 'All statuses'}</option>
              <option value="published">{isVi ? 'Đã xuất bản' : 'Published'}</option>
              <option value="in_review">{isVi ? 'Chờ duyệt' : 'In Review'}</option>
              <option value="draft">{isVi ? 'Bản nháp' : 'Draft'}</option>
            </Select>
          </div>
        </div>

        {/* Bulk selection bar for stories */}
        {visibleStories.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline surface-muted px-3 py-2 text-xs">
            <label className="inline-flex items-center gap-2 text-strong cursor-pointer select-none">
              <input
                type="checkbox"
                checked={
                  visibleStories.length > 0 &&
                  visibleStories.every((s) => selectedStoryIds.includes(s.id))
                }
                onChange={() => {
                  const visibleIds = visibleStories.map((s) => s.id);
                  const allSelected = visibleIds.every((id) =>
                    selectedStoryIds.includes(id)
                  );
                  setSelectedStoryIds(allSelected ? [] : visibleIds);
                }}
              />
              <span className="tabular-nums">
                {selectedStoryIds.length > 0
                  ? isVi
                    ? `Đã chọn ${selectedStoryIds.length} truyện kể`
                    : `${selectedStoryIds.length} story(ies) selected`
                  : isVi
                    ? 'Chọn tất cả hiển thị'
                    : 'Select all visible'}
              </span>
            </label>

            {selectedStoryIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {storyView === 'active' ? (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={bulkBusy !== null}
                      onClick={() => void runBulkStories('in_review')}
                      icon={
                        bulkBusy === 'stories' ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )
                      }
                    >
                      {isVi ? 'Gửi duyệt' : 'Submit review'}
                    </Button>
                    {canPublish && (
                      <>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={bulkBusy !== null}
                          onClick={() => void runBulkStories('published')}
                          icon={<CheckCircle2 className="w-3 h-3" />}
                        >
                          {isVi ? 'Xuất bản' : 'Publish'}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={bulkBusy !== null}
                          onClick={() => void runBulkStories('archive')}
                          icon={<Archive className="w-3 h-3" />}
                        >
                          {isVi ? 'Lưu trữ' : 'Archive'}
                        </Button>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    {canPublish && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={bulkBusy !== null}
                        onClick={() => void runBulkStories('restore')}
                        icon={<RotateCcw className="w-3 h-3" />}
                      >
                        {isVi ? 'Khôi phục' : 'Restore'}
                      </Button>
                    )}
                    {canHardDelete && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={bulkBusy !== null}
                        onClick={() =>
                          setConfirmHardDelete({
                            kind: 'story',
                            ids: selectedStoryIds.filter(
                              (id) => id !== 'story-fruit-market'
                            ),
                            label: isVi
                              ? `${selectedStoryIds.length} truyện kể đã chọn`
                              : `${selectedStoryIds.length} selected story(ies)`,
                          })
                        }
                        icon={<Trash2 className="w-3 h-3" />}
                      >
                        {isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}
                      </Button>
                    )}
                  </>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={bulkBusy !== null}
                  onClick={() => setSelectedStoryIds([])}
                >
                  {isVi ? 'Bỏ chọn' : 'Clear'}
                </Button>
              </div>
            )}
          </div>
        )}

        <GridList
          items={visibleStories}
          keyFor={(story) => story.id}
          viewMode={storyListMode}
          loading={loading}
          loadingLabel={isVi ? 'Đang tải truyện kể…' : 'Loading stories…'}
          emptyIcon={<BookOpen className="w-5 h-5" aria-hidden="true" />}
          emptyTitle={
            storySearch.trim() ||
            storyAgeFilter !== 'all' ||
            storyStatusFilter !== 'all'
              ? isVi
                ? 'Không tìm thấy truyện kể khớp bộ lọc'
                : 'No stories match your filters'
              : storyView === 'archived'
                ? isVi
                  ? 'Chưa có truyện kể nào trong kho lưu trữ'
                  : 'No archived stories'
                : isVi
                  ? 'Chưa có truyện kể nào'
                  : 'No stories yet'
          }
          totalLabel={(count) =>
            isVi ? `${count} truyện kể` : `${count} story(ies)`
          }
          renderItem={(story) => {
            const title =
              story.titles[interfaceLocale] ||
              story.titles.en ||
              Object.values(story.titles)[0] ||
              story.id;
            const isBusy = busyId === story.id || bulkBusy === 'stories';
            const isArchived = Boolean(story.archivedAt);
            const isStarter = story.id === 'story-fruit-market';
            const warnings = getStoryWarnings(story);
            const checked = selectedStoryIds.includes(story.id);

            return (
              <div
                className={`h-full rounded-xl border p-3.5 transition-colors flex ${
                  storyListMode === 'grid'
                    ? 'flex-col gap-3'
                    : 'flex-wrap sm:flex-nowrap items-center justify-between gap-3'
                } ${
                  checked
                    ? 'surface-selected'
                    : isArchived
                      ? 'border-hairline surface-muted'
                      : 'border-hairline glass-strong'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStorySelect(story.id)}
                    aria-label={title}
                    className="mt-1 shrink-0"
                  />
                  <div className="w-11 h-11 rounded-lg overflow-hidden border border-hairline surface-base shrink-0">
                    <AssetImage
                      assetRef={story.coverAssetRef || 'img-story-fruit-market'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-semibold text-strong truncate">
                      {title}
                    </p>
                    <p className="text-xs text-muted flex flex-wrap items-center gap-1.5 tabular-nums">
                      <span>{story.ageBands.join(', ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {story.availableLocales.join(', ').toUpperCase()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {story.segments.length} {isVi ? 'trang' : 'pages'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          isArchived
                            ? 'text-subtle'
                            : story.status === 'published'
                              ? 'text-success'
                              : story.status === 'in_review'
                                ? 'text-accent'
                                : 'text-muted'
                        }`}
                      >
                        {statusText(isArchived ? 'archived' : story.status)}
                        {story.publishedVersion && !isArchived
                          ? ` · v${story.publishedVersion}`
                          : ''}
                      </span>
                    </p>
                    {!isArchived && warnings.length > 0 && (
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-warning">
                        <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{warnings.join(' · ')}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 shrink-0">
                  {!isArchived ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setEditingStory(story)}
                      icon={<Edit3 className="w-3.5 h-3.5" aria-hidden="true" />}
                    >
                      {isVi ? 'Sửa' : 'Edit'}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        setPreviewTarget({ kind: 'story', item: story })
                      }
                      icon={<Eye className="w-3.5 h-3.5" aria-hidden="true" />}
                    >
                      {isVi ? 'Xem' : 'Preview'}
                    </Button>
                  )}

                  <ActionMenu
                    label={isVi ? 'Thao tác truyện kể' : 'Story actions'}
                    disabled={isBusy}
                    items={[
                      {
                        key: 'preview',
                        label: isVi ? 'Xem thử góc nhìn học sinh' : 'Live preview',
                        icon: <Eye className="w-3.5 h-3.5" />,
                        onSelect: () =>
                          setPreviewTarget({ kind: 'story', item: story }),
                      },
                      {
                        key: 'edit',
                        label: isVi ? 'Chỉnh sửa & Tạo giọng AI' : 'Edit & Narration',
                        icon: <Edit3 className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () => setEditingStory(story),
                      },
                      {
                        key: 'adapt',
                        label: isVi ? 'Dịch song ngữ bằng AI' : 'Adapt locale (AI)',
                        icon: <Languages className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () =>
                          setAdaptTarget({
                            entityType: 'story',
                            entityId: story.id,
                            title,
                            existingLocales: Array.from(
                              new Set([
                                ...story.availableLocales,
                                ...story.availableExplanationLocales,
                              ])
                            ),
                          }),
                      },
                      {
                        key: 'safety',
                        label: isVi ? 'Kiểm tra an toàn nội dung' : 'Safety review',
                        icon: <ShieldCheck className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () =>
                          setSafetyTarget({
                            entityType: 'story',
                            entityId: story.id,
                            title,
                          }),
                      },
                      {
                        key: 'history',
                        label: isVi ? 'Lịch sử phiên bản' : 'Version history',
                        icon: <History className="w-3.5 h-3.5" />,
                        hidden: !story.publishedVersion,
                        onSelect: () =>
                          setHistoryTarget({
                            entityType: 'story',
                            entityId: story.id,
                            title,
                            currentVersion: story.publishedVersion,
                          }),
                      },
                      {
                        key: 'review',
                        label: isVi ? 'Gửi kiểm duyệt' : 'Submit for review',
                        icon: <Send className="w-3.5 h-3.5" />,
                        hidden: isArchived || story.status !== 'draft',
                        separatorBefore: true,
                        onSelect: () => void handleStoryStatus(story.id, 'in_review'),
                      },
                      {
                        key: 'publish',
                        label: isVi ? 'Xuất bản ngay' : 'Publish',
                        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                        hidden: isArchived || !canPublish || story.status === 'published',
                        separatorBefore: story.status !== 'draft',
                        onSelect: () => void handleStoryStatus(story.id, 'published'),
                      },
                      {
                        key: 'restore',
                        label: isVi ? 'Khôi phục về bản nháp' : 'Restore to draft',
                        icon: <RotateCcw className="w-3.5 h-3.5" />,
                        hidden: !isArchived || !canPublish,
                        separatorBefore: true,
                        onSelect: () => void handleRestoreStory(story.id),
                      },
                      {
                        key: 'archive',
                        label: isVi ? 'Lưu trữ' : 'Archive',
                        icon: <Archive className="w-3.5 h-3.5" />,
                        hidden: isArchived || !canPublish,
                        separatorBefore: true,
                        onSelect: () => void handleDeleteStory(story.id, 'soft'),
                      },
                      {
                        key: 'hard-delete',
                        label: isVi ? 'Xóa vĩnh viễn' : 'Delete permanently',
                        icon: <Trash2 className="w-3.5 h-3.5" />,
                        tone: 'danger',
                        hidden: !canPublish || !canHardDelete || isStarter,
                        separatorBefore: true,
                        onSelect: () =>
                          setConfirmHardDelete({
                            kind: 'story',
                            ids: [story.id],
                            label: title,
                          }),
                      },
                    ]}
                  />
                </div>
              </div>
            );
          }}
        />
      </section>

      {/* Recent AI Generation Jobs */}
      {jobs.length > 0 && (
        <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-3">
          <h3 className="text-base font-bold text-strong">
            {isVi ? 'Lịch sử sinh nội dung AI' : 'Recent AI Generation Jobs'}
          </h3>
          <div className="divide-y divide-hairline text-xs">
            {jobs.slice(0, 6).map((job) => (
              <div
                key={job.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <span className="font-semibold text-strong">
                    {job.topic}
                  </span>{' '}
                  <span className="text-muted">
                    ({job.kind} · {job.learningLocale}/{job.explanationLocale})
                  </span>
                </div>
                <div className="flex items-center gap-3 text-muted tabular-nums">
                  <span>
                    {job.providerUsed} / {job.modelUsed}
                  </span>
                  <span
                    className={`font-semibold ${
                      job.status === 'completed'
                        ? 'text-success'
                        : 'text-warning'
                    }`}
                  >
                    {job.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Inline Editor & Preview Modals */}
      {editingPackage && (
        <PackageEditorModal
          pkg={editingPackage}
          isVi={isVi}
          ageGroups={ageGroups}
          mediaAssets={mediaAssets}
          onClose={() => setEditingPackage(null)}
          onMediaChanged={onMediaChanged}
          onSaved={(updated) => {
            setPackages((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p))
            );
            setNotice(
              isVi
                ? 'Đã lưu chỉnh sửa gói bài học.'
                : 'Saved learning package changes.'
            );
            onContentPublished();
          }}
        />
      )}

      {editingStory && (
        <StoryEditorModal
          story={editingStory}
          isVi={isVi}
          ageGroups={ageGroups}
          mediaAssets={mediaAssets}
          onClose={() => setEditingStory(null)}
          onMediaChanged={onMediaChanged}
          onSaved={(updated) => {
            setStories((prev) =>
              prev.map((s) => (s.id === updated.id ? updated : s))
            );
            setNotice(
              isVi
                ? 'Đã lưu chỉnh sửa truyện kể.'
                : 'Saved story changes.'
            );
            onContentPublished();
          }}
        />
      )}

      {previewTarget && (
        <DraftPreviewModal
          isVi={isVi}
          target={previewTarget}
          onClose={() => setPreviewTarget(null)}
        />
      )}

      {historyTarget && (
        <SnapshotHistoryModal
          isVi={isVi}
          entityType={historyTarget.entityType}
          entityId={historyTarget.entityId}
          entityTitle={historyTarget.title}
          currentVersion={historyTarget.currentVersion}
          canPublish={canPublish}
          onClose={() => setHistoryTarget(null)}
          onRolledBack={(msg) => {
            setNotice(msg);
            void loadAll();
            onContentPublished();
          }}
        />
      )}

      {safetyTarget && (
        <SafetyReviewModal
          isVi={isVi}
          entityType={safetyTarget.entityType}
          entityId={safetyTarget.entityId}
          entityTitle={safetyTarget.title}
          connectionId={selectedConnectionId || undefined}
          onClose={() => setSafetyTarget(null)}
        />
      )}

      {adaptTarget && (
        <AdaptLocaleModal
          isVi={isVi}
          entityType={adaptTarget.entityType}
          entityId={adaptTarget.entityId}
          entityTitle={adaptTarget.title}
          existingLocales={adaptTarget.existingLocales}
          languages={languages}
          connectionId={selectedConnectionId || undefined}
          onClose={() => setAdaptTarget(null)}
          onAdapted={(msg) => {
            setNotice(msg);
            void loadAll();
            onContentPublished();
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmHardDelete)}
        tone="danger"
        title={
          confirmHardDelete?.kind === 'package'
            ? isVi
              ? 'Xóa vĩnh viễn gói bài học?'
              : 'Delete package(s) permanently?'
            : isVi
              ? 'Xóa vĩnh viễn truyện kể?'
              : 'Delete story(ies) permanently?'
        }
        description={
          isVi
            ? `"${confirmHardDelete?.label ?? ''}" sẽ bị xóa khỏi cơ sở dữ liệu và không thể khôi phục.`
            : `"${confirmHardDelete?.label ?? ''}" will be permanently removed from the database and cannot be restored.`
        }
        confirmLabel={isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}
        cancelLabel={isVi ? 'Hủy' : 'Cancel'}
        busy={bulkBusy !== null || Boolean(busyId)}
        onCancel={() => setConfirmHardDelete(null)}
        onConfirm={() => {
          if (!confirmHardDelete) return;
          const target = confirmHardDelete;
          setConfirmHardDelete(null);
          if (target.ids.length === 1) {
            if (target.kind === 'package') {
              void handleDeletePackage(target.ids[0], 'hard');
            } else {
              void handleDeleteStory(target.ids[0], 'hard');
            }
          } else if (target.ids.length > 1) {
            if (target.kind === 'package') {
              void runBulkPackages('hard', target.ids);
            } else {
              void runBulkStories('hard', target.ids);
            }
          }
        }}
      />
    </div>
  );
}
