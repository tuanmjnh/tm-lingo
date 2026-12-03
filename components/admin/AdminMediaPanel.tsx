'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Music,
  Play,
  Search,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { z } from 'zod';
import type { DeleteMode, MediaAssetRecord } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { apiClient } from '@/lib/apiClient';
import { DeleteActionsControl } from '@/components/admin/DeleteActionsControl';
import { Button } from '@/components/tm-ui/Button';
import { ConfirmDialog } from '@/components/tm-ui/ConfirmDialog';
import { GridList, ViewModeToggle, type GridListViewMode } from '@/components/tm-ui/GridList';
import { Modal } from '@/components/tm-ui/Modal';
import { Select } from '@/components/tm-ui/Select';

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 300;

interface AdminMediaPanelProps {
  interfaceLocale: string;
  messages: UiMessages;
  canHardDelete: boolean;
  activeLearningLocale: string;
  onUploadMedia: (payload: { file: File; title: string; locale: string }) => Promise<void>;
  onDeleteMedia: (assetId: string, mode: DeleteMode) => Promise<void>;
  onRestoreMedia: (assetId: string) => Promise<void>;
  /** Called once per bulk action so the CMS picker list stays in sync. */
  onBulkMediaChanged: () => Promise<void> | void;
}

/**
 * Media library module: server-paginated list (page/size/status/kind/search),
 * upload, preview and row actions.
 */
export function AdminMediaPanel({
  interfaceLocale,
  messages,
  canHardDelete,
  activeLearningLocale,
  onUploadMedia,
  onDeleteMedia,
  onRestoreMedia,
  onBulkMediaChanged,
}: AdminMediaPanelProps) {
  const isVi = interfaceLocale === 'vi';

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiTitle, setAiTitle] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiStyle, setAiStyle] = useState<
    'storybook' | 'flashcard' | 'watercolor' | 'flat-vector'
  >('storybook');
  const [aiAspectRatio, setAiAspectRatio] = useState<'4:3' | '1:1' | '16:9' | '3:4'>('4:3');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [mediaActionId, setMediaActionId] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [mediaView, setMediaView] = useState<'active' | 'archived'>('active');
  const [mediaSearch, setMediaSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [viewMode, setViewMode] = useState<GridListViewMode>('grid');
  const [mediaKindFilter, setMediaKindFilter] = useState<
    'all' | 'image' | 'audio' | 'document'
  >('all');
  const [page, setPage] = useState(1);

  // Server-paginated list state
  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({ active: 0, archived: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmBulkHard, setConfirmBulkHard] = useState(false);

  // Direct browser audio preview state
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAssetId, setPlayingAssetId] = useState<string | null>(null);
  const [loadingAssetId, setLoadingAssetId] = useState<string | null>(null);
  const [previewErrorById, setPreviewErrorById] = useState<Record<string, string>>({});

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const reloadList = () => setReloadToken((token) => token + 1);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(mediaSearch.trim()),
      SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timer);
  }, [mediaSearch]);

  useEffect(() => {
    let cancelled = false;
    setListLoading(true);
    apiClient
      .listMedia({
        status: mediaView,
        kind: mediaKindFilter === 'all' ? undefined : mediaKindFilter,
        q: debouncedSearch || undefined,
        page,
        pageSize: PAGE_SIZE,
      })
      .then((result) => {
        if (cancelled) return;
        setAssets(result.assets);
        setTotal(result.total ?? result.assets.length);
        setCounts(result.counts ?? { active: 0, archived: 0 });
        setListError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setAssets([]);
        setTotal(0);
        setListError(
          err instanceof Error ? err.message : isVi ? 'Không tải được học liệu.' : 'Unable to load media.'
        );
      })
      .finally(() => {
        if (!cancelled) setListLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, mediaView, mediaKindFilter, debouncedSearch, reloadToken, isVi]);

  // The last record of the last page can disappear after delete/archive.
  useEffect(() => {
    if (!listLoading && page > pageCount) setPage(pageCount);
  }, [listLoading, page, pageCount]);

  // Drop selected ids that are no longer on screen (deleted, archived, filtered).
  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.length === 0) return prev;
      const available = new Set(assets.map((asset) => asset.id));
      const next = prev.filter((id) => available.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [assets]);

  const allPageSelected =
    assets.length > 0 && assets.every((asset) => selectedIds.includes(asset.id));

  const toggleSelected = (assetId: string) =>
    setSelectedIds((prev) =>
      prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId]
    );

  const toggleSelectPage = () =>
    setSelectedIds((prev) => {
      const pageIds = assets.map((asset) => asset.id);
      if (pageIds.every((id) => prev.includes(id))) {
        return prev.filter((id) => !pageIds.includes(id));
      }
      return Array.from(new Set([...prev, ...pageIds]));
    });

  const runBulk = async (action: 'archive' | 'restore' | 'hard') => {
    if (selectedIds.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    setMediaError(null);
    setMediaNotice(null);
    try {
      const result = await apiClient.bulkMedia(action, selectedIds);
      const succeeded = result.succeeded.length;
      const failed = result.failed.length;
      setSelectedIds(result.failed);
      reloadList();
      void onBulkMediaChanged();
      setMediaNotice(
        isVi
          ? `Đã xử lý ${succeeded} học liệu${failed > 0 ? `, ${failed} mục thất bại` : ''}.`
          : `Processed ${succeeded} asset(s)${failed > 0 ? `, ${failed} failed` : ''}.`
      );
      if (failed > 0) {
        setMediaError(
          isVi
            ? 'Một số học liệu không thể xử lý; chúng vẫn được giữ trong danh sách chọn.'
            : 'Some assets could not be processed; they remain selected.'
        );
      }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Bulk action failed');
    } finally {
      setBulkBusy(false);
    }
  };

  const stopAudioPreview = () => {
    const current = previewAudioRef.current;
    if (current) {
      current.onended = null;
      current.onerror = null;
      current.onplaying = null;
      current.pause();
      current.currentTime = 0;
      previewAudioRef.current = null;
    }
    setPlayingAssetId(null);
    setLoadingAssetId(null);
  };

  useEffect(() => {
    return () => {
      const current = previewAudioRef.current;
      if (current) {
        current.onended = null;
        current.onerror = null;
        current.onplaying = null;
        current.pause();
        current.currentTime = 0;
        previewAudioRef.current = null;
      }
    };
  }, []);

  const handleToggleAudioPreview = async (asset: MediaAssetRecord) => {
    if (playingAssetId === asset.id || loadingAssetId === asset.id) {
      stopAudioPreview();
      return;
    }

    stopAudioPreview();
    setPreviewErrorById((prev) => {
      if (!prev[asset.id]) return prev;
      const next = { ...prev };
      delete next[asset.id];
      return next;
    });

    if (!asset.publicUrl) {
      setPreviewErrorById((prev) => ({
        ...prev,
        [asset.id]: isVi
          ? 'Không tìm thấy đường dẫn tệp âm thanh.'
          : 'Audio file URL is unavailable.',
      }));
      return;
    }

    setLoadingAssetId(asset.id);
    try {
      const audio = new Audio(asset.publicUrl);
      audio.preload = 'auto';
      previewAudioRef.current = audio;

      audio.onplaying = () => {
        if (previewAudioRef.current === audio) {
          setLoadingAssetId(null);
          setPlayingAssetId(asset.id);
        }
      };
      audio.onended = () => {
        if (previewAudioRef.current === audio) {
          stopAudioPreview();
        }
      };
      audio.onerror = () => {
        if (previewAudioRef.current === audio) {
          stopAudioPreview();
          setPreviewErrorById((prev) => ({
            ...prev,
            [asset.id]: isVi
              ? 'Không thể phát tệp âm thanh này trên trình duyệt.'
              : 'Unable to play this audio asset in the browser.',
          }));
        }
      };

      await audio.play();
      if (previewAudioRef.current === audio) {
        setLoadingAssetId(null);
        setPlayingAssetId(asset.id);
      }
    } catch {
      stopAudioPreview();
      setPreviewErrorById((prev) => ({
        ...prev,
        [asset.id]: isVi
          ? 'Không thể phát bản nghe thử. Vui lòng kiểm tra định dạng tệp.'
          : 'Could not play audio preview. Check file format or network.',
      }));
    }
  };

  const handleMediaSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!mediaFile) return;
    setMediaBusy(true);
    setMediaError(null);
    setMediaNotice(null);
    try {
      await onUploadMedia({
        file: mediaFile,
        title: mediaTitle.trim() || mediaFile.name,
        locale: activeLearningLocale,
      });
      setMediaTitle('');
      setMediaFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setUploadModalOpen(false);
      setMediaView('active');
      setPage(1);
      reloadList();
      setMediaNotice(
        isVi ? 'Đã tải học liệu lên kho lưu trữ thành công.' : 'Uploaded media asset successfully.'
      );
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setMediaBusy(false);
    }
  };

  const handleAiImageSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const schema = z.object({
      prompt: z.string().trim().min(2).max(500),
      title: z.string().trim().max(80).optional(),
    });
    const parsed = schema.safeParse({
      prompt: aiPrompt,
      title: aiTitle || undefined,
    });
    if (!parsed.success) {
      setAiError(
        isVi
          ? 'Vui lòng nhập mô tả hình ảnh từ 2 đến 500 ký tự.'
          : 'Please enter an image description between 2 and 500 characters.'
      );
      return;
    }

    setAiBusy(true);
    setAiError(null);
    setMediaError(null);
    setMediaNotice(null);
    try {
      const res = await apiClient.generateCmsImage({
        prompt: parsed.data.prompt,
        title: parsed.data.title || undefined,
        locale: activeLearningLocale,
        style: aiStyle,
        aspectRatio: aiAspectRatio,
      });
      setAiTitle('');
      setAiPrompt('');
      setAiModalOpen(false);
      setMediaView('active');
      setMediaKindFilter('all');
      setPage(1);
      reloadList();
      void onBulkMediaChanged();
      setMediaNotice(
        isVi
          ? `Đã tạo ảnh minh họa AI (${res.modelUsed}) và lưu vào thư viện: "${res.asset.title}".`
          : `Generated AI illustration (${res.modelUsed}) and saved to Media Library: "${res.asset.title}".`
      );
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể tạo ảnh minh họa AI.'
            : 'AI illustration generation failed.'
      );
    } finally {
      setAiBusy(false);
    }
  };

  const handleMediaDelete = async (assetId: string, mode: DeleteMode) => {
    if (playingAssetId === assetId || loadingAssetId === assetId) {
      stopAudioPreview();
    }
    setMediaActionId(assetId);
    setMediaError(null);
    setMediaNotice(null);
    try {
      await onDeleteMedia(assetId, mode);
      reloadList();
      setMediaNotice(
        mode === 'hard'
          ? isVi
            ? 'Đã xóa vĩnh viễn tệp học liệu khỏi kho lưu trữ.'
            : 'Permanently deleted media file and record.'
          : isVi
            ? 'Đã lưu trữ học liệu (tệp trên kho lưu trữ được giữ nguyên để có thể khôi phục).'
            : 'Archived media asset (object retained in storage for restore).'
      );
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setMediaActionId(null);
    }
  };

  const handleMediaRestore = async (assetId: string) => {
    setMediaActionId(assetId);
    setMediaError(null);
    setMediaNotice(null);
    try {
      await onRestoreMedia(assetId);
      reloadList();
      setMediaNotice(isVi ? 'Đã khôi phục học liệu.' : 'Restored media asset.');
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setMediaActionId(null);
    }
  };

  const hasActiveFilters = Boolean(debouncedSearch) || mediaKindFilter !== 'all';

  return (
    <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-strong">{messages.parent.mediaHeading}</h2>
          <p className="text-sm text-muted">
            {messages.parent.mediaSubtitle}{' '}
            {isVi
              ? 'Lưu trữ giữ lại tệp để khôi phục khi cần; Xóa vĩnh viễn (chỉ quản trị cao nhất) sẽ gỡ bỏ hoàn toàn tệp.'
              : 'Archiving keeps the file for restore; Permanent Delete (Root only) removes the file completely.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
            <button
              type="button"
              onClick={() => {
                setMediaView('active');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                mediaView === 'active'
                  ? 'glass-strong text-strong shadow-soft'
                  : 'text-muted hover:text-strong'
              }`}
            >
              {isVi ? 'Đang dùng' : 'Active'} ({counts.active})
            </button>
            <button
              type="button"
              onClick={() => {
                setMediaView('archived');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                mediaView === 'archived'
                  ? 'glass-strong text-strong shadow-soft'
                  : 'text-muted hover:text-strong'
              }`}
            >
              {isVi ? 'Đã lưu trữ' : 'Archived'} ({counts.archived})
            </button>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setAiError(null);
              setAiModalOpen(true);
            }}
            icon={<Sparkles className="w-3.5 h-3.5" />}
          >
            {isVi ? 'Tạo ảnh AI' : 'Generate AI Image'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setMediaError(null);
              setUploadModalOpen(true);
            }}
            icon={<Upload className="w-3.5 h-3.5" />}
          >
            {isVi ? 'Tải học liệu lên' : 'Upload Media'}
          </Button>
        </div>
      </div>

      {mediaNotice && <p className="notice notice-success">{mediaNotice}</p>}
      {mediaError && !uploadModalOpen && (
        <p className="notice notice-warning">{mediaError}</p>
      )}

      <Modal
        open={uploadModalOpen}
        onClose={() => {
          if (!mediaBusy) setUploadModalOpen(false);
        }}
        title={isVi ? 'Tải học liệu mới lên kho' : 'Upload Media Asset'}
        description={
          isVi
            ? 'Hỗ trợ hình ảnh (PNG/JPG/WEBP/GIF ≤10MB), âm thanh (MP3/WAV/OGG/M4A ≤10MB) và tài liệu (PDF/Office/TXT/ZIP ≤25MB).'
            : 'Supports images (≤10MB), audio (≤10MB), and documents (PDF/Office/TXT/ZIP ≤25MB).'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        sizeClassName="max-w-lg"
        busy={mediaBusy}
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              disabled={mediaBusy}
              onClick={() => setUploadModalOpen(false)}
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              variant="primary"
              size="md"
              type="submit"
              form="admin-media-upload-form"
              disabled={mediaBusy || !mediaFile}
              icon={<Upload className="w-3.5 h-3.5" />}
            >
              {mediaBusy
                ? messages.parent.mediaUploading
                : messages.parent.mediaUploadButton}
            </Button>
          </>
        }
      >
        <form
          id="admin-media-upload-form"
          onSubmit={handleMediaSubmit}
          className="space-y-4"
        >
          {mediaError && <p className="notice notice-warning">{mediaError}</p>}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-strong">
              {messages.parent.mediaTitleLabel}
            </span>
            <input
              type="text"
              maxLength={80}
              value={mediaTitle}
              onChange={(event) => setMediaTitle(event.target.value)}
              placeholder={isVi ? 'Ví dụ: Thẻ từ Quả táo đỏ' : 'Red Apple flashcard'}
              className="field field-sm"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-strong">
              {messages.parent.mediaFileLabel} *
            </span>
            <input
              ref={fileInputRef}
              type="file"
              required
              accept="image/png,image/jpeg,image/webp,image/gif,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/webm,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.md,.zip"
              onChange={(event) => setMediaFile(event.target.files?.[0] ?? null)}
              className="w-full rounded-xl border border-hairline surface-muted p-2.5 text-xs text-muted file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-accent-soft file:text-accent cursor-pointer"
            />
          </label>
        </form>
      </Modal>

      <Modal
        open={aiModalOpen}
        onClose={() => {
          if (!aiBusy) setAiModalOpen(false);
        }}
        title={isVi ? 'Tạo ảnh minh họa bằng AI' : 'Generate AI Illustration'}
        description={
          isVi
            ? 'Tạo tranh minh họa giáo dục không chứa chữ bằng Gemini và tự động lưu vào Thư viện học liệu.'
            : 'Create text-free educational illustrations with Gemini and save them directly into the Media Library.'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        sizeClassName="max-w-lg"
        busy={aiBusy}
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              disabled={aiBusy}
              onClick={() => setAiModalOpen(false)}
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              variant="primary"
              size="md"
              type="submit"
              form="admin-media-ai-image-form"
              disabled={aiBusy || aiPrompt.trim().length < 2}
              icon={
                aiBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )
              }
            >
              {aiBusy
                ? isVi
                  ? 'Đang vẽ ảnh AI...'
                  : 'Generating...'
                : isVi
                  ? 'Tạo & Lưu ảnh'
                  : 'Generate & Save'}
            </Button>
          </>
        }
      >
        <form
          id="admin-media-ai-image-form"
          onSubmit={handleAiImageSubmit}
          className="space-y-4"
        >
          {aiError && <p className="notice notice-warning">{aiError}</p>}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-strong">
              {isVi ? 'Tên học liệu (tuỳ chọn)' : 'Asset title (optional)'}
            </span>
            <input
              type="text"
              maxLength={80}
              value={aiTitle}
              onChange={(event) => setAiTitle(event.target.value)}
              placeholder={
                isVi ? 'Ví dụ: Chú thỏ đọc sách dưới gốc cây' : 'e.g. Bunny reading under a tree'
              }
              className="field field-sm"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-strong">
              {isVi ? 'Mô tả cảnh / vật thể cần vẽ *' : 'Visual scene description *'}
            </span>
            <textarea
              rows={3}
              required
              maxLength={500}
              value={aiPrompt}
              onChange={(event) => setAiPrompt(event.target.value)}
              placeholder={
                isVi
                  ? 'Ví dụ: Một chú mèo cam thân thiện đang ngồi cạnh giỏ táo đỏ trong khu vườn nắng sớm'
                  : 'e.g. A friendly orange kitten sitting beside a basket of red apples in a sunny morning garden'
              }
              className="field"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Phong cách minh họa' : 'Illustration style'}
              </span>
              <Select
                size="sm"
                value={aiStyle}
                onChange={(value) =>
                  setAiStyle(
                    value as 'storybook' | 'flashcard' | 'watercolor' | 'flat-vector'
                  )
                }
              >
                <option value="storybook">
                  {isVi ? 'Truyện tranh ấm áp' : 'Picture Storybook'}
                </option>
                <option value="flashcard">
                  {isVi ? 'Thẻ từ vựng nền tối giản' : 'Clean Flashcard'}
                </option>
                <option value="watercolor">
                  {isVi ? 'Màu nước nhẹ nhàng' : 'Soft Watercolor'}
                </option>
                <option value="flat-vector">
                  {isVi ? 'Vector hiện đại' : 'Modern Flat Vector'}
                </option>
              </Select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Tỷ lệ khung hình' : 'Aspect ratio'}
              </span>
              <Select
                size="sm"
                value={aiAspectRatio}
                onChange={(value) =>
                  setAiAspectRatio(value as '4:3' | '1:1' | '16:9' | '3:4')
                }
              >
                <option value="4:3">4:3 ({isVi ? 'Thẻ từ & trang truyện' : 'Flashcard & Story'})</option>
                <option value="1:1">1:1 ({isVi ? 'Vuông' : 'Square'})</option>
                <option value="16:9">16:9 ({isVi ? 'Ảnh bìa rộng' : 'Wide Cover'})</option>
                <option value="3:4">3:4 ({isVi ? 'Khổ dọc' : 'Portrait'})</option>
              </Select>
            </label>
          </div>
        </form>
      </Modal>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={mediaSearch}
            onChange={(event) => {
              setMediaSearch(event.target.value);
              setPage(1);
            }}
            placeholder={
              isVi
                ? 'Tìm kiếm theo tên học liệu hoặc ngôn ngữ...'
                : 'Search media by title or language...'
            }
            className="field field-sm field-icon"
          />
        </div>
        <Select
          value={mediaKindFilter}
          onChange={(value) => {
            setMediaKindFilter(value as 'all' | 'image' | 'audio' | 'document');
            setPage(1);
          }}
          aria-label={isVi ? 'Lọc loại tệp' : 'Filter media kind'}
        >
          <option value="all">{isVi ? 'Tất cả định dạng' : 'All formats'}</option>
          <option value="image">{isVi ? 'Hình ảnh' : 'Images'}</option>
          <option value="audio">{isVi ? 'Âm thanh' : 'Audio'}</option>
          <option value="document">{isVi ? 'Tài liệu' : 'Documents'}</option>
        </Select>
        <ViewModeToggle
          value={viewMode}
          onChange={setViewMode}
          labels={{
            grid: isVi ? 'Dạng lưới' : 'Grid view',
            list: isVi ? 'Dạng danh sách' : 'List view',
          }}
        />
        <Button
          size="sm"
          variant="ghost"
          onClick={toggleSelectPage}
          disabled={assets.length === 0 || bulkBusy}
        >
          {allPageSelected
            ? isVi
              ? 'Bỏ chọn trang'
              : 'Clear page'
            : isVi
              ? 'Chọn trang'
              : 'Select page'}
        </Button>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-accent bg-accent-soft px-3 py-2">
          <span className="text-xs font-semibold text-accent tabular-nums">
            {isVi ? `Đã chọn ${selectedIds.length}` : `${selectedIds.length} selected`}
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {mediaView === 'active' ? (
              <Button size="sm" disabled={bulkBusy} onClick={() => void runBulk('archive')}>
                {isVi ? 'Lưu trữ' : 'Archive'}
              </Button>
            ) : (
              <Button size="sm" disabled={bulkBusy} onClick={() => void runBulk('restore')}>
                {isVi ? 'Khôi phục' : 'Restore'}
              </Button>
            )}
            {canHardDelete && (
              <Button
                size="sm"
                variant="danger"
                disabled={bulkBusy}
                onClick={() => setConfirmBulkHard(true)}
              >
                {isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}
              </Button>
            )}
            <Button size="sm" variant="ghost" disabled={bulkBusy} onClick={() => setSelectedIds([])}>
              {isVi ? 'Bỏ chọn' : 'Clear'}
            </Button>
          </div>
        </div>
      )}

      {listError && <p className="notice notice-danger">{listError}</p>}

      <GridList
        items={assets}
        keyFor={(asset) => asset.id}
        viewMode={viewMode}
        loading={listLoading}
        loadingLabel={isVi ? 'Đang tải học liệu…' : 'Loading media…'}
        emptyTitle={
          hasActiveFilters
            ? isVi
              ? 'Không tìm thấy học liệu phù hợp'
              : 'No matching media assets'
            : mediaView === 'archived'
              ? isVi
                ? 'Chưa có học liệu lưu trữ'
                : 'No archived media assets'
              : messages.parent.mediaEmpty
        }
        emptyDescription={
          hasActiveFilters
            ? isVi
              ? 'Thử xoá bộ lọc hoặc từ khoá tìm kiếm khác.'
              : 'Try clearing the filter or using another keyword.'
            : isVi
              ? 'Tải lên hình ảnh, âm thanh hoặc tài liệu ở biểu mẫu phía trên.'
              : 'Upload images, audio or documents with the form above.'
        }
        emptyIcon={<ImageIcon className="w-4 h-4" aria-hidden="true" />}
        totalLabel={(shown) =>
          isVi
            ? `${shown} / ${total} học liệu`
            : `${shown} of ${total} asset${total === 1 ? '' : 's'}`
        }
        renderItem={(asset) => {
          const isArchived = Boolean(asset.archivedAt);
          const selected = selectedIds.includes(asset.id);
          return (
            <div
              className={`relative h-full rounded-xl border p-3 space-y-2.5 ${
                selected ? 'border-accent' : 'border-hairline'
              } ${isArchived ? 'surface-muted' : 'glass-strong'}`}
            >
              <label className="absolute left-2.5 top-2.5 z-10 inline-flex items-center justify-center w-6 h-6 rounded-md surface-base-strong border border-hairline cursor-pointer">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => toggleSelected(asset.id)}
                  aria-label={
                    isVi ? `Chọn ${asset.title}` : `Select ${asset.title}`
                  }
                  className="w-3.5 h-3.5 accent-[var(--accent-500)] cursor-pointer"
                />
              </label>
              {asset.kind === 'image' ? (
                <div className="relative aspect-[16/10] rounded-lg overflow-hidden surface-muted border border-hairline">
                  <Image
                    src={asset.publicUrl}
                    alt={asset.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              ) : asset.kind === 'audio' ? (
                <div
                  className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
                    playingAssetId === asset.id
                      ? 'bg-accent-soft border-accent'
                      : 'surface-muted border-hairline'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-muted min-w-0">
                      {playingAssetId === asset.id ? (
                        <Volume2
                          className="w-4 h-4 text-accent animate-pulse shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Music className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">Audio · {asset.locale.toUpperCase()}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleAudioPreview(asset)}
                      aria-pressed={playingAssetId === asset.id}
                      aria-label={
                        playingAssetId === asset.id
                          ? isVi
                            ? `Dừng nghe thử ${asset.title}`
                            : `Stop preview for ${asset.title}`
                          : isVi
                            ? `Nghe thử ${asset.title}`
                            : `Preview ${asset.title}`
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer border ${
                        playingAssetId === asset.id
                          ? 'border-success bg-success-soft text-success'
                          : loadingAssetId === asset.id
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-transparent bg-accent-solid text-white'
                      }`}
                    >
                      {loadingAssetId === asset.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          <span>{isVi ? 'Đang tải' : 'Loading'}</span>
                        </>
                      ) : playingAssetId === asset.id ? (
                        <>
                          <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                          <span>{isVi ? 'Dừng' : 'Stop'}</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>{isVi ? 'Nghe thử' : 'Preview'}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <audio
                    controls
                    src={asset.publicUrl}
                    onPlay={stopAudioPreview}
                    className="w-full h-9"
                  />
                  {previewErrorById[asset.id] && (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 text-[11px] font-medium text-warning bg-warning-soft border border-warning rounded-md px-2 py-1"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{previewErrorById[asset.id]}</span>
                    </p>
                  )}
                </div>
              ) : (
                <a
                  href={asset.publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-hairline surface-muted p-3 flex items-center gap-2.5 hover:bg-surface transition-colors"
                >
                  <span className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-strong truncate">
                      {isVi ? 'Tài liệu học liệu' : 'Learning document'}
                    </span>
                    <span className="block text-[11px] text-muted truncate">
                      {asset.mimeType}
                    </span>
                  </span>
                  <ExternalLink
                    className="w-3.5 h-3.5 text-subtle ml-auto shrink-0"
                    aria-hidden="true"
                  />
                </a>
              )}

              <div className="space-y-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-strong truncate flex items-center gap-1.5">
                    {asset.kind === 'image' && (
                      <ImageIcon
                        className="w-3.5 h-3.5 text-subtle shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {asset.kind === 'document' && (
                      <FileText
                        className="w-3.5 h-3.5 text-subtle shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{asset.title}</span>
                  </p>
                  <p className="text-xs text-muted tabular-nums">
                    {(asset.sizeBytes / 1024).toFixed(0)} KB · {asset.locale.toUpperCase()}
                  </p>
                </div>
                <div className="flex justify-end pt-1 border-t border-hairline">
                  <DeleteActionsControl
                    isArchived={isArchived}
                    isVi={isVi}
                    busy={mediaActionId === asset.id}
                    canHardDelete={canHardDelete}
                    onDelete={(mode) => handleMediaDelete(asset.id, mode)}
                    onRestore={() => handleMediaRestore(asset.id)}
                  />
                </div>
              </div>
            </div>
          );
        }}
      />

      {pageCount > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-hairline">
          <p className="text-xs text-muted tabular-nums">
            {isVi ? `Trang ${page} / ${pageCount}` : `Page ${page} of ${pageCount}`}
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              disabled={page <= 1 || listLoading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              {isVi ? 'Trang trước' : 'Previous'}
            </Button>
            <Button
              size="sm"
              disabled={page >= pageCount || listLoading}
              onClick={() => setPage((current) => current + 1)}
            >
              {isVi ? 'Trang sau' : 'Next'}
            </Button>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmBulkHard}
        tone="danger"
        busy={bulkBusy}
        title={
          isVi
            ? `Xóa vĩnh viễn ${selectedIds.length} học liệu?`
            : `Permanently delete ${selectedIds.length} asset(s)?`
        }
        description={
          isVi
            ? 'Tệp và bản ghi của các mục đã chọn sẽ bị gỡ bỏ hoàn toàn khỏi kho lưu trữ. Không thể hoàn tác.'
            : 'The files and records of the selected assets are removed from storage for good. This cannot be undone.'
        }
        confirmLabel={isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}
        cancelLabel={isVi ? 'Hủy' : 'Cancel'}
        closeLabel={isVi ? 'Đóng' : 'Close'}
        onConfirm={() => {
          setConfirmBulkHard(false);
          void runBulk('hard');
        }}
        onCancel={() => setConfirmBulkHard(false)}
      />
    </section>
  );
}
