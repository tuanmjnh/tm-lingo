'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import type { AIProviderModelView } from '@/packages/contracts/types';
import { Modal } from '@/components/tm-ui/Modal';
import { Button } from '@/components/tm-ui/Button';

const DEFAULT_PAGE_SIZE = 30;

export interface ModelPickerModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  interfaceLocale?: string;
  models: AIProviderModelView[];
  selectedModelId: string;
  /** When true, selecting a row updates a local draft and requires clicking the confirm button. */
  confirmMode?: boolean;
  confirmLabel?: string;
  confirmBusyLabel?: string;
  busy?: boolean;
  refreshing?: boolean;
  onRefreshModels?: () => Promise<void> | void;
  onSelectModel: (model: AIProviderModelView) => Promise<void> | void;
  pageSize?: number;
}

export function ModelPickerModal({
  open,
  onClose,
  title,
  description,
  interfaceLocale = 'vi',
  models,
  selectedModelId,
  confirmMode = false,
  confirmLabel,
  confirmBusyLabel,
  busy = false,
  refreshing = false,
  onRefreshModels,
  onSelectModel,
  pageSize = DEFAULT_PAGE_SIZE,
}: ModelPickerModalProps) {
  const isVi = interfaceLocale === 'vi';
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const [draftModelId, setDraftModelId] = useState(selectedModelId);

  const listRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setLimit(pageSize);
    setDraftModelId(selectedModelId);
    const frame = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, selectedModelId, pageSize]);

  const needle = query.trim().toLowerCase();

  // Keep primary / currently selected model easy to spot when not searching
  const filteredModels = useMemo(() => {
    if (!needle) return models;
    return models.filter((model) =>
      [model.modelId, model.displayName]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(needle))
    );
  }, [models, needle]);

  const visibleModels = useMemo(
    () => filteredModels.slice(0, limit),
    [filteredModels, limit]
  );
  const remainingCount = Math.max(0, filteredModels.length - visibleModels.length);

  const loadNextPage = useCallback(() => {
    setLimit((prev) =>
      prev < filteredModels.length ? prev + pageSize : prev
    );
  }, [filteredModels.length, pageSize]);

  // Smooth scroll pagination using IntersectionObserver inside the modal's scroll container
  useEffect(() => {
    if (!open || remainingCount <= 0) return;
    const root = listRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadNextPage();
        }
      },
      {
        root,
        rootMargin: '120px 0px',
        threshold: 0.01,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [open, remainingCount, loadNextPage]);

  const handleScrollFallback = (event: React.UIEvent<HTMLDivElement>) => {
    if (remainingCount <= 0) return;
    const el = event.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= 96) {
      loadNextPage();
    }
  };

  const handleRowClick = (model: AIProviderModelView) => {
    if (busy) return;
    if (confirmMode) {
      setDraftModelId(model.modelId);
      return;
    }
    void onSelectModel(model);
    onClose();
  };

  const handleConfirm = () => {
    const picked = models.find((m) => m.modelId === draftModelId);
    if (!picked) return;
    void onSelectModel(picked);
  };

  const activeId = confirmMode ? draftModelId : selectedModelId;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      title={title}
      description={description}
      closeLabel={isVi ? 'Đóng' : 'Close'}
      sizeClassName="max-w-xl"
      busy={busy}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-subtle tabular-nums">
            {filteredModels.length > 0
              ? isVi
                ? `Hiển thị ${visibleModels.length}/${filteredModels.length} model`
                : `Showing ${visibleModels.length}/${filteredModels.length} models`
              : isVi
                ? '0 model'
                : '0 models'}
          </span>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onClose}
              disabled={busy}
            >
              {confirmMode
                ? isVi
                  ? 'Hủy'
                  : 'Cancel'
                : isVi
                  ? 'Đóng'
                  : 'Close'}
            </Button>

            {confirmMode && (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleConfirm}
                disabled={busy || !draftModelId}
                icon={<Star className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                {busy
                  ? confirmBusyLabel || (isVi ? 'Đang lưu...' : 'Saving...')
                  : confirmLabel || (isVi ? 'Lưu model' : 'Save model')}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {/* Sticky Search & Refresh Toolbar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              maxLength={120}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(pageSize);
                listRef.current?.scrollTo({ top: 0 });
              }}
              placeholder={
                isVi ? 'Tìm theo tên hoặc mã model…' : 'Search by model name or ID…'
              }
              aria-label={isVi ? 'Tìm model' : 'Search models'}
              className="field field-sm field-icon w-full"
            />
          </div>

          {onRefreshModels && (
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => void onRefreshModels()}
              disabled={refreshing || busy}
              icon={
                refreshing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                )
              }
            >
              {isVi ? 'Tải lại' : 'Reload'}
            </Button>
          )}
        </div>

        {/* Scroll-paginated Models List */}
        {models.length === 0 ? (
          <div className="rounded-xl border border-dashed border-hairline surface-muted p-6 text-center space-y-2">
            <AlertCircle className="w-5 h-5 text-subtle mx-auto" aria-hidden="true" />
            <p className="text-xs text-muted">
              {isVi
                ? 'Provider này chưa có danh sách model. Bấm “Tải lại” để đồng bộ từ provider.'
                : 'No models loaded for this provider yet. Click “Reload” to fetch them.'}
            </p>
          </div>
        ) : filteredModels.length === 0 ? (
          <div className="rounded-xl border border-dashed border-hairline surface-muted p-6 text-center">
            <p className="text-xs text-muted">
              {isVi
                ? 'Không tìm thấy model phù hợp với từ khóa.'
                : 'No models match your search.'}
            </p>
          </div>
        ) : (
          <div
            ref={listRef}
            onScroll={handleScrollFallback}
            className="tm-scroll-pane divide-y divide-hairline rounded-xl border border-hairline max-h-[52dvh] overflow-y-auto overscroll-y-contain touch-pan-y"
          >
            {visibleModels.map((model) => {
              const isActive = model.modelId === activeId;
              return (
                <button
                  key={model.modelId}
                  type="button"
                  onClick={() => handleRowClick(model)}
                  aria-pressed={isActive}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-accent-soft text-strong'
                      : 'surface-muted hover:bg-surface-strong hover:text-strong text-muted'
                  }`}
                >
                  <span className="min-w-0 space-y-0.5">
                    <span className="block text-xs sm:text-sm font-medium text-strong truncate">
                      {model.displayName || model.modelId}
                    </span>
                    {model.displayName && model.displayName !== model.modelId && (
                      <span className="block font-mono text-[11px] text-subtle truncate">
                        {model.modelId}
                      </span>
                    )}
                  </span>

                  <span className="flex items-center gap-2 shrink-0">
                    {model.isPrimary && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent">
                        <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                        {isVi ? 'Mặc định' : 'Default'}
                      </span>
                    )}
                    {!model.enabled && (
                      <span className="text-[11px] font-medium text-subtle">
                        {isVi ? 'Tắt' : 'Disabled'}
                      </span>
                    )}
                    {isActive && (
                      <span className="w-5 h-5 rounded-full bg-accent-solid text-white flex items-center justify-center">
                        <Check className="w-3 h-3" aria-hidden="true" />
                      </span>
                    )}
                  </span>
                </button>
              );
            })}

            {remainingCount > 0 && (
              <div
                ref={sentinelRef}
                className="px-3.5 py-2.5 text-center surface-muted"
              >
                <button
                  type="button"
                  onClick={loadNextPage}
                  className="text-[11px] font-medium text-accent hover:underline cursor-pointer tabular-nums"
                >
                  {isVi
                    ? `Cuộn xuống để tải thêm · còn ${remainingCount} model`
                    : `Scroll to load more · ${remainingCount} remaining`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

export default ModelPickerModal;
